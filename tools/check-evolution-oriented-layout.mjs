// Native layout flag, unchanged Creation, gestures, history/replay and profile persistence.
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
let source=await readFile(root+'js/app.js','utf8');
source=source.replace('      initializeApp();',`window.layoutTest={
 fixture(){stopMacro();pauseLife();resetArmedState();n=21;initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{t.k=t.v=(i*7)%paletteLen();t.isGold=false;});history=[];future=[];artRecipeLog=[];logCurrentStateAsInit();renderToScreen(null);},
 tech:()=>modals.openTechnicianMenu(),reset:()=>settingsProfiles.resetToDefaults(),
 state:()=>({flag:evolutionOrientedLayout,mode:isSimModeActive,playing:isLifePlaying,gen:currentGenerationCount,tiles:boardState.map(t=>[t.k,t.v,!!t.isGold]),history:history.length,future:future.length,logs:[...artRecipeLog]}),
 recipe:async()=>await createArtRecipeFile().text(),
 replay:text=>{pauseLife();macroQueue=parseMacroText(text);currentMacroStep=0;pendingMacroPalette=null;settingsProfiles.beginReplay();isMacroLoaded=true;playMacro();},done:()=>!isMacroPlaying&&!isLifePlaying&&!isMacroLoaded
};initializeApp().then(()=>layoutTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const f=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.html')?'text/html':'application/octet-stream');res.end(f==='js/app.js'?source:await readFile(root+f));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:440,height:956}:{width:1280,height:900},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
 await context.addInitScript(touch=>localStorage.setItem('userLanguage',touch?'he':'en'),touch);
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.layoutTest?.ready);await page.waitForTimeout(600);
 const tap=id=>touch?page.locator(id).tap():page.locator(id).click(),state=()=>page.evaluate(()=>layoutTest.state());
 const swipe=async(id,dx,dy)=>{const b=await page.locator(id).boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
  if(touch){const c=await context.newCDPSession(page);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=3;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/3,y:y+dy*i/3}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
  else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:3});await page.mouse.up();}
 };
 const position=async(id,row,col)=>assert.deepEqual(await page.locator(id).evaluate(e=>{const s=getComputedStyle(e);return [s.gridRowStart,s.gridColumnStart];}),[String(row),String(col)]);
 const historyPositions=async swapped=>{await position('#btnUndo',4,swapped?7:9);await position('#btnRedo',4,swapped?3:1);await position('#btnSave',swapped?3:4,swapped?1:3);};
 const setFlag=async value=>{await page.evaluate(()=>layoutTest.tech());await tap('#btnConfigureAbTest');await tap('#technicianModesEntry > summary');if(await page.locator('#evolutionOrientedLayoutToggle').isChecked()!==value)await tap('#evolutionOrientedLayoutToggle');await tap('#btnTechnicianCloseTop');assert.equal((await state()).flag,value);};
 const changeProfile=async index=>{await page.evaluate(()=>layoutTest.tech());await tap('#btnConfigureProfiles');await tap('[data-profile-choice="'+index+'"]');await tap('#btnTechnicianCloseTop');};
 const topRow=async()=>{
  const ids=['btnColorPicker','btnStepForward','btnPalette','btnPlayPauseLife','btnSymmetry'];
  const columns=[1,4,5,6,9];
  for(const [index,id] of ids.entries())await position('#'+id,1,columns[index]);
  await position('#brushWindSelector',2,1);
  await position('#btnContoursAction',2,9);
  const central=await page.locator('#controlsContainer > button.ctrl').evaluateAll(buttons=>buttons
   .map(button=>({button,style:getComputedStyle(button)}))
   .filter(({button,style})=>button.getClientRects().length&&style.display!=='none'&&style.gridRowStart==='1'&&
     Number(style.gridColumnStart)>=3&&Number(style.gridColumnStart)<=7)
   .sort((a,b)=>Number(a.style.gridColumnStart)-Number(b.style.gridColumnStart))
   .map(({button})=>button.id));
  assert.deepEqual(central,['btnStepForward','btnPalette','btnPlayPauseLife']);

  const rows=await page.evaluate(ids=>ids.map(id=>{
   const rect=document.getElementById(id).getBoundingClientRect();
   return {left:rect.left,right:rect.right,centerY:(rect.top+rect.bottom)/2};
  }),ids);
  assert(rows.every((rect,i)=>Math.abs(rect.centerY-rows[0].centerY)<1&&(!i||rect.left>=rows[i-1].right-1)),
   'Evolution places the controls in a single physical left-to-right row');
 };
 assert.equal((await state()).flag,true);await historyPositions(true);await topRow();await position('#btnDark',4,9);await setFlag(false);await topRow();await historyPositions(false);await position('#btnDark',3,1);await position('#btnToggleSimMode',4,7);assert(!(await page.locator('#btnEvolutionHelp').isVisible()));
 await tap('#btnToggleSimMode');await page.waitForFunction(()=>!layoutTest.state().mode);await page.waitForTimeout(600);
 await position('#btnDark',2,5);await position('#btnToggleSimMode',4,7);await historyPositions(false);
 const creation=await state();await setFlag(true);assert.deepEqual((await state()).tiles,creation.tiles);assert.deepEqual((await state()).logs,creation.logs);
 await position('#btnDark',2,5);await position('#btnToggleSimMode',4,7);await historyPositions(false);assert(!(await page.locator('#btnEvolutionHelp').isVisible()));
 await tap('#btnTutorial');await page.locator('#helpChoiceDialog[open]').waitFor();
 await tap('#btnHelpControlsRules');await page.locator('#helpModal.modal-visible').waitFor();
 assert.equal(await page.locator('#helpTabCreation').getAttribute('aria-selected'),'true');
 await tap('#btnHelpModalClose');await page.locator('#helpModal').waitFor({state:'hidden'});
 await swipe('#btnDark',0,45);await page.waitForTimeout(150);assert.equal((await state()).mode,false,'Creation Go Dark swipe is unchanged');
 await tap('#btnToggleSimMode');await page.waitForFunction(()=>layoutTest.state().mode);await page.waitForTimeout(600);
 await position('#btnDark',4,9);await historyPositions(true);await position('#btnEvolutionHelp',4,1);assert(!(await page.locator('#btnToggleSimMode').isVisible()));
 await tap('#brushWindSelector');
 assert(await page.locator('#btnColorPicker').isHidden());
 assert(await page.locator('#btnWind').isVisible());
 await position('#btnWind',1,1);
 await position('#brushWindSelector',2,1);
 await tap('#brushWindSelector');
 await topRow();

 assert.equal(await page.locator('#btnEvolutionHelp svg').evaluate(e=>e.outerHTML),await page.locator('#btnResetBoard svg').evaluate(e=>e.outerHTML),'reuse exact Studio SVG');
 await page.screenshot({path:'/tmp/evolution-oriented-layout-'+touch+'.png'});
 const captureBefore=await state();await tap('#btnSave');await page.locator('#saveModal.modal-visible').waitFor();await tap('#btnModalClose');await page.locator('#saveModal').waitFor({state:'hidden'});assert.deepEqual(await state(),captureBefore,'Capture keeps its action and does not alter artwork/history');
 const helpBefore=await state();
 await swipe('#btnEvolutionHelp',0,-45);await page.waitForFunction(()=>document.getElementById('technicianDialog').open);
 assert.equal(await page.locator('#helpModal').evaluate(e=>e.classList.contains('modal-visible')),false,'upward swipe does not also open help');
 assert.deepEqual(await state(),helpBefore);
 if(process.env.EVOLUTION_TOOLBAR_ONLY){
  await tap('#btnTechnicianCloseTop');
  await tap('#btnEvolutionHelp');await page.locator('#helpChoiceDialog[open]').waitFor();
  await tap('#btnHelpControlsRules');await page.locator('#helpModal.modal-visible').waitFor();
  assert.deepEqual(await state(),helpBefore);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({touch,toolbar:true,wind:true,save:true,help:true}));
  await context.close();continue;
 }
 const studioLink=page.locator('#technicianDialog > .technician-footer #btnTechnicianStudio');
 const studioBounds=await studioLink.boundingBox();
 const dialogBounds=await page.locator('#technicianDialog').boundingBox();
 assert(studioBounds.x < dialogBounds.x+dialogBounds.width/3,'Studio is physically left in both directions');
 assert(studioBounds.y>dialogBounds.y+dialogBounds.height-60,'Studio stays at the bottom');
 await page.screenshot({path:'/tmp/technician-menu-layout-'+touch+'.png'});
 // A small same-origin receiver verifies only the app handoff, without loading Studio's engine.
 await context.route('**/studio/**',route=>route.fulfill({contentType:'text/html',body:`<script>
 const token=location.hash.slice('#transfer='.length);
 addEventListener('message',e=>{if(e.data?.type==='FYI_STUDIO_RECIPE'){document.body.dataset.received=String(e.data.file instanceof File&&e.data.file.size>0);opener.postMessage({type:'FYI_STUDIO_RECEIVED',token},location.origin);}});
 addEventListener('load',()=>opener.postMessage({type:'FYI_STUDIO_READY',token},location.origin));
 </script>`}));
 const popupPromise=page.waitForEvent('popup');await tap('#btnTechnicianStudio');const popup=await popupPromise;
 await popup.waitForFunction(()=>document.body.dataset.received==='true');assert(new URL(popup.url()).pathname.endsWith('/studio/'));await popup.close();await page.bringToFront();
 assert.deepEqual(await state(),helpBefore,'Studio export leaves artwork and playback unchanged');
 await tap('#btnEvolutionHelp');await page.locator('#helpChoiceDialog[open]').waitFor();await tap('#btnHelpControlsRules');await page.locator('#helpModal.modal-visible').waitFor();assert.deepEqual(await state(),helpBefore);assert.equal(await page.locator('dialog[open]').count(),0,'help does not launch Studio');await tap('#btnHelpModalClose');
 await page.evaluate(()=>layoutTest.fixture());const drawing=await state();await tap('#btnDark');await page.waitForFunction(()=>layoutTest.state().tiles.every(t=>t[0]===0));assert.equal((await state()).flag,true);
 await tap('#btnUndo');assert.deepEqual((await state()).tiles,drawing.tiles);assert.equal((await state()).flag,true);
 await tap('#btnRedo');assert((await state()).tiles.every(t=>t[0]===0));assert.equal((await state()).flag,true);
 const recorded=await state(),recipe=await page.evaluate(()=>layoutTest.recipe());await page.evaluate(text=>layoutTest.replay(text),recipe);await page.waitForFunction(()=>layoutTest.done(),null,{timeout:30000});assert.deepEqual((await state()).tiles,recorded.tiles);assert.equal((await state()).flag,true);
 await page.evaluate(()=>layoutTest.fixture());await tap('#btnGravitationalSort');await tap('#btnPlayPauseLife');await page.waitForFunction(()=>layoutTest.state().playing);await historyPositions(true);assert(!(await page.locator('#btnSave').isVisible()),'Capture stays unavailable during playback');
 await swipe('#btnDark',0,45);await page.waitForTimeout(150);assert((await state()).playing);assert((await state()).mode,'cannot switch panels during playback');
 await tap('#btnPlayPauseLife');await page.waitForFunction(()=>!layoutTest.state().playing);
 await page.locator('#btnSave').waitFor({state:'visible'});const paused=await state();await swipe('#btnDark',0,45);await page.waitForFunction(()=>!layoutTest.state().mode);await page.waitForTimeout(600);assert.deepEqual((await state()).tiles,paused.tiles);assert.deepEqual((await state()).logs,paused.logs,'panel gesture adds no logger action');
 await changeProfile(1);assert.equal((await state()).flag,false);await historyPositions(false);await changeProfile(0);assert.equal((await state()).flag,true);await historyPositions(false);
 await page.reload();await page.waitForFunction(()=>window.layoutTest?.ready);assert.equal((await state()).flag,true);assert(await page.locator('#controlsContainer').evaluate(e=>e.hasAttribute('data-evolution-oriented-layout')));await historyPositions(true);await position('#btnDark',4,9);
 await setFlag(false);await historyPositions(false);await position('#btnDark',3,1);await position('#btnToggleSimMode',4,7);assert(!(await page.locator('#btnEvolutionHelp').isVisible()));
 await setFlag(true);await page.evaluate(()=>layoutTest.reset());assert.equal((await state()).flag,true,'Profile Reset restores On in profile 1');await historyPositions(true);await position('#btnDark',4,9);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({touch,off:true,creationUnchanged:true,help:true,gesture:true,history:true,macro:true,profiles:true,reload:true,reset:true}));await context.close();
}}finally{await browser.close();await new Promise(r=>server.close(r));}
