from pathlib import Path
s=Path('baseline').read_text()
begin=s.index('  class MathError extends Error')
end=s.index('  function evaluateExpression(',begin)
s=s[begin:end]
# Isolate environment; only x,y,z and mathematical constants are available.
s=s.replace("word === 'x' || word === 'k' || word === 'b' ||\n          word === 'pi' || word === 'e' || word === 'ans'", "['x','y','z','pi','e'].includes(word)")
s=s.replace('/^[xkb]+$/','/^[xyz]+$/')
s=s.replace("tokens.push({ type: 'num', value: Number(match[0]) });","tokens.push({ type: 'num', value: Number(match[0]), raw:match[0] });")
s=s.replace("return { t: 'num', v: token.value };","return { t: 'num', v: token.value, raw:token.raw };")
s=s.replace("if (current.name === 'x') return x;", "if (current.name === 'x') return x;\n          if (current.name === 'y'||current.name === 'z') return Number(context[current.name]);")
Path('shared-syntax.js').write_text("// Generated directly from the calculator's grammar and real-number evaluator.\nconst envValues=()=>Object.create(null),envFunctions=envValues;\n"+s+"\nmodule.exports={parseExpression,evaluateAst};\n")
