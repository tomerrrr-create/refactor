// Real Pulse Sparks controls, live sorting, history and logger-to-player round trips.
// Test hooks are served in memory; application sources are not instrumented on disk.
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const artifacts='/tmp/pulse-drawer-contract';await mkdir(artifacts,{recursive:true});
const instrument=async dir=>{let source=await readFile(path.join(dir,'js/app.js'),'utf8');source=source.replace('      initializeApp();',`window.spiralTest={
 setup:()=>{stopMacro();pauseLife();resetArmedState();activePaletteIndex=0;currentSortMethod='luminance';C.PALETTES.forEach(p=>p.colors=sortColorsArray(p.originalColors,'luminance'));n=31;initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{t.k=t.v=(i*7+3)%paletteLen();t.isGold=i===0;});isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');dom.btnStepForward.classList.remove('control-hidden');history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;nextHistoryActionId=1;logCurrentStateAsInit();renderToScreen(null);},
 placeTuring:()=>{const index=evolutionSlots.indexOf('turing');if(index>=30){evolutionSlots.splice(index,1);evolutionSlots[16]='turing';evolutionDrawer.applyLayout();}},
 panel:sim=>{pauseLife();isSimModeActive=sim;dom.controlsContainer.classList.toggle('sim-mode-active',sim);},loaded:value=>isMacroLoaded=value,patterns:visible=>{experimentalSimulations.set("patterns",visible);refreshExperimentalSimulationControls();evolutionDrawer.applyLayout();},openPulse:()=>pulseSettingsUI.open(),pulseRules:getPulseRules, dark:goDark, parse:parseMacroText, sort:selectSortMethod, memory:value=>cycleMemory.setEnabled(value),reset:()=>resetEvolutionCycle('spiral'),open:()=>modals.openSpiralSettingsModal(),openGravity:()=>modals.openGravitationalSortSettingsModal(),tech:()=>modals.openTechnicianMenu(),restore:applyState,project:getCurrentState,settings:getWorkspaceSettings,
 state:()=>({armed:armedSimulation,gravity:gsMode,method:spiralRules.method,mode:spiralMode,playing:isLifePlaying,gen:currentGenerationCount,loaded:isMacroLoaded,animating:isAnimating,tiles:boardState.map(t=>[t.k,t.v,t.isGold]),logs:[...artRecipeLog]})};initializeApp().then(()=>spiralTest.ready=true);`);for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');return source;};
const source=await instrument(root);
const server=createServer(async(req,res)=>{try{
 const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
 res.end(file==='js/app.js'?source:await readFile(path.join(root,file)));
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const init=lang=>{localStorage.setItem('userLanguage',lang);window.resetSpiralRandom=()=>{let seed=14327;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};};Date.now=()=>1700000000000;};
const replay=async(page,text)=>{await page.locator('#projectFileInput').setInputFiles({name:'spiral.txt',mimeType:'text/plain',buffer:Buffer.from(text)});await page.waitForFunction(()=>spiralTest.state().loaded);await page.locator('#btnMacroPlay').click();await page.waitForFunction(()=>!spiralTest.state().loaded&&!spiralTest.state().animating,{timeout:20000});return page.evaluate(()=>spiralTest.state().tiles);};
try {
 for(const touch of [false,true]) {
  const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:1000},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
  await context.addInitScript(init,touch?'he':'en');
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  const reveal=async id=>{
   const locator=page.locator('#'+id);
   for(let i=0;i<3&&await locator.getAttribute('data-evolution-page-hidden')!==null;i++){
    await page.locator('#btnEvolutionDrawerInternal').click();await page.waitForTimeout(300);
   }
   return locator;
  };
  const tap=async id=>{const locator=await reveal(id);await(touch?locator.tap():locator.click());if(!touch)await page.mouse.move(0,0);};
  const state=()=>page.evaluate(()=>spiralTest.state());
  const style=()=>page.locator('#btnPulseSparks').evaluate(button=>{
   const svg=button.querySelector('svg'),halo=getComputedStyle(button,'::before'),probe=document.createElement('span');button.append(probe);
   const color=name=>{probe.style.color='var('+name+')';return getComputedStyle(probe).color;};
   for(const star of svg.querySelectorAll('[data-pulse-star]')){
    if(getComputedStyle(star).stroke!==getComputedStyle(svg).stroke)throw new Error('Stars must use the mountain ink');
   }
   const values={stroke:getComputedStyle(svg).stroke,width:getComputedStyle(svg).strokeWidth,transform:getComputedStyle(button).transform,rest:color('--sim-theme-gold'),muted:color('--sim-gold-muted'),gold:color('--gold'),halo:Number(halo.opacity),animation:halo.animationName};probe.remove();return values;
  });
  const press=async(id,ms)=>{const box=await (await reveal(id)).boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
   if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await page.waitForTimeout(ms);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
   else{await page.mouse.move(x,y);await page.mouse.down();await page.waitForTimeout(ms);await page.mouse.up();await page.mouse.move(0,0);}
  };
  await page.goto(base);await page.waitForFunction(()=>window.spiralTest?.ready);await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close()));await page.evaluate(()=>spiralTest.setup());
  await page.evaluate(()=>spiralTest.panel(false));assert(!(await page.locator('#btnPulseSparks').isVisible()),'simulation is hidden in Creation');
  await page.evaluate(()=>spiralTest.panel(true));
  assert.equal(await page.locator('#btnPulseSparks').getAttribute('data-evolution-slot'),'12','Earth Pulse defaults to the top center of drawer two in profile 1');
  assert.equal(await page.locator('#btnShowBreatheMenu').getAttribute('data-evolution-slot'),null,'Breathe is in the profile 1 Stockpile');
  assert(await page.locator('#btnShowBreatheMenu').getAttribute('data-evolution-feature-hidden')!==null,'Breathe remains hidden by default');
  for(let i=0;i<3&&!await page.locator('#btnPulseSparks').isVisible();i++)await tap('btnEvolutionDrawerInternal');
  assert(await page.locator('#btnPulseSparks').isVisible());let appearance=await style();assert.equal(appearance.stroke,appearance.rest,'paused inactive uses drawer gold');assert.equal(appearance.halo,0);
  await page.evaluate(()=>spiralTest.placeTuring());
  await tap('btnPulseSparks');await page.waitForTimeout(450);appearance=await style();assert.equal(appearance.stroke,appearance.gold,'selected bright gold');assert.equal(appearance.width,'2.5px');assert.equal(appearance.transform,'matrix(1, 0, 0, 1, 0, 0)','standard control size');assert.equal(appearance.halo,0,'selection is not playback');
  const pulse=page.locator('#btnPulseSparks');
  const assertMountain=async (element,index)=>{
   assert.equal(await element.locator('[data-pulse-glyph="interactions"]:visible').count(),1);
   assert.equal(await element.locator('[data-pulse-star]:visible').count(),index);
  };
  const crossStep=()=>page.evaluate(()=>spiralTest.pulseRules().primeFibonacci);
  const interactionsLabel='Together';
  const order=[
   ['interactions',interactionsLabel,'both','primeFibonacci',3],
   ['fibonacciEcho','Fibonacci','fibonacci','fibonacciFibonacci',5],
   ['primeOrbit','Prime','prime','primePrime',5]
  ];
  for(const [index,[mode,label,source,key,impact]] of order.entries()){
   if(index)await tap('btnPulseSparks');
   await assertMountain(pulse,index);
   assert((await pulse.getAttribute('aria-label')).endsWith(label));
   const applied=await page.evaluate(()=>spiralTest.pulseRules());
   assert.equal(applied.sourceMode,source);
   assert.equal(applied[key],impact);
   assert.equal(applied.collisionSpread,true);
   assert.equal(applied.emissionJitter,true);
   assert.equal(applied.colorRecovery,true);
   assert.equal(applied.singlePointCollisions,false);
   assert.equal(applied.advanceOnEmission,true);
   assert.equal(applied.collisionNeighborMode,'all');
  }
  await tap('btnPulseSparks');assert.equal((await state()).armed,null,'Off follows Prime');
  await tap('btnPulseSparks');await assertMountain(pulse,0);
  await tap('btnPulseSparks');await assertMountain(pulse,1);
  await press('btnPulseSparks',700);
  await assertMountain(pulse,0);
  const before=await state();
  await press('btnPulseSparks',1350);assert(await page.locator('.evolution-explanation').isVisible());assert.deepEqual((await state()).logs,before.logs);await page.keyboard.press('Escape');await page.locator('.evolution-explanation').waitFor({state:'hidden'});
  await tap('btnPlayPauseLife');await page.waitForFunction(()=>spiralTest.state().gen>=3);await page.waitForTimeout(450);appearance=await style();assert.equal(appearance.stroke,appearance.gold);assert(appearance.halo>.99,'running halo appears');
  const live=await state();
  for(const [step,mode] of [[1,'fibonacciEcho'],[1,'primeOrbit'],[3,'interactions']]) {
   await tap('btnPulseSparks');assert.equal(await crossStep(),step);await assertMountain(pulse,order.findIndex(([id])=>id===mode));
   assert((await state()).playing);assert((await state()).gen>=live.gen,'preset cycling keeps the current run');
  }
  assert.equal((await state()).logs.slice(live.logs.length).filter(line=>line.includes('SIMULATION_RULES')).length,3);
  await tap('btnPlayPauseLife');
  const cycleResult=await state();
  const cycleSnapshot=(await page.evaluate(()=>spiralTest.project())).pulseSnapshot;
  assert.deepEqual(await replay(page,cycleResult.logs.join('\n')),cycleResult.tiles,'live preset cycle replays exactly');
  assert.deepEqual((await page.evaluate(()=>spiralTest.project())).pulseSnapshot,cycleSnapshot);
  await tap('btnPlayPauseLife');
  await tap('btnTuring');assert.equal((await state()).armed,'turing');assert((await state()).playing,'live handoff continues playback');await page.waitForTimeout(450);appearance=await style();assert.equal(appearance.stroke,appearance.muted,'inactive running uses muted gold');assert.equal(appearance.halo,0,'halo leaves old simulation');
  const other=await state();await press('btnPulseSparks',750);
  const strip=page.locator('#evolutionPrepareStrip');
  assert(await strip.isVisible());assert.equal((await state()).armed,'turing');
  assert.equal(await strip.locator('[data-mode="interactions"]').getAttribute('aria-label'),interactionsLabel);
  assert.deepEqual(await strip.locator('[data-mode]').evaluateAll(items=>items.map(item=>item.dataset.mode)),order.map(([mode])=>mode));
  for(const [index,[mode]] of order.entries()) {
   await assertMountain(strip.locator('[data-mode="'+mode+'"]'),index);
  }
  await strip.screenshot({path:artifacts+'/'+(touch?'touch':'mouse')+'-stars.png'});
  assert((await state()).playing);assert((await state()).gen>=other.gen);assert.deepEqual((await state()).logs,other.logs,'preparation does not log');
  await page.keyboard.press('Escape');await page.locator('#evolutionPrepareStrip').waitFor({state:'hidden'});
  await tap('btnPulseSparks');assert.equal((await state()).armed,'pulseSparks');assert((await state()).playing);await tap('btnPlayPauseLife');const paused=(await page.evaluate(()=>spiralTest.project())).pulseSnapshot.state;
  await page.waitForTimeout(450);appearance=await style();assert.equal(appearance.halo,0);assert.deepEqual((await page.evaluate(()=>spiralTest.project())).pulseSnapshot.state,paused,'Pause freezes engine runtime');
  for(let index=0;index<3;index++)await tap('btnPulseSparks');
  assert.equal((await state()).armed,null);await page.waitForTimeout(250);appearance=await style();assert.equal(appearance.stroke,appearance.rest,'Off returns to resting gold');
  await page.emulateMedia({reducedMotion:'reduce'});await tap('btnPulseSparks');await tap('btnPlayPauseLife');await page.waitForTimeout(100);appearance=await style();assert.equal(appearance.animation,'none');assert.equal(appearance.halo,1,'reduced motion keeps a steady halo');await tap('btnPlayPauseLife');
  await page.screenshot({path:artifacts+'/'+(touch?'touch':'mouse')+'-paused.png'});
  await page.evaluate(()=>spiralTest.openPulse());
  const pulseDialog=page.locator('#pulseSettingsDialog');
  for(const index of [0,1,2]) await assertMountain(pulseDialog.locator('[data-cycle-slot="'+index+'"]'),index);
  await pulseDialog.locator('.pulse-engine-panel > summary').click();
  assert.equal(await pulseDialog.locator('[data-pulse-control-preset="0"]').getAttribute('aria-pressed'),'true','preset I is selected for Together');
  await pulseDialog.locator('.pulse-step-row:has([data-pulse-step="primeFibonacci"]) [data-increase]').click();
  await pulseDialog.locator('[type=submit]').click();
  await tap('btnPulseSparks');await tap('btnPulseSparks');
  await assertMountain(pulse,2);
  await page.evaluate(()=>document.getElementById('btnProfileSave').click());

  async function reopenDrawer(){
   await page.reload();await page.waitForFunction(()=>window.spiralTest?.ready);
   await page.evaluate(()=>{
    document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
    spiralTest.panel(true);
    spiralTest.placeTuring();
   });
   assert.equal((await state()).armed,null);
   assert.equal(await pulse.locator('[data-pulse-glyph]').evaluateAll(glyphs=>
    glyphs.find(glyph=>glyph.style.display!=='none')?.dataset.pulseGlyph),'interactions');
  }
  await reopenDrawer();
  await tap('btnPulseSparks');
  await assertMountain(pulse,0);
  assert.equal(await page.evaluate(()=>spiralTest.pulseRules().primeFibonacci),4,'the configured slot keeps its rules');
  await tap('btnPulseSparks');await tap('btnTuring');await tap('btnPulseSparks');
  await assertMountain(pulse,1);
  await page.evaluate(()=>{spiralTest.memory(false);document.getElementById('btnProfileSave').click();});
  await reopenDrawer();
  await tap('btnPulseSparks');await tap('btnPulseSparks');await tap('btnTuring');await tap('btnPulseSparks');
  await assertMountain(pulse,0);
  assert.equal(await page.evaluate(()=>spiralTest.pulseRules().primeFibonacci),4);
  assert.deepEqual(errors,[]);console.log(touch?'Touch':'Mouse','Creation visibility, all icon states, selection stroke, halo, handoff, pause, preset cycle and preparation, Off and reduced motion passed');await context.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
