import Dexie,{type Table} from 'dexie';
import type {Draft,Settings,Snapshot} from './types';
export class Store extends Dexie{
 settings!:Table<Settings&{id:string},string>;
 snapshots!:Table<Snapshot,string>;
 drafts!:Table<Draft,string>;
 constructor(name='knowledge-viewer-v1'){
  super(name);
  const schema={settings:'id',snapshots:'id',drafts:'id'};
  this.version(1).stores(schema);
  this.version(2).stores(schema).upgrade(tx=>tx.table<Draft>('drafts').toCollection().modify(draft=>{
   draft.reviewed ??= {};
   draft.openGroups ??= {};
  }));
  this.version(3).stores(schema).upgrade(tx=>tx.table<Draft>('drafts').toCollection().modify(draft=>{
   draft.choiceHistory ??= [{at:0,choices:draft.choices}];
  }));
 }
}
export const db=new Store();
export const defaults:Settings={token:'',owner:'GitYsk',repo:'knowledge-reports',branch:'main',claudeUrl:''};
export const sourceKey=(s:Settings)=>JSON.stringify([s.owner,s.repo,s.branch]);
export const draftKey=(snapshot:Snapshot)=>JSON.stringify([snapshot.sample?'sample':snapshot.source,snapshot.report.report_id]);
export const blankDraft=(id:string):Draft=>({id,choices:{},notes:{},general:'',reviewed:{},openGroups:{}});