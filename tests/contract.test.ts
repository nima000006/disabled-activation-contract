import {describe,it,expect} from 'vitest';
import {scenarios,evaluateContract,summarize,probesFor,type Observation} from '../src/contract';
describe('contract model',()=>{
 for (const scenario of scenarios) {
   it(`${scenario.id}: accepts the intended behavior`,()=>{
     const observation:Observation={focusedByTab:scenario.focusPolicy==='discoverable',semanticDisabled:scenario.intendedDisabled,activations:Object.fromEntries(probesFor(scenario).map(p=>[p,scenario.intendedDisabled?0:1]))};
     expect(summarize(evaluateContract(scenario,observation))).toBe('pass');
   });
 }
 it('does not treat unmeasured probes as passed',()=>expect(summarize(evaluateContract(scenarios[0]!,{focusedByTab:true,semanticDisabled:false,activations:{}}))).toBe('unmeasured'));
 it('rejects a disabled-looking keyboard activation',()=>expect(summarize(evaluateContract(scenarios[3]!,{focusedByTab:true,semanticDisabled:true,activations:{pointer:0,enter:1,space:1}}))).toBe('fail'));
 it('exposes an implicit submit even when other checks pass',()=>expect(evaluateContract(scenarios[6]!,{focusedByTab:true,semanticDisabled:true,activations:{pointer:0,enter:0,space:0,implicit:1}}).find(c=>c.key==='implicit')?.passes).toBe(false));
 it('rejects double activation of enabled target',()=>expect(evaluateContract(scenarios[0]!,{focusedByTab:true,semanticDisabled:false,activations:{pointer:2}}).find(c=>c.key==='pointer')?.passes).toBe(false));
 it('requires discoverable focus for the aria guard',()=>expect(evaluateContract(scenarios[4]!,{focusedByTab:false,semanticDisabled:true,activations:{}})[0]?.passes).toBe(false));
 it('checks semantic disabled state separately',()=>expect(evaluateContract(scenarios[4]!,{focusedByTab:true,semanticDisabled:false,activations:{pointer:0,enter:0,space:0}})[1]?.passes).toBe(false));
 it('asks implicit submit only for form scenarios',()=>expect(scenarios.filter(s=>probesFor(s).includes('implicit')).map(s=>s.id)).toEqual(['form-aria','form-guarded']));
 it('fails outweigh unmeasured',()=>expect(summarize([{key:'a',expected:'0',observed:'1',passes:false},{key:'b',expected:'0',observed:'not measured',passes:null}])).toBe('fail'));
});
