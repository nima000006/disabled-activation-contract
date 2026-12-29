import {test, expect} from '@playwright/test';
import {evaluateContract,scenarios,summarize,type Observation} from '../src/contract';
const expected = {
 enabled: [true,false,1,1,1,undefined],
 native: [false,true,0,0,0,undefined],
 'aria-only': [true,true,1,1,1,undefined],
 'pointer-only': [true,true,0,1,1,undefined],
 guarded: [true,true,0,0,0,undefined],
 'form-aria': [true,true,1,1,1,1],
 'form-guarded': [true,true,0,0,0,0],
} as const;
for(const scenario of scenarios) {
 test(`${scenario.id}: physical activation and actual semantics`,async({page,browser})=>{
   if(scenario.id==='enabled') console.log('Chromium runtime:',browser.version());
   await page.goto('/');
   await page.getByTestId(`scenario-${scenario.id}`).click();
   const target=page.getByTestId('target');
   const count=page.getByTestId('count');
   const clear=async()=>{await page.getByRole('button',{name:'Clear counter'}).click();await expect(count).toHaveText('0');};
   const value=async()=>Number(await count.textContent());
   const observeFocus=async()=>{
      await page.getByTestId('before').focus();
      if(scenario.form){await page.keyboard.press('Tab');await expect(page.getByLabel('Draft text')).toBeFocused();}
      await page.keyboard.press('Tab');
      return await target.evaluate(el=>document.activeElement===el);
   };
   const focusedByTab=await observeFocus();
   const semanticDisabled=await target.isDisabled();
   // Physical hit-testing rather than locator.click(), which waits for enabled semantics.
   const box=await target.boundingBox();if(!box)throw new Error('Target missing');
   await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
   const pointer=await value();
   await clear();
   let enter=0,space=0,implicit:number|undefined;
   // For skipped native controls, prove the Tab focus is on After. Do not send a key to another arbitrary control.
   if(await observeFocus()){await page.keyboard.press('Enter');enter=await value();}else{await expect(page.getByTestId('after')).toBeFocused();enter=await value();}
   await clear();
   if(await observeFocus()){await page.keyboard.press('Space');space=await value();}else{await expect(page.getByTestId('after')).toBeFocused();space=await value();}
   if(scenario.form){await clear();await page.getByLabel('Draft text').focus();await page.keyboard.press('Enter');implicit=await value();}
   const observation:Observation={focusedByTab,semanticDisabled,activations:{pointer,enter,space,implicit}};
   expect([focusedByTab,semanticDisabled,pointer,enter,space,implicit]).toEqual([...expected[scenario.id]]);
   expect(summarize(evaluateContract(scenario,observation))).toBe(['aria-only','pointer-only','form-aria'].includes(scenario.id)?'fail':'pass');
 });
}
test('records observed results without inventing passes; exports local JSON',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Pointer-only guard',exact:false}).click();
 await expect(page.getByRole('table').getByText('Pending')).toHaveCount(5);
 await page.getByLabel('Tab focus').selectOption('true');
 await page.getByLabel('Disabled semantics').selectOption('true');
 await page.getByLabel('Activation probe').selectOption('enter');
 await page.getByTestId('target').focus();await page.keyboard.press('Enter');
 await expect(page.getByTestId('count')).toHaveText('1');
 await page.getByRole('button',{name:'Record count'}).click();
 await expect(page.getByRole('row',{name:'enter 0 1 Fail'})).toBeVisible();
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Export observations'}).click();const download=await pending;
 expect(download.suggestedFilename()).toBe('disabled-activation-observations.json');
 const fs=await import('node:fs/promises');const path=await download.path();if(!path)throw Error('Missing download');const json=JSON.parse(await fs.readFile(path,'utf8'));
 expect(json.kind).toBe('manual-observations');expect(json.scenarios.find((s:{id:string})=>s.id==='pointer-only').counts.enter).toBe(1);
 await page.getByRole('button',{name:'Reset scenario'}).click();await expect(page.getByRole('table').getByText('Pending')).toHaveCount(5);
});
for (const width of [320,390,1440]) test(`viewport ${width}: no document overflow`,async({page})=>{
 await page.setViewportSize({width,height:900});await page.goto('/');
 await page.getByRole('button',{name:'Form submit guard',exact:false}).click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await expect(page.getByTestId('target')).toBeVisible();
});
