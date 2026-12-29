import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { scenarios, probesFor, evaluateContract, summarize, type Check, type Observation, type Probe, type Scenario } from './contract';
import './style.css';

type Ledger = { focus: boolean | null; semantic: boolean | null; counts: Partial<Record<Probe, number>> };
const blank = (): Ledger => ({ focus: null, semantic: null, counts: {} });
const initial = () => Object.fromEntries(scenarios.map(s => [s.id, blank()])) as Record<string, Ledger>;
function App(){
 const [selected, setSelected] = useState<Scenario>(scenarios[0]!);
 const [total, setTotal] = useState(0);
 const [ledgers, setLedgers] = useState(initial);
 const [logs, setLogs] = useState<string[]>([]);
 const [probe, setProbe] = useState<Probe>('pointer');
 const ledger = ledgers[selected.id]!;
 const observed: Observation = { focusedByTab: ledger.focus ?? false, semanticDisabled: ledger.semantic ?? false, activations: ledger.counts };
 const checks = evaluateContract(selected, observed).map((c): Check => {
   if ((c.key === 'Tab focus' && ledger.focus === null) || (c.key === 'Disabled semantics' && ledger.semantic === null)) return {...c, passes:null,observed:'not measured'};
   return c;
 });
 function patchLedger(change: Partial<Ledger>){setLedgers(prev => ({...prev,[selected.id]:{...prev[selected.id]!,...change}}));}
 function record(message:string){setLogs(prev => [...prev.slice(-7),message]);}
 function action(){if(selected.guarded){record('Action blocked at click boundary');return;}setTotal(t=>t+1);record('Action committed (+1)');}
 function submit(e: React.FormEvent){e.preventDefault();if(selected.guarded){record('Submission blocked at form boundary');return;}setTotal(t=>t+1);record('Form submitted (+1)');}
 function choose(s:Scenario){setSelected(s);setTotal(0);setLogs([]);setProbe('pointer');}
 function reset(){setTotal(0);setLogs([]);patchLedger(blank());}
 let button=<button className={'test-control'+(selected.intendedDisabled?' unavailable':'')+(selected.pointerOnly?' pointer-only':'')} type={selected.form?'submit':'button'} disabled={selected.native} aria-disabled={selected.aria?true:undefined} aria-describedby={selected.intendedDisabled?'reason':undefined} onClick={selected.form?undefined:action} data-testid="target">Save changes</button>;
 function download(){
   const report = { version:1, kind:'manual-observations', note:'Self-recorded evidence; not an automated audit or certification.', scenarios: scenarios.map(s=>({id:s.id, ...ledgers[s.id]!}))};
   const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
   const link=document.createElement('a');link.href=url;link.download='disabled-activation-observations.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }
 return <div className="shell">
  <header className="top"><div className="brand"><span className="logo" aria-hidden="true">⌁</span> <div><strong>Activation Contract</strong><small>CONTROLLED ACCESSIBILITY LAB</small></div></div><button onClick={download} className="secondary">Export observations ↓</button></header>
  <main>
   <div className="intro"><span className="eyebrow">01 / INTERACTION INTEGRITY</span><h1>Disabled is a contract,<br/>not just an attribute.</h1><p>Compare what a browser exposes with what its pointer and keyboard can actually activate. All actions are simulated locally.</p></div>
   <div className="layout">
    <aside aria-label="Test scenarios"><h2>Scenarios <span>07</span></h2>{scenarios.map((s,i)=><button key={s.id} data-testid={`scenario-${s.id}`} aria-pressed={selected.id===s.id} className="scenario" onClick={()=>choose(s)}><span className="num">{String(i+1).padStart(2,'0')}</span><span>{s.title}<small>{s.detail}</small></span><span aria-hidden="true">›</span></button>)}</aside>
    <section className="panel" aria-labelledby="selected-title">
      <div className="panelhead"><div><span className="eyebrow">LIVE FIXTURE</span><h2 id="selected-title">{selected.title}</h2><p>{selected.detail}</p></div><span className={'badge '+summarize(checks)}>{summarize(checks)}</span></div>
      <section className="fixture" aria-label="Interactive test fixture"><div className="fixturehead"><span>SIMULATED WRITE</span><button className="secondary" onClick={()=>{setTotal(0);setLogs([]);}}>Clear counter</button></div>
        <div className="counter"><strong data-testid="count" aria-live="polite">{total}</strong><span>committed actions</span></div>
        <div className="controls"><button type="button" className="secondary" data-testid="before">Before</button>
        {selected.form?<form onSubmit={submit}><label htmlFor="draft">Draft text</label><input id="draft" defaultValue="Sample update"/>{button}</form>:button}
        <button type="button" className="secondary" data-testid="after">After</button></div>
        {selected.intendedDisabled&&<p id="reason">Saving is unavailable in this test fixture.</p>}
        <ol className="logs" aria-label="Event log" aria-live="polite">{logs.length?logs.map((l,i)=><li key={i}>{l}</li>):<li>No action recorded yet.</li>}</ol>
      </section>
      <div className="observations"><div className="section-title"><h3>Record your checks</h3><button className="secondary" onClick={reset}>Reset scenario</button></div><p>These are manual observations, not automatic results. Use the controls above, check focus/disabled state in DevTools, and record actual counts for each isolated probe.</p>
        <div className="record-row"><label htmlFor="focus">Tab focus</label><select id="focus" value={ledger.focus===null?'':String(ledger.focus)} onChange={e=>patchLedger({focus:e.target.value===''?null:e.target.value==='true'})}><option value="">Not measured</option><option value="true">Reachable</option><option value="false">Skipped</option></select></div>
        <div className="record-row"><label htmlFor="semantics">Disabled semantics</label><select id="semantics" value={ledger.semantic===null?'':String(ledger.semantic)} onChange={e=>patchLedger({semantic:e.target.value===''?null:e.target.value==='true'})}><option value="">Not measured</option><option value="true">Disabled</option><option value="false">Enabled</option></select></div>
        <div className="record-row probe"><label htmlFor="probe">Activation probe</label><select id="probe" value={probe} onChange={e=>setProbe(e.target.value as Probe)}>{probesFor(selected).map(p=><option key={p}>{p}</option>)}</select><button className="secondary" onClick={()=>patchLedger({counts:{...ledger.counts,[probe]:total}})}>Record count</button></div>
        <p className="hint">Clear counter before each probe. Use Tab from “Before”, Enter / Space on the focused target, the real pointer, or Enter in the draft input for a form. For a native skipped button, record keyboard delta 0 only after confirming Tab skips it.</p>
      </div>
      <section aria-label="Contract results"><h3>Contract matrix</h3><div className="table-scroll"><table><thead><tr><th>Check</th><th>Expected</th><th>Observed</th><th>Result</th></tr></thead><tbody>{checks.map(c=><tr key={c.key}><th scope="row">{c.key}</th><td>{c.expected}</td><td>{c.observed}</td><td><span className={'result '+(c.passes===null?'unmeasured':c.passes?'pass':'fail')}>{c.passes===null?'Pending':c.passes?'Pass':'Fail'}</span></td></tr>)}</tbody></table></div></section>
    </section>
   </div>
   <footer>Local-only synthetic fixture · No network, customer records, or real writes · Not an accessibility certification</footer>
  </main>
 </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
