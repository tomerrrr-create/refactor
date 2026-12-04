// Real Chromium touch holds: preparation leaves the live run and recipe untouched.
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
 recipe:async()=>await createArtRecipeFile().text(),tech:()=>modals.openTechnicianMenu()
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
 const switchId = mouse ? '#prepareStripMouseToggle' : '#prepareStripTouchToggle';
 async function switches(){await page.evaluate(()=>stripTest.pause());await page.evaluate(()=>stripTest.tech());await page.locator('#btnConfigureAbTest').click();}
 await switches();assert.equal(await page.locator('#prepareStripTouchToggle').isChecked(),true);assert.equal(await page.locator('#prepareStripMouseToggle').isChecked(),false);
 await page.locator(switchId).setChecked(false);await page.locator('#btnTechnicianCloseTop').click();
 await setup('gravitationalSort');await show('btnFibonacci');await hold('btnFibonacci',650);assert(!(await strip.isVisible()),'Off retains the old hold without a strip');
 await switches();await page.locator(switchId).setChecked(true);await page.locator('#btnTechnicianCloseTop').click();
 await page.reload();await page.waitForFunction(()=>window.stripTest?.ready);await switches();assert.equal(await page.locator(switchId).isChecked(),true,'switch persists after reopening');await page.locator('#btnTechnicianCloseTop').click();
 const cases=[['fibonacci','btnFibonacci'],['magnet','btnMagnetModes'],['brightnessEvo','btnBrightnessEvo'],['gravitationalSort','btnGravitationalSort'],['cymatics','btnCymatics'],['gameOfLife','btnGameOfLife'],['sandpile','btnSandpile'],['spiral','btnSpiral'],['ink','btnInk'],['network','btnNetwork'],['erosion','btnErosion'],['islands','btnIslands'],['dla','btnDla'],['contour','btnContour'],['nudgeBrighter','btnNudgeBrighter']];
 for(const [sim,id] of (process.env.STRIP_LAYOUT_ONLY ? cases.slice(0,1) : cases)){
  await setup(sim==='gravitationalSort'?'turing':'gravitationalSort');await show(id);
  const before=await state(),modes=await page.evaluate(sim=>stripTest.modes(sim),sim);
  await hold(id);assert(await strip.isVisible(),sim);assert.equal(await strip.locator('button').count(),modes.length-1);
  assert.equal(await page.evaluate(sim=>stripTest.preview(sim)??null,sim),null,'opening does not prepare or reset');
  const after=await state();assert(after.playing);assert.equal(after.active,before.active);assert(after.gen>before.gen);assert.deepEqual(after.logs,before.logs);assert.equal(after.history,before.history);assert.equal(after.future,before.future);
  const bounds=await strip.boundingBox(),board=await page.locator('#boardCanvas').boundingBox();assert(bounds.y>=board.y+board.height,sim+' leaves board clear');assert(bounds.x>=0&&bounds.x+bounds.width<=width,sim+' fits viewport');assert(bounds.height<=48);
  if(sim==='fibonacci'){await strip.waitFor({state:'visible'});await page.screenshot({path:'/tmp/evolution-prepare-strip/'+width+'.png'});}
  assert.equal(await strip.locator('button[data-mode="'+modes[0]+'"]').count(),0,'current mode is omitted');
  assert((await page.locator('.evolution-prepare-shade').evaluate(e=>getComputedStyle(e).backgroundImage)).includes('rgba(0, 0, 0, 0.6)'));
  assert(await page.locator('#'+id).evaluate(button=>{const shade=document.querySelector('.evolution-prepare-shade'),b=button.getBoundingClientRect(),s=shade.getBoundingClientRect(),css=getComputedStyle(shade);return Math.abs(parseFloat(css.getPropertyValue('--source-left'))-(b.left-s.left))<1&&Math.abs(parseFloat(css.getPropertyValue('--source-right'))-(b.right-s.left))<1&&document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)===shade;}),'source stays inside the visual hole, with dismissal contact intercepted');
  const mode=modes.at(-1);await tap(strip.locator('button').last());
  if(sim==='fibonacci'){
   await page.evaluate(()=>{for(const e of [document.getElementById('evolutionPrepareStrip'),document.querySelector('.evolution-prepare-shade')])for(const a of e.getAnimations()){a.pause();a.currentTime=90;}});
   assert.equal(await strip.getAttribute('data-phase'),'closing');assert(await strip.isVisible());assert(await strip.evaluate(e=>e.inert));assert.equal(await strip.locator('button').count(),modes.length-1,'content remains through fade-out');
   const opacity=await strip.evaluate(e=>Number(getComputedStyle(e).opacity));assert(opacity>0&&opacity<1);
   await strip.locator('button').first().evaluate(e=>e.click());assert.equal(await page.evaluate(sim=>stripTest.preview(sim),sim),mode,'repeated activation cannot prepare another mode while closing');
   await page.evaluate(()=>{for(const e of [document.getElementById('evolutionPrepareStrip'),document.querySelector('.evolution-prepare-shade')])for(const a of e.getAnimations())a.play();});
  }
  await strip.waitFor({state:'hidden'});assert.equal(await page.evaluate(sim=>stripTest.preview(sim),sim),mode);
  const prepared=await state();assert.equal(prepared.active,before.active);assert.deepEqual(prepared.logs,before.logs);assert(!await page.locator('#'+id).evaluate(e=>e.classList.contains('simulation-active')));
  await tap(page.locator('#'+id));const active=await state();assert(active.playing);assert.equal(active.mode,mode,sim+' starts prepared mode');
  if(sim==='fibonacci'){
   await page.waitForFunction(()=>stripTest.state().gen>=2);await page.evaluate(()=>stripTest.pause());
   const drawn=await state();await tap(page.locator('#btnUndo'));await tap(page.locator('#btnRedo'));assert.deepEqual((await state()).tiles,drawn.tiles,'Undo/Redo retain the prepared run');
   const expected=await state(),recipe=await page.evaluate(()=>stripTest.recipe());
   await page.locator('#projectFileInput').setInputFiles({name:'prepared-mode.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});await page.waitForFunction(()=>stripTest.state().loaded);await page.locator('#btnMacroPlay').click();await page.waitForFunction(()=>!stripTest.state().loaded);
   const replayed=await state();assert.deepEqual(replayed.tiles,expected.tiles);assert.deepEqual(replayed.project.fibonacciState,expected.project.fibonacciState);
  }
 }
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
 assert.deepEqual(errors,[]);console.log(width+': '+(process.env.STRIP_LAYOUT_ONLY?'short-screen Fibonacci':'all cycles')+', native holds, clear board, live preparation, handoff, Undo/Redo, replay and dismissal passed');
 await context.close();
}} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
