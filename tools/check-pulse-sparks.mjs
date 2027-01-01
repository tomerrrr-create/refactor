// Real Pulse Sparks controls, live sorting, history and logger-to-player round trips.
// Test hooks are served in memory; application sources are not instrumented on disk.
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import {PULSE_PRESETS,PULSE_RECORDED_PRESETS,INITIAL_PULSE_RULES,PULSE_PRESET_CYCLE,PULSE_SOURCE_MASKS,pulseSlotControls,LOTUS_TRAIL_VERSION} from '../js/simulations/pulse-sparks.js';
import {createPulseControlPresets} from '../js/pulse-control-presets.js';
import {translations} from '../js/i18n.js';
import {simulationSettingsHelpCopy} from '../js/simulation-settings-help-copy.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const artifacts='/tmp/pulse-sparks-check';await mkdir(artifacts,{recursive:true});
const instrument=async dir=>{let source=await readFile(path.join(dir,'js/app.js'),'utf8');source=source.replace('      initializeApp();',`window.spiralTest={
 setup:({size=31,uniform=false,paletteSize}={})=>{stopMacro();pauseLife();resetArmedState();activePaletteIndex=paletteSize===undefined?0:C.PALETTES.findIndex(p=>p.colors.length===paletteSize);currentSortMethod='luminance';C.PALETTES.forEach(p=>p.colors=sortColorsArray(p.originalColors,'luminance'));n=size;initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{t.k=t.v=uniform?0:(i*7+3)%paletteLen();t.isGold=i===0;});isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');dom.btnPlayPauseLife.classList.remove('control-hidden');dom.btnStepForward.classList.remove('control-hidden');history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;nextHistoryActionId=1;logCurrentStateAsInit();renderToScreen(null);},
 placePulse:()=>{const index=evolutionSlots.indexOf('pulseSparks');if(index>=30){[evolutionSlots[16],evolutionSlots[index]]=[evolutionSlots[index],evolutionSlots[16]];evolutionDrawer.applyLayout();}},
 patterns:visible=>{experimentalSimulations.set("patternsCombined",visible);refreshExperimentalSimulationControls();evolutionDrawer.applyLayout();},openPulse:()=>pulseSettingsUI.open(),pulseRules:getPulseRules, dark:goDark, parse:parseMacroText, sort:selectSortMethod, memory:value=>cycleMemory.setEnabled(value),reset:()=>resetEvolutionCycle('spiral'),open:()=>modals.openSpiralSettingsModal(),openGravity:()=>modals.openGravitationalSortSettingsModal(),tech:()=>modals.openTechnicianMenu(),restore:applyState,project:getCurrentState,settings:getWorkspaceSettings,
 state:()=>({armed:armedSimulation,gravity:gsMode,method:spiralRules.method,mode:spiralMode,playing:isLifePlaying,gen:currentGenerationCount,loaded:isMacroLoaded,animating:isAnimating,tiles:boardState.map(t=>[t.k,t.v,t.isGold]),logs:[...artRecipeLog]})};initializeApp().then(()=>spiralTest.ready=true);`);for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');return source;};
const source=await instrument(root);
const server=createServer(async(req,res)=>{try{
 const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
 res.end(file==='js/app.js'?source:await readFile(path.join(root,file)));
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const init=lang=>{localStorage.setItem('userLanguage',lang);window.resetSpiralRandom=()=>{let seed=14327;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};};Date.now=()=>1700000000000;};
const replay=async(page,text)=>{await page.locator('#projectFileInput').setInputFiles({name:'spiral.txt',mimeType:'text/plain',buffer:Buffer.from(text)});await page.waitForFunction(()=>spiralTest.state().loaded);await page.locator('#btnMacroPlay').click();await page.waitForFunction(()=>!spiralTest.state().loaded&&!spiralTest.state().animating,{timeout:20000});return page.evaluate(()=>spiralTest.state().tiles);};
try {
 const layoutOnly=process.env.PULSE_SETTINGS_LAYOUT_ONLY==='1';
 const mobileWidth=layoutOnly||process.env.PULSE_JITTER_ONLY==='1'||process.env.PULSE_RESET_ONLY==='1'||process.env.PULSE_LOTUS_ONLY==='1'||process.env.PULSE_SQUARES_ONLY==='1'||process.env.PULSE_SOURCES_ONLY==='1'||process.env.PULSE_COMPLETE_PRESETS_ONLY==='1'?320:390;
 for(const config of [{width:1440,height:1000,lang:'en'},{width:mobileWidth,height:844,lang:'he'},{width:mobileWidth,height:844,lang:'ru'},{width:1440,height:1000,lang:'nl'}]) {
  if(process.env.PULSE_LANG&&process.env.PULSE_LANG!==config.lang)continue;
  const touch=config.width<600,context=await browser.newContext({viewport:{width:config.width,height:config.height},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
  await context.addInitScript(init,config.lang);
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error(error.message);});
  const tap=async selector=>{const locator=page.locator(selector);await locator.scrollIntoViewIfNeeded();if(touch)await page.waitForTimeout(180);await (touch?locator.tap():locator.click());};
  const setRange=(selector,value)=>page.locator(selector).evaluate((input,next)=>{
   input.valueAsNumber=next;
   input.dispatchEvent(new Event('input',{bubbles:true}));
  },Number(value));
  const impactValue=selector=>page.locator(selector).evaluate(output=>String(Number(output.value.replace('−','-'))));
  const setImpact=async(selector,value)=>{
   const current=Number(await impactValue(selector));
   await page.locator(selector).evaluate((output,{current,value})=>{
    const button=output.closest('.pulse-range-value').querySelector(value>current?'[data-increase]':'[data-decrease]');
    for(let count=0;count<Math.abs(value-current);count++)button.click();
   },{current,value});
   assert.equal(await impactValue(selector),String(value));
  };
  const impactIncrease=key=>page.locator('.pulse-step-row:has([data-pulse-step="'+key+'"]) [data-increase]');
  const state=()=>page.evaluate(()=>spiralTest.state()),rules=()=>page.evaluate(()=>spiralTest.pulseRules());
  const selectSources=async mode=>{
   for(const family of ['prime','fibonacci'])if(PULSE_SOURCE_MASKS[mode]&PULSE_SOURCE_MASKS[family]){const b=page.locator('[data-pulse-source="'+family+'"]');if(await b.getAttribute('aria-pressed')!=='true')await tap('[data-pulse-source="'+family+'"]');}
   for(const family of ['prime','fibonacci'])if(!(PULSE_SOURCE_MASKS[mode]&PULSE_SOURCE_MASKS[family])){const b=page.locator('[data-pulse-source="'+family+'"]');if(await b.getAttribute('aria-pressed')==='true')await tap('[data-pulse-source="'+family+'"]');}
  };
  await page.goto(base);await page.waitForFunction(()=>window.spiralTest?.ready);
  await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close()));
  await page.evaluate(squareTest=>spiralTest.setup(squareTest?{paletteSize:264}:{}),process.env.PULSE_SQUARES_ONLY==='1'||process.env.PULSE_SOURCES_ONLY==='1');
  await page.evaluate(()=>spiralTest.placePulse());
  const showPulse=async()=>{
   for(let i=0;i<3&&!await page.locator('#btnPulseSparks').isVisible();i++){await tap('#btnEvolutionDrawerInternal');await page.waitForTimeout(350);}
   assert(await page.locator('#btnPulseSparks').isVisible(),'separate Geometry control');
  };
  await showPulse();
  await tap('#btnPulseSparks');assert.equal((await state()).armed,'pulseSparks');
  await page.evaluate(()=>spiralTest.patterns(false));assert(await page.locator('#btnPulseSparks').isVisible(),'Geometry remains accessible with Patterns off');await page.evaluate(()=>spiralTest.patterns(true));
  assert.deepEqual(await rules(),INITIAL_PULSE_RULES);
  const pulsePanel='#pulseSettingsDialog';
  const engine='.pulse-engine-panel';
  const openEngine=()=>tap(`${pulsePanel} ${engine} > summary`);
  const swipe=async (target='#btnPulseSparks', dialog='#pulseSettingsDialog', direction=-1)=>{
   const control=page.locator(target);
   await control.evaluate(element=>element.scrollIntoView({block:"center",inline:"center",behavior:"instant"}));
   await control.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const box=await control.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
   if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+direction*30}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+direction*48}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
   else {await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+direction*48);await page.mouse.up();}
   await page.locator(dialog).waitFor({state:'visible'});
   if (dialog===pulsePanel&&!layoutOnly) await openEngine();
  };
  if(process.env.PULSE_TECHNICIAN_REMOVAL_ONLY==='1'){
   await page.evaluate(()=>spiralTest.tech());
   await tap('#btnConfigureAbTest');await tap('#btnConfigureFeatures');
   assert.equal(await page.locator('#pulseFeatureSettings').count(),0);
   await tap('#btnTechnicianCloseTop');
   for(const mode of ['farthest','all']){
    await swipe();
    await swipe('[data-pulse-collision-spread]','#pulseCollisionNeighborsDialog',1);
    const selector=page.locator('#pulse-collision-neighbors-mode');
    assert.deepEqual(await selector.locator('option').evaluateAll(options=>options.map(option=>option.value)),['all','farthest']);
    await selector.selectOption(mode);
    await selector.blur();
    // The choice is supplied via Playwright instead of Chromium's native select popup.
    // Use its standard click for submit once the scripted select interaction ends.
    await page.locator('#pulseCollisionNeighborsDialog [type=submit]').click();
    await page.locator('#pulseCollisionNeighborsDialog').waitFor({state:'hidden'});
    await page.locator('#pulseSettingsDialog > form > footer [type=submit]').click();
    await page.locator(pulsePanel).waitFor({state:'hidden'});
    assert.equal((await rules()).collisionNeighborMode,mode);
    assert.equal((await rules()).emissionInterval,8);
   }
   assert.deepEqual(errors,[]);
   console.log(config.lang,touch?'touch':'mouse','Earth Pulse local neighbors and fixed emission interval passed');
   await context.close();continue;
  }
  if(layoutOnly){
   const panel=page.locator(pulsePanel);
   const details=panel.locator(engine);
   const impact='[data-pulse-step="primeFibonacci"]';
   const sections=()=>panel.locator('form').evaluate(form=>[...form.children].map(element=>element.matches('[data-simulation-settings-help]')?'help':element.matches('[data-cycle-toolbar]')?'cycle':element.matches('.pulse-presets-panel')?'presets':element.tagName));
   await swipe();
   const title=translations.help_pulseSparks[config.lang];
   assert.equal(await panel.locator('h2').textContent(),title);
   assert((await page.locator('#btnPulseSparks').getAttribute('aria-label')).startsWith(title));
   assert.equal(await page.locator('#btnPulseSparks .earth-pulse-glyph path:visible').count(),2);
   for (const index of [0,1,2]) {
    const slot=panel.locator('[data-cycle-slot="'+index+'"]');
    assert.equal(await slot.locator('.earth-pulse-glyph path:visible').count(),2);
    assert.equal(await slot.locator('[data-pulse-star]:visible').count(),index);
   }
   assert.equal(await panel.locator('.simulation-settings-help-copy').textContent(),simulationSettingsHelpCopy.pulseSparks[config.lang]);
   assert(!await details.locator('[data-pulse-source="fibonacci"]').isVisible());
   await page.screenshot({path:artifacts+'/earth-pulse-'+config.lang+'.png'});
   assert.deepEqual(await sections(),['HEADER','cycle','help','presets','DETAILS','FOOTER']);
   assert(await panel.locator('[data-cycle-toolbar] .cycle-reset-dot').isVisible());
   assert(await panel.locator('[data-pulse-preset="jasmineEcho"]').isVisible());
   assert.equal(await details.evaluate(node=>node.open),false);
   for(const selector of ['[data-sources]','[data-collisions]','.pulse-control-group'])assert(!await details.locator(selector).isVisible());
   await tap('[data-pulse-preset="jasmineEcho"]');
   assert.equal(await details.evaluate(node=>node.open),false);
   await openEngine();
   for(const selector of ['[data-sources]','[data-collisions]','.pulse-control-group'])assert(await details.locator(selector).isVisible());
   assert.equal(await details.locator('[data-pulse-source="fibonacci"]').textContent(),translations.pulse_sources_fibonacci[config.lang]);
   const before=Number(await impactValue(impact));
   await tap(`.pulse-step-row:has(${impact}) [data-increase]`);
   await openEngine();
   await tap(pulsePanel+' [type=submit]');
   assert.equal((await rules()).primeFibonacci,before+1);
   await swipe();
   assert.equal(await details.evaluate(node=>node.open),false);
   await openEngine();
   assert.equal(await impactValue(impact),String(before+1));
   assert(await panel.evaluate(dialog=>dialog.scrollWidth<=dialog.clientWidth+1));
   assert.deepEqual(errors,[]);
   console.log('Pulse advanced settings layout, preset selection and draft saving passed: '+config.lang);
   await context.close();
   continue;
  }
  if(process.env.PULSE_IMPACT_HOLD_ONLY==='1'){
   const valueSelector=key=>`[data-pulse-step="${key}"]`;
   const flipSelector=key=>`[data-flip]:has(${valueSelector(key)})`;
   const hold=async key=>{
    const control=page.locator(flipSelector(key));
    await control.scrollIntoViewIfNeeded();
    const box=await control.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    if(touch){
     const cdp=await context.newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
     await page.waitForTimeout(1250);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await cdp.detach();
    }else{
     await page.mouse.move(x,y);
     await page.mouse.down();
     await page.waitForTimeout(1250);
     await page.mouse.up();
    }
   };
   await swipe();
   const impactColor=key=>page.locator(valueSelector(key)).evaluate(output=>getComputedStyle(output).color);
   const gold=await impactColor('primeFibonacci');
   const white='rgb(255, 255, 255)';
   assert.notEqual(gold,white);
   const impacts={primeFibonacci:3,fibonacciFibonacci:-2,primePrime:1};
   const signColor=value=>value<0?white:gold;
   await tap('[data-pulse-preset="fibonacciEcho"]');
   await tap('[data-pulse-preset="interactions"]');
   for(const [key,start] of Object.entries(impacts)){
    assert.equal(await impactValue(valueSelector(key)),String(start),'selecting Together applies its named preset values');
    const row=`.pulse-step-row:has(${valueSelector(key)})`;
    await tap(`${row} [data-increase]`);
    assert.equal(await impactValue(valueSelector(key)),String(start+1),'plus increments the value');
    await tap(`${row} [data-decrease]`);
    assert.equal(await impactValue(valueSelector(key)),String(start),'minus decrements the value');
    await tap(flipSelector(key));
    assert.equal(await impactValue(valueSelector(key)),String(start),'a tap leaves the sign intact');
    assert.equal(await impactColor(key),signColor(start),'color reflects the current sign');
    await hold(key);
    assert.equal(await impactValue(valueSelector(key)),String(-start),'a long hold reverses the sign once');
    assert.equal(await impactColor(key),signColor(-start),'reversing the sign updates the color');
   }
   await tap('#pulseSettingsDialog [data-cancel]');
   await swipe();
   for(const [key,start] of Object.entries(impacts)){
    assert.equal(await impactValue(valueSelector(key)),String(start),'Cancel restores the original sign');
    assert.equal(await impactColor(key),signColor(start),'Cancel restores the original color');
   }
   await page.locator(flipSelector('primeFibonacci')).press('Space');
   assert.equal(await impactValue(valueSelector('primeFibonacci')),'-3','keyboard access');
   await setImpact(valueSelector('primePrime'),0);
   await hold('primePrime');
   assert.equal(await impactValue(valueSelector('primePrime')),'0','zero stays zero');
   assert.equal(await impactColor('primePrime'),gold,'zero is gold');
   await tap('#pulseSettingsDialog [type=submit]');
   await page.reload();
   await page.waitForFunction(()=>window.spiralTest?.ready);
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());spiralTest.openPulse();});
   await openEngine();
   assert.equal(await impactValue(valueSelector('primeFibonacci')),'-3','the reversed sign persists after reload');
   await tap('[data-pulse-preset="fibonacciEcho"]');
   assert(await page.locator(flipSelector('primePrime')).isDisabled(),'irrelevant impacts are unavailable');
   await tap('[data-pulse-preset="interactions"]');
   assert.deepEqual(errors,[]);
   console.log('Pulse Impact long-press checks passed: '+config.lang);
   await context.close();
   continue;
  }
  if(process.env.PULSE_COMPLETE_PRESETS_ONLY==='1'){
   const slot=index=>`#pulseSettingsDialog [data-cycle-slot="${index}"]`;
   const template=index=>`[data-pulse-control-preset="${index}"]`;
   const save='#pulseSettingsDialog [type=submit]';
   const cancel='#pulseSettingsDialog [data-cancel]';
   const cooldown='#pulse-emission-cooldown';
   const funnel='[data-pulse-limit-emissions]';
   const triangle='[data-pulse-collision-spread]';
   const limitInput=page.locator('#pulse-emission-limit');
   const behavior=async()=>pulseSlotControls(await rules());

   await swipe();
   const row=page.locator('.pulse-control-presets button');
   assert.deepEqual(await row.allTextContents(),['264','64','23','IV']);
   const boxes=await row.evaluateAll(buttons=>buttons.map(button=>{
    const {top,width,height}=button.getBoundingClientRect();
    return {top,width,height};
   }));
   assert(boxes.every(({top,width,height})=>top===boxes[0].top&&Math.abs(width-boxes[0].width)<1&&height<44));
   await tap(template(1));
   const enabled = () => page.locator('.pulse-switch-row button[aria-checked="true"]').evaluateAll(buttons =>
    buttons.map(button => Object.keys(button.dataset).find(key => key.startsWith('pulse'))));
   assert.deepEqual(await enabled(),['pulseSinglePointCollisions','pulseAdvanceOnEmission']);
   assert.equal(await page.locator(cooldown).inputValue(),'60');
   assert.equal(await impactValue('[data-pulse-step="primeFibonacci"]'),'3');
   await tap(template(2));
   assert.deepEqual(await enabled(),['pulseSinglePointCollisions','pulseAdvanceOnEmission','pulseCollisionSpread','pulseColorRecovery','pulseLimitEmissions']);
   await swipe(funnel,'#pulseEmissionLimitDialog',1);
   assert.equal(await limitInput.inputValue(),'50');
   await limitInput.fill('57');
   await tap('#pulseEmissionLimitDialog [type=submit]');
   await tap(template(3));
   assert.deepEqual(await enabled(),['pulseSinglePointCollisions','pulseAdvanceOnEmission','pulseColorRecovery']);
   await swipe(funnel,'#pulseEmissionLimitDialog',1);
   assert.equal(await limitInput.inputValue(),'57');
   await limitInput.fill('117');
   await tap('#pulseEmissionLimitDialog [type=submit]');
   await swipe(triangle,'#pulseCollisionNeighborsDialog',1);
   await page.locator('#pulse-collision-neighbors-mode').selectOption('farthest');
   await tap('#pulseCollisionNeighborsDialog [type=submit]');
   await setRange(cooldown,32);
   await setImpact('[data-pulse-step="primeFibonacci"]',7);
   await tap(slot(1));
   assert.equal(await page.locator(cooldown).inputValue(),'32');
   await tap('[data-pulse-preset="fibonacciEcho"]');
   assert.equal(await page.locator(cooldown).inputValue(),'32');
   assert.match(await page.locator(funnel).getAttribute('title'),/117/);
   await tap(slot(0));
   assert.equal(await impactValue('[data-pulse-step="primeFibonacci"]'),'7');
   assert.equal(await page.locator(template(3)).getAttribute('aria-pressed'),'true');
   await page.locator('.pulse-control-group').screenshot({path:path.join(artifacts,'behavior-four-'+config.lang+'.png')});
   await tap(save);
   const shared=await behavior();
   assert.deepEqual(shared,{...pulseSlotControls(INITIAL_PULSE_RULES),...createPulseControlPresets().slots[3],
    emissionLimit:117,emissionCooldown:32,collisionNeighborMode:'farthest'});

   await tap('#btnPlayPauseLife');
   await page.waitForFunction(()=>spiralTest.state().gen>=3);
   for(const [source,key,value] of [['fibonacci','fibonacciFibonacci',5],['prime','primePrime',5],['both','primeFibonacci',7]]){
    await tap('#btnPulseSparks');
    assert((await state()).playing);
    const current=await rules();
    assert.equal(current.sourceMode,source);
    assert.equal(current[key],value);
    assert.deepEqual(pulseSlotControls(current),shared);
   }
   await tap('#btnPlayPauseLife');
   const recorded=await state();
   const checkpoint=await page.evaluate(()=>spiralTest.project().pulseSnapshot);
   assert(recorded.logs.some(line=>line.includes('"emissionCooldown":32')&&line.includes('"primePrime":5')));
   assert.deepEqual(await replay(page,recorded.logs.join('\n')),recorded.tiles);
   assert.deepEqual(await page.evaluate(()=>spiralTest.project().pulseSnapshot),checkpoint);

   await page.reload();await page.waitForFunction(()=>window.spiralTest?.ready);
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());spiralTest.setup({paletteSize:64});});
   await showPulse();await tap('#btnPulseSparks');
   assert.equal((await rules()).primeFibonacci,7);
   assert.deepEqual(await behavior(),shared);
   await swipe();assert.equal(await page.locator(template(3)).getAttribute('aria-pressed'),'true');
   await tap(template(2));
   assert.match(await page.locator(funnel).getAttribute('title'),/57/);
   await tap(template(3));
   assert.match(await page.locator(funnel).getAttribute('title'),/117/);
   await setRange(cooldown,41);await tap(cancel);
   assert.deepEqual(await behavior(),shared);
   await swipe();await tap(template(1));await tap(save);
   assert.deepEqual(await behavior(),{...shared,...createPulseControlPresets().slots[1]});
   await page.reload();await page.waitForFunction(()=>window.spiralTest?.ready);
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());spiralTest.setup({paletteSize:64});});
   await showPulse();await tap('#btnPulseSparks');await swipe();
   assert.equal(await page.locator(template(1)).getAttribute('aria-pressed'),'true');
   assert.equal((await rules()).primeFibonacci,7);
   await tap('#pulseSettingsDialog [data-reset]');await tap(save);
   assert.deepEqual(await behavior(),pulseSlotControls(INITIAL_PULSE_RULES));
   await swipe();
   await tap('#pulseSettingsDialog .cycle-reset-dot');
   await tap(template(2));
   await swipe(funnel,'#pulseEmissionLimitDialog',-1);
   assert.equal(await limitInput.inputValue(),'50');
   await tap('#pulseEmissionLimitDialog [data-cancel]');
   await tap(save);
   assert.equal((await behavior()).emissionLimit,50);
   assert.deepEqual(errors,[]);
   console.log(config.lang,touch?'touch':'mouse','264, 64, 23, IV, shared behavior, reload, reset and exact macro passed');
   await context.close();continue;
  }
  if(process.env.PULSE_SOURCES_ONLY==='1'){
   const sources=page.locator('[data-pulse-source]');
   const source=mode=>`[data-pulse-source="${mode}"]`;
   const save='#pulseSettingsDialog [type=submit]';
   await swipe();
   assert.deepEqual(await sources.evaluateAll(buttons=>buttons.map(button=>button.dataset.pulseSource)),['fibonacci','prime']);
   assert.equal(await sources.locator('svg').count(),0);
   assert.equal(await page.locator('[data-pulse-step]').count(),3);
   assert(await sources.evaluateAll(buttons=>buttons.every(button=>getComputedStyle(button).backgroundImage==='none')));
   const [fibonacci,prime]=await Promise.all([sources.nth(0).boundingBox(),sources.nth(1).boundingBox()]);
   assert.equal(fibonacci.y,prime.y,'both sources fit on one row');
   await page.locator('[data-sources]').screenshot({path:`${artifacts}/${config.lang}-sources.png`});
   await selectSources('prime');
   assert(await page.locator(source('prime')).isDisabled());
   await selectSources('fibonacci');
   assert(await page.locator(source('fibonacci')).isDisabled());
   await selectSources('both');
   assert.equal(await page.locator(source('fibonacci')).getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator(source('prime')).getAttribute('aria-pressed'),'true');
   await selectSources('prime');
   await tap(save);
   assert.equal((await rules()).sourceMode,'prime');
   for(let i=0;i<12;i++)await tap('#btnStepForward');
   const recorded=await state();
   const checkpoint=await page.evaluate(()=>spiralTest.project().pulseSnapshot);
   assert(checkpoint.state.front.length>0&&checkpoint.state.front.every(wave=>wave[3]===1));
   assert.deepEqual(await replay(page,recorded.logs.join('\n')),recorded.tiles);
   assert.deepEqual((await page.evaluate(()=>spiralTest.project().pulseSnapshot)),checkpoint);
   await page.reload();await page.waitForFunction(()=>window.spiralTest?.ready);
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());spiralTest.setup({paletteSize:264});});
   await showPulse();await tap('#btnPulseSparks');
   assert.equal((await rules()).sourceMode,'prime');
   assert.deepEqual(errors,[]);
   console.log(config.lang,'compact sources, selection, profile reload and exact macro passed on 264 colors');
   await context.close();continue;
  }
  if(process.env.PULSE_SQUARES_ONLY==='1'){
   const artwork=await page.evaluate(()=>spiralTest.project());
   artwork.pulseSnapshot={
    ...artwork.pulseSnapshot,cycleVersion:9,cycleIndex:3,
    rules:{...artwork.pulseSnapshot.rules,...PULSE_RECORDED_PRESETS.classic,collisionSpread:false,
     emissionJitter:false,advanceOnEmission:false,colorRecovery:false}
   };
   await page.evaluate(artwork=>spiralTest.restore(artwork),artwork);
   assert.equal((await rules()).sourceMode,'square');
   assert.equal(await page.locator('#btnPulseSparks [data-pulse-glyph]:visible').getAttribute('data-pulse-glyph'),'classic');
   await swipe();
   assert.equal(await page.locator('[data-pulse-source]').count(),2);
   assert.equal(await page.locator('[data-pulse-source="square"],[data-pulse-step="squareImpact"],[data-pulse-preset="classic"]').count(),0);
   await tap('#pulseSettingsDialog [data-cancel]');
   assert.equal((await rules()).sourceMode,'square','Cancel retains historical artwork rules');
   for(let i=0;i<12;i++)await tap('#btnStepForward');
   const recorded=await state();
   const checkpoint=await page.evaluate(()=>spiralTest.project().pulseSnapshot);
   assert(checkpoint.state.front.length>0&&checkpoint.state.front.every(wave=>wave[3]===4));
   const recipe=recorded.logs.join('\n').replaceAll(/"cycleVersion":10,"cycleIndex":0/g,'"cycleVersion":9,"cycleIndex":3');
   assert(recipe.includes('"sourceMode":"square"')&&recipe.includes('"cycleVersion":9'));
   assert.deepEqual(await replay(page,recipe),recorded.tiles);
   assert.deepEqual((await page.evaluate(()=>spiralTest.project().pulseSnapshot)).state,checkpoint.state);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({lang:config.lang,touch,legacySquares:true,macroRoundTrip:true}));
   await context.close();continue;
  }
  if(process.env.PULSE_LOTUS_ONLY==='1'){
   const lotus='[data-pulse-lotus-trails]';
   const button=page.locator(lotus);
   const save='#pulseSettingsDialog [type=submit]';
   const impact=impactIncrease('primeFibonacci');
   const cooldownPreset=index=>`[data-pulse-control-preset="${index}"]`;
   const step=()=>tap('#btnStepForward');
   await swipe();
   assert.equal(await button.getAttribute('aria-checked'),'false');
   assert(await impact.isEnabled());
   await tap(lotus);
   assert(await impact.isEnabled());
   await tap('#pulseSettingsDialog [data-cancel]');
   assert.equal((await rules()).fibonacciImpact,false);
   await swipe();
   await tap(cooldownPreset(1));await tap(save);
   for(let i=0;i<4;i++)await step();
   await swipe();
   assert.equal(await button.getAttribute('aria-checked'),'true');
   await tap(cooldownPreset(0));assert(await impact.isEnabled());
   await tap(cooldownPreset(1));assert(await impact.isEnabled());
   const group=page.locator('.pulse-control-group');
   assert(await group.evaluate(panel=>panel.scrollWidth<=panel.clientWidth+1));
   await group.screenshot({path:path.join(artifacts,`lotus-trails-${config.lang}.png`)});
   await setImpact('[data-pulse-step="primeFibonacci"]',8);
   await tap(save);
   assert.equal((await rules()).primeFibonacci,8);
   for(let i=0;i<10;i++)await step();
   const recorded=await state();
   assert(recorded.logs.some(line=>line.includes('"fibonacciImpact":true')&&line.includes('"emissionSeed":')&&
    line.includes('"lotusTrailVersion":'+LOTUS_TRAIL_VERSION)));
   assert.deepEqual(await replay(page,recorded.logs.join('\n')),recorded.tiles);
   await page.reload();await page.waitForFunction(()=>window.spiralTest?.ready);
   assert.equal((await rules()).fibonacciImpact,true);
   const saved=await page.evaluate(()=>spiralTest.settings().pulseControlPresets);
   assert.equal(saved.slots[1].fibonacciImpact,true);
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());spiralTest.setup();});
   await showPulse();await tap('#btnPulseSparks');await swipe();
   assert.equal(await button.getAttribute('aria-checked'),'true');
   await tap('#pulseSettingsDialog .cycle-reset-dot');
   assert.equal(await button.getAttribute('aria-checked'),'false');
   assert(await impact.isEnabled());
   await tap(save);
   await page.reload();await page.waitForFunction(()=>window.spiralTest?.ready);
   assert.equal((await rules()).fibonacciImpact,false);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({lang:config.lang,touch,lotusTrails:true,macroRoundTrip:true}));
   await context.close();continue;
  }
  if(process.env.PULSE_RESET_ONLY==='1'){
   const dot=page.locator('#pulseSettingsDialog .cycle-reset-dot');
   const dotSelector='#pulseSettingsDialog .cycle-reset-dot';
   const preset=index=>`[data-pulse-control-preset="${index}"]`;
   const cycle=index=>`[data-cycle-slot="${index}"]`;
   const cooldown='#pulse-emission-cooldown';
   const save='#pulseSettingsDialog [type=submit]';
   const cancel='#pulseSettingsDialog [data-cancel]';
   const funnel='[data-pulse-limit-emissions]';
   const profileSettings=()=>page.evaluate(()=>spiralTest.settings());
   const factorySlots=createPulseControlPresets().slots;
   const assertControls=async index=>{
    const {emissionCooldown,collisionNeighborMode,emissionLimit,...switches}=factorySlots[index];
    assert.equal(await page.locator(cooldown).inputValue(),String(emissionCooldown));
    for(const [key,value] of Object.entries(switches)){
     const attribute=key==='fibonacciImpact'?'lotus-trails':key.replace(/[A-Z]/g,letter=>'-'+letter.toLowerCase());
     assert.equal(await page.locator('[data-pulse-'+attribute+']').getAttribute('aria-checked'),String(value),key);
    }
    assert.equal(await page.locator(preset(index)).getAttribute('aria-pressed'),'true');
   };
   await swipe();
   const originalImpacts=[['primeFibonacci','3'],['fibonacciFibonacci','5'],['primePrime','5']];
   for(const [index,[key,impact]] of originalImpacts.entries()){
    await tap(cycle(index));
    assert.equal(await impactValue('[data-pulse-step="'+key+'"]'),impact);
   }
   await tap(cycle(2));
   assert.equal(await page.locator('[data-pulse-source="square"],[data-pulse-step="squareImpact"]').count(),0);
   assert.equal(await page.locator('[data-pulse-source="prime"]').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('[data-pulse-source="fibonacci"]').getAttribute('aria-pressed'),'false');
   await tap(cycle(0));
   const group=page.locator('#pulseSettingsDialog .pulse-control-group');
   assert.deepEqual(await group.getByRole('switch').evaluateAll(buttons=>buttons.map(button=>
    button.getAttributeNames().find(name=>name.startsWith('data-pulse-')))),[
     'data-pulse-single-point-collisions','data-pulse-advance-on-emission','data-pulse-collision-spread',
     'data-pulse-color-recovery','data-pulse-limit-emissions','data-pulse-lotus-trails','data-pulse-emission-jitter'
   ]);
   assert(await group.evaluate(panel=>{
    const dialog=panel.closest('dialog');
    const engine=panel.parentElement;
    const presets=engine.nextElementSibling;
    const bounds=engine.getBoundingClientRect();
    const title=panel.querySelector('h3');
    return panel.previousElementSibling.hasAttribute('data-collisions') &&
     presets.querySelector('[data-preset-section]') &&
     presets.nextElementSibling.matches('footer') &&
     getComputedStyle(engine).borderTopWidth==='1px' &&
     getComputedStyle(presets).borderTopWidth==='1px' &&
     panel.getAttribute('aria-labelledby')===title?.id && Boolean(title.textContent.trim()) &&
     panel.querySelectorAll('[role="switch"]').length===7 &&
     panel.querySelectorAll('[data-pulse-control-preset]').length===4 &&
     panel.querySelector('#pulse-emission-cooldown') &&
     dialog.scrollWidth<=dialog.clientWidth+1 &&
     [...engine.querySelectorAll('button,input')].every(control=>{
      const rect=control.getBoundingClientRect();
      return rect.left>=bounds.left && rect.right<=bounds.right;
     });
   }));
   const presetRows=await page.locator('[data-presets] [data-pulse-preset]').evaluateAll(buttons=>{
    const rows=new Map();
    for(const button of buttons) rows.set(button.offsetTop,(rows.get(button.offsetTop)??0)+1);
    return [...rows.values()];
   });
   assert.deepEqual(presetRows,[3,3],'named presets form two rows of three');
   assert.deepEqual(await page.locator('[data-presets] [data-pulse-preset]').allTextContents(),
    ['Together','Fibonacci','Prime','Jasmine','Core','Rift'],'preset names match in every language');
   assert.equal(await page.locator('[data-pulse-preset="undertow"],[data-pulse-preset="rendezvous"]').count(),0);
   await tap('[data-pulse-preset="counterpoint"]');
   assert.deepEqual(await page.locator('[data-pulse-step]:visible').evaluateAll(outputs=>
    outputs.map(output=>Number(output.value.replace('−','-')))),[-10,2,2],'Rift keeps its original Impact');
   await tap(dotSelector);
   await assertControls(0);
   assert(await dot.isDisabled(),'preset I is active by default');
   await tap(preset(2));await assertControls(2);
   await tap('#pulseSettingsDialog [data-reset]');await assertControls(0);
   await setRange(cooldown,23);
   await tap(funnel);
   await tap(dotSelector);
   await assertControls(0);
   assert(await dot.isDisabled());
   const settingsModal=page.locator('#pulseSettingsDialog');
   await settingsModal.evaluate(dialog=>{dialog.scrollTop=0;});
   await settingsModal.screenshot({path:path.join(artifacts,'control-presets-'+config.lang+'.png')});
   await tap(cancel);await swipe();
   assert.equal(await page.locator(cooldown).inputValue(),'60','Cancel discards the fallback selection and applied controls');
   await assertControls(0);
   await tap(preset(1));
   assert(await dot.isEnabled(),'applying template II edits shared behavior');
   await setRange(cooldown,27);
   assert(await dot.isEnabled(),'an upper preset edit enables the dot');
   await tap(dotSelector);
   assert.equal(await page.locator(cooldown).inputValue(),'60');
   await assertControls(0);
   assert(await dot.isDisabled());
   await tap(cycle(0));
   await tap('[data-pulse-preset="jasmineEcho"]');
   assert(await dot.isEnabled(),'a lower preset edit enables the dot');
   await tap(preset(1));
   await setRange(cooldown,27);
   await swipe(funnel,'#pulseEmissionLimitDialog');
   await page.locator('#pulse-emission-limit').fill('321');
   await tap('#pulseEmissionLimitDialog [type=submit]');
   await tap(save);
   await swipe();
   await swipe('[data-pulse-collision-spread]','#pulseCollisionNeighborsDialog',1);
   await page.locator('#pulse-collision-neighbors-mode').selectOption('farthest');
   await tap('#pulseCollisionNeighborsDialog [type=submit]');
   await tap(save);
   await page.evaluate(()=>document.getElementById('btnProfileSave').click());
   await swipe();
   await tap(dotSelector);
   assert(await dot.isDisabled());
   assert.equal(await page.locator(cycle(0)).getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('[data-pulse-preset="interactions"]').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator(cooldown).inputValue(),'60');
   assert.match(await page.locator(funnel).getAttribute('title'),/\b10\b/);
   await tap(cancel);
   assert.equal((await profileSettings()).cycles.pulseSparks.sources[0],'jasmineEcho');
   assert.equal((await profileSettings()).pulseControlPresets.slots[1].emissionCooldown,27);
   await swipe();
   await tap(dotSelector);await tap(save);
   await page.reload();await page.waitForFunction(()=>window.spiralTest?.ready);
   const settings=await profileSettings();
   assert.equal(settings.cycles.pulseSparks,undefined,'reset clears customized cycle slots and named presets');
   assert.equal(settings.pulseControlPresets.slots[1].emissionCooldown,60);
   assert.equal(settings.pulseControlPresets.index,0);
   assert.equal((await rules()).emissionLimit,null);
   assert.equal((await rules()).collisionNeighborMode,'all');
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());spiralTest.setup();});
   await showPulse();await tap('#btnPulseSparks');
   await page.evaluate(()=>spiralTest.openPulse());
   await openEngine();
   await assertControls(0);
   const triangle='[data-pulse-collision-spread]', neighborsDialog='#pulseCollisionNeighborsDialog';
   await tap(preset(1));
   await swipe(triangle,neighborsDialog);
   await page.locator('#pulse-collision-neighbors-mode').selectOption('farthest');
   await tap(neighborsDialog+' [type=submit]');
   await tap(preset(0));
   await swipe(triangle,neighborsDialog,1);
   assert.equal(await page.locator('#pulse-collision-neighbors-mode').inputValue(),'all');
   await tap(neighborsDialog+' [data-cancel]');
   for(let index=0;index<3;index++){
    await tap(preset(index));await assertControls(index);
   }
   await setRange(cooldown,37);
   await tap('#pulseSettingsDialog [data-reset]');
   await tap(save);
   await swipe();
   await assertControls(0);
   assert(await dot.isEnabled(),'footer reset preserves custom behavior templates');
   await tap(dotSelector);
   await assertControls(0);
   await tap(save);
   await page.reload();await page.waitForFunction(()=>window.spiralTest?.ready);
   const resetControls=(await profileSettings()).pulseControlPresets??createPulseControlPresets();
   assert.equal(resetControls.index,0);
   assert.deepEqual(resetControls.slots,factorySlots);
   assert.equal((await rules()).emissionCooldown,60);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({lang:config.lang,touch,resetPersisted:true}));
   await context.close();continue;
  }
  if(process.env.PULSE_JITTER_ONLY==='1'){
   const selector='[data-pulse-emission-jitter]';
   const toggle=page.locator(selector);
   const spreadSelector='[data-pulse-collision-spread]';
   const spread=page.locator(spreadSelector);
   const recoverySelector='[data-pulse-color-recovery]';
   const recovery=page.locator(recoverySelector);
   const advanceSelector='[data-pulse-advance-on-emission]';
   const advance=page.locator(advanceSelector);
   const limitSelector='[data-pulse-limit-emissions]';
   const limit=page.locator(limitSelector);
   const pointSelector='[data-pulse-single-point-collisions]';
   const point=page.locator(pointSelector);
   const limitDialog='#pulseEmissionLimitDialog';
   const limitInput=page.locator('#pulse-emission-limit');
   const openLimit=(direction=-1)=>swipe(limitSelector,limitDialog,direction);
   const neighborDialog='#pulseCollisionNeighborsDialog';
   const neighborMode=page.locator('#pulse-collision-neighbors-mode');
   const openNeighbors=(direction=-1)=>swipe(spreadSelector,neighborDialog,direction);
   const applyLimit=()=>tap(limitDialog+' [type=submit]');
   const cooldownSelector='#pulse-emission-cooldown';
   const cooldown=page.locator(cooldownSelector);
   const runtime=()=>page.evaluate(()=>spiralTest.project().pulseSnapshot.state);
   const save='#pulseSettingsDialog [type=submit]';
   const cancel='#pulseSettingsDialog [data-cancel]';
   const controlPreset=index=>`[data-pulse-control-preset="${index}"]`;
   await swipe();
   // Set the features this exercise needs independently of the factory presets.
   await tap('#pulseSettingsDialog [data-reset]');
   await tap('[data-pulse-preset="fibonacciEcho"]');
   for(const control of [selector,spreadSelector,recoverySelector,advanceSelector,pointSelector])await tap(control);
   await tap(save);
   await swipe();
   assert.deepEqual(await cooldown.evaluate(input=>[input.min,input.max,input.value]),['4','60','60']);
   assert.equal(await impactValue('[data-pulse-step="fibonacciFibonacci"]'),'5');
   if(config.lang==='en'){
    assert.equal(await page.locator('label[for="pulse-emission-cooldown"]').textContent(),'Cooldown');
    assert.equal(await page.locator('#pulseSettingsDialog [data-collisions] legend').textContent(),'Impact');
   }
   assert.equal(await limit.getAttribute('aria-checked'),'false');
   assert.equal(await limit.locator('svg').evaluate(icon=>getComputedStyle(icon).fill),'none');
   await openLimit();
   assert.equal(await limitInput.inputValue(),'10');
   await limitInput.fill('0');
   await applyLimit();
   assert(await page.locator(limitDialog).isVisible(),'zero cannot be applied');
   await limitInput.fill('125');
   await tap(limitDialog+' [data-cancel]');
   await openLimit(1);
   assert.equal(await limitInput.inputValue(),'10','Cancel discards the limit edit');
   await limitInput.fill('240');
   await applyLimit();
   assert.equal(await limit.getAttribute('aria-checked'),'false','the gesture does not toggle the funnel');
   assert.match(await limit.getAttribute('title'),/240/);
   assert.equal((await rules()).emissionLimit,null,'Apply changes only the parent draft');
   await tap(limitSelector);
   assert.equal(await limit.getAttribute('aria-checked'),'true');
   assert.notEqual(await limit.locator('svg').evaluate(icon=>getComputedStyle(icon).fill),'none');
   assert.equal((await rules()).limitEmissions,false,'the emission limit is a draft until Save');
   assert.equal(await recovery.getAttribute('aria-checked'),'true');
   const toolbar=page.locator('#pulseSettingsDialog [data-cycle-toolbar]');
   const switchRow=page.locator('#pulseSettingsDialog .pulse-switch-row');
   assert.equal(await toolbar.locator('[data-cycle-slot]').count(),4);
   assert.equal(await toolbar.locator('button').count(),5);
   assert(await toolbar.locator('button').last().evaluate(button=>button.classList.contains('cycle-reset-dot')));
   const expectedSwitches=[pointSelector,advanceSelector,spreadSelector,recoverySelector,limitSelector,'[data-pulse-lotus-trails]',selector];
   const switchButtons=switchRow.getByRole('switch');
   assert.equal(await switchButtons.count(),expectedSwitches.length);
   for (const [index,selector] of expectedSwitches.entries()){
    const button=switchButtons.nth(index);
    assert(await button.evaluate((element,selector)=>element.matches(selector),selector));
    const title=await button.getAttribute('title');
    assert(title?.length>15&&title!==await button.getAttribute('aria-label'),'each icon provides a short explanation');
    if(!touch)await button.hover();
   }
   assert(await switchRow.evaluate(row=>{
    const bounds=row.getBoundingClientRect();
    const previous=row.previousElementSibling.getBoundingClientRect();
    const next=row.nextElementSibling.getBoundingClientRect();
    return previous.bottom<=bounds.top&&bounds.bottom<=next.top&&row.nextElementSibling.matches('.pulse-cooldown');
   }),'section heading, switches and cooldown occupy three separate rows');
   assert.equal(await advance.getAttribute('aria-checked'),'true');
   await tap(advanceSelector);
   assert.equal(await advance.getAttribute('aria-checked'),'false');
   assert.equal((await rules()).advanceOnEmission,true,'emission advance is a draft until Save');
   const recoveryIcon = recovery.locator('svg');
   const recoveryStyles = await recoveryIcon.evaluate(icon=>{
    const style=getComputedStyle(icon), button=getComputedStyle(icon.closest('button'));
    return {stroke:style.stroke,color:button.color,iconBackground:style.backgroundColor,buttonBackground:button.backgroundColor,buttonBorder:button.borderTopWidth};
   });
   assert.equal(recoveryStyles.stroke,recoveryStyles.color,'the clock stroke uses the active switch color');
   assert.equal(recoveryStyles.iconBackground,'rgba(0, 0, 0, 0)');
   assert.equal(recoveryStyles.buttonBackground,'rgba(0, 0, 0, 0)');
   assert.equal(recoveryStyles.buttonBorder,'0px');
   await tap(recoverySelector);
   assert.equal(await recovery.getAttribute('aria-checked'),'false');
   assert.notEqual(await recoveryIcon.evaluate(icon=>getComputedStyle(icon).stroke),recoveryStyles.stroke);
   assert.equal((await rules()).colorRecovery,true,'recovery is a draft until Save');
   await setRange(cooldownSelector,32);
   assert.equal(await page.locator('output[for="pulse-emission-cooldown"]').textContent(),'32');
   assert.equal((await rules()).emissionCooldown,60,'cooldown is a draft until Save');
   assert.equal(await toggle.getAttribute('aria-checked'),'true');
   assert.equal(await spread.getAttribute('aria-checked'),'true');
   assert(await spread.evaluate(button=>button.previousElementSibling.hasAttribute('data-pulse-advance-on-emission')&&!!button.querySelector('svg path')));
   await tap(spreadSelector);
   assert.equal(await spread.getAttribute('aria-checked'),'false');
   assert.equal((await rules()).collisionSpread,true,'spread is a draft until Save');
   assert(await page.locator('#pulseSettingsDialog').evaluate(dialog=>dialog.scrollWidth<=dialog.clientWidth+1));
   await tap(selector);assert.equal(await toggle.getAttribute('aria-checked'),'false');
   assert.equal((await rules()).emissionJitter,true,'the switch is a draft until Save');
   await tap('[data-cycle-slot="0"]');
   await tap('[data-pulse-preset="jasmineEcho"]');
   await tap('#pulseSettingsDialog [data-reset]');
   for(const button of [toggle,spread])assert.equal(await button.getAttribute('aria-checked'),'false');
   for(const button of [advance,recovery])assert.equal(await button.getAttribute('aria-checked'),'true');
   assert.equal(await limit.getAttribute('aria-checked'),'false','reset turns the limit off');
   assert.match(await limit.getAttribute('title'),/\b10\b/);
   assert.equal(await cooldown.inputValue(),'60','default reset restores the cooldown');
   assert.equal(await page.locator('[data-pulse-preset="interactions"]').getAttribute('aria-pressed'),'true');
   assert(await page.locator('#pulseSettingsDialog .cycle-reset-dot').isDisabled(),'the footer restores factory slots without changing the templates');
   await tap(cancel);
   await swipe();assert.equal(await toggle.getAttribute('aria-checked'),'true');
   assert.equal(await cooldown.inputValue(),'60','Cancel discards the cooldown draft');
   assert.equal(await recovery.getAttribute('aria-checked'),'true','Cancel discards the recovery draft');
   assert.equal(await advance.getAttribute('aria-checked'),'true');
   assert.equal(await spread.getAttribute('aria-checked'),'true');
   await tap(cancel);

   await swipe();
   await openNeighbors();
   assert.equal(await neighborMode.inputValue(),'all');
   assert.deepEqual(await neighborMode.locator('option').evaluateAll(options=>options.map(option=>option.value)),['all','farthest']);
   await neighborMode.selectOption('farthest');
   await tap(neighborDialog+' [data-cancel]');
   await openNeighbors(1);
   assert.equal(await neighborMode.inputValue(),'all','Cancel discards the neighbor edit');
   await neighborMode.selectOption('farthest');
   await tap(neighborDialog+' [type=submit]');
   assert.equal((await rules()).collisionNeighborMode,'all','Apply updates the settings draft');
   assert.equal(await spread.getAttribute('aria-checked'),'true','the swipe does not toggle the triangle');
   await tap(save);

   await swipe();await openNeighbors();
   assert.equal(await neighborMode.inputValue(),'farthest','the triangle displays the saved choice');
   await tap(neighborDialog+' [data-cancel]');await tap(cancel);

   await tap('#btnPlayPauseLife');
   await page.waitForFunction(()=>spiralTest.state().gen>=3);
   await swipe();await tap('[data-pulse-preset="interactions"]');
   assert.equal(await point.getAttribute('aria-checked'),'true');
   assert.equal((await rules()).singlePointCollisions,false,'the new toggle remains a draft until Save');
   for(const control of [spreadSelector,limitSelector])await tap(control);
   await setRange(cooldownSelector,47);
   await openLimit();await limitInput.fill('240');await applyLimit();
   await openNeighbors();await neighborMode.selectOption('farthest');
   await tap(neighborDialog+' [type=submit]');
   await tap(save);
   assert.equal((await rules()).emissionJitter,false);
   assert.equal((await rules()).collisionSpread,true);
   assert.equal((await rules()).emissionCooldown,47);
   assert.equal((await rules()).limitEmissions,true);
   assert.equal((await rules()).emissionLimit,240);
   assert.equal((await rules()).singlePointCollisions,true);
   assert((await state()).playing,'spread Save keeps playback running');
   const seed=(await runtime()).emissionSeed;
   assert(Number.isInteger(seed),'the farthest-color mode has a seed even with timing variation off');
   await swipe();await tap(selector);await tap(save);
   await tap('#btnPulseSparks');
   assert.equal((await rules()).emissionJitter,false);
   assert.equal((await rules()).collisionSpread,false);
   assert.equal((await rules()).emissionCooldown,60);
   assert.equal((await rules()).limitEmissions,false);
   assert.equal((await rules()).singlePointCollisions,true);
   assert.equal((await runtime()).emissionSeed,seed,'cycling retains the running seed');
   assert.equal((await rules()).collisionNeighborMode,'all');
   await swipe();
   for(const control of [selector,spreadSelector,limitSelector,recoverySelector,advanceSelector])await tap(control);
   await setRange(cooldownSelector,47);
   await openLimit();await limitInput.fill('240');await applyLimit();
   await tap(save);
   await swipe();await openNeighbors();
   await neighborMode.selectOption('farthest');
   await tap(neighborDialog+' [type=submit]');
   await tap(save);
   assert.equal((await rules()).collisionNeighborMode,'farthest');

   await tap('#btnDark');
   await page.waitForFunction(()=>spiralTest.state().logs.some(line=>line.includes(' GO_DARK -> pulse-seed:')));
   const resetSeed=(await runtime()).emissionSeed;
   assert.notEqual(resetSeed,seed);
   const generation=(await state()).gen;
   await page.waitForFunction(gen=>spiralTest.state().gen>gen+6,generation);
   await tap('#btnPlayPauseLife');
   const final=await state(),finalRuntime=await runtime();
   assert(finalRuntime.emissionCooldowns?.some(value=>value>4),'the recording contains pending cooldowns');
   await tap('#btnUndo');
   assert.equal((await rules()).emissionJitter,true,'Undo retains the active timing preference');
   assert.equal((await rules()).collisionSpread,true,'Undo retains the active spread preference');
   assert.equal((await rules()).advanceOnEmission,true,'Undo retains emission advance');
   await tap('#btnRedo');
   assert.deepEqual((await state()).tiles,final.tiles);
   assert.deepEqual(await runtime(),finalRuntime,'Redo restores the recorded seed with the artwork');
   assert.deepEqual(await replay(page,final.logs.join('\n')),final.tiles,'seeded live rules and Go Dark replay exactly');
   assert.deepEqual(await runtime(),finalRuntime);

   const recordedRules=await rules();
   await swipe();await tap(selector);await tap(spreadSelector);await tap(recoverySelector);await tap(advanceSelector);await tap(save);
   assert.deepEqual(await rules(),{...recordedRules,emissionJitter:false,collisionSpread:false,colorRecovery:false,advanceOnEmission:false});
   assert.equal((await rules()).collisionNeighborMode,'farthest');
   await tap('#btnPulseSparks');
   assert.equal((await rules()).emissionJitter,false,'cycling preserves the off preference');
   assert.equal((await rules()).collisionSpread,false,'cycling keeps spread off');
   await page.reload();await page.waitForFunction(()=>window.spiralTest?.ready);
   assert.deepEqual(await rules(),{...INITIAL_PULSE_RULES,...PULSE_PRESETS.fibonacciEcho,singlePointCollisions:true,collisionSpread:false,colorRecovery:false,limitEmissions:true,
    emissionCooldown:47,emissionLimit:240,collisionNeighborMode:'farthest'},
    'Save and Close persists the complete edited slot');
   assert(!Object.hasOwn((await page.evaluate(()=>spiralTest.settings())).rules.pulseSparks,'emissionSeed'));
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());spiralTest.setup();});
   await showPulse();
   await tap('#btnPulseSparks');
   await swipe();await tap('#pulseSettingsDialog [data-reset]');
   for(const button of [toggle,spread])assert.equal(await button.getAttribute('aria-checked'),'false');
   for(const button of [advance,recovery])assert.equal(await button.getAttribute('aria-checked'),'true');
   assert.equal(await limit.getAttribute('aria-checked'),'false');
   assert.equal((await rules()).limitEmissions,true,'the reset is a draft until Save');
   assert.equal(await point.getAttribute('aria-checked'),'true','reset restores the Together collision mode');
   assert.equal((await rules()).advanceOnEmission,true,'reset is a draft until Save');
   await tap(save);
   for(const key of ['emissionJitter','collisionSpread','colorRecovery','advanceOnEmission']){
    assert.equal((await rules())[key],INITIAL_PULSE_RULES[key]);
   }
   await page.reload();await page.waitForFunction(()=>window.spiralTest?.ready);
   assert.deepEqual(await rules(),INITIAL_PULSE_RULES,'the committed reset restores every factory slot control');
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());spiralTest.setup();});
   await showPulse();await tap('#btnPulseSparks');await swipe();
   assert.equal(await page.locator('[data-pulse-control-preset]').count(),3);
   const olderArtwork=await page.evaluate(()=>spiralTest.project());
   await tap('[data-pulse-preset="primeOrbit"]');
   await setImpact('[data-pulse-step="primePrime"]',7);
   await openLimit();await limitInput.fill('321');await applyLimit();
   await tap(controlPreset(1));
   assert.equal(await cooldown.inputValue(),'60');
   for(const button of [toggle,limit,recovery,advance,spread])assert.equal(await button.getAttribute('aria-checked'),'false');
   assert.equal(await point.getAttribute('aria-checked'),'true');
   assert.equal(await page.locator('[data-pulse-lotus-trails]').getAttribute('aria-checked'),'true');
   await tap(pointSelector);await setRange(cooldownSelector,27);
   await tap(controlPreset(2));
   for(const button of [spread,advance,recovery])assert.equal(await button.getAttribute('aria-checked'),'true');
   for(const button of [toggle,limit])assert.equal(await button.getAttribute('aria-checked'),'false');
   assert.equal(await point.getAttribute('aria-checked'),'false');
   assert.equal(await cooldown.inputValue(),'60');
   await tap(controlPreset(0));
   assert.equal(await point.getAttribute('aria-checked'),'true');
   for(const button of [toggle,limit,spread])assert.equal(await button.getAttribute('aria-checked'),'false');
   for(const button of [advance,recovery])assert.equal(await button.getAttribute('aria-checked'),'true');
   assert.equal(await cooldown.inputValue(),'60');
   await tap(controlPreset(1));
   assert.equal(await point.getAttribute('aria-checked'),'false');
   assert.equal(await cooldown.inputValue(),'27');
   assert.match(await limit.getAttribute('title'),/321/,'the numeric funnel target is shared across control presets');
   assert.equal(await page.locator('[data-pulse-source="prime"]').getAttribute('aria-pressed'),'true');
   assert.equal(await impactValue('[data-pulse-step="primePrime"]'),'7');
   await tap(save);
   assert.equal((await rules()).emissionCooldown,27);
   await page.reload();await page.waitForFunction(()=>window.spiralTest?.ready);
   const savedControlPresets=await page.evaluate(()=>spiralTest.settings().pulseControlPresets);
   assert.equal(savedControlPresets.index,1);
   assert.equal(savedControlPresets.slots[1].emissionCooldown,27);
   assert.equal(savedControlPresets.slots[2].limitEmissions,false);
   assert.equal((await rules()).emissionCooldown,27,'the selected slot restores even its cooldown');
   assert.equal((await rules()).emissionLimit,321);
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());spiralTest.setup();});
   await showPulse();await tap('#btnPulseSparks');
   await page.evaluate(artwork=>spiralTest.restore(artwork),olderArtwork);
   await swipe();
   assert.equal(await page.locator('[data-pulse-control-preset][aria-pressed="true"]').count(),0);
   assert.equal(await cooldown.inputValue(),'60','the modal displays the artwork rules');
   await setRange(cooldownSelector,19);
   await tap(save);
   const detached=await page.evaluate(()=>spiralTest.settings().pulseControlPresets);
   assert.equal(detached.index,null);
   assert.deepEqual(detached.slots,savedControlPresets.slots,'editing the loaded artwork leaves personal templates intact');
   await swipe();await tap(controlPreset(1));
   assert.equal(await cooldown.inputValue(),'27','selecting the saved slot loads its own rules again');
   await tap('#pulseSettingsDialog [data-reset]');await tap(save);
   assert.equal((await rules()).singlePointCollisions,true);

   if (config.lang==='en') {
    await page.evaluate(()=>{
     document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
     spiralTest.setup({size:249,uniform:true});
    });
    await showPulse();
    await tap('#btnPulseSparks');
    await swipe();await openLimit();await limitInput.fill('240');await applyLimit();await tap(limitSelector);await tap(save);
    await tap('#btnStepForward');
    const limitedRuntime=await runtime();
    assert.equal(limitedRuntime.n,249);
    assert(limitedRuntime.front.length>=170&&limitedRuntime.front.length<=320,
     'the emission limit engages when a large uniform board offers thousands of candidates');
    await tap('#btnStepForward');await tap('#btnStepForward');
    const afterImpacts=await state(), impactRuntime=await runtime();
    assert(impactRuntime.collisionPairs?.length,'the browser run retains active collision pairs');
    assert.deepEqual(await replay(page,afterImpacts.logs.join('\n')),afterImpacts.tiles);
    assert.deepEqual(await runtime(),impactRuntime,'the macro reproduces both selected sources and single-point impacts');
    for (const enabled of [false,true]){
     await swipe();
     await tap(limitSelector);
     assert.equal(await limit.getAttribute('aria-checked'),String(enabled));
     assert.equal(await limit.locator('svg').evaluate(icon=>getComputedStyle(icon).fill==='none'),!enabled);
     await tap(save);
     assert.equal((await rules()).limitEmissions,enabled);
     await tap('#btnDark');
     await page.waitForFunction(()=>!spiralTest.state().animating&&spiralTest.state().tiles.every(([rank])=>rank===0));
     await tap('#btnStepForward');
     const {front}=await runtime();
     assert(enabled ? front.length>=170&&front.length<=320 : front.length>7000,
      'the visible switch state matches the actual engine after toggling repeatedly');
    }
   }
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({lang:config.lang,touch,emissionJitter:true,collisionSpread:true}));
   await context.close();continue;
  }
  assert.equal((await rules()).emissionInterval,8);
  assert.equal((await rules()).showPulses,false);
  await swipe();
  assert.equal(await page.locator('#pulse-emission-cooldown').inputValue(),'60');
  await tap('[data-pulse-control-preset="0"]');
  await tap('#pulseSettingsDialog [type="submit"]');
  await swipe();
  const cycleReset=page.locator('#pulseSettingsDialog .cycle-reset-dot');
  const resetColor=()=>cycleReset.evaluate(element=>getComputedStyle(element,'::before').backgroundColor);
  assert(await cycleReset.isDisabled(),'factory assignments disable the cycle reset');
  const disabledResetColor=await resetColor();
  await setImpact('[data-pulse-step="primeFibonacci"]',4);
  assert(await cycleReset.isEnabled(),'manual changes enable the cycle reset');
  assert.notEqual(await resetColor(),disabledResetColor);
  await setImpact('[data-pulse-step="primeFibonacci"]',3);
  assert(await cycleReset.isDisabled(),'restoring factory values disables the cycle reset');
  assert.equal(await page.locator('#pulseSettingsDialog [data-show-pulses], #pulseSettingsDialog #pulseShowPulsesToggle').count(),0);
  assert.equal(await page.locator('[data-pulse-preset="interactions"]').getAttribute('aria-pressed'),'true','Together is selected on first open');
  await tap('[data-pulse-preset="jasmineEcho"]');
  assert(await cycleReset.isEnabled(),'assigning another preset enables the cycle reset');
  assert.equal(await page.locator('#pulseSettingsDialog [data-pulse-step]:visible').count(),3);
  assert.equal(await page.locator('#pulse-emission-cooldown').inputValue(),'60');
  await setImpact('[data-pulse-step="primeFibonacci"]',3);
  const primeFibonacciRow='.pulse-step-row:has([data-pulse-step="primeFibonacci"])';
  assert.equal(await page.locator('#pulseSettingsDialog [data-collisions] input').count(),0,'Impact uses buttons only');
  assert.equal(await page.locator('#pulseSettingsDialog input[type=range]').count(),1,'Cooldown keeps its slider');
  await tap(primeFibonacciRow+' [data-decrease]');
  assert.equal(await page.locator(primeFibonacciRow+' output').textContent(),'+2');
  await tap(primeFibonacciRow+' [data-increase]');
  assert.equal(await page.locator(primeFibonacciRow+' output').textContent(),'+3');
  await setImpact('[data-pulse-step="primeFibonacci"]',0);
  await tap(primeFibonacciRow+' [data-decrease]');
  assert.equal(await page.locator(primeFibonacciRow+' output').textContent(),'−1');
  await setImpact('[data-pulse-step="primeFibonacci"]',132);
  assert(await page.locator(primeFibonacciRow+' [data-increase]').isDisabled());
  await setImpact('[data-pulse-step="primeFibonacci"]',-132);
  assert(await page.locator(primeFibonacciRow+' [data-decrease]').isDisabled());
  await tap('#pulseSettingsDialog [data-cancel]');
  await swipe();
  assert(await cycleReset.isDisabled(),'Cancel leaves the saved factory assignments intact');
  assert.equal(await page.locator(primeFibonacciRow+' output').textContent(),'+3','Cancel restores Together');
  const glyphsCentered=await page.locator('#pulseSettingsDialog [data-cycle-slot]').evaluateAll(buttons=>buttons.every(button=>{
   const bounds=button.getBoundingClientRect(),icon=button.querySelector('svg').getBoundingClientRect();
   return Math.abs((bounds.left+bounds.right)-(icon.left+icon.right))<1 &&
      Math.abs((bounds.top+bounds.bottom)-(icon.top+icon.bottom))<1 &&
      getComputedStyle(button).padding==='0px';
  }));
  assert(glyphsCentered,'cycle icons are centered and use shared toolbar padding');
  const presetOrder=await page.locator('[data-pulse-preset]').evaluateAll(buttons=>buttons.map(button=>button.dataset.pulsePreset));
  assert.deepEqual(presetOrder,['interactions','fibonacciEcho','primeOrbit','jasmineEcho','crosscurrent','counterpoint']);
  assert(await page.locator('#pulseSettingsDialog form').evaluate(form=>{
   const sections=['header','[data-cycle-toolbar]','[data-simulation-settings-help]','.pulse-presets-panel','.pulse-engine-panel','footer'];
   const engineSections=['[data-sources]','[data-collisions]','.pulse-control-group'];
   const engine=form.querySelector('.pulse-engine-fields');
   return form.children.length===sections.length&&sections.every((selector,index)=>form.children[index].matches(selector))&&
    engine.children.length===engineSections.length&&engineSections.every((selector,index)=>engine.children[index].matches(selector));
  }),'dialog sections appear in their visual and keyboard order');
  assert.deepEqual(presetOrder.slice(0,3),PULSE_PRESET_CYCLE);
  assert.deepEqual(await page.locator('[data-pulse-source]').evaluateAll(buttons=>buttons.map(button=>button.children.length)),[0,0],'source buttons show only their text labels');
  assert.equal(await page.locator('[data-collisions] [data-steps-hint]').count(),0);
  const stepperStyles=await page.locator('[data-steps] button:visible').evaluateAll(buttons=>buttons.every(button=>{
   const style=getComputedStyle(button);
   return style.borderStyle==='none'&&style.backgroundColor==='rgba(0, 0, 0, 0)'&&button.offsetWidth>=44&&button.offsetHeight>=44;
  }));
  assert(stepperStyles,'bare symbols keep a 44px hit target');
  await tap('[data-pulse-preset="fibonacciEcho"]');await tap('#pulseSettingsDialog [data-reset]');
  assert.equal(await page.locator('[data-pulse-preset="interactions"]').getAttribute('aria-pressed'),'true','Reset restores Together');
  const slot=index=>'#pulseSettingsDialog [data-cycle-slot="'+index+'"]';
  const displayNames={primeOrbit:'Prime',fibonacciEcho:'Fibonacci',jasmineEcho:'Jasmine',crosscurrent:'Core'};
  for(const [id,name] of Object.entries(displayNames)) {
   assert.equal(await page.locator('[data-pulse-preset="'+id+'"]').textContent(),name);
  }
  if(config.lang==='en') {
   assert.equal(await page.locator('#pulseSettingsDialog [data-sources] legend').textContent(),'Sources');
   assert.equal(await page.locator('#pulseSettingsDialog [data-collisions] legend').textContent(),'Impact');
   assert.equal(await page.locator('label[for="pulse-emission-cooldown"]').textContent(),'Cooldown');
  }
  assert.equal(await page.locator('#pulseSettingsDialog [data-cycle-slot]').count(),3);
  for(const [index,mode] of PULSE_PRESET_CYCLE.entries()) {
   assert.equal(await page.locator(slot(index)+' .earth-pulse-glyph:visible').count(),1,mode);
   assert.equal(await page.locator(slot(index)+' [data-pulse-star]:visible').count(),index,mode);
  }
  const draftStep=()=>impactValue('[data-pulse-step="primeFibonacci"]');
  await tap('[data-pulse-control-preset="0"]');
  await tap(slot(2));assert(await cycleReset.isDisabled(),'selecting a different slot leaves reset disabled');
  await tap('[data-pulse-preset="jasmineEcho"]');
  await tap(slot(0));assert.equal(await draftStep(),'3','unmodified first slot');
  await tap(slot(2));assert.equal(await impactValue('[data-pulse-step="fibonacciFibonacci"]'),'23','preset stays in its draft slot');
  await setImpact('[data-pulse-step="primeFibonacci"]',17);
  await tap(slot(0));assert.equal(await draftStep(),'3','Together occupies the first slot');
  await tap(slot(2));assert.equal(await draftStep(),'17','manual edit stays in its draft slot');
  await tap('#pulseSettingsDialog [data-cancel]');await swipe();
  assert.equal(await page.locator(slot(0)).getAttribute('aria-pressed'),'true','Cancel discards selected slot');
  await tap(slot(2));assert.equal(await impactValue('[data-pulse-step="primePrime"]'),'5','Cancel discards assignment');
  await tap('[data-pulse-preset="jasmineEcho"]');await tap('#pulseSettingsDialog [type="submit"]');
  assert.equal((await rules()).fibonacciFibonacci,23);
  await tap('#btnPulseSparks');assert.equal((await state()).armed,null);
  await tap('#btnPulseSparks');assert.equal((await rules()).sourceMode,'both','restart uses Together');
  await tap('#btnPulseSparks');assert.equal((await rules()).sourceMode,'fibonacci');
  await tap('#btnPulseSparks');assert.equal((await rules()).fibonacciFibonacci,23,'toolbar runs the reassigned preset in the third slot');
  await swipe();assert.equal(await page.locator(slot(2)).getAttribute('aria-pressed'),'true','Save keeps selected slot');
  assert(await cycleReset.isEnabled(),'a saved custom assignment enables cycle reset on reopen');
  await tap('#pulseSettingsDialog .cycle-reset-dot');
  assert(await cycleReset.isDisabled(),'resetting all slots disables the dot immediately');
  assert.equal(await resetColor(),disabledResetColor);
  assert.equal(await page.locator(slot(2)).getAttribute('aria-pressed'),'true','cycle reset preserves position');
  assert.equal(await impactValue('[data-pulse-step="primePrime"]'),'5','cycle reset restores assignment');
  await tap(slot(0));await tap('#pulseSettingsDialog [type="submit"]');await swipe();
  await tap('#pulseSettingsDialog [data-cancel]');
  assert.equal((await rules()).emissionInterval,8);
  await swipe();
  assert.equal(await page.locator('[data-pulse-source]').count(),2);assert.equal(await page.locator('[data-pulse-step="mixed"]').count(),0);
  for(const [id,preset] of Object.entries(PULSE_PRESETS)){
   const beforePreset=await rules();
   delete beforePreset.squareImpact;
   await tap('[data-pulse-preset="'+id+'"]');
   assert.deepEqual(await page.locator('[data-pulse-step]:visible').evaluateAll(inputs=>inputs.map(i=>Number(i.value.replace('−','-')))),[preset.primeFibonacci,preset.fibonacciFibonacci,preset.primePrime],id+' displayed values');
   for(const family of ['prime','fibonacci']){
    assert.equal(await page.locator('[data-pulse-source="'+family+'"]').getAttribute('aria-pressed'),
     String(Boolean(PULSE_SOURCE_MASKS[preset.sourceMode]&PULSE_SOURCE_MASKS[family])));
   }
   for(const [key,mask] of [['primeFibonacci',3],['fibonacciFibonacci',2],['primePrime',1]]){
    assert.equal(await impactIncrease(key).isDisabled(),(PULSE_SOURCE_MASKS[preset.sourceMode]&mask)!==mask,'only relevant collision rules are editable');
   }
   await tap('#pulseSettingsDialog [type="submit"]');assert.deepEqual(await rules(),{...beforePreset,...preset,...pulseSlotControls(beforePreset)},'preset loads its factory Sources and Impact');await swipe();
  }
  await tap('#pulseSettingsDialog [data-cancel]');await swipe();
  await selectSources('prime');assert(await page.locator('[data-pulse-source="prime"]').isDisabled());await (touch?page.locator('[data-pulse-source="prime"]').tap({force:true}):page.locator('[data-pulse-source="prime"]').click({force:true}));assert.equal(await page.locator('[data-pulse-source="prime"]').getAttribute('aria-pressed'),'true','cannot deselect last family');
  await selectSources('both');assert.equal(await page.locator('[data-pulse-source="prime"]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('[data-pulse-source="fibonacci"]').getAttribute('aria-pressed'),'true');
  await tap('[data-pulse-preset="interactions"]');
  await setImpact('[data-pulse-step="primeFibonacci"]',-7);await setImpact('[data-pulse-step="fibonacciFibonacci"]',8);
  await selectSources('prime');assert(await impactIncrease('primeFibonacci').isDisabled());assert(await impactIncrease('fibonacciFibonacci').isDisabled());assert(await impactIncrease('primePrime').isEnabled());
  assert(Number(await page.locator('[data-pulse-step="primeFibonacci"]').evaluate(input=>getComputedStyle(input.closest('.pulse-step-row')).opacity))<.6,'irrelevant row is dimmed');
  assert(await page.locator(primeFibonacciRow+' [data-decrease]').isDisabled());assert(await page.locator(primeFibonacciRow+' [data-increase]').isDisabled());
  await tap('#pulseSettingsDialog [type="submit"]');await swipe();assert.equal(await impactValue('[data-pulse-step="primeFibonacci"]'),'-7');assert.equal(await impactValue('[data-pulse-step="fibonacciFibonacci"]'),'8');assert(await impactIncrease('primeFibonacci').isDisabled());
  await selectSources('fibonacci');assert(await impactIncrease('primePrime').isDisabled());assert(await impactIncrease('fibonacciFibonacci').isEnabled());
  await selectSources('both');
  for(const key of ['primeFibonacci','fibonacciFibonacci','primePrime'])assert(await impactIncrease(key).isEnabled());
  assert.equal(await impactValue('[data-pulse-step="primeFibonacci"]'),'-7');
  assert.equal(await impactValue('[data-pulse-step="fibonacciFibonacci"]'),'8');
  await tap('[data-pulse-preset="fibonacciEcho"]');await tap('#pulseSettingsDialog [type="submit"]');
  await swipe();await tap('[data-pulse-preset="interactions"]');assert.equal((await rules()).showPulses,false,'preset leaves signal markers off');
  assert.equal(await page.locator('[data-pulse-source="prime"]').getAttribute('aria-pressed'),'true','the named preset restores its edited sources');
  assert.equal(await page.locator('[data-pulse-source="fibonacci"]').getAttribute('aria-pressed'),'true');
  assert.equal(await impactValue('[data-pulse-step="primeFibonacci"]'),'-7');
  assert.equal(await impactValue('[data-pulse-step="fibonacciFibonacci"]'),'8');
  assert.equal(await page.locator('#pulseSettingsDialog [data-offset]').count(),0);
  await tap('#pulseSettingsDialog [data-cancel]');
  assert.equal((await rules()).primeFibonacci,PULSE_PRESETS.fibonacciEcho.primeFibonacci,'Cancel discards draft');
  await swipe();await tap('[data-pulse-preset="interactions"]');
  await selectSources('both');
  await setImpact('[data-pulse-step="primeFibonacci"]',3);
  await setImpact('[data-pulse-step="fibonacciFibonacci"]',2);
  // Isolate the collision Impact from the optional color changes on emission and recovery.
  await tap('[data-pulse-control-preset="1"]');
  await tap('[data-pulse-lotus-trails]');
  await tap('[data-pulse-single-point-collisions]');
  await tap('#pulseSettingsDialog [type="submit"]');
  assert.equal((await rules()).primeFibonacci,3);
  const checkpoint=await page.evaluate(()=>spiralTest.project()),initial=(await state()).tiles;
  await tap('#btnStepForward');const one=(await state()).tiles;assert.deepEqual(one,initial);
  await tap('#btnStepForward');const two=(await state()).tiles;assert.notDeepEqual(two,one);
  const changed=two.flatMap((tile,i)=>tile[0]===one[i][0]?[]:[(tile[0]-one[i][0]+23)%23]);
  assert(changed.every(step=>[3,2,1].includes(step)));assert(changed.some(step=>step>1),'typed collision advances');
  await swipe();await setImpact('[data-pulse-step="primePrime"]',9);await tap('#pulseSettingsDialog [type="submit"]');
  assert.equal((await rules()).primePrime,9);assert.equal((await rules()).emissionInterval,8);const runtime=(await page.evaluate(()=>spiralTest.project())).pulseSnapshot.state;
  await tap('#btnUndo');assert.deepEqual((await state()).tiles,one);assert.equal((await rules()).primePrime,9,'Undo keeps preferences');
  await tap('#btnRedo');assert.deepEqual((await state()).tiles,two);assert.equal((await rules()).primePrime,9);
  assert.deepEqual((await page.evaluate(()=>spiralTest.project())).pulseSnapshot.state,runtime);
  await page.evaluate(()=>spiralTest.sort('reversed'));await tap('#btnStepForward');await tap('#btnStepForward');
  const final=(await state()).tiles,recorded=await page.evaluate(()=>spiralTest.project()),recipe=(await state()).logs.join('\n');
  assert(recipe.includes('Armed: pulseSparks'));assert(!Object.hasOwn((await page.evaluate(()=>spiralTest.settings())).rules.pulseSparks,'state'));
  assert.deepEqual(await replay(page,recipe),final,'typed settings, sort and history replay');
  assert.deepEqual((await page.evaluate(()=>spiralTest.project())).pulseSnapshot,recorded.pulseSnapshot,'exact runtime and rules');
  assert.equal((await rules()).primePrime,9,'replay does not replace preferences');assert.equal((await rules()).emissionInterval,8);
  await page.evaluate(snapshot=>spiralTest.restore(snapshot),checkpoint);assert.equal((await rules()).primePrime,1,'explicit load restores recorded preferences');assert.equal((await rules()).emissionInterval,8);
  await tap('#btnStepForward');assert.deepEqual((await state()).tiles,one);
  await tap('#btnPlayPauseLife');await page.waitForFunction(()=>spiralTest.state().gen>=8);
  await swipe();await tap('[data-pulse-preset="fibonacciEcho"]');await tap('#pulseSettingsDialog [type="submit"]');assert((await state()).playing,'live Save does not pause');
  await tap('#btnPlayPauseLife');await page.evaluate(()=>spiralTest.dark());assert.equal((await page.evaluate(()=>spiralTest.project())).pulseSnapshot.state.frame,0);
  await swipe();await tap('[data-pulse-preset="interactions"]');await tap('#pulseSettingsDialog [type="submit"]');
  assert.equal((await rules()).primeFibonacci,3,'preset committed before profile save');
  await page.evaluate(()=>document.getElementById('btnProfileSave').click());
  await page.evaluate(()=>document.querySelectorAll('[data-profile-choice]')[1].click());assert.deepEqual(await rules(),INITIAL_PULSE_RULES,'other profile starts with Together');
  await page.evaluate(()=>document.querySelectorAll('[data-profile-choice]')[0].click());assert.equal((await rules()).primeFibonacci,3,'profile retains custom rules');assert.equal((await rules()).offsetMode,'accumulate');
  await page.reload();await page.waitForFunction(()=>window.spiralTest?.ready);assert.equal((await rules()).primeFibonacci,3,'reopen retains saved profile rules');assert.equal((await rules()).emissionInterval,8);assert.equal((await rules()).showPulses,false);
  await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close()));await page.evaluate(()=>spiralTest.setup());
  for(let i=0;i<3&&!await page.locator('#btnPulseSparks').isVisible();i++){await tap('#btnEvolutionDrawerInternal');await page.waitForTimeout(350);}
  await tap('#btnPulseSparks');await swipe();await page.waitForTimeout(350);const fields=await page.locator('[data-steps] output:visible').evaluateAll(outputs=>outputs.map(output=>output.getBoundingClientRect().left));assert(Math.max(...fields)-Math.min(...fields)<2,'numeric controls align in one column');assert(await page.locator('#pulseSettingsDialog').evaluate(dialog=>dialog.scrollWidth<=dialog.clientWidth+1),'no horizontal overflow');await page.screenshot({path:path.join(artifacts,config.lang+'-standalone-settings.png')});await tap('#pulseSettingsDialog [data-cancel]');

  for(const mode of ['prime','fibonacci','both']) {
   await page.evaluate(()=>spiralTest.setup());
   for(let i=0;i<3&&!await page.locator('#btnPulseSparks').isVisible();i++){await tap('#btnEvolutionDrawerInternal');await page.waitForTimeout(350);}
   await tap('#btnPulseSparks');await swipe();await tap('[data-pulse-preset="interactions"]');
   await selectSources('both');
   for(const [key,value] of Object.entries({primePrime:-1,fibonacciFibonacci:-2,primeFibonacci:-3}))await setImpact('[data-pulse-step="'+key+'"]',value);
   await selectSources(mode);await tap('#pulseSettingsDialog [type="submit"]');assert.equal((await rules()).sourceMode,mode);
   await tap('#btnStepForward');const start=(await state()).tiles,front=(await page.evaluate(()=>spiralTest.project())).pulseSnapshot.state.front;
   if(mode!=='both')assert(front.every(wave=>wave[3]===(mode==='prime'?1:2)),'only selected source types emit');
   await tap('#btnStepForward');const advanced=(await state()).tiles;
   const deltas=advanced.flatMap((tile,i)=>tile[0]===start[i][0]?[]:[(tile[0]-start[i][0]+23)%23]);assert(deltas.length>0);
   assert(deltas.every(delta=>mode==='prime'?delta===22:mode==='fibonacci'?delta===21:[20,21,22].includes(delta)),'negative collision steps follow active families');
   const result=await page.evaluate(()=>spiralTest.project()),log=(await state()).logs.join('\n');
   assert.deepEqual(await replay(page,log),advanced,'negative steps replay exactly');assert.deepEqual((await page.evaluate(()=>spiralTest.project())).pulseSnapshot,result.pulseSnapshot);
  }
  await swipe();await tap(slot(2));await tap('[data-pulse-preset="jasmineEcho"]');await tap(slot(0));
  await selectSources('prime');await tap('#pulseSettingsDialog [type="submit"]');await page.evaluate(()=>document.getElementById('btnProfileSave').click());
  await page.reload();await page.waitForFunction(()=>window.spiralTest?.ready);assert.equal((await rules()).primePrime,-1);assert.equal((await rules()).primeFibonacci,-3);assert.equal((await rules()).sourceMode,'prime','negative rules and source filter survive reopening');assert.equal((await rules()).emissionInterval,8);
  assert.equal((await page.evaluate(()=>spiralTest.settings())).cycles.pulseSparks.slots[2].fibonacciFibonacci,23,'third slot survives profile reopening');
  assert.deepEqual(errors,[]);console.log(config.lang,touch?'touch':'mouse','standalone Geometry, presets, offset, live Save, history/preferences, exact macro, profiles/reopen passed');await context.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
