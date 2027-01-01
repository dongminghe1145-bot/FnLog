from pathlib import Path as P
import subprocess,html,json
subprocess.run(['python3','shared-syntax.py'],check=True)
subprocess.run(['node_modules/.bin/esbuild','worker.js','--bundle','--minify','--outfile=engine.js'],check=True)
s=P('baseline').read_text().replace('1.2.2','2.0 Beta 2')
def sub(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
tab=next(l for l in s.splitlines() if 'id="tab-notes"' in l)
sub(tab,tab+'\n'+tab.replace('notes','solve').replace('笔记','解题').split('<rect')[0]+'<path d="M4 12h4l3 7 4-15h7"/></svg><span>解题</span></button>')
sub('<section class="panel" id="panel-notes"',P('panel').read_text()+'<section class="panel" id="panel-notes"')
sub("const MODULES = [","const MODULES = [['solve','解题'],")
sub("notes:'笔记'","notes:'笔记',solve:'解题'")
sub("'formula','notes']","'formula','notes','solve']")
sub("'导出备份': [","'解题':['解題','Solve','解く'], '完整备份':['完整備份','Full backup','完全バックアップ'], '导出备份': [")
sub("const exportData = async",P('backups').read_text()+"\nconst exportData = async")
sub("/^(fnzhi|mathlab)\\./.test(key)","(/^(fnzhi|mathlab)\\./.test(key)||key==='fnlog.motion')")
sub('file.size > 2 *','file.size > 16 *')
sub("function valid(key,raw) {","function valid(key,raw,full) { if(full&&privateKeys.includes(key))return privateValid(key,raw);if(key==='fnlog.motion')return ['lite','full','off'].includes(raw);")
sub('const entries=Object.entries(payload.data)',"""const full=payload.kind==='full';
        if((full&&payload.schema!==2)||(!full&&(payload.kind||payload.schema)))throw Error();
        const entries=Object.entries(payload.data)""")
sub('=>valid(k,v)', '=>valid(k,v,full)')
sub("window.confirm(msg('仅替换","window.confirm(full?window.solTr('restore')+'\\n'+payload.exportedAt+' · '+entries.length+' / 📝 '+JSON.parse(payload.data['notes.private.v1']||'[]').length:msg('仅替换")
sub('actions.append(exportButton, importButton, input);',"""const fullBtn=document.createElement('button');fullBtn.className='ghost-btn';fullBtn.textContent='完整备份';fullBtn.id='fullBackup';fullBtn.onclick=fullExport;
    actions.append(exportButton, importButton,fullBtn,input);""")
sub('不上传、不随备份导出','不上传，仅完整备份包含笔迹')
sub('不上傳或匯出','不上傳，僅完整備份包含筆跡')
sub('Never uploaded or exported.','Never uploaded. Included in full backups only.')
sub('送信・エクスポートなし','送信なし。完全バックアップのみ含む')
sub("row.append(btn(t('编辑')","""row.append(btn('Markdown',()=>window.saveMarkdown('# '+n.title+'\\n\\n'+n.text+'\\n\\n'+describe(n.clip))),btn(t('编辑')""")
sub('localize();\n})();\n</script></body>',"""localize();
window.deskAPI={note:startNote,plot:expr=>{app.validateGraphExpression(expr);graph.recallGraph({expr,k:1,b:0,min:-5,max:5,step:1});app.switchTab('graph')},
entries:()=>[
...notes.map(n=>[n.title+' '+n.text,()=>startNote(n.clip,n.title,n.text,n)]),
...formulas.map(([c,title,eq])=>[t(title)+' '+eq,()=>{onlyFav=false;category='全部';id('findFormula').value=t(title);showFormulas();app.switchTab('formula')}]),
...read('mathlab.calc.history.v1',[]).map(n=>[n.expr+' = '+n.result,()=>openClip({...n,kind:'calc'})]),
...Object.entries(read('fnzhi.vars',{}).functions||{}).map(([k,f])=>[k+' '+f.body,()=>{app.switchTab('graph');id('graphExpr').value=f.body;id('graphExpr').dispatchEvent(new Event('input'))}]),
...Object.entries(names).map(([k,n])=>[id('tab-'+k).textContent,()=>app.switchTab(k)])]}
})();
</script><script type="text/plain" id="solverCode">"""+P('engine.js').read_text()+'</script><script>'+P('ui.js').read_text().replace('render()\n})()',P('integration').read_text()+'render()\n})()')+'</script></body>')
licenses=[]
for p in sorted(P('node_modules').iterdir()):
 if not (p/'package.json').exists() or p.name=='esbuild':continue
 m=json.loads((p/'package.json').read_text())
 licenses.append(p.name+' '+m['version']+' '+m.get('license','MIT').split(' OR ')[0])
 for l in [*p.glob('LICEN*'),*p.glob('NOTICE')]:licenses.append(l.read_text())
sub('<details id="releaseInfo">','<details><summary>Open source licenses</summary><pre data-no-i18n style="white-space:pre-wrap;overflow-wrap:anywhere">'+html.escape('\n'.join(licenses))+'</pre></details><details id="releaseInfo">')
sub('const tap = () => {',"""const tap = () => {
      if(localStorage.getItem('fnlog.tap')==='0')return;""")
sub("||key==='fnlog.motion')","||/^fnlog[.](motion|tap|vibe|alert|sound)$/.test(key))")
sub("if(key==='fnlog.motion')return","if(/^fnlog[.](tap|vibe|alert|sound)$/.test(key))return ['0','1'].includes(raw);if(key==='fnlog.motion')return")
sub("const now = () => Date.now();","""const native=window.FnLogAndroid;
  const boot=native?.uptimeMs?Date.now()-native.uptimeMs():0;
  const bootCount=native?.bootCount?native.bootCount():-1;
  const now=()=>native?.uptimeMs?boot+native.uptimeMs():Date.now();
  let runId='';
  const newRun=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const flag=k=>localStorage.getItem('fnlog.'+k)!=='0';
  window.flipClock=()=>toggleMode(mode);
  window.updateRunningClock=()=>{if(status==='running')persist()};""")
sub("    playChime();\n    vibrate();","""    if(!native?.syncClockPlan||window.nativeClockFailed){if(flag('sound'))playChime();if(flag('vibe'))vibrate()}""")
sub("      savedAt: now()", "      savedAt: now(), bootBase:boot, bootCount, runId")
sub("const ok = writeJSON(STORAGE_KEY, snapshot);","""const ok = writeJSON(STORAGE_KEY, snapshot);
    if(native?.syncClockPlan){
      const state=status==='running'?'running':status==='completed'?'completed':'stop';
      const deadline=Math.round((mode==='stopwatch'?startedAt-elapsedBeforeMs:startedAt+baseRemainingMs)-boot);
      native.syncClockPlan(JSON.stringify({state,runId,mode,phase,cycle:cycleCount,deadline,...config,lang:document.documentElement.lang,sound:flag('sound'),vibe:flag('vibe'),alert:flag('alert')}));
    }""")
sub("    ensureTicker();\n    persist();\n    render({ syncInputs: true });\n    tick();","    runId=newRun();\n    ensureTicker();\n    persist();\n    render({ syncInputs: true });\n    tick();")
sub("    if (status === 'running') {\n      startedAt = Number.isFinite(Number(saved.startedAt))", """    runId=typeof saved.runId==='string'?saved.runId:'';
    if(status==='running'&&native?.uptimeMs && (!runId||bootCount<0||bootCount!==saved.bootCount||!Number.isFinite(saved.bootBase)||!Number.isFinite(saved.startedAt)||saved.startedAt-saved.bootBase<0||saved.startedAt-saved.bootBase>native.uptimeMs())){
      // After reboot or a legacy state with an unknown clock anchor, resume only on user request.
      status='paused';
    }
    if (status === 'running') {
      startedAt = Number.isFinite(Number(saved.startedAt))""")
sub("      if (!startedAt) { status = 'paused'; }", """      if(native?.uptimeMs)startedAt=startedAt-saved.bootBase+boot;
      if(!runId)runId=newRun();""")
sub("  if (status === 'running') {\n    ensureTicker();\n    tick();\n  }\n})();", """  if (status === 'running') {
    ensureTicker();
    tick();
    if(status==='running')persist();
  } else {
    if(status==='paused')persist();
    else native?.syncClockPlan?.(JSON.stringify({state:'stop'}));
  }
})();""")
sub("      baseRemainingMs += 60000;", "      const add=Math.min(60000,359999000-computedRemaining());\n      if(add<=0)return;\n      baseRemainingMs += add;")
sub("      remainingMs += 60000;", "      remainingMs = Math.min(359999000,remainingMs+60000);")
sub("row.append(btn('Markdown',","""if(window.FnLogAndroid?.printNote)row.append(btn('PDF',()=>window.FnLogAndroid.printNote(n.title+'\\n\\n'+n.text+'\\n\\n'+describe(n.clip))));
    row.append(btn('Markdown',""")
sub("    <p>修正连续计算、重根判定、记录恢复、备份导入与金额输入。</p>","    <p>Beta 2 · Stability</p>")
sub('const t=src=>english()?(deskEnglish[src]??src):src;',"""const variants="""+P('local.json').read_text()+""";
const t=src=>english()?(deskEnglish[src]??src):variants[src]?.[{'zh-HK':0,'ja-JP':1}[document.documentElement.lang]]??src;""")
sub("deskEnglish[cat],deskEnglish[title],deskEnglish[hint]","t(cat),t(title),t(hint),deskEnglish[cat],deskEnglish[title],deskEnglish[hint]")
sub('class="mini-lab" data-no-i18n','class="mini-lab"')
sub("'公式':['公式'", """'区间实验 · 积分与极值':['區間實驗 · 積分與極值','Interval · Integral & extrema','区間実験 · 積分と極値'],
'左端点':['左端點','Lower bound','左端点'],'右端点':['右端點','Upper bound','右端点'],'至':['至','to','～'],
'分析':['分析','Analyze','解析'],'清除标记':['清除標記','Clear marks','印を消す'],'▶ 播放 k':['▶ 播放 k','▶ Play k','▶ k を再生'],'Ⅱ 暂停':['Ⅱ 暫停','Ⅱ Pause','Ⅱ 一時停止'],
'记笔记':['記筆記','Add note','ノートへ'],
'在函数里加入 k，例如 k*sin(x)，再播放。':['先加入 k，例如 k*sin(x)。','Include k first, e.g. k*sin(x).','先に k を含めてください。例 k*sin(x)'],
'请设置至少两个 k 值。':['請設定至少兩個 k 值。','Set at least two k values.','k を2つ以上設定してください。'],
'仅用于连续、变化平缓的当前曲线，角度用弧度。蓝色为正，橙色为负。采样可能漏掉间断、振荡和极值。播放使用已设置的 k 范围和步长。':['僅適用連續平滑曲線，角度用弧度。藍正橙負。採樣可能遺漏間斷、振盪或極值。播放沿用 k 的範圍與步長。','For smooth continuous curves in radians. Blue is positive, orange negative. Sampling may miss discontinuities, oscillations or extrema. Playback uses the current k range and step.','滑らかな連続曲線用。角度はラジアン。青は正、橙は負。標本化で不連続点や振動、極値を見落とすことがあります。現在の k の範囲と刻みを使います。'],
'公式':['公式'""")
sub("areaText.textContent=['∫", """const labText=(a,b,c,d)=>({'zh-HK':b,'en-US':c,'ja-JP':d}[document.documentElement.lang]||a);
        areaText.textContent=['∫""")
sub("p.sign>0?'极大':'极小'","p.sign>0?labText('极大','極大','Max','極大'):labText('极小','極小','Min','極小')")
sub("result.more?'仅列出前 12 个候选点':result.peaks.length?'':'未检出内部极值'","result.more?labText('仅列出前 12 个候选点','僅列出前 12 個候選點','First 12 candidates','最初の12点のみ'):result.peaks.length?'':labText('未检出内部极值','未檢出內部極值','No interior extrema detected','区間内の極値なし')")
sub('async function fullExport(){','async function fullExport(encrypted=false){')
sub("if(!confirm(window.solTr('warn')))return","if(!encrypted&&!confirm(window.solTr('warn')))return")
sub("const body=JSON.stringify({app:'FnLog',schema:2","let body=JSON.stringify({app:'FnLog',schema:2")
sub("const file=new Blob([body]", """if(encrypted){const password=await passwordDialog(true);if(!password)return;body=await protect(body,password)}
 const file=new Blob([body]""")
sub("fullBtn.onclick=fullExport;","""fullBtn.onclick=()=>fullExport();
    const encrypted=fullBtn.cloneNode(false);encrypted.id='sealedBackup';encrypted.dataset.tr='sealed';encrypted.onclick=()=>fullExport(true);encrypted.hidden=!window.crypto?.subtle;""")
sub('importButton,fullBtn,input','importButton,fullBtn,encrypted,input')
sub("reader.onload = () => {\n      if(window.__fnRestoring)","reader.onload = async () => {\n      if(window.__fnRestoring)")
sub("const payload=JSON.parse(String(reader.result||'{}'));","""let payload=JSON.parse(String(reader.result||'{}'));
        if(payload?.kind==='sealed-v1'){
         const pass=await passwordDialog(false);if(!pass)return;
         try{payload=await unlock(payload,pass)}catch{return toast(window.solTr('wrong'))}
        }""")
sub("function startNote(c,title='',text='',record=null){","""let solveDraft=null;
function startNote(c,title='',text='',record=null,replay=null){""")
sub('edit=record;attach(c);','solveDraft=replay||record?.solve||null;edit=record;attach(c);')
sub('edit=null;attach(null);','solveDraft=null;edit=null;attach(null);')
sub('text,clip,time:Date.now()', 'text,clip,solve:solveDraft,time:Date.now()')
sub("if(window.FnLogAndroid?.printNote)row.append","""if(n.solve&&['solve','diff','int','limit'].includes(n.solve.op)&&typeof n.solve.q==='string'){
      const re=btn('↻',()=>window.replaySolve(n.solve));re.dataset.tr='replay';re.textContent=window.solTr?.('replay')||'↻';row.append(re)
    }
    if(window.FnLogAndroid?.printNote)row.append""")
sub("...Object.entries(names).map", """...Array.from(document.querySelectorAll('#themeSheet .theme-section-label,#themeSheet label,#themeSheet summary')).map(el=>[el.textContent.trim(),()=>{id('themeTrigger').click();el.scrollIntoView({block:'center'})}]),
...Object.entries(names).map""")
# Beta 2: recover incomplete restore before any module reads the storage.
start=s.index('  const collectKeys = () => {')
end=s.index('  const saveBlob',start)
s=s[:start]+"""  const collectKeys = () => window.fnBackup.collect(false);\n\n"""+s[end:]
start=s.index("const privateKeys=['notes.private.v1'")
end=s.index('async function fullExport',start)
s=s[:start]+s[end:]
start=s.index(' const data=collectKeys()',s.index('async function fullExport'))
end=s.index(' let body=JSON.stringify',start)
s=s[:start]+" const data=window.fnBackup.collect(true)\n"+s[end:]
# New exports are always importable; older backups may include unknown keys, which are ignored only after notifying the user.
start=s.index('      function valid(key,raw,full)')
end=s.index('      const undo=[];',start)
s=s[:start]+s[end:]
sub("const entries=Object.entries(payload.data).filter(([key])=>key!=='fnzhi.hand.ambig');","""const allowed=full?[...fnBackup.ordinary,...fnBackup.privateKeys]:fnBackup.ordinary;
        const entries=Object.entries(payload.data).filter(([key])=>allowed.includes(key));
        const unknown=Object.keys(payload.data).filter(k=>!allowed.includes(k)&&k!=='fnzhi.hand.ambig');
        if(unknown.some(k=>fnBackup.privateKeys.includes(k)))throw Error('private data in ordinary backup');
        if(unknown.length&&!window.confirm(window.solTr('unknownBackup')+' · '+unknown.length))return;""")
sub('=>valid(k,v,full)', '=>fnBackup.valid(k,v,full)')
# Restored timer progress is paused, never ring automatically on another device.
sub('window.__fnRestoring=true;\n        for(const [key,value] of entries){',"""window.__fnRestoring=true;
        const safeEntries=entries.map(([k,v])=>{
          if(k!=='fnzhi.timer.state')return [k,v];
          const t=JSON.parse(v);
          if(t.status==='running'){t.status='paused';t.startedAt=0;t.baseRemainingMs=t.remainingMs||0;t.elapsedBeforeMs=t.elapsedMs||0;delete t.runId;}
          return [k,JSON.stringify(t)]
        });
        window.fnBackup.restore(safeEntries);
        window.FnLogAndroid?.syncClockPlan?.(JSON.stringify({state:'stop'}));
        window.location.reload();
        return;
        for(const [key,value] of entries){""")
# remove dead old imports code
start=s.index('        for(const [key,value] of entries){',s.index('window.fnBackup.restore(safeEntries)'))
end=s.index('      }catch(error){',start)
s=s[:start]+s[end:]
start=s.index('        let recovered=true;',s.index('window.fnBackup.restore(safeEntries)'))
end=s.index('        const writing=',start)
s=s[:start]+"        const recovered=window.fnBackup.recover();\n"+s[end:]
sub('      const undo=[];\n      try{','      try{')
# handle async encrypted import racing with another restoration
sub("const full=payload.kind==='full';","if(window.__fnRestoring)return;\n        const full=payload.kind==='full';")
sub("const payload = {\n      app: 'FnLog',","try { const payload = {\n      app: 'FnLog',")
sub("await saveBlob(new Blob([text], { type: 'application/json' }), `fnlog-backup-${Date.now()}.json`, text);","await saveBlob(new Blob([text], { type: 'application/json' }), `fnlog-backup-${Date.now()}.json`, text); }catch{toast(window.solTr('backupFail'))}")
sub("if (window.FnLogAndroid) {\n      // Default", "if (window.FnLogAndroid) {\n      if(fallbackText!=null){toast(window.solTr('backupFail'));return;}\n      // Default")
sub("toast(ok === false ? '保存失败，请改用分享或复制' : '已保存到系统下载目录');","toast(ok === false ? window.solTr('backupFail') : '已保存到系统下载目录');")
# Keep backup and note export local even when a native save bridge is missing.
sub("      if (typeof File === 'function' && navigator.share && navigator.canShare)", "      if (fallbackText==null && typeof File === 'function' && navigator.share && navigator.canShare)")
sub("toast('Backup failed')","toast(window.solTr('backupFail'))")
sub("window.FnLogEnv = { values: {}, functions: {} };","window.FnLogEnv = { values: Object.create(null), functions: Object.create(null) };")
sub("const candidate = { values: {}, functions: {} };","const candidate = { values: Object.create(null), functions: Object.create(null) };")
# ensure invalid intermediate operands never cancel out into a finite answer in any module.
sub("const left = evaluate(current.a);","const left = evaluate(current.a);\n          if(!Number.isFinite(left))return failDomain('数值无法计算');")
sub(": evaluate(current.b);\n          switch (current.op)",": evaluate(current.b);\n          if(!Number.isFinite(right))return failDomain('数值无法计算');\n          switch (current.op)")
sub("const value = evaluate(current.a);\n          switch (current.fn)", "const value = evaluate(current.a);\n          if(!Number.isFinite(value))return failDomain('数值无法计算');\n          switch (current.fn)")
sub('<meta charset="UTF-8">','<meta charset="UTF-8">\n<script>'+P('backup-safety.js').read_text()+'</script>')
for dest in ['../../web/index.html','../../android/assets/index.html']:P(dest).write_text(s)
