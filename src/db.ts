import Dexie,{type Table} from 'dexie';
import type {Draft,Settings,Snapshot} from './types';
class Store extends Dexie{
 settings!:Table<Settings&{id:string},string>;
 snapshots!:Table<Snapshot,string>;
 drafts!:Table<Draft,string>;
 constructor(){super('knowledge-viewer-v1');this.version(1).stores({settings:'id',snapshots:'id',drafts:'id'});}
}
export const db=new Store();
export const defaults:Settings={token:'',owner:'GitYsk',repo:'knowledge-reports',branch:'main',claudeUrl:''};
export const sourceKey=(s:Settings)=>JSON.stringify([s.owner,s.repo,s.branch]);
export const draftKey=(snapshot:Snapshot)=>JSON.stringify([snapshot.sample?'sample':snapshot.source,snapshot.report.report_id]);
export const blankDraft=(id:string):Draft=>({id,choices:{},notes:{},general:''});