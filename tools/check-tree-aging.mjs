import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright'),root=fileURLToPath(new URL('../dist/',import.meta.url));
const mode='living-h';
const out='/workspace/tree-aging-review';await mkdir(out,{recursive:true});
let source=await readFile(root+'js/app.js','utf8');
source="import {canopyBladeCycle} from './simulations/tree-canopy-staggered.js';\nimport {canopyLeafCycle} from './simulations/tree-canopy.js';\nimport {treeFruitCycle} from './simulations/tree-orchard.js';\nimport {seasonalLeafClock} from './simulations/tree-seasons.js';\n"+source;
source=source.replace('      initializeApp();',`window.lushTest={
 setup(size,seed){pauseLife();resetArmedState();cycleMemory.clear();experimentalSimulations.set('treeVariants',true);activePaletteIndex=0;C.PALETTES[0].colors=['#101815','#9b6a45','#426b35','#86d669','#ce3b55','#edce64','#aa69ca','#e5d9b8'];C.PALETTES[0].originalColors=[...C.PALETTES[0].colors];n=size;separatorPx=0;separatorIsSnapshot=true;initializeBoardAndCanvas(true);boardState.forEach(t=>{t.k=t.v=0;t.isGold=false;});selectedColorIndex=1;selectedColor=palette()[1];isRainbowModeActive=false;treeRules={...DEFAULT_TREE_RULES};isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');armSimulation('tree');selectTreeMode('${mode}');treeState=createTreeState(n,seed);renderToScreen(null);},
 advance(target){while(treeState.steps<target)boardState=runTreeEvolution({n,currentBoardState:boardState,currentPalette:palette()});renderToScreen(null);},
 stats(){const l=treeState.living;return {steps:treeState.steps,clock:l?.clock??0,generation:currentGenerationCount,playing:isLifePlaying,loaded:isMacroLoaded,phase:l?.phase,nodes:l?.nodes.length??0,leaves:l?.leaves.length??0,active:l?.leaves.filter(leaf=>l.version>=15?leaf.blades.some((_,slot)=>canopyBladeCycle(leaf,slot).phase!=='rest'):canopyLeafCycle(leaf,seasonalLeafClock(leaf,l.clock)).phase!=='rest').length??0,fruits:l?.fruits.reduce((s,f)=>{const phase=treeFruitCycle(f).phase;s[phase]=(s[phase]??0)+1;return s;},{}),fallen:l?.fallingLeaves.length??0,ground:l?.groundLeaves.length??0,fruitFall:l?.fallenFruits.filter(f=>f.landedAt===undefined).length??0,fruitGround:l?.fallenFruits.filter(f=>f.landedAt!==undefined).length??0,colors:new Set(boardState.map(t=>t.k)).size,painted:boardState.filter(t=>t.k!==0).length};},
 state:()=>({project:getCurrentState(),rules:getTreeRules(),prefs:treeRules,fRules:treeModeRules(treeRules,'living-f'),pixels:boardState.map(t=>palette()[t.k])}),settings:()=>treeSettingsUI.open(),pause:pauseLife,sort:()=>selectSortMethod('reversed'),
 checkpoint(){history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();},recipe:async()=>await createArtRecipeFile().text(),saveProfile:()=>document.getElementById('btnProfileSave').click()
 };initializeApp().then(()=>lushTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(file==='js/app.js'?source:await readFile(root+file));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}),reports=[];
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:320,height:740}:{width:1200,height:960},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});await context.addInitScript(lang=>{localStorage.setItem('userLanguage',lang);localStorage.setItem('colorGridOpeningChoice','false');},touch?'he':'en');
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.lushTest?.ready);await page.evaluate(()=>lushTest.setup(61,1234));
 const tap=e=>touch?e.tap():e.click(),state=()=>page.evaluate(()=>lushTest.state()),stats=()=>page.evaluate(()=>lushTest.stats()),dialog=page.locator('#treeSettingsDialog'),label=touch?'touch':'mouse';
 const aging=async(value,save=true)=>{await page.evaluate(()=>lushTest.settings());await tap(dialog.locator('.tree-advanced summary'));await tap(dialog.locator('[data-tree-tab=aging]'));assert.equal(await dialog.locator('#tree-agingEnabled').isChecked(),Boolean((await state()).rules.agingEnabled));await dialog.locator('#tree-agingEnabled').setChecked(value);await tap(dialog.locator(save?'[type=submit]':'[data-cancel]'));};
 assert.equal((await state()).rules.agingEnabled,true);await aging(false,false);assert.equal((await state()).rules.agingEnabled,true);
 await aging(true);assert.equal((await state()).rules.agingEnabled,true);
 await page.evaluate(()=>lushTest.settings());await tap(dialog.locator('.tree-advanced summary'));await tap(dialog.locator('[data-tree-tab=seasons]'));await dialog.locator('#tree-seasonLength').fill('300');await tap(dialog.locator('[type=submit]'));
 await page.evaluate(()=>lushTest.settings());await tap(dialog.locator('.tree-advanced summary'));await tap(dialog.locator('[data-tree-tab=aging]'));await dialog.screenshot({path:out+'/'+label+'-aging.png'});assert(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth));await tap(dialog.locator('[data-cancel]'));
 const advance=async target=>{let steps=(await stats()).steps;while(steps<target){const next=Math.min(target,steps+60);await page.evaluate(t=>lushTest.advance(t),next);steps=next;}};
 // Exercise actual generations through sag, retirement and replacement growth.
 await advance(6000);const old=await state(),runtime=old.project.treeState.state.living;
 assert(runtime.aging.started);assert(runtime.aging.retired>0);assert(runtime.aging.renewed>0);assert(runtime.nodes.some(v=>v.senescenceAge>0));assert(runtime.nodes.some(v=>v.born>3000));
 await page.locator('#boardCanvas').screenshot({path:out+'/'+label+'-6000.png'});
 await page.evaluate(()=>lushTest.checkpoint());await tap(page.locator('#btnPlayPauseLife'));const gen=(await stats()).generation;await page.waitForFunction(g=>lushTest.stats().generation>=g+25,gen);await page.evaluate(()=>lushTest.pause());const artwork=(await state()).project.tiles;
 await aging(false);await tap(page.locator('#btnUndo'));assert.equal((await state()).rules.agingEnabled,false);await tap(page.locator('#btnRedo'));assert.equal((await state()).rules.agingEnabled,false);assert.deepEqual((await state()).project.tiles,artwork);
 await aging(true);const expected=await state(),recipe=await page.evaluate(()=>lushTest.recipe());
 assert(recipe.includes('agingEnabled'));await page.locator('#projectFileInput').setInputFiles({name:'tree-aging.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});await page.waitForFunction(()=>lushTest.stats().loaded);await tap(page.locator('#btnMacroPlay'));await page.waitForFunction(()=>!lushTest.stats().loaded,null,{timeout:120000});assert.deepEqual((await state()).project.treeState.state,expected.project.treeState.state);assert.deepEqual((await state()).project.tiles,expected.project.tiles);assert.deepEqual((await state()).prefs,expected.prefs);
 const before=await state();await page.evaluate(()=>lushTest.sort());assert.deepEqual((await state()).pixels,before.pixels);
 await page.evaluate(()=>lushTest.saveProfile());await page.reload();await page.waitForFunction(()=>window.lushTest?.ready);assert.equal((await state()).prefs.lushH.agingEnabled,true);
 reports.push({label,steps:old.project.treeState.state.steps,aging:runtime.aging});
 assert.deepEqual(errors,[]);console.log(label+': aging UI, actual long-run sag/retirement/regrowth, history preference retention, exact macro, sorting and profile reopening passed');await context.close();
 }await writeFile(out+'/results.json',JSON.stringify(reports,null,2));
}finally{await browser.close();await new Promise(r=>server.close(r));}
