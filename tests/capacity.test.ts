import {it,expect} from 'vitest';
import history from './fixtures/history.json';
import {capacity,capacityBars,capacityHistory,capacityUnit} from '../src/capacity';
it('uses KB, MB and GB at binary boundaries and clamps exclusions at zero',()=>{
 expect([1024,1024**2,1024**3].map(n=>capacityUnit(n).name)).toEqual(['KB','MB','GB']);
 expect(capacity({bytes:2048,env_bytes:1024},false)).toBe(1024);
 expect(capacity({bytes:2048,env_bytes:1024},true)).toBe(2048);
 expect(capacity({bytes:0,env_bytes:1024},false)).toBe(0);
});
it('ignores missing and null measurements but preserves their dates for graph gaps',()=>{
 const one=history[0];
 expect(capacityHistory([{...one,output_sizes:null},{...one,output_sizes:undefined}])).toEqual({types:[],measured:0});
 expect(capacityHistory([one,{...one,output_sizes:null}])).toMatchObject({measured:1});
 expect(capacityHistory(history).types).toEqual(['3D Models','PDFs','Programs']);
});
it('sorts by visible capacity and combines items past the top ten without losing bytes',()=>{
 const items=Array.from({length:12},(_,i)=>({name:'folder '+i,bytes:100+i,env_bytes:i===11?111:0}));
 const compact=capacityBars(items,false,false);
 expect(compact[0].name).toBe('folder 10');
 expect(compact[10]).toMatchObject({name:'その他（2項目）',bytes:211,env_bytes:111});
 expect(capacityBars(items,true,true)[0].name).toBe('folder 11');
});
