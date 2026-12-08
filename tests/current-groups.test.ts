import {it,expect} from 'vitest';
import fixture from './fixtures/latest.json';
import {parseReport} from '../src/api';
import {currentGroups,outputKind} from '../src/currentGroups';
it('groups categories and counts only rows with matching active proposals',()=>{
 const report=parseReport(fixture);
 const seed=report.proposals[0];
 const scope='Design/Imaginary Garden';
 report.proposals.push(
  {...seed,code:'R01',purpose:scope},
  {...seed,code:'R01',purpose:scope},
  {...seed,code:'R01',status:'ignored',purpose:'Class/Imaginary Seminar'},
  {...seed,code:'R03',purpose:scope,targets:[{path:scope+'/'+report.metrics.purposes[0].oversized_notes[0].file,sha256:''}]},
 );
 const groups=currentGroups(report);
 expect(groups.notes[0]).toMatchObject({name:'Design',breaches:1,proposals:1});
 expect(groups.notes.find(g=>g.name==='Class')?.proposals).toBe(0);
 expect(groups.agents.find(g=>g.name==='全体')?.rows[0].path).toBe('AGENTS.md');
 expect(groups.agents.find(g=>g.name==='Class')?.rows.map(p=>p.path)).toContain('Class/AGENTS.md');
 expect(groups.oversized[0].proposals).toBe(1);
 expect(groups.folders.map(g=>[g.name,g.proposals])).toEqual([['3D Models',1],['Programs',1]]);
 expect(groups.recurring[0]).toMatchObject({name:'Design',breaches:1,proposals:1});
 expect(outputKind('@/Downloads/Other/Example')).toBe('その他');
});
