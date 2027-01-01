// [Beta-3.1] 浏览器冒烟测试：可选依赖 playwright，未安装时自动跳过
let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch (_) {
  console.log('playwright not installed — skip browser smoke tests');
  process.exit(0);
}

const pageUrl = new URL('../web/index.html', import.meta.url).href;
const browser = await chromium.launch({ headless: true,executablePath:process.env.CHROME });
const errors = [];

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 1000 }]) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });

  // 注入模拟原生桥，验证 Android 汇率代发路径
  await page.addInitScript(() => {
    window.FnLogAndroid = {
      fetchRates(url, id) {
        const callback = window.__fnlogRateCallbacks && window.__fnlogRateCallbacks[id];
        if (!callback) return;
        callback(true, JSON.stringify({
          rates: {
            CNY: 7.1, USD: 1, EUR: 0.92, JPY: 151, GBP: 0.79, HKD: 7.8,
            KRW: 1350, AUD: 1.52, CAD: 1.38, CHF: 0.88, SGD: 1.34,
            TWD: 31.5, MOP: 8.05, THB: 35
          }
        }));
      }
    };
  });

  await page.goto(pageUrl, { waitUntil: 'load' });
  await page.waitForTimeout(2300);

  // [Beta-3.1] 首次引导：出现后跳过，避免遮挡后续点击
  const onboard = await page.$('.onboard-backdrop');
  if (onboard) {
    await page.click('.onboard-backdrop .ghost-btn');
    await page.waitForTimeout(150);
  }

  const tabs = await page.$$eval('[data-tab]', (els) => els.map((el) => el.dataset.tab));
  const go = async (tab) => {
    const active = await page.evaluate(() => {
      const el = document.querySelector('.tab.is-active');
      return el ? el.dataset.tab : null;
    });
    if (active === tab) return;
    const hidden = await page.evaluate(() => {
      const el = document.querySelector('.tabs');
      return el ? getComputedStyle(el).display === 'none' : false;
    });
    if (hidden) {
      const gridId = await page.evaluate(() => {
        const el = document.getElementById('appModules');
        return el && el.offsetParent !== null ? 'appModules' : 'calcModules';
      });
      await page.click(`#${gridId}`);
      await page.waitForTimeout(150);
      await page.click(`.calc-sheet-item[data-module="${tab}"]`);
    } else {
      await page.click(`[data-tab="${tab}"]`);
    }
    await page.waitForTimeout(150);
  };
  if (tabs.length !== 10) throw new Error(`expected 10 tabs, got ${tabs.length}`);
  for (const tab of tabs) {
    await go(tab);
    await page.waitForTimeout(120);
    const visible = await page.$eval(`#panel-${tab}`, (el) => !el.hidden);
    if (!visible) throw new Error(`panel-${tab} is not visible`);
  }

  const [scrollWidth, innerWidth] = await page.evaluate(
    () => [document.documentElement.scrollWidth, window.innerWidth]
  );
  if (scrollWidth > innerWidth) throw new Error(`horizontal overflow ${scrollWidth} > ${innerWidth}`);

  const version = await page.textContent('.version-tag');
  if (!version.includes('2.0 Beta 2')) throw new Error(`unexpected version tag: ${version}`);

  await go('convert');
  await page.click('#convertTabRate');
  await page.click('#refreshRates');
  await page.waitForTimeout(400);
  const online = await page.$eval('#rateSource', (el) => el.classList.contains('is-online'));
  if (!online) throw new Error('native rate refresh did not switch the source to online');

  // [Beta-3.1] 多语言切换器与本机数据操作
  const langButtons = await page.$$eval('#langGroup [data-lang]', (els) => els.map((el) => el.dataset.lang));
  if (langButtons.length !== 4) throw new Error(`expected 4 language buttons, got ${langButtons.length}`);
  await page.evaluate(() => document.getElementById('themeTrigger').click());
  await page.click('#langGroup [data-lang="ja-JP"]');
  await page.waitForTimeout(200);
  if ((await page.getAttribute('html', 'lang')) !== 'ja-JP') throw new Error('language did not switch to ja-JP');
  await page.click('#langGroup [data-lang="zh-CN"]');
  await page.click('#themeDone');
  await page.waitForTimeout(150);
  if (!(await page.$('#dataActions'))) throw new Error('data export/import actions missing');

  // [Beta-3.1] 历史搜索、置顶与收藏
  await go('calc');
  await page.fill('#calcInput', '2+3');
  await page.press('#calcInput', 'Enter');
  await page.waitForTimeout(250);
  if ((await page.$$('.history-row')).length < 1) throw new Error('history row not rendered');
  if (!(await page.isVisible('#historySearch'))) {
    await page.click('#calcHistoryBtn');
    await page.waitForTimeout(250);
  }
  await page.fill('#historySearch', 'zzz');
  await page.waitForTimeout(150);
  if ((await page.$$('.history-row')).length !== 0) throw new Error('history search did not filter');
  await page.fill('#historySearch', '');
  await page.waitForTimeout(150);
  await page.click('.history-row .history-flag');
  await page.waitForTimeout(150);
  if (!(await page.$('.history-flag.is-on'))) throw new Error('history pin did not toggle');
  if (await page.isVisible('#historyClose')) {
    await page.click('#historyClose');
    await page.waitForTimeout(200);
  }

  // [Beta-3.1] 跨模块发送：计算器 → 图像
  await page.fill('#calcInput', 'sin(x)');
  await page.waitForTimeout(150);
  await page.evaluate(() => document.querySelector('#calcSendRow .ghost-btn').click());
  await page.waitForTimeout(300);
  const graphExpr = await page.inputValue('#graphExpr');
  if (graphExpr !== 'sin(x)') throw new Error(`send-to-graph failed, expr=${graphExpr}`);

  // [Beta-3.1] 图像导出入口
  if (!(await page.$('#graphExport'))) throw new Error('graph export button missing');

  // [Beta-3.2] 函数小功能
  const toolCount = await page.$$eval('.fn-tool-btn', (els) => els.length);
  if (toolCount !== 3) throw new Error(`function tools missing: ${toolCount}`);
  await page.click('#fnTableOpen');
  await page.waitForTimeout(250);
  const tableRows = await page.$$eval('#fnTableGrid tr', (els) => els.length);
  if (tableRows < 2) throw new Error(`value table empty: ${tableRows}`);
  await page.click('#fnTableDone');
  await page.waitForTimeout(200);
  await page.click('#markerToggle');
  await page.click('#aspectToggle');
  const markerPressed = await page.getAttribute('#markerToggle', 'aria-pressed');
  const aspectPressed = await page.getAttribute('#aspectToggle', 'aria-pressed');
  if (markerPressed !== 'true' || aspectPressed !== 'true') throw new Error('marker/aspect toggles failed');
  await page.click('#markerToggle');
  await page.click('#aspectToggle');

  // [Beta-3.1] 会话恢复：重新载入后仍停留在上次的面板
  await go('stats');
  await page.waitForTimeout(200);
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(600);
  const restored = await page.$eval('.tab.is-active', (el) => el.dataset.tab);
  if (restored !== 'calc') throw new Error(`should start on calculator, active tab=${restored}`);

  await context.close();
}

await browser.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('FnLog browser smoke tests passed');
