// Native mouse/touch coverage for the circular modes and unified Resonance dialog.
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import { DEFAULT_GRAVITY_CYCLE, GRAVITY_TOOLBAR_MODES } from '../js/gravity-cycle.js';
import { CIRCULAR_TOOLBAR_MODES, DEFAULT_VORTICES_CYCLE } from '../js/vortices-modes.js';
import { DEFAULT_GEOMETRIC_FLOW_CYCLE } from '../js/geometric-flow-cycle.js';
import { CYMATICS_RESONANCE_MAPS } from '../js/cymatics-settings.js';

const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../dist/', import.meta.url));
let app = await readFile(root+'js/app.js', 'utf8');
app = app.replace('      initializeApp();', `window.circularTest = {
    enter() {
        stopMacro(); pauseLife(); resetArmedState(); cycleMemory.clear();
        isSimModeActive=true; dom.controlsContainer.classList.add('sim-mode-active');
        dom.btnPlayPauseLife.classList.remove('control-hidden'); updateSimulationUtilityControl();
        n=31; initializeBoardAndCanvas(true);
        boardState.forEach((tile,index)=>{tile.k=tile.v=(index*7+3)%paletteLen();tile.isGold=index===0;});
        gravitationalSortRules.strength=.25;
        Math.random=()=>.42; Date.now=()=>1700000000000;
        history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();
    },
    state:()=>({mode:activeVorticesMode(),control:activeEvolutionControl(),playing:isLifePlaying,
        gen:currentGenerationCount,project:getCurrentState(),
        settings:getWorkspaceSettings(),logs:[...artRecipeLog],loaded:isMacroLoaded,animated:isAnimating}),
    openTech:()=>modals.openTechnicianMenu(), memory:value=>cycleMemory.setEnabled(value)
}; initializeApp().then(()=>circularTest.ready=true);`);
for (const ms of [5000,1500,2000]) app=app.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server=createServer(async(req,res)=>{
    try {
        const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
        const type=file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html';
        res.setHeader('Content-Type',type);
        res.end(file==='js/app.js'?app:await readFile(root+file));
    } catch { res.writeHead(404);res.end(); }
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try {
    for (const [lang,touch] of [['en',false],['he',true]]) {
        if (process.env.VORTICES_LANG && process.env.VORTICES_LANG!==lang) continue;
        const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:900},
            hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
        await context.addInitScript(()=>{localStorage.setItem('colorGridExperimentalSimulationsV1',JSON.stringify({spiral:true}));localStorage.setItem('colorGridOpeningChoice','false');});
        await context.addInitScript(language=>localStorage.setItem('userLanguage',language),lang);
        const page=await context.newPage(),errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto('http://127.0.0.1:'+server.address().port);
        await page.waitForFunction(()=>window.circularTest?.ready);
        await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());circularTest.enter();});
        const tap=id=>touch?page.locator(id).tap():page.locator(id).click();
        // Native touch exercises drawer controls. Click dialog actions after the CDP swipe ends.
        const dialogAction=id=>page.locator(id).click();
        const state=()=>page.evaluate(()=>circularTest.state());
        const hub='#btnInk', nav='#btnEvolutionDrawerInternal', play='#btnPlayPauseLife';
        async function showDrawerOf(id){
            const button=page.locator(id);
            for(let turns=0;turns<3 && !(await button.isVisible());turns++)await tap(nav);
            assert(await button.isVisible(),id+' is on a simulation drawer');
        }
        const menu=page.locator('#cymaticsSettingsDialog');
        const cycleDialog='#vorticesCycleDialog';
        const cycleMenu=page.locator(cycleDialog);
        const checkbox=mode=>cycleMenu.locator('input[value='+mode+']');
        async function swipeUp(id) {
            const r=await page.locator(id).boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
            if (!touch) {
                await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-38,{steps:5});await page.mouse.up();
            } else {
                const cdp=await context.newCDPSession(page);
                await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
                for (let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-8*i}]});
                await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
            }
        }
        const visibleMaps=()=>menu.locator('[data-cymatics-map]:visible').evaluateAll(nodes=>nodes.map(n=>n.dataset.cymaticsMap).sort());
        const order=CIRCULAR_TOOLBAR_MODES;
        const defaultOrder=DEFAULT_VORTICES_CYCLE;
        await showDrawerOf(hub);
        assert(await page.locator(hub).isVisible());
        await page.evaluate(()=>circularTest.openTech());
        assert.equal(await page.locator('#inkExperimentToggle').count(),0);
        await tap('#btnTechnicianCloseTop');
        for (const mode of defaultOrder) {
            await tap(hub);assert.equal((await state()).mode,mode);
        }
        await tap(hub);assert.equal((await state()).control,null);
        await tap(hub);await swipeUp(hub);await cycleMenu.waitFor({state:'visible'});
        assert.deepEqual(await cycleMenu.locator('input').evaluateAll(nodes=>nodes.map(input=>input.value)),order);
        assert.deepEqual(await cycleMenu.locator('input:checked').evaluateAll(nodes=>nodes.map(input=>input.value)),defaultOrder);
        assert.equal(await cycleMenu.locator('[data-mode=circular], [data-mode=cosmic]').count(),0);
        await dialogAction(cycleDialog+' button[data-mode="a"]');
        await dialogAction(cycleDialog+' [type=submit]');
        await cycleMenu.waitFor({state:'hidden'});
        assert.equal((await state()).mode,'a','a parked mode can be selected without adding it to the cycle');
        await swipeUp(hub);await cycleMenu.waitFor({state:'visible'});
        assert(!(await checkbox('a').isChecked()));
        await checkbox('black_hole').check();await checkbox('a').check();await checkbox('tornado').check();
        await dialogAction(cycleDialog+' [type=submit]');
        await cycleMenu.waitFor({state:'hidden'});
        await page.evaluate(()=>circularTest.enter());
        for (const mode of order) {
            const before=(await state()).project.tiles;
            await tap(hub);
            const selected=await state();
            assert.equal(selected.mode,mode);
            assert.deepEqual(selected.project.tiles,before,'selecting a paused mode preserves the board');
            assert.equal(await page.locator(hub).getAttribute('aria-pressed'),'true');
            assert.deepEqual(await page.locator(hub+' svg:visible').evaluateAll(ns=>ns.map(n=>n.dataset.vorticesIcon)),[mode]);
            if (mode==='a') {
                assert.notEqual(await page.locator(hub+' svg:visible path').getAttribute('d'),
                    await page.locator('#iconGsCircle path').getAttribute('d'));
            }
            assert.equal(await page.locator(hub+' .vortices-tornado-badge').isVisible(),mode==='tornado');
            for (const source of ['#btnSpiral','#btnGravitationalSort','#btnCymatics']) {
                assert(!(await page.locator(source).getAttribute('class')).includes('simulation-active'));
            }
            if (mode==='turbine2') {
                assert.equal(selected.project.gravityRules.strength,.6);
                assert.equal(selected.settings.rules.gravity.strength,.25);
            }
            if (mode==='flow') {
                const paths = await page.locator(hub+' svg:visible path').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('d')));
                assert.equal(paths.length,3);
                assert.notDeepEqual(paths,await page.locator(hub+' [data-vortices-icon=tornado] path').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('d'))));
                await swipeUp(hub);
                assert(await page.locator('#inkSettingsDialog').isVisible());
                assert.deepEqual(await page.locator('#inkSettingsDialog h2 svg path').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('d'))),paths);
                assert.equal(await page.locator('#ink-flow').inputValue(),'75');
                await dialogAction('#inkSettingsDialog [data-cancel]');
            }
           if (mode!=='flow') {
                await swipeUp(hub);await cycleMenu.waitFor({state:'visible'});
                assert.deepEqual(await cycleMenu.locator('input:checked').evaluateAll(nodes=>nodes.map(input=>input.value)),order);
                await dialogAction(cycleDialog+' [data-cancel]');
                await cycleMenu.waitFor({state:'hidden'});
            }
        }
        await tap(hub);assert.equal((await state()).control,null);
        const geometric = '#btnSpiral';
        const gravity = '#btnGravitationalSort';
        const geometricMenu = page.locator('#spiralSettingsModal');
        await tap(geometric);
        assert.equal((await state()).project.spiralMethod,'radial');
        await swipeUp(geometric);await geometricMenu.waitFor({state:'visible'});
        assert.deepEqual(await geometricMenu.locator('.spiral-method-btn').evaluateAll(ns=>ns.map(n=>n.dataset.method)),DEFAULT_GEOMETRIC_FLOW_CYCLE);
        assert.deepEqual(await geometricMenu.locator('input:checked').evaluateAll(ns=>ns.map(n=>n.value)),DEFAULT_GEOMETRIC_FLOW_CYCLE);
        await dialogAction('#btnSpiralSettingsCancel');await geometricMenu.waitFor({state:'hidden'});
        for(const mode of ['down','pinwheel']){
            await tap(geometric);
            const selected=await state();
            assert.equal(selected.control,'spiral');
            assert.equal(mode==='pinwheel'?selected.project.gravityRules.direction:selected.project.spiralMethod,mode);
            assert(!(await page.locator(hub).getAttribute('class')).includes('simulation-active'));
            assert(await page.locator(mode==='pinwheel'?'#iconSpiralB':'#iconSpiralDown').isVisible());
            await tap('#btnStepForward');
        }
        const geometricRecording=await state();
        await page.locator('#projectFileInput').setInputFiles({name:'geometric.txt',mimeType:'text/plain',
            buffer:Buffer.from(geometricRecording.logs.join('\n'))});
        await page.waitForFunction(()=>circularTest.state().loaded);
        await tap('#btnMacroPlay');
        await page.waitForFunction(()=>!circularTest.state().loaded&&!circularTest.state().animated,null,{timeout:30000});
        assert.deepEqual((await state()).project.tiles,geometricRecording.project.tiles);
        assert.equal((await state()).control,'spiral','the Gravity Pinwheel recording highlights its new button');
        await swipeUp(geometric);await geometricMenu.waitFor({state:'visible'});
        assert.equal(await geometricMenu.locator('[data-method="pinwheel"]').getAttribute('aria-pressed'),'true');
        await dialogAction('#btnSpiralSettingsCancel');await geometricMenu.waitFor({state:'hidden'});
        await tap(geometric);assert.equal((await state()).control,null);
        await showDrawerOf(gravity);
        await tap(gravity);await swipeUp(gravity);
        const gravityMenu = page.locator('#gravitationalSortSettingsModal');
        await gravityMenu.waitFor({state:'visible'});
        assert.deepEqual(await gravityMenu.locator('.gs-direction-btn[data-direction]').evaluateAll(ns=>ns.map(n=>n.dataset.direction)),GRAVITY_TOOLBAR_MODES);
        await dialogAction('#btnGsSettingsCancel');await gravityMenu.waitFor({state:'hidden'});
        for(let i=1;i<DEFAULT_GRAVITY_CYCLE.length;i++)await tap(gravity);
        await tap(gravity);assert.equal((await state()).control,null);
        for (const direction of DEFAULT_GRAVITY_CYCLE) {
            await tap('#btnGravitationalSort');assert.equal((await state()).project.gravityRules.direction,direction);
        }
        await tap('#btnGravitationalSort');assert.equal((await state()).control,null);
        await showDrawerOf('#btnCymatics');
        for (const name of ['circular','cosmic','interference','diagonal','heart']) {
            await tap('#btnCymatics');
            assert.equal((await state()).control, 'cymatics');
            assert.equal((await state()).project.cymaticsState.rules.resonanceVersion,CYMATICS_RESONANCE_MAPS[name]);
            assert(await page.locator('#btnCymatics [data-cymatics-map-icon='+name+']').isVisible());
        }
        await tap('#btnCymatics');
        assert.equal((await state()).control,null);
        await tap('#btnCymatics');
        await swipeUp('#btnCymatics');await menu.waitFor({state:'visible'});
        assert.deepEqual(await visibleMaps(),['circular','clouds','cosmic','diagonal','grid','heart','interference']);
        assert.deepEqual(await menu.locator('[data-cymatics-map]:visible').evaluateAll(nodes=>nodes.map(node=>node.dataset.cymaticsMap)),
            ['circular','grid','interference','diagonal','clouds','heart','cosmic']);
        const checkedMaps = () => menu.locator('[data-resonance-cycle]:checked').evaluateAll(nodes=>nodes.map(node=>node.dataset.resonanceCycle));
        assert.deepEqual(await checkedMaps(),['circular','interference','diagonal','heart','cosmic']);
        const frequency = menu.locator('output[for=cymaticsFrequency]');
        assert.equal(await frequency.textContent(),'811 Hz');
        await menu.locator('#cymaticsFrequency').press('ArrowRight');
        assert.notEqual(await frequency.textContent(),'811 Hz');
        await dialogAction('#cymaticsSettingsDialog [data-cymatics-map=cosmic]');
        const strength = menu.locator('#cymaticsStrength');
        assert.equal(await strength.inputValue(),'10');
        await strength.fill('65');
        await menu.locator('[data-resonance-cycle=grid]').check();
        await dialogAction('#cymaticsSettingsDialog [type=submit]');
        await menu.waitFor({state:'hidden'});
        assert.equal((await state()).project.cymaticsState.rules.strength,65);
        assert.equal((await state()).project.cymaticsState.rules.reversePaletteOrder,true);
        await swipeUp('#btnCymatics');await menu.waitFor({state:'visible'});
        assert(await menu.locator('[data-resonance-cycle=grid]').isChecked());
        await dialogAction('#cymaticsSettingsDialog [data-reset]');
        assert.deepEqual(await checkedMaps(),['circular','interference','diagonal','heart','cosmic']);
        assert.equal(await frequency.textContent(),'811 Hz');
        await dialogAction('#cymaticsSettingsDialog [data-cymatics-map=cosmic]');
        assert.equal(await strength.inputValue(),'10');
        await dialogAction('#cymaticsSettingsDialog [type=submit]');
        await menu.waitFor({state:'hidden'});
        // Handoff to the source button must not disarm the same shared engine.
        await page.evaluate(()=>circularTest.memory(true));
        await showDrawerOf(gravity);await tap(gravity);
        await showDrawerOf(hub);await tap(hub);
        assert.equal((await state()).mode,'turbine2');
        await showDrawerOf(gravity);await tap(gravity);
        assert.equal((await state()).control,'gravitationalSort');
        await page.evaluate(()=>circularTest.memory(false));
        await page.evaluate(()=>circularTest.enter());
        for (const mode of DEFAULT_GRAVITY_CYCLE) {
            await tap('#btnGravitationalSort');
            assert.equal((await state()).project.gravityRules.direction,mode);
        }
        await tap('#btnStepForward');
        await showDrawerOf(hub);await tap(hub);await tap(play);
        for (const mode of [...order.slice(1),order[0]]) {
            await page.waitForFunction(()=>circularTest.state().gen>=3);
            await tap(hub);
            assert.equal((await state()).mode,mode);
            assert((await state()).playing);
        }
        await tap(play);
        const final=await state();
        await page.locator('#projectFileInput').setInputFiles({name:'circular.txt',mimeType:'text/plain',buffer:Buffer.from(final.logs.join('\n'))});
        await page.waitForFunction(()=>circularTest.state().loaded);
        await tap('#btnMacroPlay');
        await page.waitForFunction(()=>!circularTest.state().loaded&&!circularTest.state().animated,null,{timeout:30000});
        assert.deepEqual((await state()).project.tiles,final.project.tiles,'controlled clock/RNG round trip through all engines');

        await page.evaluate(()=>circularTest.enter());
        await tap(hub);assert.equal((await state()).mode,'turbine2');
        await swipeUp(hub);await cycleMenu.waitFor({state:'visible'});
        await checkbox('turbine2').uncheck();
        await dialogAction(cycleDialog+' [data-cancel]');
        await swipeUp(hub);await cycleMenu.waitFor({state:'visible'});
        assert(await checkbox('turbine2').isChecked(),'Cancel discards the draft');
        for (const mode of order.filter(mode=>mode!=='black_hole')) await checkbox(mode).uncheck();
        assert(await checkbox('black_hole').isDisabled(),'The last mode that can open the list stays selected');
        await dialogAction(cycleDialog+' [type=submit]');
        await cycleMenu.waitFor({state:'hidden'});
        assert.equal((await state()).mode,'turbine2','Saving does not interrupt the current mode');
        await tap(hub);assert.equal((await state()).mode,'black_hole','Cycle continues forward from an excluded active mode');
        await tap(play);
        await page.waitForFunction(()=>circularTest.state().gen>=3);
        await tap(hub);
        assert((await state()).playing);
        assert((await state()).gen>=3,'A single enabled mode keeps playing without restarting');
        await tap(play);
        await tap(hub);assert.equal((await state()).control,null,'Pause still permits Off');
        await page.reload();
        await page.waitForFunction(()=>window.circularTest?.ready);
        await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());circularTest.enter();});
        await showDrawerOf(hub);
        await tap(hub);assert.equal((await state()).mode,'black_hole','The enabled selection survives reload');
        await swipeUp(hub);await cycleMenu.waitFor({state:'visible'});
        assert.deepEqual(await cycleMenu.locator('input:checked').evaluateAll(nodes=>nodes.map(input=>input.value)),['black_hole']);
        const checkedModes=()=>cycleMenu.locator('input:checked').evaluateAll(nodes=>nodes.map(input=>input.value));
        await dialogAction(cycleDialog+' [data-reset]');
        assert.deepEqual(await checkedModes(),defaultOrder);
        await dialogAction(cycleDialog+' [data-cancel]');
        await swipeUp(hub);await cycleMenu.waitFor({state:'visible'});
        assert.deepEqual(await checkedModes(),['black_hole'],'Cancel discards the reset');
        await dialogAction(cycleDialog+' [data-reset]');
        await dialogAction(cycleDialog+' [type=submit]');
        await cycleMenu.waitFor({state:'hidden'});
        assert.equal((await state()).mode,'black_hole','Reset and Save only change cycle membership');
        await page.reload();await page.waitForFunction(()=>window.circularTest?.ready);
        await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());circularTest.enter();});
        await showDrawerOf(hub);
        await tap(hub);assert.equal((await state()).mode,'turbine2');
        await swipeUp(hub);await cycleMenu.waitFor({state:'visible'});
        assert.deepEqual(await checkedModes(),defaultOrder,'saved defaults survive reload');
        await dialogAction(cycleDialog+' [data-cancel]');

        const gravityChecks=()=>gravityMenu.locator('input[type=checkbox]:checked').evaluateAll(nodes=>nodes.map(input=>input.value));
        const readDirection=async()=>(await state()).project.gravityRules.direction;
        const openGravity=async()=>{await swipeUp(gravity);await gravityMenu.waitFor({state:'visible'});};
        await showDrawerOf(gravity);
        await tap(gravity);await openGravity();
        assert.deepEqual(await gravityChecks(),DEFAULT_GRAVITY_CYCLE);
        await dialogAction('#gravityDirection-reverse_up');
        await dialogAction('#btnGsSettingsSave');
        await gravityMenu.waitFor({state:'hidden'});
        assert.equal(await readDirection(),'reverse_up','unchecked directions can still be selected from the modal');
        assert(await page.locator('#iconGsReverseUp').isVisible());
        await tap('#btnStepForward');
        await openGravity();
        await dialogAction('#gravityDirection-reverse_right');
        await dialogAction('#btnGsSettingsSave');
        await gravityMenu.waitFor({state:'hidden'});
        assert.equal(await readDirection(),'reverse_right');
        assert(await page.locator('#iconGsReverseRight').isVisible());
        await tap('#btnStepForward');
        const reverseSteps=await state();
        await page.locator('#projectFileInput').setInputFiles({name:'gravity.txt',mimeType:'text/plain',buffer:Buffer.from(reverseSteps.logs.join('\n'))});
        await page.waitForFunction(()=>circularTest.state().loaded);
        await tap('#btnMacroPlay');
        await page.waitForFunction(()=>!circularTest.state().loaded&&!circularTest.state().animated,null,{timeout:30000});
        assert.deepEqual((await state()).project.tiles,reverseSteps.project.tiles,'both reversed directions replay while excluded from the cycle');

        if ((await state()).control !== 'gravitationalSort') await tap(gravity);
        await openGravity();
        const gravityDot=mode=>gravityMenu.locator(`input[value="${mode}"]`);
        await gravityDot('reverse_up').check();await gravityDot('reverse_right').check();
        for(const mode of DEFAULT_GRAVITY_CYCLE)await gravityDot(mode).uncheck();
        await dialogAction('#btnGsSettingsCancel');await gravityMenu.waitFor({state:'hidden'});
        await openGravity();assert.deepEqual(await gravityChecks(),DEFAULT_GRAVITY_CYCLE);
        await gravityDot('reverse_up').check();await gravityDot('reverse_right').check();
        for(const mode of DEFAULT_GRAVITY_CYCLE)await gravityDot(mode).uncheck();
        const beforeMembership=await state();
        await dialogAction('#btnGsSettingsSave');await gravityMenu.waitFor({state:'hidden'});
        assert.equal(await readDirection(),beforeMembership.project.gravityRules.direction);
        await page.reload();await page.waitForFunction(()=>window.circularTest?.ready);
        await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());circularTest.enter();});
        await showDrawerOf(gravity);
        assert(await page.locator('#iconGsReverseUp').isVisible(),'inactive preview shows the first enabled direction');
        await tap(gravity);assert.equal(await readDirection(),'reverse_up');
        await openGravity();assert.deepEqual(await gravityChecks(),['reverse_up','reverse_right']);
        await dialogAction('#btnGsSettingsCancel');await gravityMenu.waitFor({state:'hidden'});
        await tap(gravity);assert.equal(await readDirection(),'reverse_right');
        await tap(gravity);assert.equal((await state()).control,null);
        assert.deepEqual(errors,[]);console.log('PASS circular mode cycle',lang);await context.close();
    }
}finally{await browser.close();server.close();}
