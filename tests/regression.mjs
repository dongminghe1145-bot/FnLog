import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
assert.equal(source, readFileSync(new URL('../android/assets/index.html', import.meta.url), 'utf8'));
const section = (a, b) => {
  const start = source.indexOf(a), end = source.indexOf(b, start + a.length);
  assert.ok(start >= 0 && end > start, 'missing source section: ' + a);
  return source.slice(start, end);
};
const linear = new Function(section('    function matrixRank(', '    function renderSingular(') +
  '\nreturn { matrixRank, gaussianSolve };')();
assert.deepEqual(linear.gaussianSolve([[1,0,1e12],[0,1,1]]).solution, [1e12,1]);
assert.deepEqual(linear.gaussianSolve([[1e-13,0,1e-13],[0,1e-13,2e-13]]).solution, [1,2]);
assert.equal(linear.matrixRank([[1e-13,0,1e-13],[0,1e-13,2e-13]], 2), 2);
assert.equal(linear.gaussianSolve([[1,2,3],[2,4,6]]).singular, true);
const custom = { f: {body:'abs(x)'}, g:{body:'x^2'}, r:{body:'r(x)'} };
const math = new Function('envValues','envFunctions','FUNCTIONS','MathError',
  section('  function tokenize(', '  function evaluateUserNumber(') +
  section('    function containsNonsmoothConstruct(', '    function isNondifferentiableAt(') +
  '\nreturn { parseExpression, evaluateAst, containsNonsmoothConstruct };')(
  () => ({}), () => custom, new Set(['sin','abs']), Error);
const percent = s => math.evaluateAst(math.parseExpression(s, {calculatorPercent:true}));
assert.equal(percent('200+10%'), 220);
assert.equal(percent('200-10%'), 180);
assert.ok(Math.abs(percent('100' + '+1%'.repeat(60)) - 100 * 1.01 ** 60) < 1e-9);
assert.equal(math.containsNonsmoothConstruct(math.parseExpression('f(x)')), true);
assert.equal(math.containsNonsmoothConstruct(math.parseExpression('g(x)')), false);
assert.equal(math.containsNonsmoothConstruct(math.parseExpression('r(x)')), false);
const quadratic = new Function('a','b','c', `
  const app = {evaluateNumber: Number};
  const quadA = {value:a}, quadB={value:b}, quadC={value:c};
  const quadError = {}, quadBadge = {}, quadResult = {appendChild() {}};
  let quadraticRoots = [];
  const setError = () => {}, node = () => ({}), line = () => ({}),
    fmt = String, addQuadraticSendButton = () => {};
  ${section('  function decimalParts(', '  quadForm.addEventListener')}
  solveQuadratic();
  return {roots:quadraticRoots, badge:quadBadge.textContent};
`);
let roots = quadratic(1e-13,0,-1e-13).roots.map(r=>r.real).sort((a,b)=>a-b);
assert.deepEqual(roots, [-1,1]);
roots = quadratic(1,1e16,1).roots.map(r=>r.real).sort((a,b)=>a-b);
assert.ok(Math.abs(roots[1] + 1e-16) < 1e-30);
assert.equal(quadratic(1,0,1).roots[0].imag, 1);
const numeric = new Function('f','g','a','b','start', `
  const app = {createFunction: f => ({evaluate:f}), evaluateNumber:Number};
  const newtonF={value:f},newtonG={value:g},newtonA={value:a},newtonB={value:b},newtonX0={value:start};
  const newtonError={},newtonBadge={},newtonResult={appendChild(){}};
  let numericRoot = null;
  const setError=()=>{},node=()=>({addEventListener(){}}),line=()=>({}),fmt=String;
  const clampNumber=(x,min,max)=>Math.min(max,Math.max(min,x));
  ${section('  function solveNumeric()', '  function clampNumber(')}
  solveNumeric();
  return numericRoot;
`);
assert.equal(numeric(()=>1e-12,()=>0,-1,1,0), null);
assert.equal(numeric(()=>1e-9,()=>0,-1,1,0), null);
assert.ok(Math.abs(numeric(x=>x*x-2,()=>0,0,2,1).x-Math.SQRT2)<1e-9);
assert.ok(Math.abs(numeric(x=>1e-15*(x-1),()=>0,0,2,0).x-1)<1e-9);
assert.equal(numeric(x=>1/x,()=>0,-1,1,0), null);
const minuteExpression = source.match(/m: clamp\(saved\.countdownInputs[\s\S]*?\),/);
assert.ok(minuteExpression);
const restoreMinute = new Function('saved','clamp', 'return ({'+minuteExpression[0]+'}).m');
assert.equal(restoreMinute({countdownInputs:{m:0}}, (x,a,b)=>Math.min(b,Math.max(a,x))), 0);
assert.equal(restoreMinute({}, (x,a,b)=>Math.min(b,Math.max(a,x))), 5);
// [Beta-3.1] 汇率请求：原生代发路径 + Promise.any 回退
const currencySource = section('    const CURRENCIES = [', '    const RATE_CACHE_KEY =');
const fxFactory = new Function('window', 'fetch', 'AbortController', `
  ${currencySource}
  ${section('    /* [Beta-3.1] 首个成功结果', '    async function refreshRates()')}
  return { firstResolved, requestRatesViaNative, requestRateEndpoint, requestRatePayload };
`);
const makeWindow = (nativeImpl) => ({
  setTimeout: () => 0,
  clearTimeout: () => {},
  FnLogAndroid: { fetchRates: nativeImpl }
});
const disabledFetch = () => Promise.reject(new Error('fetch disabled in this test'));

{
  const completeRates = {
    CNY: 1, USD: 7.1, EUR: 7.78, JPY: 0.0477, GBP: 9.09, HKD: 0.918, KRW: 0.00518,
    AUD: 4.65, CAD: 5.16, CHF: 8.05, SGD: 5.35, TWD: 0.219, MOP: 0.889, THB: 0.208
  };
  const win = makeWindow((url, id) => {
    win.__fnlogRateCallbacks[id](true, JSON.stringify({ rates: completeRates }));
  });
  const api = fxFactory(win, disabledFetch, undefined);
  const payload = await api.requestRateEndpoint('https://open.er-api.com/v6/latest/CNY');
  assert.equal(payload.rates.CNY, 1);
  assert.equal(payload.rates.USD, 7.1);
}

{
  const win = makeWindow((url, id) => {
    win.__fnlogRateCallbacks[id](true, JSON.stringify({ rates: { CNY: 1, USD: 7.1 } }));
  });
  const api = fxFactory(win, disabledFetch, undefined);
  await assert.rejects(
    () => api.requestRateEndpoint('https://open.er-api.com/v6/latest/CNY'),
    /不完整/
  );
}

{
  const win = makeWindow((url, id) => {
    win.__fnlogRateCallbacks[id](false, 'HTTP 500');
  });
  const api = fxFactory(win, disabledFetch, undefined);
  await assert.rejects(() => api.requestRateEndpoint('https://api.exchangerate-api.com/v4/latest/USD'));
}

{
  const win = makeWindow((url, id) => {
    win.__fnlogRateCallbacks[id](true, JSON.stringify({ rates: 'not-an-object' }));
  });
  const api = fxFactory(win, disabledFetch, undefined);
  await assert.rejects(
    () => api.requestRateEndpoint('https://open.er-api.com/v6/latest/CNY'),
    /接口返回格式异常/
  );
}

{
  const completeRates = {
    CNY: 7.1, USD: 1, EUR: 7.78, JPY: 0.0477, GBP: 9.09, HKD: 0.918, KRW: 0.00518,
    AUD: 4.65, CAD: 5.16, CHF: 8.05, SGD: 5.35, TWD: 0.219, MOP: 0.889, THB: 0.208
  };
  const win = makeWindow((url, id) => {
    win.__fnlogRateCallbacks[id](true, JSON.stringify({ rates: completeRates }));
  });
  const api = fxFactory(win, disabledFetch, undefined);
  const savedAny = Promise.any;
  delete Promise.any;
  try {
    assert.equal(await api.firstResolved([Promise.reject(new Error('a')), Promise.resolve('b')]), 'b');
    await assert.rejects(() => api.firstResolved([Promise.reject(new Error('a')), Promise.reject(new Error('b'))]));
    const payload = await api.requestRatePayload();
    assert.equal(payload.rates.USD, 1);
  } finally {
    Promise.any = savedAny;
  }
}

// [Beta-3.1] 版本号与 Android 安全配置
assert.ok(source.includes('VERSION / 2.0 Beta 2'), 'header version tag should be 2.0 Beta 2');
assert.ok(!/3\.0 Beta 2/.test(source), 'old version string should be gone');
const java = readFileSync(new URL('../android/src/com/mathlab/functionworkshop/MainActivity.java', import.meta.url), 'utf8');
assert.ok(java.includes('setAllowUniversalAccessFromFileURLs(false)'), 'WebView universal file access must stay off');
assert.ok(java.includes('public void fetchRates('), 'native rate bridge must exist');
assert.ok(java.includes('public boolean saveFile('), 'native save bridge must exist');
assert.ok(java.includes('api.exchangerate-api.com') && java.includes('open.er-api.com'), 'rate host allowlist must exist');
const manifest = readFileSync(new URL('../android/AndroidManifest.xml', import.meta.url), 'utf8');
assert.ok(manifest.includes('android:versionCode="31"'), 'versionCode should be 31');
assert.ok(manifest.includes('android:versionName="2.0 Beta 2"'), 'versionName should be 2.0 Beta 2');

for (const block of source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
  new Function(block[1]);
}
console.log('FnLog regression tests passed');
