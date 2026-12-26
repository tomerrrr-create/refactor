// Real menu interaction: grouping, keyboard/touch access and existing persistence.
import { readFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../dist/', import.meta.url));
let source = await readFile(root + 'js/app.js', 'utf8');
source = source.replace('      initializeApp();', `window.abTest={tech:()=>modals.openTechnicianMenu(),settings:getWorkspaceSettings};initializeApp().then(()=>abTest.ready=true);`);
for (const ms of [5000,1500,2000]) source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server = createServer(async (req,res) => {
 try {
  const file = new URL(req.url,'http://local').pathname.slice(1) || 'index.html';
  res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
  res.end(file==='js/app.js'?source:await readFile(root+file));
 } catch { res.writeHead(404);res.end(); }
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
const groups={
 technicianColorEntry:['compactColorsToggle','brushWindSelectorToggle','luminanceAnchorToggle'],
 technicianModesEntry:['simulationStripAutoplayToggle','evolutionOrientedLayoutToggle','rememberEvolutionModesToggle','sortStripAllMethodsToggle'],
 technicianIntroEntry:['openingChoiceToggle','introShowToggle'],
 technicianEvolutionDrawerEntry:['keepPlayingDrawerBorderToggle','keepPlayingDrawerGridToggle','keepPausedDrawerBorderToggle','keepPausedDrawerGridToggle'],
 technicianFeaturesEntry:['spiralExperimentToggle','breatheExperimentToggle','fibonacciExperimentToggle','polyrhythmCirclesExperimentToggle','patternsExperimentToggle','patternsCombinedExperimentToggle','turingRuntimeHistoryToggle','pulseShowPulsesToggle','treeExperimentToggle','treeVariantsExperimentToggle','treeGrowthDebugExperimentToggle']
};
try {
 for (const touch of [false,true]) {
  const context=await browser.newContext({viewport:touch?{width:320,height:667}:{width:1280,height:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
  await context.addInitScript(()=>{localStorage.setItem('userLanguage','en');localStorage.setItem('colorGridOpeningChoice','false');});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const tap=locator=>touch?locator.tap():locator.click();
  const boot=async reload=>{await(reload?page.reload():page.goto('http://127.0.0.1:'+server.address().port));await page.waitForFunction(()=>window.abTest?.ready);};
  const open=async()=>{await page.evaluate(()=>abTest.tech());await tap(page.locator('#btnConfigureAbTest'));};
  await boot(false);await page.evaluate(()=>abTest.tech());
  assert.deepEqual(await page.locator('.technician-header :is(h2,p)').allTextContents(),['Debug']);
  assert.equal(await page.locator('#technicianUpdateNote').count(),0);
  assert.equal(await page.locator('#btnTechnicianOrigin').innerText(),'Hard Reset');
  assert(await page.locator('#btnTechnicianOrigin').isVisible());
  assert(await page.locator('#profileControls').isHidden());
  await tap(page.locator('#btnConfigureProfiles'));
  assert(await page.locator('#profileControls').isVisible());
  assert.deepEqual(await page.locator('#profileControls [data-profile-choice]').allTextContents(),['1*','2*','3*']);
  assert.equal(await page.locator('#profileControls #btnResetWorkspace').innerText(),'Reset This Profile');
  assert.equal(await page.locator('#profileControls #btnTechnicianOrigin').count(),0);
  await tap(page.locator('[data-profile-dot="0"]'));
  const profileActions=page.locator('#profileActions');
  for(const action of ['Save','Export','Load','Copy']){
   const button=profileActions.getByRole('button',{name:action,exact:true});
   assert(await button.locator('span').isVisible());
   assert(await button.locator('svg').isVisible());
  }
  assert(await profileActions.evaluate(element=>element.scrollWidth<=element.clientWidth));
  await tap(page.locator('[data-profile-dot="0"]'));
  await tap(page.locator('#btnConfigureSettings'));
  assert(await page.locator('#profileControls').isHidden());
  assert.deepEqual(await page.locator('.technician-learning-links > button strong').allTextContents(),['Interactive Guide','Reference']);
  assert.equal(await page.locator('.technician-learning-links > button svg').count(),2);
  assert(await page.locator('#technicianDialog > .technician-footer #btnTechnicianStudio').isVisible());
  const menuBackground=await page.locator('#technicianDialog').evaluate(e=>getComputedStyle(e).backgroundImage);
  assert(menuBackground.includes('rgb(40, 37, 30)')&&menuBackground.includes('rgb(23, 25, 24)'), 'Debug uses its original panel colors');
  const reopen=page.locator('#technicianIntroEntry #btnReopenOpeningChoice');
  assert.equal(await reopen.count(),1);
  assert(await reopen.isHidden());
  const update=page.locator('.technician-update #btnTechnicianUpdate');
  assert(await update.isVisible());
  const updateBounds=await update.boundingBox();
  const cardsBounds=await page.locator('.technician-learning-links').boundingBox();
  const abTestBounds=await page.locator('#btnConfigureAbTest').boundingBox();
  assert(updateBounds.y>=cardsBounds.y+cardsBounds.height && updateBounds.y+updateBounds.height<=abTestBounds.y);
  assert(updateBounds.width<cardsBounds.width && updateBounds.height>=44,'Update is compact with a full touch target');
  assert(Math.abs(updateBounds.x+updateBounds.width/2-cardsBounds.x-cardsBounds.width/2)<1,'Update is centered beneath the learning cards');
  assert(await update.locator('svg').isVisible());
  for(const [id,fill,ink] of [
   ['btnShowIntroStartMenu','rgb(234, 210, 154)','rgb(36, 28, 16)'],
   ['btnTechnicianHelp','rgb(43, 43, 40)','rgb(251, 247, 236)'],
   ['btnTechnicianUpdate','rgb(29, 28, 24)','rgb(240, 232, 215)'],
   ['btnTechnicianOrigin','rgb(139, 58, 58)','rgb(255, 245, 236)']
  ]){
   const appearance=await page.locator('#'+id).evaluate(e=>{
    const style=getComputedStyle(e);
    return {fill:style.backgroundColor,ink:style.color};
   });
   assert.deepEqual(appearance,{fill,ink});
  }
  assert.equal(await page.locator('#technicianStartupTitle').count(),0);
  await page.locator('#technicianSettingsScroll').evaluate(e=>{e.scrollTop=0;});
  await page.screenshot({path:'/tmp/technician-cards-'+(touch?'touch':'mouse')+'.png'});
  await tap(page.locator('#btnTechnicianCloseTop'));await open();
  const settings=await page.evaluate(()=>abTest.settings());
  assert.deepEqual(await page.locator('#abTestSettings > details').evaluateAll(es=>es.map(e=>e.id)),Object.keys(groups));
  assert.deepEqual(await page.locator('#featureSettings > details').evaluateAll(es=>es.map(e=>e.id)),['pulseFeatureSettings','treeFeatureSettings']);
  assert.equal(await page.locator('#abTestSettings details[open]').count(),0);
  for (const [id,controls] of Object.entries(groups)) {
   assert.deepEqual(await page.locator('#'+id+' input[type=checkbox]').evaluateAll(es=>es.map(e=>e.id)),controls);
   const summary=page.locator('#'+id+' > summary');
   if(touch)await tap(summary);else {await summary.focus();await page.keyboard.press('Enter');}
   if(id==='technicianIntroEntry'){
    await tap(reopen);
    await page.locator('#openingChoiceDialog[open]').waitFor();
    await tap(page.locator('#btnCloseReopenedOpeningChoice'));
    await page.locator('#openingChoiceDialog').waitFor({state:'hidden'});
    assert(await reopen.isVisible(),'closing the startup choices returns to Startup & Intro');
   }
   if(id==='technicianFeaturesEntry'){
    assert(await page.locator('#treeExperimentToggle').isHidden());
    await tap(page.locator('#btnConfigureTree'));
    assert.deepEqual(await page.locator('#treeExperimentalControls label > span').allTextContents(),['Enabled','Comparison','Growth Log']);
    assert(await page.locator('#pulseShowPulsesToggle').isHidden());
    await tap(page.locator('#pulseFeatureSettings > summary'));
   }
   for(const control of controls)assert(await page.locator('#'+control).isVisible(),control+' accessible');
  }
  assert.equal(await page.locator('#abTestSettings > details[open]').count(),5,'groups stay independently open');
  assert.deepEqual(await page.evaluate(()=>abTest.settings()),settings,'opening groups changes no preferences');
  assert(!(await page.locator('#introShowToggle').isDisabled()));
  assert.equal(await page.locator('#introQuickStartToggle').count(),0);
  for(const id of ['introShowToggle','evolutionOrientedLayoutToggle'])assert.equal(await page.locator('#'+id).locator('..').locator('.technician-badge svg').count(),1);
  await page.locator('#compactColorsToggle').uncheck();
  await page.locator('#simulationStripAutoplayToggle').check();
  await tap(page.locator('#btnTechnicianCloseTop'));await open();
  assert.equal(await page.locator('#abTestSettings details[open]').count(),0,'reopening collapses all groups');
  await tap(page.locator('#technicianModesEntry > summary'));
  assert(await page.locator('#simulationStripAutoplayToggle').isChecked());
  await tap(page.locator('#btnConfigureProfiles'));
  assert(await page.locator('#abTestSettings').isHidden());
  await tap(page.locator('[data-profile-choice="1"]'));assert(!(await page.locator('#simulationStripAutoplayToggle').isChecked()));
  await tap(page.locator('[data-profile-choice="0"]'));assert(await page.locator('#simulationStripAutoplayToggle').isChecked());
  await tap(page.locator('#btnTechnicianCloseTop'));await boot(true);await open();
  await tap(page.locator('#technicianColorEntry > summary'));assert(!(await page.locator('#compactColorsToggle').isChecked()),'device preference survives reload');
  await tap(page.locator('#technicianModesEntry > summary'));assert(await page.locator('#simulationStripAutoplayToggle').isChecked(),'profile preference survives reload');
  await tap(page.locator('#technicianColorEntry > summary'));await tap(page.locator('#technicianModesEntry > summary'));
  assert(await page.locator('#technicianDialog').evaluate(e=>e.scrollWidth<=e.clientWidth),'no horizontal dialog overflow');
  await mkdir('/tmp/ab-test-groups',{recursive:true});await page.screenshot({path:'/tmp/ab-test-groups/'+(touch?'touch':'mouse')+'.png'});
  await tap(page.locator('#btnConfigureSettings'));
  assert(await page.locator('#abTestSettings').isHidden());
  assert.deepEqual(await page.locator('#technicianSettings > details').evaluateAll(es=>es.map(e=>e.id)),['technicianDisplayEntry','technicianMacroEntry','technicianInitEntry','technicianStartupEntry']);
  for(const id of ['Display','Macro','Init','Startup']){await tap(page.locator('#btnConfigure'+id));assert(await page.locator('#btnConfigure'+id).evaluate(e=>e.parentElement.open));if(id==='Display')await page.screenshot({path:'/tmp/technician-settings-'+(touch?'touch':'mouse')+'.png'});}
  await page.locator('#initBoardSize').selectOption('101');await page.locator('#initBrushSize').selectOption('5');await tap(page.locator('#initSettingsForm [type=submit]'));
  await page.locator('#startupBoardSize').selectOption('149');await tap(page.locator('#startupSettingsForm [type=submit]'));
  await tap(page.locator('#btnTechnicianCloseTop'));await boot(true);await page.evaluate(()=>abTest.tech());await tap(page.locator('#btnConfigureSettings'));
  assert.equal(await page.locator('#technicianSettings details[open]').count(),0);
  for(const id of ['Display','Macro','Init','Startup'])assert.equal(await page.locator('#btnConfigure'+id).evaluate(e=>getComputedStyle(e).flexDirection),'row','Settings shares the A/B summary layout');
  await tap(page.locator('#btnConfigureInit'));assert.equal(await page.locator('#initBoardSize').inputValue(),'101');assert.equal(await page.locator('#initBrushSize').inputValue(),'5');
  await tap(page.locator('#btnConfigureStartup'));assert.equal(await page.locator('#startupBoardSize').inputValue(),'149');
  await tap(page.locator('#btnConfigureProfiles'));
  const resetProfile=page.locator('#btnResetWorkspace');
  await tap(resetProfile);
  assert(await page.locator('#workspaceResetConfirmation').isVisible());
  await tap(page.locator('#btnCancelWorkspaceReset'));
  assert.equal(await resetProfile.getAttribute('aria-expanded'),'false');
  await tap(resetProfile);
  await tap(page.locator('#btnConfirmWorkspaceReset'));
  assert.equal(await page.locator('#workspaceResetStatus').getAttribute('data-debug-text'),'workspace_reset_done');
  assert.notEqual((await page.evaluate(()=>abTest.settings())).startup.boardSize,149);
  const duplicateIds=await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.filter((id,i)=>ids.indexOf(id)!==i);});assert.deepEqual(duplicateIds,[]);
  assert.deepEqual(errors,[]);console.log((touch?'Touch 320px':'Mouse + keyboard')+': five A/B groups, four Settings groups, saved forms, independent expansion, intro switches, unchanged settings and persistence passed');
  await context.close();
 }
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
