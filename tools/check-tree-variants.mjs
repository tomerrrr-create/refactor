import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));let source=await readFile(root+'js/app.js','utf8');
source=source.replace('      initializeApp();',`window.variantTest={
 setup(){pauseLife();resetArmedState();cycleMemory.clear();treeRules={...DEFAULT_TREE_RULES};experimentalSimulations.set('treeVariants',true);isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');},
 fresh(){pauseLife();n=81;initializeBoardAndCanvas(true);boardState.forEach(t=>{t.k=t.v=0;t.isGold=false;});selectedColorIndex=paletteLen()-1;selectedColor=palette()[selectedColorIndex];isRainbowModeActive=false;treeState=createTreeState(n,1234);for(let i=0;i<850;i++)boardState=runTreeEvolution({n,currentBoardState:boardState,currentPalette:palette()});history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();renderToScreen(null);},
 state:()=>({active:armedSimulation,rules:getTreeRules(),project:getCurrentState(),gen:currentGenerationCount,playing:isLifePlaying,loaded:isMacroLoaded}),
 pause:pauseLife,recipe:async()=>await createArtRecipeFile().text(),settings:()=>treeSettingsUI.open(),handoff:()=>handleEvolutionTap('gravitationalSort',cycleGravitationalSortMode)
 };initializeApp().then(()=>variantTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const f=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');res.end(f==='js/app.js'?source:await readFile(root+f));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
 await context.addInitScript(()=>{localStorage.setItem('userLanguage','en');localStorage.setItem('colorGridOpeningChoice','false');localStorage.setItem('colorGridPrepareStripMouse','true');});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.variantTest?.ready);await page.evaluate(()=>variantTest.setup());
 const tap=e=>touch?e.tap():e.click(),button=page.locator('#btnTree'),state=()=>page.evaluate(()=>variantTest.state());
 for(let i=0;i<3&&!await button.isVisible();i++)await tap(page.locator('#btnEvolutionDrawerInternal'));
 for(const mode of ['living-f','living-g','living-h','classic','living-e','living-d','living-c','living','living-a','off','living-f']){await tap(button);const current=await state();assert.equal(current.active==='tree'?(current.rules.mode??'classic'):'off',mode);if(mode!=='off')assert.equal(await button.getAttribute('data-tree-mode'),mode);}
 for(const [mode,version,letter] of [['living-h',15,'H'],['living-g',14,'G'],['living-f',13,'F'],['living-e',12,'E'],['living-d',7,'D'],['living-c',6,'C'],['living',5,'B'],['living-a',4,'A']]){
  for(let i=0;i<10&&(await state()).rules.mode!==mode;i++)await tap(button);
  assert.equal((await state()).rules.mode,mode);if(letter==='F'){assert(await button.locator('.tree-f-icon').isVisible());assert(!(await button.locator('.tree-variant-label').isVisible()));}else assert.equal(await button.locator('.tree-variant-label').textContent(),({A:'א׳',B:'ב׳',C:'ג׳',D:'ד׳',E:'ה׳',G:'ז׳',H:'ח׳'})[letter]);
  await page.evaluate(()=>variantTest.settings());const dialog=page.locator('#treeSettingsDialog');assert((await dialog.locator('h2').textContent()).includes(letter==='F'?'Living Tree':letter));assert.equal(await dialog.locator('input[type=range]').count(),['living-g','living-h'].includes(mode)?15:['living-e','living-f'].includes(mode)?12:9);await tap(dialog.locator('[data-cancel]'));
  await page.evaluate(()=>variantTest.fresh());assert.equal((await state()).project.treeState.state.living.version,version);
  await mkdir('/tmp/tree-variants',{recursive:true});await page.screenshot({path:'/tmp/tree-variants/'+(touch?'touch-':'mouse-')+letter+'.png'});
  await tap(page.locator('#btnPlayPauseLife'));const gen=(await state()).gen;await page.waitForFunction(gen=>variantTest.state().gen>=gen+25,gen);await page.evaluate(()=>variantTest.pause());
  const expected=await state();await tap(page.locator('#btnUndo'));assert.equal((await state()).rules.mode,mode);await tap(page.locator('#btnRedo'));assert.deepEqual((await state()).project.tiles,expected.project.tiles);assert.deepEqual((await state()).rules,expected.rules);
  const recipe=await page.evaluate(()=>variantTest.recipe());await page.locator('#projectFileInput').setInputFiles({name:'variant.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});await page.waitForFunction(()=>variantTest.state().loaded);await tap(page.locator('#btnMacroPlay'));await page.waitForFunction(()=>!variantTest.state().loaded,null,{timeout:45000});
  assert.deepEqual((await state()).project.treeState.state,expected.project.treeState.state);assert.deepEqual((await state()).project.tiles,expected.project.tiles);assert.deepEqual((await state()).rules,expected.rules);
 }
 await tap(page.locator('#btnPlayPauseLife'));await page.evaluate(()=>variantTest.handoff());const box=await button.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
 if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await page.waitForTimeout(650);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}else{await page.mouse.move(x,y);await page.mouse.down();await page.waitForTimeout(650);await page.mouse.up();}
 const strip=page.locator('#evolutionPrepareStrip');assert.equal(await strip.locator('button').count(),9);
 for(const [mode,letter]of [['living-a','א׳'],['living','ב׳'],['living-c','ג׳'],['living-d','ד׳'],['living-e','ה׳'],['living-g','ז׳'],['living-h','ח׳']])assert.equal(await strip.locator('[data-mode="'+mode+'"] text').textContent(),letter);
 assert.equal(await strip.locator('[data-mode="living-f"] path[d^="M20.3 40"]').count(),1);
 await tap(strip.locator('[data-mode="living-a"]'));assert.equal((await state()).active,'gravitationalSort');assert.equal(await button.getAttribute('data-tree-mode'),'living-a');await tap(button);assert.equal((await state()).rules.mode,'living-a');assert((await state()).playing);
 await page.evaluate(()=>variantTest.pause());assert.deepEqual(errors,[]);console.log((touch?'Touch':'Mouse')+': F/G/H/Classic/E/D/C/B/A cycle, letter icons/settings, exact mid-run recipes, Undo/Redo and preparation strip passed');await context.close();
}}finally{await browser.close();await new Promise(r=>server.close(r));}
