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
        const choice = page.locator('#openingChoiceDialog');
        const eclipse = page.locator('#openingEclipse');
        const continueButton = page.locator('#openingContinue');
        const veil = page.locator('#openingResetVeil');
        const gate = page.locator('#openingChoiceGate');
        const control = page.locator('#btnToggleSimMode');
        const tap = locator => mobile ? locator.tap() : locator.click();
        const coords = (x, y) => mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
        const tapAt = async locator => {
            const { x, y, width, height } = await locator.boundingBox();
            await coords(x + width / 2, y + height / 2);
        };
        const state = () => page.evaluate(() => openingTest.state());
        const boot = async (reload = false) => {
            if (reload) await page.reload();
            else await page.goto(base);
            await page.waitForFunction(() => window.openingTest?.ready);
            assert.equal(await choice.isVisible(), false, 'the menu waits for a tap');
        };
        await boot();
        assert(await gate.isVisible());
        assert(await page.locator('#openingChoiceToggle').isChecked());
        if (testDrawerNames) {
            page.setDefaultTimeout(10000);
            if (mobile) await page.setViewportSize({width:320, height:844});
            const tutorial = page.locator('#technicianSettingsScroll > #btnShowIntroStartMenu:last-child');
            const guide = page.locator('#startupIntro');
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
            await tap(gate);
            await page.keyboard.press('Escape');
            await page.evaluate(() => openingTest.openTechnicians());
            assert.equal(await tutorial.innerText(), mobile ? 'ספר הרזים' : 'The Book of Secrets');
            assert(await tutorial.evaluate(button => {
                const reset = document.getElementById('btnTechnicianOrigin');
                const panel = button.parentElement.getBoundingClientRect();
                const bounds = button.getBoundingClientRect();
                return bounds.top >= reset.getBoundingClientRect().bottom &&
                    bounds.left >= panel.left && bounds.right <= panel.right &&
                    getComputedStyle(button).color !== getComputedStyle(reset).color;
            }), 'Tutorial has its own color and fits below the reset actions');
            await tutorial.scrollIntoViewIfNeeded();
            await tap(tutorial);
            await guide.waitFor({state:'visible'});
            await tap(page.locator('#startupIntroSkip'));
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
            await tap(gate);
            await page.keyboard.press('Escape');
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
            console.log(JSON.stringify({mobile,customDrawerNames:true,tutorial:true}));
            await context.close();
            continue;
        }
        if (testIntro) {
            page.setDefaultTimeout(10000);
            const guide = page.locator('#startupIntro');
            const quick = page.locator('#introQuickStartToggle');
            const show = page.locator('#introShowToggle');
            const random = page.locator('#btnRandom');
            const colors = page.locator('#btnColorPicker');
            const palettes = page.locator('#btnPalette');
            const setup = async () => {
                await page.evaluate(() => openingTest.openTechnicians());
                await tap(page.locator('#btnConfigureAbTest'));
                const entry = page.locator('#technicianIntroEntry');
                const summary = entry.locator('summary');
                const chevron = summary.locator('.evolution-drawer-chevron');
                const arrowStyle = () => chevron.evaluate(icon => {
                    const { width, height, transform } = getComputedStyle(icon);
                    return { width, height, transform };
                });
                assert.deepEqual(await arrowStyle(), { width: '16px', height: '16px', transform: 'none' });
                await tap(summary);
                assert.equal(await entry.getAttribute('open'), '');
                assert.deepEqual(await arrowStyle(), { width: '16px', height: '16px', transform: 'matrix(-1, 0, 0, -1, 0, 0)' });
            };
            await tap(gate);
            await page.keyboard.press('Escape');
            await setup();
            assert.equal(await quick.isChecked(),false);
            assert.equal(await show.isChecked(),false);
            assert(await show.isDisabled());
            await page.evaluate(()=>openingTest.setIntroTestProfile());
            await quick.check();
            assert(await show.isEnabled());
            assert(await guide.isHidden(),'the setting applies on the next startup');
            await boot(true);
            assert(await gate.isHidden() && await guide.isHidden());
            const started=await state();
            assert.equal(started.size,249);
            assert.equal(started.paletteIndex,0,'the profile palette survives the override');
            assert.equal(started.sort,'luminance');
            assert.equal(started.separator,0);
            assert.equal(started.simulation,true);
            assert.equal(started.playing,false);
            assert.equal(started.selected,0);
            assert.equal(started.brushColor,started.firstColor);
            assert(started.pixels.every(([k,v,gold])=>k===0&&v===0&&!gold));
            assert.deepEqual(await page.evaluate(()=>openingTest.brushMode()),{wind:false,continuous:true,rainbow:false});
            const init=await page.evaluate(()=>openingTest.initSnapshot());
            assert.equal(init.board,'62001x0');
            assert.equal(init.sort,'luminance');
            assert.equal(init.n,249);
            assert.equal(init.sep,0);

            await setup();
            assert(await quick.isChecked());
            await show.check();
            await boot(true);
            assert(await guide.isVisible());
            assert(await gate.isHidden());
            assert(await colors.locator('[data-anchor-match]').count());
            const beforeBoardTap=await state();
            await tapAt(page.locator('#boardCanvas'));
            assert.deepEqual(await state(),beforeBoardTap,'the scrim prevents drawing');
            const labels = ['Colors', 'Palettes', 'Random'].map(name => page.locator('#startupIntro' + name));
            const expectStage = async index => {
                await labels[index].waitFor({state:'visible'});
                assert.equal(await page.locator('#controlsContainer > .startup-intro-target').getAttribute('id'),
                    ['btnColorPicker', 'btnPalette', 'btnRandom'][index]);
                for (let other = 0; other < labels.length; other++) {
                    assert.equal(await labels[other].isVisible(), index === other);
                }
            };
            const swipeUp = async button => {
                const {x, y, width, height} = await button.boundingBox();
                const start = {x: Math.round(x + width / 2), y: Math.round(y + height / 2)};
                const end = {...start, y: start.y - 48};
                if (mobile) {
                    const touchSession = await context.newCDPSession(page);
                    await touchSession.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[start]});
                    for (let step = 1; step <= 6; step++) {
                        const point = {x:start.x, y:start.y - 8 * step};
                        await touchSession.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[point]});
                        await page.waitForTimeout(25);
                    }
                    await touchSession.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
                    await touchSession.detach();
                    // Let Chromium finish the synthetic touch sequence before tapping in the picker.
                    await page.waitForTimeout(300);
                } else {
                    await page.mouse.move(start.x, start.y);
                    await page.mouse.down();
                    await page.mouse.move(end.x, end.y, {steps: 6});
                    await page.mouse.up();
                }
            };
            const colorModal = page.locator('#colorPickerModal');
            const paletteModal = page.locator('#paletteModal');
            await expectStage(0);
            await page.screenshot({ path: '/tmp/fyi-start-intro-' + (mobile ? 'mobile' : 'desktop') + '.png', animations: 'disabled' });
            await tap(colors);
            if (!mobile) await colors.click({button:'right'});
            assert.equal((await state()).selected,beforeBoardTap.selected);
            assert(await colorModal.isHidden());
            await swipeUp(colors);
            await colorModal.waitFor({state:'visible'});
            assert(await labels[0].isHidden());
            assert(await page.locator('#btnColorPickerPalette').isDisabled());
            const swatch = colorModal.locator('.color-swatch[data-color]:not(.is-selected)').first();
            const chosenColor = await swatch.getAttribute('data-color');
            await tap(swatch);
            await tap(page.locator('#btnColorPickerCloseTop'));
            await expectStage(1);
            assert.equal((await state()).brushColor,chosenColor);
            await tap(palettes);
            assert.equal((await state()).paletteIndex,beforeBoardTap.paletteIndex);
            assert(await paletteModal.isHidden());
            await swipeUp(palettes);
            await paletteModal.waitFor({state:'visible'});
            assert(await labels[2].isHidden());
            await tap(paletteModal.locator('.palette-choice:not(.is-current)').first());
            await tap(paletteModal.locator('#palette-apply'));
            await expectStage(2);
            assert.notEqual((await state()).paletteIndex,beforeBoardTap.paletteIndex);
            await tap(random);
            assert(await guide.isHidden());
            assert(new Set((await state()).pixels.map(([k])=>k)).size>1,'one tap fills and dismisses');
            await boot(true);
            assert(await guide.isVisible());
            await tap(page.locator('#startupIntroSkip'));
            assert(await guide.isHidden());
            assert((await state()).pixels.every(([k])=>k===0));
            await boot(true);
            await page.keyboard.press('Escape');
            assert(await guide.isHidden());
            await setup();
            assert(await show.isChecked());
            await quick.uncheck();
            assert(await show.isDisabled());
            await boot(true);
            assert(await gate.isVisible());
            assert(await guide.isHidden());
            const restored=await state();
            assert.equal(restored.size,35);
            assert.equal(restored.sort,'reversed');
            assert.equal(restored.simulation,false);
            assert.deepEqual(await page.evaluate(()=>openingTest.brushMode()),{wind:false,continuous:false,rainbow:true});
            assert(restored.separator > 0);
            await tap(gate);
            await page.keyboard.press('Escape');
            await page.evaluate(() => openingTest.openTechnicians());
            await tap(page.locator('#btnShowIntroStartMenu'));
            await expectStage(0);
            assert(await page.locator('#technicianDialog').isHidden());
            const shortcut = await state();
            assert.equal(shortcut.size,249);
            assert.equal(shortcut.separator,0);
            assert.equal(shortcut.sort,'luminance');
            assert.equal(shortcut.simulation,true);
            assert.equal(shortcut.brushColor,shortcut.firstColor);
            assert(shortcut.pixels.every(([k,v,gold])=>k===0&&v===0&&!gold));
            assert.deepEqual(await page.evaluate(()=>openingTest.brushMode()),{wind:false,continuous:true,rainbow:false});
            assert.equal((await page.evaluate(()=>openingTest.initSnapshot())).sep,0);
            await page.keyboard.press('ArrowUp');
            await colorModal.waitFor({state:'visible'});
            await page.keyboard.press('Escape');
            await expectStage(1);
            await tap(page.locator('#startupIntroSkip'));
            await page.evaluate(() => openingTest.undo());
            assert.deepEqual((await state()).pixels,restored.pixels);
            assert.equal((await state()).separator,restored.separator);
            await boot(true);
            assert(await gate.isVisible());
            assert(await guide.isHidden());
            assert.deepEqual(errors,[]);
            console.log(JSON.stringify({mobile,intro:true}));
            await context.close();
            continue;
        }
        if (testUpdates) {
            const choose = async mode => {
                await tap(gate);
                await tap(choice.locator(`[data-opening-choice="${mode}"]`));
                assert.deepEqual(await choice.locator('.opening-choice-actions button').allTextContents().then(labels => labels.map(label => label.trim())), ['Origin', 'Mine']);
            };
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
            assert(await gate.isHidden(), 'an update started in the previous release resumes directly');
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
            assert(await gate.isVisible(), 'the standard banner reload still follows normal startup');
            await choose('create');
            await tap(continueButton);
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
            assert(await gate.isVisible(), 'Technicians update returns to ordinary startup');
            assert.equal(await page.evaluate(() => localStorage.getItem('colorGridInterfaceZoom')), '91');
            assert.deepEqual(errors, []);
            console.log(JSON.stringify({ mobile, updates: true }));
            await context.close();
            continue;
        }
        const initial = await state();
        await tapAt(page.locator('#boardCanvas'));
        await choice.waitFor({ state: 'visible' });
        assert.deepEqual(await state(), initial, 'the opening tap does not draw or log');
        assert.equal(await choice.getAttribute('dir'), mobile ? 'rtl' : 'ltr');
        const labels = mobile ? ['יצירה', 'אבולוציה'] : ['Creation', 'Evolution'];
        assert.deepEqual(await choice.locator('button[data-opening-choice]').allInnerTexts(), labels);
        const transparent = 'rgba(0, 0, 0, 0)';
        const actions = choice.locator('.opening-choice-actions');
        assert(await eclipse.isHidden() && await eclipse.isDisabled(), 'Origin is hidden until a board is selected');
        assert(await continueButton.isHidden() && await continueButton.isDisabled(), 'Mine is hidden until a board is selected');
        assert.equal(await choice.getByRole('button', { name: 'Mine', exact: true }).count(), 0);
        assert.equal(await choice.getByRole('button', { name: 'Origin', exact: true }).count(), 0);
        assert.deepEqual(await choice.locator('[data-opening-choice]').evaluateAll(buttons =>
            buttons.map(button => button.getAttribute('aria-pressed'))), ['false', 'false']);
        const cardStyles = () => choice.locator('[data-opening-choice]').evaluateAll(buttons => buttons.map(button => {
            const style = getComputedStyle(button);
            return [style.backgroundColor, style.borderTopColor, style.color];
        }));
        const initialCards = [[transparent, transparent, 'rgb(203, 196, 181)'], [transparent, transparent, 'rgb(203, 196, 181)']];
        assert.deepEqual(await cardStyles(), initialCards);
        assert(await choice.evaluate(dialog => dialog === document.activeElement));
        assert.equal(await choice.evaluate(dialog => getComputedStyle(dialog).outlineStyle), 'none');
        assert.equal(await choice.locator('.glyph-special-reset').evaluate(dot =>
            getComputedStyle(dot).backgroundColor), initialCards[0][2]);
        const openingMark = choice.locator('.opening-choice-mark svg');
        assert.equal(await openingMark.innerHTML(), await control.locator('svg').innerHTML());
        assert.equal(await openingMark.evaluate(el => el.getBoundingClientRect().width), 44);
        assert.equal(await openingMark.evaluate(el => getComputedStyle(el).transform), 'none');
        const markStyle = await openingMark.evaluate(icon => {
            const options = icon.closest('dialog').querySelector('.opening-choice-options');
            return {
                stroke: parseFloat(getComputedStyle(icon).strokeWidth),
                gap: options.getBoundingClientRect().top - icon.getBoundingClientRect().bottom
            };
        });
        assert.equal(markStyle.stroke, .95);
        assert(markStyle.gap >= 19.9, 'the enlarged mark has breathing room above the board choices');
        assert.equal(await choice.locator('.opening-choice-mark').getAttribute('aria-hidden'), 'true');
        assert.equal(await choice.locator('[data-opening-choice=evolve] svg').innerHTML(),
            await page.locator('#iconGsUp').innerHTML());
        assert(await choice.locator('[data-opening-choice=create] .glyph-special-reset').isVisible());
        await page.screenshot({ path: '/tmp/fyi-start-choice-' + (mobile ? 'mobile' : 'desktop') + '.png', animations: 'disabled' });
        const dialogHeight = await choice.evaluate(el => el.offsetHeight);
        const fadeStyles = () => choice.locator('.opening-choice-mark, .opening-choice-options').evaluateAll(elements =>
            elements.map(element => {
                const { opacity, transitionDuration, transitionDelay, transitionTimingFunction } = getComputedStyle(element);
                return { opacity, transitionDuration, transitionDelay, transitionTimingFunction };
            }));
        const [markBefore, optionsBefore] = await fadeStyles();
        assert.deepEqual(markBefore, optionsBefore);
        assert.equal(markBefore.opacity, '1');
        assert.equal(markBefore.transitionDuration, mobile ? '0s' : '1.1s');
        await tap(choice.locator('[data-opening-choice=create]'));
        assert(await choice.isVisible(), 'selection keeps the modal open');
        assert(await continueButton.evaluate(button => document.activeElement === button));
        if (!mobile) {
            await page.waitForFunction(() => {
                const choices = document.querySelector('.opening-choice-options');
                const opacity = Number(getComputedStyle(choices).opacity);
                return opacity < .95 && opacity > .2;
            });
            const [markDuring, optionsDuring] = await fadeStyles();
            assert.deepEqual(markDuring, optionsDuring, 'the mark and choices dim together');
            assert.equal(markDuring.transitionDelay, '0.18s');
        }
        await page.waitForFunction(() => {
            const dialog = document.getElementById('openingChoiceDialog');
            return getComputedStyle(dialog.querySelector('.opening-choice-mark')).opacity === '0.4'
                && getComputedStyle(dialog.querySelector('.opening-choice-options')).opacity === '0.4'
                && getComputedStyle(dialog.querySelector('.opening-choice-actions')).opacity === '1'
                && getComputedStyle(dialog.querySelector('.opening-choice-mark')).color === 'rgb(141, 121, 84)';
        });
        assert.equal(await choice.evaluate(el => el.offsetHeight), dialogHeight);
        assert(await eclipse.isVisible() && await eclipse.isEnabled());
        assert(await continueButton.isVisible() && await continueButton.isEnabled());
        assert(await choice.getByRole('button', { name: 'Mine', exact: true }).isVisible());
        assert(await choice.getByRole('button', { name: 'Origin', exact: true }).isVisible());
        assert.deepEqual(await actions.locator('button').allInnerTexts(), ['Origin', 'Mine']);
        const actionBounds = await actions.boundingBox();
        const buttons = await Promise.all([eclipse.boundingBox(), continueButton.boundingBox()]);
        const centers = buttons.map(({ x, width }) => x + width / 2);
        assert(buttons.every(({ width, height }) => width >= 44 && height >= 44));
        assert(Math.abs((centers[0] + centers[1]) / 2 - (actionBounds.x + actionBounds.width / 2)) < 1);
        assert(mobile ? centers[0] > centers[1] : centers[0] < centers[1], 'Origin and Mine follow reading direction');
        assert(Math.abs(centers[1] - centers[0]) < 100, 'Mine and Origin form a compact, centered pair');
        assert.equal(await continueButton.evaluate(el => getComputedStyle(el).color), 'rgb(245, 206, 128)');
        assert.equal(await eclipse.evaluate(el => getComputedStyle(el).color), 'rgb(201, 211, 223)');
        assert.deepEqual(await actions.evaluate(el => [el, ...el.children].map(item => {
            const style = getComputedStyle(item);
            return [style.borderTopWidth, style.backgroundImage, style.backgroundColor,
                style.textShadow, style.animationName, style.transitionDuration];
        })), [mobile ? '0s' : '0.75s', '0s', '0s'].map(duration =>
            ['0px', 'none', transparent, 'none', 'none', duration]));
        if (!mobile) {
            await continueButton.hover();
            assert.equal(await continueButton.evaluate(el => getComputedStyle(el).textDecorationLine), 'underline');
            const bounds = await eclipse.boundingBox();
            await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
            await page.mouse.down();
            assert.equal(await eclipse.evaluate(el => getComputedStyle(el).color), 'rgb(255, 245, 223)');
            await page.mouse.move(0, 0);
            await page.mouse.up();
            await choice.locator('[data-opening-choice=evolve]').focus();
            await page.keyboard.press('Tab');
            assert(await eclipse.evaluate(el => el.matches(':focus-visible')));
            await page.keyboard.press('Tab');
            assert(await continueButton.evaluate(el => el.matches(':focus-visible')));
            assert.equal(await continueButton.evaluate(el => getComputedStyle(el).textDecorationLine), 'underline');
        }
        assert.equal(await choice.locator('[data-opening-choice=create]').getAttribute('aria-pressed'), 'true');
        assert.deepEqual((await cardStyles())[1], initialCards[1], 'only the clicked card receives the gold fill');
        await tap(continueButton);
        if (!mobile) {
            assert(await choice.isVisible(), 'Mine keeps the choices in place while the cover darkens');
            assert(await veil.isVisible());
        }
        await veil.waitFor({ state: 'hidden' });
        await choice.waitFor({ state: 'hidden' });
        assert.deepEqual(await state(), initial, 'Create keeps the displayed board and its history');
        assert.equal(await gate.isVisible(), false);
        await tapAt(page.locator('#boardCanvas'));
        assert.notDeepEqual((await state()).pixels, initial.pixels, 'the next tap can draw normally');

        const resetThroughOrigin = async (mode, expectedSize) => {
            await page.evaluate(() => {
                localStorage.setItem('colorGridSimulationDrawerColors', '["gold","gold","gold"]');
                localStorage.setItem('colorGridInterfaceZoom', '70');
                localStorage.setItem('colorGridProfileDraftsV1', '{"version":1}');
                localStorage.setItem('colorGridSimulationDrawerVisibility', '{"playBorder":false,"playGrid":false,"pauseBorder":false,"pauseGrid":false}');
                localStorage.setItem('foreign-storage', 'keep');
            });
            assert(await eclipse.isEnabled());
            const navigation = page.waitForEvent('framenavigated', frame => frame === page.mainFrame());
            await tap(eclipse);
            if (!mobile) {
                await veil.waitFor({ state: 'visible' });
                assert.equal(await veil.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(0, 0, 0)');
                assert.equal(await veil.locator('svg').count(), 0);
                assert.equal(await veil.evaluate(el => getComputedStyle(el).animationName), 'opening-reset-darken');
            }
            await navigation;
            await page.waitForFunction(() => window.openingTest?.ready);
            assert.equal(await gate.isVisible(), false, 'a reset skips the menu');
            assert.equal(await choice.isVisible(), false);
            assert.equal(await page.locator('#splashScreen').count(), 0);
            assert.equal(await page.locator('#appContainer').evaluate(el => el.inert), false);
            assert.equal((await state()).simulation, mode === 'evolve');
            assert.equal((await state()).size, expectedSize);
            assert(await page.evaluate(() =>
                localStorage.getItem('colorGridInterfaceZoom') !== '70' &&
                localStorage.getItem('colorGridSimulationDrawerColors') !== '["gold","gold","gold"]' &&
                localStorage.getItem('colorGridProfileDraftsV1') !== '{"version":1}' &&
                localStorage.getItem('userLanguage') === null &&
                localStorage.getItem('colorGridSimulationDrawerVisibility') === null &&
                ['playing', 'paused'].every(mode => ['border', 'grid'].every(decoration =>
                    document.documentElement.hasAttribute('data-keep-' + mode + '-drawer-' + decoration))) &&
                localStorage.getItem('foreign-storage') === 'keep' &&
                sessionStorage.getItem('colorGridEclipseResume') === null));
        };

        await boot(true);
        await tap(gate);
        assert(await eclipse.isHidden() && await eclipse.isDisabled());
        await tap(choice.locator('[data-opening-choice=create]'));
        await resetThroughOrigin('create', initial.size);
        assert.equal((await state()).paletteGroup, 'classic');

        await boot(true);
        await tap(gate);
        await tap(choice.locator('[data-opening-choice=create]'));
        await tap(choice.locator('[data-opening-choice=evolve]'));
        assert(await choice.isVisible());
        assert.equal(await choice.locator('[data-opening-choice=create]').getAttribute('aria-pressed'), 'false');
        assert.equal(await choice.locator('[data-opening-choice=evolve]').getAttribute('aria-pressed'), 'true');
        assert(!(await state()).simulation, 'Evolution waits for Mine or Origin');
        await page.screenshot({ path: '/tmp/fyi-start-selected-' + (mobile ? 'mobile' : 'desktop') + '.png', animations: 'disabled' });
        assert.equal(await choice.locator('[data-opening-choice=evolve]').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(215, 179, 110)');
        await resetThroughOrigin('evolve', 249);
        assert(['extended', 'continuous'].includes((await state()).paletteGroup));
        const checkEvolutionBoard = async () => {
            const evolved = await state();
            assert.equal(evolved.selected, 0);
            assert.equal(evolved.brushColor, evolved.firstColor);
            assert.equal(evolved.brushSize, evolved.settings.brushSize);
            assert.equal(evolved.separator, 0);
            assert(evolved.pixels.every(([color, value, gold]) =>
                color >= 0 && color <= evolved.lastColor && color === value && !gold));
            assert(new Set(evolved.pixels.map(([color]) => color)).size > 1);
            const snapshot = await page.evaluate(() => openingTest.initSnapshot());
            assert.equal(snapshot.n, evolved.size);
            assert.equal(snapshot.pal, evolved.paletteIndex);
            assert.equal(snapshot.sort, evolved.sort);
            const recordedColors = snapshot.board.split(',').flatMap(run => {
                const [count, color] = run.split('x').map(Number);
                return Array(count).fill(color);
            });
            assert.deepEqual(recordedColors, evolved.pixels.map(([color]) => color));
        };
        await checkEvolutionBoard();

        await boot(true);
        await page.evaluate(() => openingTest.customiseEvolution());
        const customized = await state();
        await tapAt(control);
        await choice.waitFor({ state: 'visible' });
        assert(!(await state()).simulation, 'the opening tap does not activate the toolbar control');
        await tap(choice.locator('[data-opening-choice=evolve]'));
        await tap(continueButton);
        if (!mobile) {
            await page.waitForFunction(() => {
                const veil = document.getElementById('openingResetVeil');
                const opacity = Number(getComputedStyle(veil).opacity);
                return veil.open && opacity < .95 && opacity > .05 && !document.getElementById('openingChoiceDialog').open;
            });
            assert.deepEqual(await page.evaluate(() => {
                const state = openingTest.state();
                return {
                    ready: state.simulation && state.size === state.settings.boardSize,
                    controlsVisible: getComputedStyle(document.getElementById('controlsContainer')).opacity === '1',
                    boardUncovered: getComputedStyle(document.getElementById('boardOverlay')).opacity === '0',
                    locked: document.getElementById('appContainer').inert
                };
            }), { ready: true, controlsVisible: true, boardUncovered: true, locked: true },
            'Mine reveals the prepared board and controls together, with input still locked');
        }
        await veil.waitFor({ state: 'hidden' });
        assert.equal(await page.locator('#appContainer').evaluate(el => el.inert), false);
        const evolved = await state();
        assert.equal(evolved.size, 35);
        assert.equal(evolved.brushSize, 3);
        assert.equal(evolved.paletteIndex, customized.paletteIndex);
        assert.equal(evolved.sort, 'reversed');
        await checkEvolutionBoard();
        assert.equal(evolved.playing, false);
        assert.equal(await gate.isVisible(), false);

        await boot(true);
        await coords(8, 8);
        await choice.waitFor({ state: 'visible' });
        await page.keyboard.press('Escape');
        await choice.waitFor({ state: 'hidden' });
        const { x, y, width, height } = await control.boundingBox();
        const start = { x: x + width / 2, y: y + height / 2 };
        if (mobile) {
            const session = await context.newCDPSession(page);
            await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
            await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...start, y: start.y - 45 }] });
            await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            await session.detach();
        } else {
            await page.mouse.move(start.x, start.y);
            await page.mouse.down();
            await page.mouse.move(start.x, start.y - 45, { steps: 4 });
            await page.mouse.up();
        }
        const tech = page.locator('#technicianDialog');
        await tech.waitFor({ state: 'visible' });
        const abTest = page.locator('#btnConfigureAbTest');
        if (await abTest.getAttribute('aria-expanded') === 'false') await abTest.press('Enter');
        assert(await page.locator('#abTestSettings #openingChoiceToggle').isVisible());
        await tap(page.locator('#openingChoiceToggle'));
        assert.equal(await page.locator('#openingChoiceToggle').isChecked(), false);
        await boot(true);
        assert.equal(await gate.isVisible(), false, 'turning the flag off skips the choice after reload');
        assert.equal(await page.locator('#openingChoiceToggle').isChecked(), false);
        const beforeSwitch = await state();
        await tap(control);
        await page.waitForFunction(() => openingTest.state().simulation);
        assert.equal(await choice.isVisible(), false);
        assert.equal((await state()).size, beforeSwitch.size, 'ordinary mode switch still retains the board');
        assert.equal((await state()).paletteIndex, beforeSwitch.paletteIndex);
        const boardControl = await control.boundingBox();
        const holdAt = { x: boardControl.x + boardControl.width / 2, y: boardControl.y + boardControl.height / 2 };
        if (mobile) {
            const session = await context.newCDPSession(page);
            await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [holdAt] });
            await page.waitForTimeout(720);
            await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            await session.detach();
        } else {
            await page.mouse.move(holdAt.x, holdAt.y);
            await page.mouse.down();
            await page.waitForTimeout(720);
            await page.mouse.up();
        }
        await page.waitForFunction(size => openingTest.state().size === size, beforeSwitch.settings.boardSize);
        const held = await state();
        assert(held.pixels.every(([color, value]) => color === 0 && value === 0),
            'a toolbar hold still prepares a dark board');
        assert.equal(held.selected, held.lastColor);
        assert.equal(held.brushSize, held.settings.brushSize);
        assert.equal(held.separator, 0);

        const reopen = page.locator('#btnReopenOpeningChoice');
        await page.evaluate(() => openingTest.openTechnicians());
        assert(await page.locator('.technician-reset-actions #btnReopenOpeningChoice').isVisible());
        assert.equal(await page.locator('#abTestSettings #btnReopenOpeningChoice').count(), 0);
        await tap(reopen);
        assert(await choice.isVisible(), 'Technicians can open the dialog with the automatic prompt off');
        assert(await choice.evaluate(dialog => dialog === document.activeElement));
        assert.equal(await choice.evaluate(dialog => getComputedStyle(dialog).outlineStyle), 'none');
        assert.equal(await choice.locator('[aria-pressed=true]').count(), 0);
        const beforeCancel = await state();
        await tap(page.locator('#btnCloseReopenedOpeningChoice'));
        await choice.waitFor({state:'hidden'});
        assert(await tech.isVisible());
        assert.deepEqual(await state(), beforeCancel);
        await tap(reopen);
        await tap(choice.locator('[data-opening-choice=create]'));
        await tap(continueButton);
        await tech.waitFor({state:'hidden'});
        const mine = await state();
        assert.equal(mine.simulation, false);
        assert.deepEqual(mine.pixels, beforeCancel.pixels);
        assert.equal(await page.locator('#openingChoiceToggle').isChecked(), false);

        // Archived palettes with 64 colors must still be replaced. Reopening
        // from Technicians also uses the same entry rule as automatic startup.
        for (const [group, count] of [['classic', 23], ['archive', 64], ['continuous', 264]]) {
            await page.evaluate(([group, count]) => {
                openingTest.selectPalette(group, count);
                openingTest.openTechnicians();
            }, [group, count]);
            const beforeMine = await state();
            assert.equal(beforeMine.paletteGroup, group);
            await tap(reopen);
            await tap(choice.locator('[data-opening-choice=evolve]'));
            await tap(continueButton);
            await page.waitForFunction(history => openingTest.state().history > history, beforeMine.history);
            const afterMine = await state();
            assert(['extended', 'continuous'].includes(afterMine.paletteGroup));
            if (group === 'continuous') assert.equal(afterMine.paletteIndex, beforeMine.paletteIndex);
            await checkEvolutionBoard();
            await tap(page.locator('#btnUndo'));
            assert.equal((await state()).paletteIndex, beforeMine.paletteIndex);
            assert.deepEqual((await state()).pixels, beforeMine.pixels);
            await tap(page.locator('#btnRedo'));
            assert.equal((await state()).paletteIndex, afterMine.paletteIndex);
            assert.deepEqual((await state()).pixels, afterMine.pixels);
        }

        for (const mode of ['evolve', 'create']) {
            if ((await state()).simulation !== (mode === 'evolve')) {
                await tap(control);
                await page.waitForFunction(mode => openingTest.state().simulation === (mode === 'evolve'), mode);
            }
            await page.evaluate(() => {
                localStorage.setItem('colorGridEvolutionDrawerLayout', 'tall');
                localStorage.setItem('colorGridEvolutionDrawerNamesV1', JSON.stringify(['Life','Orb','Geometry']));
                localStorage.setItem('colorGridOpeningChoice', 'false');
                localStorage.setItem('colorGridTestProfileOverride', 'custom');
            });
            await page.evaluate(() => openingTest.openTechnicians());
            const reloaded = page.waitForEvent('framenavigated', frame => frame === page.mainFrame());
            await tap(page.locator('#btnTechnicianOrigin'));
            await reloaded;
            await page.waitForFunction(() => window.openingTest?.ready);
            assert(await gate.isHidden());
            assert.equal((await state()).simulation, mode === 'evolve');
            assert.equal((await state()).paletteGroup, 'classic', 'direct Technicians Origin uses the factory palette');
            assert(await page.locator('#openingChoiceToggle').isChecked());
            assert.deepEqual(await page.evaluate(() => [
                'colorGridEvolutionDrawerLayout', 'colorGridEvolutionDrawerNamesV1', 'colorGridTestProfileOverride'
            ].map(key => localStorage.getItem(key))), [null, null, null]);
        }

        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ mobile, passed: true }));
        await context.close();
    }
} finally {
    await browser.close();
    server.close();
}
