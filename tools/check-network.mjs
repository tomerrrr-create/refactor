// Native controls/painting plus Network checkpoints, settings, history and recipe replay.
import { LUMINANCE_SORT_ICON, SORT_MODES } from '../js/colors.js';
import {readFile,mkdir} from 'node:fs/promises';import {createServer} from 'node:http';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright'),root=fileURLToPath(new URL('../dist/',import.meta.url));
const artifacts='/tmp/network-check';await mkdir(artifacts,{recursive:true});
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(await readFile(path.join(root,file)));}catch{res.writeHead(404);res.end();}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:900},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});await context.addInitScript(()=>{if(!localStorage.getItem('colorGridExperimentalSimulationsV1'))localStorage.setItem('colorGridExperimentalSimulationsV1',JSON.stringify({ink:true,oil:true,network:true}));});await context.addInitScript(lang=>{
  localStorage.setItem('colorGridOpeningChoice','false');
  localStorage.setItem('userLanguage',lang);
 },touch?'he':'en');
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 let source=await readFile(path.join(root,'js/app.js'),'utf8');source=source.replace('      initializeApp();',`window.networkTest={
 setup:(size=61)=>{stopMacro();pauseLife();resetArmedState();activePaletteIndex=C.PALETTES.findIndex(p=>p.originalName==='Autumn into Winter 264');if(activePaletteIndex<0)activePaletteIndex=0;currentSortMethod='luminance';C.PALETTES.forEach(p=>p.colors=sortColorsArray(p.originalColors,currentSortMethod));n=size;restoreSeparatorWidth(0);initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{const x=i%n,y=Math.floor(i/n),inside=(x-n*.4)**2+(y-n*.5)**2<n*n*.055;t.k=t.v=inside?Math.floor(paletteLen()*.6)+i%Math.max(1,Math.floor(paletteLen()*.35)):0;t.isGold=i===0;});brushSize=3;brushShape='diamond';symmetryMode='off';selectedColorIndex=paletteLen()-1;selectedColor=palette().at(-1);setBrushMode(true,true);history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;nextHistoryActionId=1;logCurrentStateAsInit();isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');dom.btnStepForward.classList.remove('control-hidden');renderToScreen(null);},
 backgroundScene:()=>{networkTest.setup();networkRules={...DEFAULT_NETWORK_PREFERENCES};boardState.forEach((t,i)=>{t.k=t.v=i<9?(i%2?0:paletteLen()-1):Math.floor(paletteLen()/2);});artRecipeLog=[];history=[];future=[];historyRecipeCursor=0;nextHistoryActionId=1;logCurrentStateAsInit();renderToScreen(null);},
 visual:()=>{networkTest.setup(149);boardState.forEach((t,i)=>{const x=i%n/n,y=Math.floor(i/n)/n;let k=0;for(const[a,b,rank]of [[.18,.22,.9],[.76,.25,.7],[.27,.73,.55],[.8,.78,.85],[.51,.48,.95]])if((x-a)**2+(y-b)**2<.0008)k=Math.floor(paletteLen()*rank);t.k=t.v=k;});renderToScreen(null);},open:()=>networkSettingsUI.open(),tech:()=>modals.openTechnicianMenu(),project:getCurrentState,restore:applyState,sort:applySortMethod,resize:resizeBoard,
 state:()=>({palette:[...palette()],darkest:sortColorsArray(C.PALETTES[activePaletteIndex].originalColors,'luminance')[0],armed:armedSimulation,rules:{...getNetworkRules()},personal:{...networkRules},runtime:networkState?restoreNetworkState(networkState):null,playing:isLifePlaying,loaded:isMacroLoaded,gen:currentGenerationCount,tiles:boardState.map(t=>({k:t.k,v:t.v,isGold:!!t.isGold})),logs:[...artRecipeLog],settings:getWorkspaceSettings()}),
 replay:text=>{pauseLife();macroQueue=parseMacroText(text);currentMacroStep=0;pendingMacroPalette=null;isMacroLoaded=true;playMacro();},done:()=>!isMacroPlaying&&!isLifePlaying&&!isMacroLoaded,
 transitionAudit:()=>{
   networkTest.setup(149);networkRules=validateNetworkRules({...DEFAULT_NETWORK_PREFERENCES,branching:0});armSimulation('network');
   boardState.forEach((t,i)=>{t.k=t.v=(i*13+Math.floor(i/n)*7)%paletteLen();t.isGold=i===0;});
   networkTest.stepMany(180);let modes=[];isLifePlaying=true;
   for(let i=0;i<40;i++){
    cycleNetworkMode();const frame=networkState.frame,before=networkState.nextId,generation=currentGenerationCount;
    networkTest.stepMany(1);const created=networkState.nextId-before;
    if(created>(frame%10===0?1:0))throw Error('Mode change launched '+created+' tips');
    networkTest.stepMany(1);if(networkState.nextId-before>(frame%10===0||(frame+1)%10===0?1:0))throw Error('Delayed mode-change burst');
    if(currentGenerationCount!==generation)throw Error('Manual audit changed generation clock');
    modes.push(getNetworkRules().mode??'palette');
   }isLifePlaying=false;return {modes,frame:networkState.frame};
  },
  stepMany:count=>{for(let i=0;i<count;i++){boardState=runNetworkEvolution({n,currentBoardState:boardState,currentPalette:palette()});}renderToScreen(null);}
 };initializeApp().then(()=>networkTest.ready=true);`);for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
 await page.route(base+'/js/app.js',r=>r.fulfill({contentType:'text/javascript',body:source}));
 const boot=async reload=>{await(reload?page.reload():page.goto(base));await page.waitForFunction(()=>window.networkTest?.ready);await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));};
 const state=()=>page.evaluate(()=>networkTest.state()),tap=async s=>touch?page.locator(s).tap():page.locator(s).click();
 const open=async()=>{await page.evaluate(()=>networkTest.open());await page.locator('#networkSettingsDialog').waitFor({state:'visible'});await page.waitForTimeout(240);};
 const setPercent=async (key,target)=>{
  const value=page.locator('#network-'+key);
  await value.evaluate((output,{key,target})=>{
   const current=parseInt(output.value,10);
   const button=document.getElementById('network-'+key+(current<target?'-increase':'-decrease'));
   for(let i=0;i<Math.abs(target-current);i++) button.click();
  },{key,target:Number(target)});
  assert.equal(await value.textContent(),Number(target)+'%');
 };
 const replay=async text=>{await page.evaluate(text=>networkTest.replay(text),text);await page.waitForFunction(()=>networkTest.done(),null,{timeout:20000});return state();};
 await boot(false);
 if(process.env.NETWORK_HISTORY_SETTINGS_ONLY){
  await page.evaluate(()=>networkTest.backgroundScene());
  await tap('#btnEvolutionDrawerInternal');
  await tap('#btnNetwork');
  const originalProject=await page.evaluate(()=>networkTest.project());
  const before=await state();
  await tap('#btnStepForward');
  const stepped=await state();
  assert.equal(stepped.runtime.frame,before.runtime.frame+1);

  const dialog=page.locator('#networkSettingsDialog');
  await open();
  await tap('[data-network-mode="palette"]');
  await tap('[data-network-background="first"]');
  for(const [key,value] of [['growth','85'],['branching','37'],['persistence','25']]){
   await setPercent(key,value);
  }
  await tap('#networkSettingsDialog [type=submit]');
  const chosen={growth:85,branching:37,persistence:25,backgroundMode:'first'};
  assert.deepEqual((await state()).personal,chosen);

  await tap('#btnUndo');
  let restored=await state();
  assert.deepEqual(restored.tiles,before.tiles);
  assert.deepEqual(restored.runtime,before.runtime);
  assert.deepEqual(restored.rules,chosen,'Undo retains all Network settings');

  await tap('#btnTuring');
  assert.equal((await state()).armed,'turing');
  await tap('#btnRedo');
  restored=await state();
  assert.equal(restored.armed,'network');
  assert.deepEqual(restored.tiles,stepped.tiles);
  assert.deepEqual(restored.runtime,stepped.runtime);
  assert.deepEqual(restored.rules,chosen,'Redo can rearm Network without forcing Spatial');

  await tap('#btnTuring');
  await tap('#btnUndo');
  restored=await state();
  assert.equal(restored.armed,'network');
  assert.deepEqual(restored.tiles,before.tiles);
  assert.deepEqual(restored.runtime,before.runtime);
  assert.deepEqual(restored.rules,chosen,'Undo can rearm Network without forcing Spatial');

  await open();
  assert.equal(await dialog.locator('[data-network-mode="palette"]').getAttribute('aria-pressed'),'true');
  assert.equal(await dialog.locator('[data-network-background="first"]').getAttribute('aria-pressed'),'true');
  assert.equal(await dialog.locator('#network-growth').textContent(),'85%');
  await tap('#networkSettingsDialog [data-cancel]');
  await tap('#btnRedo');
  await tap('#btnStepForward');
  const drawn=await state();
  assert.equal(drawn.runtime.background,0);
  const recorded=await replay(drawn.logs.join('\n'));
  assert.deepEqual(recorded.tiles,drawn.tiles);
  assert.deepEqual(recorded.runtime,drawn.runtime);
  assert.deepEqual(recorded.personal,chosen);

  await page.evaluate(project=>networkTest.restore(project),originalProject);
  assert.deepEqual((await state()).rules,before.rules,'loading a project restores its saved Network rules');
  assert.deepEqual(errors,[]);
  console.log('PASS Network settings through Undo, Redo, project and replay',touch);
  await context.close();
  continue;
 }
 if(process.env.NETWORK_SPATIAL_ONLY){
  await page.evaluate(()=>networkTest.setup());await tap('#btnEvolutionDrawerInternal');await page.waitForTimeout(350);await tap('#btnNetwork');
  const before=await state();assert.equal(before.rules.mode,'spatial');assert.equal(before.rules.backgroundMode,undefined);
  assert(await page.locator('#btnNetwork .network-spatial-icon').isVisible());
  assert.equal(await page.locator('#btnNetwork .network-spatial-icon > *').count(),2);
  await page.locator('#btnNetwork').screenshot({path:path.join(artifacts,touch?'spatial-icon-he.png':'spatial-icon-en.png')});
  await tap('#btnNetwork');assert.equal((await state()).rules.mode,undefined);assert.deepEqual((await state()).tiles,before.tiles);assert(await page.locator('#btnNetwork .network-palette-icon').isVisible());
  assert.equal(await page.locator('#btnNetwork .network-palette-icon > *').count(),1);
  await page.locator('#btnNetwork').screenshot({path:path.join(artifacts,touch?'palette-icon-he.png':'palette-icon-en.png')});
  await tap('#btnNetwork');assert.equal((await state()).armed,null);await tap('#btnNetwork');assert.equal((await state()).rules.mode,'spatial');
  await open();assert.deepEqual(await page.locator('[data-network-mode]').evaluateAll(buttons=>buttons.map(b=>b.dataset.networkMode)),['spatial','palette']);
  assert.equal(await page.locator('[data-network-background="first"]').isDisabled(),true);
  assert.equal(await page.locator('[data-network-background="auto"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-network-mode="palette"]').click();await page.locator('#networkSettingsDialog [data-cancel]').click();assert.equal((await state()).rules.mode,'spatial');
  await open();await page.locator('[data-network-background="auto"]').click();await page.locator('#networkSettingsDialog [data-reset]').click();assert.equal(await page.locator('[data-network-mode="spatial"]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('[data-network-background="auto"]').getAttribute('aria-pressed'),'true');await page.locator('#networkSettingsDialog [data-cancel]').click();
  // Reset retains Palette order too, while restoring its new calculated default.
  await tap('#btnNetwork');await open();await page.locator('[data-network-background="auto"]').click();await page.locator('#networkSettingsDialog [data-reset]').click();assert.equal(await page.locator('[data-network-mode="palette"]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('[data-network-background="auto"]').getAttribute('aria-pressed'),'true');await page.locator('#networkSettingsDialog [type=submit]').click();
  await tap('#btnNetwork');await tap('#btnNetwork');await tap('#btnStepForward');assert.equal((await state()).runtime.frame,1);assert.equal((await state()).runtime.mode,'spatial');
  await tap('#btnPlayPauseLife');await page.waitForFunction(()=>networkTest.state().gen>=8);
  const gen=(await state()).gen;await tap('#btnNetwork');assert.equal((await state()).rules.mode,undefined);assert((await state()).playing);assert((await state()).gen>=gen);
  await tap('#btnNetwork');assert.equal((await state()).rules.mode,'spatial');assert((await state()).playing);
  await tap('#btnPlayPauseLife');const live=await state();await tap('#btnUndo');await tap('#btnRedo');assert.deepEqual((await state()).tiles,live.tiles);
  const played=await replay(live.logs.join('\n'));assert.deepEqual(played.tiles,live.tiles);assert.deepEqual(played.runtime,live.runtime);
  const audit=await page.evaluate(()=>networkTest.transitionAudit());assert.equal(audit.modes.length,40);assert(audit.modes.includes('spatial'));assert(audit.modes.includes('palette'));
  await page.evaluate(()=>networkTest.setup());await tap('#btnNetwork');assert.equal((await state()).rules.mode,'spatial');
  await page.evaluate(()=>networkTest.tech());if(await page.locator('#profileControls').isHidden())await page.locator('#btnConfigureProfiles').click();if(!(await page.locator('#profileActions').isVisible()))await tap('[data-profile-dot="0"]');await tap('#btnProfileSave');await boot(true);assert.equal((await state()).personal.mode,'spatial');assert.equal((await state()).personal.backgroundMode,undefined);
  assert.deepEqual(errors,[]);console.log('PASS spatial-first defaults',JSON.stringify({touch,icons:true,live:true,replay:true,profile:true}));await context.close();continue;
 }
 if(process.env.NETWORK_BACKGROUND_ONLY){
  await page.evaluate(()=>networkTest.backgroundScene());await tap('#btnEvolutionDrawerInternal');await page.waitForTimeout(350);await tap('#btnNetwork');await tap('#btnNetwork');
  const dialog=page.locator('#networkSettingsDialog'),choice=mode=>dialog.locator('[data-network-background="'+mode+'"]');
  const save=async mode=>{await open();await choice(mode).click();await dialog.locator('[type=submit]').click();};
  const pressed=mode=>choice(mode).getAttribute('aria-pressed');
  await open();assert.equal(await pressed('auto'),'true');assert.equal(await dialog.locator('[data-network-background]').count(),3);await choice('first').click();await dialog.locator('[data-cancel]').click();assert.equal((await state()).personal.backgroundMode,undefined);
  await save('first');await tap('#btnStepForward');let first=await state();assert.equal(first.runtime.background,0);assert.equal(first.personal.backgroundMode,'first');
  await page.evaluate(()=>networkTest.sort('reversed'));await tap('#btnStepForward');let reversed=await state();assert.equal(reversed.runtime.background,0);assert.notEqual(first.palette[0],reversed.palette[0]);
  await save('luminance');await tap('#btnStepForward');let darkest=await state();assert.equal(darkest.palette[darkest.runtime.background],darkest.darkest);
  await page.evaluate(()=>networkTest.sort('luminance'));await tap('#btnStepForward');darkest=await state();assert.equal(darkest.palette[darkest.runtime.background],darkest.darkest);
  await save('auto');const beforeVote=await state(),counts=Array(beforeVote.palette.length).fill(0);for(const tile of beforeVote.tiles)if(!tile.isGold)counts[tile.k]++;const majority=counts.indexOf(Math.max(...counts));await tap('#btnStepForward');assert.equal((await state()).runtime.background,majority);
  await open();await choice('auto').click();await dialog.locator('[data-reset]').click();assert.equal(await pressed('auto'),'true');await dialog.locator('[type=submit]').click();assert.equal((await state()).personal.backgroundMode,undefined);
  await tap('#btnPlayPauseLife');await page.waitForFunction(()=>networkTest.state().gen>=8);await save('first');await page.waitForTimeout(100);await tap('#btnPlayPauseLife');const live=await state();assert(live.logs.some(l=>l.includes('SIMULATION_RULES')&&l.includes('"backgroundMode":"first"')));
  await tap('#btnUndo');await tap('#btnRedo');assert.deepEqual((await state()).runtime,live.runtime);assert.deepEqual((await state()).tiles,live.tiles);
  const played=await replay((await state()).logs.join('\n'));assert.deepEqual(played.runtime,live.runtime);assert.deepEqual(played.tiles,live.tiles);
  await open();assert.equal(await pressed('first'),'true');await page.screenshot({path:path.join(artifacts,touch?'background-he.png':'background-en.png')});await dialog.locator('[data-cancel]').click();
  await save('luminance');
  await page.evaluate(()=>networkTest.tech());if(await page.locator('#profileControls').isHidden())await page.locator('#btnConfigureProfiles').click();if(!(await page.locator('#profileActions').isVisible()))await tap('[data-profile-dot="0"]');await tap('#btnProfileSave');await boot(true);assert.equal((await state()).personal.backgroundMode,'luminance');
  assert.deepEqual(errors,[]);console.log('PASS background choices',touch);await context.close();continue;
 }
 if(process.env.NETWORK_SETTINGS_ONLY){
  await page.evaluate(()=>networkTest.setup());await tap('#btnEvolutionDrawerInternal');await page.waitForTimeout(350);await tap('#btnNetwork');
  if(touch){const rect=await page.locator('#btnNetwork').boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2,cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-65}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}else{const rect=await page.locator('#btnNetwork').boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-65,{steps:5});await page.mouse.up();}
  const dialog=page.locator('#networkSettingsDialog');
  await dialog.waitFor({state:'visible'});
  await page.waitForTimeout(250);
  const background=mode=>dialog.locator('[data-network-background="'+mode+'"]');
  assert.equal(await background('auto').getAttribute('aria-pressed'),'true');
  assert.equal(await background('auto').textContent(),'ƒ');
  assert.equal(await background('first').isDisabled(),true);
  assert.equal(await background('first').locator('.network-first-badge').textContent(),'1');
  const expectedLuminance=await page.evaluate(markup=>{
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.innerHTML=markup;return svg.innerHTML;
  },LUMINANCE_SORT_ICON);
  assert.equal(await background('first').locator('svg').innerHTML(),expectedLuminance);
  assert.equal(await background('luminance').locator('svg').innerHTML(),expectedLuminance);
  assert.equal(await dialog.locator('input[type="range"]').count(),0);
  for(const [key,initial] of [['growth',65],['branching',40],['persistence',75]]){
   const read=()=>dialog.locator('#network-'+key).textContent();
   await tap('#network-'+key+'-increase');
   assert.equal(await read(),(initial+1)+'%');
   await tap('#network-'+key+'-decrease');
   assert.equal(await read(),initial+'%');
  }
  await setPercent('growth',0);
  assert(await dialog.locator('#network-growth-decrease').isDisabled());
  await setPercent('growth',100);
  assert(await dialog.locator('#network-growth-increase').isDisabled());
  await tap('#networkSettingsDialog [data-reset]');
  assert.equal(await dialog.locator('#network-growth').textContent(),'65%');
  await page.screenshot({path:path.join(artifacts,touch?'touch-settings.png':'desktop-settings.png')});
  await tap('#networkSettingsDialog [data-cancel]');
  await page.evaluate(()=>networkTest.sort('temperature'));
  await open();
  const temperaturePath=await page.evaluate(markup=>{
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.innerHTML=markup;return svg.querySelector('path').getAttribute('d');
  },SORT_MODES.find(mode=>mode.method==='temperature').icon);
  assert.equal(await background('first').locator('path').getAttribute('d'),temperaturePath);
  assert.equal(await background('luminance').locator('svg').innerHTML(),expectedLuminance);
  await tap('[data-network-mode="palette"]');
  assert.equal(await background('first').isEnabled(),true);
  await tap('[data-network-background="first"]');
  await tap('#networkSettingsDialog [type=submit]');
  assert.equal((await state()).personal.backgroundMode,'first');
  assert.deepEqual(errors,[]);
  console.log('PASS native settings',touch);
  await context.close();continue;
 }
 if(process.env.NETWORK_VISUAL_ONLY){await page.evaluate(()=>networkTest.visual());await tap('#btnEvolutionDrawerInternal');await page.waitForTimeout(350);await tap('#btnNetwork');await page.waitForTimeout(350);await page.screenshot({path:path.join(artifacts,touch?'touch-before.png':'desktop-before.png')});await page.evaluate(()=>networkTest.stepMany(500));await page.waitForTimeout(400);await page.locator('#boardCanvas').screenshot({path:path.join(artifacts,touch?'touch-canvas.png':'desktop-canvas.png')});await page.screenshot({path:path.join(artifacts,touch?'touch-after.png':'desktop-after.png')});console.log('PASS visual',touch);await context.close();continue;}
 await page.evaluate(()=>networkTest.setup());assert.equal(await page.locator('#btnNetwork').getAttribute('data-evolution-slot'),'13');await tap('#btnEvolutionDrawerInternal');await page.waitForTimeout(350);assert(await page.locator('#btnNetwork').isVisible());await tap('#btnNetwork');assert.equal((await state()).armed,'network');assert.equal(await page.locator('#btnNetwork').getAttribute('aria-pressed'),'true');
 const before=await state();await tap('#btnStepForward');const stepped=await state();assert.equal(stepped.runtime.frame,1);await tap('#btnUndo');assert.deepEqual((await state()).tiles,before.tiles);assert.equal((await state()).runtime.frame,0);await tap('#btnRedo');assert.deepEqual((await state()).runtime,stepped.runtime);
 const firstRecipe=(await state()).logs.join('\n');const firstPlayed=await replay(firstRecipe);assert.deepEqual(firstPlayed.tiles,stepped.tiles);assert.deepEqual(firstPlayed.runtime,stepped.runtime);
 await open();await setPercent('growth',90);await page.locator('#networkSettingsDialog [data-cancel]').click();assert.equal((await state()).personal.growth,65);
 await tap('#btnPlayPauseLife');await page.waitForFunction(()=>networkTest.state().gen>=15);
 const rect=await page.locator('#boardCanvas').boundingBox(),a={x:rect.x+rect.width*.3,y:rect.y+rect.height*.4},b={x:rect.x+rect.width*.65,y:rect.y+rect.height*.55};
 if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*i/6,y:a.y+(b.y-a.y)*i/6}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}else{await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:6});await page.mouse.up();}
 await tap('#btnCycleSort');await open();await setPercent('growth',90);await setPercent('branching',35);await page.locator('#networkSettingsDialog [type=submit]').click();assert((await state()).playing);assert.equal((await state()).personal.growth,90);await page.waitForTimeout(120);await tap('#btnPlayPauseLife');const live=await state();assert(live.logs.some(line=>line.includes('DRAW_STROKE')));assert(live.logs.some(line=>line.includes('SIMULATION_RULES')&&line.includes('"growth":90')));
 const liveRecipe=live.logs.join('\n');await tap('#btnUndo');await tap('#btnRedo');assert.deepEqual((await state()).tiles,live.tiles);assert.deepEqual((await state()).runtime,live.runtime);const recipe=(await state()).logs.join('\n');const played=await replay(recipe);assert.deepEqual(played.tiles,live.tiles);assert.deepEqual(played.runtime,live.runtime);
 assert.deepEqual((await replay(liveRecipe)).tiles,live.tiles,'unresolved live replay is exact too');
 const project=await page.evaluate(()=>networkTest.project());await tap('#btnStepForward');await page.evaluate(p=>networkTest.restore(p),JSON.parse(JSON.stringify(project)));assert.deepEqual((await state()).runtime,project.networkState.state);assert.deepEqual((await state()).tiles,live.tiles);
 await page.evaluate(()=>networkTest.setup());await tap('#btnNetwork');await tap('#btnStepForward');await tap('#btnTuring');assert.equal((await state()).armed,'turing');await tap('#btnNetwork');assert.equal((await state()).armed,'network');await tap('#btnNetwork');assert.equal((await state()).rules.mode,undefined);await tap('#btnNetwork');assert.equal((await state()).armed,null);assert.equal(await page.locator('#btnNetwork').getAttribute('aria-pressed'),'false');await tap('#btnNetwork');assert.equal((await state()).runtime.frame,0);
 const mixed=await state();const mixedPlayed=await replay(mixed.logs.join('\n'));assert.deepEqual(mixedPlayed.tiles,mixed.tiles);assert.deepEqual(mixedPlayed.runtime,mixed.runtime);
 await open();await page.screenshot({path:path.join(artifacts,touch?'touch-settings.png':'desktop-settings.png')});await page.locator('#networkSettingsDialog [data-cancel]').click();
 // Visual sample begins with the user's existing pigments, rather than a generated object.
 await page.evaluate(()=>{networkTest.visual();});await tap('#btnNetwork');await page.screenshot({path:path.join(artifacts,touch?'touch-before.png':'desktop-before.png')});await page.evaluate(()=>networkTest.stepMany(500));await page.waitForTimeout(400);await page.locator('#boardCanvas').screenshot({path:path.join(artifacts,touch?'touch-canvas.png':'desktop-canvas.png')});await page.screenshot({path:path.join(artifacts,touch?'touch-after.png':'desktop-after.png')});
 await page.evaluate(()=>{networkTest.setup();});await tap('#btnNetwork');await page.evaluate(()=>networkTest.resize(59));await tap('#btnStepForward');assert.equal((await state()).runtime.n,59);const resized=await state();const resizedPlayed=await replay(resized.logs.join('\n'));assert.deepEqual(resizedPlayed.tiles,resized.tiles);assert.deepEqual(resizedPlayed.runtime,resized.runtime);
 await open();await setPercent('growth',90);await page.locator('#networkSettingsDialog [type=submit]').click();await page.evaluate(()=>networkTest.tech());if(await page.locator('#profileControls').isHidden())await page.locator('#btnConfigureProfiles').click();if(!(await page.locator('#profileActions').isVisible()))await tap('[data-profile-dot="0"]');await tap('#btnProfileSave');await boot(true);assert.equal((await state()).personal.growth,90);
 assert.deepEqual(errors,[]);console.log('PASS',JSON.stringify({touch,button:true,settings:true,nativePainting:true,sorting:true,undoRedo:true,macro:true,project:true,profile:true}));await context.close();
}}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
