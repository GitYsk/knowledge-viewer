import type {Action,Draft,Proposal,Report} from './types';
export const actionNames:Record<Action,string>={execute:'実行',rules:'指示変更',hold:'保留',reject:'却下',ignore:'修正不要'};
export const actions=Object.keys(actionNames) as Action[];
export const codes:Record<string,string>={R01:'notesが20個以上',R02:'AGENTS.mdが3,000字超',R03:'notesが1,500字超',R04:'decisions.mdが3,000字超',R05:'notesに.md以外のファイル',R06:'ファイル名の規則違反',R07:'見出しがテンプレートと違う',R08:'存在しないパスへの参照',R09:'索引とファイルの不一致',R10:'ファイルが多すぎるフォルダ',R11:'実行後も3回以上再発',J01:'不要そうなメモ',J02:'Outputsに移すべき内容',J04:'規則と運用のずれ',J03:'統合した方がよいnotes'};
export const ruleIssues:Record<string,string>={missing:'指示が無い',ambiguous:'あいまい',contradictory:'矛盾',wrong:'誤り',not_read:'読まれない場所にある',ignored:'守られなかった'};
export function allowed(p:Proposal,a:Action){if(!actions.includes(a))return false;return (p.status==='rejected'||p.status==='ignored')?['reject','execute','ignore'].includes(a):a!=='rules'||!!p.rule_change?.length;}
export function initial(p:Proposal):Action{return allowed(p,p.default_action)?p.default_action:p.status==='rejected'?'reject':p.status==='ignored'?'ignore':'hold';}
export function chosen(p:Proposal,d:Draft):Action{const a=d.choices[p.id];return a&&allowed(p,a)?a:initial(p);}
export const severityRank={high:0,medium:1,low:2};
export const severityLabels={high:'高',medium:'中',low:'低'};
const statusRank={new:0,reproposed:0,rejected:1,ignored:2};
export function sortProposals(proposals:Proposal[]){
  return [...proposals].sort((a,b)=>statusRank[a.status]-statusRank[b.status]
    || Number(allowed(b,'rules'))-Number(allowed(a,'rules'))
    || severityRank[a.severity]-severityRank[b.severity]
    || Number(Boolean(b.recurrence))-Number(Boolean(a.recurrence))
    || a.id.localeCompare(b.id,undefined,{numeric:true}));
}
export function groupProposals(all:Proposal[],status:string,severity:string){
  const totals=new Map<string,number>();
  for(const p of all) totals.set(p.code,(totals.get(p.code)??0)+1);
  const groups=new Map<string,Proposal[]>();
  for(const p of filterProposals(all,status,severity)){
    const group=groups.get(p.code);
    if(group) group.push(p);
    else groups.set(p.code,[p]);
  }
  return [...groups].map(([code,proposals])=>({code,proposals,total:totals.get(code)!}));
}
export const statusFilters=[['active','今回の提案＋再提案'],['new','今回の提案'],['rejected','一度却下した提案'],['reproposed','却下後にファイルが変更されたことによる再提案'],['ignored','修正不要にした提案'],['recurring','再発している提案'],['all','全ての提案']] as const;
export const severityFilters=[['all','全て'],['high','高だけ'],['medium','高＋中']] as const;
export function filterProposals(ps:Proposal[],status:string,severity:string){return sortProposals(ps).filter(p=>(status==='all'||(status==='active'?['new','reproposed'].includes(p.status):status==='recurring'?(p.recurrence?.count??0)>0:p.status===status))&&(severity==='all'||severity==='high'&&p.severity==='high'||severity==='medium'&&p.severity!=='low'));}
export function toggleRulesOnly(note:string){return /^指示だけ(?:\s|$)/u.test(note)?note.replace(/^指示だけ\s*/u,''):`指示だけ${note?' '+note:''}`;}
const single=(s:string)=>s.replace(/[\r\n]+/g,' / ').trim();
export function instruction(r:Report,d:Draft){
 const lines=['/knowledge-apply',`報告書: ${r.report_id}`];
 for(const a of ['execute','rules','reject','hold','ignore'] as Action[]){const ids=r.proposals.filter(p=>chosen(p,d)===a).map(p=>p.id);lines.push(`${actionNames[a]}: ${ids.join(', ')||'なし'}`);}
 lines.push('備考:');
 for(const p of r.proposals)if(d.notes[p.id]?.trim())lines.push(`- ${p.id}: ${single(d.notes[p.id])}`);
 if(d.general.trim())lines.push(`- 全体: ${single(d.general)}`);
 return lines.join('\n');
}
export function schemaSupported(version:unknown){return version===1;}
export function errorMessage(status?:number){return status===401?'トークンが無効か期限切れです。設定画面で貼り直してください':status===403?'権限が足りません（Contents: Read-only が必要）':status===404?'リポジトリかファイルが見つかりません':status===0?'通信できません。保存済みの内容を表示しています':'報告書を読み込めません。設定または報告書の形式を確認してください';}
export function claudeURL(value:string|null|undefined){try{const u=new URL(value??'');return u.protocol==='https:'&&u.hostname==='claude.ai'&&/^\/code\/[^/]+/.test(u.pathname)&&!u.username&&!u.password?u.href:null;}catch{return null;}}
export function displayPath(path:string){return path.replace(/^@\//,'LLM_folder/');}