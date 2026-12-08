import {useState,type ReactNode} from 'react';
import type {Report} from './types';
import {codes,displayPath} from './logic';
import {currentGroups,shortPurpose} from './currentGroups';
function Table({heads,children}:{heads:string[];children:ReactNode}){return <div className="table-scroll" tabIndex={0}><table><thead><tr>{heads.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;}
function CategoryRows<T>({groups,describe,children}:{
 groups:{name:string;rows:T[];breaches:number;proposals:number}[];
 describe:(rows:T[])=>string;children:(rows:T[])=>ReactNode;
}){
 if(!groups.length)return <p>該当なし</p>;
 return groups.map(g=><details className={'category-row'+(g.breaches||g.proposals?' warn':'')} key={g.name}>
   <summary><strong>{g.name}</strong><span>{describe(g.rows)} · 提案あり {g.proposals}件</span></summary>
   {children(g.rows)}
 </details>);
}
function FolderPath({path}:{path:string}){
 const [open,setOpen]=useState(false);
 const full=displayPath(path);
 return <><div className="folder-path"><button type="button" aria-label="パスを表示" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'▼':'▶'}</button><span>{full.split('/').slice(-2).join('/')}</span></div>
  {open&&<p className="full-path">「{full}」</p>}</>;
}
const sum=<T,>(rows:T[],value:(row:T)=>number)=>rows.reduce((total,row)=>total+value(row),0);
const resultNames:Record<string,string>={done:'実行済み',skipped:'飛ばした',failed:'失敗'};
export function Current({report:r,jump}:{report:Report;jump:(id:string)=>void}){
 const m=r.metrics;
 const groups=currentGroups(r);
 return <div className="stack">
 <section className="panel"><h2>Purposeごとのnotesの数</h2><CategoryRows groups={groups.notes} describe={rows=>rows.length+" Purpose · notes "+sum(rows,p=>p.notes_count)+"件 · 基準超え "+rows.filter(p=>p.over).length+"件"}>{rows=><Table heads={["Purpose","notes数"]}>{rows.map(p=><tr key={p.path} className={p.over?"warn":""}><td>{shortPurpose(p.path)}</td><td>{p.notes_count}{p.over&&<strong className="flag">基準超え</strong>}</td></tr>)}</Table>}</CategoryRows></section>
 <section className="panel"><h2>AGENTS.mdの文字数</h2><CategoryRows groups={groups.agents} describe={rows=>rows.length+"ファイル · 基準超え "+rows.filter(p=>p.over).length+"件 · 最大 "+Math.max(...rows.map(p=>p.chars))+"字"}>{rows=><Table heads={["Purpose / ファイル","文字数・割合"]}>{rows.map(p=><tr key={p.path} className={p.over?"warn":""}><td>{shortPurpose(p.path)}</td><td>{p.chars.toLocaleString()}字・{Math.round(p.chars/3000*100)}%<progress max={3000} value={p.chars} aria-label={p.path+"の文字数"}/>{p.over&&<strong className="flag">基準超え</strong>}</td></tr>)}</Table>}</CategoryRows></section>
 <section className="panel"><h2>1,500字を超えたnotes</h2><CategoryRows groups={groups.oversized} describe={rows=>"該当 "+rows.length+"件 · 最大 "+Math.max(...rows.map(n=>n.chars))+"字"}>{rows=><Table heads={["Purpose・ファイル","文字数"]}>{rows.map(n=><tr key={n.purpose+n.file}><td>{shortPurpose(n.purpose)}<br/>{n.file}</td><td>{n.chars.toLocaleString()}</td></tr>)}</Table>}</CategoryRows></section>
 <section className="panel"><h2>問題の種類別の件数</h2><Table heads={['種類','件数']}>{Object.entries(m.violations_by_type).map(([k,v])=><tr key={k}><td>{codes[k]??k}</td><td>{v}</td></tr>)}</Table></section>
 <section className="panel"><h2>今回点検しなかったPurpose</h2>{r.skipped_purposes.length?<Table heads={['Purpose','理由']}>{r.skipped_purposes.map(p=><tr key={p.path}><td>{p.path}</td><td>{p.reason}</td></tr>)}</Table>:<p>該当なし</p>}</section>
 <section className="panel"><h2>前回の実行結果</h2>{r.last_execution?.results.some(v=>v.rule_detail?.includes('貼り直してください'))&&<p className="warning">プリファレンス指示が変わりました。PCの「プリファレンス指示.txt」をClaudeの設定に貼り直してください</p>}
 {r.last_execution?<Table heads={['ID・タイトル','結果・詳細','指示変更の結果']}>{r.last_execution.results.map(v=><tr key={v.id}><td>{v.id}<br/>{v.title??r.proposals.find(p=>p.id===v.id&&r.last_execution?.report_id===r.report_id)?.title??''}</td><td>{resultNames[v.result]??v.result}<br/>{v.detail}</td><td>{v.rule_result?(resultNames[v.rule_result]??v.rule_result):'—'}<br/>{v.rule_detail}</td></tr>)}</Table>:<p>実行履歴はありません</p>}</section>
 <section className="panel"><h2>ファイルの多いフォルダ</h2><CategoryRows groups={groups.folders} describe={rows=>rows.length+"フォルダ · "+sum(rows,f=>f.files)+"ファイル · 同じ内容 "+sum(rows,f=>f.duplicate_files)+"件"}>{rows=><Table heads={["フォルダ","数・容量・期間・作成元","提案"]}>{rows.map(f=><tr key={f.path} className={f.proposed?"warn":""}><td><FolderPath path={f.path}/></td><td>{f.files}ファイル<br/>同じ内容 {f.duplicate_files}件<br/>{f.bytes>=1048576?(f.bytes/1048576).toFixed(1)+" MB":(f.bytes/1024).toFixed(1)+" KB"}<br/>{f.oldest}〜{f.newest}<br/>{f.writer??"作成元不明"}</td><td>{f.proposal?<button onClick={()=>jump(f.proposal!.id)}>提案あり</button>:f.proposed?"提案あり":"提案なし"}</td></tr>)}</Table>}</CategoryRows></section>
 <section className="panel"><h2>繰り返し発生している問題</h2><CategoryRows groups={groups.recurring} describe={rows=>rows.length+"件 · 3回以上 "+rows.filter(v=>v.count>=3).length+"件"}>{rows=><Table heads={["範囲・問題","実行した回","再発"]}>{rows.map(v=><tr key={v.scope+v.code} className={v.count>=3?"warn":""}><td>{v.code==="R10"?displayPath(v.scope):shortPurpose(v.scope)}<br/>{codes[v.code]??v.code}{v.proposal&&<button onClick={()=>jump(v.proposal!.id)}>提案を見る</button>}</td><td>{v.executed_in.join(", ")}</td><td>{v.count}回{v.count>=3&&<strong className="flag">規則の見直しが必要</strong>}</td></tr>)}</Table>}</CategoryRows></section></div>;
}