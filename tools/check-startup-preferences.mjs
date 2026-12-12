// Native startup choices after retiring the Quick Start board override.
import assert from 'node:assert/strict';
import {readFile, mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
let source=await readFile(root+'js/app.js','utf8');
source=source.replace('      initializeApp();',`window.startupTest={
 tech:()=>modals.openTechnicianMenu(),
 state:()=>({profile:loadStartupProfile(),size:n,colors:new Set(boardState.map(t=>t.k)).size,playing:isLifePlaying,sort:currentSortMethod,settings:captureProfileSettings().settings})
};initializeApp().then(()=>startupTest.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{
 const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
 res.end(file==='js/app.js'?source:await readFile(root+file));
}catch{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
await mkdir('/tmp/startup-preferences',{recursive:true});
try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:touch?{width:320,height:740}:{width:1280,height:900},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
 await context.addInitScript(touch=>{localStorage.setItem('userLanguage',touch?'he':'en');localStorage.setItem('colorGridIntroQuickStart','true');},touch);
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const tap=id=>touch?page.locator(id).tap():page.locator(id).click();
 const boot=async reload=>{await(reload?page.reload():page.goto('http://127.0.0.1:'+server.address().port));await page.waitForFunction(()=>window.startupTest?.ready);};
 const state=()=>page.evaluate(()=>startupTest.state());
 const introGroup=async()=>{await page.evaluate(()=>startupTest.tech());await tap('#btnConfigureAbTest');await tap('#technicianIntroEntry > summary');};
 const gate=page.locator('#openingChoiceGate'),guide=page.locator('#startupIntro');
 await boot(false);assert.equal((await state()).size,249);assert((await state()).colors>1,'retired Quick Start cannot replace random Startup with dark');
 for(const [choose,intro] of [[false,false],[true,false],[false,true],[true,true]]){
  await introGroup();assert.equal(await page.locator('#introQuickStartToggle').count(),0);
  await page.locator('#openingChoiceToggle').setChecked(choose);await page.locator('#introShowToggle').setChecked(intro);
  await page.screenshot({path:'/tmp/startup-preferences/'+touch+'-'+choose+'-'+intro+'.png'});
  await tap('#btnTechnicianCloseTop');await boot(true);
  assert.equal(await guide.isVisible(),intro);assert.equal(await gate.isVisible(),choose&&!intro);
  assert.equal((await state()).size,249);assert((await state()).colors>1);assert.equal((await state()).playing,false);
  if(intro){assert.equal(await guide.getAttribute('data-stage'),'palette-tap');await tap('#startupIntroSkip');}
  else if(choose){await tap('#openingChoiceGate');await page.locator('#openingChoiceDialog').waitFor({state:'visible'});await page.keyboard.press('Escape');}
 }
 await introGroup();await page.locator('#openingChoiceToggle').uncheck();await page.locator('#introShowToggle').uncheck();await tap('#btnTechnicianCloseTop');
 for(const [index,size] of [[1,21],[2,15]]){
  await page.evaluate(()=>startupTest.tech());await tap('#btnConfigureProfiles');await tap('[data-profile-choice="'+index+'"]');await tap('#btnTechnicianCloseTop');await boot(true);
  assert.equal((await state()).profile,index);assert.equal((await state()).size,size);assert(!(await gate.isVisible()));assert(!(await guide.isVisible()));
  await introGroup();assert(!(await page.locator('#openingChoiceToggle').isChecked()));assert(!(await page.locator('#introShowToggle').isChecked()));await tap('#btnTechnicianCloseTop');
 }
 // Startup form remains the sole board configuration; the retired browser flag stays On.
 await page.evaluate(()=>startupTest.tech());await tap('#btnConfigureSettings');await tap('#btnConfigureStartup');
 await page.locator('#startupBoardSize').selectOption('149');await page.locator('#startupFill').selectOption('light');await tap('#startupSettingsForm [type=submit]');await tap('#btnTechnicianCloseTop');await boot(true);
 assert.equal((await state()).size,149);assert.equal((await state()).colors,1);assert(!(await gate.isVisible()));
 await introGroup();await page.locator('#openingChoiceToggle').check();await tap('#btnTechnicianCloseTop');await boot(true);assert(await gate.isVisible(),'explicit per-profile On survives reopening');
 assert.deepEqual(errors,[]);console.log((touch?'Touch 320px':'Mouse')+': direct defaults in all profiles, chooser/intro combinations, saved On, custom Startup and ignored retired Quick Start passed');
 await context.close();
}}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
