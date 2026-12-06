// Both Tree modes share the control, while retaining separate settings and replay.
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));
let source=await readFile(root+'js/app.js','utf8');
source=source.replace('      initializeApp();',`window.livingTest={
 setup(){experimentalSimulations.set('treeVariants',true);pauseLife();resetArmedState();cycleMemory.clear();n=61;initializeBoardAndCanvas(true);boardState.forEach(t=>{t.k=t.v=0;t.isGold=false;});selectedColorIndex=paletteLen()-1;selectedColor=palette()[selectedColorIndex];isRainbowModeActive=false;treeRules={...DEFAULT_TREE_RULES};isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();renderToScreen(null);},
 state:()=>({project:getCurrentState(),rules:getTreeRules(),prefs:getWorkspaceSettings(),gen:currentGenerationCount,playing:isLifePlaying,active:armedSimulation,loaded:isMacroLoaded,logs:[...artRecipeLog]}),
 settings:()=>treeSettingsUI.open(),pause:pauseLife,recipe:async()=>await createArtRecipeFile().text(),
 checkpoint(){artRecipeLog=[];history=[];future=[];historyRecipeCursor=0;logCurrentStateAsInit();},
 handoff(){handleEvolutionTap('gravitationalSort',cycleGravitationalSortMode);}
 };initializeApp().then(()=>livingTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const f=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');res.end(f==='js/app.js'?source:await readFile(root+f));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:320,height:740}:{width:1280,height:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
 await context.addInitScript(()=>{localStorage.setItem('userLanguage','en');localStorage.setItem('colorGridOpeningChoice','false');});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.livingTest?.ready);await page.evaluate(()=>livingTest.setup());
 const tap=e=>touch?e.tap():e.click(),state=()=>page.evaluate(()=>livingTest.state()),button=page.locator('#btnTree'),dialog=page.locator('#treeSettingsDialog');
 const choose=async mode=>{for(let i=0;i<8;i++){const now=await state();if(now.active==='tree'&&(now.rules.mode??'classic')===mode)return;await tap(button);}assert.fail('Missing Tree mode '+mode);};
 for(let i=0;i<3;i++){if(await button.isVisible())break;await tap(page.locator('#btnEvolutionDrawerInternal'));}
 assert.equal(await button.getAttribute('data-tree-mode'),'living-f','idle default icon is Living Tree');
 await tap(button);assert.equal((await state()).rules.mode??'classic','classic','first tap selects Classic');
 await choose('classic');assert.equal((await state()).rules.mode??'classic','classic');
 await page.evaluate(()=>livingTest.settings());assert.equal(await dialog.locator('input[type=range]').count(),5);assert(!(await dialog.locator('[data-tree-group=bending]').isVisible()));await dialog.locator('#tree-curvature').fill('90');await tap(dialog.locator('[type=submit]'));
 const canvas=(await state()).project.tiles;await choose('living');assert.equal((await state()).rules.mode,'living');assert.deepEqual((await state()).project.tiles,canvas);
 assert.equal(await button.getAttribute('data-tree-mode'),'living');assert(await button.locator('.tree-living-icon').isVisible());
 await page.evaluate(()=>livingTest.settings());assert.equal(await dialog.locator('input[type=range]').count(),9);assert.equal(await dialog.locator('[data-tree-group=growth] input').count(),7);assert.equal(await dialog.locator('[data-tree-group=bending] input').count(),2);assert.equal(await dialog.locator('[data-tree-group=bending] [data-reset-bending]').count(),1);assert.equal(await dialog.locator('#tree-curvature').inputValue(),'130','Living has its own values');
 assert.equal(await dialog.locator('#tree-bending').inputValue(),'45','bending is enabled by default');
 assert.equal(await dialog.locator('#tree-bendingDelay').inputValue(),'240');
 assert.equal(await dialog.locator('#tree-bendingDelay').getAttribute('aria-valuetext'),'240 generations');
 await dialog.locator('#tree-renewal').fill('100');await dialog.locator('#tree-thickening').fill('70');
 await dialog.locator('#tree-bendingDelay').fill('720');await dialog.locator('#tree-bending').fill('80');await tap(dialog.locator('[data-reset-bending]'));
 assert.equal(await dialog.locator('#tree-bendingDelay').inputValue(),'240');assert.equal(await dialog.locator('#tree-bending').inputValue(),'45');
 assert.equal(await dialog.locator('#tree-renewal').inputValue(),'100');assert.equal(await dialog.locator('#tree-thickening').inputValue(),'70');
 await dialog.locator('#tree-bendingDelay').fill('120');await dialog.locator('#tree-bending').fill('60');await tap(dialog.locator('[type=submit]'));
 const beforeReset=(await state()).project;
 await page.evaluate(()=>livingTest.settings());await tap(dialog.locator('[data-reset-bending]'));await tap(dialog.locator('[data-cancel]'));
 assert.equal((await state()).rules.bendingDelay,120);assert.equal((await state()).rules.bending,60);assert.deepEqual((await state()).project,beforeReset,'Cancel discards bending reset without changing artwork/runtime');
 assert.equal((await state()).prefs.rules.tree.curvature,90);assert.equal((await state()).prefs.rules.tree.living.renewal,100);
 if(process.env.TREE_SETTINGS_ONLY==='1'){
  await page.evaluate(()=>livingTest.settings());assert(await dialog.locator('#treeGrowthHeading').isVisible());assert.equal(await dialog.locator('#treeBendingHeading').textContent(),'Bending');
  assert(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth));
  await mkdir('/tmp/tree-groups',{recursive:true});await dialog.screenshot({path:'/tmp/tree-groups/'+(touch?'touch':'mouse')+'-growth.png'});
  await dialog.locator('[data-reset-bending]').scrollIntoViewIfNeeded();await dialog.screenshot({path:'/tmp/tree-groups/'+(touch?'touch':'mouse')+'-bending.png'});
  await tap(dialog.locator('[data-cancel]'));
  await choose('living-a');await tap(button);assert.equal((await state()).active,null);await choose('living');assert.equal((await state()).rules.mode,'living');
  await tap(page.locator('#btnPlayPauseLife'));const pauses=(await state()).logs.filter(line=>line.includes('PAUSE')).length;
  await choose('classic');assert((await state()).playing);await choose('living');assert.equal((await state()).rules.mode,'living');assert((await state()).playing);assert.equal((await state()).logs.filter(line=>line.includes('PAUSE')).length,pauses);await page.evaluate(()=>livingTest.pause());
  assert.deepEqual(errors,[]);console.log((touch?'Touch':'Mouse')+': Classic-first cycle, growth/bending groups, settings edits, bending-only reset and Cancel passed');await context.close();continue;
 }

 await choose('classic');assert.equal((await state()).rules.curvature,90);await choose('living-a');await tap(button);assert.equal((await state()).active,null);await choose('living');assert.equal((await state()).rules.renewal,100);
 await tap(page.locator('#btnPlayPauseLife'));await page.waitForFunction(()=>livingTest.state().project.treeState?.state.living?.phase==='renewal');const foundation=await state();
 await page.waitForFunction(gen=>livingTest.state().gen>=gen+650,foundation.gen);await page.evaluate(()=>livingTest.pause());const grown=await state();
 const trunkCells=s=>s.project.tiles.slice((s.project.n-8)*s.project.n).filter(t=>t.k!==0).length;
 assert(trunkCells(grown)>trunkCells(foundation),'lower trunk visibly gains pixels');
 const newNodes=grown.project.treeState.state.living.nodes.slice(foundation.project.treeState.state.living.nodes.length);assert(newNodes.every(node=>node.order>0),'no automatic buds on the trunk');
 assert(grown.project.treeState.state.living.nodes.length>foundation.project.treeState.state.living.nodes.length);assert(grown.project.treeState.state.living.nodes.some(node=>node.width>node.base));assert.notDeepEqual(grown.project.tiles,foundation.project.tiles);
 assert(grown.project.treeState.state.living.nodes.some(node=>node.order>0&&node.py>node.y+.05),'branches visibly droop');
 await mkdir('/tmp/tree-living',{recursive:true});await page.screenshot({path:'/tmp/tree-living/'+(touch?'touch':'mouse')+'.png'});
 await page.evaluate(()=>livingTest.settings());await dialog.locator('#tree-bendingDelay').fill('720');await dialog.locator('#tree-bending').fill('80');await tap(dialog.locator('[type=submit]'));
 const beforeDefault=await state();await page.evaluate(()=>livingTest.settings());await tap(dialog.locator('[data-reset-bending]'));await tap(dialog.locator('[type=submit]'));
 const reset=await state();assert.deepEqual(reset.rules,{...beforeDefault.rules,bendingDelay:240,bending:45});assert.deepEqual(reset.project.tiles,beforeDefault.project.tiles);assert.deepEqual(reset.project.treeState.state,beforeDefault.project.treeState.state,'bending reset never resets branch ages or runtime');
 await page.evaluate(()=>livingTest.settings());await dialog.locator('#tree-curvature').fill('95');await tap(dialog.locator('[type=submit]'));const kept=(await state()).rules;
 await tap(page.locator('#btnUndo'));assert.deepEqual((await state()).rules,kept);await tap(page.locator('#btnRedo'));assert.deepEqual((await state()).rules,kept);assert.deepEqual((await state()).project.tiles,grown.project.tiles);
 const replay=async(name,text)=>{await page.locator('#projectFileInput').setInputFiles({name,mimeType:'text/plain',buffer:Buffer.from(text)});await page.waitForFunction(()=>livingTest.state().loaded);await tap(page.locator('#btnMacroPlay'));await page.waitForFunction(()=>!livingTest.state().loaded,null,{timeout:45000});};
 let expected=await state();await replay('living.txt',await page.evaluate(()=>livingTest.recipe()));assert.deepEqual((await state()).project.tiles,expected.project.tiles);assert.deepEqual((await state()).project.treeState.state,expected.project.treeState.state);assert.deepEqual((await state()).rules,kept);
 await tap(page.locator('#btnPlayPauseLife'));await page.evaluate(()=>livingTest.checkpoint());const start=(await state()).gen;await page.waitForFunction(gen=>livingTest.state().gen>=gen+40,start);await page.evaluate(()=>livingTest.pause());
 expected=await state();await replay('living-middle.txt',await page.evaluate(()=>livingTest.recipe()));assert.deepEqual((await state()).project.treeState.state,expected.project.treeState.state);assert.deepEqual((await state()).project.tiles,expected.project.tiles);
 // Cycling a running Tree skips Off and keeps the running generation clock.
 await tap(page.locator('#btnPlayPauseLife'));const before=await state();await choose('classic');const after=await state();assert(after.playing);assert.equal(after.rules.mode??'classic','classic');assert(after.gen>=before.gen);assert.equal(after.logs.filter(l=>l.includes('PAUSE')).length,before.logs.filter(l=>l.includes('PAUSE')).length);
 await choose('living');assert.equal((await state()).rules.mode,'living');await page.evaluate(()=>livingTest.handoff());assert.equal((await state()).active,'gravitationalSort');assert((await state()).playing);
 if(touch){const box=await button.boundingBox(),cdp=await context.newCDPSession(page),x=box.x+box.width/2,y=box.y+box.height/2;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await page.waitForTimeout(650);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();const strip=page.locator('#evolutionPrepareStrip');assert.equal(await strip.locator('button').count(),6);await tap(strip.locator('[data-mode="classic"]'));assert.equal((await state()).active,'gravitationalSort','default strip choice only prepares');}
 await tap(button);assert.equal((await state()).active,'tree');assert((await state()).playing);
 await page.evaluate(()=>livingTest.pause());
 assert.deepEqual(errors,[]);console.log((touch?'Touch 320px':'Mouse')+': Tree cycle, independent mode settings, renewal/thickening, live handoff, Undo/Redo and full/mid-run replay passed');await context.close();
}}finally{await browser.close();await new Promise(r=>server.close(r));}
