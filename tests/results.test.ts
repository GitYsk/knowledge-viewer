import {it,expect} from 'vitest';
import fixture from './fixtures/latest.json';
import execution from './fixtures/results/sample-2026-12-08.json';
import {parseReport} from '../src/api';
import {blankDraft} from '../src/db';
import {filterProposals} from '../src/logic';
import {reviewCount,summarizeExecution,withChoices} from '../src/results';
import type {ExecutionResult} from '../src/types';
const report=parseReport(fixture);
const outcome=execution as ExecutionResult;
it('counts checked proposals only within the filtered group',()=>{
 const group=filterProposals(report.proposals,'active','medium').filter(p=>p.code==='R10');
 const draft={...blankDraft('test'),reviewed:{A02:true}};
 expect(reviewCount(group,draft)).toBe(group.length);
 expect(reviewCount(report.proposals.filter(p=>p.code==='R10'),draft)).toBe(1);
});
it('handles absent results, mixed results, and all-done results with no local decisions',()=>{
 const draft=blankDraft('test');
 expect(summarizeExecution(null,report.proposals,draft)).toBeNull();
 expect(summarizeExecution({...outcome,results:[]},report.proposals,draft)).toBeNull();
 expect(summarizeExecution(outcome,report.proposals,draft)).toEqual({done:1,skipped:1,failed:1,pending:0,complete:false});
 expect(summarizeExecution({...outcome,results:[outcome.results[0]]},report.proposals,draft)?.complete).toBe(true);
});
it('uses the decisions at execution time and counts missing rows as pending',()=>{
 const before=withChoices(blankDraft('test'),{A01:'hold',A02:'rules',A03:'hold'},Date.parse(outcome.executed_at)-10);
 const after=withChoices(before,{A01:'execute',A02:'hold',A03:'execute'},Date.parse(outcome.executed_at)+10);
 expect(summarizeExecution(outcome,report.proposals,after)).toMatchObject({done:1,complete:true});
 const pending=withChoices(before,{A01:'hold',A02:'rules',A03:'hold',A05:'execute'},Date.parse(outcome.executed_at)-1);
 expect(summarizeExecution(outcome,report.proposals,pending)).toMatchObject({done:1,pending:1,complete:false});
 const failedRule={...outcome.results[0],rule_result:'failed' as const};
 expect(summarizeExecution({...outcome,results:[failedRule]},report.proposals,after)).toMatchObject({failed:1,complete:false});
});
