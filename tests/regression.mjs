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
  ${section('  function solveQuadratic()', '  quadForm.addEventListener')}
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
for (const block of source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
  new Function(block[1]);
}
console.log('FnLog regression tests passed');
