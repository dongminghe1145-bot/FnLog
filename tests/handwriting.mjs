// [Beta-3.1] 手写识别率评估：对内置笔画模板施加旋转/错切/缩放/噪声，统计 top-1 / top-3
// 可选依赖 playwright；缺失时自动跳过。用法：
//   node tests/handwriting.mjs
//   FNLOG_BASELINE=/path/to/old.html node tests/handwriting.mjs
let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch (_) {
  console.log('playwright not installed — skip handwriting evaluation');
  process.exit(0);
}

const SAMPLES = Number(process.env.FNLOG_HW_SAMPLES || 40);
const SEED = 20261205;

async function evaluate(pageUrl) {
  const browser = await chromium.launch({ headless: true,executablePath:process.env.CHROME });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(pageUrl, { waitUntil: 'load' });
  await page.evaluate(() => window.FnLogApp.switchTab('hand'));
  await page.waitForTimeout(400);

  const result = await page.evaluate(({ samples, seed }) => {
    const hook = window.__fnlogHwTest;
    if (!hook) return { error: 'missing __fnlogHwTest hook' };
    const definitions = hook.strokeDefinitions();
    let state = seed >>> 0;
    const random = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const gauss = () => {
      let u = 0;
      let v = 0;
      while (u === 0) u = random();
      while (v === 0) v = random();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    const perturb = (strokes) => {
      const rotate = (random() - 0.5) * 0.42;
      const shear = (random() - 0.5) * 0.36;
      const scaleX = 0.85 + random() * 0.3;
      const scaleY = 0.85 + random() * 0.3;
      const noise = 0.6 + random() * 1.2;
      const cos = Math.cos(rotate);
      const sin = Math.sin(rotate);
      return strokes.map((stroke) => stroke.map(([x, y]) => {
        const cx = x - 50;
        const cy = y - 50;
        const shearedX = cx + shear * cy;
        return {
          x: (shearedX * cos - cy * sin) * scaleX + 50 + gauss() * noise,
          y: (shearedX * sin + cy * cos) * scaleY + 50 + gauss() * noise
        };
      }));
    };

    const perGlyph = {};
    definitions.forEach((definition, index) => {
      state = (seed + index * 7919) >>> 0;
      const key = definition.char;
      const stat = perGlyph[key] || (perGlyph[key] = { n: 0, top1: 0, top3: 0 });
      for (let i = 0; i < samples; i += 1) {
        let candidates = [];
        try {
          candidates = hook.recognize(perturb(definition.strokes)) || [];
        } catch (_) {
          candidates = [];
        }
        stat.n += 1;
        if (candidates[0] === key) stat.top1 += 1;
        if (candidates.slice(0, 3).includes(key)) stat.top3 += 1;
      }
    });
    return { perGlyph, definitions: definitions.length };
  }, { samples: SAMPLES, seed: SEED });

  await browser.close();
  if (result.error) throw new Error(result.error);
  if (errors.length) throw new Error(errors.join('\n'));
  return result;
}

const candidateUrl = new URL('../web/index.html', import.meta.url).href;
const candidate = await evaluate(candidateUrl);

const summarize = (perGlyph, glyphs) => {
  let n = 0;
  let top1 = 0;
  let top3 = 0;
  glyphs.forEach((glyph) => {
    const stat = perGlyph[glyph];
    if (!stat) return;
    n += stat.n;
    top1 += stat.top1;
    top3 += stat.top3;
  });
  return { n, top1: n ? top1 / n : 0, top3: n ? top3 / n : 0 };
};

const baselinePath = process.env.FNLOG_BASELINE;
if (!baselinePath) {
  const all = Object.keys(candidate.perGlyph);
  const sum = summarize(candidate.perGlyph, all);
  console.log(`glyphs=${all.length} samples=${sum.n}`);
  console.log(`top1=${(sum.top1 * 100).toFixed(1)}% top3=${(sum.top3 * 100).toFixed(1)}%`);
  all.sort().forEach((glyph) => {
    const stat = candidate.perGlyph[glyph];
    console.log(`  ${glyph.padEnd(3)} top1 ${(stat.top1 / stat.n * 100).toFixed(0).padStart(3)}%  top3 ${(stat.top3 / stat.n * 100).toFixed(0).padStart(3)}%`);
  });
  process.exit(0);
}

const baseline = await evaluate(`file://${baselinePath}`);
const common = Object.keys(candidate.perGlyph).filter((glyph) => baseline.perGlyph[glyph]);
const base = summarize(baseline.perGlyph, common);
const next = summarize(candidate.perGlyph, common);

console.log(`compared glyphs=${common.length} samples=${base.n}`);
console.log(`baseline  top1=${(base.top1 * 100).toFixed(1)}% top3=${(base.top3 * 100).toFixed(1)}%`);
console.log(`candidate top1=${(next.top1 * 100).toFixed(1)}% top3=${(next.top3 * 100).toFixed(1)}%`);
console.log(`delta     top1=${((next.top1 - base.top1) * 100).toFixed(1)}pp top3=${((next.top3 - base.top3) * 100).toFixed(1)}pp`);
common.sort().forEach((glyph) => {
  const before = baseline.perGlyph[glyph];
  const after = candidate.perGlyph[glyph];
  console.log(`  ${glyph.padEnd(3)} top1 ${(before.top1 / before.n * 100).toFixed(0).padStart(3)}% -> ${(after.top1 / after.n * 100).toFixed(0).padStart(3)}%   top3 ${(before.top3 / before.n * 100).toFixed(0).padStart(3)}% -> ${(after.top3 / after.n * 100).toFixed(0).padStart(3)}%`);
});

if (next.top1 < base.top1) {
  console.error('candidate top-1 accuracy regressed');
  process.exit(1);
}
