// Real Pulse Sparks controls, live sorting, history and logger-to-player round trips.
// Test hooks are served in memory; application sources are not instrumented on disk.
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const artifacts='/tmp/pulse-sparks-check';await mkdir(artifacts,{recursive:true});
const instrument=async dir=>{let source=await readFile(path.join(dir,'js/app.js'),'utf8');source=source.replace('      initializeApp();',`window.spiralTest={
 setup:()=>{stopMacro();pauseLife();resetArmedState();activePaletteIndex=0;currentSortMethod='luminance';C.PALETTES.forEach(p=>p.colors=sortColorsArray(p.originalColors,'luminance'));n=31;initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{t.k=t.v=(i*7+3)%paletteLen();t.isGold=i===0;});isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');dom.btnStepForward.classList.remove('control-hidden');history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;nextHistoryActionId=1;logCurrentStateAsInit();renderToScreen(null);},
 dark:goDark, parse:parseMacroText, sort:selectSortMethod, memory:value=>cycleMemory.setEnabled(value),reset:()=>resetEvolutionCycle('spiral'),open:()=>modals.openSpiralSettingsModal(),openGravity:()=>modals.openGravitationalSortSettingsModal(),tech:()=>modals.openTechnicianMenu(),restore:applyState,project:getCurrentState,settings:getWorkspaceSettings,
 state:()=>({armed:armedSimulation,gravity:gsMode,method:spiralRules.method,mode:spiralMode,playing:isLifePlaying,gen:currentGenerationCount,loaded:isMacroLoaded,animating:isAnimating,tiles:boardState.map(t=>[t.k,t.v,t.isGold]),logs:[...artRecipeLog]})};initializeApp().then(()=>spiralTest.ready=true);`);for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');return source;};
const source=await instrument(root);
const server=createServer(async(req,res)=>{try{
 const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
 res.end(file==='js/app.js'?source:await readFile(path.join(root,file)));
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const init=lang=>{localStorage.setItem('userLanguage',lang);window.resetSpiralRandom=()=>{let seed=14327;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};};Date.now=()=>1700000000000;};
const replay=async(page,text)=>{await page.locator('#projectFileInput').setInputFiles({name:'spiral.txt',mimeType:'text/plain',buffer:Buffer.from(text)});await page.waitForFunction(()=>spiralTest.state().loaded);await page.locator('#btnMacroPlay').click();await page.waitForFunction(()=>!spiralTest.state().loaded&&!spiralTest.state().animating,{timeout:20000});return page.evaluate(()=>spiralTest.state().tiles);};
try {
 for(const config of [{width:1440,height:1000,lang:'en'},{width:390,height:844,lang:'he'},{width:390,height:844,lang:'ru'},{width:1440,height:1000,lang:'nl'}]) {
  const touch=config.width<600;
  const context=await browser.newContext({viewport:{width:config.width,height:config.height},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
  await context.addInitScript(init,config.lang);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const tap=selector=>touch?page.locator(selector).tap():page.locator(selector).click();
  const state=()=>page.evaluate(()=>spiralTest.state());
  const choose=async(method,save=true)=>{await page.evaluate(()=>spiralTest.open());await tap('.spiral-method-btn[data-method="'+method+'"]');await tap(save?'#btnSpiralSettingsSave':'#btnSpiralSettingsCancel');};
  await page.goto(base);await page.waitForFunction(()=>window.spiralTest?.ready);
  await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  await page.evaluate(()=>spiralTest.setup());
  await tap('#btnEvolutionDrawerInternal');await page.waitForTimeout(300);
  await choose('pulse_sparks',false);assert.notEqual((await state()).mode,'pulse_sparks');
  await choose('pulse_sparks');assert.equal((await state()).mode,'pulse_sparks');
  assert(await page.locator('#iconSpiralPulseSparks').isVisible());
  const checkpoint=await page.evaluate(()=>spiralTest.project());
  const initial=(await state()).tiles;
  await tap('#btnStepForward');const one=(await state()).tiles;
  assert.deepEqual(one,initial); // first generation emits signals without repainting
  assert((await page.evaluate(()=>spiralTest.project())).pulseFlowState.front.length>0);
  assert.equal((await page.evaluate(()=>spiralTest.project())).pulseFlowState.frame,1);
  await tap('#btnStepForward');const two=(await state()).tiles;
  assert.notDeepEqual(two,one,'colliding waves immediately advance colors');
  const pending=await page.evaluate(()=>spiralTest.project());
  one.forEach((tile,index)=>{if(two[index][0]!==tile[0])assert.equal(two[index][0],(tile[0]+1)%23,'one immediate palette step, without a flash');});
  assert.deepEqual(pending.pulseFlowState.sparks,[]);
  assert(!Object.hasOwn((await page.evaluate(()=>spiralTest.settings())).rules.spiral,'pulseState'));
  await page.screenshot({path:path.join(artifacts,config.lang+'-collision.png')});
  await tap('#btnUndo');assert.deepEqual((await state()).tiles,one);
  await tap('#btnRedo');assert.deepEqual((await state()).tiles,two);
  await page.evaluate(()=>spiralTest.sort('reversed'));
  await tap('#btnStepForward');await tap('#btnStepForward');
  const final=(await state()).tiles, recipe=(await state()).logs.join('\n');
  const finalRuntime=(await page.evaluate(()=>spiralTest.project())).pulseFlowState;
  assert(recipe.includes('pulse_sparks'));assert(recipe.includes('Sort by'));
  assert.deepEqual(await replay(page,recipe),final,'Pulse Sparks + live sorting + Undo/Redo replay');
  assert.deepEqual((await page.evaluate(()=>spiralTest.project())).pulseFlowState,finalRuntime,'wavefront and immediate collision replay');
  await page.evaluate(p=>spiralTest.restore(p),pending);
  await page.evaluate(()=>spiralTest.sort('reversed'));await tap('#btnStepForward');await tap('#btnStepForward');
  assert.deepEqual((await state()).tiles,final,'collision project + sort continuation');
  assert.deepEqual((await page.evaluate(()=>spiralTest.project())).pulseFlowState,finalRuntime);
  const bad='[00:00:00.000] STEP FORWARD -> Armed: spiral | Rules: '+JSON.stringify({method:'pulse_sparks',pulseState:{...finalRuntime,cooldown:[]}});
  const rejection=await page.evaluate(text=>{try{spiralTest.parse(text);return '';}catch(error){return error.message;}},bad);
  assert.match(rejection,/Invalid pulse/);
  assert.deepEqual((await state()).tiles,final,'invalid runtime rejected before replacing artwork');
  await page.evaluate(p=>spiralTest.restore(p),checkpoint);
  await tap('#btnStepForward');assert.deepEqual((await state()).tiles,one,'exact project continuation');
  await tap('#btnPlayPauseLife');await page.waitForFunction(()=>spiralTest.state().gen>=8);
  const generation=(await state()).gen;
  await tap('#btnSpiral');assert.equal((await state()).mode,'radial');
  assert((await state()).playing);assert((await state()).gen>=generation);
  await choose('pulse_sparks');assert((await state()).playing);
  await tap('#btnPlayPauseLife');assert(!(await state()).playing);
  await page.evaluate(()=>spiralTest.dark());
  assert.equal((await page.evaluate(()=>spiralTest.project())).pulseFlowState.frame,0,'Go Dark clears traveling and pending pulses');
  await tap('#btnStepForward');assert((await state()).tiles.every(tile=>tile[0]===0),'old pending sparks do not repaint the cleared board');
  await page.evaluate(()=>spiralTest.open());
  await page.locator('.spiral-method-btn[data-method="pulse_sparks"]').waitFor({state:'visible'});
  await page.waitForTimeout(400);
  await page.screenshot({path:path.join(artifacts,config.lang+'-settings.png')});
  await tap('#btnSpiralSettingsCancel');
  assert.deepEqual(errors,[]);
  console.log(config.lang, touch?'touch':'mouse','Pulse Sparks selection, icon, step, sort, history, exact macro and project continuation, live handoff passed');
  await context.close();
 }
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
