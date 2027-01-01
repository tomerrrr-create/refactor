import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright'),root=fileURLToPath(new URL('../dist/',import.meta.url));
let source=await readFile(root+'js/app.js','utf8');
source=source.replace('      initializeApp();',`window.treeAvailability={
 setup(){pauseLife();resetArmedState();cycleMemory.clear();n=81;initializeBoardAndCanvas(true);boardState.forEach(t=>{t.k=t.v=0;t.isGold=false;});selectedColorIndex=paletteLen()-1;selectedColor=palette()[selectedColorIndex];isRainbowModeActive=false;treeRules={...DEFAULT_TREE_RULES};isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');},
 state:()=>({active:armedSimulation,rules:getTreeRules(),prefs:treeRules,modes:evolutionPreviewCycle('tree'),playing:isLifePlaying,gen:currentGenerationCount,project:getCurrentState(),loaded:isMacroLoaded}),
 handoff:()=>handleEvolutionTap('gravitationalSort',cycleGravitationalSortMode),pause:pauseLife,
 fresh(){pauseLife();n=81;initializeBoardAndCanvas(true);boardState.forEach(t=>{t.k=t.v=0;t.isGold=false;});treeState=createTreeState(n,1234);for(let i=0;i<200;i++)boardState=runTreeEvolution({n,currentBoardState:boardState,currentPalette:palette()});history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();renderToScreen(null);},
 recipe:async()=>await createArtRecipeFile().text(),icon:()=>captureMacroActivityIcon(dom.btnTree)?.node.outerHTML,
 legacy:()=>selectTreeMode('classic'),
 step(){boardState=runTreeEvolution({n,currentBoardState:boardState,currentPalette:palette()});},
 applyMode(mode,flag){const settings=getWorkspaceSettings();settings.rules.tree=selectTreePreferencesMode(treeRules,mode);settings.simulationPreferences.treeVariantsVisible=flag;settings.simulationPreferences.treeVisible=false;applyWorkspacePreferences(settings);updateTreeButtonUI();},
 selectProfile:index=>document.querySelectorAll('[data-profile-choice]')[index].click()
 };initializeApp().then(()=>treeAvailability.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const f=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');res.end(f==='js/app.js'?source:await readFile(root+f));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});await mkdir('/tmp/tree-availability',{recursive:true});
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:320,height:740}:{width:1200,height:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});await context.addInitScript(()=>{localStorage.setItem('userLanguage','en');localStorage.setItem('colorGridOpeningChoice','false');localStorage.setItem('colorGridPrepareStripMouse','true');});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.treeAvailability?.ready);await page.evaluate(()=>treeAvailability.setup());
 const tap=e=>touch?e.tap():e.click(),state=()=>page.evaluate(()=>treeAvailability.state()),button=page.locator('#btnTree'),strip=page.locator('#evolutionPrepareStrip');
 const showTree=async()=>{for(let i=0;i<3&&!await button.isVisible();i++)await tap(page.locator('#btnEvolutionDrawerInternal'));};await showTree();
 const hold=async()=>{const box=await button.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await page.waitForTimeout(650);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}else{await page.mouse.move(x,y);await page.mouse.down();await page.waitForTimeout(650);await page.mouse.up();}};
 assert.deepEqual((await state()).modes,['living-h','living-f']);assert.equal(await button.getAttribute('data-tree-mode'),'living-h');assert(await button.locator('.tree-h-icon').isVisible());assert(!(await button.locator('.tree-variant-label').isVisible()));
 for(const mode of ['living-h','living-f','off','living-h']){await tap(button);assert.equal((await state()).active==='tree'?(await state()).rules.mode:'off',mode);}
 await tap(page.locator('#btnPlayPauseLife'));let gen=(await state()).gen;await page.waitForFunction(g=>treeAvailability.state().gen>=g+15,gen);
 await tap(button);assert.equal((await state()).rules.mode,'living-f');assert((await state()).playing);
 await tap(button);assert.equal((await state()).rules.mode,'living-h');assert((await state()).playing);assert(await button.locator('.tree-h-icon').isVisible());assert(!(await button.locator('.tree-variant-label').isVisible()));assert((await page.evaluate(()=>treeAvailability.icon())).includes('M20 40h4'));
 await page.evaluate(()=>treeAvailability.pause());await page.evaluate(()=>treeAvailability.applyMode('living-h',false));assert.equal((await state()).rules.mode,'living-h');await page.evaluate(()=>treeAvailability.step());assert.equal((await state()).project.treeState.state.living.version,15);await page.evaluate(()=>treeAvailability.applyMode('living-f',false));await page.evaluate(()=>treeAvailability.step());assert.equal((await state()).project.treeState.state.living.version,13);for(const legacy of ['classic','living-a','living','living-c','living-d','living-e','living-g']){await page.evaluate(mode=>treeAvailability.applyMode(mode,true),legacy);assert.equal((await state()).rules.mode,'living-h','archived profile modes fall back despite legacy visibility flags');}
 await page.evaluate(()=>treeAvailability.legacy());await page.evaluate(()=>treeAvailability.fresh());await tap(page.locator('#btnPlayPauseLife'));gen=(await state()).gen;await page.waitForFunction(g=>treeAvailability.state().gen>=g+20,gen);await page.evaluate(()=>treeAvailability.pause());const legacy=await state(),recipe=await page.evaluate(()=>treeAvailability.recipe());
 await page.locator('#projectFileInput').setInputFiles({name:'classic-comparison.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});await page.waitForFunction(()=>treeAvailability.state().loaded);await tap(page.locator('#btnMacroPlay'));await page.waitForFunction(()=>!treeAvailability.state().loaded,null,{timeout:45000});assert.deepEqual((await state()).project.tiles,legacy.project.tiles);assert.deepEqual((await state()).project.treeState.state,legacy.project.treeState.state);
 await tap(page.locator('#btnPlayPauseLife'));await page.evaluate(()=>treeAvailability.handoff());await showTree();await hold();
 assert.deepEqual(await strip.locator('[data-mode]').evaluateAll(items=>items.map(item=>item.dataset.mode)),['living-h','living-f']);
 assert.equal(await strip.locator('[data-mode="living-h"] path[d^="M20 40h4"]').count(),1);
 await tap(strip.locator('[data-mode="living-f"]'));
 assert.equal((await state()).active,'gravitationalSort');
 assert.equal(await button.getAttribute('data-tree-mode'),'living-f');
 await tap(button);assert.equal((await state()).rules.mode,'living-f');assert((await state()).playing);
 await page.evaluate(()=>treeAvailability.pause());assert.deepEqual(errors,[]);await context.close();
 console.log((touch?'Touch 320px':'Mouse')+': H/F cycle and strip, archived profile fallback and exact Classic macro passed');
}}finally{await browser.close();await new Promise(r=>server.close(r));}
