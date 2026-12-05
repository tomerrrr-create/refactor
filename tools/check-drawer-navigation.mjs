// Drawer availability must match its selector even with stale modal markers.
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));
let source=await readFile(root+'js/app.js','utf8');
source=source.replace('      initializeApp();',`window.navigationTest={
 setup(){pauseLife();resetArmedState();n=21;initializeBoardAndCanvas(true);boardState.forEach(t=>{t.k=t.v=0;t.isGold=false;});isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');armSimulation('gravitationalSort');evolutionDrawer.applyLayout();updateLayout();renderToScreen(null);},
 gate(kind){isMacroLoaded=kind==='loaded';isMacroPlaying=kind==='macro';isExecutingMacroCommand=kind==='command';isSimModeActive=kind!=='creation';evolutionDrawer.refresh();},
 play:togglePlayPauseLife,pause:pauseLife,state:()=>({active:armedSimulation,playing:isLifePlaying})
 };initializeApp().then(()=>navigationTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const f=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');res.end(f==='js/app.js'?source:await readFile(root+f));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
 await context.addInitScript(()=>{localStorage.setItem('userLanguage','en');localStorage.setItem('colorGridOpeningChoice','false');});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.navigationTest?.ready);await page.evaluate(()=>navigationTest.setup());
 const selector=page.locator('#btnEvolutionDrawerInternal');
 const index=async()=>Number(await page.locator('#controlsContainer').getAttribute('data-evolution-page'));
 const cdp=touch?await context.newCDPSession(page):null;
 async function drag(origin,dx){
  const point=await page.evaluate(origin=>{
   const controls=document.getElementById('controlsContainer');let target;
   if(origin==='selector')target=document.getElementById('btnEvolutionDrawerInternal');
   else if(origin==='button')target=[...controls.querySelectorAll('[data-evolution-slot]')].find(b=>b.getBoundingClientRect().width>0&&!b.disabled&&getComputedStyle(b).visibility!=='hidden');
   else target=document.getElementById('simModeBackground');
   const r=target.getBoundingClientRect();return origin==='background'?{x:r.x+3,y:r.y+3}:{x:r.x+r.width/2,y:r.y+r.height/2};
  },origin);
  if(touch){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+dx*i/6,y:point.y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else{await page.mouse.move(point.x,point.y);await page.mouse.down();await page.mouse.move(point.x+dx,point.y,{steps:6});await page.mouse.up();}
 }
 for(const running of [false,true]){
  if(running)await page.evaluate(()=>navigationTest.play());
  for(const marker of ['none','dialog','modal','explanation']){
   await page.evaluate(marker=>{document.getElementById('navigationMarker')?.remove();if(marker==='none')return;const el=document.createElement(marker==='dialog'?'dialog':'div');el.id='navigationMarker';el.style.display='none';if(marker==='dialog')el.setAttribute('open','');else el.className=marker==='modal'?'modal-visible':'evolution-explanation is-visible';document.body.append(el);},marker);
   assert.equal(await selector.isEnabled(),true);
   const before=await index();await (touch?selector.tap():selector.click());assert.equal(await index(),(before+1)%3);
   for(const origin of ['selector','button','background'])for(const direction of [-1,1]){
    const before=await index();await drag(origin,80*direction);assert.equal(await index(),(before-direction+3)%3,`${marker}, ${origin}, running=${running}, direction=${direction}`);
   }
   const state=await page.evaluate(()=>navigationTest.state());assert.equal(state.active,'gravitationalSort');assert.equal(state.playing,running);
  }
  if(running)await page.evaluate(()=>navigationTest.pause());
 }
 await page.evaluate(()=>document.getElementById('navigationMarker')?.remove());
 for(const gate of ['loaded','macro','command','creation']){
  await page.evaluate(gate=>navigationTest.gate(gate),gate);assert.equal(await selector.isDisabled(),true);
  const before=await index();await drag('selector',80);assert.equal(await index(),before,gate+' blocks swipes and selector');
  await page.evaluate(()=>navigationTest.gate('normal'));
 }
 await page.waitForTimeout(350);assert.equal(await page.locator('.drawer-motion').count(),0);assert.deepEqual(errors,[]);
 console.log((touch?'Touch':'Mouse')+': selector/swipe availability matches; modal markers, both directions, all drawer origins, playback and macro gates passed');
 await cdp?.detach();await context.close();
}}finally{await browser.close();await new Promise(r=>server.close(r));}
