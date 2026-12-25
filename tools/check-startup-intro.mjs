// Native gestures, live simulation handoff and macro replay for the short tutorial.
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
let app=await readFile(root+'js/app.js','utf8');
app=app.replace('      initializeApp();',`window.introCheck={
 tech:()=>modals.openTechnicianMenu(),
 fixRandom:()=>{Math.random=()=>.25;gravityCycle=['up','center_x'];},
 state:()=>({n,colors:boardState.map(t=>t.k),sort:currentSortMethod,symmetry:symmetryMode,brush:selectedColorIndex,brushSize,paletteName:C.PALETTES[activePaletteIndex].originalName,paletteIndex:activePaletteIndex,gravityDirection:gsMode,electric:tutorialChiFlowElectric,chi:cloneChiFlowRules(getActiveChiFlowRules()),chiCycle:chiFlowCycle.map(cloneChiFlowRules),history:history.length,future:future.length,logs:[...artRecipeLog],playing:isLifePlaying,gen:currentGenerationCount,active:armedSimulation}),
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
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.introCheck?.ready);await page.evaluate(()=>introCheck.fixRandom());
 const state=()=>page.evaluate(()=>introCheck.state()),tap=id=>touch?page.locator(id).tap():page.locator(id).click();
 const phase=async id=>{await page.waitForFunction(id=>document.getElementById('startupIntro').dataset.stage===id,id).catch(async error=>{console.error('Expected stage',id,'actual',await page.locator('#startupIntro').getAttribute('data-stage'));await page.screenshot({path:'/tmp/intro-failure-'+touch+'.png'});throw error;});assert(await page.locator('#startupIntroCard').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;}),'instruction fits viewport '+id);};
 async function drag(id,dx,dy){
  await page.locator(id).click({trial:true});const b=await page.locator(id).boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
  if(touch){const c=await context.newCDPSession(page);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/6,y:y+dy*i/6}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
  else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:6});await page.mouse.up();}
 }
 const start=async()=>{await page.evaluate(()=>introCheck.tech());await tap('#btnShowIntroStartMenu');await phase('draw');};
 assert(await page.locator('#startupIntro').isHidden(), 'normal opening does not launch the tutorial');
 const baseline=await state();assert.equal(baseline.n,249);
 await start();
 const demo=await state();
 assert.equal(demo.n,249);
 assert.equal(demo.paletteName,'Golden Midnight Extended');
 assert.equal(demo.sort,'luminance');
 assert.equal(demo.brushSize,3);
 assert(demo.brush>0);
 assert.notDeepEqual(demo.colors,baseline.colors,'the demo replaces the random board');
 assert.equal(demo.history,0);
 assert.equal(demo.logs.length,1);
 const init=JSON.parse(demo.logs[0].split(' INIT_STATE -> ')[1]);
 assert.equal(init.n,249);
 assert.equal(init.sort,'luminance');
 const columns=Array.from({length:demo.n},(_,x)=>demo.colors.filter((_,index)=>index%demo.n===x));
 assert(columns.every(column=>column.every((rank,i)=>!i||rank>=column[i-1])),'each vertical Gravity column brightens downward');
 assert(columns.every(column=>column[0] < column.at(-1)),'the bright and dark bands span the board');
 assert.equal(await page.locator('#controlsContainer > [inert],#board[inert]').count(),0);
 await drag('#btnPalette',0,-48);
 await page.locator('#paletteModal.modal-visible').waitFor();
 await tap('#btnPaletteModalClose');
 await page.locator('#paletteModal').waitFor({state:'hidden'});
 await phase('draw');
 const board=page.locator('#boardCanvas');
 async function draw(offset){await board.click({trial:true});const b=await board.boundingBox(),x=b.x+b.width*.29,y=b.y+b.height*offset;
  if(touch){const c=await context.newCDPSession(page);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+b.width*.3*i/8,y:y+b.height*.09*i/8}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
  else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+b.width*.3,y+b.height*.09,{steps:8});await page.mouse.up();}
 }
 await draw(.32);
 assert((await state()).logs.some(v=>v.includes(' DRAW_STROKE -> ')));
 await phase('chi_flow');
 assert(await page.locator('#btnSandpile.startup-intro-target').isVisible());
 await tap('#btnSandpile');await phase('play');
 const selected=await state();
 assert.equal(selected.active,'sandpile');assert(selected.electric);assert(!selected.playing);
 assert.deepEqual(selected.chi,{awakening:[3,4,5,6,7,8],flow:[1],reach:0});
 assert.deepEqual(selected.chiCycle,demo.chiCycle,'Electric does not replace a personal preset');
 await tap('#btnPlayPauseLife');await phase('gravity');
 const chiRun=await state();assert(chiRun.playing);
 await draw(.44);
 assert((await state()).logs.slice(chiRun.logs.length).some(v=>v.includes(' DRAW_STROKE -> ')));
 await phase('gravity');
 await tap('#btnGravitationalSort');await phase('sideways');
 const gravityRun=await state();assert.equal(gravityRun.active,'gravitationalSort');assert(gravityRun.playing);
 assert.equal(gravityRun.gravityDirection,'up');assert(!gravityRun.electric);
 assert.equal(gravityRun.logs.filter(v=>v.includes(' PAUSE -> ')).length,chiRun.logs.filter(v=>v.includes(' PAUSE -> ')).length+1);
 await tap('#btnGravitationalSort');await phase('sort');
 const sideways=await state();assert.equal(sideways.gravityDirection,'right');assert(sideways.playing);
 assert.equal(sideways.sort,gravityRun.sort);
 assert.equal(sideways.logs.filter(v=>v.includes(' PAUSE -> ')).length,gravityRun.logs.filter(v=>v.includes(' PAUSE -> ')).length);
 await tap('#btnCycleSort');await phase('palette');
 const sorted=await state();assert.notEqual(sorted.sort,gravityRun.sort);assert(sorted.playing);assert.equal(sorted.gravityDirection,'right');
 assert(await page.locator('#btnPalette.startup-intro-target').isVisible());
 await tap('#btnPalette');await phase('finish');
 const recolored=await state();
 assert.notEqual(recolored.paletteIndex,sorted.paletteIndex);assert(recolored.playing);
 assert.equal(recolored.sort,sorted.sort);assert.equal(recolored.gravityDirection,'right');
 assert.equal(recolored.logs.slice(sorted.logs.length).filter(v=>v.includes(' Palette Change -> ')).length,1);
 await tap('#startupIntroSkip');
 assert(await page.locator('#startupIntro').isHidden());assert((await state()).playing);
 await tap('#btnPlayPauseLife');
 const expected=await state(),recipe=await page.evaluate(()=>introCheck.recipe());
 assert(recipe.includes('DRAW_STROKE')&&recipe.includes(sorted.sort));
 if(!process.env.INTRO_SKIP_REPLAY){
  await page.evaluate(text=>introCheck.replay(text),recipe);
  await page.waitForFunction(()=>introCheck.done(),null,{timeout:30000});
  assert.deepEqual((await state()).colors,expected.colors,'live tutorial actions replay exactly');
 }
 // The same controls remain usable after dismissal, without tutorial rules.
 await tap('#btnSandpile');
 assert(!(await state()).electric);
 await tap('#btnPlayPauseLife');assert((await state()).playing);
 await tap('#btnGravitationalSort');assert.equal((await state()).active,'gravitationalSort');assert((await state()).playing);
 await tap('#btnPlayPauseLife');assert(!(await state()).playing);
 await start();await tap('#btnDark');
 await page.waitForFunction(()=>new Set(introCheck.state().colors).size===1);
 await phase('draw');
 await draw(.42);await phase('chi_flow');
 assert(new Set((await state()).colors).size>1,'the brush remains visible on a cleared board');
 await tap('#btnSandpile');await phase('play');
 await tap('#btnPlayPauseLife');await phase('gravity');
 await page.keyboard.press('Escape');
 assert(await page.locator('#startupIntro').isHidden());
 assert((await state()).playing,'Escape leaves the run active');
 assert(!(await state()).electric,'Electric override ends when skipping the tutorial');
 await tap('#btnPlayPauseLife');
 await start();await tap('#startupIntroSkip');assert(await page.locator('#startupIntro').isHidden());
 await page.evaluate(()=>localStorage.setItem('colorGridIntroShow','true'));
 await page.reload();await page.waitForFunction(()=>window.introCheck?.ready);await phase('draw');
 assert.equal((await state()).n,249);assert(new Set((await state()).colors).size>1,'opt-in keeps the normal startup artwork');
 await page.keyboard.press('Escape');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({touch,liveHandoff:true,liveSort:true,livePalette:true,nativeControls:true,macro:!process.env.INTRO_SKIP_REPLAY,cancellation:true}));
 await context.close();
}}finally{await browser.close();await new Promise(r=>server.close(r));}
