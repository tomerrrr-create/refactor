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
            gameOfLife: modals.openGolSettingsModal, brightnessEvo: modals.openBrightnessSettingsModal,
            islands: modals.openIslandsSettingsModal, spiral: modals.openSpiralSettingsModal,
            magnet: modals.openMagnetSettingsModal, gravitationalSort: modals.openGravitationalSortSettingsModal,
            sandpile: modals.openChiFlowSettingsModal, erosion: modals.openErosionSettingsModal,
            breathe: modals.openBreatheSettingsModal, turing: modals.openTuringSettingsModal,
            cymatics: () => cymaticsSettingsUI.open(), nudgeBrighter: modals.openNudgeSettingsModal,
            network: () => networkSettingsUI.open(),
            tree: () => { selectTreeMode('classic'); treeSettingsUI.open(); },
            pulseSparks: () => pulseSettingsUI.open()
        };
        if (key === 'wind') return windSettingsUI.open();
        if (key === 'technicians') return modals.openTechnicianMenu();
        if (key === 'contourAction') return modals.openContourSettingsModal();
        if (key === 'polyrhythm') return this.openPolyrhythm();
        if (ordinary[key]) {
            if (['spiral','breathe','tree'].includes(key)) experimentalSimulations.set(key, true);
            armSimulation(key);
            return ordinary[key]();
        }
        if (key === 'oil') {
            armSimulation('islands');
            setManualIslandsMode('oil');
            return this.openOil();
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
        experimentalSimulations.set('patternsCombined', key === 'tessellations');
        activateFibonacciControl(key === 'tessellations' ? 'crystal' : key === 'fibonacci' ? 'golden-waves' : key);
        return modals.openFibonacciSettingsModal();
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
        simulationHelpTest.openOil = () => oilSettingsUI.open();
        simulationHelpTest.openPolyrhythm = () => polyrhythmSettingsUI.open();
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
    for (const [lang,width,height] of [['en',1280,900],['he',320,640],['ru',390,844],['nl',1280,900]]) {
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
        const help = key=>page.locator('[data-simulation-settings-help="'+key+'"]');
        const close = key=>tap(help(key).locator('xpath=preceding-sibling::*[1]').locator('.simulation-settings-close'));
        const keys = [...Object.keys(copy), 'wind'];
        await openDisplay();
        assert(await toggle.isChecked(),'enabled on a fresh browser');
        await closeTechnicians();

        for (const key of keys) {
            await open(key);
            const note = help(key);
            await note.waitFor({state:'visible'});
            assert.equal(await note.locator('.simulation-settings-help-copy').textContent(),
                key === 'wind' ? translations.wind_mode_paint_note[lang] : copy[key][lang],key);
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
            if (key === 'brightnessEvo') {
                const rows = await note.locator('.simulation-settings-help-mode').evaluateAll(elements =>
                    elements.map(row => {
                        const icon = row.querySelector('svg');
                        const bounds = row.getBoundingClientRect();
                        const mark = icon.getBoundingClientRect();
                        const text = row.lastElementChild.getBoundingClientRect();
                        return {
                            mode: icon.firstElementChild.dataset.brightnessIcon,
                            hiddenFromAT: icon.getAttribute('aria-hidden') === 'true',
                            visible: mark.width > 0 && mark.height > 0,
                            atStart: row.closest('[dir]').dir === 'rtl' ? mark.left >= text.right : mark.right <= text.left,
                            top: bounds.top,
                            bottom: bounds.bottom
                        };
                    })
                );
                assert.deepEqual(rows.map(row => row.mode), ['brightness', 'contrast']);
                assert(rows.every(row => row.hiddenFromAT && row.visible && row.atStart));
                assert(rows[1].top > rows[0].bottom);
            }
            const layout = await note.evaluate(el=>{
                const heading = el.previousElementSibling;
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
                    readable: parseFloat(getComputedStyle(el.querySelector('p')).fontSize) >= 14
                };
            });
            assert(layout.ordered && layout.withinWidth && layout.readable,key+' fits below its title');
            assert(layout.centered && layout.rightClose,key+' centers its title and keeps the close control on the right');
            assert(layout.ivory,key+' uses the ivory treatment');
            assert(layout.title && !/settings|rules|הגדרות|חוקים|настройк|правил|instelling|regels/i.test(layout.title),
                key+' shows only its name: '+layout.title);
            if (['brightnessEvo','pulseSparks','tree','crystal'].includes(key)) {
                await page.screenshot({path:path.join(artifacts,lang+'-'+key+'.png'),animations:'disabled'});
            }
            await close(key);
            await note.waitFor({state:'hidden'});
        }

        for (const [kind,mode,dialogId,titleKey] of [
            ['wind',null,'windSettingsDialog','wind_settings'],
            ['tree','classic','treeSettingsDialog','help_tree'],
            ['tree','living-f','treeSettingsDialog','tree_mode_living-f'],
            ['tree','living-h','treeSettingsDialog','tree_mode_living-h'],
            ['fibonacci','recursive','fibonacciTuningDialog','tuning_recursive_title'],
            ['fibonacci','corners','fibonacciTuningDialog','tuning_corners_title'],
            ['fibonacci','bloom','fibonacciTuningDialog','tuning_bloom_title']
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
            if (['oil','ink','network'].includes(key)) {
                assert(await page.locator('dialog[open] [data-description]').isVisible(),key+' keeps its existing description');
            }
            assert(await note.evaluate(el=>Boolean(el.parentElement.getClientRects().length)),key+' settings still open');
            await close(key);
        }
        await openDisplay();
        await tap(toggle);
        await closeTechnicians();
        await open('pulseSparks');
        await help('pulseSparks').waitFor({state:'visible'});
        assert.deepEqual(errors,[]);
        console.log(lang, keys.length, 'localized settings introductions, default On, Off after reload and re-enable passed');
        await context.close();
    }
} finally {
    await browser.close();
    await new Promise(resolve=>server.close(resolve));
}
