// Factory profile swap and one-time reset, using native mouse/touch controls.
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {factoryProfileSnapshot,PROFILE_STORAGE_KEY,PROFILE_ONE_STARTUP_VERSION} from '../js/profile-state.js';
import {STARTUP_PROFILE_KEY} from '../js/startup-profile.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
let source=await readFile(root+'js/app.js','utf8');
source=source.replace('      initializeApp();',`window.profileTwo={tech:()=>modals.openTechnicianMenu(),state:()=>({profile:loadStartupProfile(),n,sep:separatorPx,mode:isSimModeActive,color:selectedColorIndex,sort:currentSortMethod,playing:isLifePlaying,colors:new Set(boardState.map(t=>t.k)).size,settings:captureProfileSettings().settings})};initializeApp().then(()=>profileTwo.ready=true);`);
for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(file==='js/app.js'?source:await readFile(root+file));}catch{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{for(const touch of [false,true])for(const previous of [null,1,2]){
 const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:900},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
 const profiles=[0,1,2].map(index=>{const settings=factoryProfileSnapshot(index,{legacyOrder:true});settings.settings.startup.boardSize=[101,35,55][index];settings.settings.brush.size=5;return {saved:structuredClone(settings),draft:structuredClone(settings)};});
 await context.addInitScript(({previous,profiles,key,startKey})=>{
  localStorage.setItem('userLanguage','en');
  if(previous!==null&&!localStorage.getItem('profileResetFixture')){
   localStorage.setItem(key,JSON.stringify({version:1,defaultsVersion:18,selected:previous,profiles}));localStorage.setItem(startKey,String(previous));localStorage.setItem('profileResetFixture','1');
  }
 },{previous,profiles,key:PROFILE_STORAGE_KEY,startKey:STARTUP_PROFILE_KEY});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const boot=async(reload=false)=>{if(reload)await page.reload();else await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.profileTwo?.ready);};
 const tap=async selector=>touch?page.locator(selector).tap():page.locator(selector).click();
 const tech=async()=>{await page.evaluate(()=>profileTwo.tech());await page.locator('#technicianDialog').waitFor({state:'visible'});};
 const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),PROFILE_STORAGE_KEY);
 await boot();let current=await page.evaluate(()=>profileTwo.state());
 assert.equal(current.profile,0);assert.equal(current.n,249);assert.equal(current.sep,0);assert(current.mode);assert.equal(current.color,0);assert(!current.playing);assert(current.colors>1);assert(!await page.locator('#openingChoiceGate').isVisible());
 let saved=await stored();assert.equal(saved.profileOneStartupVersion,PROFILE_ONE_STARTUP_VERSION);
 if(previous!==null)assert.deepEqual(saved.profiles.slice(1),profiles.slice(1),'existing profiles 2 and 3 preserved');
 await tech();await tap('#btnConfigureSettings');await tap('#btnConfigureStartup');
 assert.equal(await page.locator('#startupBoardSize').inputValue(),'249');
 await page.locator('#startupBoardSize').selectOption('101');await page.locator('#startupSort').selectOption('reversed');await tap('#startupSettingsForm [type=submit]');
 await boot(true);current=await page.evaluate(()=>profileTwo.state());assert.equal(current.n,101);assert.equal(current.sort,'reversed');
 await tech();await tap('#btnConfigureProfiles');await tap('[data-profile-choice="2"]');await boot(true);
 current=await page.evaluate(()=>profileTwo.state());assert.equal(current.profile,2);assert.equal(current.n,previous===null?15:55);
 await tech();await tap('#btnConfigureProfiles');await tap('[data-profile-choice="0"]');
 // Reset via the existing profile Reset action restores the exchanged factory values.
 await tap('#btnConfigureSettings');await tap('#btnConfigureStartup');await tap('#btnResetStartup');await tap('#startupSettingsForm [type=submit]');
 await boot(true);current=await page.evaluate(()=>profileTwo.state());assert.equal(current.profile,0);assert.equal(current.n,249);assert.equal(current.settings.startup.skipOpeningChoice,true);
 if(previous===null){await tech();await tap('#btnConfigureProfiles');await tap('[data-profile-choice="1"]');await boot(true);assert(!(await page.locator('#openingChoiceGate').isVisible()),'new profile 2 opens directly by default');}
 assert.deepEqual(errors,[]);console.log(JSON.stringify({touch,previous,passed:true}));await context.close();
}}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
