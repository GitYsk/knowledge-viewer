import {useState} from 'react';
import type {HistoryPoint} from './types';
export function Chart({history}:{history:HistoryPoint[]}){
 const [purpose,setPurpose]=useState('all'),[point,setPoint]=useState<number|null>(null);
 const purposes=[...new Set(history.flatMap(h=>Object.keys(h.per_purpose??{})))].sort();
 const data=history.map(h=>({date:h.date,notes:purpose==='all'?h.total_notes:h.per_purpose?.[purpose]?.notes_count,violations:purpose==='all'?h.total_violations:h.per_purpose?.[purpose]?.violations}));
 const maxNotes=Math.max(1,...data.map(d=>d.notes??0)),maxViol=Math.max(1,...data.map(d=>d.violations??0));
 const x=(i:number)=>42+(data.length===1?124:i*248/Math.max(1,data.length-1));
 const y=(n:number,max:number)=>186-n/max*140;
 function line(key:'notes'|'violations',max:number){let move=true;return data.map((d,i)=>{const n=d[key];if(n==null){move=true;return '';}const s=`${move?'M':'L'}${x(i)},${y(n,max)}`;move=false;return s;}).join(' ');}
 return <section className="panel"><h2>蓄積と問題の推移</h2><label>対象のPurpose<select value={purpose} onChange={e=>{setPurpose(e.target.value);setPoint(null);}}><option value="all">全体</option>{purposes.map(p=><option key={p}>{p}</option>)}</select></label>
 <div className="legend"><span className="notes">● notes数（左軸）</span><span className="violations">● 違反件数（右軸）</span></div>
 {!data.length?<p>履歴はありません</p>:<><svg viewBox="0 0 332 238" role="img" aria-label="notes数と違反件数の推移">
  <line x1="42" x2="42" y1="36" y2="186" stroke="var(--notes-color)" data-testid="notes-axis"/>
 <line x1="290" x2="290" y1="36" y2="186" stroke="var(--violations-color)" data-testid="violations-axis"/>
 <text x="10" y="19" fill="var(--notes-color)">notes数</text>
 <text x="322" y="19" textAnchor="end" fill="var(--violations-color)">違反件数</text>
 {[0,.5,1].map(t=><g key={t}><line x1="42" x2="290" y1={186-t*140} y2={186-t*140} stroke="#dce4ec"/><text fill="var(--notes-color)" x="36" y={190-t*140} textAnchor="end">{Math.round(t*maxNotes)}</text><text fill="var(--violations-color)" x="296" y={190-t*140}>{Math.round(t*maxViol)}</text></g>)}
 <path data-testid="notes-series" d={line('notes',maxNotes)} fill="none" stroke="var(--notes-color)" strokeWidth="3"/><path data-testid="violations-series" d={line('violations',maxViol)} fill="none" stroke="var(--violations-color)" strokeWidth="3"/>
 {data.map((d,i)=><g key={i}>{(['notes','violations'] as const).map(k=>d[k]!=null&&<circle key={k} cx={x(i)} cy={y(d[k]!,k==='notes'?maxNotes:maxViol)} r="5" fill={k==='notes'?'var(--notes-color)':'var(--violations-color)'}/>)}<rect x={x(i)-Math.min(16,124/Math.max(1,data.length-1))} y="28" width={Math.min(32,248/Math.max(1,data.length-1))} height="170" fill="transparent" onClick={()=>setPoint(i)}/></g>)}
 <text x="42" y="220">{data[0]?.date.slice(5)}</text><text x="290" y="220" textAnchor="end">{data.at(-1)?.date.slice(5)}</text>
 </svg><label>日付・値を確認<select aria-label="確認する日付" value={point??''} onChange={e=>setPoint(e.target.value===''?null:Number(e.target.value))}><option value="">点をタップ、または日付を選択</option>{data.map((d,i)=><option value={i} key={i}>{d.date}</option>)}</select></label>{point!==null&&data[point]&&<p role="status">{data[point].date}：notes {data[point].notes??'未点検'} ／ 違反 {data[point].violations??'未点検'}</p>}</>}
 <p className="muted">Purposeの値がない回は線を途切れさせています。</p></section>;
}