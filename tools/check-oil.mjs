// Native controls/painting plus Oil checkpoints, settings, history and recipe replay.
import {readFile,mkdir} from 'node:fs/promises';import {createServer} from 'node:http';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright'),root=fileURLToPath(new URL('../dist/',import.meta.url));
const artifacts=process.env.OIL_ARTIFACTS||'/tmp/oil-check';await mkdir(artifacts,{recursive:true});
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(await readFile(path.join(root,file)));}catch{res.writeHead(404);res.end();}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:process.env.OIL_SETTINGS_ONLY?320:390,height:844}:{width:1280,height:900},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});await context.addInitScript(lang=>localStorage.setItem('userLanguage',lang),touch?'he':'en');
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 let source=await readFile(path.join(root,'js/app.js'),'utf8');source=source.replace('      initializeApp();',`window.oilTest={
 setup:(size=61)=>{stopMacro();pauseLife();resetArmedState();activePaletteIndex=C.PALETTES.findIndex(p=>p.originalName==='Autumn into Winter 264');if(activePaletteIndex<0)activePaletteIndex=0;currentSortMethod='luminance';C.PALETTES.forEach(p=>p.colors=sortColorsArray(p.originalColors,currentSortMethod));n=size;restoreSeparatorWidth(0);initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{const x=i%n,y=Math.floor(i/n),inside=(x-n*.4)**2+(y-n*.5)**2<n*n*.055;t.k=t.v=inside?Math.floor(paletteLen()*.6)+i%Math.max(1,Math.floor(paletteLen()*.35)):0;t.isGold=i===0;});brushSize=3;brushShape='diamond';symmetryMode='off';selectedColorIndex=paletteLen()-1;selectedColor=palette().at(-1);setBrushMode(true,true);history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;nextHistoryActionId=1;logCurrentStateAsInit();isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');dom.btnStepForward.classList.remove('control-hidden');renderToScreen(null);},
 visual:()=>{oilTest.setup(149);boardState.forEach((t,i)=>{const x=i%n/n,y=Math.floor(i/n)/n;const body=((x-.37)**2+(y-.48)**2<.017)||((x-.51)**2+(y-.48)**2<.017)||((x-.44)**2+(y-.63)**2<.017);const drop=(x-.75)**2+(y-.27)**2<.006;t.k=t.v=body?Math.floor(paletteLen()*.85):drop?Math.floor(paletteLen()*.55):0;});renderToScreen(null);},tech:()=>modals.openTechnicianMenu(),project:getCurrentState,restore:applyState,sort:applySortMethod,resize:resizeBoard,
 state:()=>({armed:armedSimulation,rules:{...islandsSession?.oilRules},personal:{...oilRules},runtime:islandsSession?.oilState?restoreOilState(islandsSession.oilState):null,playing:isLifePlaying,loaded:isMacroLoaded,gen:currentGenerationCount,tiles:boardState.map(t=>({k:t.k,v:t.v,isGold:!!t.isGold})),logs:[...artRecipeLog],settings:getWorkspaceSettings()}),
 replay:text=>{pauseLife();macroQueue=parseMacroText(text);currentMacroStep=0;pendingMacroPalette=null;isMacroLoaded=true;playMacro();},done:()=>!isMacroPlaying&&!isLifePlaying&&!isMacroLoaded,
 stepMany:count=>{for(let i=0;i<count;i++){boardState=runIslandsGeneration({n,currentBoardState:boardState,currentPalette:palette()},islandsSession);}renderToScreen(null);}
 };initializeApp().then(()=>oilTest.ready=true);`);for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
 await page.route(base+'/js/app.js',r=>r.fulfill({contentType:'text/javascript',body:source}));
 const boot=async reload=>{await(reload?page.reload():page.goto(base));await page.waitForFunction(()=>window.oilTest?.ready);await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));};
 const state=()=>page.evaluate(()=>oilTest.state()),tap=async s=>touch?page.locator(s).tap():page.locator(s).click();
 const chooseOil=async()=>{await tap('#btnIslands');await tap('#btnIslands');assert.equal((await state()).armed,'islands');assert(await page.locator('#iconIslandsOil').isVisible());};
 const open=async()=>{
  const rect=await page.locator('#btnIslands').boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2;
  if(touch){
   const cdp=await context.newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-8*i}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
  }else{
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-40,{steps:5});await page.mouse.up();
  }
  await page.locator('#islandsTuningDialog').waitFor({state:'visible'});
 };
 const output=key=>page.locator('#oil-'+key);
 const setOilValue=async(key,value)=>{
  const current=parseInt(await output(key).textContent(),10);
  await page.locator('#oil-'+key+(value>current?'-increase':'-decrease')).evaluate((button,taps)=>{
   for(let i=0;i<taps;i++)button.click();
  },Math.abs(value-current));
  assert.equal(await output(key).textContent(),value+'%');
 };
 const replay=async text=>{await page.evaluate(text=>oilTest.replay(text),text);await page.waitForFunction(()=>oilTest.done(),null,{timeout:20000});return state();};
 await boot(false);
 if(process.env.OIL_SETTINGS_ONLY){
  await page.evaluate(()=>oilTest.setup());await chooseOil();await open();
  const dialog=page.locator('#islandsTuningDialog');
  assert.equal(await dialog.locator('input[type=range]:visible').count(),0);
  assert.deepEqual(await dialog.locator('[data-preset]').evaluateAll(cards=>cards.map(card=>card.children.length)),[1,1,1,1,1]);
  assert.equal(await dialog.locator('.oil-setting-row').count(),3);
  for(const [key,value] of Object.entries({tension:80,drift:20,mobility:70})){
   await tap('#oil-'+key+'-increase');
   assert.equal(await output(key).textContent(),value+1+'%');
   await tap('#oil-'+key+'-decrease');
   assert.equal(await output(key).textContent(),value+'%');
  }
  await tap('#islandsTuningDialog [data-preset=rounded]');
  assert(await page.locator('#oil-tension-increase').isDisabled());
  assert(await page.locator('#oil-drift-decrease').isDisabled());
  await tap('#oil-tension-decrease');
  assert.equal(await output('tension').textContent(),'99%');
  assert.equal(await dialog.locator('[data-preset][aria-pressed=true]').count(),0);
  await tap('#islandsTuningDialog [data-reset]');
  assert.equal(await output('tension').textContent(),'80%');
  assert.equal(await dialog.locator('[data-preset=balanced]').getAttribute('aria-pressed'),'true');
  await page.screenshot({path:path.join(artifacts,touch?'touch-settings.png':'desktop-settings.png'),animations:'disabled'});
  await tap('#islandsTuningDialog [data-cancel]');
  assert.equal((await state()).personal.tension,80);
  await open();await tap('#oil-mobility-increase');await tap('#islandsTuningDialog [type=submit]');
  assert.equal((await state()).personal.mobility,71);
  await open();assert.equal(await output('mobility').textContent(),'71%');
  await tap('#islandsTuningDialog [data-cancel]');
  assert.deepEqual(errors,[]);
  console.log('PASS native settings',touch);
  await context.close();continue;
 }
 if(process.env.OIL_VISUAL_ONLY){await page.evaluate(()=>oilTest.visual());await chooseOil();await page.waitForTimeout(350);await page.screenshot({path:path.join(artifacts,touch?'touch-before.png':'desktop-before.png')});await page.evaluate(()=>oilTest.stepMany(900));await page.waitForTimeout(400);await page.locator('#boardCanvas').screenshot({path:path.join(artifacts,touch?'touch-canvas.png':'desktop-canvas.png')});await page.screenshot({path:path.join(artifacts,touch?'touch-after.png':'desktop-after.png')});console.log('PASS visual',touch);await context.close();continue;}
 await page.evaluate(()=>oilTest.setup());await chooseOil();
 const before=await state();await tap('#btnStepForward');const stepped=await state();assert.equal(stepped.runtime.frame,1);await tap('#btnUndo');assert.deepEqual((await state()).tiles,before.tiles);assert.equal((await state()).runtime,null);await tap('#btnRedo');assert.deepEqual((await state()).runtime,stepped.runtime);
 const firstRecipe=(await state()).logs.join('\n');const firstPlayed=await replay(firstRecipe);assert.deepEqual(firstPlayed.tiles,stepped.tiles);assert.deepEqual(firstPlayed.runtime,stepped.runtime);
 await open();await setOilValue('tension',90);await page.locator('#islandsTuningDialog [data-cancel]').click();assert.equal((await state()).personal.tension,80);
 await tap('#btnPlayPauseLife');await page.waitForFunction(()=>oilTest.state().gen>=15);
 const rect=await page.locator('#boardCanvas').boundingBox(),a={x:rect.x+rect.width*.3,y:rect.y+rect.height*.4},b={x:rect.x+rect.width*.65,y:rect.y+rect.height*.55};
 if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*i/6,y:a.y+(b.y-a.y)*i/6}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}else{await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:6});await page.mouse.up();}
 await tap('#btnCycleSort');await open();await setOilValue('tension',90);await setOilValue('drift',35);await page.locator('#islandsTuningDialog [type=submit]').click();assert((await state()).playing);assert.equal((await state()).personal.tension,90);await page.waitForTimeout(120);await tap('#btnPlayPauseLife');const live=await state();assert(live.logs.some(line=>line.includes('DRAW_STROKE')));assert(live.logs.some(line=>line.includes('SIMULATION_RULES')&&line.includes('"tension":90')));
 const liveRecipe=live.logs.join('\n');await tap('#btnUndo');await tap('#btnRedo');assert.deepEqual((await state()).tiles,live.tiles);assert.deepEqual((await state()).runtime,live.runtime);const recipe=(await state()).logs.join('\n');const played=await replay(recipe);assert.deepEqual(played.tiles,live.tiles);assert.deepEqual(played.runtime,live.runtime);
 assert.deepEqual((await replay(liveRecipe)).tiles,live.tiles,'unresolved live replay is exact too');
 const project=await page.evaluate(()=>oilTest.project());await tap('#btnStepForward');await page.evaluate(p=>oilTest.restore(p),JSON.parse(JSON.stringify(project)));assert.deepEqual((await state()).runtime,project.islandsState.oilState);assert.deepEqual((await state()).tiles,live.tiles);
 await page.evaluate(()=>oilTest.setup());await chooseOil();await tap('#btnStepForward');await tap('#btnEvolutionDrawerInternal');await page.waitForTimeout(350);await tap('#btnTuring');assert.equal((await state()).armed,'turing');await tap('#btnEvolutionDrawerInternal');await page.waitForTimeout(350);
 await chooseOil();await tap('#btnIslands');assert.equal((await state()).armed,null);
 await chooseOil();assert.equal((await state()).runtime,null);
 const mixed=await state();const mixedPlayed=await replay(mixed.logs.join('\n'));assert.deepEqual(mixedPlayed.tiles,mixed.tiles);assert.deepEqual(mixedPlayed.runtime,mixed.runtime);
 await open();await page.screenshot({path:path.join(artifacts,touch?'touch-settings.png':'desktop-settings.png')});await page.locator('#islandsTuningDialog [data-cancel]').click();
 // Visual sample begins with the user's existing pigments, rather than a generated object.
 await page.evaluate(()=>{oilTest.visual();});await chooseOil();await page.screenshot({path:path.join(artifacts,touch?'touch-before.png':'desktop-before.png')});await page.evaluate(()=>oilTest.stepMany(900));await page.waitForTimeout(400);await page.locator('#boardCanvas').screenshot({path:path.join(artifacts,touch?'touch-canvas.png':'desktop-canvas.png')});await page.screenshot({path:path.join(artifacts,touch?'touch-after.png':'desktop-after.png')});
 await page.evaluate(()=>{oilTest.setup();});await chooseOil();await page.evaluate(()=>oilTest.resize(59));await tap('#btnStepForward');assert.equal((await state()).runtime.n,59);const resized=await state();const resizedPlayed=await replay(resized.logs.join('\n'));assert.deepEqual(resizedPlayed.tiles,resized.tiles);assert.deepEqual(resizedPlayed.runtime,resized.runtime);
 await open();await setOilValue('tension',90);await page.locator('#islandsTuningDialog [type=submit]').click();await page.evaluate(()=>oilTest.tech());if(await page.locator('#profileControls').isHidden())await page.locator('#btnConfigureProfiles').click();if(!(await page.locator('#profileActions').isVisible()))await tap('[data-profile-dot="0"]');await tap('#btnProfileSave');await boot(true);assert.equal((await state()).personal.tension,90);
 assert.deepEqual(errors,[]);console.log('PASS',JSON.stringify({touch,button:true,settings:true,nativePainting:true,sorting:true,undoRedo:true,macro:true,project:true,profile:true}));await context.close();
}}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
