// Real Chromium holds: opening leaves the run untouched; choosing hands off immediately.
import { readFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../dist/', import.meta.url));
let source = await readFile(root + 'js/app.js', 'utf8');
source = source.replace('      initializeApp();', `window.stripTest={
 setup(engine='gravitationalSort'){pauseLife();resetArmedState();cycleMemory.clear();cycleMemory.setEnabled(false);n=15;initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{t.k=t.v=i%paletteLen();t.isGold=i===0;});isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');armSimulation(engine);history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();togglePlayPauseLife();},
 state:()=>({active:activeEvolutionControl(),mode:currentCycleMode(activeEvolutionControl()),playing:isLifePlaying,gen:currentGenerationCount,logs:[...artRecipeLog],history:history.length,future:future.length,tiles:compressBoardState(),project:getCurrentState(),loaded:isMacroLoaded}),
 modes:evolutionPreviewCycle,preview:id=>cycleMemory.previewFor(id),pause:pauseLife,
 recipe:async()=>await createArtRecipeFile().text(),tech:()=>modals.openTechnicianMenu(),
 map:()=>evolutionDrawer.open(),slots:()=>[...evolutionSlots]
 };initializeApp().then(()=>stripTest.ready=true);`);
for (const ms of [5000,1500,2000]) source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(file==='js/app.js'?source:await readFile(root+file));}catch{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
await mkdir('/tmp/evolution-prepare-strip',{recursive:true});
try { for (const width of (process.env.STRIP_MOUSE_ONLY ? [1280] : process.env.STRIP_LAYOUT_ONLY ? [375] : [390,320])) {
 const mouse = Boolean(process.env.STRIP_MOUSE_ONLY);
 const context=await browser.newContext({viewport:{width,height:process.env.STRIP_LAYOUT_ONLY ? 667 : 844},isMobile:!mouse,hasTouch:!mouse,serviceWorkers:'block'});
 await context.addInitScript(()=>{localStorage.setItem('userLanguage','en');localStorage.setItem('colorGridOpeningChoice','false');localStorage.setItem('colorGridExperimentalSimulationsV1',JSON.stringify({spiral:true,fibonacci:true}));});
 const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.stripTest?.ready);
 const state=()=>page.evaluate(()=>stripTest.state());
 const setup=engine=>page.evaluate(engine=>stripTest.setup(engine),engine);
 const strip=page.locator('#evolutionPrepareStrip');
 async function show(id){for(let i=0;i<3;i++){if(await page.locator('#'+id).isVisible())return;await (mouse ? page.locator('#btnEvolutionDrawerInternal').click() : page.locator('#btnEvolutionDrawerInternal').tap());}assert.fail('Not visible '+id);}
 async function hold(id,ms=1350){const box=await page.locator('#'+id).boundingBox();if(mouse){await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await new Promise(resolve=>setTimeout(resolve,ms));await page.mouse.up();return;}const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});await new Promise(resolve=>setTimeout(resolve,ms));await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
 const tap = locator => mouse ? locator.click() : locator.tap();
 async function switches(){await page.evaluate(()=>stripTest.pause());await page.evaluate(()=>stripTest.tech());await page.locator('#btnConfigureAbTest').click();await page.locator('#technicianModesEntry > summary').click();}
 if(process.env.TESSELLATIONS_ONLY==='1'){
  const button=page.locator('#btnPenroseCrystal');
  const flag=page.locator('#patternsCombinedExperimentToggle');
  const icon=()=>button.locator('[data-tessellation-mode]:visible').getAttribute('data-tessellation-mode');
  const mode=()=>state().then(current=>current.project.fibonacciState?.mode ?? current.mode);
  const slots=()=>page.evaluate(()=>stripTest.slots());
  async function features(){
   await page.evaluate(()=>stripTest.tech());
   await tap(page.locator('#btnConfigureAbTest'));
   await tap(page.locator('#btnConfigureFeatures'));
  }
  const closeTech=()=>tap(page.locator('#btnTechnicianCloseTop'));
  await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close()));
  await setup('gravitationalSort');await page.evaluate(()=>stripTest.pause());
  await show('btnPenroseCrystal');
  const original=await slots();
  assert(await page.locator('#btnOctagonalCrystal').isVisible());
  assert(await page.locator('#btnPinwheelTiles').isVisible());
  await features();assert(!await flag.isChecked());await flag.check();await closeTech();
  assert(await page.locator('#btnOctagonalCrystal').isHidden());
  assert(await page.locator('#btnPinwheelTiles').isHidden());
  assert(await page.locator('#btnTangentCircles').isVisible());
  assert(await page.locator('#btnVoronoiCells').isVisible());
  assert.deepEqual(await slots(),original);
  assert.equal(await icon(),'crystal');
  await page.evaluate(()=>stripTest.map());
  assert.match(await page.locator('[data-drawer-evolution=crystal]').getAttribute('aria-label'),/Tessellations/);
  await page.keyboard.press('Escape');
  for(const expected of ['crystal','octagonal','pinwheel-map']){
   await tap(button);assert.equal(await icon(),expected);assert.equal(await mode(),expected);
  }
  await tap(button);assert.equal((await state()).active,null);assert.equal(await icon(),'crystal');
  await tap(button);await tap(button);await hold('btnPenroseCrystal',700);
  assert.equal(await mode(),'crystal','hold resets to the first mode');
  await setup('gravitationalSort');await show('btnPenroseCrystal');
  const before=await state();
  if(mouse){
   await button.click({button:'right'});assert.equal(await icon(),'octagonal');
   assert.deepEqual((await state()).logs,before.logs);
  }
  await hold('btnPenroseCrystal',700);
  assert.deepEqual(await strip.locator('button').evaluateAll(buttons=>buttons.map(button=>button.dataset.mode)),
   mouse?['octagonal','crystal','pinwheel-map']:['crystal','octagonal','pinwheel-map']);
  await tap(strip.locator('[data-mode="pinwheel-map"]'));await strip.waitFor({state:'hidden'});
  assert.deepEqual((await state()).logs,before.logs);
  await tap(button);assert.equal(await mode(),'pinwheel-map');
  assert((await state()).playing);
  await tap(button);assert.equal(await mode(),'crystal');
  await tap(button);assert.equal(await mode(),'octagonal');
  await features();await flag.uncheck();await closeTech();
  assert((await state()).playing);
  assert.equal((await state()).active,'octagonal');
  assert(await page.locator('#btnOctagonalCrystal').isVisible());
  assert.deepEqual(await slots(),original);
  await features();await flag.check();await closeTech();
  assert((await state()).playing);
  assert.equal(await mode(),'octagonal');assert.equal(await icon(),'octagonal');
  await switches();await page.locator('#simulationStripAutoplayToggle').check();await closeTech();
  await setup('gravitationalSort');await show('btnPenroseCrystal');
  await hold('btnPenroseCrystal',700);
  await tap(strip.locator('[data-mode="octagonal"]'));await strip.waitFor({state:'hidden'});
  assert.equal(await mode(),'octagonal');assert((await state()).playing);
  await page.waitForFunction(()=>stripTest.state().gen>=4);
  await page.evaluate(()=>stripTest.pause());
  const box=await button.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  if(mouse){
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-84,{steps:6});await page.mouse.up();
  }else{
   const cdp=await context.newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   for(let step=1;step<=6;step++) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-step*14}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await cdp.detach();
  }
  await page.locator('#fibonacciTuningDialog').waitFor({state:'visible'});
  await page.keyboard.press('Escape');
  const recorded=await state();
  const recipe=await page.evaluate(()=>stripTest.recipe());
  await features();await flag.uncheck();await closeTech();
  await page.locator('#projectFileInput').setInputFiles({name:'tessellations.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});
  await page.waitForFunction(()=>stripTest.state().loaded);
  await page.locator('#btnMacroPlay').click();
  await page.waitForFunction(()=>!stripTest.state().loaded);
  assert.deepEqual((await state()).tiles,recorded.tiles,'a combined recipe replays with the controls separate');
  assert.deepEqual(errors,[]);
  console.log(mouse?'mouse':'touch','Tessellations visibility, cycle, preparation, handoff and live switch passed');
  await context.close();continue;
 }
 await switches();assert.equal(await page.locator('#prepareStripTouchToggle,#prepareStripMouseToggle').count(),0,'retired switches are absent');
 assert.equal(await page.locator('#simulationStripAutoplayToggle').isChecked(),false,'factory autoplay Off');
 await page.locator('#btnTechnicianCloseTop').click();
 await setup('gravitationalSort');await show('btnFibonacci');
 const beforePrepare=await state();await hold('btnFibonacci',650);
 const prepared=await strip.locator('button').last().getAttribute('data-mode');
 await tap(strip.locator('button').last());await strip.waitFor({state:'hidden'});
 const afterPrepare=await state();assert.equal(afterPrepare.active,beforePrepare.active);assert(afterPrepare.playing);assert(afterPrepare.gen>beforePrepare.gen);
 assert.deepEqual(afterPrepare.logs,beforePrepare.logs);assert.equal(afterPrepare.history,beforePrepare.history);assert.equal(afterPrepare.future,beforePrepare.future);
 assert.equal(await page.evaluate(()=>stripTest.preview('fibonacci')),prepared,'Off only prepares mode');
 assert(!(await page.locator('#btnFibonacci').evaluate(e=>e.classList.contains('simulation-active'))));
 await tap(page.locator('#btnFibonacci'));assert.equal((await state()).mode,prepared,'ordinary tap activates prepared mode');
 await switches();await page.locator('#simulationStripAutoplayToggle').setChecked(true);
 await tap(page.locator('#btnConfigureProfiles'));
 await page.locator('[data-profile-choice="1"]').click();await page.waitForTimeout(250);
 assert.equal(await page.locator('#simulationStripAutoplayToggle').isChecked(),false,'profile two stays Off');
 await page.locator('[data-profile-choice="0"]').click();await page.waitForTimeout(250);
 assert.equal(await page.locator('#simulationStripAutoplayToggle').isChecked(),true,'profile one retains On');
 await page.locator('#btnTechnicianCloseTop').click();
 await page.reload();await page.waitForFunction(()=>window.stripTest?.ready);await switches();assert.equal(await page.locator('#prepareStripTouchToggle,#prepareStripMouseToggle').count(),0);assert.equal(await page.locator('#simulationStripAutoplayToggle').isChecked(),true,'profile autoplay survives reopening');await page.locator('#btnTechnicianCloseTop').click();
 const cases=[['fibonacci','btnFibonacci'],['magnet','btnMagnetModes'],['brightnessEvo','btnBrightnessEvo'],['gravitationalSort','btnGravitationalSort'],['cymatics','btnCymatics'],['gameOfLife','btnGameOfLife'],['sandpile','btnSandpile'],['spiral','btnSpiral'],['ink','btnInk'],['network','btnNetwork'],['erosion','btnErosion'],['islands','btnIslands'],['dla','btnDla'],['contour','btnContour'],['nudgeBrighter','btnNudgeBrighter']];
 for(const [sim,id] of (process.env.STRIP_LAYOUT_ONLY ? cases.slice(0,1) : cases)){
  await setup(sim==='gravitationalSort'?'turing':'gravitationalSort');await show(id);
  const before=await state(),modes=await page.evaluate(sim=>stripTest.modes(sim),sim);
  await hold(id);assert(await strip.isVisible(),sim);assert.equal(await strip.locator('button').count(),modes.length);
  assert.equal(await page.evaluate(sim=>stripTest.preview(sim)??null,sim),null,'opening does not prepare or reset');
  const after=await state();assert(after.playing);assert.equal(after.active,before.active);assert(after.gen>before.gen);assert.deepEqual(after.logs,before.logs);assert.equal(after.history,before.history);assert.equal(after.future,before.future);
  const bounds=await strip.boundingBox(),board=await page.locator('#boardCanvas').boundingBox();assert(bounds.y>=board.y+board.height,sim+' leaves board clear');assert(bounds.x>=0&&bounds.x+bounds.width<=width,sim+' fits viewport');assert(bounds.height<=48);
  if(sim==='fibonacci'){await strip.waitFor({state:'visible'});await page.screenshot({path:'/tmp/evolution-prepare-strip/'+width+'.png'});}
  assert.equal(await strip.locator('button').first().getAttribute('data-mode'),String(modes[0]),'current button mode is first');assert.equal(await strip.locator('[aria-pressed=true]').count(),0,'no extra selected decoration');
  assert.equal(await page.locator('[data-strip="evolutionPrepareStrip"]').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0.6)');
  const mode=modes.at(-1);await tap(strip.locator('button').last());
  if(sim==='fibonacci'){
   await page.evaluate(()=>{for(const e of [document.getElementById('evolutionPrepareStrip'),document.querySelector('[data-strip="evolutionPrepareStrip"]')])for(const a of e.getAnimations()){a.pause();a.currentTime=90;}});
   assert.equal(await strip.getAttribute('data-phase'),'closing');assert(await strip.isVisible());assert(await strip.evaluate(e=>e.inert));assert.equal(await strip.locator('button').count(),modes.length,'content remains through fade-out');
   const opacity=await strip.evaluate(e=>Number(getComputedStyle(e).opacity));assert(opacity>0&&opacity<1);
   await strip.locator('button').first().evaluate(e=>e.click());assert.equal((await state()).mode,mode,'repeated activation cannot switch again while closing');
   await page.evaluate(()=>{for(const e of [document.getElementById('evolutionPrepareStrip'),document.querySelector('[data-strip="evolutionPrepareStrip"]')])for(const a of e.getAnimations())a.play();});
  }
  await strip.waitFor({state:'hidden'});assert.equal(await page.evaluate(sim=>stripTest.preview(sim)??null,sim),null,'activated selection is consumed');
  const active=await state();assert(active.playing);assert.equal(active.mode,mode,sim+' starts chosen mode immediately');assert(await page.locator('#'+id).evaluate(e=>e.classList.contains('simulation-active')));
  assert.equal(active.logs.filter(l=>l.includes('PAUSE')).length,before.logs.filter(l=>l.includes('PAUSE')).length+1,'old run closes exactly once');
  assert.equal(active.logs.filter(l=>l.includes('PLAY')&&!l.includes('REPLAY')).length,before.logs.filter(l=>l.includes('PLAY')&&!l.includes('REPLAY')).length+1,'new run starts exactly once');
  if(sim==='fibonacci'){
   await page.waitForFunction(()=>stripTest.state().gen>=2);await page.evaluate(()=>stripTest.pause());
   const drawn=await state();await tap(page.locator('#btnUndo'));await tap(page.locator('#btnRedo'));assert.deepEqual((await state()).tiles,drawn.tiles,'Undo/Redo retain the prepared run');
   const expected=await state(),recipe=await page.evaluate(()=>stripTest.recipe());
   await page.locator('#projectFileInput').setInputFiles({name:'prepared-mode.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});await page.waitForFunction(()=>stripTest.state().loaded);await page.locator('#btnMacroPlay').click();await page.waitForFunction(()=>!stripTest.state().loaded);
   const replayed=await state();assert.deepEqual(replayed.tiles,expected.tiles);assert.deepEqual(replayed.project.fibonacciState,expected.project.fibonacciState);
  }
 }
 await setup('gravitationalSort');await show('btnFibonacci');
 await page.locator('#btnFibonacci').evaluate(e=>e.dispatchEvent(new PointerEvent('contextmenu',{button:2,pointerType:'mouse',bubbles:true,cancelable:true})));
 const preparedMode=await page.evaluate(()=>stripTest.preview('fibonacci'));assert(preparedMode);
 await hold('btnFibonacci',650);assert.equal(await strip.locator('button').first().getAttribute('data-mode'),preparedMode);
 const cycle=await page.evaluate(()=>stripTest.modes('fibonacci'));
 assert.deepEqual(await strip.locator('button').evaluateAll(nodes=>nodes.map(n=>n.dataset.mode)),[preparedMode,...cycle.filter(m=>m!==preparedMode)],'remaining entries retain cycle order');
 await tap(strip.locator('button').first());await strip.waitFor({state:'hidden'});assert.equal((await state()).mode,preparedMode,'first entry activates displayed mode too');assert((await state()).playing);
 // Dismissal does not consume the run, and Pause closes an open strip.
 await setup('gravitationalSort');await show('btnFibonacci');await hold('btnFibonacci',650);const anchor=await page.locator('#btnFibonacci').boundingBox();if(mouse)await page.mouse.click(anchor.x+anchor.width/2,anchor.y+anchor.height/2);else await page.touchscreen.tap(anchor.x+anchor.width/2,anchor.y+anchor.height/2);await strip.waitFor({state:'hidden'});assert((await state()).playing);
 await hold('btnFibonacci',650);await page.evaluate(()=>stripTest.pause());await strip.waitFor({state:'hidden'});
 // A paused hold retains the old reset behavior and does not open the strip.
 await hold('btnFibonacci',650);await strip.waitFor({state:'hidden'});
 if(process.env.STRIP_LAYOUT_ONLY){
  await page.emulateMedia({reducedMotion:'reduce'});await setup('gravitationalSort');await show('btnFibonacci');await hold('btnFibonacci',650);
  assert.equal(await strip.getAttribute('data-phase'),'open');assert.equal(await strip.evaluate(e=>e.getAnimations().length),0);
  await tap(strip.locator('button').first());assert(!(await strip.isVisible()),'reduced motion closes immediately');assert((await state()).playing);
 }
 assert.deepEqual(errors,[]);console.log(width+': '+(process.env.STRIP_LAYOUT_ONLY?'short-screen Fibonacci':'all cycles')+', native holds, clear board, current-first strip, immediate handoff, Undo/Redo, replay and dismissal passed');
 await context.close();
}} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
