// Native selection and geometry for Compact, Tall and Below frame.
import assert from 'node:assert/strict';
import { EVOLUTION_DRAWER_SLOT_COUNT, INTERNAL_NAV_SLOTS, moveEvolutionSlot } from '../js/evolution-drawer-settings.js';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
let source=await readFile(root+'js/app.js','utf8');
source=source.replace('      initializeApp();',`window.drawerLayoutTest={
 setup(){pauseLife();resetArmedState();n=21;initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{t.k=t.v=i%paletteLen();t.isGold=false;});isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');armSimulation('gravitationalSort');evolutionDrawer.applyLayout();updateLayout();},
 slots:()=>[...evolutionSlots], importLayout(slots){const settings=getWorkspaceSettings();importWorkspaceSettings({...settings,evolutionSlots:slots,simulationPreferences:{...settings.simulationPreferences,polyrhythmDualMode:false}});},
 tech:()=>modals.openTechnicianMenu(),map:()=>evolutionDrawer.open(),creation:()=>toggleSimMode({immediate:true}),
 state:()=>({tiles:boardState.map(t=>t.k),logs:[...artRecipeLog],history:history.length,active:armedSimulation})
};initializeApp().then(()=>drawerLayoutTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(file==='js/app.js'?source:await readFile(root+file));}catch{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
await mkdir('/tmp/drawer-layouts',{recursive:true});
try{for(const config of [{width:1280,height:900,lang:'en'},{width:390,height:844,lang:'he'},{width:320,height:568,lang:'en'}]){
 const touch=config.width<600,context=await browser.newContext({viewport:config,hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
 await context.addInitScript(lang=>{localStorage.setItem('userLanguage',lang);localStorage.setItem('colorGridExperimentalSimulationsV1',JSON.stringify({patternsCombined:false,polyrhythmCircles:false}));},config.lang);
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const tap=id=>touch?page.locator(id).tap():page.locator(id).click();
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.drawerLayoutTest?.ready);await page.evaluate(()=>drawerLayoutTest.setup());
 const menu=async()=>{await page.evaluate(()=>drawerLayoutTest.tech());await tap('#btnConfigureAbTest');await tap('#technicianEvolutionDrawerEntry > summary');};
 const close=()=>tap('#btnTechnicianCloseTop');
 if(process.env.DRAWER_FOCUS_ONLY==='1'){
  const trigger=page.locator('#btnEvolutionDrawerInternal'), map=page.locator('#evolutionDrawerDialog');
  const focusReturned=expected=>page.waitForFunction(expected=>(
   document.activeElement===document.getElementById('btnEvolutionDrawerInternal')
  )===expected,expected);
  if(touch){
   await trigger.focus();
   const {x,y,width,height}=await trigger.boundingBox(), client=await context.newCDPSession(page);
   const touchPoints=offset=>[{x:Math.round(x+width/2),y:Math.round(y+height/2+offset)}];
   await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:touchPoints(0)});
   for(const offset of [-8,-16,-24,-32,-40,-48]){
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:touchPoints(offset)});
   }
   await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await map.waitFor();
   await tap('#evolutionDrawerDialog [data-close]');
   await map.waitFor({state:'hidden'});
   await focusReturned(false);
   assert.equal(await trigger.evaluate(el=>el.matches(':focus-visible')),false);
  }
  await trigger.press('Alt+ArrowUp');
  await map.waitFor();
  await page.keyboard.press('Escape');
  await map.waitFor({state:'hidden'});
  await focusReturned(true);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({config,touchDismissal:touch,keyboardReturn:true}));
  await context.close();continue;
 }
 if(process.env.DRAWER_PATTERN_SLOTS_ONLY==='1'){
  const openMap=()=>page.evaluate(()=>drawerLayoutTest.map());
  const map=page.locator('#evolutionDrawerDialog');
  const slot=index=>map.locator(`[data-drawer-slot="${index}"]`);
  let legacy=await page.evaluate(()=>drawerLayoutTest.slots());
  const free=legacy.slice(0,EVOLUTION_DRAWER_SLOT_COUNT).flatMap((id,index)=>id===null&&!INTERNAL_NAV_SLOTS.includes(index)?[index]:[]).slice(0,2);
  assert.equal(free.length,2);
  for (const [index,id] of ['octagonal','pinwheel-map'].entries()) legacy=moveEvolutionSlot(legacy,legacy.indexOf(id),free[index]);
  await page.evaluate(slots=>drawerLayoutTest.importLayout(slots),legacy);
  await openMap();
  for (const id of ['octagonal','pinwheel-map']) assert.equal(await map.locator(`[data-drawer-evolution="${id}"]`).count(),0);
  for (const id of ['crystal','apollonian','voronoi','polyrhythm','polyrhythmCircles']) {
   assert.equal(await map.locator(`[data-drawer-evolution="${id}"]`).count(),1);
  }
  for (const index of free) assert.equal(await slot(index).getAttribute('data-drawer-evolution'),null);
  await tap(`[data-drawer-slot="${legacy.indexOf('apollonian')}"]`);
  await tap(`[data-drawer-slot="${free[0]}"]`);
  await tap('#evolutionDrawerDialog [type="submit"]');
  await map.waitFor({state:'hidden'});
  await page.reload();await page.waitForFunction(()=>window.drawerLayoutTest?.ready);
  await page.evaluate(()=>drawerLayoutTest.setup());await openMap();
  assert.equal(await slot(free[0]).getAttribute('data-drawer-evolution'),'apollonian');
  assert.equal(await slot(free[1]).getAttribute('data-drawer-evolution'),null);
  assert.equal(await map.locator('[data-drawer-evolution="polyrhythmCircles"]').count(),1);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({config,combinedPatternSlots:true,splitPolyrhythm:true}));
  await context.close();continue;
 }
 if(process.env.DRAWER_MAP_NAMES_ONLY==='1'){
  await menu();await tap('#technicianDrawerNames button[value="Nature"]');await close();
  const openMap=()=>page.evaluate(()=>drawerLayoutTest.map());
  const map=page.locator('#evolutionDrawerDialog');
  const nameButton='[data-rename-drawer="0"]';
  const editor=map.locator('.map-drawer-name-editor');
  const input=editor.getByRole('textbox');
  const first=map.locator('[data-drawer-slot="0"]');
  const second=map.locator('[data-drawer-slot="1"]');
  await openMap();
  assert.equal(await map.locator('#drawerInstructions').count(),0);
  assert.equal(await map.locator(nameButton).textContent(),'Nature','the map reads the technician name');
  const firstId=await first.getAttribute('data-drawer-evolution'),secondId=await second.getAttribute('data-drawer-evolution');
  await tap('[data-drawer-slot="0"]');await tap('[data-drawer-slot="1"]');
  assert.equal(await first.getAttribute('data-drawer-evolution'),secondId);
  await tap(nameButton);assert.equal(await input.inputValue(),'Nature');
  await input.fill('Discard this');await input.press('Escape');
  assert(await map.isVisible());
  assert.equal(await map.locator(nameButton).textContent(),'Nature');
  const renamed=touch?'שם מהמפה':'Named in the map';
  await tap(nameButton);await input.fill(renamed);
  if(touch) await tap('.map-drawer-name-editor button');
  else await input.press('Enter');
  assert.equal(await map.locator(nameButton).textContent(),renamed);
  assert.equal(await first.getAttribute('data-drawer-evolution'),secondId,'renaming retains the arrangement draft');
  await tap('#evolutionDrawerDialog [data-cancel]');
  await openMap();
  assert.equal(await first.getAttribute('data-drawer-evolution'),firstId,'Cancel discards the arrangement draft');
  assert.equal(await map.locator(nameButton).textContent(),renamed);
  await tap('#evolutionDrawerDialog [data-cancel]');
  await menu();
  assert.equal(await page.locator('button[aria-controls="drawerNameEditor1"]').getAttribute('title'),renamed);
  await close();
  await page.reload();await page.waitForFunction(()=>window.drawerLayoutTest?.ready);
  await page.evaluate(()=>drawerLayoutTest.setup());await openMap();
  assert.equal(await map.locator(nameButton).textContent(),renamed,'name survives reopening');
  await tap(nameButton);await input.fill('');await input.press('Enter');
  assert.equal(await map.locator(nameButton).textContent(),config.lang==='he'?'מגירה 1':'Drawer 1');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({config,mapNames:true}));
  await context.close();continue;
 }
 const choose=async value=>{await menu();await tap('#evolutionDrawerLayout button[value="'+value+'"]');await close();};
 await menu();await tap('#technicianDrawerNames button[value="Nature"]');await tap('#technicianDrawerNames button[value="Orb"]');await tap('#technicianDrawerNames button[value="Geometry"]');await close();
 const frame=page.locator('#simModeBackground'),pager=page.locator('.drawer-pagination'),name=page.locator('.drawer-footer-name'),inside=page.locator('.drawer-compact-symbol');
 const before=await page.evaluate(()=>drawerLayoutTest.state());
 const compact=await frame.boundingBox();assert(await inside.isVisible());assert(!(await name.isVisible()));
 await choose('below-frame');const below=await frame.boundingBox();assert.equal(below.height,compact.height);assert(await inside.isVisible());assert(!(await name.isVisible()));const belowPager=await pager.boundingBox();assert(belowPager.y>=below.y+below.height);
 await choose('tall');const tall=await frame.boundingBox(),dots=await pager.boundingBox(),label=await name.boundingBox(),bottom=await page.locator('#btnUndo').boundingBox();
 assert.equal(tall.height,compact.height);assert.equal(tall.width,compact.width);assert(await name.isVisible());assert(!(await inside.isVisible()));assert.equal(await name.textContent(),'Nature');
 assert(dots.y-(tall.y+tall.height)>=4,'Tall pagination has breathing space below the frame');assert(label.y-(dots.y+dots.height)>=4,'Tall name has breathing space below pagination');assert(bottom.y-(label.y+label.height)>=3,'footer leaves space before bottom controls');
 assert.equal(await pager.locator('span:visible').count(),3);assert(label.y+label.height<=config.height,'footer fits short screens');
 assert.deepEqual(await page.evaluate(()=>drawerLayoutTest.state()),before,'layout preferences do not change artwork or history');
 await page.screenshot({path:'/tmp/drawer-layouts/'+config.width+'-tall.png'});
 // Start in the uncovered footer gutter, away from the central selector.
 const x=tall.x+35,y=dots.y+dots.height/2,dx=80;
 if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/6,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
 else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y,{steps:6});await page.mouse.up();}
 await page.waitForFunction(()=>document.getElementById('controlsContainer').dataset.evolutionPage==='2');
 await page.waitForFunction(()=>!document.getElementById('controlsContainer').hasAttribute('data-drawer-moving'));
 assert.equal((await pager.boundingBox()).y,dots.y,'pagination stays fixed through a swipe');assert.deepEqual(await page.evaluate(()=>drawerLayoutTest.state()),before);
 await tap('#btnEvolutionDrawerInternal');await page.waitForFunction(()=>document.getElementById('controlsContainer').dataset.evolutionPage==='0');
 await page.waitForFunction(()=>!document.getElementById('controlsContainer').hasAttribute('data-drawer-moving'));
 await menu();await tap('#technicianDrawerNames > fieldset:first-child button[value=""]');await close();assert(!(await name.isVisible()));assert((await pager.boundingBox()).y>=(await frame.boundingBox()).y+(await frame.boundingBox()).height,'Blank keeps pagination outside the frame');
 await page.reload();await page.waitForFunction(()=>window.drawerLayoutTest?.ready);await menu();assert.equal(await page.locator('#evolutionDrawerLayout button[value=tall]').getAttribute('aria-pressed'),'true');await close();
 await page.evaluate(()=>drawerLayoutTest.creation());assert(!(await pager.isVisible()),'Creation does not acquire a footer');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({config,passed:true}));await context.close();
}}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
