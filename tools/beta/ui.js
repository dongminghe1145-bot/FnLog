(()=>{
const D={
solve:'解题|解題|Solve|解く',diff:'求导|求導|Derivative|微分',int:'积分|積分|Integral|積分',limit:'极限|極限|Limit|極限',
hint:'实数 · 弧度制 · 方程间用 ; 分隔|實數 · 弧度制 · 方程間用 ; 分隔|Real numbers · Radians · Separate equations with ;|実数・ラジアン・式は ; で区切る',
run:'开始计算|開始計算|Calculate|計算する',stop:'取消|取消|Cancel|中止',answer:'结果|結果|Result|結果',steps:'查看过程|查看過程|Working|計算過程',plot:'查看图像|查看圖像|Graph|グラフ',save:'记笔记|記筆記|Add to notes|ノートへ',
find:'本机搜索|本機搜尋|Local search|端末内検索',full:'完整备份|完整備份|Full backup|完全バックアップ',
warn:'包含个人笔记和笔迹，文件未加密。确认导出？|包含個人筆記和筆跡，檔案未加密。確認匯出？|Unencrypted file includes notes and handwriting. Export?|ノートと筆跡を暗号化せず書き出しますか？',
fail:'暂未求得可靠结果，请检查输入或换一种写法。|暫未求得可靠結果，請檢查輸入。|No reliable result. Check the expression or try another form.|信頼できる結果が得られません。入力を確認してください。',
candidate:'已验证的候选解（不保证完整）|已驗證的候選解（不保證完整）|Verified candidates (may be incomplete)|確認済みの候補解（完全性未確認）',
proven:'已代回验证|已代回驗證|Verified by substitution|代入して確認済み',
ok:'已代回数值验证 · 可能还有其他解|已代回數值驗證 · 可能還有其他解|Numerically checked · Other solutions may exist|代入して数値確認済み・他の解の可能性あり',
timeout:'计算超时|計算逾時|Time limit reached|時間切れ',local:'仅供参考，请核对原式定义域|僅供參考，請核對原式定義域|Check the original domain|元の定義域を確認してください',
restore:'包含私人数据，将替换同名项目。继续？|包含私人資料，將替換同名項目。繼續？|Contains private data. Replace matching items?|個人データを含みます。同じ項目を上書きしますか？',
}
const tr=k=>(D[k]||k+'|'+k+'|'+k+'|'+k).split('|')[Math.max(0,['zh-CN','zh-HK','en-US','ja-JP'].indexOf(document.documentElement.lang))]
window.solTr=tr
let op='solve',job,alarm,last
const $=k=>document.getElementById(k),q=$('solQ')
function reset(){
 clearTimeout(alarm);job?.terminate();job=null;last=null;preview("")
 $('solRun').disabled=false;$('solStop').hidden=true
 $('solActions').hidden=$('solDetail').hidden=$('solDomain').hidden=true;$('solDomain').textContent='';$('solAnswer').textContent='—';$('solCheck').textContent=''
}
const samples={solve:['2x+1=5','sqrt(x+2)=x','x+y=3;x-y=1','2x+3x'],int:['x^2','cos(x)'],diff:['x^3','sin(x)'],limit:['sin(x)/x','(x^2-1)/(x-1)']}
function add(el,text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;el.append(b);return b}
function render(){
 document.querySelectorAll('[data-tr]').forEach(e=>e.textContent=tr(e.dataset.tr))
 for(const el of document.querySelectorAll('[data-module=solve] span,[data-start=solve] span,#tab-solve span'))el.textContent=tr('solve')
 if($('homeModule').value==='solve')$('startName').textContent=tr('solve')
 if(!$('panel-solve').hidden)$('appTopbarTitle').textContent=tr('solve')
 q.setAttribute('aria-label',tr('solve'));$('solAt').setAttribute('aria-label',tr('limitPoint'));$('solFind').setAttribute('aria-label',tr('find'))
 $('solMode').replaceChildren();$('solSamples').replaceChildren();$('solLim').hidden=op!=='limit'
 for(let key of ['solve','diff','int','limit'])add($('solMode'),tr(key),()=>{reset();op=key;render()}).setAttribute('aria-pressed',op===key)
 for(let s of samples[op])add($('solSamples'),s,()=>{reset();q.value=s;$('solAt').value=s.includes('x-1')?'1':'0'})
}
document.addEventListener('fnzhi:langchange',()=>{if(job)reset();render();if(last)paintResult(last)})
document.addEventListener('fnzhi:tabchange',()=>{if(!$('panel-solve').hidden)render()})
q.oninput=$('solAt').oninput=$('solStop').onclick=reset
$('solForm').onsubmit=e=>{
 e.preventDefault();reset();$('solAnswer').textContent='…';$('solRun').disabled=true;$('solStop').hidden=false
 function fail(k){reset();$('solAnswer').textContent=tr(k)}
 try{
 const url=URL.createObjectURL(new Blob([$('solverCode').textContent],{type:'text/javascript'}))
 job=new Worker(url);URL.revokeObjectURL(url);const current=job
 alarm=setTimeout(()=>fail('timeout'),4000)
 job.onerror=()=>{if(job===current)fail('fail')}
 job.onmessage=({data:r})=>{
  if(job!==current)return
  reset();if(r.error)return fail('fail')
  last=r;paintResult(r)
 }
 job.postMessage({op,q:q.value,at:$('solAt').value})
 }catch{fail('fail')}
}
function paintResult(r){
 const key=r.outcome==='all'&&r.domain?.length?'restrictedAll':r.outcome
 $('solAnswer').textContent=(key?tr(key):(r.candidatesOnly?tr('candidate')+' · ':'')+r.result)+(r.approx&&r.approx!==r.result?' ≈ '+r.approx:'')
 $('solCheck').textContent=tr(r.checked?(r.candidatesOnly?'ok':'proven'):'local')
 $('solDomain').hidden=!r.domain?.length
 $('solDomain').textContent=r.domain?.length?tr('domain')+' · '+r.domain.join(' ; '):''
 preview(r.graph)
 $('solSteps').replaceChildren()
 for(const s of r.steps){const li=document.createElement('li');li.textContent=s;$('solSteps').append(li)}
 $('solDetail').hidden=!r.steps.length;$('solActions').hidden=false;$('solPlot').hidden=!r.graph||$('solPreview').hidden
}
$('solSave').onclick=()=>{if(last)window.deskAPI.note(null,last.q.slice(0,60),[tr(op)+' · RAD',last.q,...(last.domain?.length?[tr('domain')+' · '+last.domain.join(' ; ')]:[]),...last.steps,last.outcome==='all'&&last.domain?.length?tr('restrictedAll'):last.outcome?tr(last.outcome):(last.candidatesOnly?tr('candidate')+' · ':'')+last.result].join("\n"),null,{op,q:last.q,at:$("solAt").value})}
$('solPlot').onclick=()=>{try{window.deskAPI.plot(last.graph)}catch{FnLogApp.toast(tr('fail'))}}
$('solFind').oninput=()=>{
 const v=$('solFind').value.trim().toLowerCase(),out=$('solHistory');out.replaceChildren();if(!v)return
 for(const [name,fn] of window.deskAPI.entries())if(name.toLowerCase().includes(v)&&out.children.length<40)add(out,name.slice(0,96),fn)
}
render()
})()
