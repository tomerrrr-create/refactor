// Native gestures, live simulation handoff and macro replay for the interactive tutorial.
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import { SORT_MODES } from '../js/colors.js';
import { translations } from '../js/i18n.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
let app=await readFile(root+'js/app.js','utf8');
app=app.replace('      initializeApp();',`window.introCheck={
 fillColors:()=>{let rank=0;Math.random=()=>(rank++%paletteLen()+.5)/paletteLen();},
 fixRandom:()=>{Math.random=()=>.25;gravityCycle=['up','center_x'];},
 state:()=>({n,colors:boardState.map(t=>t.k),sort:currentSortMethod,symmetry:symmetryMode,brush:selectedColorIndex,brushSize,anchor:norm(Math.max(0,magnetAnchorIndex(palette(),magnetRules,C.PALETTES[activePaletteIndex].originalColors))),brightness:brightnessEvoMode,paletteSize:paletteLen(),paletteName:C.PALETTES[activePaletteIndex].originalName,gravityDirection:gsMode,electric:tutorialChiFlowElectric,chi:cloneChiFlowRules(getActiveChiFlowRules()),chiCycle:chiFlowCycle.map(cloneChiFlowRules),history:history.length,future:future.length,logs:[...artRecipeLog],playing:isLifePlaying,gen:currentGenerationCount,active:armedSimulation}),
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
 const panel=page.locator('#controlsContainer');
 const dimming=()=>panel.evaluate(e=>{
  const shade=getComputedStyle(e,'::after');
  return {visible:shade.content!=='none',color:shade.backgroundColor,pointerEvents:shade.pointerEvents,zIndex:Number(shade.zIndex)};
 });
 const artPosition=()=>page.evaluate(()=>{
  const board=document.querySelector('#board').getBoundingClientRect();
  const controls=document.querySelector('#controlsContainer').getBoundingClientRect();
  const scroll=document.querySelector('#appContainer').scrollTop;
  return [board.left,board.top+scroll,board.width,board.height,controls.top+scroll,controls.left];
 });
 let beforeDock;
 const phase=async id=>{
  await page.waitForFunction(id=>document.getElementById('startupIntro').dataset.stage===id,id).catch(async error=>{console.error('Expected stage',id,'actual',await page.locator('#startupIntro').getAttribute('data-stage'));await page.screenshot({path:'/tmp/intro-failure-'+touch+'.png'});throw error;});
  const layout=await page.locator('#startupIntroCard').evaluate(card=>{
    const art=document.querySelector('#board').getBoundingClientRect();
    const hint=card.getBoundingClientRect();
    const panel=document.querySelector('#controlsContainer').getBoundingClientRect();
    const skip=document.querySelector('#startupIntroSkip').getBoundingClientRect();
    const intersects=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
    const docked=card.classList.contains('startup-intro-dock');
    return {clearOfBoard:!intersects(hint,art),clearOfControls:!intersects(hint,panel),
     docked, fits:hint.left>=0&&hint.right<=innerWidth&&(docked||hint.top>=0&&hint.bottom<=innerHeight),
     boardVisible:art.top>=0&&art.bottom<=innerHeight&&art.left>=0&&art.right<=innerWidth,
     belowControls:hint.top>=panel.bottom+7,skipClear:!intersects(skip,art),
     icon:card.querySelector('.startup-intro-action-tile')?.getBoundingClientRect().width,
     needsScroll:hint.bottom>innerHeight};
  });
  assert(layout.fits,'instruction fits the viewport or uses the scroll area '+id);
  if(touch&&id!=='finish')assert(layout.clearOfBoard,'instruction leaves the mobile canvas clear '+id);
  if(!touch||id==='finish')assert(!layout.docked,'desktop and finale keep their original positioning');
  if(id==='magnet'||id==='brightness'){
   assert(layout.clearOfBoard&&layout.clearOfControls&&layout.boardVisible,`${id} leaves the canvas and controls visible: ${JSON.stringify(layout)}`);
   if(touch)assert(layout.docked&&layout.skipClear&&layout.icon<=34,`${id} uses the compact card on mobile`);
  }
  if(layout.docked){
    assert(layout.belowControls&&layout.clearOfControls,`${id} sits below the control panel`);
    if(beforeDock)assert.deepEqual(await artPosition(),beforeDock,`${id} preserves the position and size of the canvas and control panel`);
    if(layout.needsScroll){
     const cdp=await context.newCDPSession(page);
     const y=await page.evaluate(()=>innerHeight-52);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:8,y}]});
     for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:8,y:y-i*20}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await cdp.detach();
     await page.waitForFunction(()=>document.querySelector('#appContainer').scrollTop>0);
    }
  }else beforeDock=await artPosition();
  if((layout.docked||id==='magnet'||id==='brightness')&&await page.locator('#startupIntroAction').isVisible()){
   await page.locator('#startupIntroAction').click({trial:true});
  }
  const target={
   draw:'#btnSandpile',flow:'#btnGravitationalSort',gravity:'#btnGravitationalSort',sideways:'#btnGravitationalSort',
   sort:'#btnCycleSort',magnet:'#btnMagnetModes',anchor:'#btnColorPicker',magnetModes:'#btnMagnetModes',
   brightness:'#btnBrightnessEvo',contrast:'#btnBrightnessEvo',pause:'#btnPlayPauseLife',palette:'#btnPalette',
   invert:'#btnInvert',random:'#btnRandom',undo:'#btnUndo'
  }[id];
  const shade=await dimming();
  assert.equal(shade.visible,Boolean(target)||id==='finish','dimming matches the step '+id);
  if(id==='finish')assert.equal(shade.color,'rgba(0, 0, 0, 0.95)');
  if(target){
   assert.equal(shade.color,'rgba(0, 0, 0, 0.7)');
   assert.equal(shade.pointerEvents,'none');
   const spotlight=page.locator(target);
   assert(await spotlight.evaluate((e,z)=>Number(getComputedStyle(e).zIndex)>z,shade.zIndex));
   assert.equal(await page.locator('.startup-intro-spotlight').count(),1);
   const shouldPulse=['sort','anchor','pause','palette','invert','random','undo'].includes(id);
   assert.equal(await page.locator('.startup-intro-pulse').count(),Number(shouldPulse));
   if(shouldPulse){
    const accent=await spotlight.evaluate(e=>{
     const icon=getComputedStyle(e.querySelector('svg, .glyph'));
     const halo=getComputedStyle(e,'::before');
     return {iconAnimation:icon.animationName,haloAnimation:halo.animationName,scale:Number(icon.scale),haloPointerEvents:halo.pointerEvents,
      outline:e.matches(':focus-visible')?'focus':getComputedStyle(e).outlineStyle};
    });
    assert.equal(accent.iconAnimation,'startup-intro-icon-pulse');
    assert.equal(accent.haloAnimation,'startup-intro-halo');
    assert(accent.scale>=1.19);
    assert.equal(accent.haloPointerEvents,'none');
    assert(['focus','none'].includes(accent.outline));
   }
   await spotlight.click({trial:true});
   assert(await panel.evaluate(e=>document.getElementById('board').getBoundingClientRect().bottom<=e.getBoundingClientRect().top));
   await page.locator('#startupIntroSkip').click({trial:true});
  }
 };
 async function drag(id,dx,dy){
  await page.locator(id).click({trial:true});const b=await page.locator(id).boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
  if(touch){const c=await context.newCDPSession(page);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/6,y:y+dy*i/6}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
  else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:6});await page.mouse.up();}
 }
 const start=async()=>{await tap(helpControl);await tap('#btnHelpStartGuide');await phase('draw');};
 assert(await page.locator('#startupIntro').isHidden(), 'normal opening does not launch the tutorial');
 const baseline=await state();assert.equal(baseline.n,249);
 const helpControl=await page.locator('#btnEvolutionHelp').isVisible()?'#btnEvolutionHelp':'#btnTutorial';
 const chooser=page.locator('#helpChoiceDialog');
 if (process.env.HELP_PAUSE_ONLY === '1') {
  if (baseline.active !== 'gravitationalSort') await tap('#btnGravitationalSort');
  await tap('#btnPlayPauseLife');
  await page.waitForFunction(()=>introCheck.state().playing&&introCheck.state().gen>=2);
  const pauseEvents=logs=>logs.filter(line=>line.includes(' PAUSE -> ')).length;
  const playing=await state();
  await tap(helpControl);
  await chooser.waitFor({state:'visible'});
  const paused=await state();
  assert.equal(paused.playing,false);
  assert.equal(paused.active,playing.active);
  assert.equal(pauseEvents(paused.logs),pauseEvents(playing.logs)+1);
  assert(await chooser.locator('#btnHelpStartGuide').isEnabled());
  assert(await chooser.locator('#helpChoiceUnavailable').isHidden());
  if(touch)await page.touchscreen.tap(4,4);else await page.mouse.click(4,4);
  await chooser.waitFor({state:'hidden'});
  assert.deepEqual(await state(),paused,'dismissal retains the paused board and generation');
  assert(await page.locator('#iconPlay').isVisible());
  await tap('#btnPlayPauseLife');
  await page.waitForFunction(gen=>introCheck.state().playing&&introCheck.state().gen>gen,paused.gen);
  await start();
  assert.equal((await state()).playing,false);
  assert(await chooser.isHidden());
  assert.deepEqual(errors,[]);
  console.log('Help pauses, stays paused on dismissal, resumes on demand and opens the tutorial: '+(touch?'touch':'mouse'));
  await context.close();
  continue;
 }
 await tap(helpControl);
 await chooser.waitFor({state:'visible'});
 assert.deepEqual(await chooser.locator('.help-choice-reference').allTextContents(),[touch?'כל הפקדים':'All Controls','Debug']);
 const linkBounds=await chooser.locator('.help-choice-reference').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().toJSON()));
 assert.equal(linkBounds[0].y,linkBounds[1].y,'both links share a row');

 assert.equal(await chooser.locator('#helpChoiceSymbols > svg:visible').count(),5);
 assert.equal(await chooser.locator('#helpChoiceSymbols .tree-f-icon:visible').count(),1);
 assert.equal(await chooser.locator('#helpChoiceSymbols .network-spatial-icon:visible path').count(),2);
 assert.equal(await chooser.locator('#helpChoiceSymbols > svg').nth(2).evaluate(node=>getComputedStyle(node).borderRadius),'0px');
 assert.equal(await chooser.locator('#btnHelpStartGuide svg').count(),0);
 assert.equal(await chooser.locator('#btnHelpStartGuide').innerText(),touch?'להתחיל הדרכה':'Start Tutorial');
 assert.deepEqual(await chooser.locator('#helpChoiceSymbols > svg').nth(2).locator('path').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('d'))),
  await page.locator('#iconGsUp path').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('d'))));
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('#helpChoiceDialog')).opacity==='1');
 await chooser.evaluate(dialog=>dialog.addEventListener('transitionrun',function onFade(event){
  if(event.propertyName!=='opacity'||event.pseudoElement||dialog.open)return;
  dialog.dataset.fadedOut='true';
  dialog.removeEventListener('transitionrun',onFade);
 }));
 if(touch)await page.touchscreen.tap(4,4);else await page.mouse.click(4,4);
 await chooser.waitFor({state:'hidden'});
 assert.equal(await chooser.getAttribute('data-faded-out'),'true','outside dismissal plays the exit fade');
 await page.waitForFunction(({helpControl,touch})=>(document.activeElement===document.querySelector(helpControl))===!touch,{helpControl,touch});
 assert.deepEqual(await state(),baseline,'outside dismissal leaves the board and simulation intact');
 await page.emulateMedia({reducedMotion:'reduce'});
 await tap(helpControl);
 assert.equal(await chooser.evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
 await page.keyboard.press('Escape');
 await chooser.waitFor({state:'hidden'});
 await page.waitForFunction(helpControl=>document.activeElement===document.querySelector(helpControl),helpControl);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await tap(helpControl);
 await tap('#btnHelpDebug');
 await chooser.waitFor({state:'hidden'});
 await page.locator('#technicianDialog[open]').waitFor();
 assert.equal(await page.locator('#technicianDialog').getByRole('button',{name:/Interactive Guide|Reference|הדרכה אינטראקטיבית|ספר עזר/}).count(),0);
 assert(await page.locator('#helpModal').isHidden());
 assert(await page.locator('#technicianTitle').evaluate(e=>document.activeElement===e && getComputedStyle(e).outlineStyle==='none'));
 await tap('#btnTechnicianCloseTop');
 await page.locator('#technicianDialog').waitFor({state:'hidden'});
 await page.waitForFunction(({helpControl,touch})=>(document.activeElement===document.querySelector(helpControl))===!touch,{helpControl,touch});
 await tap(helpControl);
 assert(await page.locator('#btnHelpStartGuide').isEnabled());
 assert(await page.locator('#helpModal').isHidden());
 await tap('#btnHelpControlsRules');
 await chooser.waitFor({state:'hidden'});
 await page.locator('#helpModal.modal-visible').waitFor();
 if(!await page.locator('.help-interactive-guide').isVisible()) await tap('#helpTabEvolution');
 assert.equal(await page.locator('[data-help-for="btnWind"] .help-main-action').textContent(),'DRW → WAV');
 assert(await page.locator('.help-evolution-guide-header').getByRole('heading').isVisible());
 assert.equal(await page.locator('.help-interactive-guide').evaluate(e=>getComputedStyle(e,'::before').animationName),'help-guide-shimmer');
 assert(await page.locator('#startupIntro').isHidden());
 await tap('#btnHelpModalClose');await page.locator('#helpModal').waitFor({state:'hidden'});
 assert.equal(await page.locator(helpControl).evaluate(e=>document.activeElement===e),!touch);
 await tap(helpControl);await tap('#btnHelpStartGuide');await phase('draw');
 await chooser.waitFor({state:'hidden'});
 if(touch&&page.viewportSize().width===440&&page.viewportSize().height===956){
  const original=await artPosition();
  await page.setViewportSize({width:440,height:850});
  await page.waitForFunction(()=>document.getElementById('startupIntroCard').classList.contains('startup-intro-dock'));
  await phase('draw');
  assert.deepEqual(await artPosition(),original,'the opening card docks without moving the canvas or toolbar');
  await page.setViewportSize({width:440,height:956});
  await page.waitForFunction(()=>!document.getElementById('startupIntroCard').classList.contains('startup-intro-dock'));
  await phase('draw');
  assert.deepEqual(await artPosition(),original,'restoring the taller viewport keeps the original layout');
 }
 assert.equal(await page.locator('#startupIntroCard button:visible').count(),1);
 assert(await page.locator('#startupIntroAction .startup-intro-action-tile').isVisible());
 assert(!await page.locator('#helpModal').evaluate(e=>e.classList.contains('modal-visible')));
 assert.deepEqual(await page.locator('#startupIntroAction svg circle').evaluateAll(dots=>dots.map(dot=>dot.outerHTML)),
  await page.locator('#btnSandpile [data-chi-particles] circle').evaluateAll(dots=>dots.map(dot=>dot.outerHTML)));
 assert.equal(await page.locator('#startupIntroAction svg').getAttribute('aria-hidden'),'true');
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
 await draw(.38);
 assert((await state()).logs.some(v=>v.includes(' DRAW_STROKE -> ')));
 await tap('#btnSandpile');await phase('flow');
 const chiRun=await state();assert.equal(chiRun.active,'sandpile');assert(chiRun.playing);
 assert(chiRun.electric);assert.deepEqual(chiRun.chi,{awakening:[3,4,5,6,7,8],flow:[1],reach:0});
 assert.deepEqual(chiRun.chiCycle,demo.chiCycle,'Electric does not replace a personal preset');
 await page.waitForTimeout(250);
 await phase('flow');
 await draw(.56);await phase('gravity');
 assert.equal(await page.locator('#startupIntroAction svg path').getAttribute('d'),await page.locator('#iconGsUp path').getAttribute('d'));
 assert.equal(await page.locator('#iconGsUp').count(),1);
 assert((await state()).logs.slice(chiRun.logs.length).some(v=>v.includes(' DRAW_STROKE -> ')));
 await tap('#startupIntroAction');await phase('sideways');
 const gravityRun=await state();assert.equal(gravityRun.active,'gravitationalSort');assert(gravityRun.playing);
 assert.equal(gravityRun.gravityDirection,'up');assert(!gravityRun.electric);
 assert.equal(gravityRun.logs.filter(v=>v.includes(' PAUSE -> ')).length,chiRun.logs.filter(v=>v.includes(' PAUSE -> ')).length+1);
 await tap('#btnGravitationalSort');await phase('sort');
 const sortBird=page.locator('#sortIconGroup path').first();
 assert.equal(await sortBird.evaluate(e=>getComputedStyle(e).stroke),'rgb(255, 228, 161)');
 await page.emulateMedia({reducedMotion:'reduce'});
 assert.deepEqual(await page.locator('#btnCycleSort').evaluate(e=>({
  animation:getComputedStyle(e.querySelector('svg')).animationName,scale:getComputedStyle(e.querySelector('svg')).scale,
  halo:getComputedStyle(e,'::before').animationName
 })),{animation:'none',scale:'1.2',halo:'none'});
 await page.emulateMedia({reducedMotion:'no-preference'});
 const sideways=await state();assert.equal(sideways.gravityDirection,'right');assert(sideways.playing);
 assert.equal(sideways.sort,gravityRun.sort);
 assert.equal(sideways.logs.filter(v=>v.includes(' PAUSE -> ')).length,gravityRun.logs.filter(v=>v.includes(' PAUSE -> ')).length);
 await tap('#btnCycleSort');await phase('magnet');
 const sorted=await state();assert.notEqual(sorted.sort,gravityRun.sort);assert(sorted.playing);assert.equal(sorted.gravityDirection,'right');
 assert(await page.locator('#startupIntroAction svg').isVisible());
 await tap(touch?'#startupIntroAction':'#btnMagnetModes');await phase('anchor');
 const magnet=await state();assert.equal(magnet.active,'magnet');assert(magnet.playing);
 const brush=page.locator('#btnColorPicker');
 if(touch){
  const c=await context.newCDPSession(page);
  const b=await brush.boundingBox();
  await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
  await page.waitForTimeout(1300);
  await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await c.detach();
 }else{
  await brush.hover();await page.mouse.down();await page.waitForTimeout(1300);await page.mouse.up();
 }
 await phase('magnetDraw');
 assert.equal((await state()).brush,magnet.anchor);
 await draw(.47);await phase('magnetModes');
 const firstMagnetMode=await page.locator('#btnMagnetModes').getAttribute('aria-label');
 await tap('#btnMagnetModes');await phase('magnetModes');
 assert.notEqual(await page.locator('#btnMagnetModes').getAttribute('aria-label'),firstMagnetMode);
 await tap('#startupIntroAction');await phase('life');
 assert((await state()).logs.slice(magnet.logs.length).some(v=>v.includes(' DRAW_STROKE -> ')));
 await tap('#startupIntroAction');await phase('brightness');
 assert.equal((await state()).active,'gameOfLife');assert((await state()).playing);
 await tap(touch?'#startupIntroAction':'#btnBrightnessEvo');await phase('contrast');
 assert.equal((await state()).brightness,'brightness');
 await tap('#btnBrightnessEvo');await phase('pause');
 assert.equal((await state()).brightness,'contrast');assert((await state()).playing);
 await tap('#btnPlayPauseLife');await phase('palette');
 assert(!(await state()).playing);
 const oldPalette=(await state()).paletteName;
 await tap('#btnPalette');await phase('invert');
 assert.notEqual((await state()).paletteName,oldPalette);
 await tap('#btnInvert');await phase('random');
 const beforeRandom=await state();
 await page.evaluate(()=>introCheck.fillColors());
 await tap('#btnRandom');await phase('undo');
 await page.evaluate(()=>introCheck.fixRandom());
 const random=await state();
 assert.equal(random.paletteName,beforeRandom.paletteName);
 assert.equal(new Set(random.colors).size,random.paletteSize);
 assert.equal(random.history,beforeRandom.history+1);
 await tap('#btnUndo');await phase('finish');
 const lang=touch?'he':'en';
 assert.equal(await page.locator('#startupIntroFinaleTitle').textContent(),translations.intro_finish_title[lang]);
 assert.equal(await page.locator('#startupIntroInstruction').textContent(),translations.intro_step_finish[lang]);
 assert.equal(await page.locator('#startupIntroAction').textContent(),translations.intro_action_done[lang]);
 assert.equal(await page.locator('#startupIntroFinaleNote').count(),0);
 assert.equal(await page.locator('#startupIntroAction').getAttribute('aria-describedby'),null);
 assert.deepEqual((await state()).colors,beforeRandom.colors);
 assert.equal((await state()).future,1);
 assert(await page.locator('#controlsContainer').evaluate(e=>e.inert));
 assert(await page.locator('#board').evaluate(e=>e.inert));
 assert.equal(await page.locator('#startupIntroCard').getAttribute('aria-modal'),'true');
 assert.deepEqual(await page.locator('#startupIntroSortSymbols [data-finale-sort]').evaluateAll(icons=>icons.map(icon=>icon.dataset.finaleSort)),SORT_MODES.map(({method})=>method));
 assert.deepEqual(await page.locator('[data-finale-symbol]').evaluateAll(icons=>icons.map(icon=>icon.dataset.finaleSymbol)),['tornado','squares','diamond','circles','tree']);
 await page.locator('#startupIntroCard').evaluate(e=>Promise.allSettled(e.getAnimations().map(a=>a.finished)));
 assert(await page.locator('#startupIntroCard').evaluate(card=>{
  const rect=card.getBoundingClientRect(),board=document.getElementById('board').getBoundingClientRect();
  const left=Math.max(8,Math.min(document.documentElement.clientWidth-rect.width-8,board.left+(board.width-rect.width)/2));
  const top=Math.max(8,Math.min(innerHeight-rect.height-8,board.top+(board.height-rect.height)/2));
  return Math.abs(rect.left-left)<=2&&Math.abs(rect.top-top)<=2;
 }),'the closing card is centered on the board within the viewport');
 const expected=await state(),recipe=await page.evaluate(()=>introCheck.recipe());
 assert(recipe.includes('DRAW_STROKE')&&recipe.includes(sorted.sort));

 await tap('#startupIntroAction');
 await page.locator('#startupIntro').waitFor({state:'hidden'});
 const fresh=await state();
 assert.equal(fresh.active,'gravitationalSort');
 assert.equal(fresh.gravityDirection,'up');
 assert.equal(fresh.gen,0);
 assert(!fresh.playing);
 assert.equal(fresh.history,expected.history);
 assert.equal(fresh.future,expected.future);
 assert.deepEqual(fresh.logs,expected.logs);
 assert.equal(fresh.paletteName,expected.paletteName);
 assert.equal(fresh.sort,expected.sort);
 assert.equal(fresh.brush,expected.brush);
 assert.equal(fresh.brushSize,expected.brushSize);
 assert.equal(fresh.brightness,'off');
 assert.deepEqual(fresh.colors,expected.colors,'the closing action preserves the current artwork');
 assert.equal(await page.locator('#controlsContainer[inert],#board[inert],.startup-intro-finale-dim,.startup-intro-target,.startup-intro-pulse').count(),0);
 await drag('#btnPalette',0,-48);await page.locator('#paletteModal.modal-visible').waitFor();
 await page.locator('#btnPaletteModalClose').press('Escape');
 await page.locator('#paletteModal').waitFor({state:'hidden'});
 if(!process.env.INTRO_SKIP_REPLAY){
  await page.evaluate(text=>introCheck.replay(text),recipe);
  await page.waitForFunction(()=>introCheck.done(),null,{timeout:60000});
  assert.deepEqual((await state()).colors,expected.colors,'live tutorial actions replay exactly');
 }
 await start();await draw(.42);
 await tap('#startupIntroAction');await page.keyboard.press('Escape');
 await page.waitForTimeout(300);assert(await page.locator('#startupIntro').isHidden());
 assert((await state()).playing,'Escape dismisses the guide and leaves the run active');
 assert(!(await state()).electric,'Electric override ends when skipping the tutorial');
 await tap('#btnPlayPauseLife');
 await start();
 await tap('#startupIntroAction');await phase('flow');
 await tap('#startupIntroAction');await phase('sideways');
 await tap('#startupIntroSkip');assert(await page.locator('#startupIntro').isHidden());
 assert(!(await dimming()).visible,'skipping a highlighted step restores the panel');
 await tap('#btnPlayPauseLife');
 await page.evaluate(()=>localStorage.setItem('colorGridIntroShow','true'));
 await page.reload({waitUntil:'domcontentloaded',timeout:30000});await page.waitForFunction(()=>window.introCheck?.ready);assert(await page.locator('#startupIntro').isHidden());
 assert.equal((await state()).n,249);assert(new Set((await state()).colors).size>1,'opt-in keeps the normal startup artwork');
 await page.keyboard.press('Escape');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({touch,liveHandoff:true,liveSort:true,macro:!process.env.INTRO_SKIP_REPLAY,cancellation:true}));
 await context.close();
}}finally{await browser.close();await new Promise(r=>server.close(r));}
