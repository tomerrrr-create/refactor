// Native automatic lesson, live Magnet painting and optional symmetry/history chapter.
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
let app=await readFile(root+'js/app.js','utf8');
app=app.replace('      initializeApp();',`window.introCheck={
 tech:()=>modals.openTechnicianMenu(),
 fixture(){Math.random=()=>.25;pauseLife();n=21;separatorPx=2;initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{t.k=t.v=i%paletteLen();});history=[];future=[];artRecipeLog=[];logCurrentStateAsInit();},
 relocate(){const slots=[...evolutionSlots];slots[slots.indexOf('gravitationalSort')]=slots[28];slots[28]='gravitationalSort';const at=slots.indexOf('magnet');slots[at]=slots[19];slots[19]='magnet';evolutionSlots=slots;evolutionDrawer.applyLayout();},
 state:()=>({n,colors:boardState.map(t=>t.k),sort:currentSortMethod,symmetry:symmetryMode,brush:selectedColorIndex,anchor:magnetAnchorIndex(palette(),magnetRules,C.PALETTES[activePaletteIndex].originalColors),history:history.length,future:future.length,logs:[...artRecipeLog],playing:isLifePlaying,gen:currentGenerationCount,active:armedSimulation}),
 replay:text=>{pauseLife();macroQueue=parseMacroText(text);currentMacroStep=0;pendingMacroPalette=null;settingsProfiles.beginReplay();isMacroLoaded=true;playMacro();},
 done:()=>!isMacroPlaying&&!isLifePlaying&&!isMacroLoaded,recipe:async()=>await createArtRecipeFile().text()
};initializeApp().then(()=>introCheck.ready=true);`);
for(const ms of [5000,1500,2000])app=app.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const f=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');res.end(f==='js/app.js'?app:await readFile(root+f));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{for(const touch of (process.env.INTRO_TOUCH_ONLY?[true]:process.env.INTRO_MOUSE_ONLY?[false]:[false,true])){
 const context=await browser.newContext({viewport:touch?{width:Number(process.env.INTRO_WIDTH)||390,height:Number(process.env.INTRO_HEIGHT)||844}:{width:1280,height:900},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
 await context.addInitScript(t=>localStorage.setItem('userLanguage',t?'he':'en'),touch);
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.introCheck?.ready);if(!process.env.INTRO_DEFAULT_BOARD)await page.evaluate(()=>{introCheck.fixture();introCheck.relocate();});
 const state=()=>page.evaluate(()=>introCheck.state()),tap=id=>touch?page.locator(id).tap():page.locator(id).click();
 const phase=async id=>{await page.waitForFunction(id=>document.getElementById('startupIntro').dataset.stage===id,id).catch(async error=>{console.error('Expected stage',id,'actual',await page.locator('#startupIntro').getAttribute('data-stage'));await page.screenshot({path:'/tmp/intro-failure-'+touch+'.png'});throw error;});assert.equal(await page.locator('#startupIntroNext').count(),0);assert(await page.locator('#startupIntroCard').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;}),'instruction fits viewport '+id);};
 const unchanged=(a,b)=>{for(const key of ['colors','sort','symmetry','history','future','logs'])assert.deepEqual(a[key],b[key],key);};
 async function drag(id,dx,dy,{hold=0,keepDown}={}){
  await page.locator(id).click({trial:true});const b=await page.locator(id).boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
  if(touch){const c=await context.newCDPSession(page);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});if(hold)await page.waitForTimeout(hold);else for(let i=1;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/6,y:y+dy*i/6}]});await keepDown?.();await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
  else{await page.mouse.move(x,y);await page.mouse.down();if(hold)await page.waitForTimeout(hold);else await page.mouse.move(x+dx,y+dy,{steps:6});await keepDown?.();await page.mouse.up();}
 }
 const start=async()=>{await page.evaluate(()=>introCheck.tech());await tap('#btnShowIntroStartMenu');await phase('palette-tap');};
 const baseline=await state();await start();unchanged(await state(),baseline);
 assert.equal(await page.locator('#btnGravitationalSort').evaluate(e=>getComputedStyle(e).opacity),'0.17');assert(await page.locator('#board').evaluate(e=>e.inert));
 await tap('#btnPalette');await phase('palette-open');
 await drag('#btnPalette',0,-48);await page.locator('#paletteModal.modal-visible').waitFor();await tap('#btnPaletteModalClose');await phase('color-tap');
 await tap('#btnColorPicker');await phase('color-open');await drag('#btnColorPicker',0,-48);await page.locator('#colorPickerModal.modal-visible').waitFor();await tap('#btnColorPickerCloseTop');await phase('gravity');
 await tap('#btnGravitationalSort');await phase('step');assert.equal((await state()).playing,false);
 await tap('#btnStepForward');await phase('play');await tap('#btnPlayPauseLife');await phase('magnet');assert.equal((await state()).active,'gravitationalSort');assert((await state()).playing);
 const gravityRun=await state();await tap('#btnMagnetModes');await phase('sort');const magnetRun=await state();assert.equal(magnetRun.active,'magnet');assert(magnetRun.playing);
 assert.equal(magnetRun.logs.filter(v=>v.includes(' PAUSE -> ')).length,gravityRun.logs.filter(v=>v.includes(' PAUSE -> ')).length+1,'live handoff closes Gravity once');
 await page.waitForTimeout(140);assert.equal(await page.locator('#startupIntro').getAttribute('data-stage'),'sort','generation changes alone do not complete sorting');
 for(let i=0;i<10&&(await state()).sort!=='reversed';i++)await tap('#btnCycleSort');
 await phase('color-hold');assert.equal((await state()).sort,'reversed');assert((await state()).playing);
 await drag('#btnColorPicker',0,0,{hold:1500,keepDown:async()=>assert.equal(await page.locator('#startupIntro').getAttribute('data-stage'),'color-hold','a held pointer cannot advance into painting')});
 await phase('draw');assert.equal((await state()).brush,(await state()).anchor);assert(!(await page.locator('#board').evaluate(e=>e.inert)));
 const waiting=await state();await page.waitForTimeout(150);assert.equal(await page.locator('#startupIntro').getAttribute('data-stage'),'draw','running generations do not count as a brush stroke');
 // Draw a line across several cells so at least one differs from the anchor.
 const board=page.locator('#boardCanvas');
 async function draw(offset){const b=await board.boundingBox(),x=b.x+b.width*.29,y=b.y+b.height*offset;
  if(touch){const c=await context.newCDPSession(page);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+b.width*.3*i/8,y:y+b.height*.09*i/8}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
  else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+b.width*.3,y+b.height*.09,{steps:8});await page.mouse.up();}
 }
 await draw(.38);await phase('pause');const painted=await state();assert(painted.playing);assert(painted.logs.some((v,i)=>i>=waiting.logs.length&&v.includes(' DRAW_STROKE -> ')),'painting during Magnet uses the real drawing logger');
 await page.screenshot({path:'/tmp/intro-live-magnet-'+touch+'.png'});
 await tap('#btnPlayPauseLife');await phase('explore');assert.equal((await state()).playing,false);
 const choice=await state();
 if(process.env.INTRO_SKIP_EXTENSION){await tap('#startupIntroSkip');unchanged(await state(),choice);}
 else{
  await tap('#startupIntroExplore');await phase('symmetry');unchanged(await state(),choice);
  await tap('#btnSymmetry');await phase('symmetry-draw');await draw(.32);await phase('symmetry-next');await tap('#btnSymmetry');await phase('symmetry-draw-again');
  const beforeLine=await state();await draw(.58);await phase('undo');const afterLine=await state();assert.notDeepEqual(afterLine.colors,beforeLine.colors);
  await tap('#btnUndo');await phase('redo');const undone=await state();assert.deepEqual(undone.colors,beforeLine.colors);assert.equal(undone.symmetry,afterLine.symmetry);
  await tap('#btnRedo');await page.locator('#startupIntro').waitFor({state:'hidden'});const redone=await state();assert.deepEqual(redone.colors,afterLine.colors);assert.equal(redone.symmetry,afterLine.symmetry);
 }
 assert.equal(await page.locator('#controlsContainer > [inert],#board[inert]').count(),0);
 const expected=await state(),recipe=await page.evaluate(()=>introCheck.recipe());assert(recipe.includes('DRAW_STROKE')&&recipe.includes('reversed'));
 if(!process.env.INTRO_SKIP_REPLAY){await page.evaluate(text=>introCheck.replay(text),recipe);await page.waitForFunction(()=>introCheck.done(),null,{timeout:30000});assert.deepEqual((await state()).colors,expected.colors,'live tutorial actions replay exactly');}
 // Escape cancels a pending automatic advance and permits a clean restart.
 await start();await tap('#btnPalette');await page.keyboard.press('Escape');await page.waitForTimeout(300);assert(await page.locator('#startupIntro').isHidden());assert.equal(await page.locator('#controlsContainer > [inert],#board[inert]').count(),0);
 await start();await tap('#startupIntroSkip');assert(await page.locator('#startupIntro').isHidden());
 await page.evaluate(()=>localStorage.setItem('colorGridIntroShow','true'));await page.reload();await page.waitForFunction(()=>window.introCheck?.ready);await phase('palette-tap');assert.equal((await state()).n,249);assert(new Set((await state()).colors).size>1,'automatic guide keeps normal Startup artwork');await page.keyboard.press('Escape');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({touch,automatic:true,liveHandoff:true,reverse:true,anchorPainting:true,optionalHistory:!process.env.INTRO_SKIP_EXTENSION,macro:!process.env.INTRO_SKIP_REPLAY,cancellation:true,defaultBoard:!!process.env.INTRO_DEFAULT_BOARD}));await context.close();
}}finally{await browser.close();await new Promise(r=>server.close(r));}
