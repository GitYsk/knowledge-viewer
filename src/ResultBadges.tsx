import {resultLabels} from './results';
import type {ResultEntry,ResultStatus} from './types';

export function ResultBadge({status,label}:{status:ResultStatus;label:string}){
 return <span className={'badge result-'+status}>{label}</span>;
}
export function CardResults({entry}:{entry:ResultEntry}){
 const rule=entry.rule_result;
 return <>
  <div className="result-badges">
   <ResultBadge status={entry.result} label={resultLabels[entry.result]}/>
   {rule&&resultLabels[rule]&&<ResultBadge status={rule} label={'指示変更：'+resultLabels[rule]}/>}
  </div>
  {entry.result==='done'&&<p className="hint">実行済みです。もう一度実行する場合のみ選んでください</p>}
  {entry.result!=='done'&&entry.detail&&<p className="detail-box warning">{entry.detail}</p>}
  {rule&&rule!=='done'&&entry.rule_detail&&<p className="detail-box warning">指示変更：{entry.rule_detail}</p>}
 </>;
}
