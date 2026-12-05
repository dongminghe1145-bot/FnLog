// [Beta-3.1] 浏览器冒烟测试：可选依赖 playwright，未安装时自动跳过
let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch (_) {
  console.log('playwright not installed — skip browser smoke tests');
  process.exit(0);
}

const pageUrl = new URL('../web/index.html', import.meta.url).href;
const browser = await chromium.launch({ headless: true });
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
  await page.waitForTimeout(300);

  const tabs = await page.$$eval('[data-tab]', (els) => els.map((el) => el.dataset.tab));
  if (tabs.length !== 7) throw new Error(`expected 7 tabs, got ${tabs.length}`);
  for (const tab of tabs) {
    await page.click(`[data-tab="${tab}"]`);
    await page.waitForTimeout(120);
    const visible = await page.$eval(`#panel-${tab}`, (el) => !el.hidden);
    if (!visible) throw new Error(`panel-${tab} is not visible`);
  }

  const [scrollWidth, innerWidth] = await page.evaluate(
    () => [document.documentElement.scrollWidth, window.innerWidth]
  );
  if (scrollWidth > innerWidth) throw new Error(`horizontal overflow ${scrollWidth} > ${innerWidth}`);

  const version = await page.textContent('.version-tag');
  if (!version.includes('Beta 3.1')) throw new Error(`unexpected version tag: ${version}`);

  await page.click('[data-tab="convert"]');
  await page.click('#convertTabRate');
  await page.click('#refreshRates');
  await page.waitForTimeout(400);
  const online = await page.$eval('#rateSource', (el) => el.classList.contains('is-online'));
  if (!online) throw new Error('native rate refresh did not switch the source to online');

  await context.close();
}

await browser.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('FnLog browser smoke tests passed');
