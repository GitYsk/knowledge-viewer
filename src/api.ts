import type {HistoryPoint,Report,Settings,Snapshot} from './types';
import {sourceKey} from './db';
export class LoadError extends Error{constructor(public status:number){super('Report request failed');}}
async function read(s:Settings,path:string){
 const url=new URL(`https://api.github.com/repos/${encodeURIComponent(s.owner)}/${encodeURIComponent(s.repo)}/contents/${path}`);
 url.searchParams.set('ref',s.branch);
 try{
 const res=await fetch(url,{headers:{Accept:'application/vnd.github.raw+json',Authorization:`Bearer ${s.token}`,'X-GitHub-Api-Version':'2022-11-28'},cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
 if(!res.ok)throw new LoadError(res.status);
 try{return await res.json();}catch{throw new LoadError(422);}
 }catch(e){if(e instanceof LoadError)throw e;throw new LoadError(0);}
}
export function parseReport(value:unknown):Report{
 if(!value||typeof value!=='object')throw new LoadError(422);
 const raw=value as Partial<Report>;
 if(typeof raw.report_id!=='string'||!/^[-A-Za-z0-9_]+$/.test(raw.report_id))throw new LoadError(422);
 if(!Array.isArray(raw.proposals)){if(raw.schema_version===1)throw new LoadError(422);raw.proposals=[];}
 const ids=new Set<string>();
 for(const p of raw.proposals){
 if(!/^A\d+$/.test(p.id)||ids.has(p.id)||!['new','reproposed','rejected','ignored'].includes(p.status)||!['high','medium','low'].includes(p.severity)||typeof p.title!=='string')throw new LoadError(422);
 ids.add(p.id);
 }
 return {...raw,thresholds:{notes_count:20,agents_chars:3000,note_chars:1500,decisions_chars:3000,...raw.thresholds},skipped_purposes:raw.skipped_purposes??[],metrics:{purposes:[],other_agents:[],violations_by_type:{},output_folders:[],recurring:[],...raw.metrics},last_execution:raw.last_execution??null} as Report;
}
export async function load(s:Settings,previous?:Snapshot):Promise<Snapshot>{
 const report=parseReport(await read(s,'latest.json'));
 if(previous?.report.report_id===report.report_id)return {...previous,fetchedAt:new Date().toISOString()};
 const history=await read(s,'history.json') as HistoryPoint[];
 if(!Array.isArray(history)||history.some(p=>typeof p.date!=='string'||typeof p.total_notes!=='number'||typeof p.total_violations!=='number'))throw new LoadError(422);
 return {id:sourceKey(s),source:sourceKey(s),report,history,fetchedAt:new Date().toISOString(),sample:false};
}
export async function connectionTest(s:Settings){return parseReport(await read(s,'latest.json'));}