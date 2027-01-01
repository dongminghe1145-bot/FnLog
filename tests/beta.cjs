const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME})
try{
const p=await b.newPage(),errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
await p.addInitScript(()=>{window.confirm=()=>true;window.FnLogAndroid={saveFile:(k,v)=>{window.file=JSON.parse(v);return true}}})
await p.goto('file://'+require('path').resolve(__dirname,'../web/index.html'))
await p.waitForTimeout(600)
for(const lang of ['zh-CN','zh-HK','ja-JP','en-US']){
 await p.evaluate(lang=>document.querySelector('[data-lang="'+lang+'"]').click(),lang)
 for(const width of [320,390,1024,1366]){
  await p.setViewportSize({width,height:850})
  const bad=await p.evaluate(async()=>{
   let issues=[]
   for(const tab of document.querySelectorAll('.tab')){
     FnLogApp.switchTab(tab.dataset.tab)
     await new Promise(resolve=>requestAnimationFrame(resolve))
     if(document.documentElement.scrollWidth>innerWidth+1)issues.push([tab.dataset.tab,document.documentElement.scrollWidth])
   }
   return issues
  })
  if(bad.length)errors.push([lang,width,bad])
 }
 console.log(lang,await p.evaluate(()=>[document.documentElement.lang,document.querySelector('#panel-formula h2').textContent,document.querySelector('#panel-solve h2').textContent]))
}
for(let [op,q,expected] of [[0,'2x+1=5','{2}'],[0,'1/3','0.333'],[0,'sqrt(x+2)=x','{2}'],[0,'x+y=3;x-y=1','x => 2'],[0,'2x+3x','5*x'],[1,'x^3','3*x^2'],[2,'x^2','+ C'],[3,'sin(x)/x','1'],[3,'1/x','No reliable'],[0,'alert(1)','No reliable'],[0,'x^2+1=0','No real solution'],[0,'x^2-2=0','1.414']]){
 await p.evaluate(([i,q])=>{FnLogApp.switchTab('solve');solMode.children[i].click();solQ.value=q;solRun.click()},[op,q])
 await p.waitForFunction(()=>!solRun.disabled)
 let result=await p.textContent('#solAnswer');console.log(q,result)
 assert(result.includes(expected))
}
await p.evaluate(()=>{solSave.click();saveNote.click();localStorage.setItem('fnlog.motion','lite');localStorage.setItem('ink.private.bank.v1',JSON.stringify({x:[Array(64).fill(123)]}));fullBackup.click()})
const data=await p.evaluate(()=>window.file)
assert(data.data['notes.private.v1'].includes('1.414')||data.data['notes.private.v1'].includes('1/2'))
assert(data.data['ink.private.bank.v1'])
assert.equal(data.data['fnlog.motion'],'lite')
await p.evaluate(()=>{dataActions.firstElementChild.click();localStorage.removeItem('notes.private.v1')})
assert(!await p.evaluate(()=>window.file.data['notes.private.v1']||window.file.data['ink.private.bank.v1']))
const load=async v=>p.setInputFiles('#dataActions input',{name:'x.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(v))})
await load({...data,data:{...data.data,'ink.private.bank.v1':'{"x":[[]]}'}})
await p.waitForTimeout(180)
assert(!await p.evaluate(()=>localStorage.getItem('notes.private.v1')))
await Promise.all([p.waitForEvent('load',{timeout:4000}),load(data)])
assert.equal(await p.evaluate(()=>localStorage.getItem('notes.private.v1')),data.data['notes.private.v1'])
console.log('backup passed')
assert(await p.evaluate(()=>!!JSON.parse(localStorage.getItem('notes.private.v1'))[0].solve))
await p.evaluate(()=>{FnLogApp.switchTab('notes');document.querySelector('#noteList [data-tr=replay]').click()})
assert.equal(await p.inputValue('#solQ'),'x^2-2=0')
await p.evaluate(()=>{solRun.click()})
await p.waitForFunction(()=>!solRun.disabled)
assert.equal(await p.evaluate(()=>solPreview.hidden),false)
await p.evaluate(()=>solPlot.click())
assert.equal(await p.evaluate(()=>document.querySelector('.tab.is-active').dataset.tab),'graph')
console.log('replay and graph passed')
await p.evaluate(()=>sealedBackup.click())
async function password(pass){
 await p.waitForSelector('dialog[open]')
 await p.evaluate(pass=>{
 let form=document.querySelector('dialog[open] form')
 for(const f of form.querySelectorAll('input'))f.value=pass
 form.requestSubmit()
 },pass)
}
await password('test-only-905')
await p.waitForFunction(()=>window.file?.kind==='sealed-v1')
const enc=await p.evaluate(()=>{localStorage.removeItem('notes.private.v1');return window.file})
assert(!JSON.stringify(enc).includes('notes.private'))
await load(enc);await password('incorrect-key');await p.waitForTimeout(750)
assert.equal(await p.evaluate(()=>localStorage.getItem('notes.private.v1')),null)
await load(enc)
await Promise.all([p.waitForEvent('load',{timeout:6000}),password('test-only-905')])
assert.equal(await p.evaluate(()=>localStorage.getItem('notes.private.v1')),data.data['notes.private.v1'])
console.log('encryption round-trip passed')
await p.evaluate(()=>{
 localStorage.setItem('fnlog.motion','full')
 const orig=Storage.prototype.setItem
 Storage.prototype.setItem=function(k,v){if(k==='fnlog.vibe')throw Error('quota');return orig.call(this,k,v)}
})
await load({app:'FnLog',data:{'fnlog.motion':'lite','fnlog.vibe':'0'}})
await p.waitForTimeout(350)
assert.equal(await p.evaluate(()=>localStorage.getItem('fnlog.motion')),'full')
console.log('rollback passed')
assert.deepEqual(errors,[])
}finally{await b.close()}
})()
