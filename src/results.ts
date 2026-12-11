import {chosen} from './logic';
import type {Action, Draft, ExecutionResult, Proposal, ResultEntry, ResultStatus} from './types';

export const resultLabels:Record<ResultStatus,string>={done:'実行済み',skipped:'飛ばした',failed:'失敗'};
export function reviewCount(proposals:Proposal[],draft:Draft){
 return proposals.filter(p=>draft.reviewed?.[p.id]).length;
}
export function withChoices(draft:Draft,choices:Record<string,Action>,at=Date.now()):Draft{
 const history=draft.choiceHistory??[{at:0,choices:draft.choices}];
 if(Object.keys(choices).length===Object.keys(draft.choices).length&&Object.entries(choices).every(([id,action])=>draft.choices[id]===action))return draft;
 return {...draft,choices,choiceHistory:[...history,{at,choices}]};
}
export function resultMap(execution?:ExecutionResult|null){
 return new Map(execution?.results.map(row=>[row.id,row]));
}
function effectiveResult(entry:ResultEntry){
 if(entry.result!=='done')return entry.result;
 if(entry.rule_result==='skipped'||entry.rule_result==='failed')return entry.rule_result;
 return 'done';
}
export function summarizeExecution(execution:ExecutionResult|null|undefined,proposals:Proposal[],draft:Draft){
 if(!execution?.results.length)return null;
 const time=Date.parse(execution.executed_at);
 const revisions=draft.choiceHistory??[{at:0,choices:draft.choices}];
 const atExecution=revisions.reduce<typeof revisions[number]|undefined>((best,rev)=>rev.at<=time&&(!best||rev.at>=best.at)?rev:best,undefined);
 const choices=atExecution?.choices??{};
 const rows=resultMap(execution);
 const targets=new Set<string>();
 if(Object.keys(choices).length){
  for(const p of proposals){
   const action=chosen(p,{...draft,choices});
   if(action==='execute'||action==='rules')targets.add(p.id);
  }
 }else{
  for(const id of rows.keys())targets.add(id);
 }
 if(!targets.size)return null;
 const counts={done:0,skipped:0,failed:0,pending:0};
 for(const id of targets){
  const row=rows.get(id);
  counts[row?effectiveResult(row):'pending']++;
 }
 return {...counts,complete:counts.done===targets.size};
}
export function groupResults(proposals:Proposal[],rows:Map<string,ResultEntry>){
 const cases={done:0,skipped:0,failed:0};
 const rules={done:0,skipped:0,failed:0};
 for(const {id} of proposals){
  const row=rows.get(id);
  if(!row)continue;
  cases[row.result]++;
  if(row.rule_result&&Object.hasOwn(rules,row.rule_result))rules[row.rule_result]++;
 }
 return {cases,rules};
}
