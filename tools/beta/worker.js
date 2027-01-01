const N=require('nerdamer')
const {parseExpression,evaluateAst}=require('./shared-syntax')
const R=require('./rational')
const fail=()=>{throw Error('unsupported')}
const numeric=(ast,values={})=>{
 // Evaluate the original tree, including its intermediate values, before any cancellation.
 function walk(t){
   if(t.a)walk(t.a)
   if(t.b)walk(t.b)
   if(t.t==='var'&&['x','y','z'].includes(t.name)&&!Number.isFinite(values[t.name]))fail()
   const v=evaluateAst(t,values.x??0,{angle:'rad',y:values.y,z:values.z,throwDomainErrors:true})
   if(!Number.isFinite(v))fail()
   return v
 }
 try{return walk(ast)}catch{return NaN}
}
function variables(t,out=new Set()){if(t.t==='var'&&['x','y','z'].includes(t.name))out.add(t.name);if(t.a)variables(t.a,out);if(t.b)variables(t.b,out);return out}
function read(s,max=220){
 if(typeof s!=='string'||!s.trim()||s.length>max)fail()
 const t=parseExpression(s)
 let count=0
 function check(a){if(++count>160||a.t==='post'||a.t==='num'&&(!Number.isFinite(a.v)||Math.abs(a.v)>1e80))fail()
 if(a.t==='bin'&&a.op==='^'&&!variables(a.b).size){let e=numeric(a.b);if(!Number.isFinite(e)||Math.abs(e)>1000)fail()}
 if(a.t==='call'&&!['sin','cos','tan','ln','log','log10','lg','log2','sqrt','exp','abs','sign'].includes(a.fn))fail()
 if(a.a)check(a.a);if(a.b)check(a.b)}
 check(t);return t
}
// Serialize the shared AST, never pass user text to the symbolic engine or change precedence.
function expression(t,cas=false){
 if(t.t==='num')return t.raw
 if(t.t==='var')return t.name
 if(t.t==='un')return '(-'+expression(t.a,cas)+')'
 if(t.t==='bin')return '('+expression(t.a,cas)+t.op+expression(t.b,cas)+')'
 if(t.t==='call'){
   const a=expression(t.a,cas)
   if(cas&&['log','lg','log10','log2'].includes(t.fn))return 'log('+a+','+(t.fn==='log2'?2:10)+')'
   return (cas&&t.fn==='ln'?'log':t.fn)+'('+a+')'
 }
 fail()
}
const toApp=s=>s.replace(/\blog\(/g,'ln(')
const toCas=t=>expression(t,true)
const shown=t=>expression(t,false)
function conditions(t,op,arr=[]){
 if(t.a)conditions(t.a,op,arr);if(t.b)conditions(t.b,op,arr)
 const con=(node,rel)=>arr.push({node,rel,text:shown(node)+' '+rel+' 0'})
 if(t.t==='bin'){
   if(t.op==='/')con(t.b,'≠')
   if(t.op==='^'){
     const exp=variables(t.b).size?NaN:numeric(t.b)
     if(Number.isInteger(exp)){if(exp<0)con(t.a,'≠')}
     else {
       let exact=null;try{exact=R.constant(t.b)}catch{}
       if(exact&&exact.d%2n===1n){if(exp<0||op==='diff'&&exp<1)con(t.a,'≠')}
       else if(exact&&exact.d%2n===0n){con(t.a,exp<0||op==='diff'?'>':'≥')}
       else con(t.a,'>')
     }
   }
 }else if(t.t==='call'){
   if(['ln','log','lg','log10','log2'].includes(t.fn))con(t.a,'>')
   if(t.fn==='sqrt')con(t.a,op==='diff'?'>':'≥')
   if(t.fn==='abs'&&op==='diff')con(t.a,'≠')
   if(t.fn==='tan')con({t:'call',fn:'cos',a:t.a},'≠')
   if(t.fn==='sign'&&op==='diff')con(t.a,'≠')
 }
 return arr
}
function holds(c,v){
 const n=numeric(c.node,v)
 if(!Number.isFinite(n))return false
 return c.rel==='≠'?n!==0:c.rel==='>'?n>0:n>=0
}
const fmt=x=>String(+x.toPrecision(12))
const close=(a,b,tol=1e-8)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=tol*Math.max(1e-12,Math.abs(a),Math.abs(b))
function casValue(s){const t=read(toApp(s),2000);if(variables(t).size)fail();return numeric(t)}
function finiteResult(result){if(typeof result!=='string'||result.length>1200||/\b(?:undefined|infinity|inf|nan|integrate|limit|i|diff)\b/i.test(result))fail();return result}
function squareRoot(s){
 const n=s.n,d=s.d
 function isqrt(v){if(v<0n)fail();if(v<2n)return v;let a=1n<<BigInt(Math.ceil(v.toString(2).length/2));while(true){let b=(a+v/a)/2n;if(b>=a)return a;a=b}}
 const a=isqrt(n),b=isqrt(d)
 return a*a===n&&b*b===d?R.str(R.Q(a,b)):'sqrt('+R.str(s)+')'
}
function rootProof(a,b){
 let p
 try{p=R.difference(a,b)}catch{return null}
 const s=R.str
 if(p.length===1)return {outcome:p[0].n?'none':'all',roots:[],steps:[s(p[0])+' = 0']}
 if(p.length===2){const [c,k]=p;return {roots:[s(R.div(R.neg(c),k))],steps:[s(k)+'*x + '+s(c)+' = 0',s(k)+'*x = '+s(R.neg(c))]}}
 if(p.length!==3)return null
 const [c,k,a2]=p,d=R.sub(R.mul(k,k),R.mul(R.Q(4n),R.mul(a2,c)))
 const steps=[s(a2)+'*x² + '+s(k)+'*x + '+s(c)+' = 0','Δ = b² − 4ac = '+s(d)]
 if(d.n<0n)return {outcome:'none',roots:[],steps}
 const den=R.mul(R.Q(2n),a2),neg=R.neg(k)
 if(!d.n)return {roots:[s(R.div(neg,den))],steps:[...steps,'x = −b/(2a)']}
 const r=squareRoot(d)
 const candidates=['('+s(neg)+'+'+r+')/'+s(den),'('+s(neg)+'-'+r+')/'+s(den)]
 // Simplify exact roots without letting a CAS decide existence.
 return {roots:candidates.map(x=>toApp(N(x).text())),steps:[...steps,'x = (−b ± √Δ)/(2a)']}
}
function rootExcluded(root,conds){
 const t=read(root,2000),symbol=N(toCas(t)).text()
 for(const c of conds){
   try{
     const v=N(toCas(c.node),{x:symbol})
     if(v.text()==='0'&&c.rel!=='≥')return true
     const n=Number(v.evaluate())
     if(Number.isFinite(n)&&((c.rel==='>'&&n<=0)||(c.rel==='≥'&&n<0)))return true
   }catch{}
 }
 return false
}
function verifyRoot(root,a,b,conds){
 const x=casValue(root)
 if(!Number.isFinite(x))return false
 // Exact substitution catches cancelled singularities that floating arithmetic can miss.
 const symbol=N(toCas(read(root,2000))).text()
 for(const c of conds){
   if(!holds(c,{x}))return false
   try{if(c.rel==='≠'&&N(toCas(c.node),{x:symbol}).text()==='0')return false}catch{}
 }
 const l=numeric(a,{x}),r=numeric(b,{x})
 if(!Number.isFinite(l)||!Number.isFinite(r))return false
 // For equations with near-zero residuals, check symbolic identity first and then a scaled residual.
 try{if(N('('+toCas(a)+')-('+toCas(b)+')',{x:symbol}).text()==='0')return true}catch{}
 const magnitude=t=>t.t==='bin'&&['+','-'].includes(t.op)?magnitude(t.a)+magnitude(t.b):Math.abs(numeric(t,{x}))
 const scale=Math.max(1e-300,magnitude(a),magnitude(b))
 return Number.isFinite(scale)&&Math.abs(l-r)<=1e-9*scale
}
function limitCheck(ast,a,result){
 if(!Number.isFinite(result))fail()
 const samples=[1e-2,1e-3,1e-4,1e-5,1e-6,1e-7,1e-8,1e-9,1e-10,1e-11,1e-12,1e-13,1e-14,1e-15]
 for(const sign of [-1,1]){
   const vals=[]
   for(const h of samples){
     const x=a+sign*h*Math.max(1,Math.abs(a));if(x===a)break
     const y=numeric(ast,{x})
     if(!Number.isFinite(y))break
     vals.push(Math.abs(y-result)/Math.max(1,Math.abs(result)))
   }
   // Require two adjacent scales near the symbolic answer. Later samples may suffer cancellation.
   if(!vals.some((e,i)=>i>0&&e<2e-5&&vals[i-1]<2e-5))fail()
 }
}
function calculusCheck(op,original,answer,conds){
 const ans=read(answer,2000)
 if(op==='diff'){
   let checked=0
   for(const x of [-4,-1.7,-.8,-.13,.19,.73,1.4,3.6,8]){
     if(!conds.every(c=>holds(c,{x})))continue
     const h=1e-5*Math.max(1,Math.abs(x)),l=numeric(original,{x:x-h}),r=numeric(original,{x:x+h}),d=numeric(ans,{x})
     if(![l,r,d].every(Number.isFinite))continue
     const approx=(r-l)/(2*h)
     if(Math.abs(d-approx)>2e-4*Math.max(1,Math.abs(d),Math.abs(approx)))fail()
     checked++
   }
   if(!checked)fail()
 }else{
   // Verify derivative of the real antiderivative, including negative intervals.
   let checked=0
   for(const x of [-4,-1.7,-.8,-.13,.19,.73,1.4,3.6,8]){
     if(!conds.every(c=>holds(c,{x})))continue
     const h=1e-5*Math.max(1,Math.abs(x)),l=numeric(ans,{x:x-h}),r=numeric(ans,{x:x+h}),y=numeric(original,{x})
     if(!Number.isFinite(y))continue
     if(![l,r].every(Number.isFinite))fail()
     if(Math.abs((r-l)/(2*h)-y)>2e-4*Math.max(1,Math.abs(y)))fail()
     checked++
   }
   if(!checked)fail()
 }
}
function solve({op,q,at}){
 if(!['solve','diff','int','limit'].includes(op)||typeof q!=='string'||q.length>220)fail()
 q=q.trim().replace(/＝/g,'=').replace(/；/g,';').replace(/log₂/g,'log2')
 const eq=q.split(';'),steps=[],guards=[]
 let result='',graph='',approx='',checked=false,outcome,candidatesOnly=false
 if(op==='solve'&&eq.length>1){
   if(eq.length>3||eq.some(s=>s.split('=').length!==2))fail()
   const vars=['x','y','z'].slice(0,eq.length),rows=eq.map(s=>{
     const [a,b]=s.split('=').map(t=>read(t))
     const la=R.linear(a,vars),lb=R.linear(b,vars),r=la.map((v,i)=>R.sub(v,lb[i]))
     return [...r.slice(1),R.neg(r[0])]
   })
   const solved=R.eliminate(rows)
   steps.push(...rows.map(r=>r.slice(0,-1).map(R.str).join('  ')+' | '+R.str(r.at(-1))),...solved.steps)
   if(solved.inconsistent){outcome='none';result='∅'}
   else if(solved.rank!==vars.length){outcome='many';result='∞'}
   else{result='[{'+vars.map((v,i)=>v+' => '+R.str(solved.m[i].at(-1))).join(', ')+'}]';checked=true}
 }else if(op==='solve'&&q.includes('=')){
   if(q.split('=').length!==2)fail()
   const [a,b]=q.split('=').map(t=>read(t))
   if([...variables(a),...variables(b)].some(x=>x!=='x'))fail()
   guards.push(...conditions(a,op),...conditions(b,op))
   graph=shown(a)+'-('+shown(b)+')'
   if(a.t==='call'&&a.fn==='sqrt'){
     guards.push({node:b,rel:'≥',text:shown(b)+' ≥ 0'})
     steps.push(shown(b)+' ≥ 0',shown(a.a)+' = ('+shown(b)+')²')
     const squared={t:'bin',op:'^',a:b,b:{t:'num',raw:'2',v:2}}
     const radical=rootProof(a.a,squared)
     if(radical&&!radical.outcome){steps.push(...radical.steps);for(const r of radical.roots)if(rootExcluded(r,guards))steps.push('✗ '+r)}
   }
   const proof=rootProof(a,b)
   if(proof?.outcome){
     // Rational identities are valid on the original expression's domain.
     outcome=proof.outcome;result=outcome==='none'?'∅':'ℝ';steps.push(...proof.steps)
   }else{
     let roots
     if(proof){roots=proof.roots;steps.push(...proof.steps)}
     else{
       candidatesOnly=true
       const set=N.solve(toCas(a)+'='+toCas(b),'x')
       if(set.partial||set.unsolved===true||!set._elements?.length)fail()
       roots=set._elements.map(r=>toApp(r.text()))
     }
     const unique=roots.filter((r,i)=>roots.indexOf(r)===i)
     const excluded=unique.filter(r=>{try{return rootExcluded(r,guards)}catch{return false}})
     if(excluded.length)steps.push('✗ '+excluded.join(', '))
     roots=unique.filter(r=>!excluded.includes(r)).filter(r=>{try{return verifyRoot(r,a,b,guards)}catch{return false}})
     if(!roots.length){if(proof&&excluded.length===unique.length){outcome='none';result='∅';steps.push('∅')}else fail()}
     if(proof&&roots.length+excluded.length!==unique.length)fail()
     if(roots.length){
       const nums=roots.map(r=>fmt(casValue(r)))
       result='x ∈ {'+roots.join(', ')+'}';approx=nums.join(', ')===roots.join(', ')?'':nums.join(', ')
       if(!steps.length)steps.push(graph+' = 0')
       for(const r of roots){const x=casValue(r);steps.push('x = '+r+' → '+fmt(numeric(a,{x}))+' ≈ '+fmt(numeric(b,{x})))}
       checked=true
     }
   }
 }else{
   if(/[=;]/.test(q))fail()
   const ast=read(q),vars=variables(ast)
   if([...vars].some(x=>x!=='x'))fail()
   guards.push(...conditions(ast,op));graph=shown(ast)
   const src=toCas(ast)
   if(op==='solve'&&!vars.size){
     const val=numeric(ast)
     if(!Number.isFinite(val))fail()
     try{result=finiteResult(toApp(N(src).text('fractions')));if(!close(casValue(result),val))fail()}
     catch{result='≈ '+fmt(val)}
     approx=result.startsWith('≈')||result===fmt(val)?'':fmt(val)
   }else if(op==='limit'){
     if(typeof at!=='string'||!/^[-+]?(?:\d{1,6}(?:\.\d{1,8})?|\.\d{1,8})$/.test(at))fail()
     result=finiteResult(toApp(N.limit(src,'x',at).text('fractions')))
     const val=casValue(result);limitCheck(ast,+at,val)
     approx=result===fmt(val)?'':fmt(val);steps.push('lim (x → '+at+')  '+q)
   }else if(op==='diff'){
     result=finiteResult(toApp(N.diff(src,'x').text('fractions')))
     calculusCheck(op,ast,result,guards);steps.push('d/dx ('+q+') = '+result)
     // A derivative may have a smaller domain than the original. The graph is linked to its source conditions.
     graph=result
   }else if(op==='int'){
     // Natural logarithms of absolute values are the real antiderivative of reciprocal forms.
     // Transform every real log in the candidate antiderivative and verify by numerical differentiation.
     let integral=finiteResult(toApp(N.integrate(src,'x').text('fractions')))
     const t=read(integral,2000)
     function realLog(node){if(node.a)realLog(node.a);if(node.b)realLog(node.b);if(node.t==='call'&&node.fn==='ln'&&node.a.t!=='num'&&variables(node.a).size&&!(node.a.t==='call'&&node.a.fn==='abs'))node.a={t:'call',fn:'abs',a:node.a}}
     realLog(t);integral=shown(t)
     calculusCheck(op,ast,integral,guards)
     result=integral+' + C';steps.push('∫ ('+q+') dx = '+result,'d/dx ('+integral+') ≈ '+q)
   }else{
     result=finiteResult(toApp(N.simplify(src).text('fractions')))
     const t=read(result,2000)
     let checks=0
     for(const x of [-5,-2,-1,-.123,.21,1,2.5,5]){
       const a=numeric(ast,{x})
       if(Number.isFinite(a)){if(!close(a,numeric(t,{x})))fail();checks++}
     }
     if(!checks)fail()
     if(result!==q)steps.push(q+' = '+result)
   }
 }
 finiteResult(result)
 const domain=[]
 for(const c of guards){if(!variables(c.node).size){if(!holds(c,{}))fail()}else if(!domain.includes(c.text))domain.push(c.text)}
 // Do not draw a symbolic result with the original domain silently removed; for derivatives with restrictions
 // keep conditions beside the result and disable the graph shortcut until the graph supports restricted domains.
 if(op==='diff'&&domain.length)graph=''
 return {q,result,steps:[...new Set(steps)],domain,graph,checked,approx,outcome,candidatesOnly}
}
if(typeof self!=='undefined')self.onmessage=e=>{try{self.postMessage(solve(e.data))}catch{self.postMessage({error:true})}}
module.exports={solve}
