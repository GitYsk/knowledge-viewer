import type {Action,Draft,Proposal,ResultEntry} from './types';
import {actionNames,actions,allowed,chosen,codes,ruleIssues,toggleRulesOnly} from './logic';
import {CardResults} from './ResultBadges';
const severity={high:'高',medium:'中',low:'低'},status={new:'今回',reproposed:'再提案',rejected:'却下済み',ignored:'修正不要済み'};
export function ProposalCard({p,d,choose,note,review,showDetail,result}:{result?:ResultEntry;review:(id:string,checked:boolean)=>void;showDetail:boolean;p:Proposal;d:Draft;choose:(id:string,a:Action)=>void;note:(id:string,value:string)=>void}){
 const a=chosen(p,d),c=p.cause;
 const reviewed=Boolean(d.reviewed?.[p.id]);
 const expanded=!reviewed||showDetail;
 return <article className={reviewed?'proposal panel reviewed':'proposal panel'} id={'proposal-'+p.id} tabIndex={-1} aria-label={p.id+' '+p.title}>
 <label className="review-toggle"><input type="checkbox" checked={reviewed} onChange={e=>review(p.id,e.currentTarget.checked)}/>確認済み</label>
 <div className="decision" role="group" aria-label={p.id+'の判断'}>{actions.map(v=><button key={v} disabled={!allowed(p,v)} aria-pressed={a===v} onClick={()=>choose(p.id,v)}>{a===v?'✓ ':''}{actionNames[v]}</button>)}</div>
 {expanded&&!p.rule_change?.length&&<p className="muted">指示変更できない理由：原因が不明、または指示では防げない</p>}
 <div className="badges"><b>{p.id}</b><span className={'badge '+p.severity}>重要度 {severity[p.severity]}</span><span className="badge">{status[p.status]}</span>{p.recurrence&&<span className="badge high">実行後に{p.recurrence.count}回再発</span>}</div>
 <p className="muted">{codes[p.code]??p.code} · {p.purpose}</p><h2>{p.title} {reviewed&&<span className="badge">✓ 確認済み</span>}</h2>
 {result&&<CardResults entry={result}/>}
 {expanded&&<>
 <section className="detail-box"><h3>理由</h3><p>{p.reason}</p></section>
 <section className="detail-box"><h3>変更後</h3><p>{p.after}</p></section>
 <section className="detail-box">
 <h3>原因</h3>{c?<><p><span className="badge">{({confirmed:'確認済み',estimated:'推定',unknown:'不明'} as Record<string,string>)[c.confidence]??'不明'}</span> {c.summary}</p>
 <details><summary>根拠を見る</summary>{c.evidence?.length?<ul>{c.evidence.map((e,i)=><li key={i}>{e}</li>)}</ul>:<p>根拠はありません</p>}</details>
 {c.rule_location?.map((l,i)=><div className="rule" key={i}><b>原因になった指示：{l.file} {l.heading}</b><pre>{l.text||'該当する指示なし'}</pre></div>)}
 {c.rule_issue&&<p>指示の問題：{ruleIssues[c.rule_issue]??c.rule_issue}{c.rule_issue==='ignored'&&<strong className="flag">指示を変えても効く保証はありません</strong>}</p>}
 {c.program_fix&&<div className="detail-box warning"><b>プログラムの修正が必要（Codexに依頼）</b><p>{c.program_fix}</p></div>}</>:<p>不明・未調査</p>}</section>
 <details><summary>抜粋を見る</summary><div className="detail-box">{p.excerpts?.map((e,i)=><div key={i}><b>{e.path}</b><p>変更前</p><pre>{e.before}</pre><p>変更後</p><pre>{e.after||'（なし）'}</pre></div>)}</div></details>
 <details><summary>指示変更の内容を見る</summary><div className="detail-box">{p.rule_change?.length?p.rule_change.map((r,i)=><div className="rule" key={i}><b>{r.file} {r.heading}</b><p>{r.kind==='add'?'追加':'書き換え'}</p><p>変更前</p><pre>{r.before||'（なし）'}</pre><p>変更後</p><pre>{r.after}</pre>{r.manual&&<p className="warning">PCで変更後、Claudeの設定に貼り直しが必要</p>}</div>):<p>指示変更の提案はありません</p>}</div></details>
 </>}
 <div className="note-heading"><label htmlFor={'note-'+p.id}>項目ごとの備考</label>{a==='rules'&&<button aria-pressed={/^指示だけ(?:\s|$)/u.test(d.notes[p.id]??'')} onClick={()=>note(p.id,toggleRulesOnly(d.notes[p.id]??''))}>指示だけ</button>}</div>
 <textarea id={'note-'+p.id} rows={2} value={d.notes[p.id]??''} onChange={e=>note(p.id,e.target.value)} />
 {a==='rules'&&<p className="hint">備考に「指示だけ」と書くと、修正はせずに指示の変更だけを行います</p>}
 </article>;
}