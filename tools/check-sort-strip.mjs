// Fixed Sort gestures, using native mouse/touch input in paused and live sessions.
import { readFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { serializeWorkspaceSettings } from '../js/workspace-settings.js';
import { SORT_MODES, sortColorsArray } from '../js/colors.js';
import { DEFAULT_SORT_CYCLE } from '../js/sort-cycle-settings.js';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../dist/', import.meta.url));
let source = await readFile(root + 'js/app.js', 'utf8');
source = source.replace('      initializeApp();', `window.sortStripTest={
 setup(live=false,creation=false){pauseLife();setWindMode(false);resetArmedState();sortCycleMethods=['reversed','hue'];selectSortMethod('reversed');n=13;activePaletteIndex=0;initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{t.k=t.v=i%paletteLen();t.isGold=i===0;});selectedColor=palette()[5];syncSelectedColorWithPalette();isSimModeActive=!creation;dom.controlsContainer.classList.toggle('sim-mode-active',!creation);dom.btnPlayPauseLife.classList.remove('control-hidden');history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();if(live){armSimulation('gravitationalSort');togglePlayPauseLife();}},
 preferences:getWorkspaceSettings,state:()=>({allMethods:sortStripAllMethods,method:currentSortMethod,cycle:[...sortCycleMethods],playing:isLifePlaying,engine:armedSimulation,gen:currentGenerationCount,colors:[...palette()],original:[...C.PALETTES[activePaletteIndex].originalColors],pixels:boardState.map(t=>[palette()[t.k],t.isGold]),selected:selectedColor,logs:[...artRecipeLog],history:history.length,loaded:isMacroLoaded}),
 tech:()=>modals.openTechnicianMenu(),select:selectSortMethod,cycle:methods=>{sortCycleMethods=methods;},start:()=>{armSimulation('gravitationalSort');togglePlayPauseLife();},brush:()=>modals.openColorPickerModal(),pause:pauseLife,recipe:async()=>await createArtRecipeFile().text()
 };initializeApp().then(()=>sortStripTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(file==='js/app.js'?source:await readFile(root+file));}catch{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
await mkdir('/tmp/sort-strip',{recursive:true});
try{for(const touch of (process.env.SORT_STRIP_TOUCH_ONLY ? [true] : [false,true])){
 const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
 await context.addInitScript(()=>{localStorage.setItem('userLanguage','en');localStorage.setItem('colorGridOpeningChoice','false');localStorage.setItem('colorGridPrepareStripTouch','false');localStorage.setItem('colorGridPrepareStripMouse','false');});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6000);
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.sortStripTest?.ready);
 const state=()=>page.evaluate(()=>sortStripTest.state());
 const setup=async(live=false,creation=false)=>{await page.keyboard.press('Escape');await page.evaluate(()=>document.querySelectorAll('dialog[open],.modal-visible').forEach(e=>{if(e.localName==='dialog')e.close();}));await page.evaluate(args=>sortStripTest.setup(...args),[live,creation]);};
 const tap=async locator=>{if(touch){await locator.scrollIntoViewIfNeeded();await page.waitForTimeout(180);await locator.tap();}else await locator.click();};
 const strip=page.locator('#sortModeStrip');
 async function gesture(id,kind){const box=await page.locator('#'+id).boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});if(kind==='hold')await new Promise(resolve=>setTimeout(resolve,650));else for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(kind==='left'?-8:kind==='right'?8:0)*i,y:y+(kind==='up'?-8:0)*i}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
  else{await page.mouse.move(x,y);await page.mouse.down();if(kind==='hold')await new Promise(resolve=>setTimeout(resolve,650));else await page.mouse.move(x+(kind==='left'?-40:kind==='right'?40:0),y+(kind==='up'?-40:0),{steps:5});await page.mouse.up();}
 }
 async function open(id='btnCycleSort'){const before=await state();await gesture(id,'hold');await strip.waitFor({state:'visible'});const after=await state();assert.equal(after.method,before.method);assert.equal(after.playing,before.playing);assert.deepEqual(after.logs,before.logs);assert.equal(after.history,before.history);assert.equal(await strip.locator('button').count(),SORT_MODES.length);assert.deepEqual(await strip.locator('button').evaluateAll(nodes=>nodes.map(node=>node.dataset.mode)),[...before.cycle,...SORT_MODES.map(mode=>mode.method).filter(method=>!before.cycle.includes(method))]);return before;}
 function ordered(s){assert.deepEqual(s.colors,sortColorsArray(s.original,s.method));}
 for(const live of ((process.env.SORT_STRIP_MIRROR_ONLY||process.env.SORT_STRIP_FILTER_ONLY) ? [] : [false,true])){
  await setup(live);
  for(const {method} of SORT_MODES){
   const before=await open();const box=await strip.boundingBox(),board=await page.locator('#boardCanvas').boundingBox();assert(box.y>=board.y+board.height);assert(box.x>=0&&box.x+box.width<=(touch?390:1280));
   await tap(strip.locator('[data-mode="'+method+'"]'));await strip.waitFor({state:'hidden'});const after=await state();assert.equal(after.method,method);ordered(after);assert.equal(after.playing,live);assert.equal(after.engine,before.engine);assert.equal(after.selected,before.selected);assert.deepEqual(after.cycle,before.cycle);
   if(!live)assert.deepEqual(after.pixels,before.pixels);
   else assert(after.gen>before.gen,'same run keeps advancing');
  }
  // Reset is Luminance itself, even though the configured cycle excludes it.
  for(const side of ['left','right']){await tap(page.locator('#btnCycleSort'));assert.equal((await state()).method,'reversed');await gesture('btnCycleSort',side);assert.equal((await state()).method,'luminance');assert.equal((await state()).playing,live);}
  await gesture('btnCycleSort','up');await page.locator('#sortCycleDialog').waitFor({state:'visible'});assert.equal((await state()).playing,live);await tap(page.locator('#btnCancelSortCycle'));await page.locator('#sortCycleDialog').waitFor({state:'hidden'});
  await open();await page.keyboard.press('Escape');await strip.waitFor({state:'hidden'});
  if(live){await page.evaluate(()=>sortStripTest.pause());const expected=await state(),recipe=await page.evaluate(()=>sortStripTest.recipe());await page.locator('#projectFileInput').setInputFiles({name:'sort-strip.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});await page.waitForFunction(()=>sortStripTest.state().loaded);await tap(page.locator('#btnMacroPlay'));await page.waitForFunction(()=>!sortStripTest.state().loaded,null,{timeout:45000});assert.deepEqual((await state()).pixels,expected.pixels);assert.equal((await state()).method,expected.method);}
 }
 // Creation uses the same fixed hold without starting playback.
 if(!process.env.SORT_STRIP_MIRROR_ONLY&&!process.env.SORT_STRIP_FILTER_ONLY){await setup(false,true);await open();await page.screenshot({path:'/tmp/sort-strip/'+(touch?'touch':'mouse')+'.png'});await page.keyboard.press('Escape');await strip.waitFor({state:'hidden'});}
 if(!process.env.SORT_STRIP_FILTER_ONLY){
 // The mirror must expose the same strip above its own controls and refresh swatches.
 await setup();await page.evaluate(()=>sortStripTest.brush());await page.locator('#colorPickerModal').waitFor({state:'visible'});
 await open('btnColorPickerSort');await strip.locator('[data-mode="dark-rainbow"]').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1})));assert.equal((await state()).method,'reversed','opening release without a fresh press cannot choose');await tap(strip.locator('[data-mode="dark-rainbow"]'));await strip.waitFor({state:'hidden'});assert.equal((await state()).method,'dark-rainbow');ordered(await state());
 const swatch=await page.locator('#colorPickerSwatches .color-swatch-inner').nth(1).evaluate(e=>e.style.backgroundColor);assert.equal(swatch,await page.evaluate(color=>{const e=document.createElement('div');e.style.backgroundColor=color;return e.style.backgroundColor;},(await state()).colors[0]),'mirror selection refreshes the visible swatches');
 for(const side of ['left','right']){await tap(page.locator('#btnColorPickerSort'));await gesture('btnColorPickerSort',side);assert.equal((await state()).method,'luminance');}
 await open('btnColorPickerSort');await strip.locator('[data-mode="hue"]').focus();await page.keyboard.press('Enter');await strip.waitFor({state:'hidden'});assert.equal((await state()).method,'hue','keyboard activation remains available');
 await gesture('btnColorPickerSort','up');await page.locator('#sortCycleDialog').waitFor({state:'visible'});await tap(page.locator('#btnCancelSortCycle'));await page.locator('#sortCycleDialog').waitFor({state:'hidden'});await page.keyboard.press('Escape');
 }
 if(process.env.SORT_STRIP_FILTER_ONLY){
  async function technician(){await page.evaluate(()=>sortStripTest.pause());await page.evaluate(()=>sortStripTest.tech());await tap(page.locator('#btnConfigureAbTest'));await tap(page.locator('#technicianModesEntry > summary'));}
  async function filtered(id,expected){const before=await state();await gesture(id,'hold');await strip.waitFor({state:'visible'});assert.deepEqual(await strip.locator('button').evaluateAll(nodes=>nodes.map(n=>n.dataset.mode)),expected);const after=await state();assert.equal(after.method,before.method);assert.equal(after.playing,before.playing);assert.deepEqual(after.logs,before.logs);}
  await setup();await technician();await tap(page.locator('#btnConfigureProfiles'));for(const profile of [0,1,2,0]){await tap(page.locator('[data-profile-choice="'+profile+'"]'));assert(!(await page.locator('#sortStripAllMethodsToggle').isChecked()),'all factory profiles default Off');}await tap(page.locator('#btnConfigureAbTest'));await page.locator('#sortStripAllMethodsToggle').check();await tap(page.locator('#btnTechnicianCloseTop'));await page.evaluate(methods=>{sortStripTest.cycle(methods);sortStripTest.select('reversed');},DEFAULT_SORT_CYCLE);await open();await page.keyboard.press('Escape');await strip.waitFor({state:'hidden'});await technician();await tap(page.locator('#btnConfigureProfiles'));await tap(page.locator('[data-profile-choice="1"]'));assert(!(await page.locator('#sortStripAllMethodsToggle').isChecked()),'profile 1 On did not change profile 2');await page.evaluate(()=>sortStripTest.cycle(['reversed','hue']));await tap(page.locator('#btnTechnicianCloseTop'));
  await page.evaluate(()=>sortStripTest.select('hue'));await filtered('btnCycleSort',['reversed','hue']);await tap(strip.locator('[data-mode="reversed"]'));await strip.waitFor({state:'hidden'});assert.equal((await state()).method,'reversed');assert(!(await state()).playing);
  // Sorting Cycles order is used verbatim, even if the active method is later.
  await gesture('btnCycleSort','up');await page.locator('#sortCycleDialog').waitFor({state:'visible'});await tap(page.locator('#btnSortOrder'));await page.locator('#sort-position-hue').selectOption('0');await tap(page.locator('#sortCycleForm [type=submit]'));await page.locator('#sortCycleDialog').waitFor({state:'hidden'});
  await page.evaluate(()=>sortStripTest.start());await filtered('btnCycleSort',['hue','reversed']);await tap(strip.locator('[data-mode="hue"]'));await strip.waitFor({state:'hidden'});assert.equal((await state()).method,'hue');assert((await state()).playing);
  await gesture('btnCycleSort','right');assert.equal((await state()).method,'luminance');await filtered('btnCycleSort',['hue','reversed']);assert.equal(await strip.locator('[data-mode="luminance"]').count(),0,'excluded current method is not added back');await page.keyboard.press('Escape');await strip.waitFor({state:'hidden'});
  await page.evaluate(()=>sortStripTest.cycle(['hue']));await filtered('btnCycleSort',['hue']);await tap(strip.locator('button'));await strip.waitFor({state:'hidden'});assert((await state()).playing);assert.equal((await state()).method,'hue');
  await page.evaluate(()=>{sortStripTest.pause();sortStripTest.brush();});await page.locator('#colorPickerModal').waitFor({state:'visible'});await filtered('btnColorPickerSort',['hue']);await tap(strip.locator('button'));await strip.waitFor({state:'hidden'});await page.keyboard.press('Escape');
  await page.reload();await page.waitForFunction(()=>window.sortStripTest?.ready);await technician();assert(!(await page.locator('#sortStripAllMethodsToggle').isChecked()),'profile 2 Off persists after reopening');
  await tap(page.locator('#btnConfigureProfiles'));await tap(page.locator('[data-profile-choice="0"]'));assert(await page.locator('#sortStripAllMethodsToggle').isChecked(),'profile 1 kept its manual On');await tap(page.locator('#btnTechnicianCloseTop'));await open();await page.keyboard.press('Escape');await strip.waitFor({state:'hidden'});
  await page.reload();await page.waitForFunction(()=>window.sortStripTest?.ready);await technician();assert(await page.locator('#sortStripAllMethodsToggle').isChecked(),'profile 1 On survives reopening');
  await tap(page.locator('#btnConfigureProfiles'));await tap(page.locator('#btnResetWorkspace'));await page.locator('#workspaceResetConfirmation').waitFor({state:'visible'});await tap(page.locator('#btnConfirmWorkspaceReset'));assert(!(await page.locator('#sortStripAllMethodsToggle').isChecked()),'profile Reset restores Off');
  await tap(page.locator('#btnTechnicianCloseTop'));
  const prefs=await page.evaluate(()=>sortStripTest.preferences());const text=serializeWorkspaceSettings({...prefs,sortStripAllMethods:true});
  await page.locator('#projectFileInput').setInputFiles({name:'sort-preference.txt',mimeType:'text/plain',buffer:Buffer.from(text)});await page.waitForFunction(()=>sortStripTest.state().allMethods===true);await technician();assert(await page.locator('#sortStripAllMethodsToggle').isChecked(),'settings TXT import restores the profile switch');await tap(page.locator('#btnTechnicianCloseTop'));
  await page.reload();await page.waitForFunction(()=>window.sortStripTest?.ready);assert((await state()).allMethods,'imported choice persists');

 }
 assert.deepEqual(errors,[]);
 const summary=process.env.SORT_STRIP_FILTER_ONLY?'per-profile all/cycle switch, Off defaults, order, single entry, paused/live, mirror, reload, Reset and settings TXT':process.env.SORT_STRIP_MIRROR_ONLY?'mirror gestures, swatch refresh, fresh-press guard and keyboard':'fixed holds, all methods paused/live, horizontal Luminance, upward settings, Creation, mirror, uninterrupted playback and recipe replay';
 console.log((touch?'touch':'mouse')+': '+summary+' passed');
 await context.close();
}}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
