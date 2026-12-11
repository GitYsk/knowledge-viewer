import 'fake-indexeddb/auto';
import {it,expect} from 'vitest';
import {db,blankDraft,sourceKey,defaults} from '../src/db';
it('persists report-specific choices and isolates reports and repositories',async()=>{
 const a=blankDraft('repository-a/report-1');a.choices.A01='rules';a.notes.A01='指示だけ';
 await db.drafts.put(a);db.close();await db.open();
 expect((await db.drafts.get(a.id))?.notes.A01).toBe('指示だけ');expect(await db.drafts.get('repository-a/report-2')).toBeUndefined();
 expect(sourceKey(defaults)).not.toBe(sourceKey({...defaults,repo:'another-repo'}));await db.delete();
});
it('upgrades the version 1 database in place and retains credentials, snapshots, choices and notes',async()=>{
 const {default:Dexie}=await import('dexie');
 const {Store}=await import('../src/db');
 const name='test-v1-migration';
 const legacy=new Dexie(name);
 legacy.version(1).stores({settings:'id',snapshots:'id',drafts:'id'});
 const original={id:'report-1',choices:{A02:'execute'},notes:{A02:'既存の備考'},general:'全体の備考'};
 const settings={...defaults,id:'main',token:'fictional-migration-token'};
 const snapshot={id:'snapshot',report:{report_id:'report-1'}};
 await legacy.table('drafts').put(original);
 await legacy.table('settings').put(settings);
 await legacy.table('snapshots').put(snapshot);
 legacy.close();
 const upgraded=new Store(name);
 try{
  expect(await upgraded.drafts.get(original.id)).toEqual({...original,reviewed:{},openGroups:{},choiceHistory:[{at:0,choices:original.choices}]});
  expect(upgraded.verno).toBe(3);
  expect(await upgraded.settings.get('main')).toEqual(settings);
  expect(await upgraded.snapshots.get(snapshot.id)).toEqual(snapshot);
 }finally{await upgraded.delete();}
});

it('retains existing review status, credentials and choices before adding version 3 fields',async()=>{
 const {default:Dexie}=await import('dexie');
 const {Store}=await import('../src/db');
 const name='test-v2-migration';
 const legacy=new Dexie(name);
 legacy.version(2).stores({settings:'id',snapshots:'id',drafts:'id'});
 const original={...blankDraft('report'),choices:{A01:'execute'},notes:{A01:'既存の備考'},reviewed:{A01:true},openGroups:{R01:true}};
 const settings={...defaults,id:'main',token:'fictional-migration-token'};
 await legacy.table('drafts').put(original);
 await legacy.table('settings').put(settings);legacy.close();
 const upgraded=new Store(name);
 try{
  expect(await upgraded.drafts.get('report')).toEqual({...original,choiceHistory:[{at:0,choices:original.choices}]});
  expect(await upgraded.settings.get('main')).toEqual(settings);
 }finally{await upgraded.delete();}
});
