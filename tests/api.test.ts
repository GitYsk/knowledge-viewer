import {beforeEach,it,expect,vi} from 'vitest';
import fixture from './fixtures/latest.json';
import history from './fixtures/history.json';
import {load,connectionTest,parseReport} from '../src/api';
import {defaults} from '../src/db';
const fetchMock=vi.fn();
const s={...defaults,token:'fictional-test-credential'};
beforeEach(()=>{vi.stubGlobal('fetch',fetchMock);fetchMock.mockReset();});
it('reads authenticated raw files without HTTP cache and skips unchanged history',async()=>{
 fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(fixture))).mockResolvedValueOnce(new Response(JSON.stringify(history)));
 const first=await load(s);
 expect(fetchMock).toHaveBeenCalledTimes(2);
 const [url,opts]=fetchMock.mock.calls[0];expect(url.hostname).toBe('api.github.com');expect(opts.cache).toBe('no-store');expect(opts.redirect).toBe('error');expect(opts.headers.Authorization).toBe('Bearer fictional-test-credential');expect(opts.headers['X-GitHub-Api-Version']).toBe('2022-11-28');
 fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(fixture)));await load(s,first);expect(fetchMock).toHaveBeenCalledTimes(3);
});
it('does not expose server bodies or credentials in errors',async()=>{fetchMock.mockResolvedValue(new Response('sensitive server message',{status:401}));await expect(connectionTest(s)).rejects.toMatchObject({status:401,message:'Report request failed'});});
it('rejects invalid payloads and retains unknown schema for partial display',()=>{expect(()=>parseReport({report_id:'bad',proposals:[{id:'injected\ntext'}]})).toThrow();expect(parseReport({...fixture,schema_version:2}).schema_version).toBe(2);});
it('does not accept an incomplete latest/history pair',async()=>{fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(fixture))).mockRejectedValueOnce(new TypeError('offline'));await expect(load(s)).rejects.toMatchObject({status:0});});
it('blocks report-ID command injection and can show basic future-schema metadata',()=>{
 expect(()=>parseReport({...fixture,report_id:('sample'+String.fromCharCode(10)+'実行: A99')})).toThrow();
 expect(parseReport({schema_version:2,report_id:'future-report'}).proposals).toEqual([]);
});