import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = new URL('../dist/', import.meta.url);
let app = await readFile(new URL('js/app.js', root), 'utf8');
app = app.replace('      initializeApp();', `window.openingTest = {
    state: () => ({
        size: n, pixels: boardState.map(cell => [cell.k, cell.v, cell.isGold]),
        history: history.length, recipe: artRecipeLog.length, simulation: isSimModeActive,
        playing: isLifePlaying, selected: selectedColorIndex, lastColor: palette().length - 1,
        brushColor: selectedColor, firstColor: palette()[0],
        sort: currentSortMethod, paletteIndex: activePaletteIndex,
        paletteGroup: C.PALETTE_GROUPS.find(group => group.indexes.includes(activePaletteIndex)).id,
        brushSize, separator: separatorPx, settings: {...simulationInitSettings}
    }),
    openTechnicians: () => modals.openTechnicianMenu(),
    openEvolutionMap: () => evolutionDrawer.open(),
    brushMode: () => ({wind:windMode, continuous:isContinuousBrushOn, rainbow:isRainbowModeActive}),
    setIntroTestProfile: () => {
        startupSettings = {...startupSettings, paletteName:'Journey', boardSize:35, separatorPx:2, sortMethod:'reversed',
            fill:'light', brushColor:'rainbow', brushMode:'copy', interfaceMode:'creative'};
        persistStartup(startupSettings);
        settingsProfiles.scheduleCapture();
    },
    initSnapshot: () => JSON.parse(artRecipeLog.findLast(line => line.includes(' INIT_STATE -> ')).split(' INIT_STATE -> ')[1]),
    undo: () => undo(),
    selectPalette: (groupId, colorCount) => {
        switchToPalette(C.PALETTE_GROUPS.find(group => group.id === groupId).indexes
            .find(index => !colorCount || C.PALETTES[index].colors.length === colorCount));
    },
    customiseEvolution: () => {
        openingTest.selectPalette('extended');
        applySortMethod('reversed');
        simulationInitSettings = { ...simulationInitSettings, boardSize: 35, brushSize: 3, brushColor: 'last' };
    }
}; initializeApp().then(() => openingTest.ready = true);`);
// Palette zero is a small, non-archived palette. Make the factory draw
// deterministic to exercise the Origin fallback on both browser profiles.
app = app.replace('resolveStartupPaletteIndex(startupSettings.paletteName)',
    'resolveStartupPaletteIndex(startupSettings.paletteName, { random: () => 0 })');
if (!process.env.REAL_SPLASH) {
    for (const ms of [5000, 1500, 2000]) {
        app = app.replace('await new Promise(r => setTimeout(r, ' + ms + '));', '');
    }
}

const testUpdates = process.env.OPENING_UPDATE_ONLY === '1';
const testIntro = process.env.OPENING_INTRO_ONLY === '1';
const testDrawerNames = process.env.OPENING_DRAWER_NAMES_ONLY === '1';
let deployment = 1;
let breakInstall = false;
const server = createServer(async (req, res) => {
    try {
        const file = new URL(req.url, root).pathname.slice(1) || 'index.html';
        const type = file.endsWith('.js') ? 'text/javascript'
            : file.endsWith('.css') ? 'text/css'
            : file.endsWith('.html') ? 'text/html' : 'application/octet-stream';
        if (breakInstall && file === 'styles.css') {
            res.writeHead(503).end();
            return;
        }
        res.setHeader('Content-Type', type);
        res.setHeader('Cache-Control', 'no-store');
        const content = file === 'js/app.js' ? app : await readFile(new URL(file, root));
        if (!testUpdates) res.end(content);
        else if (file === 'service-worker.js') res.end(String(content).replace(/const VERSION = '[^']+';/, `const VERSION = 'test-${deployment}';`));
        else if (file === 'index.html') res.end(String(content).replace('<html ', `<html data-build="${deployment}" `));
        else res.end(content);
    } catch {
        res.writeHead(404);
        res.end();
    }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({
    headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox']
});

try {
    for (const mobile of [false, true]) {
        deployment = 1;
        const context = await browser.newContext({
            viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
            isMobile: mobile, hasTouch: mobile, serviceWorkers: testUpdates ? 'allow' : 'block',
            reducedMotion: mobile ? 'reduce' : 'no-preference'
        });
        await context.addInitScript(lang => {
            if (sessionStorage.getItem('testLanguageSet')) return;
            localStorage.setItem('userLanguage', lang);
            sessionStorage.setItem('testLanguageSet', 'true');
        }, mobile ? 'he' : 'en');
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const tap = locator => mobile ? locator.tap() : locator.click();
        const state = () => page.evaluate(() => openingTest.state());
        const boot = async (reload = false) => {
            if (reload) await page.reload({waitUntil:'domcontentloaded',timeout:30000});
            else await page.goto(base,{waitUntil:'domcontentloaded',timeout:30000});
            await page.waitForFunction(() => window.openingTest?.ready);
            assert.equal(await page.locator('#openingChoiceDialog, #openingChoiceGate').count(),0);
        };
        await boot();
        if (testDrawerNames) {
            page.setDefaultTimeout(10000);
            if (mobile) await page.setViewportSize({width:320, height:844});
            const name = mobile ? 'שם מגירה ארוך לבדיקה {n} $&' : 'Custom long drawer {n} $& <b>';
            const compact = page.locator('#btnEvolutionDrawerInternal .drawer-compact-symbol');
            const trigger = page.locator('#btnEvolutionDrawerInternal');
            const editor = page.locator('#drawerNameEditor1');
            const input = editor.locator('input');
            const custom = page.locator('button[aria-controls="drawerNameEditor1"]');
            const save = editor.locator('button');
            const openNames = async () => {
                await page.evaluate(() => openingTest.openTechnicians());
                await tap(page.locator('#btnConfigureAbTest'));
                await tap(page.locator('#technicianEvolutionDrawerEntry > summary'));
            };
            await openNames();
            await tap(custom);
            await input.fill(' ');
            assert(await save.isDisabled());
            await input.fill('  ' + name + '  ');
            if (mobile) await tap(save);
            else await input.press('Enter');
            assert(await editor.isHidden());
            assert.equal(await custom.getAttribute('aria-pressed'),'true');
            assert.equal(await custom.getAttribute('title'),name);
            const second = page.locator('button[aria-controls="drawerNameEditor2"]');
            await tap(second);
            await page.locator('#drawerCustomName2').fill('Orb');
            await tap(page.locator('#drawerNameEditor2 button'));
            assert.equal(await second.getAttribute('aria-pressed'),'true');
            assert.equal(await page.locator('#technicianDrawerNames fieldset').nth(1).locator('button[value="Orb"]').getAttribute('aria-pressed'),'false');
            await tap(page.locator('#evolutionDrawerLayout button[value="tall"]'));
            const footerName = page.locator('.drawer-footer-name');
            assert(await footerName.isVisible());
            assert.equal(await footerName.innerText(),name);
            assert(!(await compact.isVisible()));
            await tap(page.locator('#evolutionDrawerLayout button[value="below-frame"]'));
            assert(await compact.isVisible());
            assert(!(await footerName.isVisible()));
            await tap(page.locator('#evolutionDrawerLayout button[value="compact"]'));
            await tap(page.locator('#btnTechnicianCloseTop'));
            assert.equal(await compact.innerText(),name);
            assert((await trigger.getAttribute('aria-label')).startsWith(name + ','));
            assert(await compact.evaluate(el => el.scrollWidth > el.clientWidth && getComputedStyle(el).textOverflow === 'ellipsis'));
            await page.evaluate(() => openingTest.openEvolutionMap());
            const map = page.locator('#evolutionDrawerDialog');
            await map.waitFor({state:'visible'});
            assert.deepEqual(await map.locator('.drawer-pages h3').allTextContents(),[name,'Orb',mobile?'מגירה 3':'Drawer 3']);
            assert.equal(await map.locator('.drawer-pages h3 b').count(),0);
            await tap(map.locator('[data-cancel]'));
            await boot(true);
            await openNames();
            await tap(custom);
            assert.equal(await input.inputValue(),name);
            await input.fill('Discard me');
            await input.press('Escape');
            assert(await editor.isHidden());
            assert.equal(await custom.getAttribute('title'),name);
            await tap(page.locator('#technicianDrawerNames fieldset').first().locator('button[value=""]'));
            assert.equal(await custom.getAttribute('aria-pressed'),'false');
            assert.deepEqual(errors,[]);
            console.log(JSON.stringify({mobile,customDrawerNames:true}));
            await context.close();
            continue;
        }
        if (testIntro) {
            const guide=page.locator('#startupIntro');
            await tap(page.locator('#btnEvolutionHelp:visible, #btnTutorial:visible'));
            await tap(page.locator('#btnHelpStartGuide'));
            await guide.waitFor({state:'visible'});
            const after=await state();
            assert.equal(after.size,249);assert.equal(after.brushSize,3);assert.equal(after.sort,'luminance');
            assert.equal(after.history,0);assert.equal(after.recipe,1);
            assert.equal(await guide.getAttribute('data-stage'),'draw');
            await tap(page.locator('#btnPalette'));
            assert.equal(await guide.getAttribute('data-stage'),'draw');
            await page.keyboard.press('Escape');assert(await guide.isHidden());
            await page.evaluate(()=>localStorage.setItem('colorGridIntroShow','true'));
            await boot(true);assert(await guide.isHidden());
            assert.deepEqual(errors,[]);console.log(JSON.stringify({mobile,intro:true}));await context.close();continue;
        }
        if (testUpdates) {
            const waitForReload = async action => {
                const navigating = page.waitForEvent('framenavigated', frame => frame === page.mainFrame());
                await action();
                await navigating;
                await page.waitForFunction(() => window.openingTest?.ready);
            };
            await page.waitForFunction(() => !!navigator.serviceWorker.controller);
            await page.evaluate(() => {
                localStorage.setItem('colorGridInterfaceZoom', '91');
                sessionStorage.setItem('colorGridOpeningUpdateResume', 'evolve');
            });
            await boot(true);
            assert.equal((await state()).simulation, true);
            assert(await page.evaluate(() => sessionStorage.getItem('colorGridOpeningUpdateResume') === null));

            const discoverUpdate = () => page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
            const banner = page.locator('.pwa-update');
            deployment = 2;
            await discoverUpdate();
            await banner.waitFor({ state: 'visible' });
            assert.equal(await page.locator('html').getAttribute('data-build'), '1', 'background updates wait for acceptance');
            await waitForReload(() => tap(banner.locator('[data-update]')));
            assert.equal(await page.locator('html').getAttribute('data-build'), '2');
            await page.evaluate(() => openingTest.openTechnicians());
            const technicianUpdate = page.locator('#btnTechnicianUpdate');
            const technicianStatus = page.locator('#technicianUpdateStatus');
            const artwork = await state();
            await tap(technicianUpdate);
            await page.waitForFunction(() => !document.getElementById('btnTechnicianUpdate').disabled);
            assert.equal(await technicianStatus.textContent(), mobile ? 'הגרסה שלך עדכנית.' : 'You’re up to date.');
            assert.deepEqual(await state(), artwork, 'checking from Technicians leaves the artwork in place when current');

            await context.setOffline(true);
            await tap(technicianUpdate);
            await page.waitForFunction(() => !document.getElementById('btnTechnicianUpdate').disabled);
            assert.equal(await technicianStatus.textContent(), mobile ? 'לא ניתן לבדוק או להתקין את העדכון.' : 'Couldn’t check or install the update.');
            assert.deepEqual(await state(), artwork);
            await context.setOffline(false);

            deployment = 3;
            breakInstall = true;
            await tap(technicianUpdate);
            await page.waitForFunction(() => !document.getElementById('btnTechnicianUpdate').disabled);
            assert.equal(await page.locator('html').getAttribute('data-build'), '2', 'a partial release does not reload');
            assert.deepEqual(await state(), artwork);
            breakInstall = false;

            deployment = 4;
            await waitForReload(() => tap(technicianUpdate));
            assert.equal(await page.locator('html').getAttribute('data-build'), '4');
            assert.equal(await page.evaluate(() => localStorage.getItem('colorGridInterfaceZoom')), '91');
            assert.deepEqual(errors, []);
            console.log(JSON.stringify({ mobile, updates: true }));
            await context.close();
            continue;
        }
        await page.evaluate(() => {
            localStorage.setItem('colorGridResetFixture', 'remove-me');
            localStorage.setItem('unrelatedResetFixture', 'keep-me');
            openingTest.openTechnicians();
        });
        await tap(page.locator('#btnConfigureSettings'));
        const navigating = page.waitForEvent('framenavigated', frame => frame === page.mainFrame());
        await tap(page.locator('#btnTechnicianOrigin'));
        await navigating;
        await page.waitForFunction(() => window.openingTest?.ready, null, {timeout:30000});
        assert.equal(await page.evaluate(() => localStorage.getItem('colorGridResetFixture')),null);
        assert.equal(await page.evaluate(() => localStorage.getItem('unrelatedResetFixture')),'keep-me');
        assert.equal((await state()).simulation,true);
        assert.deepEqual(errors,[]);
        console.log(JSON.stringify({mobile,hardReset:true}));
        await context.close();
    }
} finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
}
