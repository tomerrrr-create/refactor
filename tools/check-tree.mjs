// The standalone Tree simulation uses real controls and the existing recipe player.
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));
let source=await readFile(root+'js/app.js','utf8');
source=source.replace('      initializeApp();',`window.treeTest={
 setup(){pauseLife();resetArmedState();cycleMemory.clear();n=121;initializeBoardAndCanvas(true);boardState.forEach(t=>{t.k=t.v=0;t.isGold=false;});selectedColorIndex=paletteLen()-1;selectedColor=palette()[selectedColorIndex];isRainbowModeActive=false;contourRules={sensitivity:75,lineColor:'brush',growth:{...INITIAL_CRACKS_GROWTH}};treeRules={...DEFAULT_TREE_RULES};isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();renderToScreen(null);updateColorPickerButtonUI();},
 state:()=>({project:getCurrentState(),logs:[...artRecipeLog],playing:isLifePlaying,gen:currentGenerationCount,loaded:isMacroLoaded,growth:getTreeRules(),cracks:getCracksGrowth(),armed:armedSimulation,prefs:getWorkspaceSettings()}),
 classic:()=>selectTreeMode('classic'),pause:pauseLife,settings:()=>treeSettingsUI.open(),recipe:async()=>await createArtRecipeFile().text(),
 checkpoint(){artRecipeLog=[];history=[];future=[];historyRecipeCursor=0;logCurrentStateAsInit();}
 };initializeApp().then(()=>treeTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(file==='js/app.js'?source:await readFile(root+file));}catch{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:320,height:740}:{width:1280,height:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
 await context.addInitScript(()=>{localStorage.setItem('userLanguage','en');localStorage.setItem('colorGridOpeningChoice','false');});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.treeTest?.ready);
 await page.evaluate(()=>treeTest.setup());
 const tap=locator=>touch?locator.tap():locator.click(),state=()=>page.evaluate(()=>treeTest.state());
 for(let i=0;i<3;i++){if(await page.locator('#btnTree').isVisible())break;await tap(page.locator('#btnEvolutionDrawerInternal'));}
 await tap(page.locator('#btnTree'));await page.evaluate(()=>treeTest.classic());assert.equal((await state()).armed,'tree');
 assert.equal(await page.locator('#btnTree').getAttribute('data-evolution-slot'),'22');
 const cracksBefore=(await state()).cracks;
 const box=await page.locator('#btnTree').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
 if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-45}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
 else {await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-45,{steps:5});await page.mouse.up();}
 const dialog=page.locator('#treeSettingsDialog');assert.equal(await dialog.locator('input[type=range]').count(),5);
 assert.equal(await dialog.locator('#tree-trunkWidth').inputValue(),'4.5');assert.equal(await dialog.locator('#tree-lengthBudget').inputValue(),'160');
 await dialog.locator('#tree-trunkWidth').fill('8');await dialog.locator('#tree-lengthBudget').fill('240');await tap(dialog.locator('[data-cancel]'));
 assert.equal((await state()).growth.trunkWidth,4.5,'Cancel discards width edits');
 await page.evaluate(()=>treeTest.settings());await dialog.locator('#tree-trunkWidth').fill('8');await dialog.locator('#tree-lengthBudget').fill('240');await tap(dialog.locator('[data-reset]'));assert.equal(await dialog.locator('#tree-trunkWidth').inputValue(),'4.5');
 assert(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 for(const [key,value] of Object.entries({trunkWidth:8,lengthBudget:240,branchChance:70,branchInterval:10,curvature:115}))await dialog.locator('#tree-'+key).fill(String(value));
 await mkdir('/tmp/tree-settings',{recursive:true});await page.screenshot({path:'/tmp/tree-settings/'+(touch?'touch':'mouse')+'.png'});
 await tap(dialog.locator('[type=submit]'));assert.deepEqual((await state()).cracks,cracksBefore);
 assert.deepEqual((await state()).growth,{trunkWidth:8,lengthBudget:240,branchChance:70,branchInterval:10,curvature:115});
 await tap(page.locator('#btnPlayPauseLife'));await page.waitForFunction(()=>treeTest.state().gen>=180);await page.evaluate(()=>treeTest.pause());
 const tree=await state();assert.equal(tree.project.treeState.state.roots,1);assert(tree.project.tiles.filter(t=>t.k!==0).length>100);assert(tree.logs.some(l=>l.includes('Armed: tree')));
 await mkdir('/tmp/cracks-tree',{recursive:true});await page.screenshot({path:'/tmp/cracks-tree/'+(touch?'touch':'mouse')+'.png'});
 // A later settings edit must survive Undo into the older live-tree run.
 await page.evaluate(()=>treeTest.settings());await dialog.locator('#tree-curvature').fill('90');await tap(dialog.locator('[type=submit]'));
 const kept=(await state()).growth;assert.deepEqual((await state()).cracks,cracksBefore);await tap(page.locator('#btnUndo'));assert.deepEqual((await state()).growth,kept);await tap(page.locator('#btnRedo'));assert.deepEqual((await state()).growth,kept);
 assert.deepEqual((await state()).project.tiles,tree.project.tiles);
 const expected=await state(),recipe=await page.evaluate(()=>treeTest.recipe());
 await page.locator('#projectFileInput').setInputFiles({name:'tree.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});
 await page.waitForFunction(()=>treeTest.state().loaded);await tap(page.locator('#btnMacroPlay'));await page.waitForFunction(()=>!treeTest.state().loaded,null,{timeout:45000});
 const replayed=await state();assert.deepEqual(replayed.project.tiles,expected.project.tiles);assert.deepEqual(replayed.project.treeState.state,expected.project.treeState.state);assert.deepEqual(replayed.growth,kept);
 // Continue from the replayed checkpoint, export after a mid-run start, and replay again.
 for(let i=0;i<3;i++)await tap(page.locator('#btnTree'));await page.evaluate(()=>treeTest.classic());assert.equal((await state()).armed,'tree');await tap(page.locator('#btnPlayPauseLife'));await page.waitForFunction(()=>treeTest.state().gen>=45);assert((await state()).project.treeState.state.tips.some(t=>t.width>0));const start=(await state()).gen;await page.evaluate(()=>treeTest.checkpoint());await page.waitForFunction(start=>treeTest.state().gen>=start+25,start);await page.evaluate(()=>treeTest.pause());
 const middle=await state(),middleRecipe=await page.evaluate(()=>treeTest.recipe());
 await page.locator('#projectFileInput').setInputFiles({name:'tree-middle.txt',mimeType:'text/plain',buffer:Buffer.from(middleRecipe)});await page.waitForFunction(()=>treeTest.state().loaded);await tap(page.locator('#btnMacroPlay'));await page.waitForFunction(()=>!treeTest.state().loaded,null,{timeout:45000});
 assert.deepEqual((await state()).project.treeState.state,middle.project.treeState.state);
 assert.deepEqual(errors,[]);console.log((touch?'Touch':'Mouse')+': standalone Tree, five independent settings, tree growth, Undo/Redo preference retention, logger and exact recipe replay passed');await context.close();
}}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
