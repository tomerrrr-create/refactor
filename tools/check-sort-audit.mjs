// Sorting audit: real controls plus read-only observations of engine/UI agreement.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { SORT_MODES, sortColorsArray, getLuminance } from '../js/colors.js';
import { PALETTES } from '../js/data/palettes.js';
import { DEFAULT_SORT_CYCLE } from '../js/sort-cycle-settings.js';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const out='/tmp/sort-audit';await mkdir(out,{recursive:true});
const results=[];let auditPage;
async function check(name,fn){if(process.env.SORT_AUDIT_CASE&&!name.includes(process.env.SORT_AUDIT_CASE))return;if(process.env.SORT_AUDIT_CASE_REGEX&&!new RegExp(process.env.SORT_AUDIT_CASE_REGEX).test(name))return;try{await fn();results.push({name,passed:true});console.log('PASS '+name);}catch(error){results.push({name,passed:false,error:error.stack});if(auditPage){await writeFile(out+'/'+name.replaceAll(/[^a-z0-9]+/gi,'-')+'.json',JSON.stringify(await auditPage.evaluate(()=>({state:sortAudit.state(),events:(window.sortEvents??[]).slice(-60)})),null,2));}console.log('FAIL '+name+': '+error.message);}}
await check('Every built-in palette × every sort: stable permutation, input unchanged, luminance directions and rainbow neutral ends',()=>{
 for(const palette of PALETTES){
  const input=[...palette.colors], original=[...input];
  for(const {method} of SORT_MODES){const sorted=sortColorsArray(input,method);assert.deepEqual(input,original);assert.deepEqual([...sorted].sort(),[...input].sort());assert.deepEqual(sortColorsArray(input,method),sorted);}
  const lum=sortColorsArray(input,'luminance'),rev=sortColorsArray(input,'reversed');assert.deepEqual(rev,[...lum].reverse());for(let i=1;i<lum.length;i++)assert(getLuminance(lum[i])>=getLuminance(lum[i-1]));
 }
 const gray=['#888888','#ffffff','#000000','#444444'];assert.deepEqual(sortColorsArray(gray,'dark-rainbow'),['#000000','#444444','#888888','#ffffff']);
});
let source=await readFile(root+'js/app.js','utf8');
source=source.replace('      initializeApp();',`window.sortAudit={
 setup(paletteSize){pauseLife();setWindMode(false);resetArmedState();sortCycleMethods=${JSON.stringify(DEFAULT_SORT_CYCLE)};selectSortMethod('luminance');activePaletteIndex=paletteSize===undefined?0:C.PALETTES.findIndex(palette=>palette.colors.length===paletteSize);n=11;separatorPx=0;initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{t.k=t.v=i%paletteLen();t.isGold=i===0;});selectedColor=palette()[5];syncSelectedColorWithPalette();isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();},
 select:selectSortMethod,switchPalette:switchToPalette,pause:pauseLife,start(id){armSimulation(id);togglePlayPauseLife();},
 state:()=>({sort:currentSortMethod,index:currentSortIndex,icon:dom.sortIconGroup.innerHTML,expectedIcon:(()=>{const g=dom.sortIconGroup.cloneNode(false);g.innerHTML=SORT_MODES.find(m=>m.method===currentSortMethod).icon;return g.innerHTML;})(),cycle:[...sortCycleMethods],colors:[...palette()],original:[...C.PALETTES[activePaletteIndex].originalColors],pixels:boardState.map(t=>palette()[t.k]),indices:boardState.map(t=>t.k),selected:selectedColor,selectedIndex:selectedColorIndex,rainbow:isRainbowModeActive,playing:isLifePlaying,armed:armedSimulation,gen:currentGenerationCount,logs:[...artRecipeLog],history:history.length,future:future.length,loaded:isMacroLoaded}),
 tech:()=>modals.openTechnicianMenu(),brush:()=>modals.openColorPickerModal(),recipe:async()=>await createArtRecipeFile().text(),capture:getCurrentState,
 sortAndObserve(method){const before=this.state();selectSortMethod(method);return {before,after:this.state()};},
 applyAndObserve(method){const before=this.state();applySortMethod(method);return {before,after:this.state()};}
 };initializeApp().then(()=>sortAudit.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(file==='js/app.js'?source:await readFile(root+file));}catch{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{for(const touch of (process.env.SORT_AUDIT_TOUCH_ONLY ? [true] : [false,true])){
 const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
 await context.addInitScript(()=>{localStorage.setItem('userLanguage','en');localStorage.setItem('colorGridOpeningChoice','false');});
 const page=await context.newPage(),errors=[];auditPage=page;page.setDefaultTimeout(6000);page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.sortAudit?.ready);
 await page.evaluate(()=>{window.sortEvents=[];for(const type of ['pointerdown','pointerup','click','change'])document.addEventListener(type,e=>{sortEvents.push({type,id:e.target.id,method:e.target.closest('[data-method]')?.dataset.method,target:e.target.localName,checked:[...document.querySelectorAll('#sortCycleOptions input:checked')].map(e=>e.value)});},true);});
 const state=()=>page.evaluate(()=>sortAudit.state());
 const setup=async paletteSize=>{await page.keyboard.press('Escape');await page.evaluate(size=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());sortAudit.setup(size);},paletteSize);};
 const tap=async locator=>{if(touch){if(!process.env.SORT_AUDIT_RAW_TAPS){await locator.scrollIntoViewIfNeeded();await page.waitForTimeout(180);}await locator.tap();if(process.env.SORT_AUDIT_SETTLE)await page.waitForTimeout(350);if(process.env.SORT_AUDIT_TRACE){console.log('TRACE '+JSON.stringify(await page.evaluate(()=>sortEvents.slice(-5))));await page.screenshot({path:'/tmp/sort-audit/last-touch.png'});}}else await locator.click();};
 async function gesture(id,reset=false){const box=await page.locator('#'+id).boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(reset?i*8:0),y:y-(reset?0:i*8)}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+(reset?40:0),y-(reset?0:40),{steps:5});await page.mouse.up();}}

 const modal=page.locator('#sortCycleDialog');
 async function open(){await gesture('btnCycleSort');await modal.waitFor({state:'visible'});}
 const save=()=>tap(page.locator('#sortCycleForm [type=submit]'));
 async function enableOnly(methods){for(const method of methods)if(!await page.locator('#sortCycleOptions input[value="'+method+'"]').isChecked())await tap(page.locator('#sortCycleOptions [data-method="'+method+'"]'));for(const {method} of SORT_MODES)if(!methods.includes(method))if(await page.locator('#sortCycleOptions input[value="'+method+'"]').isChecked())await tap(page.locator('#sortCycleOptions [data-method="'+method+'"]'));}
 function consistent(s){assert.deepEqual(s.colors,sortColorsArray(s.original,s.sort));assert.equal(s.icon,s.expectedIcon,'toolbar symbol agrees with actual order');assert.equal(s.index,SORT_MODES.findIndex(m=>m.method===s.sort));}
 const prefix=touch?'touch':'mouse';
 await check(prefix+': fresh default includes Circular Gradient second and Dark Rainbow can be added',async()=>{
  assert.deepEqual((await state()).cycle,DEFAULT_SORT_CYCLE);
  await setup(264);
  await tap(page.locator('#btnCycleSort'));
  assert.equal((await state()).sort,'circular-gradient');
  consistent(await state());
  await open();
  const visibleSelected=()=>page.locator('#sortCycleOptions input:checked').evaluateAll(inputs=>inputs.map(input=>input.value));
  assert.deepEqual(await visibleSelected(),DEFAULT_SORT_CYCLE);
  const darkRainbow=page.locator('#sortCycleOptions input[value="dark-rainbow"]');
  assert(!(await darkRainbow.isChecked()));
  await tap(page.locator('#sortCycleOptions [data-method="dark-rainbow"]'));
  assert.deepEqual(await visibleSelected(),[...DEFAULT_SORT_CYCLE,'dark-rainbow']);
  await save();
  assert.deepEqual((await state()).cycle,[...DEFAULT_SORT_CYCLE,'dark-rainbow']);
  await open();
  await tap(page.locator('#btnResetSortCycle'));
  assert.deepEqual(await visibleSelected(),DEFAULT_SORT_CYCLE);
  await save();
  assert.deepEqual((await state()).cycle,DEFAULT_SORT_CYCLE);
 });
 await check(prefix+': all sort pairs retain visible pigments, gold, selected brush and matching icon',async()=>{await setup();for(const from of SORT_MODES)for(const to of SORT_MODES){await page.evaluate(m=>sortAudit.select(m),from.method);const {before,after}=await page.evaluate(m=>sortAudit.sortAndObserve(m),to.method);consistent(after);assert.deepEqual(after.pixels,before.pixels);assert.equal(after.selected,before.selected);assert.equal(after.colors[after.selectedIndex],after.selected);}});
 await check(prefix+': native taps follow and wrap the default cycle',async()=>{await setup();const cycle=(await state()).cycle;for(const method of [...cycle.slice(1),cycle[0]]){await tap(page.locator('#btnCycleSort'));const s=await state();assert.equal(s.sort,method);consistent(s);}});
 await check(prefix+': Sorting Cycles checkboxes are a draft, Cancel discards and Save does not change active method',async()=>{await setup();await page.evaluate(()=>sortAudit.select('reversed'));await open();await enableOnly(['luminance','hue']);assert.equal((await state()).sort,'reversed');await tap(page.locator('#btnCancelSortCycle'));assert.deepEqual((await state()).cycle,DEFAULT_SORT_CYCLE);await open();await enableOnly(['luminance','hue']);await save();assert.deepEqual((await state()).cycle,['luminance','hue']);assert.equal((await state()).sort,'reversed');await tap(page.locator('#btnCycleSort'));assert.equal((await state()).sort,'luminance');await tap(page.locator('#btnCycleSort'));assert.equal((await state()).sort,'hue');});
 await check(prefix+': reordering preserves horizontal Luminance reset; Reset/Save restores default cycle',async()=>{await setup();await open();await tap(page.locator('#btnSortOrder'));await page.locator('#sort-position-circular-gradient').selectOption('0');await save();await page.evaluate(()=>sortAudit.select('reversed'));await gesture('btnCycleSort',true);assert.equal((await state()).sort,'luminance');await open();await tap(page.locator('#btnResetSortCycle'));await save();await page.evaluate(()=>sortAudit.select('reversed'));await gesture('btnCycleSort',true);assert.equal((await state()).sort,'luminance');consistent(await state());});
 await check(prefix+': single enabled method is protected while horizontal reset still selects Luminance',async()=>{await setup();await open();await enableOnly(['reversed']);assert(await page.locator('#sortCycleOptions input[value=reversed]').isDisabled());await save();await page.evaluate(()=>sortAudit.select('hue'));await gesture('btnCycleSort',true);assert.equal((await state()).sort,'luminance');await tap(page.locator('#btnCycleSort'));assert.equal((await state()).sort,'reversed');});
 await check(prefix+': repeated live Reverse → horizontal reset with default cycle, without restarting playback',async()=>{await setup();await page.evaluate(()=>sortAudit.start('gravitationalSort'));for(let i=0;i<12;i++){await page.evaluate(()=>sortAudit.select('reversed'));const before=await state();await gesture('btnCycleSort',true);const after=await state();assert.equal(after.sort,'luminance');consistent(after);assert(after.playing);assert.equal(after.armed,before.armed);assert(after.gen>before.gen);}});
 await check(prefix+': horizontal reset while each ordinary engine runs',async()=>{for(const engine of ['gameOfLife','sandpile','magnet','fibonacci','cymatics','spiral','brightnessEvo','islands','dla','network','turing','erosion','contour','nudgeBrighter','ink']){await setup();await page.evaluate(engine=>{sortAudit.select('reversed');sortAudit.start(engine);},engine);const before=await state();await gesture('btnCycleSort',true);const after=await state();assert.equal(after.sort,'luminance',engine);consistent(after);assert(after.playing,engine);assert.equal(after.armed,before.armed,engine);assert(after.gen>before.gen,engine+' keeps advancing');}});
 await check(prefix+': custom cycle persists after reload and profile changes',async()=>{await setup();await open();await enableOnly(['luminance','reversed']);await tap(page.locator('#btnSortOrder'));await page.locator('#sort-position-reversed').selectOption('0');await save();await page.reload();await page.waitForFunction(()=>sortAudit?.ready);assert.deepEqual((await state()).cycle,['reversed','luminance']);await gesture('btnCycleSort',true);assert.equal((await state()).sort,'luminance');consistent(await state());await page.evaluate(()=>sortAudit.tech());await tap(page.locator('#btnConfigureProfiles'));await tap(page.locator('[data-profile-choice="1"]'));assert.deepEqual((await state()).cycle,DEFAULT_SORT_CYCLE);await tap(page.locator('[data-profile-choice="0"]'));assert.deepEqual((await state()).cycle,['reversed','luminance']);await tap(page.locator('#btnTechnicianCloseTop'));});
 await check(prefix+': live Sorting Cycles Save preserves playback and changes only the future cycle',async()=>{await setup();await page.evaluate(()=>{sortAudit.select('reversed');sortAudit.start('gravitationalSort');});const before=await state();await open();await enableOnly(['luminance','dark-rainbow']);await save();const after=await state();assert(after.playing);assert.equal(after.sort,before.sort);assert(after.gen>before.gen);await gesture('btnCycleSort',true);assert.equal((await state()).sort,'luminance');});
 await check(prefix+': brush picker mirror follows sort and updates displayed color swatches',async()=>{await setup();await page.evaluate(()=>sortAudit.brush());await page.locator('#colorPickerModal').waitFor({state:'visible'});for(let i=0;i<6;i++){await tap(page.locator('#btnColorPickerSort'));const s=await state();consistent(s);const swatches=await page.locator('#colorPickerSwatches .color-swatch-inner').evaluateAll(nodes=>nodes.slice(1).map(n=>n.style.backgroundColor));assert.equal(swatches[0],await page.evaluate(color=>{const e=document.createElement('div');e.style.backgroundColor=color;return e.style.backgroundColor;},s.colors[0]),'picker shows actual order');}await gesture('btnColorPickerSort',true);assert.equal((await state()).sort,'luminance');await tap(page.locator('#btnColorPickerCloseTop'));await page.locator('#colorPickerModal').waitFor({state:'hidden'});});
 await check(prefix+': Circular Gradient is selectable and persists from Sorting Cycles',async()=>{
  await setup();await open();
  await enableOnly(['luminance','circular-gradient']);
  await save();
  await tap(page.locator('#btnCycleSort'));
  assert.equal((await state()).sort,'circular-gradient');
  consistent(await state());
  await page.reload();await page.waitForFunction(()=>sortAudit?.ready);
  assert.deepEqual((await state()).cycle,['luminance','circular-gradient']);
 });
 await check(prefix+': light circular gradient on 264 colors preserves the same directed loop',async()=>{
  const dark='circular-gradient',light='circular-gradient-light';
  await setup(264);await open();await enableOnly(['luminance',dark,light]);await save();
  await tap(page.locator('#btnCycleSort'));
  const original=await state();
  assert.equal(original.sort,dark);
  await tap(page.locator('#btnCycleSort'));
  const rotated=await state();
  assert.equal(rotated.sort,light);
  assert.equal(rotated.colors.length,264);
  assert.equal(getLuminance(rotated.colors[0]),Math.max(...original.colors.map(getLuminance)));
  const seam=original.colors.findIndex(color=>getLuminance(color)===getLuminance(rotated.colors[0]));
  assert.deepEqual(rotated.colors,[...original.colors.slice(seam),...original.colors.slice(0,seam)]);
  assert.deepEqual(rotated.pixels,original.pixels);
  consistent(rotated);
  await page.reload();await page.waitForFunction(()=>sortAudit?.ready);
  assert.deepEqual((await state()).cycle,['luminance',dark,light]);
 });
 await check(prefix+': circular gradient follows palette switches and restores their orders through Undo',async()=>{
  await setup(264);
  await page.evaluate(()=>sortAudit.select('circular-gradient-light'));
  const before=await state();
  await page.evaluate(()=>sortAudit.switchPalette(0,{adapt:true}));
  const next=await state();
  assert.notEqual(next.original.length,before.original.length);
  assert.equal(next.sort,before.sort);
  consistent(next);
  await tap(page.locator('#btnUndo'));
  assert.deepEqual((await state()).colors,before.colors);
  assert.deepEqual((await state()).pixels,before.pixels);
 });
 await check(prefix+': Undo/Redo and recorded sort transitions replay with the same order and pixels',async()=>{await setup();for(const m of ['reversed','dark-rainbow','hue','circular-gradient']){await page.evaluate(m=>sortAudit.select(m),m);await (touch?page.locator('#boardCanvas').tap({position:{x:10+SORT_MODES.findIndex(x=>x.method===m)*12,y:12}}):page.locator('#boardCanvas').click({position:{x:10+SORT_MODES.findIndex(x=>x.method===m)*12,y:12}}));}const expected=await state();await tap(page.locator('#btnUndo'));consistent(await state());await tap(page.locator('#btnRedo'));consistent(await state());assert.deepEqual((await state()).pixels,expected.pixels);const recipe=await page.evaluate(()=>sortAudit.recipe());await page.locator('#projectFileInput').setInputFiles({name:'sorting-audit.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});await page.waitForFunction(()=>sortAudit.state().loaded);await tap(page.locator('#btnMacroPlay'));await page.waitForFunction(()=>!sortAudit.state().loaded);consistent(await state());assert.equal((await state()).sort,'circular-gradient');assert.deepEqual((await state()).pixels,expected.pixels);});
 await check(prefix+': Tutorial demo entered from Reverse starts from luminance with the matching icon',async()=>{await setup();await page.evaluate(()=>sortAudit.select('reversed'));await tap(page.locator('#btnEvolutionHelp:visible, #btnTutorial:visible'));await tap(page.locator('#btnHelpStartGuide'));await page.keyboard.press('Escape');const after=await state();assert.equal(after.sort,'luminance');consistent(after);});
 await check(prefix+': horizontal reset can recover icon agreement after Tutorial, including live playback',async()=>{await page.keyboard.press('Escape');await page.evaluate(()=>sortAudit.start('gravitationalSort'));await gesture('btnCycleSort',true);const s=await state();assert.equal(s.sort,'luminance');consistent(s);});
 await check(prefix+': reopening and live reset keep the visible icon and sort consistent',async()=>{await page.reload();await page.waitForFunction(()=>window.sortAudit?.ready);consistent(await state());await setup();await page.evaluate(()=>{sortAudit.select('reversed');sortAudit.start('gravitationalSort');});await gesture('btnCycleSort',true);assert.equal((await state()).sort,'luminance');consistent(await state());});
 await check(prefix+': no browser exceptions',()=>assert.deepEqual(errors,[]));
 await context.close();
}}
finally{await browser.close();await new Promise(resolve=>server.close(resolve));await writeFile(out+'/results.json',JSON.stringify({palettes:PALETTES.length,methods:SORT_MODES.length,results},null,2));}
const failed=results.filter(r=>!r.passed);console.log(JSON.stringify({checks:results.length,passed:results.length-failed.length,failed:failed.length}));process.exitCode=failed.length?1:0;
