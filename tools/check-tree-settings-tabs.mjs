import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {treePresetsForMode} from '../js/tree-settings.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright'),root=fileURLToPath(new URL('../dist/',import.meta.url));
const mode='living-h';
const long=false,out='/workspace/tree-settings-tabs-review';await mkdir(out,{recursive:true});
let source=await readFile(root+'js/app.js','utf8');
source="import {canopyBladeCycle} from './simulations/tree-canopy-staggered.js';\nimport {canopyLeafCycle} from './simulations/tree-canopy.js';\nimport {treeFruitCycle} from './simulations/tree-orchard.js';\nimport {seasonalLeafClock} from './simulations/tree-seasons.js';\n"+source;
source=source.replace('      initializeApp();',`window.lushTest={
 setup(size,seed){pauseLife();resetArmedState();cycleMemory.clear();experimentalSimulations.set('treeVariants',true);activePaletteIndex=0;C.PALETTES[0].colors=['#101815','#9b6a45','#426b35','#86d669','#ce3b55','#edce64','#aa69ca','#e5d9b8'];C.PALETTES[0].originalColors=[...C.PALETTES[0].colors];n=size;separatorPx=0;separatorIsSnapshot=true;initializeBoardAndCanvas(true);boardState.forEach(t=>{t.k=t.v=0;t.isGold=false;});selectedColorIndex=1;selectedColor=palette()[1];isRainbowModeActive=false;treeRules={...DEFAULT_TREE_RULES};isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');armSimulation('tree');selectTreeMode('${mode}');treeState=createTreeState(n,seed);renderToScreen(null);},
 advance(target){while(treeState.steps<target)boardState=runTreeEvolution({n,currentBoardState:boardState,currentPalette:palette()});renderToScreen(null);},
 stats(){const l=treeState.living;return {steps:treeState.steps,clock:l?.clock??0,generation:currentGenerationCount,playing:isLifePlaying,loaded:isMacroLoaded,phase:l?.phase,nodes:l?.nodes.length??0,leaves:l?.leaves.length??0,active:l?.leaves.filter(leaf=>l.version>=15?leaf.blades.some((_,slot)=>canopyBladeCycle(leaf,slot).phase!=='rest'):canopyLeafCycle(leaf,seasonalLeafClock(leaf,l.clock)).phase!=='rest').length??0,fruits:l?.fruits.reduce((s,f)=>{const phase=treeFruitCycle(f).phase;s[phase]=(s[phase]??0)+1;return s;},{}),fallen:l?.fallingLeaves.length??0,ground:l?.groundLeaves.length??0,fruitFall:l?.fallenFruits.filter(f=>f.landedAt===undefined).length??0,fruitGround:l?.fallenFruits.filter(f=>f.landedAt!==undefined).length??0,colors:new Set(boardState.map(t=>t.k)).size,painted:boardState.filter(t=>t.k!==0).length};},
 state:()=>({project:getCurrentState(),rules:getTreeRules(),prefs:treeRules,fRules:treeModeRules(treeRules,'living-f'),pixels:boardState.map(t=>palette()[t.k])}),selectMode:selectTreeMode,settings:()=>treeSettingsUI.open(),pause:pauseLife,sort:()=>selectSortMethod('reversed'),
 checkpoint(){history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();},recipe:async()=>await createArtRecipeFile().text(),saveProfile:()=>document.getElementById('btnProfileSave').click()
 };initializeApp().then(()=>lushTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(file==='js/app.js'?source:await readFile(root+file));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}),reports=[];
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:320,height:740}:{width:1200,height:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});await context.addInitScript(lang=>{localStorage.setItem('userLanguage',lang);localStorage.setItem('colorGridOpeningChoice','false');},touch?'he':'en');
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.lushTest?.ready);await page.evaluate(()=>lushTest.setup(81,1234));
 const tap=e=>touch?e.tap():e.click(),state=()=>page.evaluate(()=>lushTest.state()),dialog=page.locator('#treeSettingsDialog'),label=touch?'touch':'mouse',tab=async group=>{await tap(dialog.locator('[data-tree-tab='+group+']'));assert.equal(await dialog.locator('[role=tabpanel]:visible').count(),1);};
 const tuning=dialog.locator('.tree-advanced summary');
 const openAdvanced=async()=>{
  await page.evaluate(()=>lushTest.settings());
  assert.equal(await dialog.locator('[role=tab]:visible').count(),0);
  await tap(tuning);
 };
 const initial=await state();
 await page.evaluate(()=>lushTest.settings());
 assert.equal(await dialog.locator('[data-tree-preset]:visible').count(),4);
 assert.equal(await dialog.locator('[data-tree-setting]:visible').count(),0);
 await dialog.screenshot({path:out+'/'+label+'-collapsed.png'});
 await tap(tuning);
 assert.equal(await dialog.locator('[role=tab]:visible').count(),8);
 assert.equal(await dialog.locator('[role=tablist]').getAttribute('aria-orientation'),'vertical');
 assert.equal(await dialog.locator('[role=tab][aria-selected=true]').getAttribute('data-tree-tab'),'growth');
 const categories=await dialog.locator('[role=tablist]').boundingBox();
 const content=await dialog.locator('[role=tabpanel]:visible').boundingBox();
 assert(categories.x+categories.width<=content.x,'topics stay on the physical left');
 for(const group of ['growth','branching','renewal','bending','foliage','fruit','seasons','aging']){
  await tab(group);
  const panel=dialog.locator('[data-tree-group='+group+']');
  assert(!(await panel.locator('.tree-topic-intro').isVisible()));
  assert((await panel.locator('input').count())<=3);
  for(const input of await panel.locator('input').all()){
   const help=await input.getAttribute('aria-describedby');
   const description=await page.locator('#'+help).textContent();
   assert(description.length>0&&description.length<70);
  }
  assert(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth));
  if(['growth','bending','foliage'].includes(group))await dialog.screenshot({path:out+'/'+label+'-'+group+'.png'});
 }
 await tap(dialog.locator('[data-cancel]'));assert.deepEqual((await state()).prefs,initial.prefs);assert.deepEqual((await state()).project,initial.project);
 await openAdvanced();await tab('growth');await dialog.locator('#tree-trunkWidth').fill('5.5');await tab('branching');await dialog.locator('#tree-branchChance').fill('40');await tab('renewal');await dialog.locator('#tree-renewal').fill('60');await tab('bending');await dialog.locator('#tree-bending').fill('80');await dialog.locator('#tree-bendingDelay').fill('720');await tap(dialog.locator('[data-reset-bending]'));assert.equal(await dialog.locator('#tree-bending').inputValue(),'35');assert.equal(await dialog.locator('#tree-bendingDelay').inputValue(),'360');await tab('growth');assert.equal(await dialog.locator('#tree-trunkWidth').inputValue(),'5.5');await tap(tuning);assert.equal(await dialog.locator('[data-tree-setting]:visible').count(),0);await tap(tuning);assert.equal(await dialog.locator('#tree-trunkWidth').inputValue(),'5.5');await tap(dialog.locator('[type=submit]'));
 const saved=await state();assert.equal(saved.rules.trunkWidth,5.5);assert.equal(saved.rules.branchChance,40);assert.equal(saved.rules.renewal,60);assert.equal(saved.rules.bending,35);assert.deepEqual(saved.project.tiles,initial.project.tiles);assert.deepEqual(saved.project.treeState.state,initial.project.treeState.state);
 await openAdvanced();await tab('foliage');await tap(dialog.locator('[data-reset]'));await tap(dialog.locator('[data-cancel]'));assert.deepEqual((await state()).prefs,saved.prefs);
 await openAdvanced();await tab('growth');await dialog.locator('[data-tree-tab=growth]').focus();await page.keyboard.press('ArrowDown');assert.equal(await dialog.locator('[role=tab][aria-selected=true]').getAttribute('data-tree-tab'),'branching');await page.keyboard.press('End');assert.equal(await dialog.locator('[role=tab][aria-selected=true]').getAttribute('data-tree-tab'),'aging');await page.keyboard.press('Home');assert.equal(await dialog.locator('[role=tab][aria-selected=true]').getAttribute('data-tree-tab'),'growth');await tap(dialog.locator('[data-cancel]'));
 await tap(page.locator('#btnPlayPauseLife'));await page.waitForFunction(()=>lushTest.stats().generation>10);await openAdvanced();await tab('foliage');await dialog.locator('#tree-leafDensity').fill('77');await tap(dialog.locator('[type=submit]'));assert((await page.evaluate(()=>lushTest.stats())).playing);await page.evaluate(()=>lushTest.pause());await tap(page.locator('#btnUndo'));assert.equal((await state()).rules.leafDensity,77);await tap(page.locator('#btnRedo'));assert.equal((await state()).rules.leafDensity,77);
 await page.evaluate(()=>lushTest.saveProfile());await page.reload();await page.waitForFunction(()=>window.lushTest?.ready);assert.equal((await state()).prefs.lushH.leafDensity,77);
 for(const mode of ['living-f','living-h']){
  const presets=treePresetsForMode(mode),rendered=new Set();
  const preset=id=>dialog.locator('[data-tree-preset="'+id+'"]');
  for(const {id,rules} of presets){
   await page.evaluate(m=>{lushTest.setup(81,1234);lushTest.selectMode(m);lushTest.settings();},mode);
   const original=await state();
   assert.equal(await preset('default').getAttribute('aria-pressed'),'true');
   assert.deepEqual(await dialog.locator('[data-tree-preset]:visible').evaluateAll(items=>items.map(item=>item.dataset.treePreset)),presets.map(p=>p.id));
   assert.equal(await dialog.locator('[data-tree-setting]:visible').count(),0);
   await tap(preset(id));
   assert.equal(await preset(id).getAttribute('aria-pressed'),'true');
   await tap(tuning);
   assert.equal(await dialog.locator('[role=tablist]').getAttribute('aria-orientation'),'vertical');
   assert.equal(await dialog.locator('[role=tab]:visible').count(),mode==='living-h'?8:6);
   const sidebar=await dialog.locator('[role=tablist]').boundingBox();
   const panel=await dialog.locator('[role=tabpanel]:visible').boundingBox();
   assert(sidebar.x+sidebar.width<=panel.x);
   assert(!(await dialog.locator('[role=tabpanel]:visible .tree-topic-intro').isVisible()));
   assert.equal(await dialog.locator('#tree-trunkWidth').inputValue(),String(rules.trunkWidth));
   assert.deepEqual((await state()).rules,original.rules);
   assert(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth));
   if(id===presets[1].id) await dialog.screenshot({path:out+'/'+label+'-'+mode+'-presets.png'});
   await tap(dialog.locator('[data-cancel]'));
   assert.deepEqual((await state()).prefs,original.prefs);
   await page.evaluate(()=>lushTest.settings());
   await tap(preset(id));
   await tap(dialog.locator('[type=submit]'));
   const saved=await state();
   for(const [key,value] of Object.entries(rules)) assert.equal(saved.rules[key],value,id+' '+key);
   assert.deepEqual(saved.project.tiles,original.project.tiles);
   assert.deepEqual(saved.project.treeState.state,original.project.treeState.state);
   if(!touch){
    await page.evaluate(age=>lushTest.advance(age),mode==='living-h'?650:360);
    rendered.add(JSON.stringify((await state()).pixels));
    await page.locator('#boardCanvas').screenshot({path:out+'/'+mode+'-'+id+'.png'});
   }
   await page.evaluate(()=>lushTest.settings());
   assert.equal(await preset(id).getAttribute('aria-pressed'),'true');
   await tap(preset('default'));
   await tap(dialog.locator('[type=submit]'));
   assert.deepEqual((await state()).rules,original.rules);
  }
  if(!touch) assert.equal(rendered.size,presets.length,mode+' seeded images are distinct');
 }
 await page.evaluate(()=>{lushTest.selectMode('living-a');lushTest.settings();});
 assert.equal(await dialog.locator('[role=tab]:visible').count(),4);
 assert.equal(await dialog.locator('[data-tree-preset]:visible').count(),0);
 assert(!(await tuning.isVisible()));
 await tap(dialog.locator('[data-cancel]'));
 assert.deepEqual(errors,[]);console.log(label+': collapsed presets, vertical navigation, compact descriptions, draft retention, Save/Cancel/Reset, keyboard, live save, history and profile reopening passed');await context.close();
 }}finally{await browser.close();await new Promise(r=>server.close(r));}
