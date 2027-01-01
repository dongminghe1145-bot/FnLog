// Shared whitelist and validators for export, restore and boot recovery.
(()=>{
const ordinary=['fnzhi.lang','fnzhi.start.v1','fnzhi.formulas.fav.v1','mathlab.calc.history.v1','fnzhi.session.v1','fnzhi.onboard.v1','fnzhi.vars','fnzhi.timer.state','fnzhi.timer.stats','fnzhi.theme','mathlab.rates.cny.v1','fnlog.motion','fnlog.tap','fnlog.vibe','fnlog.alert','fnlog.sound']
const privateKeys=['notes.private.v1','ink.private.enabled.v1','ink.private.bank.v1']
const journal='fnlog.restore.journal.v2'
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const str=(x,n=32000)=>typeof x==='string'&&x.length<=n
const num=x=>typeof x==='number'&&Number.isFinite(x)
const range=(x,a,b)=>num(x)&&x>=a&&x<=b
const opt=(x,f)=>x==null||f(x)
const modes=['calc','graph','convert','hand','equation','timer','stats','formula','notes','solve']
const legalName=s=>/^[a-z][a-z0-9_]{0,239}$/i.test(s)&&!['__proto__','constructor','prototype','tostring','valueof'].includes(s.toLowerCase())
function valid(key,raw,full){
 if(!ordinary.includes(key)&&!(full&&privateKeys.includes(key)))return false
 if(!str(raw,4*1024*1024))return false
 if(key==='fnzhi.lang')return ['zh-CN','zh-HK','en-US','ja-JP'].includes(raw)
 if(key==='fnlog.motion')return ['lite','full','off'].includes(raw)
 if(/^fnlog\.(tap|vibe|alert|sound)$/.test(key)||key==='ink.private.enabled.v1')return ['0','1'].includes(raw)
 let v;try{v=JSON.parse(raw)}catch{return false}
 if(key==='fnzhi.start.v1')return modes.includes(v)
 if(key==='fnzhi.formulas.fav.v1')return Array.isArray(v)&&v.length<=1000&&v.every(x=>str(x,400))
 if(key==='mathlab.calc.history.v1')return Array.isArray(v)&&v.length<=200&&v.every(r=>obj(r)&&str(r.expr,260)&&str(r.result,1000)&&opt(r.ansValue,num)&&opt(r.angle,x=>['deg','rad'].includes(x)))
 if(key==='notes.private.v1')return Array.isArray(v)&&v.length<=5000&&v.every(n=>obj(n)&&str(n.title,400)&&str(n.text,32000)&&range(n.time,0,8640000000000000)&&
   opt(n.clip,c=>obj(c)&&str(c.expr,800)&&(c.kind==='calc'&&str(c.result,1000)&&opt(c.mode,x=>['deg','rad'].includes(x))&&opt(c.ansValue,num)||c.kind==='graph'&&['k','b','min','max','step'].every(k=>num(c[k]))&&c.min<c.max&&c.step>0))&&
   opt(n.solve,r=>obj(r)&&['solve','diff','int','limit'].includes(r.op)&&str(r.q,220)&&str(r.at,14)))
 if(!obj(v))return false
 switch(key){
 case 'ink.private.bank.v1':return Object.entries(v).every(([k,a])=>[...'0123456789x+−×÷.()π'].includes(k)&&Array.isArray(a)&&a.length>0&&a.length<=20&&a.every(r=>Array.isArray(r)&&r.length===64&&r.every(n=>Number.isInteger(n)&&range(n,0,255))))
 case 'fnzhi.session.v1':return Object.entries(v).every(([k,x])=>k==='tab'?modes.includes(x):['graphExpr','baseInput','baseFrom','rateAmount','statsData','regX','regY'].includes(k)&&str(x,32000))
 case 'fnzhi.onboard.v1':return typeof v.done==='boolean'
 case 'fnzhi.vars':return obj(v.values)&&obj(v.functions)&&Object.entries(v.values).every(([k,n])=>legalName(k)&&num(n))&&Object.entries(v.functions).every(([k,f])=>legalName(k)&&obj(f)&&str(f.body,800)&&f.body.trim())
 case 'fnzhi.timer.state':return v.version===1&&['running','paused','idle','completed'].includes(v.status)&&['stopwatch','countdown','pomodoro'].includes(v.mode)&&opt(v.phase,x=>['focus','short','long'].includes(x))&&
   ['cycleCount','startedAt','baseRemainingMs','remainingMs','pausedDurationMs','elapsedBeforeMs','elapsedMs','lapLastTotal','nextLapIndex','phaseStartedDurationMs','savedAt'].every(k=>opt(v[k],n=>range(n,0,1e15)))&&
   opt(v.config,c=>obj(c)&&['focus','short','long'].every(k=>range(c[k],1,120)))&&opt(v.countdownInputs,c=>obj(c)&&range(c.h,0,99)&&range(c.m,0,59)&&range(c.s,0,59))&&
   opt(v.laps,a=>Array.isArray(a)&&a.length<=100&&a.every(l=>obj(l)&&['index','total','split'].every(k=>range(l[k],0,1e15))))&&
   opt(v.bootCount,n=>range(n,-1,1e9))&&opt(v.bootBase,num)&&opt(v.runId,s=>str(s,80))
 case 'fnzhi.timer.stats':return str(v.date,40)&&range(v.completed,0,1e9)&&range(v.focusMinutes,0,1e12)
 case 'fnzhi.theme':return ['auto','light','dark'].includes(v.mode)&&opt(v.accent,s=>typeof s==='string'&&/^#[\da-f]{6}$/i.test(s))
 case 'mathlab.rates.cny.v1':return obj(v.rates)&&Object.values(v.rates).every(x=>num(x)&&x>0)&&opt(v.updated,x=>str(x,400))
 default:return false
 }
}
function collect(full){
 const result={}
 for(const k of full?[...ordinary,...privateKeys]:ordinary){
   const raw=localStorage.getItem(k)
   if(raw!==null){if(!valid(k,raw,full))throw Error('invalid '+k);result[k]=raw}
 }
 return result
}
function recover(){
 let raw
 try{
   raw=localStorage.getItem(journal);if(raw===null)return true
   const rows=JSON.parse(raw)
   if(!Array.isArray(rows)||rows.length>ordinary.length+privateKeys.length||!rows.every(r=>Array.isArray(r)&&r.length===2&&(ordinary.includes(r[0])||privateKeys.includes(r[0]))&&(r[1]===null||str(r[1],4*1024*1024))))throw Error('journal')
   for(const [k,old] of rows){
     // Unchanged entries must not consume quota or fail due to a blocked setter.
     if(localStorage.getItem(k)===old)continue
     if(old===null)localStorage.removeItem(k);else localStorage.setItem(k,old)
     if(localStorage.getItem(k)!==old)throw Error('storage')
   }
   localStorage.removeItem(journal);return true
 }catch{return raw==null}
}
function restore(entries){
 if(localStorage.getItem(journal)!==null)throw Error('recovery pending')
 const changed=entries.filter(([k,v])=>localStorage.getItem(k)!==v)
 const undo=changed.map(([k])=>[k,localStorage.getItem(k)])
 // Write undo before mutation. If there is insufficient storage, refuse safely.
 localStorage.setItem(journal,JSON.stringify(undo))
 try{
   for(const [k,v] of changed){localStorage.setItem(k,v);if(localStorage.getItem(k)!==v)throw Error('storage')}
   localStorage.removeItem(journal)
 }catch(e){recover();throw e}
}
const ok=recover()
window.fnBackup={valid,collect,restore,recover,ordinary,privateKeys,journal}
if(!ok){
 window.__fnRestoring=true
 window.addEventListener('DOMContentLoaded',()=>{
   const el=document.createElement('div')
   el.style.cssText='position:fixed;inset:0;z-index:2147483647;padding:32px;background:#111;color:#fff;display:grid;place-content:center;gap:20px'
   const p=document.createElement('p');p.textContent='备份恢复未完成。请保留原备份并重试。 / Restore interrupted. Keep the original backup and retry.'
   const button=document.createElement('button');button.textContent='重试 / Retry';button.onclick=()=>location.reload()
   el.append(p,button);document.body.append(el)
 })
}
})()
