// Check the shared introductions on real settings dialogs, including their
// visibility preference and mode-specific copy in the shared pattern dialog.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { simulationSettingsHelpCopy as copy } from '../js/simulation-settings-help-copy.js';
import { translations } from '../js/i18n.js';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../dist/', import.meta.url));
let source = await readFile(path.join(root, 'js/app.js'), 'utf8');
source = source.replace('      initializeApp();', `
window.simulationHelpTest = {
    open(key) {
        pauseLife();
        resetArmedState();
        isSimModeActive = true;
        dom.controlsContainer.classList.add('sim-mode-active');
        const ordinary = {
            dla: modals.openDlaSettingsModal, contour: modals.openCracksSettingsModal,
            gameOfLife: modals.openGolSettingsModal, brightness: modals.openBrightnessSettingsModal,
            islands: modals.openIslandsSettingsModal, spiral: modals.openSpiralSettingsModal,
            magnet: modals.openMagnetSettingsModal, gravitationalSort: modals.openGravitationalSortSettingsModal,
            sandpile: modals.openChiFlowSettingsModal, erosion: modals.openErosionSettingsModal,
            breathe: modals.openBreatheSettingsModal, turing: modals.openTuringSettingsModal,
            cymatics: () => cymaticsSettingsUI.open(), nudgeBrighter: modals.openNudgeSettingsModal,
            network: () => networkSettingsUI.open(),
            tree: () => { selectTreeMode('classic'); treeSettingsUI.open(); },
            pulseSparks: () => pulseSettingsUI.open()
        };
        if (key === 'wind') { windSettings = selectWindMode(windSettings,'paint'); return windSettingsUI.open(); }
        if (key === 'technicians') return modals.openTechnicianMenu();
        if (key === 'contourAction') return modals.openContourSettingsModal();
        if (key === 'polyrhythm' || key === 'polyrhythmCircles') return this.openPolyrhythm(key);
        if (ordinary[key]) {
            if (['spiral','breathe','tree'].includes(key)) experimentalSimulations.set(key, true);
            armSimulation(key === 'brightness' ? 'brightnessEvo' : key);
            if (key === 'erosion') erosionRules = {...erosionRules, mode:'channels'};
            if (key === 'gravitationalSort') cycleGravitationalSortMode('up');
            if (key === 'islands') setManualIslandsMode('classic');
            if (key === 'magnet') selectMagnetMode('magnet');
            return ordinary[key]();
        }
        if (key === 'oil') {
            armSimulation('islands');
            setManualIslandsMode('oil');
            return modals.openIslandsSettingsModal();
        }
        if (key === 'ink') {
            armSimulation('ink');
            return inkSettingsUI.open();
        }
        if (key === 'vorticesCycle') {
            selectVorticesMode(effectiveCircularCycle()[0]);
            return this.openVorticesCycle();
        }
        experimentalSimulations.set('patterns', true);
        experimentalSimulations.set('patternsCombined', key === 'crystal');
        activateFibonacciControl(key === 'fibonacci' ? 'golden-waves' : key);
        return modals.openFibonacciSettingsModal();
    },
    cycleDialogState(key) {
        const settings = {
            pulseSparks:()=>getPulseSettingsCycle().index,
            dla:()=>dlaMode,
            network:()=>getNetworkRules().backgroundMode ?? 'auto',
            contour:()=>getCracksGrowth().area,
            cymatics:()=>({version:getCymaticsRules().resonanceVersion, cycle:[...resonanceCycle]})
        };
        return {settings:settings[key](), histories:[history.length, future.length], board:boardState.map(t=>t.k)};
    },
    patternState() {
        return {mode:fibonacciState.mode, crystal:fibonacciCrystalSettings, maps:fibonacciMapSettings,
            history:history.length, artwork:boardState.map(tile=>tile.k)};
    },
    rhythmState() {
        return {index:polyrhythmIndex, slots:polyrhythmSlots, groups:polyrhythmBlockGroups};
    },
    magnetState() {
        return {method:magnetRules.method, limit:magnetAnchorLimit};
    },
    moreSettingsState(key) {
        const values = {
            brightness:()=>({mode:brightnessEvoMode,...evolutionTuning.brightnessEvo}),
            islands:()=>({mode:islandsSession.mode,activity:evolutionTuning.islands.activity,oil:oilRules}),
            erosion:()=>erosionRules,
            gravitationalSort:()=>({mode:gsMode,cycle:gravityCycle,strength:gravitationalSortRules.strength}),
            nudgeBrighter:()=>({mode:armedSimulation, timing:getNudgeTiming()}),
            tree:()=>treeRules
        };
        return values[key]();
    },
    expandedGeometric(value) {
        experimentalSimulations.set('expandedGeometricFlow',value);
    },
    openModeTitle(kind, mode) {
        if (kind === 'wind') return windSettingsUI.open();
        if (kind === 'tree') {
            if (armedSimulation !== 'tree') armSimulation('tree');
            selectTreeMode(mode);
            return treeSettingsUI.open();
        }
        activateFibonacciControl(mode);
        return modals.openFibonacciSettingsModal();
    }
};
initializeApp().then(() => simulationHelpTest.ready = true);`);
source = source.replace('        initializeSimulationSettingsHelp();', `
        initializeSimulationSettingsHelp();
        simulationHelpTest.liveCycle = key => key === 'gameOfLife'
            ? contextForModals.getGameOfLifeCycle() : contextForModals.getChiFlowCycle();
        simulationHelpTest.openPolyrhythm = (key, dual=true) => {
            experimentalSimulations.set('polyrhythmCircles',dual);
            armSimulation('polyrhythm');
            selectPolyrhythmSlot(key === 'polyrhythmCircles' ? 4 : 2);
            polyrhythmSettingsUI.open();
        };
        simulationHelpTest.openVorticesCycle = () => vorticesCycleUI.open();`);
for (const ms of [5000,1500,2000]) source = source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
const server = createServer(async (req,res) => {
    const file = new URL(req.url,'http://local').pathname.slice(1) || 'index.html';
    try {
        const type = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.webp') ? 'image/webp' : 'text/html';
        const content = file === 'js/app.js' ? source : await readFile(path.join(root,file));
        res.setHeader('Content-Type',type);
        res.end(content);
    } catch { res.writeHead(404); res.end(); }
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url = 'http://127.0.0.1:'+server.address().port;
const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
const artifacts = process.env.SETTINGS_HELP_ARTIFACTS || '/tmp/simulation-settings-help';
await mkdir(artifacts,{recursive:true});

try {
    const copyOnly = process.env.SETTINGS_HELP_COPY_ONLY === '1';
    const profiles = [['en',1280,900],['he',320,640],['ru',390,844],['nl',1280,900]];
    const viewports = copyOnly ? [...profiles, ['en',320,640], ['ru',320,640], ['nl',320,640]] : profiles;
    for (const [lang,width,height] of viewports) {
        if (process.env.SETTINGS_HELP_LANG && process.env.SETTINGS_HELP_LANG !== lang) continue;
        const touch = width < 600;
        const context = await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
        await context.addInitScript(language=>{
            localStorage.setItem('userLanguage',language);
            localStorage.setItem('colorGridOpeningChoice','false');
        },lang);
        const page = await context.newPage(), errors = [];
        page.setDefaultTimeout(6000);
        page.on('pageerror',error=>errors.push(error.message));
        await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
        const ready = async ()=>{
            await page.waitForFunction(()=>window.simulationHelpTest?.ready).catch(error=>{
                throw new Error(errors.join("\n") || error.message);
            });
            await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close()));
        };
        await ready();
        const open = key=>page.evaluate(key=>simulationHelpTest.open(key),key);
        const toggle = page.locator('#simulationSettingsHelpToggle');
        const tap = locator=>touch ? locator.tap() : locator.click();
        const openDisplay = async ()=>{
            await open('technicians');
            await tap(page.locator('#btnConfigureSettings'));
            await tap(page.locator('#btnConfigureDisplay'));
            await toggle.waitFor({state:'visible'});
        };
        const closeTechnicians = ()=>tap(page.locator('#btnTechnicianCloseTop'));
        const updatedDialogs = {
            ink:'#inkSettingsDialog', vorticesCycle:'#vorticesCycleDialog',
            fibonacci:'#fibonacciTuningDialog', wind:'#windSettingsDialog'
        };
        const help = key=>page.locator(updatedDialogs[key] ? updatedDialogs[key]+' .simulation-settings-help'
            : '[data-simulation-settings-help="'+key+'"]');
        const close = key=>tap(help(key).locator('xpath=..').locator('.simulation-settings-close'));
        const newKeys = ['pulseSparks','network','dla','contour','cymatics'];
        const patternKeys = ['crystal','octagonal','pinwheel-map','apollonian','voronoi'];
        const updatedKeys = [...patternKeys,'polyrhythm','polyrhythmCircles','magnet'];
        const latestKeys = ['brightness','islands','erosion','gravitationalSort','nudgeBrighter','tree'];
        const finalKeys = ['turing','ink','vorticesCycle','fibonacci','wind','contourAction'];
        const finalOnly = process.env.SETTINGS_HELP_FINAL_ONLY === '1';
        const cycleKeys = ['gameOfLife','sandpile','spiral',...newKeys,...updatedKeys,...latestKeys,'oil',...finalKeys];
        const collapsibleKeys = cycleKeys.filter(key=>key!=='spiral');
        const dynamicKeys = Object.keys(copy).filter(key=>key.startsWith('magnet_') || key.endsWith('Rotation') ||
            ['golden-waves','corners','recursive','bloom','circular-turbine2','circular-left','circular-a','circular-tornado','circular-black_hole',
                'contrast','erosionForward','erosionSideways','gravityCenter','gravityLine','nudgeBackward','treeRegular','treeLush'].includes(key));
        const polishOnly = process.env.SETTINGS_HELP_POLISH_ONLY === '1';
        const keys = copyOnly ? ['ink','wind'] : polishOnly ? ['wind','dla','contour','ink','cymatics','tree','apollonian','voronoi','polyrhythm','polyrhythmCircles'] :
            finalOnly ? finalKeys : process.env.SETTINGS_HELP_EXPANSION_ONLY ? ['polyrhythm','polyrhythmCircles',...latestKeys] :
            process.env.SETTINGS_HELP_PATTERNS_ONLY ? updatedKeys :
            process.env.SETTINGS_HELP_CYCLES_ONLY ? cycleKeys : [...Object.keys(copy).filter(key=>!dynamicKeys.includes(key)), 'wind'];
        const screenshotKeys = [...cycleKeys];
        await openDisplay();
        assert(await toggle.isChecked(),'enabled on a fresh browser');
        await closeTechnicians();

        for (const key of keys) {
            await open(key);
            const note = help(key);
            await note.waitFor({state:'visible'});
            const modeKey = await note.getAttribute('data-simulation-settings-help');
            const expectedCopy = key === 'wind' ? translations.wind_mode_paint_note[lang] :
                copy[key === 'ink' ? 'ink' : modeKey][lang];
            assert.equal(await note.locator('.simulation-settings-help-copy').textContent(), expectedCopy,key);
            const preview = note.locator('.simulation-settings-preview');
            const frames = preview.locator('img');
            await frames.first().scrollIntoViewIfNeeded();
            await page.waitForFunction(key => [...document.querySelectorAll(
                `[data-simulation-settings-help="${key}"] img`)].every(img => img.naturalWidth > 0), key);
            assert.equal(await frames.count(), 2);
            for (const button of await preview.locator('button').all()) {
                const example = await button.getAttribute('data-example');
                await tap(button);
                assert.equal(await preview.getAttribute('data-example'), example);
                assert.equal(await button.getAttribute('aria-pressed'), 'true');
            }
            assert(await note.evaluate(el => {
                const copy = el.querySelector('.simulation-settings-help-copy');
                return el.closest('dialog, [role=dialog]')?.getAttribute('aria-describedby').split(/\s+/).includes(copy.id);
            }));
            if (cycleKeys.includes(key)) {
                const headerOrder = await note.evaluate(el => {
                    const row = el.previousElementSibling;
                    return row.matches('[data-settings-cycle-intro]') &&
                        row.previousElementSibling.matches('.simulation-settings-header');
                });
                assert(headerOrder, key + ' shows the cycle above the intro');
                assert.equal(await preview.locator('button').count(), 0);
            }
            if (!collapsibleKeys.includes(key)) {
                assert.equal(await note.locator('summary').count(),0,key+' retains its plain help card');
            }
            if (collapsibleKeys.includes(key)) {
                const disclosure = note.locator('summary');
                const fullCard = await note.boundingBox();
                assert.equal(await disclosure.getAttribute('aria-label'), translations.simulation_intro_collapse[lang]);
                const copyText = note.locator('.simulation-settings-help-copy');
                const described = () => note.evaluate(card=>{
                    const id = card.querySelector('p').id;
                    return (card.closest('dialog, [role=dialog]').getAttribute('aria-describedby') ?? '').split(' ').includes(id);
                });
                await tap(disclosure);
                await copyText.waitFor({state:'hidden'});
                await frames.first().waitFor({state:'hidden'});
                assert((await note.boundingBox()).height < fullCard.height / 2,key+' frees vertical space');
                assert.equal(await disclosure.textContent(), translations.simulation_intro_label[lang]);
                await page.waitForFunction(() => [...document.querySelectorAll('details.simulation-settings-help:not([open]):not([hidden])')].every(card =>
                    !card.closest('dialog, [role=dialog]').getAttribute('aria-describedby')?.split(' ').includes(card.querySelector('p').id)));
                assert.equal(await described(),false);
                await page.screenshot({path:path.join(artifacts,lang+'-'+key+'-collapsed.png'),animations:'disabled'});
                await close(key);
                if (key === 'gameOfLife') {
                    await page.waitForFunction(() => document.getElementById('gameOfLifeSettingsModal').style.display === 'none');
                }
                await note.waitFor({state:'hidden'});
                await open(key);
                await disclosure.waitFor({state:'visible'});
                assert(await copyText.isHidden(),key+' stays collapsed when reopened');
                if (touch) await tap(disclosure);
                else await disclosure.press('Enter');
                await copyText.waitFor({state:'visible'});
                await page.waitForFunction(modeKey => {
                    const card = document.querySelector(`[data-simulation-settings-help="${modeKey}"]`);
                    return card.closest('dialog, [role=dialog]').getAttribute('aria-describedby')?.split(' ').includes(card.querySelector('p').id);
                }, modeKey);
                assert.equal(await described(),true);
            }
            if (finalKeys.includes(key)) {
                const dialog = note.locator('xpath=..');
                const row = dialog.locator('[data-settings-cycle-intro]');
                const choose = locator => tap(row.locator(locator));
                const currentHelp = () => note.getAttribute('data-simulation-settings-help');
                if (['turing','contourAction'].includes(key)) {
                    assert.equal(await row.locator('svg').count(),1);
                    assert.equal(await row.locator('button').count(),0);
                }
                if (key==='ink') {
                    assert.equal(await row.locator('button').count(),3);
                    assert.equal(await dialog.locator('[data-preset]').count(),5);
                    await choose('[data-cycle-preset=thick]');
                    assert.equal(await currentHelp(),'ink-thick');
                    assert.equal(await note.locator('.simulation-settings-help-copy').textContent(),copy.ink[lang]);
                    assert.equal(await dialog.locator('#ink-viscosity').inputValue(),'100');
                    const viscosity = dialog.locator('.ink-setting-row:has(#ink-viscosity)');
                    assert(await viscosity.locator('[data-step="1"]').isDisabled());
                    await tap(viscosity.locator('[data-step="-1"]'));
                    assert.equal(await viscosity.locator('output').textContent(),'99%');
                    await tap(viscosity.locator('[data-step="1"]'));
                    assert.equal(await dialog.locator('[data-preset=thick]').getAttribute('aria-pressed'),'true');
                    assert.equal(await dialog.locator('input[type=range]:visible').count(),0);
                }
                if (key==='wind') {
                    await choose('[data-mode=ripple]');
                    assert.equal(await currentHelp(),'wind-ripple');
                    assert.equal(await note.locator('.simulation-settings-help-copy').textContent(),translations.wind_mode_ripple_note[lang]);
                    assert(await dialog.locator('#wind_strength').isVisible());
                    assert.equal(await dialog.locator('.wind-settings-field p, [data-reset-note]').count(),0);
                    assert(await dialog.locator('.wind-settings-note').isHidden());
                    const lines = await note.locator('.simulation-settings-help-copy').evaluate(text =>
                        text.getBoundingClientRect().height / parseFloat(getComputedStyle(text).lineHeight));
                    assert(lines <= 2.05, `Local Ripple wraps to ${lines} lines in ${lang} at ${width}px`);
                    await choose('[data-mode=displace]');
                    assert.equal(await currentHelp(),'wind-displace');
                }
                if (key==='vorticesCycle') {
                    await choose('[data-mode=tornado]');
                    assert.equal(await currentHelp(),'circular-tornado');
                    assert.equal(await row.locator('.settings-cycle-current').textContent(),translations.spiral_tornado[lang]);
                }
                if (key==='fibonacci') {
                    const mode = () => page.evaluate(()=>simulationHelpTest.patternState().mode);
                    assert.equal(await mode(),'golden-waves');
                    assert.deepEqual(await row.locator('[data-mode]').evaluateAll(buttons=>buttons.map(button=>button.dataset.mode)),
                        ['golden-waves','corners','recursive','bloom']);
                    await choose('[data-mode=corners]');
                    const branchLimit=dialog.locator('#fibonacciTuning_branchLimit');
                    await branchLimit.evaluate(input=>{input.value='6';input.dispatchEvent(new Event('input',{bubbles:true}));});
                    await choose('[data-mode=recursive]');
                    assert.equal(await branchLimit.inputValue(),'6');
                    await choose('[data-mode=bloom]');
                    assert.equal(await currentHelp(),'bloom');
                    assert(await dialog.locator('[data-bloom-pattern]').isVisible());
                    await choose('[data-mode=golden-waves]');
                    assert(await dialog.locator('#fibonacciTuning_sourceCount').isVisible());
                    await choose('[data-mode=corners]');
                    assert.equal(await branchLimit.inputValue(),'6');
                    assert.equal(await mode(),'golden-waves');
                    await tap(dialog.locator('[type=submit]'));
                    await note.waitFor({state:'hidden'});
                    assert.equal(await mode(),'corners');
                    await open(key);
                }
                await frames.last().evaluate(img=>img.decode());
                assert.equal(await preview.locator('button').count(),0);
            }
            if (patternKeys.includes(key)) {
                const form = page.locator('#fibonacciTuningDialog form');
                const cycle = form.locator('[data-settings-cycle-intro]');
                if (key === 'crystal') {
                    const before = await page.evaluate(()=>simulationHelpTest.patternState());
                    const combinedOctagonal = cycle.locator('[data-mode=octagonal]');
                    assert.deepEqual(await cycle.locator('[data-mode]').evaluateAll(buttons=>buttons.map(button=>button.dataset.mode)),['crystal','octagonal','pinwheel-map']);
                    await tap(form.locator('[data-crystal-preset=classic]'));
                    await tap(combinedOctagonal);
                    assert.equal(await form.locator('.simulation-settings-help-copy').textContent(),copy.octagonal[lang]);
                    assert.equal(await cycle.locator('.settings-cycle-current').textContent(),translations.tuning_octagonal_title[lang]);
                    const edges = form.locator('#fibonacciTuning_crystalEdges');
                    await edges.evaluate(input=>{input.value='175';input.dispatchEvent(new Event('input',{bubbles:true}));});
                    await tap(cycle.locator('[data-mode=pinwheel-map]'));
                    assert.equal(await form.locator('.simulation-settings-help-copy').textContent(),copy['pinwheel-map'][lang]);
                    await tap(combinedOctagonal);
                    assert.equal(await edges.inputValue(),'175');
                    assert.deepEqual(await page.evaluate(()=>simulationHelpTest.patternState()),before,'switching tessellation slots only edits the draft');
                    await tap(form.locator('[type=submit]'));
                    await form.locator('xpath=..').waitFor({state:'hidden'});
                    const after=await page.evaluate(()=>simulationHelpTest.patternState());
                    assert.equal(after.mode,'octagonal');
                    assert.equal(after.maps.octagonal.crystalEdges,175);
                    assert.equal(after.crystal.tileSize,2,'the Penrose edit is saved with the octagonal draft');
                    assert.deepEqual(after.artwork,before.artwork);
                    assert.equal(after.history,before.history);
                    await open('crystal');
                } else {
                    assert.equal(await cycle.locator('svg').count(),1);
                    assert.equal(await cycle.locator('button').count(),0);
                    if (key==='apollonian' || key==='voronoi') {
                        assert.equal(await form.locator('input[type=range]:visible').count(),0);
                        assert.equal(await form.locator('.settings-range-stepper:visible').count(),4);
                        const growth = form.locator('.tuning-field:has(#fibonacciTuning_growthSpeed)');
                        const auto = growth.locator('[data-growth-auto]');
                        if (!(await auto.isChecked())) await tap(auto);
                        assert(await growth.locator('[data-step="1"]').isDisabled());
                        await tap(auto);
                        for (const row of await form.locator('.tuning-field:has(.settings-range-stepper:visible)').all()) {
                            const input = row.locator('input[type=range]');
                            const start = Number(await input.inputValue());
                            const step = Number(await input.getAttribute('step'));
                            const plus = row.locator('[data-step="1"]');
                            const delta = await plus.isEnabled() ? 1 : -1;
                            await tap(row.locator(`[data-step="${delta}"]`));
                            assert.equal(Number(await input.inputValue()),start + delta * step);
                            await tap(row.locator(`[data-step="${-delta}"]`));
                            assert.equal(Number(await input.inputValue()),start);
                        }
                        assert(!(await form.locator('#fibonacciTuning_tileSize').isVisible()));
                    }
                }
            }
            if (key === 'polyrhythm' || key === 'polyrhythmCircles') {
                const form = page.locator('#polyrhythmSettingsDialog form');
                const isCircle = key === 'polyrhythmCircles';
                assert.equal(await form.locator('input[type=range]').count(),0);
                const perimeter = form.locator('#polyrhythm-perimeterWidth');
                const stepper = form.locator('.polyrhythm-number-row:has(#polyrhythm-perimeterWidth)');
                const value = Number(await perimeter.inputValue());
                const delta = await stepper.locator('[data-step="1"]').isEnabled() ? 1 : -1;
                await tap(stepper.locator(`[data-step="${delta}"]`));
                assert.equal(Number(await perimeter.inputValue()),value + delta * Number(await perimeter.getAttribute('step')));
                await tap(stepper.locator(`[data-step="${-delta}"]`));
                const before=await page.evaluate(()=>simulationHelpTest.rhythmState());
                const toolbar=form.locator('.polyrhythm-cycle-toolbar');
                const offsets=await toolbar.locator('.polyrhythm-cycle-item:visible').evaluateAll(items=>items.map(item=>{
                    const center = element => {
                        const rect=element.getBoundingClientRect();
                        return rect.left + rect.width / 2;
                    };
                    const glyph=item.querySelector('g[display="inline"]');
                    const box=glyph.getBBox();
                    const inkCenter=new DOMPoint(box.x+box.width/2,box.y+box.height/2).matrixTransform(glyph.getScreenCTM()).x;
                    return Math.abs(inkCenter - center(item.querySelector('input')));
                }));
                assert(offsets.every(offset=>offset<0.25),key+' centers each cycle-membership dot below its icon: '+offsets);
                const slots=await toolbar.locator('button:visible').evaluateAll(buttons=>buttons.map(b=>Number(b.dataset.cycleSlot)));
                assert.deepEqual(slots,isCircle ? [4,5,6] : [1,0,3,2]);
                assert.equal(await form.locator('h2').textContent(),translations[isCircle?'polyrhythm_circles':'polyrhythm_squares'][lang]);
                const rotationSlot=isCircle?6:1;
                await tap(toolbar.locator(`[data-cycle-slot="${rotationSlot}"]`));
                assert.equal(await form.locator('.simulation-settings-help-copy').textContent(),copy[isCircle?'polyrhythmCircleRotation':'polyrhythmSquareRotation'][lang]);
                await form.locator('.simulation-settings-preview img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
                assert.equal(await form.locator('[name=blockRotationOnly]').isChecked(),true);
                assert.deepEqual(await page.evaluate(()=>simulationHelpTest.rhythmState()),before);
                await tap(form.locator('[data-cancel]'));
                assert.deepEqual(await page.evaluate(()=>simulationHelpTest.rhythmState()),before);
                await page.evaluate(key=>simulationHelpTest.openPolyrhythm(key,false),key);
                assert.deepEqual(await toolbar.locator('button:visible').evaluateAll(buttons=>buttons.map(b=>Number(b.dataset.cycleSlot))),slots);
            }
            if (key === 'magnet') {
                const panel = page.locator('#magnetSettingsModal .magnet-settings-panel');
                const before=await page.evaluate(()=>simulationHelpTest.magnetState());
                const toolbar=panel.locator('#magnetMethodContainer');
                for (const method of ['field_cosmic_magnet','cosmic_magnet','field_magnet','time_magnet','expand','magnet']) {
                    await tap(toolbar.locator(`[data-method="${method}"]`));
                    assert.equal(await panel.locator('.settings-cycle-current').textContent(),translations['magnet_method_'+method][lang]);
                    assert.equal(await panel.locator('.simulation-settings-help-copy').textContent(),copy[method==='magnet'?method:'magnet_'+method][lang]);
                    await panel.locator('.simulation-settings-preview img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
                    assert.equal(await panel.locator('#magnetAnchorLimit').isVisible(),!method.startsWith('field_'));
                }
                assert.deepEqual(await page.evaluate(()=>simulationHelpTest.magnetState()),before);
            }
            if (key === 'gameOfLife' || key === 'sandpile') {
                const toolbar = note.locator('xpath=preceding-sibling::*[1]');
                const liveBefore = await page.evaluate(key=>simulationHelpTest.liveCycle(key), key);
                const slot = toolbar.locator('[data-cycle-slot]');
                const after = frames.last();
                await tap(slot.nth(0));
                const firstSample = await after.getAttribute('src');
                await tap(slot.nth(1));
                assert.equal(await slot.nth(1).getAttribute('aria-pressed'), 'true');
                assert.equal(await after.getAttribute('src'), firstSample);
                assert.equal(await note.locator('p').count(), 1, key+' intro contains only the original copy');
                const resetStyle = await toolbar.locator('.cycle-reset-dot').evaluate(button=>{
                    const dot = getComputedStyle(button, '::before');
                    return [dot.content, dot.width, dot.height, dot.borderRadius, dot.backgroundColor];
                });
                assert.deepEqual(resetStyle,['""','6px','6px','50%','rgb(213, 170, 72)']);
                const fields = key === 'gameOfLife' ? {birth:'#golBirthChipsContainer', survival:'#golSurvivalChipsContainer'} :
                    {awakening:'#chiAwakeningChipsContainer', flow:'#chiFlowChipsContainer'};
                for (const [field, selector] of Object.entries(fields)) {
                    const active = await page.locator(selector+' .active').allTextContents();
                    assert.deepEqual(active.map(Number), liveBefore.slots[1][field]);
                }
                if (key === 'gameOfLife') {
                    await toolbar.locator('#btnGolGenetics').waitFor({state:'visible'});
                    await toolbar.locator('#btnGolDeadColor').waitFor({state:'visible'});
                }
                const liveAfter = await page.evaluate(key=>simulationHelpTest.liveCycle(key), key);
                assert.deepEqual(liveAfter,liveBefore,key+' cycling only updates the draft');
            }
            if (newKeys.includes(key)) {
                const panel = note.locator('xpath=..');
                const toolbar = note.locator('xpath=preceding-sibling::*[1]');
                const state = () => page.evaluate(key=>simulationHelpTest.cycleDialogState(key),key);
                const before = await state();
                const edit = {
                    pulseSparks:async () => {
                        const buttons = toolbar.locator('[data-cycle-slot]');
                        assert.equal(await buttons.count(),3);
                        const index = (before.settings+1)%3;
                        await tap(buttons.nth(index));
                        assert.equal(await buttons.nth(index).getAttribute('aria-pressed'),'true');
                        return index;
                    },
                    network:async () => {
                        assert.equal(await toolbar.locator('svg.network-spatial-icon').count(),1);
                        assert.equal(await toolbar.locator('button').count(),0);
                        const mode = before.settings === 'luminance' ? 'auto' : 'luminance';
                        await tap(panel.locator(`[data-network-background="${mode}"]`));
                        return mode;
                    },
                    dla:async () => {
                        assert.equal(await panel.locator('#dlaTuning_batchSizeNote').count(),0);
                        assert.equal(await toolbar.locator('button svg').count(),2);
                        const mode = before.settings === 'genetics' ? 'no-genetics' : 'genetics';
                        const button = toolbar.locator(`[data-mode="${mode}"]`);
                        await tap(button);
                        assert.equal(await button.getAttribute('aria-pressed'),'true');
                        assert.equal(await button.locator('svg').getAttribute('fill'),mode==='no-genetics'?'none':'currentColor');
                        assert.equal(await toolbar.locator('.settings-cycle-current').textContent(),translations['tuning_mode_'+mode][lang]);
                        return mode;
                    },
                    contour:async () => {
                        const all = toolbar.locator('[data-cracks-area=all]');
                        const dead = toolbar.locator('[data-cracks-area=dead]');
                        const strength = panel.locator('#cracksMaterialStrength');
                        const increase = panel.locator('#cracksMaterialStrength-increase');
                        const decrease = panel.locator('#cracksMaterialStrength-decrease');
                        const current = toolbar.locator('.settings-cycle-current');
                        assert.equal(await panel.locator('.cracks-stepper').count(),4);
                        assert.equal(await panel.locator('input[type=range]').count(),0);
                        assert.equal(await panel.locator('.cracks-preset-name:visible').count(),5);
                        assert.equal(await panel.locator('.cracks-settings-body > section').first().getAttribute('aria-labelledby'),'cracksPresetsTitle');
                        const dimensions = () => panel.evaluate(form=>{
                            const dialog = form.closest('dialog');
                            const body = form.querySelector('.cracks-settings-body');
                            return [dialog.offsetWidth,dialog.offsetHeight,form.scrollHeight,body.scrollHeight];
                        });
                        for (const [mode, button] of [['all',all],['dead',dead]]) {
                            assert.equal((await button.textContent()).trim(),'');
                            assert.equal(await button.getAttribute('aria-label'),translations['cracks_area_'+mode][lang]);
                        }
                        await tap(all);
                        assert.equal(await current.textContent(),translations.cracks_area_all[lang]);
                        const original = Number.parseInt(await strength.textContent(),10);
                        const lower = original >= 100;
                        await tap(lower ? decrease : increase);
                        const adjusted = (original + (lower ? -5 : 5))+'%';
                        assert.equal(await strength.textContent(),adjusted);
                        const fullSize = await dimensions();
                        await tap(dead);
                        assert.equal(await current.textContent(),translations.cracks_area_dead[lang]);
                        assert(await strength.isVisible());
                        assert(await increase.isDisabled());
                        assert(await decrease.isDisabled());
                        assert.deepEqual(await dimensions(),fullSize);
                        assert.equal(await strength.textContent(),adjusted);
                        await tap(all);
                        const restore = lower ? increase : decrease;
                        assert(await restore.isEnabled());
                        assert.equal(await strength.textContent(),adjusted);
                        assert.deepEqual(await dimensions(),fullSize);
                        await tap(restore);
                        const next = before.settings === 'dead' ? 'all' : 'dead';
                        await tap(next === 'all' ? all : dead);
                        return next;
                    },
                    cymatics:async () => {
                        assert.equal(await toolbar.locator('[data-cymatics-map]:visible').count(),7);
                        await tap(toolbar.locator('[data-cymatics-map=cosmic]'));
                        assert.equal(await panel.locator('output[for=cymaticsFrequency]').textContent(),'800 Hz');
                        assert.equal(await panel.locator('#cymaticsStrength').inputValue(),'10');
                        const mark = toolbar.locator('input[data-resonance-cycle=heart]');
                        if (!(await mark.isChecked())) await tap(mark.locator('xpath=..'));
                        assert.equal(await toolbar.locator('[data-cymatics-map=cosmic]').getAttribute('aria-pressed'),'true');
                        const resonanceButton = toolbar.locator('[data-cymatics-map=cosmic]');
                        const style = await resonanceButton.evaluate(button=>{
                            const computed=getComputedStyle(button);
                            return {cycle:button.classList.contains('cycle-slot-button'),border:computed.borderTopWidth};
                        });
                        assert.deepEqual(style,{cycle:true,border:'0px'});
                        assert.equal(await toolbar.locator('[data-cymatics-map][aria-pressed="true"]').count(),1);
                        assert.equal(await panel.locator('#cymaticsFrequency').getAttribute('type'),'range');
                        assert.equal(await panel.locator('#cymaticsStrength').getAttribute('type'),'range');
                        return {version:6,cycle:[...new Set([...before.settings.cycle,7])]};
                    }
                }[key];
                const expected = await edit();
                assert.deepEqual(await state(),before,key+' leaves live state untouched during editing');
                await tap(panel.locator('[data-cancel]'));
                await note.waitFor({state:'hidden'});
                assert.deepEqual(await state(),before,key+' Cancel discards the draft');
                await open(key);
                await note.waitFor({state:'visible'});
                await edit();
                await tap(panel.locator('[type=submit]'));
                await note.waitFor({state:'hidden'});
                const saved = await state();
                if (key === 'cymatics') {
                    assert.equal(saved.settings.version,expected.version);
                    assert.deepEqual([...saved.settings.cycle].sort(),[...expected.cycle].sort());
                } else assert.equal(saved.settings,expected);
                assert.deepEqual(saved.board,before.board,key+' Save preserves the drawing');
                assert.deepEqual(saved.histories,before.histories,key+' Save preserves drawing history');
                await open(key);
                await note.waitFor({state:'visible'});
            }
            if (key === 'spiral') {
                assert.equal(await note.locator('xpath=..').locator('h2').textContent(), 'The Orb');
                const toolbar = note.locator('xpath=preceding-sibling::*[1]');
                const diamond = toolbar.locator('[data-method=radial]');
                const octagon = toolbar.locator('[data-method=down]');
                await tap(diamond);
                const diamondImage = await frames.last().getAttribute('src');
                await tap(octagon);
                assert.equal(await octagon.getAttribute('aria-pressed'), 'true');
                assert.equal(await note.locator('.simulation-settings-help-copy').textContent(), copy.spiral[lang]);
                assert.equal(await frames.last().getAttribute('src'),diamondImage);
            }
            if (latestKeys.includes(key)) {
                const ids = {brightness:'brightnessEvoTuningDialog',islands:'islandsTuningDialog',
                    erosion:'erosionSettingsDialog',gravitationalSort:'gravitationalSortSettingsModal',
                    nudgeBrighter:'nudgeSettingsDialog',tree:'treeSettingsDialog'};
                const dialog=page.locator('#'+ids[key]);
                const toolbar=dialog.locator('[data-settings-cycle-intro]');
                const state=()=>page.evaluate(key=>simulationHelpTest.moreSettingsState(key),key);
                const before=await state();
                const choose=async (selector,helpKey)=>{
                    await tap(toolbar.locator(selector));
                    assert.equal(await dialog.locator('.simulation-settings-help-copy').textContent(),copy[helpKey][lang]);
                    await dialog.locator('.simulation-settings-preview img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
                    assert.equal(await toolbar.locator(selector).getAttribute('aria-pressed'),'true');
                };
                if (key==='brightness') {
                    await choose('[data-mode=contrast]','contrast');
                    assert(await dialog.locator('#brightnessEvoTuning_contrast').isVisible());
                    assert(await dialog.locator('#brightnessEvoTuning_smoothing').isHidden());
                    await choose('[data-mode=brightness]','brightness');
                    assert(await dialog.locator('#brightnessEvoTuning_smoothing').isVisible());
                } else if (key==='islands') {
                    const activity=dialog.locator('#islandsTuning_activity');
                    await activity.evaluate(input=>{input.value='.18';input.dispatchEvent(new Event('input',{bubbles:true}));});
                    await choose('[data-mode=oil]','oil');
                    assert(await activity.isHidden());
                    await tap(dialog.locator('[data-preset=pearls]'));
                    const oil=await dialog.locator('#oil-tension').textContent();
                    await choose('[data-mode=classic]','islands');
                    assert.equal(await activity.inputValue(),'0.18');
                    await choose('[data-mode=oil]','oil');
                    assert.equal(await dialog.locator('#oil-tension').textContent(),oil);
                    assert.deepEqual(await state(),before,'both Islands modes remain drafts');
                    await tap(dialog.locator('[type=submit]'));
                    await dialog.waitFor({state:'hidden'});
                    const after=await state();
                    assert.equal(after.mode,'oil');
                    assert.equal(after.activity,.18);
                    assert.equal(after.oil.tension,Number.parseInt(oil,10));
                    await open('islands');
                } else if (key==='erosion') {
                    await choose('[data-erosion-mode=legacy]','erosionSideways');
                    assert(await dialog.locator('#erosionEvents').isDisabled());
                    await choose('[data-erosion-mode=channels-solid]','erosionForward');
                    assert(await dialog.locator('#erosionEvents').isEnabled());
                    await choose('[data-erosion-mode=channels]','erosion');
                } else if (key==='gravitationalSort') {
                    const membership=toolbar.locator('input[data-gravity-cycle=center_x]');
                    const initial=await membership.isChecked();
                    await choose('[data-direction=center_x]','gravityCenter');
                    assert.equal(await membership.isChecked(),initial);
                    await tap(membership.locator('xpath=..'));
                    assert.notEqual(await membership.isChecked(),initial);
                    assert.equal(await toolbar.locator('[data-direction=center_x]').getAttribute('aria-pressed'),'true');
                    await choose('[data-direction=triangle_gravity]','gravityLine');
                    assert.deepEqual(await state(),before,'direction and membership are separate drafts');
                    await tap(dialog.locator('#btnGsSettingsSave'));
                    await dialog.waitFor({state:'hidden'});
                    assert.equal((await state()).mode,'triangle_gravity');
                    assert.equal((await state()).cycle.includes('center_x'),!initial);
                    await open('gravitationalSort');
                } else if (key==='nudgeBrighter') {
                    await choose('[data-nudge-mode=nudgeDarker]','nudgeBackward');
                    assert.equal((await state()).mode,'nudgeDarker');
                    assert.deepEqual((await state()).timing,before.timing);
                    await choose('[data-nudge-mode=nudgeBrighter]','nudgeBrighter');
                } else {
                    await choose('[data-mode=living-h]','treeLush');
                    assert.equal(await dialog.locator('.settings-cycle-current').textContent(),translations['tree_mode_living-h'][lang]);
                    await tap(dialog.locator('[data-tree-preset]').last());
                    await choose('[data-mode=living-f]','treeRegular');
                    await tap(dialog.locator('[data-tree-preset]').last());
                    assert.deepEqual(await state(),before,'editing Tree presets leaves the active tree alone');
                    await tap(dialog.locator('[type=submit]'));
                    await dialog.waitFor({state:'hidden'});
                    const saved=await state();
                    assert.equal(saved.mode,'living-f');
                    assert.notDeepEqual(saved.lushH,before.lushH);
                    assert.notDeepEqual(saved.living,before.living);
                    await open('tree');
                }
                if (!['islands','tree','gravitationalSort'].includes(key)) assert.deepEqual(await state(),before,key+' leaves settings untouched while editing');
            }
            const layout = await note.evaluate(el=>{
                const heading = el.parentElement.querySelector('.simulation-settings-header');
                const headingBounds = heading.getBoundingClientRect();
                const bounds = el.getBoundingClientRect();
                const title = heading.querySelector('h2');
                const titleBounds = title.getBoundingClientRect();
                const closeBounds = heading.querySelector('.simulation-settings-close').getBoundingClientRect();
                const style = getComputedStyle(el);
                return {
                    centered: Math.abs((titleBounds.left+titleBounds.right)-(headingBounds.left+headingBounds.right))<2,
                    rightClose: closeBounds.left >= titleBounds.right && closeBounds.right >= headingBounds.right - 13,
                    ivory: style.color === 'rgb(38, 41, 33)' && style.backgroundColor === 'rgb(252, 247, 233)',
                    title: (heading.matches('h2') ? heading : heading.querySelector('h2')).textContent.trim(),
                    ordered: heading.matches('h2, header') && bounds.top >= headingBounds.bottom - 1,
                    withinWidth: bounds.left >= -1 && bounds.right <= document.documentElement.clientWidth + 1,
                    readable: parseFloat(getComputedStyle(el.querySelector('.simulation-settings-help-copy')).fontSize) >= 14
                };
            });
            assert(layout.ordered && layout.withinWidth && layout.readable,key+' fits below its title');
            assert(layout.centered && layout.rightClose,key+' centers its title and keeps the close control on the right');
            assert(layout.ivory,key+' uses the ivory treatment');
            assert(layout.title && !/settings|rules|הגדרות|חוקים|настройк|правил|instelling|regels/i.test(layout.title),
                key+' shows only its name: '+layout.title);
            if (screenshotKeys.includes(key)) {
                await page.screenshot({path:path.join(artifacts,lang+'-'+key+'.png'),animations:'disabled'});
            }
            await close(key);
            await note.waitFor({state:'hidden'});
        }

        await page.evaluate(()=>simulationHelpTest.expandedGeometric(false));
        await open('spiral');
        if (!finalOnly && !polishOnly && !copyOnly) {
            const geom = help('spiral');
            const row = geom.locator('xpath=preceding-sibling::*[1]');
            await tap(row.locator('[data-method=radial]'));
            assert.equal(await page.locator('#geometricFlowCycleHint').textContent(),translations.geometric_flow_cycle_hint[lang]);
            await page.locator('#geometricFlowCycleHint').waitFor({state:'visible'});
            const membership = row.locator('label:has(input[value=radial])');
            const checked = await membership.locator('input').isChecked();
            await tap(membership);
            assert.notEqual(await membership.locator('input').isChecked(), checked);
            assert.equal(await row.locator('[data-method=radial]').getAttribute('aria-pressed'), 'true');
            await close('spiral');
            await page.evaluate(()=>simulationHelpTest.expandedGeometric(true));
            await open('spiral');
            await row.locator('[data-method=turbine2]').waitFor({state:'visible'});
            assert.equal(await row.locator('.cycle-slot-button:visible').count(), 5);
            assert.equal(await row.locator('input:visible').count(), 0);
            await page.locator('#geometricFlowCycleHint').waitFor({state:'hidden'});
            assert.equal(await row.locator('#geometricFlowCycleOptions').getAttribute('aria-describedby'),null);
            for (const shape of ['turbine2','black_hole','pinwheel']) {
                await tap(row.locator(`[data-method="${shape}"]`));
                assert.equal(await geom.locator('.simulation-settings-help-copy').textContent(),copy.spiral[lang]);
                await geom.locator('img').last().evaluate(img=>img.decode());
            }
            await close('spiral');
            await page.evaluate(()=>simulationHelpTest.expandedGeometric(false));

        }
        if (!finalOnly && !polishOnly && !copyOnly && !process.env.SETTINGS_HELP_CYCLES_ONLY) for (const [kind,mode,dialogId,titleKey] of [
            ['wind',null,'windSettingsDialog','wind_settings'],
            ['tree','classic','treeSettingsDialog','help_tree'],
            ['tree','living-f','treeSettingsDialog','help_tree'],
            ['tree','living-h','treeSettingsDialog','help_tree'],
            ['fibonacci','recursive','fibonacciTuningDialog','tuning_fibonacci_title'],
            ['fibonacci','corners','fibonacciTuningDialog','tuning_fibonacci_title'],
            ['fibonacci','bloom','fibonacciTuningDialog','tuning_fibonacci_title']
        ]) {
            await page.evaluate(([kind,mode])=>simulationHelpTest.openModeTitle(kind,mode),[kind,mode]);
            const dialog=page.locator('#'+dialogId);
            await dialog.waitFor({state:'visible'});
            assert.equal((await dialog.locator('h2').textContent()).trim(),translations[titleKey][lang],kind+' title');
            if (kind === 'tree') {
                const preview = dialog.locator('.simulation-settings-preview');
                assert.equal(await preview.getAttribute('data-example'), mode === 'living-h' ? 'tree-lush' : 'tree-regular');
                await preview.waitFor({state:'visible'});
            }
            await dialog.evaluate(el=>el.close());
        }

        await openDisplay();
        await tap(toggle);
        assert(!(await toggle.isChecked()));
        await closeTechnicians();
        await page.reload({waitUntil:'domcontentloaded',timeout:30000});
        await ready();
        await openDisplay();
        assert(!(await toggle.isChecked()),'the switch stays off after reload');
        await closeTechnicians();
        for (const key of keys) {
            await open(key);
            const note = help(key);
            assert(await note.evaluate(el=>el.hidden),key+' help stays hidden');
            assert(!(await note.isVisible()),key+' help takes up no visible space');
            if (cycleKeys.includes(key)) await note.locator('xpath=preceding-sibling::*[1]').waitFor({state:'visible'});
            if (['ink','network'].includes(key)) {
                assert(await page.locator('dialog[open] [data-description]').isVisible(),key+' keeps its existing description');
            }
            assert(await note.evaluate(el=>Boolean(el.parentElement.getClientRects().length)),key+' settings still open');
            await close(key);
        }
        await openDisplay();
        await tap(toggle);
        await closeTechnicians();
        await open(keys[0]);
        await help(keys[0]).waitFor({state:'visible'});
        assert.deepEqual(errors,[]);
        console.log(lang, width, keys.length, 'localized settings introductions, default On, Off after reload and re-enable passed');
        await context.close();
    }
} finally {
    await browser.close();
    await new Promise(resolve=>server.close(resolve));
}
