import type {HistoryPoint,SizeItem,SizeValue} from './types';

export function capacity(value:SizeValue,includeEnvironment:boolean){
 return Math.max(0,value.bytes-(includeEnvironment?0:value.env_bytes));
}
export function capacityUnit(max:number){
 if(max>=1024**3)return {name:'GB',divisor:1024**3};
 if(max>=1024**2)return {name:'MB',divisor:1024**2};
 return {name:'KB',divisor:1024};
}
export function capacityLabel(bytes:number,unit=capacityUnit(bytes)){
 const value=bytes/unit.divisor;
 return (value>0&&value<0.01?'<0.01':new Intl.NumberFormat('ja-JP',{maximumFractionDigits:2}).format(value))+' '+unit.name;
}
export function capacityHistory(history:HistoryPoint[]){
 const types=new Set<string>();
 let measured=0;
 for(const point of history){
  const names=Object.keys(point.output_sizes??{});
  if(names.length)measured++;
  for(const name of names)types.add(name);
 }
 return {types:[...types].sort(),measured};
}
export function capacityBars(items:SizeItem[],includeEnvironment:boolean,showAll:boolean){
 const sorted=[...items].sort((a,b)=>capacity(b,includeEnvironment)-capacity(a,includeEnvironment)||a.name.localeCompare(b.name));
 if(showAll||sorted.length<=10)return sorted.map(item=>({...item,aggregate:false}));
 const top=sorted.slice(0,10).map(item=>({...item,aggregate:false}));
 const remainder=sorted.slice(10);
 const aggregate=remainder.reduce((total,item)=>({bytes:total.bytes+item.bytes,env_bytes:total.env_bytes+item.env_bytes}),{bytes:0,env_bytes:0});
 return [...top,{...aggregate,name:'その他（'+remainder.length+'項目）',aggregate:true}];
}
