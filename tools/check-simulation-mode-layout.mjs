// Native mouse/touch coverage for the technician mode layout and engine-independent recipes.
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import { MODE_LAYOUT_KEY, createModeLayout } from '../js/simulation-mode-layout.js';

const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../dist/', import.meta.url));
let app = await readFile(root+'js/app.js', 'utf8');
app = app.replace('      initializeApp();', `window.modeLayoutTest = {
    enter() {
        stopMacro(); pauseLife(); resetArmedState();
        isSimModeActive=true; dom.controlsContainer.classList.add('sim-mode-active');
        dom.btnPlayPauseLife.classList.remove('control-hidden'); updateSimulationUtilityControl();
        // The editor scenarios need the Circular pad directly on the test drawer.
        const circularSlot = evolutionSlots.indexOf('ink');
        if (circularSlot >= 30) {
            evolutionSlots.splice(circularSlot, 1);
            evolutionSlots[16] = 'ink';
            evolutionDrawer.applyLayout();
        }
        n=31; initializeBoardAndCanvas(true);
        boardState.forEach((tile,index)=>{tile.k=tile.v=(index*7+3)%paletteLen();tile.isGold=index===0;});
        gravitationalSortRules.strength=.25;
        Math.random=()=>.42; Date.now=()=>1700000000000;
        history=[];future=[];artRecipeLog=[];historyRecipeCursor=0;logCurrentStateAsInit();
    },
    state:()=>({mode:modeLayout ? activeLayoutMode() : activeVorticesMode() ?? (armedSimulation === 'gravitationalSort' ? gsMode : spiralMode), engine:armedSimulation,control:activeEvolutionControl(),playing:isLifePlaying,
        gen:currentGenerationCount,project:getCurrentState(),
        settings:getWorkspaceSettings(),logs:[...artRecipeLog],loaded:isMacroLoaded,animated:isAnimating}),
    editable:()=>canUseModeLayout() && !isLifePlaying,
    enterCreation:()=>{if (isSimModeActive) toggleSimMode({immediate:true});}
}; initializeApp().then(()=>modeLayoutTest.ready=true);`);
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
        if (process.env.MODE_LAYOUT_LANG && process.env.MODE_LAYOUT_LANG!==lang) continue;
        const context=await browser.newContext({viewport:touch?{width:320,height:740}:{width:1280,height:900},
            hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
        await context.addInitScript(() => {
            localStorage.setItem('colorGridExperimentalSimulationsV1', JSON.stringify({ spiral: true, expandedGeometricFlow: false }));
            localStorage.setItem('colorGridOpeningChoice', 'false');
        });
        await context.addInitScript(language=>localStorage.setItem('userLanguage',language),lang);
        const page=await context.newPage(),errors=[];
        page.setDefaultTimeout(7000);
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto('http://127.0.0.1:'+server.address().port, {waitUntil:'domcontentloaded',timeout:30000});
        await page.waitForFunction(()=>window.modeLayoutTest?.ready, null, {timeout:30000});
        await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());modeLayoutTest.enter();});
        const tap=async id=>{const locator=page.locator(id);await locator.scrollIntoViewIfNeeded();if(touch)await page.waitForTimeout(180);await (touch?locator.tap():locator.click());};
        // Native touch exercises drawer controls. Click dialog actions after the CDP swipe ends.
        const state=()=>page.evaluate(()=>modeLayoutTest.state());
        const hub='#btnInk', nav='#btnEvolutionDrawerInternal', play='#btnPlayPauseLife';
        async function swipeUp(id, distance = 40) {
            // Raw CDP swipes need the same stable, unobstructed target as native taps.
            await page.locator(id).click({trial:true});
            const r=await page.locator(id).boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
            if (!touch) {
                await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-distance,{steps:5});await page.mouse.up();
            } else {
                const cdp=await context.newCDPSession(page);
                await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
                for (let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-distance*i/5}]});
                await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
            }
        }
        const gravity = '#btnGravitationalSort', geo = '#btnSpiral';
        const editor = page.locator('#simulationModeEditor');
        const picker = page.locator('#assignedSimulationModes');
        const browserLayout = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), MODE_LAYOUT_KEY);
        const visibleControl = async id => {
            for (let index = 0; index < 3; index++) {
                if (await page.locator(id).isVisible()) return;
                await tap(nav);
            }
            assert.fail('Missing drawer control: ' + id);
        };
        const openEditor = async ({ checkMenu = false } = {}) => {
            await page.waitForFunction(()=>modeLayoutTest.editable());
            await swipeUp(await page.locator('#btnEvolutionHelp').isVisible()?'#btnEvolutionHelp':'#btnToggleSimMode', 40);
            await page.locator('#technicianDialog').waitFor({state:'visible'});
            if (checkMenu) {
                const panel = page.locator('#technicianSettingsScroll');
                const actionIds = ['btnTechnicianUpdate', 'btnSimulationModeEditor'];
                const tabIds = ['btnConfigureAbTest', 'btnConfigureSettings', 'btnConfigureProfiles'];
                const ids = await panel.locator([...actionIds, ...tabIds, 'profileControls', 'btnResetWorkspace'].map(id => '#' + id).join(',')).evaluateAll(nodes => nodes.map(node => node.id));
                assert.deepEqual(ids, [...actionIds, ...tabIds, 'profileControls', 'btnResetWorkspace']);
                for (const id of actionIds) assert(await panel.locator('#' + id).isEnabled());
                assert.equal(await panel.locator('#profileControls #btnProfileSave').count(), 1);
                await tap('#btnConfigureAbTest');
                assert(await panel.locator('#abTestSettings').isVisible());
                await tap('#btnConfigureSettings');
                await tap('#btnConfigureDisplay');
                assert(await panel.locator('#displaySettings').isVisible());
                assert(!(await panel.locator('#abTestSettings').isVisible()));
                await tap('#btnConfigureDisplay');
                await tap('#btnConfigureProfiles');
                assert(await panel.locator('#profileControls').isVisible());
                assert(!(await panel.locator('#technicianSettings').isVisible()));
                await tap('#btnResetWorkspace');
                await page.locator('#workspaceResetConfirmation').waitFor({state:'visible'});
                await tap('#btnCancelWorkspaceReset');
                await page.locator('#workspaceResetConfirmation').waitFor({state:'hidden'});
            }
            await page.locator('#btnSimulationModeEditor').click();
            await editor.waitFor({state:'visible'});
            const box = await editor.boundingBox();
            assert(box.x >= 0 && box.x + box.width <= (touch ? 320 : 1280));
            assert(await editor.evaluate(el => el.scrollWidth === el.clientWidth));
        };
        const familyPicker = '#modeLayoutFamily';
        const family = async id => {const selector=familyPicker + ' [data-family="' + id + '"]';await tap(selector);assert.equal(await page.locator(selector).getAttribute('aria-pressed'),'true','family selection registered');};
        const selectedFamily = () => page.locator(familyPicker + ' [aria-pressed=true]').getAttribute('data-family');
        const row = mode => editor.locator('[data-mode="' + mode + '"]');
        const parkedMode = mode => editor.locator('[data-parked-mode="' + mode + '"]');
        const cycleOrder = () => editor.locator('.mode-layout-row').evaluateAll(nodes => nodes.map(node => node.dataset.mode));
        const move = async (mode, to) => {
            const from = await selectedFamily();
            const selector = '#simulationModeEditor [data-mode="' + mode + '"]';
            await tap(selector + ' [data-move]');
            const destinations = row(mode).locator('[data-destination]:visible');
            assert.equal(await destinations.count(), 3);
            assert.equal(await row(mode).locator('[data-destination="' + from + '"]').count(), 0);
            assert(await editor.evaluate(el => el.scrollWidth === el.clientWidth));
            assert(await editor.locator('.mode-layout-rows').evaluate(el => el.scrollWidth === el.clientWidth));
            await tap(selector + ' [data-destination="' + to + '"]');
        };
        const apply = async () => {
            await editor.locator('[data-copy=apply]').click();
            await editor.waitFor({ state: 'hidden' });
        };
        const assertMode = async (button, mode, engine) => {
            assert.equal((await state()).mode, mode);
            assert.equal((await state()).engine, engine);
            assert.equal(await page.locator(button).getAttribute('aria-pressed'), 'true');
            assert.equal(await page.locator(button + ' > svg:visible').count(), 1);
            assert.equal(await page.locator(button + ' > [data-mode-layout-icon]').getAttribute('data-mode-layout-icon'), mode);
            assert.equal(await page.locator(':is(#btnSpiral,#btnInk,#btnGravitationalSort,#btnCymatics)[aria-pressed=true]').count(), 1);
        };
        const replay = async (recording, name) => {
            await page.locator('#projectFileInput').setInputFiles({
                name, mimeType:'text/plain', buffer:Buffer.from(recording.logs.join('\n'))
            });
            await page.waitForFunction(() => modeLayoutTest.state().loaded);
            await tap('#btnMacroPlay');
            await page.waitForFunction(() => !modeLayoutTest.state().loaded && !modeLayoutTest.state().animated, null, {timeout:30000});
            assert.deepEqual((await state()).project.tiles, recording.project.tiles, name + ' replay');
        };
        await visibleControl(hub);
        await tap(hub);
        assert.equal((await state()).mode, 'turbine2');
        await swipeUp(hub);
        const nativeCircular = page.locator('#vorticesCycleDialog');
        await nativeCircular.waitFor({state:'visible'});
        assert.equal(await nativeCircular.locator('input').count(), 5);
        await nativeCircular.locator('[data-cancel]').click();
        await visibleControl(geo);
        for (let index = 0; index < 3; index++) await tap(geo);
        assert.equal((await state()).mode, 'pinwheel');
        await tap('#btnStepForward');
        const legacy = await state();
        assert(legacy.logs.some(line => line.includes('STEP FORWARD') && line.includes('"direction":"pinwheel"')));

        await openEditor({ checkMenu: true });
        assert.equal(await browserLayout(), null);
        assert.equal(await editor.locator('select').count(), 0);
        assert.equal(await page.locator(familyPicker + ' button > svg:visible').count(), 4);
        const shapeFamilyIcon = page.locator(familyPicker + ' [data-family=spiral] svg');
        const shapeGlyph = await shapeFamilyIcon.innerHTML();
        await family('spiral');
        assert.deepEqual(await cycleOrder(), ['radial', 'down', 'pinwheel']);
        if (!touch) {
            const moveButton = row('pinwheel').locator('[data-move]');
            await moveButton.press('Enter');
            assert.equal(await moveButton.getAttribute('aria-expanded'), 'true');
            await moveButton.press('Escape');
            assert.equal(await moveButton.getAttribute('aria-expanded'), 'false');
            assert(await editor.isVisible());
        }
        await family('gravitationalSort');
        await move('center_x', 'spiral');
        assert.equal(await selectedFamily(), 'gravitationalSort');
        assert.equal(await row('center_x').count(), 0);
        await family('cymatics');
        await move('circular', 'spiral');
        assert.equal(await selectedFamily(), 'cymatics');
        assert.equal(await row('circular').count(), 0);
        await family('spiral');
        await row('pinwheel').locator('[data-order=up]').click();
        await row('pinwheel').locator('[data-order=up]').click();
        await tap('#simulationModeEditor [data-mode=center_x] input');
        assert.equal(await row('center_x').count(), 0);
        assert.equal(await parkedMode('center_x').locator('svg').count(), 1);
        assert.deepEqual(await cycleOrder(), ['pinwheel', 'radial', 'down', 'circular']);
        assert.equal(await shapeFamilyIcon.innerHTML(), shapeGlyph, 'Family icons stay fixed when the first mode changes');
        const downloading = page.waitForEvent('download');
        await editor.locator('[data-copy=export]').click();
        const download = await downloading;
        const exported = JSON.parse(await readFile(await download.path(), 'utf8'));
        assert.deepEqual(exported.families.spiral.map(entry => entry.id), ['pinwheel','radial','down','center_x','circular']);
        await apply();
        assert.deepEqual(await browserLayout(), exported);
        assert.deepEqual((await state()).project.tiles, legacy.project.tiles, 'Applying a layout leaves the board intact');
        assert.deepEqual((await state()).logs, legacy.logs, 'Layout editing creates no logger commands');
        assert.equal((await state()).control, 'spiral');

        await page.reload({waitUntil:'domcontentloaded',timeout:30000});
        await page.waitForFunction(() => window.modeLayoutTest?.ready, null, {timeout:30000});
        await page.evaluate(() => {
            document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
            modeLayoutTest.enter();
        });
        assert.deepEqual(await browserLayout(), exported);
        await visibleControl(geo);
        await swipeUp(nav);
        const evolutionMap = page.locator('#evolutionDrawerDialog');
        await evolutionMap.waitFor({state:'visible'});
        for (const label of ['gravitationalSort', 'spiral', 'ink', 'cymatics']) {
            const slot = await page.locator('[data-evolution-id=' + label + ']').getAttribute('data-evolution-slot');
            assert.equal(await evolutionMap.locator('[data-drawer-slot="' + slot + '"] svg').count(), 1);
        }
        await evolutionMap.locator('[data-close]').click();
        await tap(geo);
        await assertMode(geo, 'pinwheel', 'gravitationalSort');
        if (touch) await swipeUp(geo);
        else await page.locator(geo).press('Alt+ArrowUp');
        await picker.waitFor({state:'visible'});
        assert.deepEqual(await picker.locator('[data-mode]').evaluateAll(nodes => nodes.map(node => node.dataset.mode)), ['pinwheel','radial','down','center_x','circular']);
        await picker.locator('[data-mode=center_x]').click();
        await assertMode(geo, 'center_x', 'gravitationalSort');
        await swipeUp(geo);
        await picker.locator('.mode-layout-actions button').last().click();
        await page.locator('#gravitationalSortSettingsModal.modal-visible').waitFor({state:'visible'});
        assert(!(await page.locator('#gravityCycleOptions').isVisible()));
        await page.locator('#gsStrength').fill('75');
        await page.locator('#btnGsSettingsSave').click();
        await page.locator('#gravitationalSortSettingsModal').waitFor({state:'hidden'});
        assert.equal((await state()).project.gravityRules.strength, .75);
        await tap(geo);
        await assertMode(geo, 'circular', 'cymatics');
        await swipeUp(geo);
        await picker.locator('.mode-layout-actions button').last().click();
        const resonance = page.locator('#cymaticsSettingsDialog');
        await resonance.waitFor({state:'visible'});
        assert.deepEqual(await resonance.locator('[data-cymatics-map]:visible').evaluateAll(nodes => nodes.map(node => node.dataset.cymaticsMap)), ['circular']);
        await resonance.locator('[data-cancel]').click();
        await tap(geo);
        assert.equal((await state()).control, null);
        await tap(geo);
        await assertMode(geo, 'pinwheel', 'gravitationalSort');
        await tap(play);
        await page.waitForFunction(() => modeLayoutTest.state().gen >= 3);
        await tap(geo);
        await assertMode(geo, 'radial', 'spiral');
        assert((await state()).playing);
        await page.waitForFunction(() => modeLayoutTest.state().gen >= 3);
        await tap(geo);
        await assertMode(geo, 'down', 'spiral');
        await tap(geo);
        await assertMode(geo, 'circular', 'cymatics');
        await page.waitForFunction(() => modeLayoutTest.state().gen >= 3);
        await tap(play);
        const current = await state();
        assert(current.logs.some(line => line.includes('SIMULATION_RULES') && line.includes('Armed: gravitationalSort') && line.includes('"direction":"pinwheel"')));
        assert(current.logs.some(line => line.includes('SIMULATION_RULES') && line.includes('Armed: spiral') && line.includes('"method":"down"')));
        assert(!current.logs.some(line => line.includes('Simulation Mode Layout')));
        await replay(current, 'assigned-modes.txt');
        await replay(legacy, 'legacy-modes.txt');

        await openEditor();
        await family('spiral');
        assert.deepEqual(await cycleOrder(), ['pinwheel', 'radial', 'down', 'circular']);
        assert(await parkedMode('center_x').isVisible(), 'Parked state persists through refresh');
        await tap('#simulationModeEditor [data-mode=radial] input');
        assert.deepEqual(await cycleOrder(), ['pinwheel', 'down', 'circular']);
        await row('pinwheel').locator('[data-order=down]').click();
        assert.deepEqual(await cycleOrder(), ['down', 'pinwheel', 'circular'], 'Ordering skips parked modes');
        await tap('#simulationModeEditor [data-parked-mode=radial]');
        assert.deepEqual(await cycleOrder(), ['down', 'pinwheel', 'circular', 'radial'], 'Restoring appends to the cycle');
        assert.equal(await parkedMode('radial').count(), 0);
        await editor.locator('[data-copy=reset]').click();
        assert.deepEqual(await browserLayout(), exported, 'Reset edits a draft');
        await apply();
        assert.deepEqual(await browserLayout(), createModeLayout());
        await replay(current, 'after-factory-reset.txt');

        await openEditor();
        const file = editor.locator('input[type=file]');
        await file.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"version":1}')});
        await editor.locator('[role=status]').filter({hasText:/.+/}).waitFor();
        assert.deepEqual(await browserLayout(), createModeLayout());
        await file.setInputFiles(await download.path());
        await editor.waitFor();
        await family('spiral');
        await row('pinwheel').waitFor();
        await apply();
        assert.deepEqual(await browserLayout(), exported);
        await visibleControl(hub);
        await swipeUp(hub);
        await picker.waitFor({state:'visible'});
        assert.equal(await picker.locator('[data-mode=circular]').count(), 0);
        await picker.locator('.mode-layout-actions button').first().click();
        assert.equal(await page.evaluate(() => ['btnGravitationalSort','btnSpiral','btnInk','btnCymatics'].filter(id => document.querySelectorAll('#' + id).length === 1).length), 4);
        await page.evaluate(() => modeLayoutTest.enterCreation());
        const creation = await state();
        await openEditor();
        await family('spiral');
        const enabledModes = editor.locator('input[type=checkbox]:checked');
        while (await enabledModes.count()) await enabledModes.first().click();
        assert.deepEqual(await cycleOrder(), []);
        assert.equal(await editor.locator('[data-parked-mode]').count(), exported.families.spiral.length);
        await apply();
        assert.deepEqual((await state()).project.tiles, creation.project.tiles);
        await visibleControl(geo);
        await tap(geo);
        await picker.waitFor({state:'visible'});
        await picker.locator('[data-mode=radial]').click();
        await assertMode(geo, 'radial', 'spiral');
        await openEditor();
        const oldLayout = structuredClone(exported);
        oldLayout.families.ink.push(oldLayout.families.cymatics.find(({ id }) => id === 'cosmic'));
        delete oldLayout.families.cymatics;
        await file.setInputFiles({name:'three-families.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(oldLayout))});
        await family('spiral');
        await row('pinwheel').waitFor();
        await family('cymatics');
        assert.deepEqual(await cycleOrder(), ['interference', 'diagonal', 'heart']);
        assert(await parkedMode('clouds').isVisible());
        await move('heart', 'gravitationalSort');
        assert.equal(await selectedFamily(), 'cymatics');
        assert.equal(await row('heart').count(), 0);
        await family('ink');
        await move('cosmic', 'cymatics');
        await family('cymatics');
        await row('cosmic').locator('[data-order=up]').click();
        assert.deepEqual(await cycleOrder(), ['interference', 'cosmic', 'diagonal']);
        await tap('#simulationModeEditor [data-mode=cosmic] input');
        assert(await parkedMode('cosmic').isVisible());
        const newDownload = page.waitForEvent('download');
        await editor.locator('[data-copy=export]').click();
        const reassigned = JSON.parse(await readFile(await (await newDownload).path(), 'utf8'));
        assert.deepEqual(reassigned.families.cymatics.find(mode => mode.id === 'cosmic'), {id:'cosmic',inCycle:false});
        await apply();
        await page.reload({waitUntil:'domcontentloaded',timeout:30000});
        await page.waitForFunction(()=>window.modeLayoutTest?.ready, null, {timeout:30000});
        await page.evaluate(()=>modeLayoutTest.enter());
        assert.deepEqual(await browserLayout(), reassigned);

        const resonanceControl = '#btnCymatics';
        await visibleControl(resonanceControl);
        await tap(resonanceControl);
        await assertMode(resonanceControl, 'interference', 'cymatics');
        await tap(play);
        await page.waitForFunction(() => modeLayoutTest.state().gen >= 3);
        await tap(resonanceControl);
        await assertMode(resonanceControl, 'diagonal', 'cymatics');
        assert((await state()).playing);
        await tap(play);
        await swipeUp(resonanceControl);
        await picker.waitFor({state:'visible'});
        assert.equal(await picker.locator('[data-mode=heart]').count(), 0);
        await picker.locator('[data-mode=cosmic]').click();
        await assertMode(resonanceControl, 'cosmic', 'cymatics');
        await tap('#btnStepForward');
        await visibleControl(gravity);
        await swipeUp(gravity);
        await picker.waitFor({state:'visible'});
        await picker.locator('[data-mode=heart]').click();
        await assertMode(gravity, 'heart', 'cymatics');
        await swipeUp(gravity);
        await picker.locator('.mode-layout-actions button').last().click();
        await resonance.waitFor({state:'visible'});
        assert.deepEqual(await resonance.locator('[data-cymatics-map]:visible').evaluateAll(nodes => nodes.map(node => node.dataset.cymaticsMap)), ['heart']);
        assert.equal(await resonance.locator('[data-resonance-cycle]:visible').count(), 0);
        await resonance.locator('#cymaticsStrength').fill('60');
        await resonance.locator('[type=submit]').click();
        await resonance.waitFor({state:'hidden'});
        assert.equal((await state()).project.cymaticsState.rules.strength, 60);
        assert(!(await state()).playing);
        await tap('#btnStepForward');
        await page.waitForFunction(() => modeLayoutTest.state().logs.some(line =>
            line.includes('STEP FORWARD') && line.includes('Armed: cymatics') && line.includes('"strength":60')));
        const resonanceRecording = await state();
        assert(resonanceRecording.logs.some(line => line.includes('STEP FORWARD') && line.includes('Armed: cymatics') && line.includes('"strength":60') && line.includes('"resonanceVersion":7')));
        await replay(resonanceRecording, 'reassigned-resonance.txt');
        assert.deepEqual(await browserLayout(), reassigned);

        if (!touch) {
            await page.evaluate(() => modeLayoutTest.enter());
            await visibleControl(resonanceControl);
            await tap(resonanceControl);
            await tap(play);
            await page.waitForFunction(() => modeLayoutTest.state().gen >= 3);
            const runningMode = (await state()).mode;
            await visibleControl(geo);
            const geometry = page.locator(geo);
            const enabled = reassigned.families.spiral.filter(entry => entry.inCycle).map(entry => entry.id);
            let preview = await geometry.getAttribute('data-mode-layout');
            for (let index = 0; index < enabled.length; index++) {
                const next = enabled[(enabled.indexOf(preview) + 1) % enabled.length];
                await geometry.click({button:'right'});
                assert.equal(await geometry.getAttribute('data-mode-layout'), next);
                assert.equal((await state()).mode, runningMode);
                assert((await state()).playing);
                preview = next;
                if (preview === 'circular') break;
            }
            assert.equal(preview, 'circular', 'Right-click can prepare an assigned Resonance mode on Geometry');
            await tap(geo);
            await assertMode(geo, 'circular', 'cymatics');
            assert((await state()).playing);
            await tap(play);
        }
        assert.deepEqual(errors, []);
        console.log(lang + ': four-family editing, native tuning and old/new recipe replay passed');
        await context.close();
    }
} finally {
    await browser.close();
    server.close();
}
