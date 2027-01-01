// Browser coverage of the drawer's presentation-only contract and saved profiles.
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {CHI_FLOW_PRESETS} from '../js/constants.js';
import {translations} from '../js/i18n.js';
import {factoryProfileSnapshot} from '../js/profile-state.js';
import {DEFAULT_EVOLUTION_SLOTS,DEFAULT_EVOLUTION_LAYOUT,validateEvolutionSlots,moveEvolutionSlot} from '../js/evolution-drawer-settings.js';
const profileOneLayout=factoryProfileSnapshot(0).settings.evolutionSlots;
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url)),artifacts='/tmp/evolution-drawer-check';await mkdir(artifacts,{recursive:true});
const server=createServer(async(req,res)=>{try{const f=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.html')?'text/html':'application/octet-stream');res.end(await readFile(path.join(root,'dist',f)));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
try{for(const config of [{lang:'en',width:1280,height:900},{lang:'he',width:390,height:844},{lang:'ru',width:375,height:667},{lang:'nl',width:1024,height:768}].filter(c=>!process.env.DRAWER_LANG||c.lang===process.env.DRAWER_LANG).map(c=>process.env.DRAWER_TOUCH==='1'?{...c,width:390,height:844}:c)){
 const context=await browser.newContext({viewport:{width:config.width,height:config.height},isMobile:config.width<600,hasTouch:config.width<600,serviceWorkers:'block',reducedMotion:config.lang==='he'?'reduce':'no-preference'});await context.addInitScript(lang=>{localStorage.setItem('userLanguage',lang);localStorage.setItem('colorGridOpeningChoice','false');},config.lang);
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack||e.message);});
 let source=await readFile(path.join(root,'dist/js/app.js'),'utf8');source=source.replace('      initializeApp();',`window.drawerTest={
 setup:()=>{pauseLife();resetArmedState();n=21;initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{t.k=t.v=5+i%12;t.isGold=false;});isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');updateSimulationUtilityControl();updateLayout();history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();},
 state:()=>({slots:[...evolutionSlots],board:boardState.map(t=>t.k),logs:[...artRecipeLog],history:history.length,armed:armedSimulation,playing:isLifePlaying,gen:currentGenerationCount,loaded:isMacroLoaded,macro:isMacroPlaying,settings:getWorkspaceSettings()}),
 hidePatterns:()=>{experimentalSimulations.set('patterns',false);evolutionDrawer.applyLayout();},
 hideOptional:()=>{for(const name of ['spiral','breathe','fibonacci'])experimentalSimulations.set(name,false);evolutionDrawer.applyLayout();},
 palette:group=>switchToPalette(C.PALETTE_GROUPS.find(item=>item.id===group).indexes[0],{adapt:true}),
 front:()=>fibonacciState?.map?.front??fibonacciState?.crystalFront??0,
 fibonacciCheckpoint:getCurrentState,restoreFibonacciCheckpoint:applyState,openFibonacciSettings:()=>modals.openFibonacciSettingsModal(),
 selectFibonacci:activateFibonacciControl,undo,redo,step:stepForward,
 legacyWaveRules(){setGoldenWaveNeighbors(getFibonacciState(),true);setGoldenWaveWrap(getFibonacciState(),true);},
 paintHistorySample:()=>performAction(()=>{const tile=boardState[0];tile.k=tile.v=(tile.k+1)%palette().length;window.logArtEvent('DRAW_STROKE',JSON.stringify([{i:0,k:tile.k,v:tile.v}]));}),
 waveBoard:(size=101)=>{n=size;initializeBoardAndCanvas(true);boardState.forEach(tile=>{tile.k=tile.v=0;tile.isGold=false;});boardState[0].isGold=true;history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();},
 previewWaveFrames:count=>{for(let i=0;i<count;i++)boardState=runFibonacciEvolution({n,currentBoardState:boardState,currentPalette:palette()});startAnimationLoop();},
 prepareWaveBrush:()=>{brushSize=3;brushShape='diamond';symmetryMode='off';selectedColorIndex=Math.floor(paletteLen()/2);selectedColor=palette()[selectedColorIndex];setBrushMode(true,true);},
 beginWaveLog:()=>{history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();simulationStartState=getCurrentState();},
 theme:applySimulationTheme,open:()=>evolutionDrawer.open(),setDrawerName:(index,name)=>evolutionDrawer.setDrawerName(index,name),arm:armSimulation,play:togglePlayPauseLife,pause:pauseLife,tech:()=>modals.openTechnicianMenu(),loadSettings:importWorkspaceSettings,recipe:async()=>await createArtRecipeFile().text(),macro:playMacro
 };initializeApp().then(()=>drawerTest.ready=true);`);
 for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
 await page.route(base+'/js/app.js',r=>r.fulfill({contentType:'text/javascript',body:source}));await page.goto(base);await page.waitForFunction(()=>window.drawerTest?.ready);await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 assert.deepEqual((await page.evaluate(()=>drawerTest.state())).slots,profileOneLayout,'first launch uses the requested layout before any test setup');
 if(process.env.EVOLUTION_STOCKPILE_ONLY==='1'){
  const tap=locator=>config.width<600?locator.tap():locator.click();
  const modal=page.locator('#evolutionDrawerDialog');
  const slot=index=>modal.locator(`[data-drawer-slot="${index}"]`);
  const stored=index=>modal.locator(`[data-stockpile-slot="${index}"]`);
  const id=locator=>locator.getAttribute('data-drawer-evolution');
  const state=()=>page.evaluate(()=>drawerTest.state());
  const open=async()=>{
   await page.evaluate(()=>drawerTest.open());
   await modal.waitFor({state:'visible'});
  };
  const close=async selector=>{
   await tap(modal.locator(selector));
   await modal.waitFor({state:'hidden'});
  };
  const setup=()=>page.evaluate(()=>{
   document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
   drawerTest.setup();
  });
  await setup();
  const initial=await state();
  const magnetIndex=initial.slots.indexOf('magnet'), pulseIndex=initial.slots.indexOf('pulseSparks');
  const initialStockpile=initial.slots.slice(DEFAULT_EVOLUTION_LAYOUT.length);
  const destination=initialStockpile.length;
  await open();
  assert.equal(await modal.locator('.drawer-stockpile .drawer-empty').count(),1);
  await tap(slot(magnetIndex));await tap(stored(destination));
  assert.equal(await id(stored(destination)),'magnet');
  assert.equal(await id(slot(magnetIndex)),null);
  assert.deepEqual((await state()).slots,initial.slots,'draft does not change the toolbar');
  await close('[data-cancel]');
  await open();
  assert.equal(await id(stored(destination)),null,'Cancel discards the stockpile move');
  await page.evaluate(async()=>{
   document.getElementById('evolutionDrawerDialog').close();
   drawerTest.open();
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  await tap(slot(magnetIndex));await tap(stored(destination));await close('[type=submit]');
  assert.equal(await page.locator('#btnMagnetModes').getAttribute('data-evolution-slot'),null);
  assert(await page.locator('#btnMagnetModes').isHidden());
  assert.deepEqual((await state()).board,initial.board);
  assert.deepEqual((await state()).logs,initial.logs);

  await open();
  await tap(stored(destination));await tap(slot(pulseIndex));
  assert.equal(await id(slot(pulseIndex)),'magnet');
  assert.equal(await id(stored(destination)),'pulseSparks','occupied targets swap in both directions');
  await tap(stored(destination));await tap(slot(magnetIndex));
  assert.equal(await id(slot(magnetIndex)),'pulseSparks','empty drawers receive the stored simulation');
  assert.equal(await id(stored(destination)),null);
  await tap(slot(magnetIndex));await tap(stored(destination));await close('[type=submit]');
  const saved=(await state()).slots;
  assert.deepEqual(saved.slice(DEFAULT_EVOLUTION_LAYOUT.length),[...initialStockpile,'pulseSparks']);

  await page.reload();await page.waitForFunction(()=>window.drawerTest?.ready);await setup();
  assert.deepEqual((await state()).slots,saved);
  assert.equal(await page.locator('#btnPulseSparks').getAttribute('data-evolution-slot'),null);
  await open();
  assert.equal(await id(stored(destination)),'pulseSparks');
  await tap(modal.locator('[data-reset]'));
  assert.equal(await id(stored(destination)),null);
  await close('[data-cancel]');
  assert.deepEqual((await state()).slots,saved,'Cancel also discards resetting the stockpile');

  await page.evaluate(()=>drawerTest.tech());
  await tap(page.locator('#btnConfigureProfiles'));
  await tap(page.locator('[data-profile-choice="1"]'));
  assert.deepEqual((await state()).slots,DEFAULT_EVOLUTION_LAYOUT);
  await tap(page.locator('[data-profile-choice="0"]'));
  assert.deepEqual((await state()).slots,saved,'stockpile is saved per profile');
  await tap(page.locator('#btnTechnicianCloseTop'));
  await open();await tap(modal.locator('[data-reset]'));await close('[type=submit]');
  assert.deepEqual((await state()).slots,profileOneLayout);
  assert.deepEqual(errors,[]);
  console.log('Evolution map stockpile passed',config.lang,config.width<600?'touch':'mouse');
  await context.close();
  continue;
 }
 if (process.env.FIBONACCI_WAVES_ONLY === '1') {
  const tap=async locator=>config.width<600 ? locator.tap() : locator.click();
  const checkpoint=()=>page.evaluate(()=>drawerTest.fibonacciCheckpoint());
  await page.evaluate(()=>{drawerTest.setup();drawerTest.waveBoard(41);});
  const button=page.locator('#btnFibonacci');
  for(let index=0;index<2 && !await button.isVisible();index++)await tap(page.locator('#btnEvolutionDrawerInternal'));
  for(const mode of ['golden-waves']) {
   await tap(button);assert.equal(await button.getAttribute('data-mode'),mode);
  }
  const before=await checkpoint();
  assert(await button.locator('[data-fibonacci-icon="golden-waves"]').isVisible());
  assert.match(await button.getAttribute('aria-label'),new RegExp(translations['fibonacci_golden-waves'][config.lang]));
  await page.evaluate(()=>drawerTest.openFibonacciSettings());
  const dialog=page.locator('#fibonacciTuningDialog');
  assert.equal(await dialog.locator('h2').innerText(),translations['tuning_golden-waves_title'][config.lang]);
  assert.equal(await dialog.locator('.tuning-field:visible').count(),2);
  const sourceCount=dialog.locator('#fibonacciTuning_sourceCount');
  assert.equal(await sourceCount.inputValue(),'2');
  const smart=dialog.locator('#fibonacciSmartSources');
  assert.equal(await smart.isChecked(),true,'new profiles default to smart placement');
  assert.equal(await dialog.locator('#fibonacciEightNeighbors,#fibonacciWrapEdges').count(),0,'retired controls are absent');
  await smart.uncheck();await dialog.locator('[data-cancel]').click();
  assert.deepEqual((await checkpoint()).fibonacciState.sources,before.fibonacciState.sources,'Cancel retains actual source positions');assert.equal((await checkpoint()).fibonacciState.waveNeighbors,undefined);assert.equal((await checkpoint()).fibonacciState.waveWrap,undefined);
  await page.evaluate(()=>drawerTest.openFibonacciSettings());
  assert.equal(await smart.isChecked(),true);

  await sourceCount.fill('6');
  await dialog.locator('#fibonacciTuning_colorAdvance').fill('100');
  await dialog.locator('[type=submit]').click();
  const sources=(await checkpoint()).fibonacciState.sources;
  assert.equal(sources.length,6);assert.equal((await checkpoint()).fibonacciState.waveNeighbors,undefined);assert.equal((await checkpoint()).fibonacciState.waveWrap,undefined);assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciEightNeighbors,undefined);assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciWrapEdges,undefined);assert.equal((await checkpoint()).fibonacciState.version,18);
  assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciSmartSources,true);
  assert.deepEqual((await checkpoint()).tiles,before.tiles,'settings Save leaves artwork untouched');
  await page.evaluate(()=>{for(let count=0;count<12;count++)drawerTest.step();});
  const painted=await checkpoint();
  assert.notDeepEqual(painted.tiles,before.tiles,'waves change the uniform board');
  assert.deepEqual(painted.tiles[0],before.tiles[0],'gold is protected');
  await page.evaluate(()=>drawerTest.undo());await page.evaluate(()=>drawerTest.redo());
  assert.deepEqual(await checkpoint(),painted,'Undo/Redo restores the exact wave artwork and phase');
  // A real live run, a brush sample and Undo/Redo enter the same logger journey.
  await page.evaluate(()=>drawerTest.play());
  await page.waitForFunction(()=>drawerTest.state().gen>=80);
  await page.evaluate(()=>drawerTest.prepareWaveBrush());
  const canvas=await page.locator('#boardCanvas').boundingBox();
  await page.mouse.move(canvas.x+canvas.width*.3,canvas.y+canvas.height*.45);
  await page.mouse.down();
  await page.mouse.move(canvas.x+canvas.width*.65,canvas.y+canvas.height*.55,{steps:5});
  await page.mouse.up();
  await page.waitForFunction(()=>drawerTest.state().gen>=95);
  await page.evaluate(()=>drawerTest.pause());
  const grown=await checkpoint();
  assert.deepEqual(grown.fibonacciState.sources,sources,'live painting and Pause retain the selected positions');
  assert(grown.fibonacciState.waves.memory.some(value=>value>.01),'wave encounters leave memory');
  await page.evaluate(()=>drawerTest.undo());await page.evaluate(()=>drawerTest.redo());
  assert.deepEqual(await checkpoint(),grown,'live-run history owns detached wave buffers');
  const recording=await page.evaluate(()=>drawerTest.recipe());
  assert.match(recording,/"mode":"golden-waves"/);
  assert.match(recording,/"waves":/);assert.doesNotMatch(recording,/"waveNeighbors":|"waveWrap":/);
  await page.evaluate(saved=>drawerTest.restoreFibonacciCheckpoint(saved),before);
  await page.evaluate(saved=>drawerTest.restoreFibonacciCheckpoint(saved),painted);
  assert.deepEqual(await checkpoint(),painted,'project checkpoint restores exact wave continuation');
  await page.locator('#projectFileInput').setInputFiles({name:'golden-waves.txt',mimeType:'text/plain',buffer:Buffer.from(recording)});
  await page.waitForFunction(()=>drawerTest.state().loaded);
  await page.evaluate(()=>drawerTest.macro());
  await page.waitForFunction(()=>!drawerTest.state().loaded);
  assert.deepEqual((await checkpoint()).tiles,grown.tiles,'recipe restores exact pixels');
  assert.deepEqual((await checkpoint()).fibonacciState,grown.fibonacciState,'recipe restores exact wave phase and memory');
  await page.evaluate(()=>drawerTest.play());
  await page.waitForFunction(()=>drawerTest.state().gen>=30);
  await page.evaluate(()=>drawerTest.beginWaveLog());
  await page.waitForFunction(()=>drawerTest.state().gen>=50);
  await page.evaluate(()=>drawerTest.pause());
  const midRun=await checkpoint(),midRecording=await page.evaluate(()=>drawerTest.recipe());
  await page.locator('#projectFileInput').setInputFiles({name:'golden-waves-midrun.txt',mimeType:'text/plain',buffer:Buffer.from(midRecording)});
  await page.waitForFunction(()=>drawerTest.state().loaded);
  await page.evaluate(()=>drawerTest.macro());
  await page.waitForFunction(()=>!drawerTest.state().loaded);
  assert.deepEqual((await checkpoint()).tiles,midRun.tiles,'mid-run recipe retains fractional color progress');
  assert.deepEqual((await checkpoint()).fibonacciState,midRun.fibonacciState,'mid-run recipe restores wave memory');
  assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciSmartSources,true,'replay leaves the personal setting intact');
  await page.evaluate(()=>drawerTest.previewWaveFrames(300));
  await page.screenshot({path:artifacts+'/golden-waves-'+config.lang+'.png'});
  for(let i=0;i<4;i++)await tap(button);
  assert.equal((await page.evaluate(()=>drawerTest.state())).armed,null);
  await tap(button);await page.evaluate(()=>drawerTest.play());
  for(const mode of ['corners','recursive','bloom','golden-waves']) {
   await tap(button);assert.equal(await button.getAttribute('data-mode'),mode);
   assert((await page.evaluate(()=>drawerTest.state())).playing,'live cycling continues playback');
  }
  await page.evaluate(()=>drawerTest.pause());assert.deepEqual(errors,[]);
  await page.evaluate(()=>drawerTest.openFibonacciSettings());
  assert.equal(await smart.isChecked(),true);
  await dialog.locator('[data-reset]').click();assert.equal(await smart.isChecked(),true);
  await dialog.locator('[data-cancel]').click();
  await page.evaluate(()=>drawerTest.openFibonacciSettings());assert.equal(await smart.isChecked(),true);
  await smart.uncheck();await sourceCount.fill('2');await dialog.locator('[type=submit]').click();
  assert.equal((await checkpoint()).fibonacciState.version,16);
  assert.equal((await checkpoint()).fibonacciState.sources,undefined,'fixed placement remains selectable');
  await page.evaluate(()=>{drawerTest.beginWaveLog();drawerTest.step();drawerTest.step();});
  await page.evaluate(()=>drawerTest.openFibonacciSettings());
  await sourceCount.fill('8');await smart.check();await dialog.locator('[type=submit]').click();
  for(const direction of ['undo','undo','redo','redo']) {
   await page.evaluate(direction=>drawerTest[direction](),direction);
   assert.equal((await checkpoint()).fibonacciState.sourceCount,8,'history retains effective source count');assert.equal((await checkpoint()).fibonacciState.waveNeighbors,undefined,'history retains four neighbors');assert.equal((await checkpoint()).fibonacciState.waveWrap,undefined,'history retains reflecting edges');assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciWrapEdges,undefined);assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciEightNeighbors,undefined);assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciWrapEdges,undefined);
   assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciSourceCount,8);
   await page.evaluate(()=>drawerTest.openFibonacciSettings());
   assert.equal(await sourceCount.inputValue(),'8');assert.equal(await smart.isChecked(),true);
   await dialog.locator('[data-cancel]').click();
  }
  const historyExpected=await checkpoint(),historyRecipe=await page.evaluate(()=>drawerTest.recipe());
  await page.locator('#projectFileInput').setInputFiles({name:'wave-preference-history.txt',mimeType:'text/plain',buffer:Buffer.from(historyRecipe)});
  await page.waitForFunction(()=>drawerTest.state().loaded);await page.evaluate(()=>drawerTest.macro());
  await page.waitForFunction(()=>!drawerTest.state().loaded);
  assert.deepEqual((await checkpoint()).tiles,historyExpected.tiles,'source-count edits and history replay exact pixels');
  assert.deepEqual((await checkpoint()).fibonacciState,historyExpected.fibonacciState,'history replay restores effective configuration and memory');
  await page.evaluate(()=>document.getElementById('btnProfileSave').click());await page.reload();await page.waitForFunction(()=>window.drawerTest?.ready);assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciEightNeighbors,undefined);assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciWrapEdges,undefined);
  await page.evaluate(()=>document.querySelectorAll('[data-profile-choice]')[1].click());assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciSmartSources,true);assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciEightNeighbors,undefined);assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciWrapEdges,undefined);
  await page.evaluate(()=>document.querySelectorAll('[data-profile-choice]')[0].click());assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciEightNeighbors,undefined);assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciWrapEdges,undefined);
  await page.evaluate(()=>{drawerTest.setup();drawerTest.selectFibonacci('golden-waves');drawerTest.openFibonacciSettings();});assert.equal((await checkpoint()).fibonacciState.waveNeighbors,undefined,'fresh entry uses four neighbors');assert.equal((await checkpoint()).fibonacciState.waveWrap,undefined,'fresh entry uses reflecting edges');await smart.uncheck();await dialog.locator('[type=submit]').click();await page.evaluate(()=>document.getElementById('btnProfileSave').click());await page.reload();await page.waitForFunction(()=>window.drawerTest?.ready);assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciSmartSources,false,'saved Off is not replaced by the new On default');assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciEightNeighbors,undefined);assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciWrapEdges,undefined);assert.deepEqual(errors,[]);
  // Saved experimental preferences no longer reactivate retired behavior.
  await page.evaluate(()=>{const settings=drawerTest.state().settings;settings.simulationPreferences.fibonacciEightNeighbors=true;settings.simulationPreferences.fibonacciWrapEdges=true;drawerTest.loadSettings(settings);drawerTest.setup();drawerTest.selectFibonacci('golden-waves');});
  assert.equal((await checkpoint()).fibonacciState.waveNeighbors,undefined);assert.equal((await checkpoint()).fibonacciState.waveWrap,undefined);
  // Previous recordings still carry their own engine rules, independently of UI preferences.
  await page.evaluate(()=>{drawerTest.legacyWaveRules();drawerTest.beginWaveLog();for(let i=0;i<8;i++)drawerTest.step();});
  const legacyExpected=await checkpoint(),legacyRecipe=await page.evaluate(()=>drawerTest.recipe());
  assert.match(legacyRecipe,/"waveNeighbors":8/);assert.match(legacyRecipe,/"waveWrap":true/);
  await page.locator('#projectFileInput').setInputFiles({name:'legacy-wave-rules.txt',mimeType:'text/plain',buffer:Buffer.from(legacyRecipe)});
  await page.waitForFunction(()=>drawerTest.state().loaded);await page.evaluate(()=>drawerTest.macro());await page.waitForFunction(()=>!drawerTest.state().loaded);
  assert.deepEqual((await checkpoint()).tiles,legacyExpected.tiles,'previous experimental recording retains exact pixels');
  assert.deepEqual((await checkpoint()).fibonacciState,legacyExpected.fibonacciState,'previous experimental recording retains exact wave state');
  // Real pattern dialogs must hide Smart Sources in both layout and accessibility.
  for(const mode of ['octagonal','crystal','pinwheel-map','voronoi','apollonian','corners','recursive','bloom']){
   await page.evaluate(mode=>{drawerTest.selectFibonacci(mode);drawerTest.openFibonacciSettings();},mode);
   assert(await dialog.isVisible(),mode+' settings open');assert.equal(await smart.isVisible(),false,mode+' hides Smart Sources');
   assert.equal(await smart.locator('..').evaluate(el=>getComputedStyle(el).display),'none',mode+' hidden label occupies no layout');
   assert.equal(await dialog.locator('#fibonacciEightNeighbors,#fibonacciWrapEdges').count(),0);
   await dialog.locator('[data-cancel]').click();
  }
  await page.evaluate(()=>{drawerTest.selectFibonacci('golden-waves');drawerTest.openFibonacciSettings();});assert(await smart.isVisible());await dialog.locator('[data-cancel]').click();assert.deepEqual(errors,[]);
  console.log('Golden Waves four-neighbor reflecting defaults, isolated controls, live settings, history, profiles, exact current and legacy recipes passed',config.lang);

  await context.close();continue;
 }
 if (process.env.FIBONACCI_HISTORY_ONLY === '1') {
  const checkpoint=()=>page.evaluate(()=>drawerTest.fibonacciCheckpoint());
  const dialog=page.locator('#fibonacciTuningDialog');
  const inputs=async()=>dialog.evaluate(d=>Object.fromEntries([...d.querySelectorAll('input')]
   .filter(input=>input.closest('.tuning-field')&&!input.closest('.tuning-field').hidden)
   .map(input=>[input.id||'auto',input.type==='checkbox'?input.checked:input.value])));
  const cases=[['corners'],['recursive'],['golden-waves'],['bloom',1],['bloom',2],['bloom',3],['bloom',0],
   ['crystal'],['pinwheel-map'],['octagonal'],['apollonian'],['voronoi']];
  for(const [mode,rotation] of cases) {
   await page.evaluate(mode=>{drawerTest.setup();drawerTest.selectFibonacci(mode);},mode);
   const before=await checkpoint();
   await page.evaluate(()=>{drawerTest.paintHistorySample();drawerTest.paintHistorySample();});
   const drawn=await checkpoint();
   assert.notDeepEqual(drawn.tiles,before.tiles,mode+' drawing changes pixels');
   const history=(await page.evaluate(()=>drawerTest.state())).history;
   await page.evaluate(()=>drawerTest.openFibonacciSettings());
   const previous=await inputs();
   if(rotation!==undefined)await dialog.locator('[data-bloom-pattern] button[value="'+rotation+'"]').click();
   const auto=dialog.locator('[data-growth-auto]');
   if(await auto.isVisible())await auto.setChecked(false);
   for(const field of ['roundness','colorAdvance','branchStart','branchLimit','backgroundPace','growthSpeed','tileSize','circleMinimum','seedDensity','crystalEdges']) {
    const input=dialog.locator('#fibonacciTuning_'+field);
    if(!await input.isVisible())continue;
    const value=await input.inputValue(),min=await input.getAttribute('min'),max=await input.getAttribute('max');
    await input.fill(value===max?min:max);
   }
   const expected=await inputs();
   await dialog.locator('[type=submit]').click();
   const saved=await checkpoint();
   assert.equal((await page.evaluate(()=>drawerTest.state())).history,history,'settings Save adds no artwork action');
   for(const direction of ['undo','undo','redo','redo']) {
    await page.evaluate(direction=>drawerTest[direction](),direction);
    const restored=await checkpoint();
    assert.equal(restored.fibonacciState.colorAdvance,saved.fibonacciState.colorAdvance,mode+' Color Advance');
    if(mode==='corners')assert.equal(restored.fibonacciState.roundness,saved.fibonacciState.roundness,'roundness survives '+direction);
    if(mode==='bloom')assert.equal(restored.fibonacciState.version,saved.fibonacciState.version,'Bloom pattern survives '+direction);
    if(mode==='crystal')assert.deepEqual(restored.fibonacciState.crystalSettings,saved.fibonacciState.crystalSettings);
    if(restored.fibonacciState.map)assert.deepEqual(restored.fibonacciState.map.settings,saved.fibonacciState.map.settings);
    await page.evaluate(()=>drawerTest.openFibonacciSettings());
    assert.deepEqual(await inputs(),expected,mode+' settings dialog after '+direction);
    if(rotation!==undefined)assert.equal(await dialog.locator('[data-bloom-pattern] button[aria-pressed=true]').getAttribute('value'),String(rotation));
    await dialog.locator('[data-cancel]').click();
   }
   assert.deepEqual((await checkpoint()).tiles,drawn.tiles,mode+' Redo restores pixels');
   await page.evaluate(()=>{drawerTest.undo();drawerTest.undo();});
   assert.deepEqual((await checkpoint()).tiles,before.tiles,mode+' Undo restores pixels');
   // Explicit project restoration must continue to use the recorded settings.
   await page.evaluate(state=>drawerTest.restoreFibonacciCheckpoint(state),before);
   assert.deepEqual((await checkpoint()).fibonacciState,before.fibonacciState);
   await page.evaluate(()=>drawerTest.openFibonacciSettings());
   assert.deepEqual(await inputs(),previous,mode+' project uses recorded settings');
   await dialog.locator('[data-cancel]').click();
   await page.evaluate(()=>drawerTest.play());
   await page.evaluate(()=>drawerTest.openFibonacciSettings());
   if(Object.hasOwn(expected,'auto'))await dialog.locator('[data-growth-auto]').setChecked(expected.auto);
   for(const [id,value] of Object.entries(expected)) {
    if(id!=='auto')await dialog.locator('#'+id).fill(value);
   }
   if(rotation!==undefined)await dialog.locator('[data-bloom-pattern] button[value="'+rotation+'"]').click();
   await dialog.locator('[type=submit]').click();
   assert((await page.evaluate(()=>drawerTest.state())).playing,mode+' live Save retains playback');
   await page.evaluate(()=>drawerTest.undo());
   assert(!(await page.evaluate(()=>drawerTest.state())).playing,mode+' Undo pauses playback');
   await page.evaluate(()=>drawerTest.openFibonacciSettings());
   assert.deepEqual(await inputs(),expected,mode+' live settings survive Undo');
   if(rotation!==undefined)assert.equal(await dialog.locator('[data-bloom-pattern] button[aria-pressed=true]').getAttribute('value'),String(rotation));
   await dialog.locator('[data-cancel]').click();
  }
  assert.deepEqual(errors,[]);console.log('Fibonacci and geometry settings history passed',config.lang);
  await context.close();continue;
 }
 if (process.env.FIBONACCI_CYCLE_ONLY === '1') {
  const tap=async locator=>config.width<600 ? locator.tap() : locator.click();
  await page.evaluate(()=>drawerTest.setup());
  const button=page.locator('#btnFibonacci');
  for(let index=0;index<2 && !await button.isVisible();index++) await tap(page.locator('#btnEvolutionDrawerInternal'));
  assert.equal(await button.locator('[data-fibonacci-icon]').count(),4);
  for(const mode of ['golden-waves','corners','recursive','bloom']) {
   await tap(button);
   assert.equal(await button.getAttribute('data-mode'),mode);
   assert(await button.locator('[data-fibonacci-icon="'+mode+'"]').isVisible());
   await button.screenshot({path:artifacts+'/fibonacci-icon-'+mode+'.png'});
   assert.equal((await page.evaluate(()=>drawerTest.fibonacciCheckpoint())).fibonacciState.mode,mode);
  }
  await tap(button);assert.equal((await page.evaluate(()=>drawerTest.state())).armed,null);
  await tap(button);assert.equal(await button.getAttribute('data-mode'),'golden-waves');
  await page.evaluate(()=>drawerTest.play());
  for(const mode of ['corners','recursive','bloom','golden-waves']) {
   await tap(button);
   assert.equal(await button.getAttribute('data-mode'),mode);
   assert((await page.evaluate(()=>drawerTest.state())).playing);
  }
  await page.evaluate(()=>drawerTest.pause());
  assert.deepEqual(errors,[]);
  console.log('Fibonacci cycle passed',config.lang);
  await context.close();continue;
 }
 if (process.env.FIBONACCI_CORNERS_ONLY === '1') {
  const tap=async locator=>config.width<600 ? locator.tap() : locator.click();
  await page.evaluate(()=>drawerTest.setup());
  const drawerSwitch=page.locator('#btnEvolutionDrawerInternal');
  const button=page.locator('#btnFibonacci');
  const step=page.locator('#btnStepForward');
  const checkpoint=()=>page.evaluate(()=>drawerTest.fibonacciCheckpoint());
  for(let index=0;index<2 && !await button.isVisible();index++) await tap(drawerSwitch);
  await button.waitFor({state:'visible'});
  await page.evaluate(()=>drawerTest.selectFibonacci('recursive'));
  assert.equal(await button.getAttribute('data-mode'),'recursive');
  assert.equal((await checkpoint()).fibonacciState.origin,220);
  const settings=page.locator('#fibonacciTuningDialog');
  const roundness=settings.locator('#fibonacciTuning_roundness');
  const patterns=settings.locator('[data-bloom-pattern]');
  const pattern=value=>patterns.locator('button[value="'+value+'"]');
  const selectedPattern=()=>patterns.locator('button[aria-pressed=true]').getAttribute('value');
  await page.evaluate(()=>drawerTest.openFibonacciSettings());
  assert(!(await roundness.isVisible()),'roundness is exclusive to Corner Spirals');
  assert(!(await patterns.isVisible()),'growth patterns are exclusive to Golden Bloom');
  await tap(settings.locator('[data-cancel]'));
  await page.evaluate(()=>drawerTest.selectFibonacci('corners'));
  assert.equal(await button.getAttribute('data-mode'),'corners');
  assert(await button.locator('svg[data-fibonacci-icon="corners"]').isVisible());
  assert.match(await button.getAttribute('aria-label'),new RegExp(translations.fibonacci_corners[config.lang]));

  await page.evaluate(()=>drawerTest.openFibonacciSettings());
  assert.equal(await roundness.inputValue(),'2');
  assert.equal(await roundness.getAttribute('aria-valuetext'),translations.tuning_roundness_2[config.lang]);
  await roundness.fill('0');
  assert.equal(await roundness.getAttribute('aria-valuetext'),translations.tuning_roundness_0[config.lang]);
  await tap(settings.locator('[data-cancel]'));
  await page.evaluate(()=>drawerTest.openFibonacciSettings());
  assert.equal(await roundness.inputValue(),'2');
  assert(await settings.locator('#fibonacciTuning_branchStart').isVisible());
  assert(await settings.locator('#fibonacciTuning_branchLimit').isVisible());
  assert(await settings.locator('#fibonacciTuning_backgroundPace').isVisible());
  await settings.locator('#fibonacciTuning_colorAdvance').fill('100');
  await settings.locator('#fibonacciTuning_branchStart').fill('0');
  await tap(settings.locator('[type=submit]'));

  await tap(step);
  const previous=await checkpoint();
  await page.evaluate(()=>drawerTest.openFibonacciSettings());
  await roundness.fill('1');
  assert.equal(await roundness.getAttribute('aria-valuetext'),translations.tuning_roundness_1[config.lang]);
  await tap(settings.locator('[type=submit]'));
  const start=await checkpoint();
  assert.deepEqual(start.tiles,previous.tiles);
  assert.equal(start.fibonacciState.frame,0);
  assert.equal(start.fibonacciState.roundness,1);
  assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciCornerRoundness,1);
  await tap(step);
  const first=await checkpoint();
  const changed=first.tiles.flatMap((tile,index)=>tile.k!==start.tiles[index].k?[index]:[]);
  assert.deepEqual(changed,[0,20,420,440],'only the four corners change on the first generation');
  assert.equal(first.fibonacciState.recursiveSettings.branchStart,0);
  for(let count=0;count<6;count++) await tap(step);
  const painted=await checkpoint();
  await tap(page.locator('#btnUndo'));
  await tap(page.locator('#btnRedo'));
  assert.deepEqual(await checkpoint(),painted);
  const recipe=await page.evaluate(()=>drawerTest.recipe());
  assert.match(recipe,/"mode":"corners"/);
  assert.match(recipe,/"roundness":1/);

  await tap(button);
  assert.equal(await button.getAttribute('data-mode'),'recursive');
  await tap(button);
  assert.equal(await button.getAttribute('data-mode'),'bloom');
  assert(await button.locator('svg[data-fibonacci-icon="bloom"]').isVisible());
  assert.match(await button.getAttribute('aria-label'),new RegExp(translations.fibonacci_bloom[config.lang]));
  const bloomStart=await checkpoint();
  assert.deepEqual(bloomStart.tiles,painted.tiles);
  await page.evaluate(()=>drawerTest.openFibonacciSettings());
  assert(!(await roundness.isVisible()),'Golden Bloom has its own geometry');
  assert.equal(await selectedPattern(),'0');
  assert.equal(await patterns.locator('button').count(),4);
  assert.equal(await patterns.locator('input[type=range]').count(),0);
  assert.deepEqual(await patterns.locator('button').allTextContents(),
   [0,1,2,3].map(value=>translations['tuning_rotation_'+value][config.lang]));
  await tap(settings.locator('[data-cancel]'));
  await tap(step);
  const firstBloom=await checkpoint();
  const edges=firstBloom.tiles.flatMap((tile,index)=>tile.k!==bloomStart.tiles[index].k?[index]:[]);
  assert.equal(firstBloom.fibonacciState.version,11);
  assert.equal(edges.length,1);
  const row=Math.floor(edges[0]/21), column=edges[0]%21;
  assert((row===0||row===20)!==(column===0||column===20));
  for(let count=0;count<9;count++) await tap(step);
  const blooming=await checkpoint();
  const bloomRecipe=await page.evaluate(()=>drawerTest.recipe());
  assert.match(bloomRecipe,/"version":11,[^}]*"mode":"bloom"/);

  await page.evaluate(()=>drawerTest.openFibonacciSettings());
  if(config.width<600) await tap(pattern(1));
  else await pattern(1).press('Space');
  assert.equal(await selectedPattern(),'1');
  await tap(settings.locator('[type=submit]'));
  const rotatedStart=await checkpoint();
  assert.deepEqual(rotatedStart.tiles,blooming.tiles);
  assert.equal(rotatedStart.fibonacciState.version,12);
  assert.equal(rotatedStart.fibonacciState.frame,0);
  assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciBloomRotation,1);
  for(let count=0;count<12;count++) await tap(step);
  const rotatedBloom=await checkpoint();
  const rotatedRecipe=await page.evaluate(()=>drawerTest.recipe());
  assert.match(rotatedRecipe,/"version":12,[^}]*"mode":"bloom"/);

  await page.evaluate(()=>drawerTest.openFibonacciSettings());
  await tap(pattern(2));
  assert.equal(await selectedPattern(),'2');
  await tap(settings.locator('[type=submit]'));
  const orbitStart=await checkpoint();
  assert.deepEqual(orbitStart.tiles,rotatedBloom.tiles);
  assert.equal(orbitStart.fibonacciState.version,14);
  assert.equal(orbitStart.fibonacciState.frame,0);
  for(let count=0;count<12;count++) await tap(step);
  const orbitBloom=await checkpoint();
  const orbitRecipe=await page.evaluate(()=>drawerTest.recipe());
  assert.match(orbitRecipe,/"version":14,[^}]*"mode":"bloom"/);

  await page.evaluate(()=>drawerTest.openFibonacciSettings());
  await tap(pattern(3));
  assert.equal(await selectedPattern(),'3');
  await tap(settings.locator('[data-cancel]'));
  assert.deepEqual(await checkpoint(),orbitBloom);
  await page.evaluate(()=>drawerTest.openFibonacciSettings());
  assert.equal(await selectedPattern(),'2');
  await tap(pattern(3));
  await tap(settings.locator('[type=submit]'));
  const classicStart=await checkpoint();
  assert.deepEqual(classicStart.tiles,orbitBloom.tiles);
  assert.equal(classicStart.fibonacciState.version,13);
  assert.equal(classicStart.fibonacciState.frame,0);
  for(let count=0;count<10;count++) await tap(step);
  const classicBloom=await checkpoint();
  const classicRecipe=await page.evaluate(()=>drawerTest.recipe());
  assert.match(classicRecipe,/"version":13,[^}]*"mode":"bloom"/);

  await tap(button);
  assert.equal(await button.getAttribute('aria-pressed'),'false');
  await page.evaluate(saved=>drawerTest.restoreFibonacciCheckpoint(saved),painted);
  assert.deepEqual(await checkpoint(),painted);
  for (const [name, recording, expected] of [['corner-spirals',recipe,painted],['golden-bloom',bloomRecipe,blooming],['rotated-bloom',rotatedRecipe,rotatedBloom],['orbit-bloom',orbitRecipe,orbitBloom],['classic-bloom',classicRecipe,classicBloom]]) {
   await page.locator('#projectFileInput').setInputFiles({name:name+'.txt',mimeType:'text/plain',buffer:Buffer.from(recording)});
   await page.waitForFunction(()=>drawerTest.state().loaded);
   await page.evaluate(()=>drawerTest.macro());
   await page.waitForFunction(()=>!drawerTest.state().loaded);
   const played=await checkpoint();
   assert.deepEqual(played.tiles,expected.tiles);
   assert.deepEqual(played.fibonacciState,expected.fibonacciState);
  }
  await page.reload();
  await page.waitForFunction(()=>window.drawerTest?.ready);
  assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciBloomRotation,3);
  assert.equal((await page.evaluate(()=>drawerTest.state())).settings.simulationPreferences.fibonacciCornerRoundness,1);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({config,cornerSpirals:true,goldenBloom:true,orbitClassic:true,roundnessPersists:true,undoRedo:true,project:true,macro:true}));
  await context.close();
  continue;
 }
 const creationRows=await page.locator('#controlsContainer').evaluate(e=>getComputedStyle(e).gridTemplateRows);
 if(config.width<600)await page.locator('#btnToggleSimMode').tap();else await page.locator('#btnToggleSimMode').click();
 await page.waitForFunction(()=>document.getElementById('controlsContainer').classList.contains('sim-mode-active'));await page.waitForTimeout(600);
 assert.deepEqual(await page.locator('#controlsContainer [data-evolution-slot]:visible').evaluateAll(es=>es.sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top||a.getBoundingClientRect().left-b.getBoundingClientRect().left).map(e=>e.dataset.evolutionId)),profileOneLayout.slice(0,10).filter(Boolean),'fresh entry uses physical left-to-right order');
 const freshCycle=await page.evaluate(()=>drawerTest.state().settings.cycles.chiFlow);
 assert.deepEqual(freshCycle,['Topography','Harmony','Ripples'].map(name=>CHI_FLOW_PRESETS[name]));
 const freshSwitch=page.locator('#btnEvolutionDrawerInternal');
 const freshPager=page.locator('#controlsContainer .drawer-pagination');
 async function checkBlankDefault(index) {
  assert(!(await freshSwitch.locator('.drawer-compact-symbol').isVisible()));
  assert(!(await page.locator('.drawer-footer-name').isVisible()));
  assert.equal(await freshPager.locator('span:visible').count(),3);
  assert.equal(await freshPager.evaluate(e=>String([...e.children].findIndex(dot=>dot.hasAttribute('data-current')))),String(index));
 }
 await checkBlankDefault(0);
 assert.equal(await page.locator('#controlsContainer').getAttribute('data-tall-evolution-drawer'),null);
 for(const start of [10,20]){
  if(config.width<600)await freshSwitch.tap();else await freshSwitch.click();
  const shown=await page.locator('#controlsContainer [data-evolution-slot]:visible').evaluateAll(buttons=>buttons.sort((a,b)=>a.dataset.evolutionSlot-b.dataset.evolutionSlot).map(e=>[Number(e.dataset.evolutionSlot),e.dataset.evolutionId]));
  assert.deepEqual(shown,profileOneLayout.slice(start,start+10).flatMap((id,index)=>id&&id!=='breathe'?[[start+index,id]]:[]));
  await checkBlankDefault(start/10);
 }
 if(config.width<600)await freshSwitch.tap();else await freshSwitch.click();
 const mainSwitch=page.locator('#btnToggleSimMode');
 if(config.width<600)await mainSwitch.tap();else await mainSwitch.click();
 await page.waitForFunction(()=>!document.getElementById('controlsContainer').classList.contains('sim-mode-active'));
 assert.equal(await page.locator('#controlsContainer').evaluate(e=>getComputedStyle(e).gridTemplateRows),creationRows);
 assert(!(await page.locator('.drawer-footer').isVisible()),'Creation has no drawer footer');
 if(config.width<600)await mainSwitch.tap();else await mainSwitch.click();
 await page.waitForFunction(()=>document.getElementById('controlsContainer').classList.contains('sim-mode-active'));
 await page.evaluate(()=>{
  document.querySelector('#evolutionDrawerLayout button[value=tall]').click();
  ['I','II','III'].forEach((name,index)=>drawerTest.setDrawerName(index,name));
  drawerTest.setup();drawerTest.hidePatterns();drawerTest.hideOptional();
 });

 const state=()=>page.evaluate(()=>drawerTest.state()),tap=target=>config.width<600?target.tap():target.click();
 const trigger=page.locator('#btnEvolutionDrawerInternal'),dialog=page.locator('#evolutionDrawerDialog'),container=page.locator('#controlsContainer');
 const visible=()=>page.locator('#controlsContainer [data-evolution-slot]:visible').evaluateAll(es=>es.sort((a,b)=>+a.dataset.evolutionSlot-+b.dataset.evolutionSlot).map(e=>e.dataset.evolutionId));
 const unchanged=(a,b)=>{assert.deepEqual(a.board,b.board);assert.deepEqual(a.logs,b.logs);assert.equal(a.history,b.history);assert.equal(a.armed,b.armed);};
 async function drag(x,y,dx,dy,beforeRelease=()=>{}){
  if(config.width<600){
   const input=await context.newCDPSession(page);
   await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   for(let i=1;i<=5;i++)await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/5,y:y+dy*i/5}]});
   await beforeRelease();
   await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await input.detach();
  }else{
   await page.mouse.move(x,y);
   await page.mouse.down();
   await page.mouse.move(x+dx,y+dy,{steps:5});
   await beforeRelease();
   await page.mouse.up();
  }
 }
 async function swipe(target,dx,dy,beforeRelease){
  const r=await target.boundingBox();
  await drag(r.x+r.width/2,r.y+r.height/2,dx,dy,beforeRelease);
 }
 async function open(){
  await swipe(trigger,0,-35);
  await dialog.waitFor({state:'visible'});await page.waitForTimeout(300);
 }
 const slot=i=>dialog.locator(`[data-drawer-slot="${i}"]`);
 async function move(from,to){await tap(slot(from));await tap(slot(to));}
 async function save(){
  await dialog.evaluate(element=>{
   element.dataset.testClosed='false';
   element.addEventListener('close',()=>{element.dataset.testClosed='true';},{once:true});
  });
  await tap(dialog.locator('[type=submit]'));
  await page.waitForFunction(()=>document.getElementById('evolutionDrawerDialog').dataset.testClosed==='true');
 }
 async function reload(){await page.waitForTimeout(300);await page.reload();await page.waitForFunction(()=>window.drawerTest?.ready);await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());drawerTest.setup();drawerTest.hidePatterns();});}
 let initial=await state();assert.deepEqual(initial.slots,profileOneLayout);
 const physicalRows=()=>page.locator('#controlsContainer [data-evolution-slot],#btnEvolutionDrawerInternal').evaluateAll(es=>[2,3].map(row=>es.filter(e=>e.getBoundingClientRect().width&&getComputedStyle(e).gridRowStart===String(row)).sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left).map(e=>e.dataset.evolutionId||'navigation')));
 assert.deepEqual(await physicalRows(),[['sandpile','gameOfLife','brightnessEvo','islands'],['nudgeBrighter','gravitationalSort','navigation','erosion','magnet']],'physical left-to-right order on the first drawer');
 assert.equal(await page.locator('.drawer-view-option,[data-drawer-view],.evolution-drawer-trigger,#btnEvolutionDrawerRight,.drawer-recess').count(),0,'removed presentations leave no controls or technician choice');
 assert.deepEqual(await visible(),profileOneLayout.slice(0,10).filter(Boolean));
 const layout=await container.evaluate(e=>({rows:getComputedStyle(e).gridTemplateRows.split(' ').length,bottom:['btnSave','btnInvert','btnToggleSimMode','btnRandom','btnCycleSort','btnUndo','btnRedo'].map(id=>getComputedStyle(document.getElementById(id)).gridRowStart)}));
 assert.equal(layout.rows,4);assert(layout.bottom.every(r=>r==='4'));
 const originalZoom=await page.locator('#appContainer').evaluate(e=>({attribute:e.getAttribute('data-ui-zoom'),value:e.style.getPropertyValue('--ui-zoom')}));
 for(const zoom of [.9,1.15]){
  await page.locator('#appContainer').evaluate((e,z)=>{e.setAttribute('data-ui-zoom','');e.style.setProperty('--ui-zoom',z);},zoom);
  assert(await trigger.evaluate(e=>{const r=e.getBoundingClientRect();return getComputedStyle(e).gridRowStart==='3'&&getComputedStyle(e).gridColumnStart==='5'&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;}),'central navigation remains independently clickable at interface zoom');
 }
 await page.locator('#appContainer').evaluate((e,old)=>{if(old.attribute===null)e.removeAttribute('data-ui-zoom');else e.setAttribute('data-ui-zoom',old.attribute);if(old.value)e.style.setProperty('--ui-zoom',old.value);else e.style.removeProperty('--ui-zoom');},originalZoom);
 const dot=container.locator('.drawer-pagination span[data-current]');
 assert(!(await trigger.locator('.drawer-compact-symbol').isVisible()));
 assert.equal(await container.locator('.drawer-pagination span:visible').count(),2);
 const dotColor=()=>dot.evaluate(e=>getComputedStyle(e).backgroundColor);
 const backdrop=page.locator('#simModeBackground');
 const backgroundImage=()=>backdrop.evaluate(element=>getComputedStyle(element).backgroundImage);
 const drawerColors=[/rgb\(20, 41, 31\)/,/rgb\(15, 23, 42\)/,/rgb\(44, 20, 29\)/];
 async function checkBackdrop(index){
  const image=await backgroundImage();
  assert.match(image,drawerColors[index]);
  const texture=await backdrop.evaluate(element=>{
   const style=getComputedStyle(element,'::before');
   return {image:style.backgroundImage,mask:style.maskImage,color:style.backgroundColor};
  });
  if(index===2){
   assert.equal(texture.mask,'none');
   assert.equal((texture.image.match(/repeating-linear-gradient/g)??[]).length,2);
   assert.match(texture.image,/45deg.*28px.*29px/);
  }else{
   const [filename,color]=index===0
    ? ['drawer-life-contours.png','rgba(166, 198, 163, 0.08)']
    : ['drawer-pulse-waves.png','rgba(154, 175, 215, 0.08)'];
   assert(texture.mask.includes(filename));
   assert.equal(texture.color,color);
  }
 }
 for(const theme of ['blue','teal','gold']){
  await page.evaluate(theme=>drawerTest.theme(theme),theme);
  assert.equal(await dotColor(),'rgb(187, 192, 198)');
  await checkBackdrop(0);
  assert.equal(await page.locator('#btnMagnetModes > svg:visible').first().evaluate(e=>getComputedStyle(e).stroke),'rgb(165, 139, 84)');
 }
 assert.equal(await dot.evaluate(e=>getComputedStyle(e).transitionDuration),config.lang==='he'?'0s':'0.14s, 0.14s');
 const position=await trigger.boundingBox(),frame=await page.locator('#simModeBackground').boundingBox();
 const firstDot=await dot.boundingBox();
 await tap(trigger);await page.waitForTimeout(300);
 assert((await dot.boundingBox()).x>firstDot.x,'the same dot moves to the other page');
 assert.equal(await dotColor(),'rgb(187, 192, 198)');
 await checkBackdrop(1);
 assert.deepEqual(await physicalRows(),[['network','dla','ink'],['tree','navigation','contour']],'physical left-to-right order on the second drawer');assert.deepEqual(await visible(),profileOneLayout.slice(10,20).filter(id=>id&&!['spiral','breathe','fibonacci'].includes(id)));assert.deepEqual(await trigger.boundingBox(),position);assert.deepEqual(await page.locator('#simModeBackground').boundingBox(),frame);unchanged(initial,await state());
 await page.evaluate(()=>drawerTest.tech());
 await tap(page.locator('#btnConfigureFeatures'));
 await page.locator('#spiralExperimentToggle').check();
 await page.locator('#breatheExperimentToggle').check();
 await page.locator('#fibonacciExperimentToggle').check();
 await tap(page.locator('#btnTechnicianCloseTop'));
 assert.deepEqual(await physicalRows(),[['ink','dla','breathe','network','turing'],['cymatics','fibonacci','navigation','spiral']]);
 await page.evaluate(()=>drawerTest.tech());
 await tap(page.locator('#btnConfigureFeatures'));
 await page.locator('#breatheExperimentToggle').uncheck();
 await page.locator('#fibonacciExperimentToggle').uncheck();
 await tap(page.locator('#btnTechnicianCloseTop'));
 await tap(trigger);await page.screenshot({path:path.join(artifacts,config.lang+'-permanent-drawer.png'),animations:'disabled'});
 const pageIndex=()=>container.getAttribute('data-evolution-page');
 await swipe(page.locator('#btnMagnetModes'),0,36);assert.equal(await pageIndex(),'0','downward swipe stays put');
 await drag(frame.x+10,frame.y+10,0,-36);assert.equal(await pageIndex(),'0','upward drag from an empty slot stays put');
 await swipe(page.locator('#btnMagnetModes'),0,-36);assert.equal(await pageIndex(),'0','upward drag without available settings stays put');
 await swipe(page.locator('#btnMagnetModes'),70,0);assert.equal(await pageIndex(),'1','rightward drag from an inactive simulation');
 await drag(frame.x+85,frame.y+10,-70,0);assert.equal(await pageIndex(),'0','leftward drag from the drawer background');
 const reducedMotion=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 const motion=container.locator('.drawer-motion');
 const track=motion.locator('.drawer-motion-track');
 const currentLayer=track.locator('.drawer-motion-layer').nth(1);
 const dragOffset=()=>container.evaluate(e=>parseFloat(e.querySelector('.drawer-motion > .drawer-motion-track')?.style.translate)||0);
 const checkDrag=async direction=>{
  if(reducedMotion){assert.equal(await motion.count(),0);return;}
  await page.waitForFunction(direction=>{
   const translate=document.querySelector('.drawer-motion > .drawer-motion-track')?.style.translate;
   return direction*parseFloat(translate)>0;
  },direction);
  assert(await motion.evaluate(e=>e.inert && getComputedStyle(e).overflow==='hidden'));
  assert.equal(await currentLayer.locator('.drawer-footer-name').count(),0);
  assert.deepEqual(await trigger.boundingBox(),position,'the drawer switch retains its hit area');
 };
 await swipe(trigger,-16,0,async()=>{
  assert.equal(await pageIndex(),'0','the drawer stays selected during a partial drag');
  await checkDrag(-1);
 });
 assert.equal(await pageIndex(),'0','releasing before the threshold keeps the drawer');
 await motion.waitFor({state:'detached'});
 await swipe(trigger,-70,0,async()=>{
  assert.equal(await pageIndex(),'0','the gesture does not commit until release');
  await checkDrag(-1);
  assert.equal(await container.locator('.drawer-pagination span').first().getAttribute('data-current'),'');
  if (!reducedMotion) {
   const next=await track.locator('.drawer-motion-layer').last().boundingBox();
   const viewport=await motion.boundingBox();
   assert(next.x<viewport.x+viewport.width,'the next drawer enters the frame before release');
   assert(Math.abs(await dragOffset()+70)<2,'the icon track moves the same distance as the pointer');
  }
 });
 assert.equal(await pageIndex(),'1','a completed drag switches the real controls immediately');
 assert.equal(await container.locator('.drawer-pagination span').nth(1).getAttribute('data-current'),'');
 assert.equal(await container.locator('.drawer-pagination span').first().getAttribute('data-current'),null);
 if(reducedMotion)assert.equal(await motion.count(),0);
 else {
  assert.equal(await motion.getAttribute('aria-hidden'),'true');
  assert(await track.evaluate(e=>{
   const frames=e.getAnimations()[0].effect.getKeyframes();
   return parseFloat(frames[0].translate)<0 && parseFloat(frames.at(-1).translate)<parseFloat(frames[0].translate);
  }), 'outgoing movement continues from the drag position');
  assert(await container.locator('.drawer-motion-background:visible').count());
 }
 await swipe(trigger,70,0,async()=>checkDrag(1));
 assert.equal(await pageIndex(),'0');
 await motion.waitFor({state:'detached'});
 assert.equal(await container.locator('.drawer-motion-background').count(),0);
 unchanged(initial,await state());
 const sendWheel=(target,options)=>target.evaluate((el,options)=>{
  const box=el.getBoundingClientRect();
  return el.dispatchEvent(new WheelEvent('wheel',{
   bubbles:true,cancelable:true,clientX:box.x+box.width/2,clientY:box.y+box.height/2,...options
  }));
 },options);
 if(config.width<600){
  assert(await sendWheel(trigger,{deltaY:100}),'touch-only devices do not capture wheel events');
 }else{
  await trigger.hover();
  await page.mouse.wheel(0,100);
  await motion.waitFor({state:'attached'});
  assert.equal(await pageIndex(),'1','wheel down advances with the drawer slide');
  await page.mouse.wheel(0,100);
  assert.equal(await pageIndex(),'1','a wheel burst advances only one drawer');
  await motion.waitFor({state:'detached'});
  await page.mouse.wheel(0,-100);
  await page.waitForFunction(()=>document.querySelector('#controlsContainer').dataset.evolutionPage==='0');
  await motion.waitFor({state:'detached'});
  assert(await sendWheel(trigger,{deltaY:100,ctrlKey:true}),'wheel zoom stays available');
  assert(await sendWheel(trigger,{deltaX:100,deltaY:5}),'horizontal wheel events are ignored');
  assert(await sendWheel(page.locator('#btnToggleSimMode'),{deltaY:100}),'wheel outside the drawer stays available');
  assert.equal(await pageIndex(),'0');
  unchanged(initial,await state());
 }
 const life=page.locator('#btnGameOfLife'),lifeSettings=page.locator('#gameOfLifeSettingsModal');
 await tap(life);const presetBefore=(await state()).logs;
 await swipe(life,36,0,async()=>assert.equal(await dragOffset(),0,'a preset swipe does not drag the drawer'));
 assert.equal(await pageIndex(),'0','active preset swipe has priority');
 assert((await state()).logs.length>presetBefore.length);
 await swipe(life,0,-36);await lifeSettings.waitFor({state:'visible'});
 assert.equal(await pageIndex(),'0','active settings swipe has priority');
 await drag(frame.x+10,frame.y+10,36,0);assert.equal(await pageIndex(),'0','open settings block navigation');
 // Real modal surfaces intercept pointer input; drawer availability itself
 // follows the selector and is covered by check-drawer-navigation.mjs.
 await tap(page.locator('#btnGolSettingsCancel'));await lifeSettings.waitFor({state:'hidden'});await page.evaluate(()=>drawerTest.setup());initial=await state();
 await open();assert.equal(await dialog.locator('[data-drawer-slot]').count(),20);assert.equal(await dialog.locator('.drawer-reserved-slot:disabled .drawer-internal-symbol').count(),2);
 assert.equal(await dialog.evaluate(e=>e.scrollWidth>e.clientWidth+1),false);
 await move(0,13);await tap(dialog.locator('[data-cancel]'));assert.deepEqual((await state()).slots,initial.slots);await page.waitForFunction(()=>document.activeElement===document.getElementById('btnEvolutionDrawerInternal'));
 await open();await move(0,13);await move(1,18);await page.screenshot({path:path.join(artifacts,config.lang+'-permanent-editor.png'),animations:'disabled'});await save();
 let custom=moveEvolutionSlot(moveEvolutionSlot(profileOneLayout,0,13),1,18);
 assert.deepEqual((await state()).slots,custom);unchanged(initial,await state());
 await reload();assert.deepEqual((await state()).slots,custom,'arrangement survives reopening');assert.equal(await container.getAttribute('data-evolution-page'),'0');
 await page.evaluate(()=>drawerTest.tech());assert.equal(await page.locator('[data-drawer-view]').count(),0);
 await tap(page.locator('#btnConfigureProfiles'));
 const profileCycles = [['Harmony','Ripples','Alexis'], ['Electric','Harmony','Alexis']];
 for(const [index, sources] of profileCycles.entries()){
  await tap(page.locator('[data-profile-choice="'+(index+1)+'"]'));
  const profile=await state();
  assert.deepEqual(profile.slots,DEFAULT_EVOLUTION_LAYOUT,'every untouched factory profile starts with the new layout');
  assert.deepEqual(profile.settings.cycles.chiFlow,sources.map(name=>({
   ...CHI_FLOW_PRESETS[name], ...(index===1 ? {reachPercent:400} : {})
  })));
 }
 await tap(page.locator('[data-profile-choice="0"]'));assert.deepEqual((await state()).slots,custom,'each profile retains its own arrangement');
 await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 await open();
 const beforeCycleReset=await state();
 const cycleReset=dialog.locator('.drawer-header [data-reset-cycles]');
 assert((await cycleReset.textContent()).trim());
 await tap(cycleReset);
 assert((await dialog.locator('[data-reset-cycles-status]').textContent()).trim());
 assert.deepEqual((await state()).slots,beforeCycleReset.slots);
 assert.deepEqual((await state()).board,beforeCycleReset.board);
 await tap(dialog.locator('[data-reset]'));await page.keyboard.press('Escape');assert.deepEqual((await state()).slots,custom);
 await open();await tap(dialog.locator('[data-reset]'));await save();assert.deepEqual((await state()).slots,profileOneLayout);
 if(config.lang==='en'){
  await trigger.focus();await page.keyboard.press('Alt+ArrowUp');await dialog.waitFor({state:'visible'});await page.keyboard.press('Escape');
  await trigger.press('Space');assert.equal(await container.getAttribute('data-evolution-page'),'1');await trigger.press('Enter');
  await page.emulateMedia({reducedMotion:'reduce'});await tap(trigger);assert.equal(await trigger.locator('path').evaluateAll(es=>es.flatMap(e=>e.getAnimations()).length),0);await tap(trigger);await page.emulateMedia({reducedMotion:'no-preference'});
 }
 // Genuine old settings files migrate once; every simulation remains represented.
 for(const legacy of [['cymatics',...DEFAULT_EVOLUTION_SLOTS.slice(1)],[...DEFAULT_EVOLUTION_SLOTS,'breathe','turing','cymatics',...Array(7).fill(null)],['dla','contour','gameOfLife','brightnessEvo','islands','magnet','gravitationalSort',null,'sandpile','erosion','spiral','breathe','turing','cymatics',null,null,null,null,'nudgeBrighter',null]]){
  const expected=validateEvolutionSlots(legacy);
  await page.locator('#projectFileInput').setInputFiles({name:'legacy-drawers.txt',mimeType:'text/plain',buffer:Buffer.from('FYI_SETTINGS_V1\n'+JSON.stringify({version:1,settings:{evolutionSlots:legacy}}))});
  await page.waitForFunction(slots=>JSON.stringify(drawerTest.state().slots)===JSON.stringify(slots),expected);
  await reload();assert.deepEqual((await state()).slots,expected);await reload();assert.deepEqual((await state()).slots,expected,'migration does not repeat');
 }
 await open();await tap(dialog.locator('[data-reset]'));await save();await open();await move(1,18);await save();custom=moveEvolutionSlot(profileOneLayout,1,18);
 await tap(trigger);await tap(page.locator('#btnGameOfLife'));await tap(page.locator('#btnGameOfLife'));
 const selected=await state();assert.equal(selected.armed,'gameOfLife');const lifeClass=await page.locator('#btnGameOfLife').getAttribute('class');
 await tap(trigger);assert.equal(await trigger.getAttribute('data-parked-active'),'true');unchanged(selected,await state());
 await tap(page.locator('#btnStepForward'));const beforePlay=await state();await tap(page.locator('#btnPlayPauseLife'));await page.waitForFunction(g=>drawerTest.state().gen>=g+3,beforePlay.gen);
 await swipe(trigger,70,0);assert.equal(await pageIndex(),'1');const playing=await state();assert(playing.playing);assert.equal(playing.armed,'gameOfLife');assert.equal(await page.locator('#btnGameOfLife').getAttribute('class'),lifeClass);
 await page.evaluate(()=>drawerTest.open());assert.equal(await dialog.isVisible(),false,'editor remains unavailable during playback');
 await tap(trigger);await page.waitForFunction(g=>drawerTest.state().gen>g,playing.gen);await tap(page.locator('#btnPlayPauseLife'));const result=await state();
 await open();await move(0,13);await save();custom=moveEvolutionSlot(custom,0,13);unchanged(result,await state());assert.equal((await state()).gen,result.gen);
 await tap(page.locator('#btnUndo'));await tap(page.locator('#btnRedo'));assert.deepEqual((await state()).board,result.board);
 const recipe=await page.evaluate(()=>drawerTest.recipe());assert(!recipe.includes('evolutionSlots'));
 await page.locator('#projectFileInput').setInputFiles({name:'permanent-drawer-journey.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});
 await page.waitForFunction(()=>drawerTest.state().loaded);assert(await trigger.isDisabled());await page.evaluate(()=>drawerTest.macro());await page.waitForFunction(()=>!drawerTest.state().loaded&&!drawerTest.state().macro,null,{timeout:30000});
 assert.deepEqual((await state()).board,result.board,'macro uses engine rules, independent of layout');assert.deepEqual((await state()).slots,custom);
 await page.evaluate(()=>drawerTest.arm('nudgeDarker'));if(await container.getAttribute('data-evolution-page')!==String(Math.floor(custom.indexOf('nudgeBrighter')/10)))await tap(trigger);
 const nudge=page.locator('#btnNudgeBrighter');assert(await nudge.isVisible());assert.equal(await nudge.getAttribute('data-evolution-slot'),String(custom.indexOf('nudgeBrighter')));assert.equal(await nudge.getAttribute('data-nudge-mode'),'darker');
 const nudgeBefore=await state(),nudgeFrom=custom.indexOf('nudgeBrighter'),nudgeTo=nudgeFrom<10?16:1;await open();await move(nudgeFrom,nudgeTo);await save();custom=moveEvolutionSlot(custom,nudgeFrom,nudgeTo);unchanged(nudgeBefore,await state());assert.equal(await trigger.getAttribute('data-parked-active'),'true');await tap(trigger);assert(await nudge.isVisible());
 await reload();assert.deepEqual((await state()).slots,custom,'moving Nudge persists alongside all other controls');
 await page.evaluate(()=>drawerTest.tech());
 await tap(page.locator('#btnConfigureFeatures'));
 await page.locator('#breatheExperimentToggle').check();
 await tap(page.locator('#btnTechnicianCloseTop'));
 await page.evaluate(()=>{drawerTest.arm('breathe');drawerTest.play();});assert(await trigger.isEnabled());await tap(trigger);assert((await state()).playing);await page.evaluate(()=>drawerTest.pause());
 await page.evaluate(()=>drawerTest.tech());await tap(page.locator('#btnConfigureFeatures'));
 await page.locator('#patternsExperimentToggle').check();await page.locator('#fibonacciExperimentToggle').check();await tap(page.locator('#btnTechnicianCloseTop'));
 for(let i=0;i<3&&await pageIndex()!=='2';i++)await tap(trigger);
 assert.equal(await pageIndex(),'2');
 await checkBackdrop(2);
 for(const theme of ['blue','gold','teal']){
  await page.evaluate(theme=>drawerTest.theme(theme),theme);
  await checkBackdrop(2);
 }
 await page.screenshot({path:path.join(artifacts,config.lang+'-patterns-burgundy.png'),animations:'disabled'});
 const name=container.locator('.drawer-footer-name');
 const pager=container.locator('.drawer-pagination');
 assert(await pager.isVisible());
 assert.equal(await pager.locator('span').count(),3);
 assert.equal(await pager.evaluate(e=>String([...e.children].findIndex(dot=>dot.hasAttribute('data-current')))),'2');
 assert.equal(await name.innerText(),'III');
 if(config.width<600){
  await page.setViewportSize({width:320,height:config.height});
  assert.equal(await name.innerText(),'III');
  assert.match(await trigger.getAttribute('aria-label'),/III/);
  assert(await name.evaluate(e=>e.offsetWidth<=e.parentElement.clientWidth));
  await page.setViewportSize({width:config.width,height:config.height});
  assert.equal(await name.innerText(),'III');
 }
 const labelStyle=()=>name.evaluate(e=>{
  const style=getComputedStyle(e);
  return {ink:style.color,font:style.fontFamily,position:e.getBoundingClientRect().top};
 });
 const labelAtRest=await labelStyle();
 assert.equal(labelAtRest.ink,'rgb(187, 192, 198)');
 assert.match(labelAtRest.font,/Georgia/);
 assert((await name.boundingBox()).y>(await pager.boundingBox()).y+(await pager.boundingBox()).height);
 assert(!(await trigger.locator('.drawer-compact-symbol').isVisible()));
 const beforeSwipes = await state();
 if(config.width>=600){
  await trigger.hover();
  await page.mouse.wheel(0,100);
  await page.waitForFunction(()=>document.querySelector('#controlsContainer').dataset.evolutionPage==='0');
  await motion.waitFor({state:'detached'});
  assert.equal(await pager.locator('span').first().getAttribute('data-current'),'','wheel down wraps to the first drawer');
  await page.mouse.wheel(0,-100);
  await page.waitForFunction(()=>document.querySelector('#controlsContainer').dataset.evolutionPage==='2');
  await motion.waitFor({state:'detached'});
  assert.equal(await pager.locator('span').last().getAttribute('data-current'),'','wheel up wraps to the last drawer');
 }
 for (const [dx, expectedPage] of [[-70,'0'],[-70,'1'],[-70,'2'],[70,'1'],[70,'0'],[70,'2']]) {
  await swipe(trigger,dx,0);
  assert.equal(await pageIndex(),expectedPage,'three drawers wrap in the physical swipe direction');
  assert.equal(await pager.evaluate(e=>String([...e.children].findIndex(dot=>dot.hasAttribute('data-current')))),expectedPage);
 }
 unchanged(beforeSwipes,await state());

 assert.deepEqual(await visible(),profileOneLayout.slice(20,30).filter(Boolean));
 for(const drawer of ['2','0','1']){
  assert.equal(await pageIndex(),drawer);
  const label=['I','II','III'][Number(drawer)];
  assert.equal(await name.innerText(),label);
  assert(await name.evaluate(e=>e.offsetWidth<e.parentElement.clientWidth));
  assert.deepEqual(await trigger.boundingBox(),position);
  await swipe(trigger,3,-18);await dialog.waitFor({state:'visible'});
  assert.equal(await pageIndex(),drawer,'short upward swipe opens the map without navigating');
  assert.equal(await dialog.locator('.drawer-slots').count(),3);
  assert.deepEqual(await dialog.locator('.drawer-reserved-slot .drawer-page-full-name').allTextContents(),['I','II','III']);
  assert.deepEqual(await dialog.locator('.drawer-pages h3').allTextContents(),['I','II','III']);
  await tap(dialog.locator('[data-cancel]'));await tap(trigger);
  await checkBackdrop((Number(drawer)+1)%3);
 }
 assert.equal(await pageIndex(),'2');
 await tap(page.locator('#btnPenroseCrystal'));await tap(page.locator('#btnPlayPauseLife'));
 const playback=await state();assert(playback.playing);
 assert.deepEqual(await labelStyle(),labelAtRest,'the unframed silver label stays stable during playback');
 assert.equal(await backdrop.evaluate(e=>getComputedStyle(e).opacity),'1');
 await checkBackdrop(2);
 await swipe(trigger,3,-18);await dialog.waitFor({state:'visible'});
 assert.equal(await pageIndex(),'2');assert(await dialog.locator('[data-drawer-slot="20"]').isDisabled());
 assert(!(await dialog.locator('[type=submit]').isVisible()));
 await page.waitForFunction(gen=>drawerTest.state().gen>gen,playback.gen);
 await tap(dialog.locator('[data-close]'));await tap(page.locator('#btnPlayPauseLife'));
 await page.waitForFunction(()=>Number(getComputedStyle(document.getElementById('simModeBackground')).opacity)>.99);
 await checkBackdrop(2);
 await swipe(trigger,3,-18);await dialog.waitFor({state:'visible'});assert(await dialog.locator('[data-drawer-slot="20"]').isEnabled());
 await tap(dialog.locator('[data-cancel]'));
 await page.evaluate(()=>{drawerTest.setup();drawerTest.palette('classic');});
 const growthDialog=page.locator('#fibonacciTuningDialog');
 const auto=growthDialog.locator('[data-growth-auto]');
 const speed=growthDialog.locator('#fibonacciTuning_growthSpeed');
 const output=growthDialog.locator('output[for="fibonacciTuning_growthSpeed"]:visible');
 const tangent=page.locator('#btnTangentCircles');
 const openGrowth=async button=>{
  await swipe(button,0,-35);
  await growthDialog.waitFor({state:'visible'});
 };
 const finishGrowth=async selector=>{
  await growthDialog.locator(selector).click();
  await growthDialog.waitFor({state:'hidden'});
 };
 for (const id of ['btnPenroseCrystal','btnPinwheelTiles','btnOctagonalCrystal','btnVoronoiCells','btnTangentCircles']) {
  const button=page.locator('#'+id);
  await tap(button);await openGrowth(button);
  assert(await auto.isChecked());assert(await speed.isDisabled());assert.equal(await output.textContent(),'10%');
  await finishGrowth('[data-cancel]');
 }
 await openGrowth(tangent);
 await auto.uncheck();assert(await speed.isEnabled());assert.equal(await speed.inputValue(),'50');
 await tap(growthDialog.locator('.tuning-field:has(#fibonacciTuning_growthSpeed) [data-step="1"]'));
 await auto.check();assert.equal(await output.textContent(),'10%');
 await finishGrowth('[type=submit]');
 await openGrowth(tangent);
 await auto.uncheck();assert.equal(await speed.inputValue(),'75');
 await finishGrowth('[data-cancel]');
 const front=()=>page.evaluate(()=>drawerTest.front());
 let distance=await front();
 for (const [group,increment] of [['classic',10],['extended',25],['continuous',100]]) {
  await page.evaluate(group=>drawerTest.palette(group),group);
  await tap(page.locator('#btnStepForward'));
  distance+=increment;assert.equal(await front(),distance);
 }
 const recordedPattern=await state();
 const growthRecipe=await page.evaluate(()=>drawerTest.recipe());
 assert(growthRecipe.includes('"growthSpeedAuto":true'));
 assert.match(growthRecipe, /"map":\{"version":5[,}]/);
 await page.locator('#projectFileInput').setInputFiles({name:'pattern-growth.txt',mimeType:'text/plain',buffer:Buffer.from(growthRecipe)});
 await page.waitForFunction(()=>drawerTest.state().loaded);
 await page.evaluate(()=>drawerTest.macro());
 await page.waitForFunction(()=>!drawerTest.state().loaded&&!drawerTest.state().macro,null,{timeout:30000});
 assert.deepEqual((await state()).board,recordedPattern.board,'the macro replays every recorded palette and Auto generation');
 const chosenNames=['Nature','','Geometry'];
 const blank=translations.technician_drawer_blank[config.lang];
 const choiceLabels=['Nature',blank,'Geometry'];
 const mapTitles=['Nature',translations.drawer_number[config.lang].replace('{n}','2'),'Geometry'];
 async function openDrawerNames(){
  await page.evaluate(()=>drawerTest.tech());
  await tap(page.locator('#btnConfigureAbTest'));
  const options=page.locator('#abTestSettings #technicianDrawerNames');
  assert(await options.isHidden());
  await tap(page.locator('#technicianEvolutionDrawerEntry > summary'));
  await options.waitFor({state:'visible'});
  return options;
 }
 if(config.width<600)await page.setViewportSize({width:320,height:config.height});
 const options=await openDrawerNames();
 const groups=options.getByRole('group');
 const customLabel=translations.technician_drawer_custom[config.lang];
 assert.deepEqual(await groups.nth(0).getByRole('button').allTextContents(),['I','1','Life','Nature',blank,customLabel]);
 assert.deepEqual(await groups.nth(1).getByRole('button').allTextContents(),['II','2','Pulse','Orb',blank,customLabel]);
 assert.deepEqual(await groups.nth(2).getByRole('button').allTextContents(),['III','3','Geometry',blank,customLabel]);
 assert.deepEqual(await options.locator('[aria-pressed="true"]').allTextContents(),['I','II','III']);
 const secondGroup=groups.nth(1);
 const orb = secondGroup.getByRole('button',{name:'Orb',exact:true});
 await tap(orb);
 assert.equal(await orb.getAttribute('aria-pressed'),'true');
 for(const group of await groups.all()){
  const buttons=await group.getByRole('button').evaluateAll(elements=>elements.map(button=>({
   top:button.offsetTop, fits:button.scrollWidth<=button.clientWidth
  })));
  assert(buttons.every(button=>button.top===buttons[0].top && button.fits));
 }
 assert.equal(await groups.nth(0).getByRole('button',{name:'Nature',exact:true}).innerText(),'Nature');
 for(let drawer=0;drawer<choiceLabels.length;drawer++){
  await tap(groups.nth(drawer).getByRole('button',{name:choiceLabels[drawer],exact:true}));
 }
 assert.deepEqual(await options.locator('[aria-pressed="true"]').allTextContents(),choiceLabels);
 await tap(page.locator('#btnTechnicianCloseTop'));
 for(let count=0;count<3;count++){
  const drawer=Number(await pageIndex());
  if(drawer===1){
   assert.equal(await name.textContent(),'');
   assert(!(await name.isVisible()));
   assert(!(await trigger.locator('.drawer-compact-symbol').isVisible()));
   assert(await pager.isVisible());
   const unnamed=translations.drawer_navigation_unnamed[config.lang].replace('{n}','2').replace('{total}','3');
   assert((await trigger.getAttribute('aria-label')).startsWith(unnamed));
   await swipe(trigger,-70,0,async()=>{
    if (reducedMotion) return;
    assert.equal(await currentLayer.locator('.drawer-internal-symbol').count(),0);
    assert(!(await name.isVisible()));
   });
  }else{
   assert.equal(await name.innerText(),chosenNames[drawer]);
   assert.match(await trigger.getAttribute('aria-label'),new RegExp(chosenNames[drawer]));
   assert(await name.evaluate(e=>e.offsetWidth<=e.parentElement.clientWidth));
   await tap(trigger);
  }
 }
 await page.evaluate(()=>drawerTest.open());
 assert.deepEqual(await dialog.locator('.drawer-pages h3').allTextContents(),mapTitles);
 assert.deepEqual(await dialog.locator('.drawer-reserved-slot .drawer-page-full-name').allTextContents(),chosenNames);
 await tap(dialog.locator('[data-cancel]'));
 const slotsBeforeReload=(await state()).slots;
 await page.reload();
 await page.waitForFunction(()=>window.drawerTest?.ready);
 await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());drawerTest.setup();});
 assert.deepEqual((await state()).slots,slotsBeforeReload);
 const restored=await openDrawerNames();
 assert.deepEqual(await restored.locator('[aria-pressed="true"]').allTextContents(),choiceLabels);
 const layoutChoice=value=>page.locator(`#abTestSettings #evolutionDrawerLayout button[value="${value}"]`);
 assert.equal(await layoutChoice('tall').getAttribute('aria-pressed'),'true','the chosen tall layout survives a reload');
 await tap(page.locator('#btnTechnicianCloseTop'));
 assert.equal(await name.textContent(),'Nature');
 const bottomControls=page.locator('#btnUndo');
 const tallBox=await backdrop.boundingBox();
 const tallPager=await pager.boundingBox();
 const tallName=await name.boundingBox();
 const tallBottomControls=await bottomControls.boundingBox();
 await openDrawerNames();
 await tap(layoutChoice('below-frame'));
 await tap(page.locator('#btnTechnicianCloseTop'));
 const belowBox=await backdrop.boundingBox();
 assert.equal(belowBox.height,tallBox.height,'Tall and Below frame use the Compact-sized frame');
 assert(tallPager.y>=tallBox.y+tallBox.height,'Tall pagination is outside the frame');
 assert(tallName.y>=tallPager.y+tallPager.height,'Tall name follows pagination');
 const belowPager=await pager.boundingBox();
 const inFrameName=trigger.locator('.drawer-compact-symbol');
 const belowName=await inFrameName.boundingBox();
 assert.equal(await inFrameName.innerText(),'Nature');
 assert(!(await name.isVisible()));
 assert(tallPager.y+tallPager.height<tallName.y);
 assert(belowName.y>=belowBox.y && belowName.y+belowName.height<=belowBox.y+belowBox.height);
 const footerBox=await pager.locator('..').boundingBox();
 assert(belowPager.y>belowBox.y+belowBox.height);
 assert(belowPager.y+belowPager.height<=footerBox.y+footerBox.height);
 assert(footerBox.y+footerBox.height<=tallBottomControls.y);
 assert.deepEqual(await bottomControls.boundingBox(),tallBottomControls);
 await swipe(trigger,-70,0,async()=>{
  if (reducedMotion) return;
  assert.deepEqual(await motion.boundingBox(),belowBox,'the swipe clips to the shorter colored frame');
  assert.equal(await currentLayer.locator('.drawer-compact-symbol').innerText(),'Nature');
 });
 assert.equal(await pageIndex(),'1');
 assert(!(await name.isVisible()) && !(await inFrameName.isVisible()),'Blank keeps only pagination below the frame');
 assert.deepEqual(await pager.boundingBox(),belowPager,'dots stay fixed when switching between named and Blank drawers');
 await page.reload();
 await page.waitForFunction(()=>window.drawerTest?.ready);
 await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());drawerTest.setup();});
 await openDrawerNames();
 assert.equal(await layoutChoice('below-frame').getAttribute('aria-pressed'),'true');
 await tap(layoutChoice('compact'));
 await tap(page.locator('#btnTechnicianCloseTop'));
 assert.equal((await backdrop.boundingBox()).height,belowBox.height);
 assert(!(await name.isVisible()));
 const compactName=trigger.locator('.drawer-compact-symbol');
 assert.equal(await compactName.innerText(),'Nature');
 assert(await compactName.isVisible());
 const compactFrame=await backdrop.boundingBox();
 const compactNameBox=await compactName.boundingBox();
 assert.equal(compactNameBox.y-compactFrame.y,belowName.y-belowBox.y);
 const fixedDots=await pager.locator('span').evaluateAll(dots=>dots.map(dot=>dot.getBoundingClientRect().x));
 await swipe(trigger,70,0,async()=>{
  assert.equal(await pager.locator('span').first().getAttribute('data-current'),'');
 });
 assert.equal(await pager.locator('span').last().getAttribute('data-current'),'','wrap highlights the last dot directly');
 assert.equal(await pager.locator('span').nth(1).getAttribute('data-current'),null);
 assert.deepEqual(await pager.locator('span').evaluateAll(dots=>dots.map(dot=>dot.getBoundingClientRect().x)),fixedDots);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({config,passed:true}));await context.close();
}}finally{await browser.close();server.close();}
