import {useEffect,useRef,useState} from 'react';
import {registerSW} from 'virtual:pwa-register';
import type {Action,ChartSettings,Draft,ExecutionResult,Settings,Snapshot,ResultStatus} from './types';
import {db,defaults,sourceKey,draftKey,blankDraft} from './db';
import {connectionTest,load,LoadError,parseReport} from './api';
import {actions,actionNames,allowed,chosen,claudeURL,errorMessage,filterProposals,groupProposals,codes,severityRank,severityLabels,instruction,initial,schemaSupported,severityFilters,statusFilters} from './logic';
import {Chart} from './Chart';
import {CapacityChart} from './CapacityChart';
import {ResultBadge} from './ResultBadges';
import {groupResults,resultLabels,resultMap,reviewCount,summarizeExecution,withChoices} from './results';
import {Current} from './Current';
import {ProposalCard} from './ProposalCard';
import {SettingsHelp} from './SettingsHelp';
import sampleRaw from '../tests/fixtures/latest.json';
import sampleHistory from '../tests/fixtures/history.json';
import sampleExecution from '../tests/fixtures/results/sample-2026-12-08.json';
import pkg from '../package.json';
const defaultChart:ChartSettings={includeEnvironment:false,logarithmic:false};
const time=(s:string)=>new Date(s).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'numeric',minute:'2-digit',hourCycle:'h23'});
type Tab='推移'|'現状'|'提案'|'指示文'|'設定';
export function App(){
 const [tab,setTab]=useState<Tab>('設定'),[settings,setSettings]=useState<Settings>(defaults),[form,setForm]=useState<Settings>(defaults);
 const [snap,setSnap]=useState<Snapshot>(),[draft,setDraft]=useState<Draft>(blankDraft('')),[ready,setReady]=useState(false),[busy,setBusy]=useState(false);
 const [message,setMessage]=useState(''),[storageMessage,setStorageMessage]=useState(''),[saveState,setSaveState]=useState('保存済み');
 const [sf,setSf]=useState('active'),[vf,setVf]=useState('all'),[update,setUpdate]=useState<null|(()=>Promise<void>)>(null),[manualCopy,setManualCopy]=useState(false);
 const [reportFetchFailed,setReportFetchFailed]=useState(false);
 const [jumpTarget,setJumpTarget]=useState<{draftId:string;id:string}>();
 const pendingFocus=useRef(false);
 const copyRef=useRef<HTMLTextAreaElement>(null),draftRef=useRef(draft),snapRef=useRef(snap),settingsRef=useRef(settings);
 const queue=useRef(Promise.resolve()),generation=useRef(0),editing=useRef(false);
 function persistDraft(next:Draft){
  draftRef.current=next;setDraft(next);setSaveState('保存中');
  queue.current=queue.current.catch(()=>{}).then(async()=>{await db.drafts.put(next);if(draftRef.current===next)setSaveState('保存済み');}).catch(()=>{setSaveState('保存失敗');setStorageMessage('端末内に保存できません。画面を閉じる前に指示文をコピーしてください。');});
 }
 async function show(next:Snapshot){
  await queue.current;
  const key=draftKey(next);
  const d=draftRef.current.id===key?draftRef.current:await db.drafts.get(key)??blankDraft(key);
  snapRef.current=next;setSnap(next);draftRef.current=d;setDraft(d);setSaveState('保存済み');
 }
 useEffect(()=>{
  let active=true;
  (async()=>{try{const s=await db.settings.get('main')??defaults;if(!active)return;settingsRef.current=s;setSettings(s);setForm({...s,token:''});const cached=await db.snapshots.get(sourceKey(s));if(cached){await show(cached);setTab('推移');}setReady(true);if(s.token)void refresh(s,cached);}catch{setReady(true);setStorageMessage('端末内ストレージを開けません。ブラウザの設定を確認してください。');}})();
  const requestUpdate=registerSW({onNeedRefresh(){setUpdate(()=>async()=>{if(editing.current){setMessage('備考の入力を終えてから更新してください');return;}await queue.current;await requestUpdate(true);});},onOfflineReady(){}});
  return ()=>{active=false;};
 },[]);
 async function refresh(s=settingsRef.current,previous=snapRef.current){
  if(!s.token){setTab('設定');setMessage('設定でトークンを保存するか、サンプルを表示してください');return;}
  const gen=generation.current;
  setBusy(true);
  try{
   const old=previous?.source===sourceKey(s)&&!previous.sample?previous:undefined;
   const next=await load(s,old);
   if(gen!==generation.current)return;
   await db.snapshots.put(next);await show(next);setTab(t=>t==='設定'?'推移':t);
   setReportFetchFailed(false);
   setMessage(old?.report.report_id===next.report.report_id?'最新の報告書です':'新しい報告書があります');
  }catch(e){
   if(gen!==generation.current)return;
   const status=e instanceof LoadError?e.status:422;
   setReportFetchFailed(true);
   setMessage(status===0&&!oldReportFor(s)?'報告書を取得できませんでした。通信状況を確認してください':errorMessage(status));
  }
  finally{if(gen===generation.current)setBusy(false);}
 }
 function oldReportFor(s:Settings){return snapRef.current?.source===sourceKey(s)&&!snapRef.current.sample;}
 async function changeChart(chart:ChartSettings){
  const next={...settingsRef.current,chart};
  settingsRef.current=next;
  setSettings(next);
  setForm(current=>({...current,chart}));
  try{
   await db.transaction('rw',db.settings,async()=>{
    const stored=await db.settings.get('main');
    await db.settings.put({...stored??defaults,id:'main',chart});
   });
  }catch{setStorageMessage('グラフの設定を端末内に保存できませんでした');}
 }
 async function saveSettings(){
  setBusy(true);
  try{
   const s={...form,owner:form.owner.trim(),repo:form.repo.trim(),branch:form.branch.trim(),token:form.token.trim()||settings.token,claudeUrl:form.claudeUrl.trim()};
   if(!s.owner||!s.repo||!s.branch){setMessage('所有者・リポジトリ・ブランチを入力してください');return;}
   if(s.claudeUrl&&!claudeURL(s.claudeUrl)){setMessage('URLは https://claude.ai/code/… の形式で入力してください');return;}
   await db.settings.put({...s,id:'main'});generation.current++;settingsRef.current=s;setSettings(s);setForm({...s,token:''});
   if(snapRef.current?.source!==sourceKey(s)){setReportFetchFailed(false);snapRef.current=undefined;setSnap(undefined);draftRef.current=blankDraft('');setDraft(blankDraft(''));const saved=await db.snapshots.get(sourceKey(s));if(saved)await show(saved);}
   await navigator.storage?.persist?.().catch(()=>false);
   setMessage('設定を保存しました');
  }catch{setStorageMessage('設定を保存できません。ブラウザのストレージ設定を確認してください');}
  finally{setBusy(false);}
 }
 async function eraseToken(){
  try{const s={...settingsRef.current,token:''};await db.settings.put({...s,id:'main'});generation.current++;settingsRef.current=s;setSettings(s);setForm({...s,token:''});setMessage('トークンを消去しました');}catch{setStorageMessage('トークンを消去できませんでした');}
 }
 function choose(id:string,a:Action){persistDraft(withChoices(draftRef.current,{...draftRef.current.choices,[id]:a}));}
 function note(id:string,value:string){persistDraft({...draftRef.current,notes:{...draftRef.current.notes,[id]:value}});}
 const r=snap?.report,visible=r?filterProposals(r.proposals,sf,vf):[];
 const groups=r?groupProposals(r.proposals,sf,vf):[];
 useEffect(()=>{
  if(tab==='提案'&&jumpTarget?.draftId===draft.id&&pendingFocus.current){
   document.getElementById('proposal-'+jumpTarget.id)?.focus();
   pendingFocus.current=false;
  }
 },[tab,jumpTarget,draft.id]);
 const results=resultMap(snap?.execution);
 const execution=summarizeExecution(snap?.execution,r?.proposals??[],draft);
 const text=r?instruction(r,draft):'';
 const url=claudeURL(r?.remote_control_url)??claudeURL(settings.claudeUrl);
 async function copy(open:boolean){
  try{await navigator.clipboard.writeText(text);setMessage(open?'Claudeアプリで貼り付けて送信してください':'コピーしました');if(open&&url){window.alert('Claudeアプリで貼り付けて送信してください');window.location.assign(url);}}
  catch{setManualCopy(true);setMessage('自動コピーできません。選択された指示文を手でコピーしてください');requestAnimationFrame(()=>{copyRef.current?.focus();copyRef.current?.select();copyRef.current?.setSelectionRange(0,text.length);});}
 }
 function bulk(a:Action|'reset'){
  const choices={...draftRef.current.choices};for(const p of visible){if(a==='reset')choices[p.id]=initial(p);else if(allowed(p,a))choices[p.id]=a;}
  persistDraft(withChoices(draftRef.current,choices));
 }
 function setReviewed(ids:string[],checked:boolean){
  const reviewed={...draftRef.current.reviewed};
  for(const id of ids) reviewed[id]=checked;
  if(ids.includes(jumpTarget?.id??'')) setJumpTarget(undefined);
  persistDraft({...draftRef.current,reviewed});
 }
 function toggleGroup(code:string){
  const openGroups={...draftRef.current.openGroups};
  openGroups[code]=!Object.hasOwn(openGroups,code)||!openGroups[code];
  if(!openGroups[code]) setJumpTarget(undefined);
  persistDraft({...draftRef.current,openGroups});
 }
 function jump(id:string){
  const proposal=r?.proposals.find(p=>p.id===id);
  if(!proposal)return;
  persistDraft({...draftRef.current,openGroups:{...draftRef.current.openGroups,[proposal.code]:true}});
  pendingFocus.current=true;
  setJumpTarget({draftId:draftRef.current.id,id});
  setSf('all');setVf('all');setTab('提案');
 }
 async function sample(){try{const s:Snapshot={id:'sample',source:'sample',sample:true,execution:sampleExecution as ExecutionResult,report:parseReport(sampleRaw),history:sampleHistory,fetchedAt:new Date().toISOString()};await show(s);setTab('推移');setMessage('架空データのサンプルを表示しています');}catch{setStorageMessage('サンプルを開けません。ストレージを確認してください');}}
 return <div className="app" onFocusCapture={e=>{editing.current=e.target instanceof HTMLTextAreaElement;}} onBlurCapture={()=>{editing.current=false;}}>
 <header><div className="brand"><span className="mark">K</span><div><h1>Knowledge Report</h1><p>知識の状態を見て、次の一手を決める</p></div></div><div className="report-line"><span>{r?<><time dateTime={r.generated_at}>{time(r.generated_at)}</time>{execution&&snap?.execution&&<span className="execution-status">
  {execution.complete?'✓ この報告書の実行は完了':'一部実行済み（実行 '+execution.done+'・飛ばした '+execution.skipped+'・失敗 '+execution.failed+(execution.pending?'・結果待ち '+execution.pending:'')+'）'}
  <small>実行時刻 <time dateTime={snap.execution.executed_at}>{time(snap.execution.executed_at)}</time></small>
 </span>}</>:'報告書を接続してください'}</span><button disabled={busy||!ready} onClick={()=>void refresh()}>{busy?'読込中':'更新'}</button></div></header>
 {update&&<aside className="update">新しいバージョンがあります <button onClick={()=>void update()}>アプリを更新</button></aside>}
 {message&&<p className="notice" role="status">{message}</p>}{storageMessage&&<p className="warning" role="alert">{storageMessage}</p>}
 {snap?.sample&&<p className="freshness">架空データ</p>}
 {snap&&!snap.sample&&reportFetchFailed&&<p className="freshness">取得に失敗したため、{time(snap.fetchedAt)}に取得した内容を表示しています</p>}
 {r&&!schemaSupported(r.schema_version)&&<p className="warning" role="alert">アプリの更新が必要です。分かる範囲だけ表示しています。</p>}
 <main>
 {!ready?<p>端末内の保存内容を確認しています…</p>:<>
 {tab==='設定'?<section className="panel"><h2>接続設定</h2><p>報告書は読み取り専用で取得します。トークンはこの端末のIndexedDBに保存します。</p>
 <label>GitHubトークン<input type="password" autoComplete="off" value={form.token} placeholder={settings.token?settings.token.slice(0,4)+'••••••••（保存済み）':'トークンを貼り付け'} onChange={e=>setForm({...form,token:e.target.value})}/></label>
 <p className="muted">fine-grained token：knowledge-reports の Contents: Read-only<br/>作り方は下の「1. GitHubトークンの作り方」</p>
 {(['owner','repo','branch','claudeUrl'] as const).map((k,i)=><label key={k}>{['所有者','リポジトリ','ブランチ','Claude Codeを開くURL（手動）'][i]}<input value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/></label>)}
 <div className="buttons"><button className="primary" disabled={busy} onClick={()=>void saveSettings()}>設定を保存</button><button disabled={busy} onClick={()=>void eraseToken()}>トークンを消去</button><button disabled={busy||!settings.token} onClick={async()=>{setBusy(true);try{await connectionTest(settings);setMessage('接続に成功しました');}catch(e){setMessage(errorMessage(e instanceof LoadError?e.status:422));}finally{setBusy(false);}}}>接続テスト</button>{!settings.token&&<button onClick={()=>void sample()}>サンプルを表示</button>}</div>
 <SettingsHelp key={Boolean(settings.token)?'saved':'empty'} tokenSaved={Boolean(settings.token)}/><p className="version">アプリ v{pkg.version}</p></section>
 :!r?<section className="panel"><h2>報告書がありません</h2><p>設定から接続するか、架空データのサンプルを表示してください。</p><button onClick={()=>setTab('設定')}>設定を開く</button></section>
 :tab==='推移'?<><div className="overview"><div><small>notes総数</small><b>{r.metrics.purposes.reduce((n,p)=>n+p.notes_count,0)}</b></div><div><small>違反件数</small><b>{Object.values(r.metrics.violations_by_type).reduce((n,v)=>n+v,0)}</b></div></div><Chart history={snap!.history}/><CapacityChart sizes={r.metrics.output_sizes} history={snap!.history} settings={settings.chart??defaultChart} change={value=>void changeChart(value)}/></>
 :tab==='現状'?<Current report={r} jump={jump}/>
 :tab==='提案'?<><section className="panel"><h2>提案の判断</h2><div className="help"><p>実行＝修正する</p><p>指示変更＝修正し、さらに同じ問題が起きないよう指示（AGENTS.md・CLAUDE.md・プリファレンス指示など）を変える</p><p>保留＝今回は判断しない（次回また出る）</p><p>却下＝この方法では直さない（ファイルが変われば再提案）</p><p>修正不要＝このままでよい（今後は提案しない）</p><p>指示変更で、備考に「指示だけ」と書くと修正はせず指示だけ変える</p></div>
 <label>状態<select value={sf} onChange={e=>setSf(e.target.value)}>{statusFilters.map(([value,name])=><option key={value} value={value}>{name} {filterProposals(r.proposals,value,vf).length}件</option>)}</select></label>
 <label>重要度<select value={vf} onChange={e=>setVf(e.target.value)}>{severityFilters.map(([value,name])=><option key={value} value={value}>{name} {filterProposals(r.proposals,sf,value).length}件</option>)}</select></label>
 <p>{visible.length}件を表示 · <span role="status" data-testid="draft-status">{saveState}</span></p><div className="buttons"><button onClick={()=>bulk('execute')}>表示中を全て実行</button><button onClick={()=>bulk('hold')}>表示中を全て保留</button><button onClick={()=>bulk('reset')}>表示中を初期状態に戻す</button><button onClick={()=>setReviewed(visible.map(p=>p.id),true)}>表示中を全て確認済みにする</button><button onClick={()=>setReviewed(visible.map(p=>p.id),false)}>表示中の確認済みを全て外す</button></div></section>
 {groups.map(({code,proposals,total})=>{
  const open=Object.hasOwn(draft.openGroups??{},code)&&draft.openGroups?.[code];
  const highest=proposals.reduce((best,p)=>severityRank[p.severity]<severityRank[best]?p.severity:best,proposals[0].severity);
  const breakdown=actions.map(a=>({a,count:proposals.filter(p=>chosen(p,draft)===a).length})).filter(v=>v.count);
  const recurrences=proposals.filter(p=>p.recurrence).length;
  const reviewed=reviewCount(proposals,draft);
  const allReviewed=proposals.length>0&&reviewed===proposals.length;
  const outcome=groupResults(proposals,results);
  const statuses=Object.keys(resultLabels) as ResultStatus[];
  return <section className={'proposal-group'+(allReviewed?' group-reviewed':'')} key={code}>
   <button className="group-summary" aria-expanded={Boolean(open)} onClick={()=>toggleGroup(code)}>
    <strong>{codes[code]??code} · {proposals.length}件{proposals.length!==total&&'（全'+total+'件）'}</strong>
    <span>最高 {severityLabels[highest]} · 指示変更可 {proposals.filter(p=>allowed(p,'rules')).length} · {recurrences>0&&('再発 '+recurrences+' · ')}{allReviewed?'✓ すべて確認済み':'確認済み '+reviewed+'/'+proposals.length} · {breakdown.map(v=>actionNames[v.a]+v.count).join('・')}</span>
    {statuses.some(status=>outcome.cases[status]||outcome.rules[status])&&<div className="result-badges">
     {statuses.map(status=>outcome.cases[status]>0&&<ResultBadge key={status} status={status} label={resultLabels[status]+' '+outcome.cases[status]}/>)}
     {statuses.map(status=>outcome.rules[status]>0&&<ResultBadge key={'rule-'+status} status={status} label={'指示変更：'+resultLabels[status]+' '+outcome.rules[status]}/>)}
    </div>}
   </button>
   {open&&proposals.map(p=><ProposalCard key={p.id} result={results.get(p.id)} p={p} d={draft} choose={choose} note={note} review={(id,checked)=>setReviewed([id],checked)} showDetail={jumpTarget?.draftId===draft.id&&jumpTarget.id===p.id}/>)}
  </section>;
 })}{!visible.length&&<p>該当する提案はありません</p>}</>
 :<section className="panel"><h2>Claude Codeへの指示文</h2><label>全体の備考<textarea rows={3} value={draft.general} onChange={e=>persistDraft({...draftRef.current,general:e.target.value})}/></label>
 <p>{actions.map(a=>actionNames[a]+r.proposals.filter(p=>chosen(p,draft)===a).length+'件').join('・')}（うち非表示{r.proposals.length-visible.length}件）</p>
 {r.proposals.some(p=>chosen(p,draft)==='rules')&&<p className="warning">AGENTS.md・CLAUDE.md・プリファレンス指示が変わります。［指示変更の内容を見る］で確認しましたか</p>}
 <pre className="instruction">{text}</pre>{manualCopy&&<label>手動コピー用<textarea ref={copyRef} readOnly value={text} rows={12}/></label>}
 <div className="buttons"><button className="primary" onClick={()=>void copy(false)}>コピー</button><button disabled={!url} onClick={()=>void copy(true)}>コピーしてClaude Codeを開く</button></div>{!url&&<p className="hint">報告書または設定に、有効なClaude CodeのURLが必要です。</p>}
 <p className="muted">{saveState} · フィルターで非表示の提案も全て含めています。</p></section>}
 </>}
 </main>
 <nav aria-label="メインナビゲーション">{(['推移','現状','提案','指示文','設定'] as Tab[]).map((v,i)=><button key={v} aria-current={tab===v?'page':undefined} onClick={()=>{setTab(v);window.scrollTo(0,0);}}><span aria-hidden="true">{['◷','▤','☑','▧','⚙'][i]}</span>{v}</button>)}</nav>
 </div>;
}