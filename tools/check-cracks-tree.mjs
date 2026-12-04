// The new third cycle entry uses real controls and the existing recipe player.
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));
let source=await readFile(root+'js/app.js','utf8');
source=source.replace('      initializeApp();',`window.treeTest={
 setup(){pauseLife();resetArmedState();cycleMemory.clear();n=121;initializeBoardAndCanvas(true);boardState.forEach(t=>{t.k=t.v=0;t.isGold=false;});selectedColorIndex=paletteLen()-1;selectedColor=palette()[selectedColorIndex];isRainbowModeActive=false;contourRules={sensitivity:75,lineColor:'brush',growth:{...INITIAL_CRACKS_GROWTH}};isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();renderToScreen(null);updateColorPickerButtonUI();},
 state:()=>({project:getCurrentState(),logs:[...artRecipeLog],playing:isLifePlaying,gen:currentGenerationCount,loaded:isMacroLoaded,growth:getCracksGrowth()}),
 pause:pauseLife,settings:()=>modals.openCracksSettingsModal(),recipe:async()=>await createArtRecipeFile().text(),
 checkpoint(){artRecipeLog=[];history=[];future=[];historyRecipeCursor=0;logCurrentStateAsInit();}
 };initializeApp().then(()=>treeTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(file==='js/app.js'?source:await readFile(root+file));}catch{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
 await context.addInitScript(()=>{localStorage.setItem('userLanguage','en');localStorage.setItem('colorGridOpeningChoice','false');});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.treeTest?.ready);
 await page.evaluate(()=>treeTest.setup());
 const tap=locator=>touch?locator.tap():locator.click(),state=()=>page.evaluate(()=>treeTest.state());
 for(let i=0;i<3;i++){if(await page.locator('#btnContour').isVisible())break;await tap(page.locator('#btnEvolutionDrawerInternal'));}
 for(const mode of ['all','dead','tree']){await tap(page.locator('#btnContour'));assert.equal((await state()).growth.area??'all',mode);}
 await page.evaluate(()=>treeTest.settings());
 const dialog=page.locator('#cracksSettingsDialog');assert.equal(await dialog.locator('[data-cracks-area]').count(),3);assert.equal(await dialog.locator('[data-cracks-area="tree"]').getAttribute('aria-pressed'),'true');
 assert(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1));await tap(dialog.locator('[data-cancel]'));
 await tap(page.locator('#btnPlayPauseLife'));await page.waitForFunction(()=>treeTest.state().gen>=180);await page.evaluate(()=>treeTest.pause());
 const tree=await state();assert.equal(tree.project.contourState.cracksState.roots,1);assert(tree.project.tiles.filter(t=>t.k!==0).length>100);assert(tree.logs.some(l=>l.includes('"area":"tree"')));
 await mkdir('/tmp/cracks-tree',{recursive:true});await page.screenshot({path:'/tmp/cracks-tree/'+(touch?'touch':'mouse')+'.png'});
 // A later settings edit must survive Undo into the older live-tree run.
 await page.evaluate(()=>treeTest.settings());await dialog.locator('#cracksCurvature').fill('90');await tap(dialog.locator('[type=submit]'));
 const kept=(await state()).growth;await tap(page.locator('#btnUndo'));assert.deepEqual((await state()).growth,kept);await tap(page.locator('#btnRedo'));assert.deepEqual((await state()).growth,kept);
 assert.deepEqual((await state()).project.tiles,tree.project.tiles);
 const expected=await state(),recipe=await page.evaluate(()=>treeTest.recipe());
 await page.locator('#projectFileInput').setInputFiles({name:'tree.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});
 await page.waitForFunction(()=>treeTest.state().loaded);await tap(page.locator('#btnMacroPlay'));await page.waitForFunction(()=>!treeTest.state().loaded,null,{timeout:45000});
 const replayed=await state();assert.deepEqual(replayed.project.tiles,expected.project.tiles);assert.deepEqual(replayed.project.contourState.cracksState,expected.project.contourState.cracksState);assert.deepEqual(replayed.growth,kept);
 // Continue from the replayed checkpoint, export after a mid-run start, and replay again.
 for(let i=0;i<4;i++)await tap(page.locator('#btnContour'));assert.equal((await state()).growth.area,'tree');await tap(page.locator('#btnPlayPauseLife'));await page.waitForFunction(()=>treeTest.state().gen>=45);assert((await state()).project.contourState.cracksState.tips.some(t=>t.width>0));const start=(await state()).gen;await page.evaluate(()=>treeTest.checkpoint());await page.waitForFunction(start=>treeTest.state().gen>=start+25,start);await page.evaluate(()=>treeTest.pause());
 const middle=await state(),middleRecipe=await page.evaluate(()=>treeTest.recipe());
 await page.locator('#projectFileInput').setInputFiles({name:'tree-middle.txt',mimeType:'text/plain',buffer:Buffer.from(middleRecipe)});await page.waitForFunction(()=>treeTest.state().loaded);await tap(page.locator('#btnMacroPlay'));await page.waitForFunction(()=>!treeTest.state().loaded,null,{timeout:45000});
 assert.deepEqual((await state()).project.contourState.cracksState,middle.project.contourState.cracksState);
 assert.deepEqual(errors,[]);console.log((touch?'Touch':'Mouse')+': third cycle entry, settings, tree growth, Undo/Redo preference retention, logger and exact recipe replay passed');await context.close();
}}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
