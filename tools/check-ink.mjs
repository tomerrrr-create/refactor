// Native controls/painting plus Ink checkpoints, settings, history and recipe replay.
import {readFile,mkdir} from 'node:fs/promises';import {createServer} from 'node:http';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright'),root=fileURLToPath(new URL('../dist/',import.meta.url));
const artifacts='/tmp/ink-check';await mkdir(artifacts,{recursive:true});
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(await readFile(path.join(root,file)));}catch{res.writeHead(404);res.end();}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:900},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});await context.addInitScript(()=>{if(!localStorage.getItem('colorGridExperimentalSimulationsV1'))localStorage.setItem('colorGridExperimentalSimulationsV1',JSON.stringify({ink:true,oil:true,network:true}));});await context.addInitScript(lang=>localStorage.setItem('userLanguage',lang),touch?'he':'en');
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 let source=await readFile(path.join(root,'js/app.js'),'utf8');source=source.replace('      initializeApp();',`window.inkTest={
 setup:(size=61)=>{stopMacro();pauseLife();resetArmedState();activePaletteIndex=C.PALETTES.findIndex(p=>p.originalName==='Autumn into Winter 264');if(activePaletteIndex<0)activePaletteIndex=0;currentSortMethod='luminance';C.PALETTES.forEach(p=>p.colors=sortColorsArray(p.originalColors,currentSortMethod));n=size;restoreSeparatorWidth(0);initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{const x=i%n,y=Math.floor(i/n),inside=(x-n*.4)**2+(y-n*.5)**2<n*n*.055;t.k=t.v=inside?Math.floor(paletteLen()*.6)+i%Math.max(1,Math.floor(paletteLen()*.35)):0;t.isGold=i===0;});brushSize=3;brushShape='diamond';symmetryMode='off';selectedColorIndex=paletteLen()-1;selectedColor=palette().at(-1);setBrushMode(true,true);history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;nextHistoryActionId=1;logCurrentStateAsInit();isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');dom.btnStepForward.classList.remove('control-hidden');renderToScreen(null);},
 open:()=>inkSettingsUI.open(),tech:()=>modals.openTechnicianMenu(),project:getCurrentState,restore:applyState,sort:applySortMethod,resize:resizeBoard,
 state:()=>({armed:armedSimulation,chiSources:getChiFlowRecordingRules().cycleSources,rules:{...getInkRules()},personal:{...inkRules},runtime:inkState?restoreInkState(inkState):null,playing:isLifePlaying,loaded:isMacroLoaded,gen:currentGenerationCount,tiles:boardState.map(t=>({k:t.k,v:t.v,isGold:!!t.isGold})),logs:[...artRecipeLog],settings:getWorkspaceSettings()}),
 replay:text=>{pauseLife();macroQueue=parseMacroText(text);currentMacroStep=0;pendingMacroPalette=null;isMacroLoaded=true;playMacro();},done:()=>!isMacroPlaying&&!isLifePlaying&&!isMacroLoaded,
 stepMany:count=>{for(let i=0;i<count;i++){boardState=runInkEvolution({n,currentBoardState:boardState,currentPalette:palette()});}renderToScreen(null);}
 };initializeApp().then(()=>inkTest.ready=true);`);for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
 await page.route(base+'/js/app.js',r=>r.fulfill({contentType:'text/javascript',body:source}));
 const boot=async reload=>{await(reload?page.reload():page.goto(base));await page.waitForFunction(()=>window.inkTest?.ready);await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));};
 const state=()=>page.evaluate(()=>inkTest.state()),tap=async s=>touch?page.locator(s).tap():page.locator(s).click();
 const reveal=async id=>{
  const button=page.locator(id);
  for (let pageIndex=0;pageIndex<3 && await button.isHidden();pageIndex++) {
   await tap('#btnEvolutionDrawerInternal');
   await page.waitForTimeout(350);
  }
  assert(await button.isVisible(),id+' is present in the drawer');
 };
 const glyph=()=>page.locator('#btnColorVortices svg:visible').getAttribute('data-color-vortices-icon');
 const selectFlow=async()=>{await reveal('#btnColorVortices');await tap('#btnColorVortices');assert.equal((await state()).armed,'ink');};
 const setInkValue=(field,value)=>page.locator('#ink-'+field).evaluate((input,next)=>{
  input.value=next;
  input.dispatchEvent(new Event('input',{bubbles:true}));
 },value);
 const open=async()=>{await page.evaluate(()=>inkTest.open());await page.locator('#inkSettingsDialog').waitFor({state:'visible'});await page.waitForTimeout(240);};
 const replay=async text=>{await page.evaluate(text=>inkTest.replay(text),text);await page.waitForFunction(()=>inkTest.done(),null,{timeout:20000});return state();};
 await boot(false);await page.evaluate(()=>inkTest.setup());
 await reveal('#btnSandpile');await tap('#btnSandpile');
 assert.equal((await state()).armed,'sandpile');
 assert.deepEqual((await state()).chiSources,['Nova','Harmony','Ripples']);
 await page.evaluate(()=>inkTest.setup());
 await reveal('#btnInk');
 await tap('#btnInk');
 assert.equal((await state()).armed,'gravitationalSort');
 await tap('#btnInk');
 assert.notEqual((await state()).armed,'ink');
 await page.evaluate(()=>inkTest.setup());
 await selectFlow();
 assert.equal(await page.locator('#btnColorVortices').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('#btnInk').getAttribute('aria-pressed'),'false');
 assert.equal(await glyph(),'whirlpools');
 assert.deepEqual((await state()).rules,{flow:75,swirl:100,viscosity:15});
 await tap('#btnColorVortices');assert.equal(await glyph(),'balanced');assert.deepEqual((await state()).rules,{flow:65,swirl:65,viscosity:25});
 await tap('#btnColorVortices');assert.equal(await glyph(),'thick');assert.deepEqual((await state()).rules,{flow:55,swirl:55,viscosity:100});
 await tap('#btnColorVortices');assert.equal((await state()).armed,null);
 await selectFlow();
 await open();
 assert.deepEqual(await page.locator('#inkSettingsDialog [data-preset]').evaluateAll(buttons=>buttons.map(button=>button.dataset.preset)),['balanced','gentle','whirlpools','rising','thick']);
 await page.locator('#inkSettingsDialog [data-cancel]').click();
 await tap('#btnPlayPauseLife');
 await page.waitForFunction(()=>inkTest.state().gen>=5);
 const runningFrame=(await state()).runtime.frame;
 for(const flow of [65,55,75]){
  await tap('#btnColorVortices');
  const current=await state();
  assert.equal(current.rules.flow,flow);
  assert(current.playing);
  assert(current.runtime.frame>=runningFrame);
 }
 await tap('#btnPlayPauseLife');
 const cycled=await state(),cycledReplay=await replay(cycled.logs.join('\n'));
 assert.deepEqual(cycledReplay.tiles,cycled.tiles);
 assert.deepEqual(cycledReplay.runtime,cycled.runtime);
 await page.evaluate(()=>inkTest.setup());
 await selectFlow();
 await reveal('#btnDla');await tap('#btnDla');await tap('#btnPlayPauseLife');
 await reveal('#btnColorVortices');
 const vortexBounds=await page.locator('#btnColorVortices').boundingBox();
 const point={x:vortexBounds.x+vortexBounds.width/2,y:vortexBounds.y+vortexBounds.height/2};
 if(touch){
  const session=await context.newCDPSession(page);
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  await page.waitForTimeout(700);
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await session.detach();
 }else{
  await page.mouse.move(point.x,point.y);await page.mouse.down();
  await page.waitForTimeout(700);await page.mouse.up();
 }
 const strip=page.locator('#evolutionPrepareStrip');
 await strip.waitFor({state:'visible'});
 assert.deepEqual(await strip.locator('button svg').evaluateAll(icons=>icons.map(icon=>icon.dataset.colorVorticesIcon)),['whirlpools','balanced','thick']);
 await tap('#evolutionPrepareStrip [data-mode="balanced"]');
 await strip.waitFor({state:'hidden'});
 assert.equal(await glyph(),'balanced');
 assert.equal((await state()).armed,'dla');
 await tap('#btnColorVortices');
 assert.equal(await glyph(),'balanced');
 assert.equal((await state()).rules.flow,65);
 assert((await state()).playing);
 if(process.env.INK_CYCLE_ONLY){
  assert.deepEqual(errors,[]);
  console.log('PASS Color Vortices cycle, preparation and Chi Flow default',touch);
  await context.close();continue;
 }
 await tap('#btnPlayPauseLife');
 await tap('#btnColorVortices');await tap('#btnColorVortices');
 await page.evaluate(()=>inkTest.setup());
 await selectFlow();
 const before=await state();await tap('#btnStepForward');const stepped=await state();assert.equal(stepped.runtime.frame,1);await tap('#btnUndo');assert.deepEqual((await state()).tiles,before.tiles);assert.equal((await state()).runtime.frame,0);await tap('#btnRedo');assert.deepEqual((await state()).runtime,stepped.runtime);
 const firstRecipe=(await state()).logs.join('\n');const firstPlayed=await replay(firstRecipe);assert.deepEqual(firstPlayed.tiles,stepped.tiles);assert.deepEqual(firstPlayed.runtime,stepped.runtime);
 await open();await setInkValue('flow',80);await page.locator('#inkSettingsDialog [data-cancel]').click();assert.equal((await state()).personal.flow,75);
 await tap('#btnPlayPauseLife');await page.waitForFunction(()=>inkTest.state().gen>=15);
 const rect=await page.locator('#boardCanvas').boundingBox(),a={x:rect.x+rect.width*.3,y:rect.y+rect.height*.4},b={x:rect.x+rect.width*.65,y:rect.y+rect.height*.55};
 if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*i/6,y:a.y+(b.y-a.y)*i/6}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}else{await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:6});await page.mouse.up();}
 await tap('#btnCycleSort');await open();await setInkValue('flow',80);await setInkValue('swirl',75);await page.locator('#inkSettingsDialog [type=submit]').click();assert((await state()).playing);assert.equal((await state()).personal.flow,80);await page.waitForTimeout(120);await tap('#btnPlayPauseLife');const live=await state();assert(live.logs.some(line=>line.includes('DRAW_STROKE')));assert(live.logs.some(line=>line.includes('SIMULATION_RULES')&&line.includes('"flow":80')));
 const liveRecipe=live.logs.join('\n');await tap('#btnUndo');await tap('#btnRedo');assert.deepEqual((await state()).tiles,live.tiles);assert.deepEqual((await state()).runtime,live.runtime);const recipe=(await state()).logs.join('\n');const played=await replay(recipe);assert.deepEqual(played.tiles,live.tiles);assert.deepEqual(played.runtime,live.runtime);
 assert.deepEqual((await replay(liveRecipe)).tiles,live.tiles,'unresolved live replay is exact too');
 const project=await page.evaluate(()=>inkTest.project());await tap('#btnStepForward');await page.evaluate(p=>inkTest.restore(p),JSON.parse(JSON.stringify(project)));assert.deepEqual((await state()).runtime,project.inkState.state);assert.deepEqual((await state()).tiles,live.tiles);
 await page.evaluate(()=>inkTest.setup());await selectFlow();await tap('#btnStepForward');await reveal('#btnDla');await tap('#btnDla');
 assert.equal((await state()).armed,'dla');await selectFlow();assert.equal((await state()).runtime.frame,0);
 const mixed=await state();const mixedPlayed=await replay(mixed.logs.join('\n'));assert.deepEqual(mixedPlayed.tiles,mixed.tiles);assert.deepEqual(mixedPlayed.runtime,mixed.runtime);
 await open();await page.screenshot({path:path.join(artifacts,touch?'touch-settings.png':'desktop-settings.png')});await page.locator('#inkSettingsDialog [data-cancel]').click();
 // Visual sample begins with the user's existing pigments, rather than a generated object.
 await page.evaluate(()=>{inkTest.setup(149);});await selectFlow();await page.screenshot({path:path.join(artifacts,touch?'touch-before.png':'desktop-before.png')});await page.evaluate(()=>inkTest.stepMany(240));await page.screenshot({path:path.join(artifacts,touch?'touch-after.png':'desktop-after.png')});
 await page.evaluate(()=>{inkTest.setup();});await selectFlow();await page.evaluate(()=>inkTest.resize(59));await tap('#btnStepForward');assert.equal((await state()).runtime.n,59);const resized=await state();const resizedPlayed=await replay(resized.logs.join('\n'));assert.deepEqual(resizedPlayed.tiles,resized.tiles);assert.deepEqual(resizedPlayed.runtime,resized.runtime);
 await open();await setInkValue('flow',80);await page.locator('#inkSettingsDialog [type=submit]').click();await page.evaluate(()=>inkTest.tech());if(await page.locator('#profileControls').isHidden())await page.locator('#btnConfigureProfiles').click();if(!(await page.locator('#profileActions').isVisible()))await tap('[data-profile-dot="0"]');await tap('#btnProfileSave');await boot(true);assert.equal((await state()).personal.flow,80);
 assert.deepEqual(errors,[]);console.log('PASS',JSON.stringify({touch,button:true,settings:true,nativePainting:true,sorting:true,undoRedo:true,macro:true,project:true,profile:true}));await context.close();
}}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
