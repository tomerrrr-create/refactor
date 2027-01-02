// Localized help content, factory ordering and the visible feature catalog.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {translations} from '../js/i18n.js';
import {PATTERN_EVOLUTIONS} from '../js/evolution-drawer-settings.js';
import {SORT_MODES, sortColorsArray, hexToRgb} from '../js/colors.js';
import {PALETTES} from '../js/data/palettes.js';

const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const compact = text => text.replace(/\s+/g,' ').trim();
const root = fileURLToPath(new URL('../', import.meta.url));
let app = await readFile(root + 'js/app.js', 'utf8');
app = app.replace('      initializeApp();', `window.helpCheck={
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
  if (process.env.HELP_LANG && lang !== process.env.HELP_LANG) continue;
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
  const helpButton = page.locator('#btnEvolutionHelp:visible, #btnTutorial:visible');
  const openHelp = async () => {
   if (touch) {
    await helpButton.focus();
    await helpButton.tap();
   } else {
    await helpButton.press('Enter');
   }
  };
  if (process.env.HELP_ENTRY_ONLY === '1') {
   const chooser = page.locator('#helpChoiceDialog');
   await openHelp();
   await chooser.waitFor();
   if (touch) await page.touchscreen.tap(4,4);
   else await page.mouse.click(4,4);
   await chooser.waitFor({state:'hidden'});
   const opener = await helpButton.elementHandle();
   await page.waitForFunction(({opener,touch})=>(document.activeElement===opener)===!touch,{opener,touch});
   await openHelp();
   await chooser.waitFor();
   await page.keyboard.press('Escape');
   await chooser.waitFor({state:'hidden'});
   await page.waitForFunction(opener=>document.activeElement===opener,opener);
   await openHelp();
   await activate('#btnHelpDebug');
   const technicians = page.locator('#technicianDialog');
   await technicians.waitFor();
   assert(await technicians.evaluate(dialog=>{
    const title = dialog.querySelector('#technicianTitle');
    return document.activeElement === title && getComputedStyle(title).outlineStyle === 'none';
   }));
   assert(await technicians.evaluate(dialog=>{
    const panel = dialog.querySelector('#technicianSettingsScroll');
    const update = panel.querySelector('#btnTechnicianUpdate').getBoundingClientRect();
    const reset = panel.querySelector('#btnTechnicianOrigin').getBoundingClientRect();
    const footer = dialog.querySelector('.technician-footer').getBoundingClientRect();
    const topSpacing = update.top - panel.getBoundingClientRect().top;
    return panel.scrollHeight > panel.clientHeight || Math.abs(footer.top - reset.bottom - topSpacing) <= 1;
   }),'collapsed Debug balances the gaps above Update and below Hard Reset');
   if (!touch) {
    await page.keyboard.press('Tab');
    assert(await technicians.locator('#btnTechnicianUpdate').evaluate(button=>
     document.activeElement===button && button.matches(':focus-visible') && getComputedStyle(button).outlineStyle!=='none'
    ));
   }
   await activate('#btnConfigureAbTest');
   await activate('#technicianColorEntry > summary');
   assert(await technicians.evaluate(dialog=>{
    const panel = dialog.querySelector('#technicianSettingsScroll');
    panel.querySelector('#btnTechnicianOrigin').scrollIntoView({block:'end'});
    const reset = panel.querySelector('#btnTechnicianOrigin').getBoundingClientRect();
    const footer = dialog.querySelector('.technician-footer').getBoundingClientRect();
    return reset.bottom <= footer.top + 1 && footer.bottom <= innerHeight;
   }),'expanded settings keep Hard Reset and Studio reachable');
   await activate('#btnTechnicianCloseTop');
   await technicians.waitFor({state:'hidden'});
  }
  await openHelp();
  await activate('#btnHelpControlsRules');
  await page.locator('#helpModal.modal-visible').waitFor();
  assert.equal(await page.locator('#helpIntroText, [data-open-guide], #quickStartDialog').count(),0,'retired guide and subtitle are absent');
  assert.equal(await page.locator('#btnHelpStartGuide').count(),1,'interactive Tutorial remains available');
  for (const tab of ['Creation','Evolution','Tools']) {
   await activate('#helpTab'+tab);
   assert(await page.locator('#helpPanel'+tab).isVisible());
   assert(await page.locator('#helpModalContentWrapper').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'no horizontal overflow '+lang);
   assert(!/\bhelp_[a-z_]+\b/.test(await page.locator('#helpPanel'+tab).innerText()),'no untranslated keys');
  }
  await activate('#helpTabEvolution');
  assert.equal(compact(await page.locator('[data-help-for="btnWind"]').innerText()),compact(translations.help_wind_selector[lang]));
  if (process.env.HELP_ENTRY_ONLY === '1') {
   await activate('#btnHelpModalClose');
   await page.locator('#helpModal').waitFor({state:'hidden'});
   assert.equal(await helpButton.evaluate(button=>button===document.activeElement), !touch);
   if (touch) assert.equal(await helpButton.evaluate(button=>button.matches(':focus-visible')), false);
   assert.deepEqual(await state(),before);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({lang,touch,allControls:true,tabs:true,returnFocus:!touch,preservedWorkspace:true}));
   await context.close();
   continue;
  }
  assert.equal(await page.locator('[data-help-for="btnTree"]').count(),1);
  for (const {button} of PATTERN_EVOLUTIONS) {
   const hidden=await page.locator('#'+button).getAttribute('data-evolution-feature-hidden')!==null;
   assert.equal(await page.locator('[data-help-for="'+button+'"]').count(),hidden?0:1);
  }
  assert.equal(compact(await page.locator('[data-help-for="btnMagnetModes"]').innerText()),compact(translations.help_magnet[lang]));
  for (const key of ['help_tree_details','help_fibonacci_details','help_network_details']) {
   assert((await page.locator('#helpPanelEvolution').innerText()).includes(translations[key][lang]),key);
  }
  assert.equal(await page.locator('#helpPanelEvolution [data-help-for="btnToggleSimMode"]').count(),0,'panel switch is absent from Evolution help');
  assert.deepEqual((await page.locator('#helpPanelEvolution [data-help-for]').evaluateAll(items=>items.map(item=>item.dataset.helpFor))).slice(0,4),['btnCycleSort','btnPlayPauseLife','btnStepForward','btnWind']);
  const expectedOrder=[];
  for (const button of [
   'btnGameOfLife','btnMagnetModes','btnGravitationalSort','btnErosion','btnBrightnessEvo','btnSandpile','btnNudgeBrighter','btnContour','btnIslands',
   'btnPulseSparks','btnDla','btnTree','btnFibonacci','btnNetwork','btnInk','btnCymatics','btnSpiral','btnTuring','btnColorVortices','btnShowBreatheMenu',
   'btnTangentCircles','btnOctagonalCrystal','btnVoronoiCells','btnPenroseCrystal','btnPinwheelTiles'
  ]) {
   if (await page.locator('#'+button).getAttribute('data-evolution-feature-hidden')===null) expectedOrder.push(button);
  }
  assert.deepEqual((await page.locator('#helpPanelEvolution [data-help-for]').evaluateAll(items=>items.map(item=>item.dataset.helpFor))).slice(4),expectedOrder,'help reads every factory drawer from above its selector, counterclockwise');
  const note=page.locator('#helpPanelEvolution .help-color-order-note');
  assert.equal(compact(await note.innerText()),translations.color_order_open[lang],'the card has one action label');
  assert.equal(await note.getAttribute('aria-haspopup'),'dialog');
  assert(await note.evaluate(element=>{
   const step=element.parentElement, sequence=step.parentElement;
   return sequence.children.length===5 && sequence.children[3]===step &&
    sequence.parentElement.nextElementSibling.classList.contains('help-category-title');
  }),'the color order card belongs to step four and Controls follows the five steps');
  assert.deepEqual(await note.locator('[data-sort-symbol]').evaluateAll(nodes=>nodes.map(node=>node.dataset.sortSymbol)),SORT_MODES.map(mode=>mode.method),'all original sorting symbols frame the card');
  for (const mode of SORT_MODES) {
   assert(await note.locator('[data-sort-symbol="'+mode.method+'"] svg').evaluate((svg,icon)=>{
    const expected=document.createElementNS('http://www.w3.org/2000/svg','svg');expected.innerHTML=icon;return svg.innerHTML===expected.innerHTML;
   },mode.icon),'card uses the real toolbar glyph '+mode.method);
  }
  assert.equal(await page.locator('#helpPanelEvolution .space-y-3').count(),0,'no duplicate Evolution tips section');
  assert.deepEqual(await page.locator('#helpPanelEvolution ol .help-step-action').allTextContents(),['help_choose_action','help_advance_action','help_transform_action','help_sort_action','help_experiment_action'].map(key=>translations[key][lang]));
  assert.equal(await page.locator('#helpPanelEvolution ol').evaluate(element=>element.nextElementSibling?.tagName==='P'),false,'no small hints after the five steps');
  const steps=page.locator('#helpPanelEvolution ol > li');
  assert(await page.locator('#helpPanelEvolution .help-evolution-guide').evaluate(guide=>{
   const cards=[...guide.querySelectorAll('.help-evolution-steps > li')];
   return guide.scrollWidth<=guide.clientWidth+1 && cards.length===5 &&
    cards.every((card,index)=>card.scrollWidth<=card.clientWidth+1 &&
     (!index || cards[index-1].getBoundingClientRect().bottom<=card.getBoundingClientRect().top+1));
  }),'the complete sequence fits and flows vertically');
  const drawer=steps.nth(0).locator('img');
  assert.equal(await drawer.getAttribute('alt'),translations.help_evolution_drawer_alt[lang]);
  await drawer.evaluate(image=>image.decode());
  assert(await drawer.evaluate(image=>image.naturalWidth>0&&image.getBoundingClientRect().width<=image.parentElement.clientWidth));
  assert.deepEqual((await steps.nth(1).locator('.help-evolution-step-control').allTextContents()).map(compact),
   [translations.help_evolution_step_label[lang],translations.help_evolution_play_label[lang]]);
  assert.equal(await steps.nth(1).locator('svg').count(),2);
  assert.equal(await steps.nth(2).locator('img,svg').count(),0);
  assert.equal(await steps.nth(2).locator('.help-evolution-repeat').textContent(),translations.help_evolution_repeat_action[lang]);
  assert.equal(await steps.nth(2).textContent(),translations.help_evolution_explore[lang]);
  assert(await steps.nth(3).textContent().then(text=>text.startsWith(translations.help_evolution_sort[lang])));
  assert.equal(await steps.nth(4).textContent(),translations.help_evolution_experiment[lang]);
  assert.equal(await steps.nth(4).locator('img,svg').count(),0);
  const ids = await page.locator('#helpModal [id]').evaluateAll(elements=>elements.map(e=>e.id));
  assert.equal(new Set(ids).size,ids.length,'help IDs are unique');
  for (const id of ids) assert.equal(await page.locator('[id="'+id+'"]').count(),1,'cloned icon does not duplicate live ID '+id);
  await page.screenshot({path:'/tmp/help-reference-'+lang+'-'+(touch?'touch':'mouse')+'.png'});
  await note.screenshot({path:'/tmp/help-color-order-'+lang+'-'+(touch?'touch':'mouse')+'.png'});
  await page.screenshot({path:'/tmp/help-evolution-color-step-'+lang+'-'+(touch?'touch':'mouse')+'.png'});
  await activate('.help-color-order-note');
  const comparison=page.locator('#colorOrderComparisonDialog');
  await page.waitForFunction(()=>document.getElementById('colorOrderComparisonDialog')?.open);
  assert.equal(await comparison.locator('[data-sort-comparison]').count(),SORT_MODES.length);
  assert.equal(await comparison.locator('h2').innerText(),translations.color_order_comparison_title[lang]);
  assert.equal(await comparison.locator('[data-reference-palette], .sort-comparison-name').count(),0,'only symbols and gradients, no palette subtitle or visible method names');
  assert.equal(await comparison.locator('[data-comparison-hint]').textContent(),translations.color_order_comparison_hint[lang]);
  assert(await comparison.evaluate(element=>element.scrollWidth<=element.clientWidth),'comparison fits viewport');
  const geometry=()=>comparison.evaluate(element=>({
   rect:element.getBoundingClientRect().toJSON(),scrollTop:element.scrollTop,scrollHeight:element.scrollHeight,
   rows:[...element.querySelectorAll('[data-sort-comparison]')].map(row=>[row.offsetTop,row.offsetHeight])
  }));
  const reference=PALETTES.find(palette=>palette.originalName==='Focus 264').colors;
  assert.equal(reference.length,264);
  for (const mode of SORT_MODES) {
   const row=comparison.locator('[data-sort-comparison="'+mode.method+'"]');
   const strip=await row.locator('.sort-comparison-colors').evaluate(element=>({
    image:getComputedStyle(element).backgroundImage,children:element.childElementCount
   }));
   assert.equal(strip.children,0,'one continuous strip, no separate swatches');
   assert(strip.image.startsWith('linear-gradient(to right,'),'continuous gradient');
   assert.deepEqual(strip.image.match(/rgb\([^)]*\)/g),sortColorsArray([...reference],mode.method).map(color=>'rgb('+hexToRgb(color).join(', ')+')'),'all 264 gradient stops follow actual engine sorting '+mode.method);
   assert(await row.locator('.sort-comparison-symbol svg').evaluate((svg,icon)=>{
    const expected=document.createElementNS('http://www.w3.org/2000/svg','svg');expected.innerHTML=icon;return svg.innerHTML===expected.innerHTML;
   },mode.icon),'comparison uses the real toolbar glyph '+mode.method);
   assert.equal(await row.getAttribute('aria-label'),translations['startup_sort_'+mode.method][lang],'method names remain accessible');
   await row.scrollIntoViewIfNeeded();
   const beforeToggle=await geometry();
   await activate('[data-sort-comparison="'+mode.method+'"]');
   assert.equal(await row.getAttribute('aria-pressed'),'true');
   assert.equal(await comparison.locator('.sort-comparison-description:visible').count(),1);
   assert.equal(await comparison.locator('.sort-comparison-description:visible').innerText(),translations['sort_description_'+mode.method][lang]);
   assert(await row.locator('.sort-comparison-colors').isHidden(),'description replaces the gradient');
   assert.deepEqual(await geometry(),beforeToggle,'showing the explanation never moves or resizes the window, rows or scroll position');
   await activate('[data-sort-comparison="'+mode.method+'"]');
   assert.equal(await row.getAttribute('aria-pressed'),'false');
   assert(await row.locator('.sort-comparison-colors').isVisible(),'second click restores the gradient');
   assert.deepEqual(await geometry(),beforeToggle,'restoring the gradient keeps the geometry');
  }
  assert.deepEqual(await state(),before,'comparison does not edit artwork, settings, palette, history or logger');
  await comparison.evaluate(element=>element.scrollTop=0);
  await comparison.screenshot({path:'/tmp/color-order-comparison-'+lang+'-'+(touch?'touch':'mouse')+'.png'});
  await activate('[data-sort-comparison="luminance"]');
  await comparison.screenshot({path:'/tmp/color-order-text-'+lang+'-'+(touch?'touch':'mouse')+'.png'});
  await activate('#colorOrderComparisonDialog [data-close]');
  await page.waitForFunction(()=>!document.getElementById('colorOrderComparisonDialog').open && document.activeElement.classList.contains('help-color-order-note'));
  if (!touch) { await note.focus();await page.keyboard.press('Enter'); }
  else await activate('.help-color-order-note');
  await page.waitForFunction(()=>document.getElementById('colorOrderComparisonDialog').open);
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>!document.getElementById('colorOrderComparisonDialog').open);
  assert(await page.locator('#helpModal').evaluate(element=>element.classList.contains('modal-visible')),'Escape returns to Help');
  await activate('#helpPanelEvolution .help-guide-jump');
  assert.equal(await page.locator('#helpTabCreation').getAttribute('aria-selected'),'true');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'help-creation-draw');
  const creationGuide=page.locator('[data-help-body="creation"] > section').first();
  assert.equal(await creationGuide.locator('h3').textContent(),translations.help_creation_guide_title[lang]);
  assert.deepEqual(await creationGuide.locator('[data-guide-control]').evaluateAll(items=>items.map(item=>item.dataset.guideControl)),
   ['btnPalette','btnResizeUp','btnColorPicker','btnColorPicker','btnBrushMode','btnContoursAction']);
  assert.equal(await creationGuide.locator('.help-creation-control-icon:not(:empty)').count(),6);
  assert(await creationGuide.evaluate(guide=>guide.scrollWidth<=guide.clientWidth+1));
  await activate('#helpPanelCreation .help-guide-jump');
  assert.equal(await page.locator('#helpTabEvolution').getAttribute('aria-selected'),'true');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'help-evolution-how-title');
  await activate('#helpTabCreation');
  await page.screenshot({path:'/tmp/help-creation-guide-'+lang+'-'+(touch?'touch':'mouse')+'.png'});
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

  await activate('#btnHelpModalClose');

  await activate('#btnEvolutionHelp:visible, #btnTutorial:visible');
  await activate('#btnHelpStartGuide');
  await page.waitForFunction(()=>document.getElementById('startupIntro').dataset.stage==='draw');
  await activate('#startupIntroSkip');
  assert(await page.locator('#startupIntro').isHidden(),'interactive Tutorial still opens and dismisses');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({lang,touch,tabs:true,guideRemoved:true,factoryOrder:true,colorOrderNote:true,features:true,preservedWorkspace:true}));
  await context.close();
 }
} finally {
 await browser.close();await new Promise(resolve=>server.close(resolve));
}
