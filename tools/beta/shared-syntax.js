// Generated directly from the calculator's grammar and real-number evaluator.
const envValues=()=>Object.create(null),envFunctions=envValues;
  class MathError extends Error {
    constructor(message) {
      super(message);
      this.name = 'MathError';
    }
  }

  /* =========================================================
     Expression tokenizer + parser
     ========================================================= */
  const FUNCTIONS = new Set([
    'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
    'sinh', 'cosh', 'tanh',
    'ln', 'log', 'log10', 'lg', 'log2',
    'sqrt', 'cbrt', 'exp', 'abs', 'floor', 'ceil', 'round', 'sign'
  ]);

  const DERIVATIVE_DISPLAY = {
    asin: 'sin⁻¹', acos: 'cos⁻¹', atan: 'tan⁻¹',
    log: 'log', log10: 'log', lg: 'log', log2: 'log₂'
  };

  function tokenize(raw) {
    if (typeof raw !== 'string') throw new MathError('表达式格式不正确');
    let source = raw
      .replace(/[×✕·]/g, '*')
      .replace(/[÷∕]/g, '/')
      .replace(/[−–—]/g, '-')
      .replace(/π/g, 'pi')
      .replace(/√/g, 'sqrt')
      .replace(/²/g, '^2')
      .replace(/³/g, '^3')
      .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/（/g, '(')
      .replace(/）/g, ')')
      .replace(/．/g, '.')
      .replace(/，/g, ',')
      .replace(/[｜│]/g, '|') // [FIX] 兼容全角/制表竖线
      .trim();

    if (!source) throw new MathError('表达式为空');
    if (source.length > 800) throw new MathError('表达式过长');

    const tokens = [];
    let index = 0;
    while (index < source.length) {
      const char = source[index];
      if (/\s/.test(char)) { index += 1; continue; }

      if (/[0-9.]/.test(char)) {
        const rest = source.slice(index);
        const match = rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
        if (!match) throw new MathError(`无法识别“${char}”`);
        tokens.push({ type: 'num', value: Number(match[0]), raw:match[0] });
        index += match[0].length;
        continue;
      }

      if (/[A-Za-z]/.test(char)) {
        const match = source.slice(index).match(/^[A-Za-z][A-Za-z0-9_]*/);
        const word = match[0].toLowerCase();
        const customFunctions = envFunctions();
        const customValues = envValues();
        if (FUNCTIONS.has(word)) {
          tokens.push({ type: 'func', name: word });
        } else if (Object.prototype.hasOwnProperty.call(customFunctions, word)) {
          // [VAR 2.0] 自定义函数名，函数体在求值时展开。
          tokens.push({ type: 'func', name: word });
        } else if (['x','y','z','pi','e'].includes(word)) {
          tokens.push({ type: 'var', name: word });
        } else if (Object.prototype.hasOwnProperty.call(customValues, word)) {
          // [VAR 2.0] 已定义变量按常量节点参与运算。
          tokens.push({ type: 'var', name: word });
        } else if (word.length > 1 && /^[xyz]+$/.test(word)) {
          // [FIX] v1.3: 支持 kx、kb 等连续单字母参数的隐式乘法。
          for (const letter of word) tokens.push({ type: 'var', name: letter });
        } else {
          throw new MathError(`未定义变量或函数“${match[0]}”`);
        }
        index += match[0].length;
        continue;
      }

      if ('+-*/^!%'.includes(char)) {
        tokens.push({ type: 'op', value: char });
        index += 1;
        continue;
      }

      if (char === '(' || char === ')') {
        tokens.push({ type: 'paren', value: char });
        index += 1;
        continue;
      }

      // [FIX] 绝对值竖线作为独立的分隔符参与递归下降解析。
      if (char === '|') {
        tokens.push({ type: 'bar' });
        index += 1;
        continue;
      }

      if (char === ',') throw new MathError('暂不支持多参数函数');
      throw new MathError(`无法识别字符“${char}”`);
    }

    const endsAtom = (token) =>
      token.type === 'num' ||
      token.type === 'var' ||
      (token.type === 'paren' && token.value === ')') ||
      (token.type === 'op' && (token.value === '!' || token.value === '%'));

    const startsAtom = (token) =>
      token.type === 'num' ||
      token.type === 'var' ||
      token.type === 'func' ||
      (token.type === 'paren' && token.value === '(');

    const withImplicitMultiply = [];
    for (const token of tokens) {
      const previous = withImplicitMultiply[withImplicitMultiply.length - 1];
      if (previous && previous.type === 'num' && token.type === 'num') {
        throw new MathError('两个数字之间缺少运算符');
      }
      if (previous && endsAtom(previous) && startsAtom(token)) {
        withImplicitMultiply.push({ type: 'op', value: '*' });
      }
      withImplicitMultiply.push(token);
    }
    return withImplicitMultiply;
  }

  // [FIX] options.calculatorPercent：仅在计算器中启用“加/减后面的百分比”上下文。
  function parseExpression(raw, options = {}) {
    const tokens = tokenize(raw);
    let position = 0;
    // [FIX] 绝对值组深度：>0 时，已完成操作数后面的“|”应作为闭合符，而不是乘法。
    let absoluteDepth = 0;

    const peek = () => tokens[position] || null;
    const next = () => tokens[position++];
    const isOp = (value) => {
      const token = peek();
      return !!token && token.type === 'op' && token.value === value;
    };
    const isParen = (value) => {
      const token = peek();
      return !!token && token.type === 'paren' && token.value === value;
    };
    const expectParen = (value, message) => {
      if (!isParen(value)) throw new MathError(message || `缺少“${value}”`);
      position += 1;
    };

    function parseAddSub() {
      let node = parseMulDiv();
      while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = next().value;
        let right = parseMulDiv();
        // [FIX] 百分比语义：例如 200+10% / 200-10%，
        // 保持 post('%') AST 结构不变，只附加它所参照的左侧操作数。
        if (options.calculatorPercent && right.t === 'post' && right.op === '%') {
          right.percentBase = node;
        }
        node = { t: 'bin', op, a: node, b: right };
      }
      return node;
    }

    function parseMulDiv() {
      let node = parseUnary();
      while (true) {
        const token = peek();
        if (!token) break;

        if (token.type === 'op' && (token.value === '*' || token.value === '/')) {
          const op = next().value;
          const right = parseUnary();
          node = { t: 'bin', op, a: node, b: right };
          continue;
        }

        // [FIX] 绝对值竖线参与隐式乘法：
        // 2|x|、|x|2、|x||x|、|x|sin(x) 都能正确解析。
        if (token.type === 'bar') {
          if (absoluteDepth > 0) break; // 当前绝对值组的闭合竖线
          const right = parseUnary();
          node = { t: 'bin', op: '*', a: node, b: right };
          continue;
        }

        // [FIX] 闭合绝对值后面若直接跟数字/变量/函数/左括号，按隐式乘法处理。
        if (token.type === 'num' || token.type === 'var' || token.type === 'func' ||
          (token.type === 'paren' && token.value === '(')) {
          const right = parseUnary();
          node = { t: 'bin', op: '*', a: node, b: right };
          continue;
        }

        break;
      }
      return node;
    }

    function parseUnary() {
      if (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = next().value;
        if (op === '-') return { t: 'un', a: parseUnary() };
        return parseUnary();
      }
      return parsePower();
    }

    function parsePower() {
      const base = parsePostfix();
      if (isOp('^')) {
        next();
        const exponent = parseUnary();
        return { t: 'bin', op: '^', a: base, b: exponent };
      }
      return base;
    }

    function parsePostfix() {
      let node = parsePrimary();
      while (peek() && peek().type === 'op' && (peek().value === '!' || peek().value === '%')) {
        node = { t: 'post', op: next().value, a: node };
      }
      return node;
    }

    function parsePrimary() {
      const token = peek();
      if (!token) throw new MathError('表达式不完整');

      if (token.type === 'num') {
        next();
        return { t: 'num', v: token.value, raw:token.raw };
      }

      if (token.type === 'var') {
        next();
        return { t: 'var', name: token.name };
      }

      if (token.type === 'func') {
        next();
        const funcName = token.name;
        if (!isParen('(')) throw new MathError(`函数 ${funcName} 后需要括号`);
        next();
        const argument = parseAddSub();
        expectParen(')', `函数 ${funcName} 缺少右括号`);
        return { t: 'call', fn: funcName, a: argument };
      }

      if (isParen('(')) {
        next();
        const inner = parseAddSub();
        expectParen(')', '括号不匹配');
        return inner;
      }

      // [FIX] 手动输入的 |...| 转为现有 abs() AST，不新增第二种绝对值节点。
      if (token.type === 'bar') {
        next();
        absoluteDepth += 1;
        let inner;
        try {
          inner = parseAddSub();
          if (!(peek() && peek().type === 'bar')) {
            throw new MathError('绝对值符号不匹配：缺少闭合的“|”');
          }
          next();
        } finally {
          absoluteDepth -= 1;
        }
        return { t: 'call', fn: 'abs', a: inner };
      }

      throw new MathError(`表达式不完整：多了一个“${token.value || ''}”`);
    }

    const ast = parseAddSub();
    if (position < tokens.length) {
      const token = tokens[position];
      if (token.type === 'paren' && token.value === ')') throw new MathError('括号不匹配');
      throw new MathError('表达式格式有误');
    }
    return ast;
  }

  // [FIX] v1.3: 通用变量检测，用于 x / k / b。
  function dependsOnVariable(node, name) {
    if (!node) return false;
    if (node.t === 'var') return node.name === name;
    if (node.t === 'un' || node.t === 'post') return dependsOnVariable(node.a, name);
    if (node.t === 'bin') return dependsOnVariable(node.a, name) || dependsOnVariable(node.b, name);
    if (node.t === 'call') return dependsOnVariable(node.a, name);
    return false;
  }

  function dependsOnX(node) {
    return dependsOnVariable(node, 'x');
  }

  function dependsOnParameter(node) {
    return dependsOnVariable(node, 'k') || dependsOnVariable(node, 'b');
  }

  // [BUGFIX] Custom functions must not smuggle x/k/b/Ans past module checks.
  function dependsOnVariableDeep(node, name, visited = new Set()) {
    if (!node) return false;
    if (dependsOnVariable(node, name)) return true;
    const walk = (current) => {
      if (!current) return false;
      if (current.t === 'un' || current.t === 'post') return walk(current.a);
      if (current.t === 'bin') return walk(current.a) || walk(current.b);
      if (current.t === 'call') {
        if (walk(current.a)) return true;
        const custom = envFunctions()[current.fn];
        if (custom && !visited.has(current.fn)) {
          const next = new Set(visited);
          next.add(current.fn);
          try {
            return dependsOnVariableDeep(parseExpression(String(custom.body || '')), name, next);
          } catch (_) { return false; }
        }
      }
      return false;
    };
    return walk(node);
  }
  // x in a custom function body is its bound parameter. Inspect the actual argument.
  const dependsOnXDeep = (node) => dependsOnX(node);
  const dependsOnParameterDeep = (node) =>
    dependsOnVariableDeep(node, 'k') || dependsOnVariableDeep(node, 'b');

  function factorial(value) {
    if (!Number.isInteger(value) || value < 0 || value > 170) return NaN;
    let result = 1;
    for (let i = 2; i <= value; i += 1) result *= i;
    return result;
  }

  function trigQuarter(value,angle) {
    const unit=angle==='deg'?90:Math.PI/2;
    const n=Math.round(value/unit);
    return Number.isSafeInteger(n) && n*unit===value && Math.abs(n)<1e12 ? ((n%4)+4)%4 : -1;
  }

  function evaluateAst(node, x = 0, context = {}) {
    const angle = context.angle === 'deg' ? 'deg' : 'rad';
    const degreeToRad = angle === 'deg' ? Math.PI / 180 : 1;
    const radToDegree = angle === 'deg' ? 180 / Math.PI : 1;
    const ans = Number.isFinite(context.ans) ? context.ans : 0;
    // [FIX] v1.3: 图像参数 k / b 通过求值上下文传入。
    const parameterK = Number.isFinite(context.k) ? context.k : 0;
    const parameterB = Number.isFinite(context.b) ? context.b : 0;
    // [FIX] 计算器传入 throwDomainErrors=true 时给出具体错误；绘图仍返回 NaN。
    const throwDomainErrors = context.throwDomainErrors === true;
    // Approximate exp as n/d in lowest terms; used for real odd roots of negatives.
    const approxFraction = (value, maxDen = 256, eps = 1e-10) => {
      if (!Number.isFinite(value)) return null;
      const sign = value < 0 ? -1 : 1;
      let x = Math.abs(value);
      if (Math.abs(x - Math.round(x)) <= eps) {
        return { n: sign * Math.round(x), d: 1 };
      }
      let bestN = 0;
      let bestD = 1;
      let bestErr = Infinity;
      for (let d = 1; d <= maxDen; d += 1) {
        const n = Math.round(x * d);
        const err = Math.abs(x - n / d);
        if (err < bestErr - 1e-15 || (Math.abs(err - bestErr) <= 1e-15 && d < bestD)) {
          bestErr = err;
          bestN = n;
          bestD = d;
        }
        if (err <= eps) break;
      }
      if (bestErr > 1e-8) return null;
      const g = (function gcd(a, b) {
        a = Math.abs(a); b = Math.abs(b);
        while (b) { const t = a % b; a = b; b = t; }
        return a || 1;
      })(bestN, bestD);
      return { n: sign * (bestN / g), d: bestD / g };
    };

    const realOddRootPow = (base, exp) => {
      const frac = approxFraction(exp);
      if (!frac) {
        return { ok: false, reason: '负数的非整数次幂无法计算' };
      }
      if (frac.d % 2 === 0) {
        return { ok: false, reason: '负数不能开偶次方根' };
      }
      const absRoot = Math.pow(-base, 1 / frac.d);
      if (!Number.isFinite(absRoot)) {
        return { ok: false, reason: '负数的非整数次幂无法计算' };
      }
      const signedRoot = -absRoot;
      const powered = Math.pow(signedRoot, frac.n);
      if (!Number.isFinite(powered) || Number.isNaN(powered)) {
        return { ok: false, reason: '负数的非整数次幂无法计算' };
      }
      return { ok: true, value: powered };
    };

    const failDomain = (message) => {
      if (throwDomainErrors) throw new MathError(message);
      return NaN;
    };

    const evaluate = (current) => {
      switch (current.t) {
        case 'num':
          return current.v;
        case 'var': {
          if (current.name === 'x') return x;
          if (current.name === 'y'||current.name === 'z') return Number(context[current.name]);
          if (current.name === 'k') return parameterK;
          if (current.name === 'b') return parameterB;
          if (current.name === 'pi') return Math.PI;
          if (current.name === 'e') return Math.E;
          if (current.name === 'ans') return ans;
          // [VAR 2.0] 环境变量
          const values = envValues();
          if (Object.prototype.hasOwnProperty.call(values, current.name)) {
            return Number(values[current.name]);
          }
          return NaN;
        }
        case 'un':
          return -evaluate(current.a);
        case 'bin': {
          const left = evaluate(current.a);
          // Reuse the evaluated left operand for calculator-relative percentages.
          const right = current.b.t === 'post' && current.b.op === '%' &&
            current.b.percentBase === current.a
            ? left * (evaluate(current.b.a) / 100)
            : evaluate(current.b);
          switch (current.op) {
            case '+': return left + right;
            case '-': return left - right;
            case '*': return left * right;
            case '/':
              // [FIX] 定义域错误：除以 0 不再显示为笼统的“超出范围”。
              if (right === 0) return failDomain('除数不能为零');
              return left / right;
            case '^': {
              // [FIX] v1.2: 0 的负数次幂给出定义域提示。
              if (left === 0 && right < 0) return failDomain('0 不能作负数次幂');
              // Real odd roots of negatives, e.g. (-8)^(1/3) = -2.
              if (left < 0 && Number.isFinite(right) && !Number.isInteger(right)) {
                const odd = realOddRootPow(left, right);
                if (odd.ok) return odd.value;
                return failDomain(odd.reason || '负数的非整数次幂无法计算');
              }
              const powered = Math.pow(left, right);
              if (Number.isNaN(powered)) return failDomain('负数的非整数次幂无法计算');
              return powered;
            }
            default: return NaN;
          }
        }
        case 'post': {
          const value = evaluate(current.a);
          if (current.op === '!') {
            // [FIX] 阶乘输入 / 越界使用明确提示。
            if (!Number.isInteger(value) || value < 0) {
              return failDomain('阶乘仅支持非负整数');
            }
            if (value > 170) {
              return failDomain('数值过大（n! 仅支持 0–170 的整数）');
            }
            return factorial(value);
          }
          if (current.op === '%') {
            return value / 100;
          }
          return NaN;
        }
        case 'call': {
          const value = evaluate(current.a);
          switch (current.fn) {
            case 'sin':
            case 'cos':
            case 'tan': {
              const q=trigQuarter(value,angle);
              if(q>=0){
                if(current.fn==='tan')return q%2 ? failDomain('tan 在该角度无定义') : 0;
                return current.fn==='sin'?[0,1,0,-1][q]:[1,0,-1,0][q];
              }
              const r=(angle==='deg'?value%360:value)*degreeToRad;
              return Math[current.fn](r);
            }
            case 'asin':
              if (value < -1 || value > 1) return failDomain('反三角函数参数须在 [-1,1]');
              return Math.asin(value) * radToDegree;
            case 'acos':
              if (value < -1 || value > 1) return failDomain('反三角函数参数须在 [-1,1]');
              return Math.acos(value) * radToDegree;
            case 'atan': return Math.atan(value) * radToDegree;
            case 'sinh': return Math.sinh(value);
            case 'cosh': return Math.cosh(value);
            case 'tanh': return Math.tanh(value);
            case 'ln':
              // [FIX] 对数 / 开方定义域错误给出具体原因。
              if (value <= 0) return failDomain('对数参数须大于 0');
              return Math.log(value);
            case 'log':
            case 'log10':
            case 'lg':
              if (value <= 0) return failDomain('对数参数须大于 0');
              return Math.log10(value);
            case 'log2':
              if (value <= 0) return failDomain('对数参数须大于 0');
              return Math.log2(value);
            case 'sqrt':
              if (value < 0) return failDomain('负数不能开平方');
              return Math.sqrt(value);
            case 'cbrt': return Math.cbrt(value);
            case 'exp': return Math.exp(value);
            case 'abs': return Math.abs(value);
            case 'floor': return Math.floor(value);
            case 'ceil': return Math.ceil(value);
            case 'round': return Math.round(value);
            case 'sign': return Math.sign(value);
            default: {
              // [VAR 2.0] 自定义函数：把实参代入保存的函数体后递归求值。
              const custom = envFunctions()[current.fn];
              if (!custom) return NaN;
              const stack = Array.isArray(context.customStack) ? context.customStack : [];
              if (stack.includes(current.fn)) {
                throw new MathError(`自定义函数“${current.fn}”存在递归调用`);
              }
              const body = String(custom.body || '').trim();
              if (!body) throw new MathError(`自定义函数“${current.fn}”没有函数体`);
              let bodyAst = custom.__ast;
              if (!bodyAst) {
                bodyAst = parseExpression(body);
                try {
                  Object.defineProperty(custom, '__ast', {
                    value: bodyAst, writable: true, enumerable: false
                  });
                } catch (_) { /* ignore non-extensible object */ }
              }
              return evaluateAst(bodyAst, value, {
                ...context,
                customStack: stack.concat(current.fn)
              });
            }
          }
        }
        default:
          return NaN;
      }
    };

    return evaluate(node);
  }


module.exports={parseExpression,evaluateAst};
