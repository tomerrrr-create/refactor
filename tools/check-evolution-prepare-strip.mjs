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
try { for (const width of (process.env.STRIP_LAYOUT_ONLY ? [375] : [390,320])) {
 const context=await browser.newContext({viewport:{width,height:process.env.STRIP_LAYOUT_ONLY ? 667 : 844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await context.addInitScript(()=>{localStorage.setItem('userLanguage','en');localStorage.setItem('colorGridOpeningChoice','false');localStorage.setItem('colorGridExperimentalSimulationsV1',JSON.stringify({spiral:true,fibonacci:true}));});
 const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.stripTest?.ready);
 const state=()=>page.evaluate(()=>stripTest.state());
 const setup=engine=>page.evaluate(engine=>stripTest.setup(engine),engine);
 const strip=page.locator('#evolutionPrepareStrip');
 async function show(id){for(let i=0;i<3;i++){if(await page.locator('#'+id).isVisible())return;await page.locator('#btnEvolutionDrawerInternal').tap();}assert.fail('Not visible '+id);}
 async function hold(id,ms=1350){const box=await page.locator('#'+id).boundingBox();const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});await new Promise(resolve=>setTimeout(resolve,ms));await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
 const cases=[['fibonacci','btnFibonacci'],['magnet','btnMagnetModes'],['brightnessEvo','btnBrightnessEvo'],['gravitationalSort','btnGravitationalSort'],['cymatics','btnCymatics'],['gameOfLife','btnGameOfLife'],['sandpile','btnSandpile'],['spiral','btnSpiral'],['ink','btnInk'],['network','btnNetwork'],['erosion','btnErosion'],['islands','btnIslands'],['dla','btnDla'],['contour','btnContour'],['nudgeBrighter','btnNudgeBrighter']];
 for(const [sim,id] of (process.env.STRIP_LAYOUT_ONLY ? cases.slice(0,1) : cases)){
  await setup(sim==='gravitationalSort'?'turing':'gravitationalSort');await show(id);
  const before=await state(),modes=await page.evaluate(sim=>stripTest.modes(sim),sim);
  await hold(id);assert(await strip.isVisible(),sim);assert.equal(await strip.locator('button').count(),modes.length);
  assert.equal(await page.evaluate(sim=>stripTest.preview(sim)??null,sim),null,'opening does not prepare or reset');
  const after=await state();assert(after.playing);assert.equal(after.active,before.active);assert(after.gen>before.gen);assert.deepEqual(after.logs,before.logs);assert.equal(after.history,before.history);assert.equal(after.future,before.future);
  const bounds=await strip.boundingBox(),board=await page.locator('#boardCanvas').boundingBox();assert(bounds.y>=board.y+board.height,sim+' leaves board clear');assert(bounds.x>=0&&bounds.x+bounds.width<=width,sim+' fits viewport');assert(bounds.height<=48);
  if(sim==='fibonacci'){await page.screenshot({path:'/tmp/evolution-prepare-strip/'+width+'.png'});}
  const mode=modes.at(-1);await strip.locator('button').last().tap();assert(!(await strip.isVisible()));assert.equal(await page.evaluate(sim=>stripTest.preview(sim),sim),mode);
  const prepared=await state();assert.equal(prepared.active,before.active);assert.deepEqual(prepared.logs,before.logs);assert(!await page.locator('#'+id).evaluate(e=>e.classList.contains('simulation-active')));
  await page.locator('#'+id).tap();const active=await state();assert(active.playing);assert.equal(active.mode,mode,sim+' starts prepared mode');
  if(sim==='fibonacci'){
   await page.waitForFunction(()=>stripTest.state().gen>=2);await page.evaluate(()=>stripTest.pause());
   const drawn=await state();await page.locator('#btnUndo').tap();await page.locator('#btnRedo').tap();assert.deepEqual((await state()).tiles,drawn.tiles,'Undo/Redo retain the prepared run');
   const expected=await state(),recipe=await page.evaluate(()=>stripTest.recipe());
   await page.locator('#projectFileInput').setInputFiles({name:'prepared-mode.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});await page.waitForFunction(()=>stripTest.state().loaded);await page.locator('#btnMacroPlay').click();await page.waitForFunction(()=>!stripTest.state().loaded);
   const replayed=await state();assert.deepEqual(replayed.tiles,expected.tiles);assert.deepEqual(replayed.project.fibonacciState,expected.project.fibonacciState);
  }
 }
 // Dismissal does not consume the run, and Pause closes an open strip.
 await setup('gravitationalSort');await show('btnFibonacci');await hold('btnFibonacci',650);await page.locator('.evolution-prepare-shade').tap({position:{x:8,y:8}});assert(!(await strip.isVisible()));assert((await state()).playing);
 await hold('btnFibonacci',650);await page.evaluate(()=>stripTest.pause());await strip.waitFor({state:'hidden'});
 // A paused hold retains the old reset behavior and does not open the strip.
 await hold('btnFibonacci',650);assert(!(await strip.isVisible()));
 assert.deepEqual(errors,[]);console.log(width+': '+(process.env.STRIP_LAYOUT_ONLY?'short-screen Fibonacci':'all cycles')+', native holds, clear board, live preparation, handoff, Undo/Redo, replay and dismissal passed');
 await context.close();
}} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
