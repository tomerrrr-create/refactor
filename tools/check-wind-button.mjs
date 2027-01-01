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
const useSelector=fibonacciOnly&&process.env.WIND_FIBONACCI_USE_SELECTOR==='1';
const baselineRef=process.env.WIND_FIBONACCI_BASELINE;
const baselineSource=fibonacciOnly&&baselineRef
 ?instrument(execFileSync('git',['show',baselineRef+':js/app.js'],{encoding:'utf8',cwd:fileURLToPath(new URL('..',import.meta.url))})):null;
try{for(const lang of (selectorOnly?['en','he']:['en','he','ru','nl']).filter(lang=>!process.env.WIND_LANG||process.env.WIND_LANG===lang))for(const touch of [false,true]){
 const ctx=await browser.newContext({viewport:{width:touch?390:1280,height:touch?844:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
 await ctx.addInitScript(({lang,selectorOnly,useSelector})=>{
  localStorage.setItem('userLanguage',lang);
  localStorage.setItem('colorGridOpeningChoice','false');
  if(!selectorOnly&&!useSelector)localStorage.setItem('colorGridBrushWindSlotSelector','false');
 },{lang,selectorOnly,useSelector});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.windTest?.ready);await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await page.evaluate(()=>windTest.setup());
 const state=()=>page.evaluate(()=>windTest.state()),tap=async selector=>touch?page.locator(selector).tap():page.locator(selector).click();
 async function swipe(selector,dy){const r=await page.locator(selector).boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
 if(touch){const cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=5;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+dy*i/5}]});await page.waitForTimeout(25);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
 else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+dy,{steps:5});await page.mouse.up();}await page.waitForTimeout(80);}
 if(!useSelector)assert.deepEqual(await page.locator('#btnWind').evaluate(e=>[getComputedStyle(e).gridRowStart,getComputedStyle(e).gridColumnStart]),['2','1']);
 if(fibonacciOnly || (!selectorOnly&&lang==='en')) {
  const boardSize=Number(process.env.WIND_FIBONACCI_BOARD_SIZE??21);
  const windControl=useSelector?'#brushWindSelector':'#btnWind';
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
   await page.reload();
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
   await page.reload();
   await page.waitForFunction(()=>window.windTest?.ready);
   await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close()));
   assert.deepEqual(await replayBoard(legacy,'wind-fibonacci-previous-version.txt'),expected,'the updated app reproduces the previous version’s recording');
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({lang,touch,boardSize,useSelector,fibonacciWindHistory:true,baselineRef}));
  if(fibonacciOnly){await ctx.close();continue;}
  await page.reload();
  await page.waitForFunction(()=>window.windTest?.ready);
  await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());windTest.setup();});
  await page.emulateMedia({reducedMotion:'no-preference'});
 }
 if(selectorOnly){
  const selector=page.locator('#brushWindSelector'), wind=page.locator('#btnWind');
  const brush=page.locator('#btnColorPicker'), board=page.locator('#boardCanvas');
  const toggle=page.locator('#brushWindSelectorToggle'), tech=page.locator('#technicianDialog');
  const chooseExperiment=async enabled=>{
   await page.evaluate(()=>windTest.openTechnicians());
   const section=page.locator('#btnConfigureAbTest');
   if(await section.getAttribute('aria-expanded')==='false')await section.click();
   const colors=page.locator('#technicianColorEntry');
   if(!await colors.evaluate(details=>details.open))await colors.locator('summary').click();
   await toggle.setChecked(enabled);
   await page.keyboard.press('Escape');
   await tech.waitFor({state:'hidden'});
  };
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
  assert(await toggle.isChecked());
  assert.equal(await selector.locator('text:visible').textContent(),'DRW');
  assert(await wind.isHidden());
  assert.equal(await page.evaluate(()=>localStorage.getItem('colorGridBrushWindSlotSelector')),null);
  await chooseExperiment(false);
  await page.reload();
  await page.waitForFunction(()=>window.windTest?.ready);
  await page.evaluate(()=>windTest.setup());
  assert(await selector.isHidden());
  assert.equal(await toggle.isChecked(),false);
  const [brushSlot,toolSlot,artwork]=await Promise.all([brush,wind,board].map(item=>item.boundingBox()));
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
  await tap('#btnWind');
  const legacy=await recordRings(6);
  await chooseExperiment(true);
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
  await replay(legacy,'older-wind.txt');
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

  await page.reload();
  await page.waitForFunction(()=>window.windTest?.ready);
  assert(await toggle.isChecked());
  await page.evaluate(()=>windTest.setup());
  assert.equal(await selector.getAttribute('aria-checked'),'false');
  if(touch){
   await page.setViewportSize({width:320,height:680});
   const narrowBrushSlot=await brush.boundingBox();
   await tap('#brushWindSelector');
   assert((await state()).wind);
   assert.deepEqual(await wind.boundingBox(),narrowBrushSlot);
  }
  await chooseExperiment(false);
  assert(await selector.isHidden());
  assert(!(await state()).wind);
  assert(await brush.isVisible());
  assert(await wind.isVisible());
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({lang,touch,selector:true}));
  await ctx.close();
  continue;
 }
 const initial=await state();
 await swipe('#btnColorPicker',35);assert.equal((await state()).wind,false);const colorIcon=await page.locator('#btnColorPicker').innerHTML();
 await page.locator('#btnColorPicker').focus();await page.keyboard.press('Alt+ArrowDown');assert.equal((await state()).wind,false);
 const wind = page.locator('#btnWind');
 const toolbarIcon = () => wind.locator('svg').innerHTML();
 const inactiveIcon = await toolbarIcon();
 const amberRing = wind.locator('[stroke="#efad47"]');
 assert.equal(await amberRing.evaluate(el=>getComputedStyle(el).stroke),'rgb(66, 66, 66)');
 const activeIcons = new Map();
 for(const mode of ['paint','ripple','displace','off']){
  await tap('#btnWind');
  if(mode==='off')assert.equal(await toolbarIcon(),inactiveIcon);
  else activeIcons.set(mode,await toolbarIcon());
  if(mode==='paint')assert.equal(await amberRing.evaluate(el=>getComputedStyle(el).stroke),'rgb(239, 173, 71)');
  assert.equal(await wind.getAttribute('data-wind-mode'),mode);
  assert.equal(await wind.getAttribute('aria-pressed'),String(mode!=='off'));
  assert.equal(await page.locator('#btnColorPicker').innerHTML(),colorIcon);
  assert.equal(await wind.evaluate(e=>getComputedStyle(e).color==='rgb(255, 215, 0)'),mode!=='off');
  assert.deepEqual(await wind.evaluate(e=>({
   shadow:getComputedStyle(e).boxShadow,background:getComputedStyle(e).backgroundColor
  })),{shadow:'none',background:'rgba(0, 0, 0, 0)'});
  assert.equal(await wind.evaluate(e=>e.getAnimations().filter(a=>a.effect.getKeyframes().some(f=>'boxShadow' in f)).length),0);
 }
 assert.equal(new Set(activeIcons.values()).size,3);
 assert.match(activeIcons.get('ripple'),/<g class="wind-board-preview">\s*<circle cx="12" cy="12"/);
 assert.match(activeIcons.get('paint'),/<g class="wind-board-preview">\s*<path d="M2\.85 6\.02A/);
 assert.match(activeIcons.get('displace'),/<circle /);
 assert.equal(inactiveIcon,activeIcons.get('paint'));
 await tap('#btnWind');await swipe('#btnWind',-35);await page.locator('#windSettingsDialog').waitFor({state:'visible'});
 for(const [mode,icon] of activeIcons) {
  assert.equal(await page.locator(`#windModeButtons [data-mode="${mode}"] svg`).innerHTML(),icon);
 }
 await tap('#windSettingsDialog [data-cancel]');assert.equal(await page.evaluate(()=>document.activeElement.id),'btnWind');assert.equal((await state()).mode,'paint');
 await page.locator('#btnWind').focus();await page.keyboard.press('Alt+ArrowUp');await page.locator('#windSettingsDialog').waitFor({state:'visible'});await page.keyboard.press('Escape');assert((await state()).wind);
 // A swipe remembers the mode and previews it in gray before re-entry.
 for(const mode of ['ripple','displace']){
  await tap('#btnWind');
  assert.equal((await state()).mode,mode);
  await swipe('#btnWind',35);
  assert.equal(await wind.getAttribute('data-wind-mode'),'off');
  assert.equal(await toolbarIcon(),activeIcons.get(mode));
  assert.equal(await wind.evaluate(el=>getComputedStyle(el).color),'rgb(66, 66, 66)');
  await tap('#btnWind');
  assert.equal((await state()).mode,mode);
  assert.equal(await toolbarIcon(),activeIcons.get(mode));
 }
 await tap('#btnWind');
 assert.equal(await toolbarIcon(),inactiveIcon);
 await tap('#btnWind');
 assert.equal((await state()).mode,'paint');

 await page.evaluate(()=>windTest.remember(false));
 await tap('#btnWind');
 assert.equal((await state()).mode,'ripple');
 await swipe('#btnWind',35);
 assert.equal(await toolbarIcon(),inactiveIcon);
 await tap('#btnWind');
 assert.equal((await state()).mode,'paint');
 await page.evaluate(()=>windTest.remember(true));

 // Saving settings changes only the current mode and survives an Off/on cycle.
 await swipe('#btnWind',-35);await page.locator('#windSettingsDialog').waitFor({state:'visible'});
 await page.locator('#wind_speed').fill('1.25');await page.locator('#wind_speed').dispatchEvent('input');await tap('#windSettingsDialog [type=submit]');assert.equal((await state()).settings.speed,1.25);
 for(let i=0;i<4;i++)await tap('#btnWind');assert.equal((await state()).mode,'paint');assert.equal((await state()).settings.speed,1.25);
 const windTap=async(x,y)=>{
  const bounds=await page.locator('#boardCanvas').boundingBox();
  const point=[bounds.x+bounds.width*x,bounds.y+bounds.height*y];
  if(touch)await page.touchscreen.tap(...point);else await page.mouse.click(...point);
 };
 // A painted wave is recorded and remains a single artwork action on stop.
 assert.equal((await state()).mode,'paint');const before=(await state()).board;
 const board=await page.locator('#boardCanvas').boundingBox();if(touch)await page.touchscreen.tap(board.x+board.width*.5,board.y+board.height*.5);else await page.mouse.click(board.x+board.width*.5,board.y+board.height*.5);
 await page.waitForTimeout(220);await swipe('#btnWind',35);const after=await state();assert(after.history>0);assert.notDeepEqual(after.board,before);assert(after.logs.some(x=>x.includes('WIND_WAVE')));assert(after.logs.some(x=>x.includes('WIND_END')));
 assert(!(await state()).wind);assert(await page.locator('#btnColorPicker').isEnabled());await tap('#btnUndo');assert.deepEqual((await state()).board,before);await tap('#btnRedo');assert.deepEqual((await state()).board,after.board);
 const recipe=await page.evaluate(()=>windTest.recipe()),settings=await page.evaluate(()=>localStorage.getItem('colorGridWindSettingsV1'));
 await page.evaluate(text=>windTest.replay(text),recipe);await page.waitForFunction(()=>!windTest.state().macro,{},{timeout:20000});assert.equal(await page.evaluate(()=>localStorage.getItem('colorGridWindSettingsV1')),settings);assert.equal(await page.locator('#btnWind').getAttribute('aria-pressed'),'false');
 // The actual logger writes the resolved start for successive rings, and replay honors it.
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>windTest.setup());
 await tap('#btnWind');
 let firstRings;
 for(const [count,point] of [[1,[.45,.43]],[2,[.7,.61]]]){
  await windTap(...point);
  await page.waitForFunction(count=>windTest.state().logs.filter(line=>line.includes(' WIND_END -> ')).length===count,count);
  if(count===1)firstRings=(await state()).board;
 }
 const continued=await state();
 const continuedRecipe=await page.evaluate(()=>windTest.recipe());
 const ringLines=continuedRecipe.split('\n').filter(line=>line.includes(' WIND_WAVE -> '));
 assert.equal(ringLines.length,2);
 const [firstRing,secondRing]=ringLines.map(line=>JSON.parse(line.split(' WIND_WAVE -> ')[1]));
 const distance=index=>Math.hypot(index%firstRing.n-firstRing.index%firstRing.n,
  Math.floor(index/firstRing.n)-Math.floor(firstRing.index/firstRing.n));
 const outerIndex=[0,firstRing.n-1,firstRing.n*(firstRing.n-1),firstRing.n**2-1]
  .reduce((outer,index)=>distance(index)>distance(outer)?index:outer);
 assert.equal(secondRing.base,firstRings[outerIndex].k);
 const playRecipe=async text=>{
  await page.evaluate(text=>windTest.replay(text),text);
  await page.waitForFunction(()=>!windTest.state().macro,{},{timeout:20000});
  return (await state()).board;
 };
 assert.deepEqual(await playRecipe(continuedRecipe),continued.board);
 const oldBase=(firstRing.base+Math.round(firstRing.paletteLength*.11))%firstRing.paletteLength;
 const legacyRecipe=continuedRecipe.replace(ringLines[1],ringLines[1].split(' -> ')[0]+' -> '+JSON.stringify({...secondRing,base:oldBase}));
 const legacyBoard=await playRecipe(legacyRecipe);
 assert.equal(legacyBoard[secondRing.index].k,oldBase,'an old recipe uses its recorded offset');
 if(lang==='en'){
  const seeds=()=>page.evaluate(()=>windTest.voronoiSeeds());
  const setupVoronoi=(mode,playing=false)=>page.evaluate(({mode,playing})=>{windTest.setup();windTest.voronoi(mode,playing);},{mode,playing});
  await setupVoronoi('paint');
  const originalBoard=(await state()).board;
  await windTap(.47,.52);
  await page.waitForFunction(()=>windTest.state().logs.some(line=>line.includes(' WIND_END -> ')));
  const seeded=await state();
  const [wave]=seeded.logs.filter(line=>line.includes(' WIND_WAVE -> ')).map(line=>JSON.parse(line.split(' WIND_WAVE -> ')[1]));
  assert.equal(wave.voronoiSeed,true);
  assert.deepEqual(await seeds(),[wave.index]);
  assert.equal(seeded.history,1);
  const seededRecipe=await page.evaluate(()=>windTest.recipe());
  await windTap(.47,.52);
  await page.waitForFunction(()=>windTest.state().logs.filter(line=>line.includes(' WIND_END -> ')).length===2);
  assert.deepEqual(await seeds(),[wave.index],'a nearby repeat keeps the same site');
  await tap('#btnUndo');
  assert.deepEqual(await seeds(),[wave.index]);
  await tap('#btnUndo');
  assert.deepEqual(await seeds(),[]);
  assert.deepEqual((await state()).board,originalBoard);
  await tap('#btnRedo');
  assert.deepEqual(await seeds(),[wave.index]);
  assert.deepEqual((await state()).board,seeded.board);
  assert.deepEqual(await playRecipe(seededRecipe),seeded.board);
  assert.deepEqual(await seeds(),[wave.index]);
  assert.deepEqual(await playRecipe(seededRecipe.replace(',"voronoiSeed":true','')),seeded.board);
  assert.deepEqual(await seeds(),[],'a legacy color ring adds no site');
  for(const mode of ['ripple','displace']){
   await setupVoronoi(mode);
   await windTap(.47,.52);
   await page.waitForFunction(()=>windTest.state().logs.some(line=>line.includes(' WIND_END -> ')));
   assert.deepEqual(await seeds(),[],mode+' leaves Voronoi sites alone');
  }
  await page.emulateMedia({reducedMotion:'no-preference'});
  await setupVoronoi('paint',true);
  await page.waitForFunction(()=>windTest.state().gen>=3);
  await windTap(.28,.37);
  const liveSeeds=await seeds();
  assert.equal(liveSeeds.length,1);
  await windTap(.71,.68);
  assert.deepEqual(await seeds(),liveSeeds,'a stopping touch does not add a second Voronoi site');
  assert((await state()).playing);
  const liveRecipe=await page.evaluate(()=>windTest.recipe());
  await tap('#btnUndo');
  assert.deepEqual(await seeds(),[]);
  await tap('#btnRedo');
  assert.deepEqual(await seeds(),liveSeeds);
  await playRecipe(liveRecipe);
  assert.deepEqual(await seeds(),liveSeeds,'live replay restores the recorded site');
 }
 await page.emulateMedia({reducedMotion:'no-preference'});
 // Each separate live Wind batch gets the same Undo boundary as a brush stroke.
 await page.evaluate(()=>{windTest.setup();windTest.live();});
 await page.waitForFunction(()=>windTest.state().gen>=3);
 await tap('#btnWind');
 await windTap(.28,.37);
 const firstBoundary=await page.evaluate(()=>windTest.windBoundary());
 assert(firstBoundary);
 await page.waitForTimeout(150);
 await windTap(.28,.37); // Stop the first wave.
 await page.waitForFunction(()=>windTest.state().logs.some(line=>line.includes('WIND_END')));
 await windTap(.67,.59);
 const secondBoundary=await page.evaluate(()=>windTest.windBoundary());
 assert(secondBoundary);
 assert.notDeepEqual(secondBoundary,firstBoundary);
 await page.waitForTimeout(150);
 await tap('#btnUndo');
 const undoneSecond=await state();
 assert.equal(undoneSecond.playing,false);
 assert.deepEqual(undoneSecond.board.map(tile=>tile.k),secondBoundary);
 const redoBoard=await page.evaluate(()=>windTest.redoBoard());
 await tap('#btnUndo');
 assert.deepEqual((await state()).board.map(tile=>tile.k),firstBoundary);
 await tap('#btnRedo');
 assert.deepEqual((await state()).board.map(tile=>tile.k),secondBoundary);
 await tap('#btnRedo');
 assert.deepEqual((await state()).board.map(tile=>tile.k),redoBoard);

 // Wind keeps its state colors during standard playback.
 await page.evaluate(()=>{
  windTest.setup();windTest.restingTheme();
  windTest.live();
 });
 await page.waitForFunction(()=>windTest.state().playing);
 const windStroke=()=>page.locator('#btnWind svg').evaluate(e=>getComputedStyle(e).stroke);
 assert.equal(await windStroke(),'rgb(66, 66, 66)');
 const gen=(await state()).gen;
 for(const mode of ['paint','ripple','displace','off']){
  await tap('#btnWind');
  assert.equal(await page.locator('#btnWind').getAttribute('data-wind-mode'),mode);
  assert.equal(await windStroke(),mode==='off'?'rgb(66, 66, 66)':'rgb(255, 215, 0)');
 }
 const live=await state();assert(live.playing);assert.equal(live.armed,'nudgeBrighter');assert(live.gen>=gen);await page.evaluate(()=>windTest.pause());
 await page.waitForFunction(()=>!document.getElementById('btnToggleSimMode').inert);
 await tap('#btnWind');await tap('#btnToggleSimMode');await page.waitForTimeout(650);assert(!(await state()).wind);assert.equal(await page.locator('#btnWind').isVisible(),false);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({lang,touch,passed:true}));await ctx.close();
}}finally{await browser.close();server.close();}
