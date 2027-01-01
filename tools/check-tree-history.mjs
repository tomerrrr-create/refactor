// Exercise real history controls while Tree is re-entered from another engine.
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));
let source=await readFile(root+'js/app.js','utf8');
source=source.replace('      initializeApp();',`window.treeHistoryTest={
 fixture(historyMode,currentMode){
  pauseLife();resetArmedState();cycleMemory.clear();n=31;initializeBoardAndCanvas(true);
  boardState.forEach(t=>{t.k=t.v=0;t.isGold=false;});selectedColorIndex=paletteLen()-1;selectedColor=palette()[selectedColorIndex];isRainbowModeActive=false;
  treeRules={...DEFAULT_TREE_RULES};isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');armSimulation('tree');selectTreeMode('classic');
  saveTreeSettings('classic',[{...getTreeRules(),curvature:70,trunkWidth:6}]);selectTreeMode('living');saveTreeSettings('living',[{...getTreeRules(),bending:80,bendingDelay:600,thickening:60,renewal:75,curvature:150}]);selectTreeMode(historyMode);
  for(let i=0;i<6;i++)boardState=runTreeEvolution({n,currentBoardState:boardState,currentPalette:palette()});
  history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();
  performAction(()=>{boardState[0]={...boardState[0],k:1,v:1};window.logArtEvent('DRAW_STROKE',JSON.stringify([{i:0,k:1,v:1}]));});
  const action=history.at(-1);selectTreeMode(currentMode);window.logArtEvent('SIMULATION_RULES',getSimulationRecordingDetails());renderToScreen(null);updateUndoRedoButtons();
  return {before:action.before,after:action.after,prefs:JSON.parse(JSON.stringify(treeRules)),rules:getTreeRules()};
 },
 state:()=>({project:getCurrentState(),prefs:treeRules,rules:getTreeRules(),active:armedSimulation,loaded:isMacroLoaded}),
 recipe:async()=>await createArtRecipeFile().text(),
 away(){handleEvolutionTap('gravitationalSort',cycleGravitationalSortMode);},
 load:snapshot=>applyState(snapshot)
 };initializeApp().then(()=>treeHistoryTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const f=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');res.end(f==='js/app.js'?source:await readFile(root+f));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:320,height:740}:{width:1280,height:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
 await context.addInitScript(()=>{localStorage.setItem('userLanguage','en');localStorage.setItem('colorGridOpeningChoice','false');});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.treeHistoryTest?.ready);
 const tap=selector=>touch?page.locator(selector).tap():page.locator(selector).click();
 for(const historyMode of ['classic','living-f','living-e','living-d','living-c','living','living-a'])for(const currentMode of ['classic','living-f','living-e','living-d','living-c','living','living-a'])for(const away of [false,true]){
  const fixture=await page.evaluate(([a,b])=>treeHistoryTest.fixture(a,b),[historyMode,currentMode]);
  if(away)await page.evaluate(()=>treeHistoryTest.away());
  for(const [selector,expected] of [['#btnUndo',fixture.before],['#btnRedo',fixture.after]]){
   if(away&&selector==='#btnRedo')await page.evaluate(()=>treeHistoryTest.away());
   await tap(selector);const actual=await page.evaluate(()=>treeHistoryTest.state());
   assert.equal(actual.active,'tree');assert.deepEqual(actual.prefs,fixture.prefs,`${selector}: ${historyMode} history, ${currentMode} preferences, away=${away}`);
   assert.deepEqual(actual.rules,fixture.rules);assert.equal(await page.locator('#btnTree').getAttribute('data-tree-mode'),currentMode);assert.deepEqual(actual.project.tiles,expected.tiles);
   if(historyMode===currentMode)assert.deepEqual(actual.project.treeState.state,expected.treeState.state,'same-mode history restores the exact runtime');
  }
  if(away&&historyMode==='living'){
   const expected=await page.evaluate(()=>treeHistoryTest.state());
   const recipe=await page.evaluate(()=>treeHistoryTest.recipe());
   await page.locator('#projectFileInput').setInputFiles({name:'tree-history.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});
   await page.waitForFunction(()=>treeHistoryTest.state().loaded);await tap('#btnMacroPlay');
   await page.waitForFunction(()=>!treeHistoryTest.state().loaded,null,{timeout:30000});
   const replayed=await page.evaluate(()=>treeHistoryTest.state());
   assert.deepEqual(replayed.project.tiles,expected.project.tiles,'recipe replays handoff and Undo/Redo artwork');
   assert.deepEqual(replayed.project.treeState.state,expected.project.treeState.state,'recipe replays the retained runtime');
   assert.deepEqual(replayed.prefs,fixture.prefs,'recipe overrides do not replace user preferences');
  }
  // Explicit artwork loading still applies the file's recorded Tree choice.
  await page.evaluate(snapshot=>treeHistoryTest.load(snapshot),fixture.before);
  const loaded=await page.evaluate(()=>treeHistoryTest.state());assert.deepEqual(loaded.rules,fixture.before.treeState.rules);
 }
 assert.deepEqual(errors,[]);console.log((touch?'Touch 320px':'Mouse')+': Tree Undo/Redo preserves both settings groups and current mode across engine handoffs; artwork, history recipes and explicit loads verified');await context.close();
}}finally{await browser.close();await new Promise(r=>server.close(r));}
