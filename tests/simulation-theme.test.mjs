import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { defaultWorkspaceSettings, serializeWorkspaceSettings, deserializeWorkspaceSettings } from '../js/workspace-settings.js';
import { validateProfileSnapshot } from '../js/profile-state.js';
const source = readFileSync(new URL('../js/simulation-theme.js', import.meta.url), 'utf8')
    .replace(/^import .*;\n/, '').replaceAll('export ', '');
const themes = ['blue', 'gold', 'teal', 'moon-silver', 'ivory', 'dark-gray'];
function harness(saved = {}, blocked = false) {
    const storage = new Map(Object.entries(saved)), attributes = new Set();
    const pulse = { handlers: {}, setAttribute() {}, addEventListener(type, fn) { this.handlers[type] = fn; } };
    const pulseValue = {};
    const makeSwitch = () => ({ checked: false, handlers: {}, addEventListener(type, fn) { this.handlers[type] = fn; } });
    const keepPlayingBorder = makeSwitch(), keepPlayingGrid = makeSwitch(), keepPausedBorder = makeSwitch(), keepPausedGrid = makeSwitch();
    const styles = new Map();
    const root = { dataset: {}, hasAttribute: k => attributes.has(k),
        toggleAttribute(k, enabled) { if (enabled) attributes.add(k); else attributes.delete(k); },
        style: { setProperty: (name, value) => styles.set(name, value) } };
    const controls = { glowPulse: pulse, glowPulseValue: pulseValue, keepPlayingDrawerBorderToggle: keepPlayingBorder, keepPlayingDrawerGridToggle: keepPlayingGrid,
        keepPausedDrawerBorderToggle: keepPausedBorder, keepPausedDrawerGridToggle: keepPausedGrid };
    const context = vm.createContext({ document: { documentElement: root,
        getElementById: id => controls[id] },
        localStorage: { getItem(k) { if (blocked) throw Error(); return storage.get(k); },
            setItem(k, v) { if (blocked) throw Error(); storage.set(k, v); } },
        getCurrentLang: () => 'he', onLanguageChange() {} });
    vm.runInContext(source, context);
    return { context, root, storage, pulse, keepPlayingBorder, keepPlayingGrid, keepPausedBorder, keepPausedGrid, styles, run: code => vm.runInContext(code, context) };
}

test('drawer visibility defaults to on and persists independently of colors', () => {
    const h = harness({ colorGridKeepSimulationDrawers: 'false' });h.run('initializeSimulationTheme()');
    assert(h.keepPlayingBorder.checked && h.keepPlayingGrid.checked);
    assert(h.root.hasAttribute('data-keep-playing-drawer-border'));
    assert(h.root.hasAttribute('data-keep-playing-drawer-grid'));
    h.keepPlayingBorder.checked = false;h.keepPlayingBorder.handlers.change();
    assert(!h.root.hasAttribute('data-keep-playing-drawer-border'));
    assert(h.root.hasAttribute('data-keep-playing-drawer-grid'));
    h.keepPlayingBorder.checked = true;h.keepPlayingBorder.handlers.change();
    h.keepPlayingGrid.checked = false;h.keepPlayingGrid.handlers.change();
    assert(h.root.hasAttribute('data-keep-playing-drawer-border'));
    assert(!h.root.hasAttribute('data-keep-playing-drawer-grid'));
    assert(h.keepPausedBorder.checked && h.keepPausedGrid.checked);
    h.keepPausedBorder.checked = false;h.keepPausedBorder.handlers.change();
    assert(!h.root.hasAttribute('data-keep-paused-drawer-border'));
    assert(h.root.hasAttribute('data-keep-paused-drawer-grid'));
    assert.equal(h.run('drawerColors.join()'), 'pine-green,blue,burgundy');
    h.run("setDrawerColor(0, 'pine-green'); setDrawerColor(1, 'ink-violet'); setDrawerColor(2, 'warm-charcoal'); setDrawerColor(2, 'ivory'); setDrawerColor(3, 'blue')");
    assert.equal(h.run("['pine-green','ink-violet','warm-charcoal'].some(isSimulationTheme)"), false);
    const reopened = harness(Object.fromEntries(h.storage));reopened.run('initializeSimulationTheme()');
    assert(reopened.keepPlayingBorder.checked && !reopened.keepPlayingGrid.checked);
    assert(!reopened.keepPausedBorder.checked && reopened.keepPausedGrid.checked);
    assert(!reopened.root.hasAttribute('data-keep-playing-drawer-grid'));
    assert(!reopened.root.hasAttribute('data-keep-paused-drawer-border'));
    assert.equal(reopened.run('drawerColors.join()'), 'pine-green,ink-violet,warm-charcoal');
    reopened.run('resetDrawerColors()');
    assert.equal(reopened.run('drawerColors.join()'), 'pine-green,blue,burgundy');
    assert.equal(reopened.storage.get('colorGridSimulationDrawerColors'), '["pine-green","blue","burgundy"]');
    const invalid = harness({colorGridSimulationDrawerColors:'["gold","invalid",null]'});
    invalid.run('initializeSimulationTheme()');
    assert.equal(invalid.run('drawerColors.join()'), 'gold,blue,burgundy');
    const blocked = harness({},true);blocked.run('initializeSimulationTheme()');assert(blocked.keepPlayingBorder.checked && blocked.keepPlayingGrid.checked);
});

test('Glow Pulse defaults to 3.2 seconds and saves the selected duration', () => {
    const h = harness();
    h.run('initializeSimulationTheme()');
    assert.equal(h.styles.get('--simulation-halo-duration'), '3.2s');
    const savedMaximum = harness({ colorGridGlowPulseSeconds: '4.8' });
    savedMaximum.run('initializeSimulationTheme()');
    assert.equal(savedMaximum.styles.get('--simulation-halo-duration'), '4.8s');
    h.pulse.value = '0';
    h.pulse.handlers.input();
    assert.equal(h.styles.get('--simulation-halo-duration'), '0.6s');
    const reload = harness(Object.fromEntries(h.storage));
    reload.run('initializeSimulationTheme()');
    assert.equal(reload.styles.get('--simulation-halo-duration'), '0.6s');
});
test('playback is gold even with a legacy device preference and restores the resting theme', () => {
    for (const rest of themes) for (const legacy of themes) {
        const h = harness({colorGridSimulationPlaybackTheme:legacy}); h.run('initializeSimulationTheme()');
        h.run(`applySimulationTheme('${rest}')`);
        assert.equal(h.root.dataset.simulationEffectiveTheme, rest);
        const saved = [...h.storage];
        h.run('setSimulationRunning(true)');
        assert.equal(h.root.dataset.simulationEffectiveTheme, 'gold');
        assert.equal(h.root.dataset.simulationTheme, rest);
        h.run('setSimulationRunning(false)');
        assert.equal(h.root.dataset.simulationEffectiveTheme, rest);
        assert.deepEqual([...h.storage], saved);
    }
});

test('fresh or blocked storage defaults to gold at rest and while running', () => {
    for (const blocked of [false, true]) {
        const h = harness({}, blocked); h.run('initializeSimulationTheme()');
        assert.equal(h.root.dataset.simulationTheme, 'gold');
        h.run('setSimulationRunning(true); applySimulationTheme("blue")');
        assert.equal(h.root.dataset.simulationEffectiveTheme, 'gold');
        h.run('setSimulationRunning(false)');
        assert.equal(h.root.dataset.simulationEffectiveTheme, 'blue');
    }
});
test('both colors round-trip through settings and profiles; legacy playback uses gold', () => {
    for (const [index, simulationTheme] of themes.entries()) {
        const simulationPlaybackTheme = themes[(index + 1) % themes.length];
        const settings = { ...defaultWorkspaceSettings(), simulationTheme, simulationPlaybackTheme };
        assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)), settings);
        const profile = validateProfileSnapshot({ settings });
        assert.equal(profile.settings.simulationTheme, simulationTheme);
        assert.equal(profile.settings.simulationPlaybackTheme, simulationPlaybackTheme);
    }
    assert.equal(validateProfileSnapshot({ settings: defaultWorkspaceSettings() }).settings.simulationPlaybackTheme, 'gold');
    assert.throws(() => serializeWorkspaceSettings({ ...defaultWorkspaceSettings(), simulationPlaybackTheme: 'red' }));
    assert.throws(() => serializeWorkspaceSettings({ ...defaultWorkspaceSettings(), simulationTheme: ['gold'] }));
});

test('retired device choices fall back independently and replace only appearance preferences', () => {
    for (const removed of ['silver', 'ice', 'pink']) {
        const h = harness({ colorGridSimulationTheme: removed, colorGridSimulationPlaybackTheme: removed, untouched: 'keep' });
        h.run('initializeSimulationTheme()');
        assert.equal(h.root.dataset.simulationTheme, 'gold');
        assert.equal(h.storage.get('colorGridSimulationTheme'), 'gold');
        assert.equal(h.storage.get('untouched'), 'keep');
    }
    const h = harness({colorGridSimulationTheme:'teal',colorGridSimulationPlaybackTheme:'pink'});
    h.run('initializeSimulationTheme()');assert.equal(h.root.dataset.simulationTheme,'teal');
    for (const removed of ['graphite', 'graphite-edge', 'graphite-dust', 'deep-blue']) {
        const h = harness({ colorGridSimulationTheme: removed, colorGridSimulationPlaybackTheme: removed });
        h.run('initializeSimulationTheme()');
        assert.equal(h.storage.get('colorGridSimulationTheme'), 'blue');
    }
});

test('old settings and profiles retain other choices while retired appearances normalize to defaults', () => {
    for (const removed of ['silver', 'ice', 'pink', 'graphite', 'graphite-edge', 'graphite-dust', 'deep-blue']) {
        const settings = {...defaultWorkspaceSettings(), simulationTheme:removed, simulationPlaybackTheme:removed};
        settings.brush.size=7;settings.startup.boardSize=27;
        const text='FYI_SETTINGS_V1\n'+JSON.stringify({version:1,settings});
        for (const normalized of [deserializeWorkspaceSettings(text),validateProfileSnapshot({settings}).settings]) {
            assert.equal(normalized.simulationTheme,'blue');assert.equal(normalized.simulationPlaybackTheme,'gold');
            assert.equal(normalized.brush.size,7);assert.equal(normalized.startup.boardSize,27);
            assert.deepEqual(normalized.rules,settings.rules);
        }
    }
    assert.throws(()=>serializeWorkspaceSettings({...defaultWorkspaceSettings(),simulationTheme:'red'}));
});
