import {useState} from 'react';
import type {ChartSettings,HistoryPoint,OutputSize,OutputSizes} from './types';
import {capacity,capacityBars,capacityHistory,capacityLabel,capacityUnit} from './capacity';

const palette=['var(--notes-color)','var(--violations-color)','var(--capacity-green)','var(--capacity-purple)','var(--capacity-brown)','var(--capacity-blue)'];
const dashPatterns=[undefined,'7 3','3 3','9 3 2 3','2 4','12 3'];
export function CapacityChart({sizes,history,settings,change}:{sizes?:OutputSizes|null;history:HistoryPoint[];settings:ChartSettings;change:(value:ChartSettings)=>void}){
 const {includeEnvironment}=settings;
 const typeNames=[...new Set([...capacityHistory(history).types,...(sizes?.types.map(type=>type.type)??[])])].sort();
 const colors=new Map(typeNames.map((type,index)=>[type,palette[index%palette.length]]));
 return <section className="panel capacity-panel"><h2>Outputsの容量</h2>
  {!sizes?.types.length?<p>容量のデータはありません（次回の点検から集計されます）</p>:<>
   <label>環境フォルダ<select value={includeEnvironment?'include':'exclude'} onChange={e=>change({...settings,includeEnvironment:e.currentTarget.value==='include'})}>
    <option value="exclude">除く</option><option value="include">含める</option>
   </select></label>
   <CapacityTrend history={history} settings={settings} change={change} colors={colors}/>
   <h3>項目ごとの容量</h3>
   {sizes.types.map(type=><SizeBars key={type.type} type={type} includeEnvironment={includeEnvironment} color={colors.get(type.type)!}/>)}
  </>}
 </section>;
}

function CapacityTrend({history,settings,change,colors}:{history:HistoryPoint[];settings:ChartSettings;change:(value:ChartSettings)=>void;colors:Map<string,string>}){
 const [selection,setSelection]=useState('');
 const {types,measured}=capacityHistory(history);
 const {logarithmic,includeEnvironment}=settings;
 const selected=history.find(p=>p.report_id===selection);
 const values=types.map(type=>history.map(p=>{
  const value=p.output_sizes?.[type];
  return value?capacity(value,includeEnvironment):null;
 }));
 const max=Math.max(1024,...values.flatMap(series=>series.map(value=>value??0)));
 const unit=capacityUnit(max);
 const scale=(value:number)=>logarithmic?Math.log1p(value/1024):value;
 const unscale=(value:number)=>logarithmic?1024*Math.expm1(value):value;
 const top=scale(max);
 const x=(index:number)=>history.length===1?190:72+index*246/Math.max(1,history.length-1);
 const y=(value:number)=>169-scale(value)/top*130;
 return <div className="capacity-trend"><h3>種類ごとの容量の推移</h3>
  <label>容量の目盛り<select value={logarithmic?'log':'linear'} onChange={e=>change({...settings,logarithmic:e.currentTarget.value==='log'})}><option value="linear">通常</option><option value="log">対数</option></select></label>
  {measured===0?<p>容量のデータはありません（次回の点検から集計されます）</p>:<>
   <div className="legend capacity-legend">{types.map(type=><span key={type} style={{color:colors.get(type)}}>● {type}</span>)}</div>
   <svg viewBox="0 0 332 205" role="img" aria-label="Outputsの種類ごとの容量の推移">
    <text x="8" y="20" fill="currentColor">容量（{unit.name}）</text>
    <line x1="72" x2="72" y1="36" y2="169" stroke="currentColor"/>
    {[0,.25,.5,.75,1].map(t=>{const value=unscale(t*top);return <g key={t}>
     <line x1="72" x2="318" y1={y(value)} y2={y(value)} stroke="currentColor" opacity=".22"/>
     <text x="67" y={y(value)+4} textAnchor="end" fill="currentColor">{capacityLabel(value,unit)}</text>
    </g>;})}
    {values.map((series,index)=>{
     const color=colors.get(types[index]);
     const path=series.map((value,i)=>value===null?'':(series[i-1]==null?'M':'L')+x(i)+','+y(value)).join(' ');
     return <g key={types[index]}>
      {measured>1&&<path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeDasharray={dashPatterns[index%dashPatterns.length]}/>}
      {series.map((value,i)=>value===null?null:<circle key={i} cx={x(i)} cy={y(value)} r={selected===history[i]?5:3} fill={color}/>)}
     </g>;
    })}
    {history.map((point,i)=><rect key={point.report_id} x={x(i)-Math.min(16,123/Math.max(1,history.length-1))} y="27" width={Math.min(32,246/Math.max(1,history.length-1))} height="150" fill="transparent" onClick={()=>setSelection(point.report_id)}/>)}
    <text x="72" y="190" fill="currentColor">{history[0]?.date.slice(5)}</text>
    {history.length>1&&<text x="318" y="190" fill="currentColor" textAnchor="end">{history.at(-1)?.date.slice(5)}</text>}
   </svg>
   {measured===1&&<p className="muted">推移は2回目の点検から表示されます</p>}
   <label>容量を確認する日付<select value={selected?.report_id??''} onChange={e=>setSelection(e.currentTarget.value)}><option value="">点をタップ、または日付を選択</option>{history.map(p=><option key={p.report_id} value={p.report_id}>{p.date}</option>)}</select></label>
   {selected&&<ul className="capacity-values">{types.map(type=><li key={type}>{type} {selected.output_sizes?.[type]?capacityLabel(capacity(selected.output_sizes[type],includeEnvironment)):'未集計'}</li>)}</ul>}
  </>}
 </div>;
}

function SizeBars({type,includeEnvironment,color}:{type:OutputSize;includeEnvironment:boolean;color:string}){
 const [showAll,setShowAll]=useState(false);
 const bars=capacityBars(type.items,includeEnvironment,showAll);
 const max=Math.max(1,...bars.map(item=>capacity(item,includeEnvironment)));
 const unit=capacityUnit(max);
 return <details className="capacity-kind">
  <summary>{type.type} · 合計 {capacityLabel(capacity(type,includeEnvironment))}</summary>
  <p className="legend"><span style={{color}}>● 容量</span>{includeEnvironment&&<span><i className="env-swatch" style={{background:color}}/> 環境フォルダ</span>}</p>
  <div className="capacity-axis" style={{color}}><span>容量（{unit.name}）</span><span>{capacityLabel(max,unit)}</span></div>
  {!bars.length&&<p>内訳はありません</p>}
  {bars.map((item,index)=>{
   const total=capacity(item,includeEnvironment);
   const regular=capacity(item,false);
   const regularShare=total?100*regular/total:0;
   const width='calc((100% - 7em) * '+total/max+')';
   return <div className="capacity-bar" key={index}>
    <div>{item.name}</div>
    <div className="capacity-bar-value"><svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" style={{width}}>
     <rect width={regularShare} height="8" fill={color}/>
     {includeEnvironment&&<rect x={regularShare} width={Math.max(0,100-regularShare)} height="8" fill={color} opacity=".45"/>}
    </svg><span>{capacityLabel(total,unit)}</span></div>
   </div>;
  })}
  {type.items.length>10&&<button onClick={()=>setShowAll(!showAll)}>{showAll?'上位10個に戻す':'すべて表示'}</button>}
  {type.unreadable>0&&<p className="muted">読み取れなかった項目 {type.unreadable}件</p>}
 </details>;
}
