// Native palette-first lesson and optional symmetry/history/Magnet chapter.
// The fixture fixes stochastic moves for replay comparisons; reload keeps normal Startup randomness.
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';import {createServer} from 'node:http';import assert from 'node:assert/strict';const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));let app=await readFile(root+'js/app.js','utf8');app=app.replace('      initializeApp();',`window.introCheck={tech:()=>modals.openTechnicianMenu(),fixture(){Math.random=()=>.25;n=21;separatorPx=2;initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{t.k=t.v=i%paletteLen();});history=[];future=[];artRecipeLog=[];logCurrentStateAsInit();},relocateGravity(){const slots=[...evolutionSlots];slots[slots.indexOf('gravitationalSort')]=slots[28];slots[28]='gravitationalSort';const magnetIndex=slots.indexOf('magnet');slots[magnetIndex]=slots[19];slots[19]='magnet';evolutionSlots=slots;evolutionDrawer.applyLayout();},state:()=>({n,separatorPx,colors:boardState.map(t=>t.k),brushSize,sort:currentSortMethod,symmetry:symmetryMode,future:future.length,history:history.length,logs:artRecipeLog.length,playing:isLifePlaying,gen:currentGenerationCount,active:armedSimulation}),replay:text=>{pauseLife();macroQueue=parseMacroText(text);currentMacroStep=0;pendingMacroPalette=null;isMacroLoaded=true;playMacro();},done:()=>!isMacroPlaying&&!isLifePlaying&&!isMacroLoaded,recipe:async()=>await createArtRecipeFile().text()};initializeApp().then(()=>introCheck.ready=true);`);for(const ms of [5000,1500,2000])app=app.replace('await new Promise(r => setTimeout(r, '+ms+'));','');const server=createServer(async(req,res)=>{try{const f=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');res.end(f==='js/app.js'?app:await readFile(root+f));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{for(const touch of (process.env.INTRO_TOUCH_ONLY ? [true] : process.env.INTRO_MOUSE_ONLY ? [false] : [false,true])){const context=await browser.newContext({viewport:touch?{width:Number(process.env.INTRO_WIDTH)||390,height:Number(process.env.INTRO_HEIGHT)||844}:{width:1280,height:900},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});await context.addInitScript(t=>localStorage.setItem('userLanguage',t?'he':'en'),touch);const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.introCheck?.ready);await page.evaluate(()=>{introCheck.fixture();introCheck.relocateGravity();});const before=await page.evaluate(()=>introCheck.state());const tap=selector=>touch?page.locator(selector).tap():page.locator(selector).click();await page.evaluate(()=>introCheck.tech());
assert.equal(await page.locator('#btnShowIntroStartMenu').count(),1);
assert(await page.evaluate(()=>{
 const panel=document.getElementById('technicianSettingsScroll'),links=panel.firstElementChild;
 return links.classList.contains('technician-learning-links')&&links.children[0].id==='btnShowIntroStartMenu'&&links.children[1].id==='btnTechnicianHelp'&&links.children[2].id==='btnTechnicianStudio';
}),'lesson and WTF help are the first menu entries');
for(const id of ['#btnShowIntroStartMenu','#btnTechnicianHelp','#btnTechnicianStudio'])assert(await page.locator(id).evaluate(e=>{
 const r=e.getBoundingClientRect(),d=document.getElementById('technicianDialog').getBoundingClientRect();
 return r.top>=d.top&&r.bottom<=d.bottom&&r.width>=44&&r.height>=44;
}),'learning links are visible without scrolling');
await page.screenshot({path:'/tmp/technician-learning-links-'+touch+'.png'});
await tap('#btnTechnicianHelp');await page.locator('#helpModal.modal-visible').waitFor();
assert.equal(await page.locator('#technicianDialog').evaluate(e=>e.open),false);
assert.deepEqual(await page.evaluate(()=>introCheck.state()),before,'help preserves board, history and logger');
await page.waitForFunction(()=>document.activeElement.id==='btnHelpModalClose');
await tap('#helpTabCreation');assert(await page.locator('#helpPanelCreation').isVisible());
await tap('#btnHelpModalClose');await page.locator('#helpModal.modal-visible').waitFor({state:'hidden'});
await page.evaluate(()=>introCheck.tech());await tap('#btnShowIntroStartMenu');assert.deepEqual(await page.evaluate(()=>introCheck.state()),before,'opening keeps board/settings/history/logger');
const next=page.locator('#startupIntroNext');let pending;const phase=async id=>{await page.waitForFunction(id=>document.querySelector('#startupIntro').dataset.stage===id,id);assert(await next.isVisible(),'hands remain visible '+id);assert(await next.isDisabled(),'must perform action before advancing '+id);await next.evaluate(e=>e.click());assert.equal(await page.locator('#startupIntro').getAttribute('data-stage'),id,'disabled button cannot advance');await page.waitForTimeout(230);assert(await page.locator('#startupIntroCard').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;}),'instruction stays inside the viewport '+id);pending=await next.evaluate(e=>({height:document.getElementById('startupIntroCard').getBoundingClientRect().height,color:getComputedStyle(e).color,target:e.getBoundingClientRect().width,icon:e.querySelector('svg').getBoundingClientRect().width}));assert(pending.target>=44);assert.equal(pending.icon,33);};const done=async()=>{await page.waitForFunction(()=>!document.getElementById('startupIntroNext').disabled);await page.waitForTimeout(230);const enabled=await next.evaluate(e=>({height:document.getElementById('startupIntroCard').getBoundingClientRect().height,color:getComputedStyle(e).color}));assert.equal(enabled.height,pending.height,'card keeps its height');assert.notEqual(enabled.color,pending.color,'silver changes to gold');await page.screenshot({path:'/tmp/intro-'+touch+'-'+await page.locator('#startupIntro').getAttribute('data-stage')+'.png'});const previous=await page.locator('#startupIntro').getAttribute('data-stage');await tap('#startupIntroNext');await page.waitForFunction(previous=>document.querySelector('#startupIntro').dataset.stage!==previous,previous);};
async function drag(id,dx,dy,hold=0){const b=await page.locator(id).boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;if(touch){const c=await context.newCDPSession(page);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});if(hold)await page.waitForTimeout(hold);else for(let i=1;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/6,y:y+dy*i/6}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}else{await page.mouse.move(x,y);await page.mouse.down();if(hold)await page.waitForTimeout(hold);else await page.mouse.move(x+dx,y+dy,{steps:6});await page.mouse.up();}await page.waitForTimeout(150);}
await phase('palette-tap');await tap('#btnPalette');await tap('#btnPalette');await done();
await phase('palette-open');await drag('#btnPalette',0,-48);await page.locator('#paletteModal.modal-visible').waitFor();await tap('#btnPaletteModalClose');await done();
await phase('color-tap');await tap('#btnColorPicker');await done();await phase('color-hold');await drag('#btnColorPicker',0,0,700);await done();
await phase('color-open');await drag('#btnColorPicker',0,-48);await page.locator('#colorPickerModal.modal-visible').waitFor();await tap('#btnColorPickerCloseTop');await done();
await phase('size');await drag('#btnColorPicker',48,0);await done();
await phase('draw');const board=page.locator('#boardCanvas');const box=await board.boundingBox();if(touch)await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);else await page.mouse.click(box.x+box.width/2,box.y+box.height/2);await done();
await phase('gravity');await tap('#btnGravitationalSort');await done();await phase('step');await tap('#btnStepForward');await done();await phase('play');await tap('#btnPlayPauseLife');await done();await phase('pause');await tap('#btnPlayPauseLife');await done();
await page.waitForFunction(()=>document.querySelector('#startupIntro').dataset.stage==='explore');
assert(await next.isEnabled());assert(await page.locator('#startupIntroExplore').isVisible());
const choice=await page.evaluate(()=>introCheck.state());assert.equal(choice.playing,false);
if(process.env.INTRO_SKIP_EXTENSION){await tap('#startupIntroSkip');assert.deepEqual(await page.evaluate(()=>introCheck.state()),choice);}
else {
 await tap('#startupIntroNext');await phase('symmetry');assert.deepEqual(await page.evaluate(()=>introCheck.state()),choice,'continuing leaves artwork, preferences and logger unchanged');
 for(let i=0;i<5&&await next.isDisabled();i++)await tap('#btnSymmetry');await done();
 const drawLine=async(offset)=>{const b=await board.boundingBox();const x=b.x+b.width*.27,y=b.y+b.height*offset;
  if(touch){const c=await context.newCDPSession(page);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+b.width*.13,y:y+b.height*.09}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
  else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+b.width*.13,y+b.height*.09,{steps:5});await page.mouse.up();}
 };
 await phase('symmetry-draw');await drawLine(.32);await done();
 await phase('symmetry-next');for(let i=0;i<5&&await next.isDisabled();i++)await tap('#btnSymmetry');await done();
 await phase('symmetry-draw-again');const beforeLine=await page.evaluate(()=>introCheck.state());await drawLine(.59);const afterLine=await page.evaluate(()=>introCheck.state());assert.notDeepEqual(afterLine.colors,beforeLine.colors);await done();
 await phase('undo');await tap('#btnUndo');const undone=await page.evaluate(()=>introCheck.state());assert.deepEqual(undone.colors,beforeLine.colors);assert.equal(undone.symmetry,afterLine.symmetry);await done();
 await phase('redo');await tap('#btnRedo');const redone=await page.evaluate(()=>introCheck.state());assert.deepEqual(redone.colors,afterLine.colors);assert.equal(redone.symmetry,afterLine.symmetry);await done();
 await phase('magnet');await tap('#btnMagnetModes');await done();assert.equal((await page.evaluate(()=>introCheck.state())).playing,false);
 await phase('magnet-play');await tap('#btnPlayPauseLife');await done();
 await phase('magnet-pause');await tap('#btnPlayPauseLife');await done();
 const expected=await page.evaluate(()=>introCheck.state()),recipe=await page.evaluate(()=>introCheck.recipe());
 assert(recipe.includes('UNDO')&&recipe.includes('REDO'),'ordinary history actions are recorded');
 await page.evaluate(text=>introCheck.replay(text),recipe);await page.waitForFunction(()=>introCheck.done(),null,{timeout:30000});assert.deepEqual((await page.evaluate(()=>introCheck.state())).colors,expected.colors,'extended lesson replays exactly');
}
assert(await page.locator('#startupIntro').isHidden());assert.equal((await page.evaluate(()=>introCheck.state())).playing,false);assert.equal(await page.locator('#controlsContainer > [inert], #board[inert]').count(),0,'all controls released');
const final=await page.evaluate(()=>introCheck.state());await page.evaluate(()=>introCheck.tech());await tap('#btnShowIntroStartMenu');await tap('#startupIntroSkip');assert.deepEqual(await page.evaluate(()=>introCheck.state()),final,'skip keeps artwork');await page.evaluate(()=>{localStorage.setItem('colorGridIntroShow','true');localStorage.setItem('colorGridIntroQuickStart','false');});await page.reload();await page.waitForFunction(()=>window.introCheck?.ready);await phase('palette-tap');assert.equal((await page.evaluate(()=>introCheck.state())).n,249);assert(new Set((await page.evaluate(()=>introCheck.state())).colors).size>1,'debug intro preserves the regular random Startup board');await page.keyboard.press('Escape');assert(await page.locator('#startupIntro').isHidden());if(await page.locator('#controlsContainer').evaluate(e=>e.classList.contains('sim-mode-active')))await tap('#btnToggleSimMode');
await page.waitForFunction(()=>!document.getElementById('controlsContainer').classList.contains('sim-mode-active'));
const creation=await page.evaluate(()=>introCheck.state());await tap('#btnTutorial');await tap('#helpTabTools');await tap('#btnOpenDebug');await tap('#btnTechnicianHelp');
await page.waitForFunction(()=>document.activeElement.id==='btnHelpModalClose');
assert.equal(await page.locator('#helpTabCreation').getAttribute('aria-selected'),'true');
assert.equal(await page.locator('#technicianDialog').evaluate(e=>e.open),false);
assert.deepEqual(await page.evaluate(()=>introCheck.state()),creation,'creation help round trip preserves the workspace');
await tap('#btnHelpModalClose');await page.waitForFunction(()=>document.activeElement.id==='btnTutorial');
await tap('#btnTutorial');await tap('#helpTabTools');await tap('#btnOpenDebug');await tap('#btnShowIntroStartMenu');
await page.waitForFunction(()=>document.querySelector('#startupIntro').dataset.stage==='palette-tap');
assert.equal(await page.locator('#helpModal').evaluate(e=>e.classList.contains('modal-visible')),false,'help does not cover the lesson opened through its technician link');
assert.deepEqual((await page.evaluate(()=>introCheck.state())).colors,creation.colors);await tap('#startupIntroSkip');
assert.deepEqual(errors,[]);console.log(JSON.stringify({touch,passed:true}));await context.close();}}
finally{await browser.close();await new Promise(r=>server.close(r));}
