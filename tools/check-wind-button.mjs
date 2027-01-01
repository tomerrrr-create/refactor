// Dedicated Wind control: real mouse/touch gestures, history and recorded replay.
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));
function instrument(source){
 source=source.replace('function selectFibonacciMode(mode) {',`function selectFibonacciMode(mode) {
    if (window.windTest?.captureFibonacciCycle) {
        windTest.beforeFibonacciCycle=windTest.state();
        windTest.captureFibonacciCycle=false;
    }`);
 source=source.replace('      initializeApp();',`window.windTest={
 setup:(size=21)=>{pauseLife();setWindMode(false);resetArmedState();cycleMemory.clear();n=size;initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{t.k=t.v=i%paletteLen();t.isGold=false;});isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');updateSimulationUtilityControl();history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();renderToScreen(null);},
 state:()=>({wind:windMode,mode:windSettings.mode,settings:windSettings,board:boardState.map(t=>({k:t.k,isGold:t.isGold})),history:history.length,playing:isLifePlaying,gen:currentGenerationCount,armed:armedSimulation,macro:isMacroPlaying,logs:[...artRecipeLog]}),
 artwork:()=>boardState.map(({k,v,isGold})=>({k,v,isGold})),
 voronoi:(mode,playing=false)=>{
  togglePattern('voronoi');setWindMode(true);windSettings=selectWindMode(windSettings,mode);
  if(playing)togglePlayPauseLife();
 },
 voronoiSeeds:()=>armedSimulation==='fibonacci' ? [...getFibonacciState().map.seeds] : [],
 windBoundary:()=>windBefore?.tiles.map(tile=>tile.k)??null,
 redoBoard:()=>future.at(-1)?.after?.tiles.map(tile=>tile.k)??null,
 recipe:async()=>await createArtRecipeFile().text(),
 replay:text=>{pauseLife();setWindMode(false);macroQueue=parseMacroText(text);currentMacroStep=0;pendingMacroPalette=null;isMacroLoaded=true;playMacro();},
 restingTheme:()=>applySimulationTheme('blue'),
 openTechnicians:()=>modals.openTechnicianMenu(),
 selectBrushRank:rank=>{selectedColorIndex=rank;selectedColor=palette()[rank];isRainbowModeActive=false;updateColorPickerButtonUI();},
 previewBrush:(color,rainbow)=>{selectedColor=color;isRainbowModeActive=rainbow;updateColorPickerButtonUI();},
 remember:value=>{cycleMemory.setEnabled(value);refreshCycleIcons();},
 live:()=>{armSimulation('nudgeBrighter');togglePlayPauseLife();},pause:pauseLife
 };initializeApp().then(()=>windTest.ready=true);`);
 for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
 return source;
}
const source=instrument(await readFile(root+'js/app.js','utf8'));
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':'application/octet-stream');res.end(file==='js/app.js'?source:await readFile(root+file));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox'],headless:true});
const selectorOnly=process.env.BRUSH_WIND_SELECTOR_ONLY==='1';
const fibonacciOnly=process.env.WIND_FIBONACCI_HISTORY_ONLY==='1';
const useSelector=true;
const baselineRef=process.env.WIND_FIBONACCI_BASELINE;
const baselineSource=fibonacciOnly&&baselineRef
 ?instrument(execFileSync('git',['show',baselineRef+':js/app.js'],{encoding:'utf8',cwd:fileURLToPath(new URL('..',import.meta.url))})):null;
try{for(const lang of (selectorOnly?['en','he']:['en','he','ru','nl']).filter(lang=>!process.env.WIND_LANG||process.env.WIND_LANG===lang))for(const touch of [false,true]){
 const ctx=await browser.newContext({viewport:{width:touch?390:1280,height:touch?844:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
 await ctx.addInitScript(lang=>{
  localStorage.setItem('userLanguage',lang);
  localStorage.setItem('colorGridOpeningChoice','false');
  localStorage.setItem('colorGridBrushWindSlotSelector','false');
 },lang);
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded',timeout:30000});await page.waitForFunction(()=>window.windTest?.ready);await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await page.evaluate(()=>windTest.setup());
 const state=()=>page.evaluate(()=>windTest.state()),tap=async selector=>touch?page.locator(selector).tap():page.locator(selector).click();
 async function swipe(selector,dy){const r=await page.locator(selector).boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
 if(touch){const cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=5;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+dy*i/5}]});await page.waitForTimeout(25);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
 else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+dy,{steps:5});await page.mouse.up();}await page.waitForTimeout(80);}
 if(fibonacciOnly || (!selectorOnly&&lang==='en')) {
  const boardSize=Number(process.env.WIND_FIBONACCI_BOARD_SIZE??21);
  const windControl='#brushWindSelector';
  const fibonacci=page.locator('#btnFibonacci');
  const artwork=()=>page.evaluate(()=>windTest.artwork());
  const exportBoard=async()=>({board:await artwork(),text:await page.evaluate(()=>windTest.recipe())});
  const replayBoard=async({text},name)=>{
   await page.locator('#projectFileInput').setInputFiles({name,mimeType:'text/plain',buffer:Buffer.from(text)});
   await page.locator('#btnMacroPlay').waitFor({state:'visible'});
   await tap('#btnMacroPlay');
   await page.waitForFunction(()=>!windTest.state().macro && !document.getElementById('macroOverlay').classList.contains('active'),null,{timeout:20000});
   return artwork();
  };
  for(const settle of [false,true]) {
   await page.evaluate(size=>windTest.setup(size),boardSize);
   await page.emulateMedia({reducedMotion:settle?'reduce':'no-preference'});
   for(let i=0;i<3&&!await fibonacci.isVisible();i++)await tap('#btnEvolutionDrawerInternal');
   await tap('#btnFibonacci');
   await tap('#btnPlayPauseLife');
   await page.waitForFunction(()=>windTest.state().gen>=3);
   await tap(windControl);
   const {x,y,width,height}=await page.locator('#boardCanvas').boundingBox();
   if(touch)await page.touchscreen.tap(x+width*.43,y+height*.38);
   else await page.mouse.click(x+width*.43,y+height*.38);
   await page.waitForFunction(()=>windTest.state().logs.some(line=>line.includes(' WIND_WAVE -> ')));
   if(settle)await page.waitForFunction(()=>windTest.state().logs.some(line=>line.includes(' WIND_END -> ')));
   else await page.waitForTimeout(150);
   await page.evaluate(()=>{windTest.captureFibonacciCycle=true;});
   await tap('#btnFibonacci');
   const beforeCycle=await page.evaluate(()=>windTest.beforeFibonacciCycle);
   assert(beforeCycle.logs.some(line=>line.includes(' WIND_END -> ')),'the wave is committed before the mode changes');
   await tap('#btnFibonacci');
   await page.waitForFunction(generation=>windTest.state().gen>=generation+6,beforeCycle.gen);
   await tap('#btnUndo');
   assert.deepEqual((await state()).board,beforeCycle.board,'Undo keeps the Wind artwork made before cycling Fibonacci');
   const afterUndo=await exportBoard();
   const restored=await page.evaluate(()=>windTest.redoBoard());
   await tap('#btnUndo');
   assert.notDeepEqual((await state()).board,beforeCycle.board,'a second Undo removes the Wind segment');
   await tap('#btnRedo');
   assert.deepEqual((await state()).board,beforeCycle.board,'Redo restores the Wind artwork first');
   await tap('#btnRedo');
   assert.deepEqual((await state()).board.map(tile=>tile.k),restored,'the next Redo restores the later simulation segment');
   const afterRedo=await exportBoard();
   assert.deepEqual(await replayBoard(afterUndo,'wind-fibonacci-undo.txt'),afterUndo.board,'export after Undo replays the board with the ring');
   assert.deepEqual(await replayBoard(afterRedo,'wind-fibonacci-redo.txt'),afterRedo.board,'export after Redo replays the later board');
   await tap('#btnUndo');
   assert.deepEqual(await artwork(),afterUndo.board,'Undo after reload still returns to the ring');
  }
  if(baselineSource){
   await page.route('**/js/app.js',route=>route.fulfill({contentType:'text/javascript',body:baselineSource}));
   await page.reload({waitUntil:'domcontentloaded',timeout:30000});
   await page.waitForFunction(()=>window.windTest?.ready);
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());windTest.setup();});
   for(let i=0;i<3&&!await fibonacci.isVisible();i++)await tap('#btnEvolutionDrawerInternal');
   await tap('#btnFibonacci');
   await tap(windControl);
   const {x,y,width,height}=await page.locator('#boardCanvas').boundingBox();
   if(touch)await page.touchscreen.tap(x+width*.43,y+height*.38);
   else await page.mouse.click(x+width*.43,y+height*.38);
   await page.waitForFunction(()=>windTest.state().logs.some(line=>line.includes(' WIND_END -> ')));
   await tap('#btnFibonacci');
   await tap('#btnPlayPauseLife');
   await page.waitForFunction(()=>windTest.state().gen>=3);
   await tap('#btnFibonacci');
   await page.waitForFunction(()=>windTest.state().gen>=6);
   await tap('#btnPlayPauseLife');
   const legacy=await exportBoard();
   assert.match(legacy.text,/WIND_WAVE ->/);
   assert.match(legacy.text,/\[GEN:\d+\] SIMULATION_RULES -> Armed: fibonacci/);
   const expected=await replayBoard(legacy,'wind-fibonacci-previous-version.txt');
   assert.deepEqual(expected,legacy.board,'the previous version reproduces its own recording');
   await page.unroute('**/js/app.js');
   await page.reload({waitUntil:'domcontentloaded',timeout:30000});
   await page.waitForFunction(()=>window.windTest?.ready);
   await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close()));
   assert.deepEqual(await replayBoard(legacy,'wind-fibonacci-previous-version.txt'),expected,'the updated app reproduces the previous version’s recording');
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({lang,touch,boardSize,useSelector,fibonacciWindHistory:true,baselineRef}));
  if(fibonacciOnly){await ctx.close();continue;}
  await page.reload({waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>window.windTest?.ready);
  await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());windTest.setup();});
  await page.emulateMedia({reducedMotion:'no-preference'});
 }
 {
  const selector=page.locator('#brushWindSelector'), wind=page.locator('#btnWind');
  const brush=page.locator('#btnColorPicker'), board=page.locator('#boardCanvas');
  const drawCenter=async()=>{
   const {x,y,width,height}=await board.boundingBox();
   if(touch)await page.touchscreen.tap(x+width/2,y+height/2);
   else await page.mouse.click(x+width/2,y+height/2);
  };
  const recordRings=async rank=>{
   await page.evaluate(rank=>windTest.selectBrushRank(rank),rank);
   await drawCenter();
   await page.waitForFunction(()=>windTest.state().logs.some(line=>line.includes(' WIND_END -> ')));
   return {board:(await state()).board,text:await page.evaluate(()=>windTest.recipe())};
  };
  const replay=async (recording,name)=>{
   await page.locator('#projectFileInput').setInputFiles({name,mimeType:'text/plain',buffer:Buffer.from(recording.text)});
   await page.locator('#btnMacroPlay').waitFor({state:'visible'});
   assert(await selector.isDisabled());
   await tap('#btnMacroPlay');
   await page.waitForFunction(()=>!windTest.state().macro && !document.getElementById('macroOverlay').classList.contains('active'));
   assert.deepEqual((await state()).board,recording.board,name + ' preserves the recorded board');
   assert(await selector.isEnabled());
  };
  assert(await selector.isVisible());
  assert.equal(await page.locator('#brushWindSelectorToggle').count(),0);
  assert.equal(await selector.locator('text:visible').textContent(),'DRW');
  assert(await wind.isHidden());
  assert.equal(await page.evaluate(()=>localStorage.getItem('colorGridBrushWindSlotSelector')),'false');
  const [brushSlot,toolSlot,artwork]=await Promise.all([brush,selector,board].map(item=>item.boundingBox()));
  await page.emulateMedia({reducedMotion:'reduce'});
  const colorIcon=brush.locator('.brush-color-icon');
  const swatch=brush.locator('.brush-color-swatch');
  const silverRing=brush.locator('.brush-dark-outline');
  const openRing=brush.locator('.brush-empty-outline');
  for(const [color,rgb,expected] of [
   ['#050311','rgb(5, 3, 17)','dark'],
   ['#000000','rgb(0, 0, 0)','dark'],
   ['#000','rgb(0, 0, 0)','dark'],
   ['#76a4c0','rgb(118, 164, 192)','color']
  ]){
   await page.evaluate(color=>windTest.previewBrush(color,false),color);
   assert.equal(await colorIcon.getAttribute('data-color-state'),expected);
   assert.equal(await swatch.evaluate(el=>getComputedStyle(el).fill),rgb);
   assert.equal(await silverRing.isVisible(),expected==='dark');
   assert(await openRing.isHidden());
   if(expected==='dark'){
    const anchor=await colorIcon.getAttribute('data-anchor-match')!==null;
    assert.equal(await silverRing.evaluate(el=>getComputedStyle(el).stroke),
     anchor?'rgb(111, 113, 118)':'rgb(164, 165, 168)');
   }
  }
  await page.evaluate(()=>windTest.previewBrush(null,false));
  assert(await openRing.isVisible());
  assert(await swatch.isHidden());
  assert(await silverRing.isHidden());
  await page.evaluate(()=>windTest.previewBrush(null,true));
  assert.equal(await brush.locator('svg rect').count(),9);
  assert.equal(await silverRing.count(),0);
  await page.evaluate(()=>windTest.selectBrushRank(0));
  const orbit=brush.locator('.brush-anchor-orbit');
  assert(await orbit.isVisible());
  assert.equal(await orbit.getAttribute('transform'),'rotate(-19 12 12)');
  assert.equal(await orbit.locator('.brush-anchor-orbit-line').evaluate(path=>getComputedStyle(path).stroke),'rgb(197, 165, 104)');
  await page.evaluate(()=>windTest.selectBrushRank(1));
  assert(await orbit.isHidden());
  assert(await wind.isHidden());
  assert.equal(await selector.getAttribute('aria-checked'),'false');
  const glyph=selector.locator('.brush-wind-glyph');
  const visibleLabel=glyph.locator('text:visible');
  assert.equal(await visibleLabel.count(),1);
  assert.equal(await visibleLabel.textContent(),'DRW');
  const labelStyle=label=>label.evaluate(el=>{
   const {fill,fontFamily,fontSize,fontWeight}=getComputedStyle(el);
   return {fill,fontFamily,fontSize,fontWeight};
  });
  const brushLabelStyle=await labelStyle(visibleLabel);
  const {fontFamily,fontSize,fontWeight}=await labelStyle(page.locator('#btnTutorial text'));
  assert.deepEqual(brushLabelStyle,{fill:'rgb(225, 226, 229)',fontFamily,fontSize,fontWeight});
  if(!touch){
   await selector.hover();
   assert.equal(await glyph.evaluate(svg=>getComputedStyle(svg).filter),'none');
  }
  assert.deepEqual(await selector.boundingBox(),toolSlot);
  assert.deepEqual(await brush.boundingBox(),brushSlot);
  assert.deepEqual(await board.boundingBox(),artwork);
  await page.evaluate(()=>windTest.setup());
  await tap('#brushWindSelector');
  assert.equal(await selector.getAttribute('aria-checked'),'true');
  assert.equal(await visibleLabel.count(),1);
  assert.equal(await visibleLabel.textContent(),'WAV');
  assert.deepEqual(await labelStyle(visibleLabel),brushLabelStyle);
  assert(await brush.isHidden());
  assert.deepEqual(await wind.boundingBox(),brushSlot);
  assert.deepEqual(await selector.boundingBox(),toolSlot);
  assert.deepEqual(await board.boundingBox(),artwork);
  assert.equal(await wind.getAttribute('data-wind-mode'),'paint');
  const paintPreview=await wind.locator('.wind-board-preview').innerHTML();
  assert.equal(await wind.locator('[stroke="#efad47"]').evaluate(el=>getComputedStyle(el).stroke),'rgb(239, 173, 71)');
  const previews=new Map([['paint',paintPreview]]);
  for(const mode of ['ripple','displace','paint']){
   await tap('#btnWind');
   assert.equal(await wind.getAttribute('data-wind-mode'),mode);
   assert.equal(await selector.getAttribute('aria-checked'),'true');
   if(mode==='ripple')previews.set(mode,await wind.locator('.wind-board-preview').innerHTML());
   if(mode==='displace')assert.equal(await wind.locator('.wind-board-preview').count(),0);
  }
  await swipe('#btnWind',-35);
  const settings=page.locator('#windSettingsDialog');
  await settings.waitFor({state:'visible'});
  assert.deepEqual(await settings.locator('#windModeButtons button').evaluateAll(buttons=>buttons.map(button=>button.dataset.mode)),['paint','ripple','displace']);
  for(const [mode,preview] of previews){
   assert.equal(await settings.locator(`[data-mode="${mode}"] .wind-board-preview`).innerHTML(),preview);
  }
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'btnWind');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'brushWindSelector');
  assert.equal(await selector.getAttribute('aria-checked'),'false');
  assert.equal(await visibleLabel.textContent(),'DRW');
  assert(await brush.isVisible());
  await tap('#brushWindSelector');
  assert.equal(await wind.getAttribute('data-wind-mode'),'paint');
  const experimental=await recordRings(5);
  await tap('#brushWindSelector');
  await tap('#btnUndo');assert.notDeepEqual((await state()).board,experimental.board);
  await tap('#btnRedo');assert.deepEqual((await state()).board,experimental.board);
  await replay(experimental,'selector-wind.txt');

  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>{windTest.setup();windTest.live();});
  await page.waitForFunction(()=>windTest.state().gen>=3);
  await tap('#brushWindSelector');
  await drawCenter();
  const boundary=await page.evaluate(()=>windTest.windBoundary());
  assert(boundary);
  await tap('#brushWindSelector');
  const switched=await state();
  assert(switched.playing && !switched.wind);
  assert(switched.logs.some(line=>line.includes(' WIND_END -> ') && line.includes('"reason":"stop"')));
  await tap('#btnUndo');
  assert.deepEqual((await state()).board.map(tile=>tile.k),boundary);

  await page.reload({waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>window.windTest?.ready);
  assert(await selector.isVisible());
  await page.evaluate(()=>windTest.setup());
  assert.equal(await selector.getAttribute('aria-checked'),'false');
  if(touch){
   await page.setViewportSize({width:320,height:680});
   const narrowBrushSlot=await brush.boundingBox();
   await tap('#brushWindSelector');
   assert((await state()).wind);
   assert.deepEqual(await wind.boundingBox(),narrowBrushSlot);
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({lang,touch,selector:true}));
  await ctx.close();
  continue;
 }
}}finally{await browser.close();server.close();}
