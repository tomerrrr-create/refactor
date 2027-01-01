// Native mouse/touch coverage for the circular modes and unified Resonance dialog.
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import { DEFAULT_GRAVITY_CYCLE, GRAVITY_TOOLBAR_MODES } from '../js/gravity-cycle.js';
import { EXPANDED_GEOMETRIC_FLOW_CYCLE } from '../js/geometric-flow-cycle.js';

const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const gemsDefaultsOnly = process.env.GEMS_DEFAULTS_ONLY === '1';
const root = fileURLToPath(new URL('../dist/', import.meta.url));
let app = await readFile(root+'js/app.js', 'utf8');
app = app.replace('      initializeApp();', `window.circularTest = {
    enter() {
        stopMacro(); pauseLife(); resetArmedState(); cycleMemory.clear();
        isSimModeActive=true; dom.controlsContainer.classList.add('sim-mode-active');
        dom.btnPlayPauseLife.classList.remove('control-hidden'); updateSimulationUtilityControl();
        const circularSlot = evolutionSlots.indexOf('ink');
        if (!${gemsDefaultsOnly} && circularSlot >= 30) {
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
    state:()=>({mode:activeVorticesMode(),control:activeEvolutionControl(),playing:isLifePlaying,
        geometricCycle:EXPANDED_GEOMETRIC_FLOW_CYCLE, circularCycle:CIRCULAR_MODE_CYCLE,
        selectedMode:currentCycleMode(activeEvolutionControl()),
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
        await context.addInitScript(checkGems=>{
            if (!localStorage.getItem('colorGridExperimentalSimulationsV1')) {
                localStorage.setItem('colorGridExperimentalSimulationsV1',JSON.stringify(checkGems ? {spiral:true} : {spiral:true, expandedGeometricFlow:false}));
            }
            localStorage.setItem('colorGridOpeningChoice','false');
        },gemsDefaultsOnly);
        await context.addInitScript(language=>localStorage.setItem('userLanguage',language),lang);
        const page=await context.newPage(),errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded',timeout:30000});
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
                await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-38);await page.mouse.up();
            } else {
                const cdp=await context.newCDPSession(page);
                await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
                await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-40}]});
                await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
            }
        }
        const visibleMaps=()=>menu.locator('[data-cymatics-map]:visible').evaluateAll(nodes=>nodes.map(n=>n.dataset.cymaticsMap).sort());
        async function checkGravityCycle() {
            const gravity = '#btnGravitationalSort';
            const gravityMenu = page.locator('#gravitationalSortSettingsModal');
            const modes = gravityMenu.locator('.gs-direction-btn[data-direction]');
            const checks=gravityMenu.locator('[data-gravity-cycle]');
            const included=()=>checks.evaluateAll(inputs=>inputs.filter(input=>input.checked).map(input=>input.dataset.gravityCycle));
            const direction = async () => (await state()).project.gravityRules.direction;
            const open = async () => { await swipeUp(gravity); await gravityMenu.waitFor({state:'visible'}); };
            const close = async action => {
                await dialogAction('#btnGsSettings' + action);
                await gravityMenu.waitFor({state:'hidden'});
            };
            const toggle = mode => tap(`#gravityCycleOptions label:has(input[data-gravity-cycle="${mode}"])`);

            await showDrawerOf(gravity);
            if ((await state()).control !== 'gravitationalSort') await tap(gravity);
            await open();
            assert.deepEqual(await modes.evaluateAll(buttons => buttons.map(button => button.dataset.direction)), GRAVITY_TOOLBAR_MODES);
            assert.deepEqual(await included(), DEFAULT_GRAVITY_CYCLE);
            assert.equal(await checks.count(), GRAVITY_TOOLBAR_MODES.length);
            assert.equal(await gravityMenu.locator('.gs-direction-btn[aria-pressed=true]').count(),1);
            await toggle('reverse_up');
            await close('Cancel');
            await open();
            assert.deepEqual(await included(), DEFAULT_GRAVITY_CYCLE);

            await toggle('reverse_up');
            for (const mode of DEFAULT_GRAVITY_CYCLE) await toggle(mode);
            const last = gravityMenu.locator('[data-gravity-cycle=reverse_up]');
            assert(await last.isDisabled());
            assert.deepEqual(await included(), ['reverse_up']);
            await toggle('reverse_right');
            assert.deepEqual(await included(), ['reverse_up', 'reverse_right']);
            const before = await direction();
            await close('Save');
            assert.equal(await direction(), before, 'Editing membership preserves the active direction');

            await page.reload();
            await page.waitForFunction(() => window.circularTest?.ready);
            await page.evaluate(() => {document.querySelectorAll('dialog[open]').forEach(d=>d.close());circularTest.enter();});
            await showDrawerOf(gravity);
            await tap(gravity);
            assert.equal(await direction(), 'reverse_up');
            await open();
            assert.deepEqual(await included(), ['reverse_up', 'reverse_right']);
            await close('Cancel');
            await tap('#btnStepForward');
            await tap(gravity);
            assert.equal(await direction(), 'reverse_right');
            await tap('#btnStepForward');
            const reverseSteps = await state();
            await tap(gravity);
            assert.equal((await state()).control, null);

            await page.locator('#projectFileInput').setInputFiles({name:'gravity.txt',mimeType:'text/plain',buffer:Buffer.from(reverseSteps.logs.join('\n'))});
            await page.waitForFunction(() => circularTest.state().loaded);
            await tap('#btnMacroPlay');
            await page.waitForFunction(() => !circularTest.state().loaded && !circularTest.state().animated, null, {timeout:30000});
            assert.deepEqual((await state()).project.tiles, reverseSteps.project.tiles);
        }
        if (process.env.GRAVITY_CYCLE_ONLY === '1') {
            await checkGravityCycle();
            assert.deepEqual(errors, []);
            console.log('PASS Gravity cycle buttons, save, cancel, reload and replay', lang);
            await context.close();
            continue;
        }
        if (gemsDefaultsOnly) {
            assert.deepEqual((await state()).geometricCycle, EXPANDED_GEOMETRIC_FLOW_CYCLE);
            assert.equal(await page.locator('#expandedGeometricFlowExperimentToggle').count(),0);
            await page.locator(nav).press('Alt+ArrowUp');
            const map = page.locator('#evolutionDrawerDialog');
            await map.waitFor({state:'visible'});
            for (const [slot, id] of [[5,'nudgeBrighter'],[10,'dla'],[11,'network'],[12,'pulseSparks'],[13,'tree'],[14,'colorVortices'],[15,'contour'],[19,'cymatics'],[29,'voronoi']]) {
                assert.equal(await map.locator(`[data-drawer-slot="${slot}"]`).getAttribute('data-drawer-evolution'),id);
            }
            assert.equal(await map.locator('[data-stockpile-slot="4"]').getAttribute('data-drawer-evolution'),'ink');
            await page.keyboard.press('Escape');
            const pulse = page.locator('#btnPulseSparks');
            await showDrawerOf('#btnPulseSparks');
            assert.equal(await pulse.getAttribute('data-evolution-slot'), '12');
            assert.equal(await pulse.getAttribute('aria-pressed'), 'false');
            const mountain = pulse.locator('.earth-pulse-glyph path:visible');
            const mountainColors = () => mountain.evaluateAll(paths => paths.map(path => {
                const {fill, stroke} = getComputedStyle(path);
                return {fill, stroke};
            }));
            const expectedInk = () => pulse.locator('svg').evaluate(svg => getComputedStyle(svg).stroke);
            assert.deepEqual(await mountainColors(), Array(2).fill({fill:'none', stroke:await expectedInk()}));
            const inactiveInk = await expectedInk();
            await tap('#btnPulseSparks');
            assert.equal(await pulse.getAttribute('aria-pressed'), 'true');
            await page.waitForFunction(ink => getComputedStyle(document.querySelector('#btnPulseSparks svg')).stroke !== ink, inactiveInk);
            assert.deepEqual(await mountainColors(), Array(2).fill({fill:'none', stroke:await expectedInk()}));
            if (process.env.EARTH_PULSE_SCREENSHOT_DIR) {
                await page.screenshot({path:process.env.EARTH_PULSE_SCREENSHOT_DIR+'/earth-pulse-drawer-'+lang+'.png'});
            }
            assert.deepEqual(errors,[]);
            console.log('PASS default expanded Geometric Flow and profile 1 Electric Dreams map',lang);
            await context.close();
            continue;
        }
        const orb = '#btnSpiral';
        await showDrawerOf(orb);
        for (const mode of EXPANDED_GEOMETRIC_FLOW_CYCLE) {
            await tap(orb);
            assert.equal((await state()).selectedMode,mode);
        }
        const recorded = await state();
        await page.locator('#projectFileInput').setInputFiles({name:'orb.txt',mimeType:'text/plain',buffer:Buffer.from(recorded.logs.join('\n'))});
        await page.waitForFunction(() => circularTest.state().loaded);
        await tap('#btnMacroPlay');
        await page.waitForFunction(() => !circularTest.state().loaded && !circularTest.state().animated, null, {timeout:30000});
        assert.deepEqual((await state()).project.tiles,recorded.project.tiles);
        await showDrawerOf(hub);
        await tap(hub);
        assert.equal((await state()).selectedMode,'left');
        await swipeUp(hub);
        await cycleMenu.waitFor({state:'visible'}).catch(async error => {
            console.error(await page.evaluate(() => ({mode:circularTest.state().selectedMode, playing:circularTest.state().playing, open:[...document.querySelectorAll('dialog[open]')].map(dialog=>dialog.id), visible:document.visibilityState, disabled:document.querySelector('#btnInk').disabled})));
            throw error;
        });
        assert.deepEqual(await cycleMenu.locator('[data-mode]').evaluateAll(nodes=>nodes.map(node=>node.dataset.mode)),['a','tornado','left']);
        assert.equal(await cycleMenu.locator('input').count(),0);
        await dialogAction(cycleDialog+' [data-mode=tornado]');
        await dialogAction(cycleDialog+' [type=submit]');
        assert.equal((await state()).selectedMode,'tornado');
        assert.deepEqual(errors,[]);
        console.log('PASS permanent Orb and Circular cycles, settings and replay',lang);
        await context.close();
    }
}finally{await browser.close();server.close();}
