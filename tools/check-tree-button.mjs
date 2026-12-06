// Compare Tree with Gravity's real browser styles, including Creation and touch.
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));
let source=await readFile(root+'js/app.js','utf8');
source=source.replace('      initializeApp();',`window.treeButtonTest={
 setup(){experimentalSimulations.set('treeVariants',true);pauseLife();resetArmedState();n=15;initializeBoardAndCanvas(true);},
 mode:()=>isSimModeActive,play:togglePlayPauseLife,pause:pauseLife,
 state:()=>({active:armedSimulation,playing:isLifePlaying}),classic:()=>selectTreeMode('classic'),icon:()=>captureMacroActivityIcon(dom.btnTree)?.node.outerHTML,handoff:()=>handleEvolutionTap('gravitationalSort',cycleGravitationalSortMode)
 };initializeApp().then(()=>treeButtonTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const f=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');res.end(f==='js/app.js'?source:await readFile(root+f));}catch{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:320,height:740}:{width:1280,height:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
 await context.addInitScript(()=>{localStorage.setItem('userLanguage','en');localStorage.setItem('colorGridOpeningChoice','false');localStorage.setItem('colorGridPrepareStripMouse','true');});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.treeButtonTest?.ready);
 const tap=locator=>touch?locator.tap():locator.click();
 const show=async id=>{for(let i=0;i<3;i++){if(await page.locator('#'+id).isVisible())return;await tap(page.locator('#btnEvolutionDrawerInternal'));}assert.fail('Missing '+id);};
 const sample=id=>page.evaluate(id=>{const e=document.getElementById(id),s=getComputedStyle(e),v=getComputedStyle(e.querySelector('svg')),halo=getComputedStyle(e,'::before');return {color:v.stroke,weight:v.strokeWidth,width:v.width,height:v.height,scale:s.transform,touch:s.touchAction,haloOpacity:halo.opacity,haloState:halo.animationPlayState};},id);
 assert(!(await page.evaluate(()=>treeButtonTest.mode())));assert(!(await page.locator('#btnTree').isVisible()),'Tree is hidden in Creation');
 await page.evaluate(()=>treeButtonTest.setup());await tap(page.locator('#btnToggleSimMode'));await page.waitForFunction(()=>treeButtonTest.mode());
 const references={};
 for(const [name,id] of [['gravity','btnGravitationalSort'],['tree','btnTree']]){
  await show(id);await page.waitForTimeout(500);
  const idle=await sample(id);assert.equal(idle.touch,'none');
  const neighbor=await sample(name==='tree'?'btnFibonacci':'btnContour');assert.equal(idle.color,neighbor.color,'idle follows drawer ink');
  await tap(page.locator('#'+id));await page.waitForTimeout(500);
  const selected=await sample(id);assert.equal(selected.color,'rgb(255, 215, 0)');assert.equal(selected.haloOpacity,'0');assert.equal(selected.haloState,'paused');assert.equal(selected.scale,idle.scale,'selection keeps Gravity scale');
  await tap(page.locator('#btnPlayPauseLife'));await page.waitForTimeout(500);
  const playing=await sample(id);assert.equal(playing.color,'rgb(255, 215, 0)');assert.equal(playing.haloOpacity,'1');assert.equal(playing.haloState,'running');assert.equal(playing.scale,idle.scale);
  assert.equal((await sample(name==='tree'?'btnFibonacci':'btnContour')).color,'rgb(118, 103, 65)','other buttons use muted playback ink');
  await tap(page.locator('#btnPlayPauseLife'));await page.waitForTimeout(500);
  const paused=await sample(id);assert.equal(paused.haloOpacity,'0');assert.equal(paused.haloState,'paused');assert.equal(paused.color,'rgb(255, 215, 0)');
  references[name]={idle,selected,playing,paused};
 }
 for(const state of ['selected','playing','paused'])for(const key of ['color','weight','width','height','scale','touch','haloOpacity','haloState'])assert.equal(references.tree[state][key],references.gravity[state][key],state+' '+key+' matches Gravity');
 await page.evaluate(()=>treeButtonTest.classic());
 const tree=page.locator('#btnTree');assert(await tree.locator('.tree-classic-icon').isVisible());assert(!(await tree.locator('.tree-living-icon').isVisible()));
 const fill=()=>tree.locator('.tree-classic-icon path[fill]').evaluate(e=>getComputedStyle(e).fill);
 assert.equal(await fill(),'rgb(255, 215, 0)','Classic trunk follows selected gold');
 const captured=await page.evaluate(()=>treeButtonTest.icon());assert(captured.includes('M13.5 40H18'),'macro capture uses the transferred tree drawing');assert(!captured.includes('M18 38C20'),'macro capture omits the removed outline');
 await tap(page.locator('#btnPlayPauseLife'));await page.waitForTimeout(300);assert.equal(await fill(),'rgb(255, 215, 0)');assert.equal((await sample('btnTree')).scale,references.tree.idle.scale);
 await page.evaluate(()=>treeButtonTest.pause());await mkdir('/tmp/tree-icon',{recursive:true});await tree.screenshot({path:'/tmp/tree-icon/'+(touch?'touch':'mouse')+'.png'});
 await tap(page.locator('#btnPlayPauseLife'));await page.evaluate(()=>treeButtonTest.handoff());
 assert.equal(await fill(),await tree.locator('svg').evaluate(e=>getComputedStyle(e).stroke),'inactive Classic fill follows the same ink as its strokes');
 const box=await tree.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
 if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await page.waitForTimeout(650);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
 else{await page.mouse.move(x,y);await page.mouse.down();await page.waitForTimeout(650);await page.mouse.up();}
 const strip=page.locator('#evolutionPrepareStrip');assert.equal(await strip.locator('button').count(),8);
 const liveIcon=await strip.locator('[data-mode="classic"] svg').getAttribute('viewBox');assert.equal(liveIcon,'0 0 44 44');
 assert((await strip.locator('[data-mode="classic"]').innerHTML()).includes('M13.5 40H18'));assert(!(await strip.locator('[data-mode="classic"]').innerHTML()).includes('M18 38C20'));
 assert.equal(await strip.locator('[data-mode="living-d"] text').textContent(),'ד׳');assert(!(await strip.locator('[data-mode="living-d"]').innerHTML()).includes('M13.5 40H18'));
 await page.keyboard.press('Escape');await strip.waitFor({state:'hidden'});assert.equal((await page.evaluate(()=>treeButtonTest.state())).active,'gravitationalSort');await page.evaluate(()=>treeButtonTest.pause());
 await tap(page.locator('#btnToggleSimMode'));await page.waitForFunction(()=>!treeButtonTest.mode());await page.waitForTimeout(500);assert(!(await page.locator('#btnTree').isVisible()),'Tree hides again after leaving Simulation');
 assert.deepEqual(errors,[]);console.log((touch?'Touch 320px':'Mouse')+': Tree matches Gravity selection, scale, gold playback, halo, pause and Creation visibility');await context.close();
}}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
