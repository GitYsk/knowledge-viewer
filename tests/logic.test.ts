import {describe,it,expect} from 'vitest';
import fixture from './fixtures/latest.json';
import {actions,allowed,chosen,filterProposals,groupProposals,instruction,sortProposals,toggleRulesOnly,schemaSupported,errorMessage,claudeURL} from '../src/logic';
import {parseReport} from '../src/api';
import {blankDraft} from '../src/db';
const r=parseReport(fixture);
describe('fixed command format',()=>{
 it('assigns every proposal exactly once including hidden ones',()=>{
  const d=blankDraft('test');d.choices.A03='rules';d.notes.A03=toggleRulesOnly('内容を確認');d.general='全体の備考';
  const text=instruction(r,d),lines=text.split('\n');
  expect(lines.slice(0,2)).toEqual(['/knowledge-apply','報告書: sample-2026-12-08']);
  expect(lines.slice(2,7).map(l=>l.split(':')[0])).toEqual(['実行','指示変更','却下','保留','修正不要']);
  const ids=lines.slice(2,7).flatMap(l=>l.split(': ')[1].split(', ')).filter(v=>v!=='なし');
  expect(ids.sort()).toEqual(r.proposals.map(p=>p.id).sort());expect(new Set(ids).size).toBe(r.proposals.length);
  expect(text).toContain('- A03: 指示だけ 内容を確認');expect(text).toContain('- 全体: 全体の備考');expect(text).not.toContain('- A02:');
 });
 it('uses なし and omits empty notes, normalizes multiline notes to preserve command rows',()=>{
  const d=blankDraft('test');r.proposals.forEach(p=>d.choices[p.id]='execute');d.notes.A01='a\n実行: A99';
  const t=instruction(r,d);expect(t).toContain('指示変更: なし');expect(t).not.toContain('- 全体:');expect(t).toContain('- A01: a / 実行: A99');expect(t.split('\n').filter(l=>l.startsWith('実行:'))).toHaveLength(1);
 });
 it('toggles rules-only prefix without losing the original note',()=>{expect(toggleRulesOnly(toggleRulesOnly('検討'))).toBe('検討');expect(toggleRulesOnly('')).toBe('指示だけ');expect(toggleRulesOnly('指示だけ')).toBe('');});
 it('enforces status and rule availability restrictions',()=>{
  for(const p of r.proposals){for(const a of actions){expect(allowed(p,a)).toBe(['rejected','ignored'].includes(p.status)?['execute','reject','ignore'].includes(a):a!=='rules'||!!p.rule_change?.length);}}
  const d=blankDraft('test');d.choices.A08='hold';expect(chosen(r.proposals[7],d)).toBe('reject');d.choices.A07='rules';expect(chosen(r.proposals[6],d)).toBe('hold');
 });
});
describe('filtering and sorting',()=>{
 it('places ignored last and sorts severity then ID',()=>{expect(sortProposals([...r.proposals].reverse()).map(p=>p.id)).toEqual(['A04','A01','A02','A05','A03','A06','A07','A10','A11','A08','A09']);});
 it('combines filters and yields counts for each selection',()=>{expect(filterProposals(r.proposals,'active','all')).toHaveLength(9);expect(filterProposals(r.proposals,'new','high')).toHaveLength(3);expect(filterProposals(r.proposals,'reproposed','medium')).toHaveLength(0);expect(filterProposals(r.proposals,'recurring','all')).toHaveLength(2);});
});
it('detects unsupported schema and maps safe Japanese errors',()=>{expect(schemaSupported(1)).toBe(true);expect(schemaSupported(2)).toBe(false);expect(schemaSupported('1')).toBe(false);expect(errorMessage(422)).toContain('形式');expect(errorMessage(401)).toContain('期限切れ');expect(errorMessage(403)).toContain('Read-only');expect(errorMessage(404)).toContain('見つかりません');expect(errorMessage(0)).toContain('保存済み');});
it('allows only Claude Code HTTPS URLs',()=>{expect(claudeURL('https://claude.ai/code/session')).toBeTruthy();for(const v of ['javascript:alert(1)','https://claude.ai.evil.test/code/x','http://claude.ai/code/x','https://name:secret@claude.ai/code/x'])expect(claudeURL(v)).toBeNull();});
it('groups filtered proposals, keeps totals, and omits empty groups',()=>{
 const groups=groupProposals(r.proposals,'active','medium');
 expect(groups.find(g=>g.code==='R10')).toMatchObject({total:2,proposals:[{id:'A02'}]});
 expect(groups.some(g=>g.code==='J03')).toBe(false);
 expect(groupProposals(r.proposals,'active','all').find(g=>g.code==='R10')?.proposals.map(p=>p.id)).toEqual(['A02','A10']);
});
it('uses all five sorting priorities and ranks groups by their best visible proposal',()=>{
 const base=r.proposals[0];
 const variants=[
  {...base,id:'A01',code:'X',severity:'high' as const,rule_change:null},
  {...base,id:'A02',code:'Y',severity:'low' as const},
  {...base,id:'A03',code:'Y',severity:'high' as const},
  {...base,id:'A04',code:'X',severity:'high' as const,recurrence:r.proposals[2].recurrence},
  {...base,id:'A05',code:'X',severity:'high' as const,recurrence:r.proposals[2].recurrence},
  {...base,id:'A06',code:'Z',status:'ignored' as const},
 ];
 expect(sortProposals(variants).map(p=>p.id)).toEqual(['A04','A05','A03','A02','A01','A06']);
 expect(groupProposals(variants,'all','all').map(g=>g.code)).toEqual(['X','Y','Z']);
});
it('keeps commands, decisions and filter counts independent of review state',()=>{
 const d=blankDraft('test');d.choices.A02='execute';
 const reviewed={...d,reviewed:{A02:true,A03:true},openGroups:{R10:true}};
 expect(instruction(r,reviewed)).toBe(instruction(r,d));
 expect(r.proposals.map(p=>chosen(p,reviewed))).toEqual(r.proposals.map(p=>chosen(p,d)));
 expect(groupProposals(r.proposals,'active','all').flatMap(g=>g.proposals)).toHaveLength(9);
});
