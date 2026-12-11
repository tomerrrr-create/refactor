// Help content, visible feature catalog and the linked reference guide.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {translations} from '../js/i18n.js';
import {PATTERN_EVOLUTIONS} from '../js/evolution-drawer-settings.js';

const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const compact = text => text.replace(/\s+/g,' ').trim();
const root = fileURLToPath(new URL('../', import.meta.url));
let app = await readFile(root + 'js/app.js', 'utf8');
app = app.replace('      initializeApp();', `window.helpCheck={
 open:()=>modals.openHelpModal(),
 state:()=>({n,tiles:boardState.map(t=>[t.k,t.v,!!t.isGold]),history:history.length,future:future.length,logs:[...artRecipeLog],playing:isLifePlaying,interface:isSimModeActive,settings:getWorkspaceSettings()})
};initializeApp().then(()=>helpCheck.ready=true);`);
for (const ms of [5000,1500,2000]) app = app.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server = createServer(async (req,res) => {
 try {
  const file = new URL(req.url,'http://local').pathname.slice(1) || 'index.html';
  res.setHeader('Content-Type',file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.html') ? 'text/html' : 'application/octet-stream');
  res.end(file === 'js/app.js' ? app : await readFile(root+file));
 } catch {res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try {
 for (const lang of ['en','he','ru','nl']) for (const touch of [false,true]) {
  const context = await browser.newContext({viewport:touch?{width:320,height:568}:{width:1280,height:900},hasTouch:touch,isMobile:touch,serviceWorkers:'block',reducedMotion:'reduce'});
  await context.addInitScript(lang=>localStorage.setItem('userLanguage',lang),lang);
  const page = await context.newPage(), errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>window.helpCheck?.ready);
  await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close()));
  const activate = selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
  const state = () => page.evaluate(()=>helpCheck.state());
  const before = await state();
  await page.evaluate(()=>helpCheck.open());
  for (const tab of ['Creation','Evolution','Tools']) {
   await activate('#helpTab'+tab);
   assert(await page.locator('#helpPanel'+tab).isVisible());
   assert(await page.locator('#helpModalContentWrapper').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'no horizontal overflow '+lang);
   assert(!/\bhelp_[a-z_]+\b/.test(await page.locator('#helpPanel'+tab).innerText()),'no untranslated keys');
  }
  await activate('#helpTabEvolution');
  assert.equal(await page.locator('[data-help-for="btnTree"]').count(),1);
  for (const {button} of PATTERN_EVOLUTIONS) assert.equal(await page.locator('[data-help-for="'+button+'"]').count(),1);
  assert.equal(compact(await page.locator('[data-help-for="btnMagnetModes"]').innerText()),compact(translations.help_magnet[lang]));
  for (const key of ['help_tree_details','help_fibonacci_details','help_network_details','help_mode_strip','help_drawer_navigation']) {
   assert((await page.locator('#helpPanelEvolution').innerText()).includes(translations[key][lang]),key);
  }
  const ids = await page.locator('#helpModal [id]').evaluateAll(elements=>elements.map(e=>e.id));
  assert.equal(new Set(ids).size,ids.length,'help IDs are unique');
  for (const id of ids) assert.equal(await page.locator('[id="'+id+'"]').count(),1,'cloned icon does not duplicate live ID '+id);
  await page.screenshot({path:'/tmp/help-reference-'+lang+'-'+(touch?'touch':'mouse')+'.png'});
  await activate('#helpTabCreation');
  assert.equal(compact(await page.locator('[data-help-for="btnBrushMode"]').innerText()),compact(translations.help_brushMode[lang]));
  assert.equal(compact(await page.locator('[data-help-for="btnDark"]').innerText()),compact(translations.help_dark[lang]),'Go Dark has only the approved help copy');
  const creationText = await page.locator('#helpPanelCreation').innerText();
  for (const key of ['help_tip2','help_tip4','help_tip7','evolution_layout_return']) {
   assert(!creationText.includes(translations[key][lang]),'removed help text stays absent: '+key);
  }
  assert.equal(await page.locator('#helpPanelCreation .space-y-3 > p').count(),3,'only the retained creation tips are rendered');
  await activate('#helpTabTools');
  assert.equal(compact(await page.locator('[data-help-for="btnUndo"]').innerText()),compact(translations.help_undo[lang]));
  assert.deepEqual(await state(),before,'reading help does not edit artwork, settings or logger');

  // Enter the existing 13-slide reference, not the separate Book of Secrets.
  await activate('#helpModal [data-open-guide]');
  for(let tap=0;tap<3;tap++) await activate('#quickStartDialog [data-guide-tile]');
  await page.locator('#quickStartDialog [data-guide-content]').waitFor({state:'visible'});
  assert.equal(await page.locator('[data-guide-dots] button').count(),13);
  for(let step=0;step<13;step++) {
   assert((await page.locator('#quickStartBody').innerText()).length>0);
   const text = await page.locator('[data-guide-slide]').innerText();
   if(lang==='en') assert(!/Pause before (choosing|switching)/.test(text),'no obsolete pause-to-switch instruction');
   await activate('#quickStartDialog [data-guide-next]');
  }
  await page.waitForFunction(()=>!document.getElementById('quickStartDialog').open);
  assert.deepEqual(await state(),before,'reading the guide preserves the workspace');
  await activate('#btnHelpModalClose');

  // Exercise existing feature handlers; help must follow visibility, not drawer page.
  const setFeatures = enabled => page.evaluate(enabled=>{
   for(const id of ['tree','patterns','fibonacci']) {
    const input=document.getElementById(id+'ExperimentToggle');
    input.checked=enabled;input.dispatchEvent(new Event('change',{bubbles:true}));
   }
  },enabled);
  await setFeatures(false);await page.evaluate(()=>helpCheck.open());await activate('#helpTabEvolution');
  for(const button of ['btnTree','btnFibonacci',...PATTERN_EVOLUTIONS.map(p=>p.button)]) assert.equal(await page.locator('[data-help-for="'+button+'"]').count(),0);
  assert(!(await page.locator('#helpPanelEvolution h3').allTextContents()).includes(translations.help_category_geometry[lang]),'no empty Geometry heading');
  await activate('#btnHelpModalClose');await setFeatures(true);await page.evaluate(()=>helpCheck.open());await activate('#helpTabEvolution');
  assert.equal(await page.locator('[data-help-for="btnTree"]').count(),1);
  assert.equal(await page.locator('[data-help-for="btnVoronoiCells"]').count(),1);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({lang,touch,tabs:true,referenceSlides:13,features:true,preservedWorkspace:true}));
  await context.close();
 }
} finally {
 await browser.close();await new Promise(resolve=>server.close(resolve));
}
