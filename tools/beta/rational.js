// Exact rational arithmetic for proof of low-degree real polynomial equations and linear systems.
// Bounded operations; on unsupported expressions the symbolic solver can attempt a checked answer.
const abs=n=>n<0n?-n:n
function gcd(a,b){a=abs(a);b=abs(b);while(b){const t=a%b;a=b;b=t}return a||1n}
function Q(n,d=1n){if(!d)throw Error('division');if(d<0n){n=-n;d=-d}const g=gcd(n,d);n/=g;d/=g;if(abs(n).toString().length>160||d.toString().length>160)throw Error('size');return {n,d}}
const Z=Q(0n),O=Q(1n)
const add=(a,b)=>Q(a.n*b.d+b.n*a.d,a.d*b.d), neg=a=>Q(-a.n,a.d), sub=(a,b)=>add(a,neg(b)),mul=(a,b)=>Q(a.n*b.n,a.d*b.d),div=(a,b)=>Q(a.n*b.d,a.d*b.n)
const str=a=>a.d===1n?String(a.n):'('+a.n+'/'+a.d+')'
function number(s){
 const m=String(s).match(/^(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);if(!m||!(m[1]||m[2]))throw Error('num')
 const e=Number(m[3]||0)-(m[2]||'').length
 if(Math.abs(e)>60||m[1].length+(m[2]||'').length>32)throw Error('size')
 const n=BigInt((m[1]+(m[2]||''))||0)
 return e>=0?Q(n*10n**BigInt(e)):Q(n,10n**BigInt(-e))
}
const zero=p=>p.every(a=>!a.n)
const trim=p=>{while(p.length>1&&!p[p.length-1].n)p.pop();return p}
const pa=(a,b)=>trim(Array.from({length:Math.max(a.length,b.length)},(_,i)=>add(a[i]||Z,b[i]||Z)))
const pn=a=>a.map(neg)
function pm(a,b){if(a.length+b.length>19)throw Error('degree');const p=Array(a.length+b.length-1).fill(Z);for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)p[i+j]=add(p[i+j],mul(a[i],b[j]));return trim(p)}
function rational(t){
 if(t.t==='num')return [[number(t.raw)],[O]]
 if(t.t==='var'&&t.name==='x')return [[Z,O],[O]]
 if(t.t==='un'){const [a,b]=rational(t.a);return [pn(a),b]}
 if(t.t!=='bin')throw Error('non-rational')
 const [a,b]=rational(t.a),[c,d]=rational(t.b)
 if(t.op==='+')return [pa(pm(a,d),pm(c,b)),pm(b,d)]
 if(t.op==='-')return [pa(pm(a,d),pn(pm(c,b))),pm(b,d)]
 if(t.op==='*')return [pm(a,c),pm(b,d)]
 if(t.op==='/'){if(zero(c))throw Error('undefined');return [pm(a,d),pm(b,c)]}
 if(t.op==='^'){
   if(c.length!==1||d.length!==1)throw Error('power')
   const e=div(c[0],d[0]);if(e.d!==1n||abs(e.n)>12n)throw Error('power')
   if(e.n<0n&&zero(a))throw Error('undefined')
   let num=[O],den=[O]
   for(let i=0n;i<abs(e.n);i++){num=pm(num,e.n<0n?b:a);den=pm(den,e.n<0n?a:b)}
   return [num,den]
 }
 throw Error('operator')
}
function constant(t){const [a,b]=rational(t);if(a.length!==1||b.length!==1)throw Error('variable');return div(a[0],b[0])}
function difference(a,b){const [p,q]=rational(a),[r,s]=rational(b);return pa(pm(p,s),pn(pm(r,q)))}
function linear(t,vars){
 if(t.t==='num')return [number(t.raw),...vars.map(()=>Z)]
 if(t.t==='var'&&vars.includes(t.name))return [Z,...vars.map(k=>k===t.name?O:Z)]
 if(t.t==='un')return linear(t.a,vars).map(neg)
 if(t.t!=='bin')throw Error('not linear')
 const a=linear(t.a,vars),b=linear(t.b,vars),ac=zero(a.slice(1)),bc=zero(b.slice(1))
 if(t.op==='+'||t.op==='-')return a.map((v,i)=>t.op==='+'?add(v,b[i]):sub(v,b[i]))
 if(t.op==='*'&&(ac||bc))return (ac?b:a).map(v=>mul(v,(ac?a:b)[0]))
 if(t.op==='/'&&bc)return a.map(v=>div(v,b[0]))
 throw Error('not linear')
}
function eliminate(rows){
 const m=rows.map(r=>r.slice()),n=m[0].length-1,steps=[],cols=[];let pivot=0
 const fmt=r=>r.slice(0,-1).map(str).join('  ')+' | '+str(r[n])
 for(let c=0;c<n&&pivot<m.length;c++){
   const j=m.findIndex((r,i)=>i>=pivot&&r[c].n!==0n);if(j<0)continue
   if(j!==pivot){[m[j],m[pivot]]=[m[pivot],m[j]];steps.push('R'+(pivot+1)+' ↔ R'+(j+1))}
   const p=m[pivot][c]
   if(p.n!==p.d){m[pivot]=m[pivot].map(v=>div(v,p));steps.push('R'+(pivot+1)+' ÷ '+str(p)+' → '+fmt(m[pivot]))}
   for(let i=0;i<m.length;i++)if(i!==pivot&&m[i][c].n){const k=m[i][c];m[i]=m[i].map((v,j)=>sub(v,mul(k,m[pivot][j])));steps.push('R'+(i+1)+' − '+str(k)+' R'+(pivot+1)+' → '+fmt(m[i]))}
   cols.push(c);pivot++
 }
 const inconsistent=m.some(r=>zero(r.slice(0,n))&&r[n].n)
 return {m,steps,rank:pivot,cols,inconsistent}
}
module.exports={Q,Z,O,add,sub,neg,mul,div,str,number,constant,difference,linear,eliminate}
