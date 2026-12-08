import type {Report} from './types';

export function category(path:string){
  return path==='AGENTS.md'?'全体':path.split('/')[0]||'その他';
}
export function outputKind(path:string){
  const match=/^(?:@\/)?Outputs\/([^/]+)\//.exec(path);
  return match?.[1]??'その他';
}
export function shortPurpose(path:string){
  const slash=path.indexOf('/');
  return slash<0?path:path.slice(slash+1);
}
export function currentGroups(report:Report){
  const active=report.proposals.filter(p=>p.status==='new'||p.status==='reproposed');
  const normalize=(path:string)=>path.replaceAll('\\','/').replace(/^\.\//,'');
  function linked(scope:string,code:string,file?:string,recurrent=false){
    return active.find(p=>{
      if(p.code!==code||(recurrent&&!p.recurrence))return false;
      const targets=p.targets??[];
      if(!file)return p.purpose===scope||targets.some(t=>normalize(t.path)===scope);
      if(targets.some(t=>normalize(t.path)===scope+'/'+file))return true;
      return p.purpose===scope&&(targets.some(t=>normalize(t.path)===file)
        ||(p.excerpts??[]).some(e=>[file,scope+'/'+file].includes(normalize(e.path))));
    });
  }
  function collect<T>(rows:T[], name:(row:T)=>string, breach:(row:T)=>boolean, proposed:(row:T)=>unknown){
    const groups=new Map<string,{name:string;rows:T[];breaches:number;proposals:number}>();
    for(const row of rows){
      const key=name(row);
      const group=groups.get(key)??{name:key,rows:[],breaches:0,proposals:0};
      group.rows.push(row);
      if(breach(row))group.breaches++;
      if(proposed(row))group.proposals++;
      groups.set(key,group);
    }
    return [...groups.values()].sort((a,b)=>b.breaches-a.breaches||b.proposals-a.proposals||a.name.localeCompare(b.name));
  }
  const m=report.metrics;
  const notes=m.purposes.map(p=>({...p,over:p.notes_count>=report.thresholds.notes_count,proposal:linked(p.path,'R01')}));
  const agents=[...m.purposes.map(p=>({path:p.path,chars:p.agents_chars})),...m.other_agents]
    .map(p=>({...p,over:p.chars>3000,proposal:linked(p.path,'R02')??active.find(a=>a.code==='R02'&&a.targets?.some(t=>normalize(t.path)===p.path+'/AGENTS.md'))}));
  const oversized=m.purposes.flatMap(p=>p.oversized_notes.map(n=>({...n,purpose:p.path,proposal:linked(p.path,'R03',n.file)})))
    .sort((a,b)=>b.chars-a.chars);
  const folders=m.output_folders.map(f=>({...f,proposal:linked(f.path,'R10')}));
  const recurring=m.recurring.map(v=>({...v,proposal:linked(v.scope,v.code,undefined,true)}));
  return {
    notes:collect(notes,p=>category(p.path),p=>p.over,p=>p.proposal),
    agents:collect(agents,p=>category(p.path),p=>p.over,p=>p.proposal),
    oversized:collect(oversized,p=>category(p.purpose),()=>true,p=>p.proposal),
    folders:collect(folders,p=>outputKind(p.path),()=>false,p=>p.proposal),
    recurring:collect(recurring,p=>p.code==='R10'?outputKind(p.scope):category(p.scope),p=>p.count>=3,p=>p.proposal),
  };
}