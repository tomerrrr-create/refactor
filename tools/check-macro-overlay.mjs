// Real file loading and pointer navigation; expose observations and manual Stop only.
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));
let source=await readFile(path.join(root,'js/app.js'),'utf8');
source=source.replace('      initializeApp();',`window.overlayTest={stop:stopMacro,
configureDrawer:async()=>{
 const {assignEvolutionSlot}=await import('./evolution-drawer-settings.js');
 evolutionSlots=assignEvolutionSlot(evolutionSlots,11,'nudgeBrighter');
 evolutionSlots=assignEvolutionSlot(evolutionSlots,22,'spiral');
 evolutionDrawer.applyLayout();
 toggleSimMode({immediate:true});
},
state:()=>({control:activeEvolutionControl(),loaded:isMacroLoaded,playing:isMacroPlaying,fullscreen:isMacroFullscreen,animating:isAnimating,overlay:dom.macroOverlay.className,opacity:getComputedStyle(dom.macroOverlay).opacity,controls:getComputedStyle(dom.controlsContainer).opacity,board:boardState.map(t=>t.k),last:paletteLen()-1})};initializeApp().then(()=>overlayTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(file==='js/app.js'?source:await readFile(path.join(root,file)));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
try{for(const viewport of [{width:1280,height:1000},{width:390,height:844}]){
 for(const scenario of ['ordinary','before-entry','during-entry','after-entry','manual-stop','escape-exit']){
  const context=await browser.newContext({viewport,serviceWorkers:'block',isMobile:viewport.width<600,hasTouch:viewport.width<600});
  await context.addInitScript(()=>localStorage.setItem('colorGridOpeningChoice','false'));
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.overlayTest?.ready);
  await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  const delay=scenario==='before-entry'?150:scenario==='during-entry'?650:scenario==='manual-stop'?2000:1200;
  const stamp='00:00:'+String(Math.floor(delay/1000)).padStart(2,'0')+'.'+String(delay%1000).padStart(3,'0');
  const recipe='[00:00:00.000] INIT_STATE -> '+JSON.stringify({recipeVersion:2,n:9,pal:0,sort:'luminance',sep:0,board:'81x0'})+'\n['+stamp+'] Invert Colors -> Sort: luminance\n';
  await page.locator('#projectFileInput').setInputFiles({name:'overlay.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});
  await page.waitForFunction(()=>overlayTest.state().loaded);
  const boardBox=await page.locator('#boardCanvas').boundingBox();
  await page.locator('#btnMacroPlay').click();
  // Avoid locator stability waits outliving the 150 ms macro and painting after it ends.
  if(scenario!=='ordinary')await page.mouse.click(boardBox.x+boardBox.width/2,boardBox.y+boardBox.height/2);
  if(scenario==='manual-stop'){
   await page.waitForFunction(()=>overlayTest.state().fullscreen&&overlayTest.state().animating);
   await page.evaluate(()=>overlayTest.stop());
  }
  if(scenario==='escape-exit'){
   await page.waitForFunction(()=>!overlayTest.state().playing&&overlayTest.state().fullscreen);
   // Match Escape during the final fullscreen hold before the queued exit runs.
   await page.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen();else document.dispatchEvent(new Event('fullscreenchange'));});
  }
  await page.waitForFunction(()=>{const state=overlayTest.state();return !state.loaded&&!state.fullscreen&&!state.animating;});
  await page.waitForTimeout(500);
  const state=await page.evaluate(()=>overlayTest.state());
  assert.equal(state.loaded,false,scenario);assert.equal(state.fullscreen,false,scenario);
  assert.equal(state.overlay,'macro-overlay',scenario);assert.equal(state.opacity,'0',scenario);assert.equal(state.controls,'1',scenario);
  assert(state.board.every(k=>k===(scenario==='manual-stop'?0:state.last)),scenario+' preserves macro drawing');
  if(scenario!=='manual-stop'){
   await page.locator('#btnUndo').click();assert((await page.evaluate(()=>overlayTest.state())).board.every(k=>k===0),'Undo');
   await page.locator('#btnRedo').click();assert.deepEqual((await page.evaluate(()=>overlayTest.state())).board,state.board,'Redo');
  }
  await page.locator('#btnRandom').click();await page.waitForTimeout(300);
  assert.notDeepEqual((await page.evaluate(()=>overlayTest.state())).board,state.board,'first Random click reaches the button');
  assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport,scenario,passed:true}));await context.close();
 }
 for(const legacy of [false,true]){
  const mobile=viewport.width<600;
  const context=await browser.newContext({viewport,serviceWorkers:'block',isMobile:mobile,hasTouch:mobile});
  await context.addInitScript(lang=>{
   localStorage.setItem('userLanguage',lang);
   localStorage.setItem('colorGridOpeningChoice','false');
  },mobile?'he':'en');
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  const tap=locator=>mobile?locator.tap():locator.click();
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>window.overlayTest?.ready);
  await page.evaluate(()=>overlayTest.configureDrawer());

  const initial={...(legacy?{}:{recipeVersion:2}),n:9,pal:0,sort:'luminance',sep:0,board:'81x0'};
  const ruleHeader=legacy?' | Rules: ':' | Sort: luminance | Rules: ';
  const recipe=[
   '[00:00:00.000] INIT_STATE -> '+JSON.stringify(initial),
   '[00:00:00.200] STEP FORWARD -> Armed: gameOfLife'+ruleHeader+'{"survival":[2,3],"birth":[3]}',
   '[00:00:01.200] '+(legacy?'STEP FORWARD':'SIMULATION_RULES')+' -> Armed: turing'+ruleHeader+'No specific rules mapping',
   '[00:00:02.200] STEP FORWARD -> Armed: nudgeDarker'+ruleHeader+'{"nudgeTimingVersion":1,"intervalMs":0}',
   '[00:00:03.200] STEP FORWARD -> Armed: gravitationalSort'+ruleHeader+'{"direction":"pinwheel"}',
   '[00:00:04.200] DRAW_STROKE -> [{"i":10,"k":2}]',
   '[00:00:05.200] DRAW_STROKE -> [{"i":11,"k":3}]'
  ].join('\n');
  await page.locator('#projectFileInput').setInputFiles({name:'drawer-replay.txt',mimeType:'text/plain',buffer:Buffer.from(recipe)});
  await page.waitForFunction(()=>overlayTest.state().loaded);
  await tap(page.locator('#btnMacroPlay'));
  const controls=page.locator('#controlsContainer');
  const navigation=page.locator('#btnEvolutionDrawerInternal');
  const waitForControl=control=>page.waitForFunction(control=>overlayTest.state().control===control,control);
  const assertDrawer=async(index,button)=>{
   assert.equal(await controls.getAttribute('data-evolution-page'),String(index));
   assert.equal(await controls.locator('.drawer-pagination [data-current]').count(),1);
   assert.equal(await controls.locator('.drawer-pagination > *').nth(index).getAttribute('data-current'),'');
   assert.equal(await controls.locator('.drawer-motion-layer').count(),0);
   assert(await page.locator(button).isVisible());
   assert(await navigation.isDisabled(),'manual drawer navigation stays locked while the macro runs');
  };
  await waitForControl('gameOfLife');await assertDrawer(0,'#btnGameOfLife');
  await waitForControl('turing');await assertDrawer(1,'#btnTuring');
  await waitForControl('nudgeDarker');await assertDrawer(1,'#btnNudgeBrighter');
  if(!legacy){
   await tap(page.locator('#boardCanvas'));
   await page.waitForFunction(()=>overlayTest.state().fullscreen);
   await waitForControl('spiral');
   assert.equal(await controls.getAttribute('data-evolution-page'),'1','the hidden drawer stays put in fullscreen');
   await page.evaluate(async()=>{
    if(document.fullscreenElement)await document.exitFullscreen();
    else document.dispatchEvent(new Event('fullscreenchange'));
   });
   await page.waitForFunction(()=>!overlayTest.state().fullscreen);
  }else await waitForControl('spiral');
  await assertDrawer(2,'#btnSpiral');
  await page.waitForFunction(()=>!overlayTest.state().loaded);
  const state=await page.evaluate(()=>overlayTest.state());
  assert.equal(state.board[10],2);
  assert.equal(state.board[11],3);
  assert.equal(await controls.getAttribute('data-evolution-page'),'2','drawing and completion keep the last shown drawer');
  assert(await navigation.isEnabled());
  await tap(navigation);
  assert.equal(await controls.getAttribute('data-evolution-page'),'0','manual navigation works again after replay');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({viewport,legacy,drawerReplay:true}));
  await context.close();
 }
}}finally{await browser.close();await new Promise(r=>server.close(r));}
