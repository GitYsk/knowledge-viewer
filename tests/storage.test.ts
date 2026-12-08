import 'fake-indexeddb/auto';
import {it,expect} from 'vitest';
import {db,blankDraft,sourceKey,defaults} from '../src/db';
it('persists report-specific choices and isolates reports and repositories',async()=>{
 const a=blankDraft('repository-a/report-1');a.choices.A01='rules';a.notes.A01='指示だけ';
 await db.drafts.put(a);db.close();await db.open();
 expect((await db.drafts.get(a.id))?.notes.A01).toBe('指示だけ');expect(await db.drafts.get('repository-a/report-2')).toBeUndefined();
 expect(sourceKey(defaults)).not.toBe(sourceKey({...defaults,repo:'another-repo'}));await db.delete();
});