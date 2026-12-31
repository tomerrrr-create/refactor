import { validateEvolutionSlots, parkTessellationModes, placePolyrhythmCircles } from '../js/evolution-drawer-settings.js';
import { INITIAL_CRACKS_GROWTH, DEFAULT_CRACKS_GROWTH } from '../js/cracks-settings.js';
import { INITIAL_EVOLUTION_TUNING, validateEvolutionTuning } from '../js/evolution-tuning.js';
import { POLYRHYTHM_PRESETS, validatePolyrhythmCycle } from '../js/simulations/polyrhythm.js';
import { STARTUP_PROFILE_KEY } from '../js/startup-profile.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createProfileState, defaultProfileSnapshots, factoryProfileSnapshot, loadProfileStartup, PROFILE_STORAGE_KEY, readProfileFile, validateProfileSnapshot } from '../js/profile-state.js';
import { CHI_FLOW_PRESETS, GAME_OF_LIFE_PRESETS } from '../js/constants.js';
import { defaultWorkspaceSettings, deserializeWorkspaceSettings, serializeWorkspaceSettings } from '../js/workspace-settings.js';
import { DEFAULT_SORT_CYCLE, LEGACY_DEFAULT_SORT_CYCLE, PREVIOUS_DEFAULT_SORT_CYCLE } from '../js/sort-cycle-settings.js';

const initial = () => { const settings = defaultWorkspaceSettings(); settings.sortCycle = [...DEFAULT_SORT_CYCLE]; settings.nudgeIntervalMs = 35; settings.simulationInit.brushSize = 1; settings.startup.separatorPx = 5; settings.rules.erosion.erosionStages = { 'channels-solid': 0, channels: 0 }; return { settings: { ...settings, simulationTheme: 'blue' } }; };
// Historical upgrade fixtures carry the completed reset marker so they exercise
// incremental upgrades independently; the forced reset has its own regression suite.
const storage = () => {
    const data = new Map();
    return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
};
const change = (value, apply) => { const next = structuredClone(value); apply(next.settings); return next; };

function withCurrentProfileThreeDefaults(snapshot) {
    const factory = factoryProfileSnapshot(2).settings;
    return validateProfileSnapshot(change(snapshot, settings => {
        settings.evolutionSlots = factory.evolutionSlots;
        (settings.simulationPreferences ??= {}).circularCycle = factory.simulationPreferences.circularCycle;
    }));
}

test('Polyrhythm changes reopen only after saving the profile', () => {
    const disk = storage();
    const profile = createProfileState(initial(), disk);
    const before = profile.draft();
    const edited = change(before, settings => {
        const slots = validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
        slots[3].enabled = false;
        slots[1].rotation.size = 6;
        slots[1].smoothTransition = true;
        slots[1].rotationFramesOnly = false;
        slots[2].ratio.vertical = 7;
        settings.cycles.polyrhythm = slots;
        settings.polyrhythmBlockGroups = {
            squares:{enabled:true,size:11,disableShift:true,centerBlocks:false,perimeterWidth:2},
            circles:{enabled:false,size:3,disableShift:false,centerBlocks:true,perimeterWidth:1}
        };
    });
    profile.capture(edited);
    assert.deepEqual(profile.draft().settings.cycles.polyrhythm, edited.settings.cycles.polyrhythm);
    assert.deepEqual(profile.draft().settings.polyrhythmBlockGroups, edited.settings.polyrhythmBlockGroups);
    const unsaved = createProfileState(initial(), disk).draft().settings;
    assert.deepEqual(unsaved.cycles.polyrhythm, before.settings.cycles.polyrhythm);
    assert.equal(unsaved.polyrhythmBlockGroups, undefined);
    profile.save();
    const reopened = createProfileState(initial(), disk);
    assert.deepEqual(reopened.draft().settings.cycles.polyrhythm, edited.settings.cycles.polyrhythm);
    assert.equal(reopened.draft(1).settings.cycles.polyrhythm, undefined);
    assert.deepEqual(reopened.draft().settings.polyrhythmBlockGroups, edited.settings.polyrhythmBlockGroups);
    assert.equal(reopened.draft(1).settings.polyrhythmBlockGroups, undefined);
});

test('previously autosaved Polyrhythm drafts stay saved after the migration', () => {
    const disk = storage();
    const profile = createProfileState(initial(), disk);
    profile.persist();
    const stored = JSON.parse(disk.getItem(PROFILE_STORAGE_KEY));
    stored.defaultsVersion = 24;
    const cycle = validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
    cycle[1].rotation.size = 6;
    stored.profiles[0].draft.settings.cycles.polyrhythm = cycle;
    disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify(stored));
    const migrated = createProfileState(initial(), disk);
    assert.deepEqual(migrated.draft().settings.cycles.polyrhythm, cycle);
    const edited = change(migrated.draft(), settings => { settings.cycles.polyrhythm[1].rotation.size = 9; });
    migrated.capture(edited);
    assert.deepEqual(createProfileState(initial(), disk).draft().settings.cycles.polyrhythm, cycle);
});

test('factory sort defaults upgrade once and preserve edited profiles and legacy settings files', () => {
    const disk = storage();
    const fresh = createProfileState(initial(), disk);
    for (const index of [0, 1, 2]) assert.deepEqual(fresh.draft(index).settings.sortCycle, DEFAULT_SORT_CYCLE);

    const custom = ['hue', 'dark-rainbow', 'luminance'];
    const stored = JSON.parse(disk.getItem(PROFILE_STORAGE_KEY));
    stored.defaultsVersion = 20;
    stored.profiles[0].saved.settings.sortCycle = [...LEGACY_DEFAULT_SORT_CYCLE];
    stored.profiles[0].draft.settings.sortCycle = [...LEGACY_DEFAULT_SORT_CYCLE];
    stored.profiles[1].draft.settings.sortCycle = custom;
    stored.profiles[2].saved.settings.sortCycle = [...PREVIOUS_DEFAULT_SORT_CYCLE];
    stored.profiles[2].draft.settings.sortCycle = [...PREVIOUS_DEFAULT_SORT_CYCLE];
    Object.assign(stored.profiles[0].saved.settings.simulationPreferences ??= {},{cycleLayoutVersion:1,resonanceCycle:[3,4,1,7,6]});
    Object.assign(stored.profiles[0].draft.settings.simulationPreferences ??= {},{cycleLayoutVersion:1,resonanceCycle:[3,4,1,7,6]});
    Object.assign(stored.profiles[1].draft.settings.simulationPreferences ??= {},{cycleLayoutVersion:1,resonanceCycle:[3,7]});
    disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify(stored));
    const upgraded = createProfileState(initial(), disk);
    assert.deepEqual(upgraded.draft(0).settings.sortCycle, DEFAULT_SORT_CYCLE);
    assert.deepEqual(upgraded.draft(1).settings.sortCycle, custom);
    assert.deepEqual(upgraded.draft(2).settings.sortCycle, DEFAULT_SORT_CYCLE);
    assert.deepEqual(upgraded.draft(0).settings.simulationPreferences.resonanceCycle,[3,6]);
    assert.deepEqual(upgraded.draft(1).settings.simulationPreferences.resonanceCycle,[3,7]);
    assert.equal(JSON.parse(disk.getItem(PROFILE_STORAGE_KEY)).defaultsVersion, 27);
    const oldCycle = change(upgraded.draft(), settings => { settings.sortCycle = [...LEGACY_DEFAULT_SORT_CYCLE]; });
    upgraded.replace(oldCycle);
    assert.deepEqual(createProfileState(initial(), disk).draft().settings.sortCycle, LEGACY_DEFAULT_SORT_CYCLE);
    const legacyFile = 'FYI_SETTINGS_V1\n{"version":1,"settings":{}}';
    assert.deepEqual(deserializeWorkspaceSettings(legacyFile).sortCycle, LEGACY_DEFAULT_SORT_CYCLE);
});

test('initial slots are independent, select 1, and compare actual settings including reverted changes', () => {
    const state = createProfileState(initial(), storage());
    assert.equal(state.selected, 0);
    assert.deepEqual([0, 1, 2].map(i => state.dirty(i)), [false, false, false]);
    const baseline = state.draft(); state.observe(baseline);
    const edited = change(baseline, s => { s.nudgeIntervalMs = 25; });
    assert(state.capture(edited));
    assert.equal(state.dirty(0), true);
    assert.equal(state.draft(1).settings.nudgeIntervalMs, 35);
    state.capture(baseline);
    assert.equal(state.dirty(0), false);
    const copy = state.draft(); copy.settings.nudgeIntervalMs = 1;
    assert.equal(state.draft().settings.nudgeIntervalMs, 35);
});

test('session switching keeps edits but reopening restores only explicitly saved simulations', () => {
    const disk = storage();
    const state = createProfileState(initial(), disk);
    for (let i = 0; i < 3; i++) {
        state.select(i); state.observe(state.draft());
        state.capture(change(state.draft(), s => { s.nudgeIntervalMs = (i + 1) * 20; }));
    }
    assert.deepEqual([0,1,2].map(i=>state.draft(i).settings.nudgeIntervalMs),[20,40,60]);
    state.save(); // Only profile 3 is explicitly saved.
    const reopened = createProfileState(initial(), disk);
    assert(reopened.restored);
    assert.equal(reopened.selected, 2);
    assert.deepEqual([0, 1, 2].map(i => reopened.draft(i).settings.nudgeIntervalMs), [35, 35, 60]);
    assert.deepEqual([0, 1, 2].map(i => reopened.dirty(i)), [false, false, false]);
    reopened.save();
    const again = createProfileState(initial(), disk);
    assert.deepEqual([0, 1, 2].map(i => again.dirty(i)), [false, false, false]);
});

test('file replacement affects only the active profile and becomes a clean saved baseline', () => {
    const state = createProfileState(initial(), storage());
    state.capture(change(initial(), s => { s.brush.size = 9; }));
    state.select(1); state.observe(state.draft());
    const file = readProfileFile(serializeWorkspaceSettings(change(initial(), s => { s.nudgeIntervalMs = 45; }).settings));
    state.replace(file);
    assert.equal(state.draft().settings.nudgeIntervalMs, 45);
    assert.equal(state.dirty(1), false);
    assert.equal(state.draft(0).settings.brush.size, 9);
    assert(state.dirty(0));
    for (const invalid of ['{}', 'FYI_SETTINGS_V2\n{}', 'FYI_SETTINGS_V1\n{', '[00:00:00] INIT_STATE -> {}']) {
        assert.throws(() => readProfileFile(invalid));
    }
    assert.equal(state.draft().settings.nudgeIntervalMs, 45);
});

test('macro settings never enter drafts, including later manual edits after playback', () => {
    const state = createProfileState(initial(), storage());
    state.beginReplay(initial());
    const replay = change(initial(), s => { s.nudgeIntervalMs = 1; s.rules.gravity.strength = .25; s.cycles.gameOfLife[2].birth = [1]; });
    assert.equal(state.capture(replay), false);
    state.endReplay(replay);
    state.capture(replay);
    assert.equal(state.dirty(0), false);
    state.capture(change(replay, s => { s.brush.size = 5; s.cycles.gameOfLife[0].birth = [2]; }));
    assert.equal(state.draft().settings.brush.size, 5);
    assert.equal(state.draft().settings.nudgeIntervalMs, 35);
    assert.deepEqual(state.draft().settings.cycles.gameOfLife[2], initial().settings.cycles.gameOfLife[2]);
    assert.deepEqual(state.draft().settings.cycles.gameOfLife[0].birth, [2]);
});

test('invalid storage cannot inject snapshots, and storage failure keeps session drafts working', () => {
    const disk = storage(); disk.setItem(PROFILE_STORAGE_KEY, '{');
    const recovered = createProfileState(initial(), disk);
    assert.equal(recovered.storageError, false); assert.equal(recovered.selected, 0);
    const blocked = { getItem() { throw Error('blocked'); }, setItem() { throw Error('quota'); } };
    const state = createProfileState(initial(), blocked);
    state.capture(change(initial(), s => { s.brush.size = 7; }));
    assert.equal(state.draft().settings.brush.size, 7);
    assert(state.storageError);
    assert.equal(state.save(), false);
    assert.equal(state.dirty(0), false);
    assert.throws(() => state.select(3));
});

test('personal rules and cycle source identity remain independent from named presets across reopen', () => {
    const disk = storage();
    const snapshot = initial();
    snapshot.identity = {
        gameOfLife: { index: 1, sources: ['custom-0', 'yours', 'custom-2'], yoursRules: { survival: [1], birth: [3] } },
        chiFlow: { index: 2, sources: ['custom-0', 'custom-1', 'yours'], yoursRules: { awakening: [2], flow: [3], reach: 4 } }
    };
    const state = createProfileState(snapshot, disk);
    state.replace(snapshot);
    state.persist();
    const reopened = createProfileState(initial(), disk);
    assert.deepEqual(reopened.draft().identity, snapshot.identity);
    state.capture({ ...snapshot, identity: { ...snapshot.identity,
        gameOfLife: { ...snapshot.identity.gameOfLife, index: 2 } } });
    assert(state.dirty(0));
    state.capture(snapshot);
    assert.equal(state.dirty(0), false);
});

test('failed replay completion resumes normal profile capture without accepting invalid settings',()=>{
    for(const throwsDuringCapture of [false,true]){
        const state=createProfileState(initial(),storage()), before=state.draft();state.beginReplay(initial());
        const invalid=change(initial(),s=>{s.rules.dla.mode='genetics';});
        assert.throws(()=>state.endReplay(throwsDuringCapture?()=>{throw Error('capture failed');}:invalid));
        assert.deepEqual(state.draft(),before);
        const edited=change(initial(),s=>{s.brush.size=5;});
        assert.equal(state.capture(edited),true);assert.equal(state.draft().settings.brush.size,5);
    }
});

test('factory profiles keep unspecified settings and have distinct startup, sort, theme and Chi Flow defaults', () => {
    const snapshots = defaultProfileSnapshots(initial());
    const [one, two, three] = snapshots.map(snapshot => snapshot.settings);
    const expected = initial().settings;
    expected.simulationTheme = 'gold';
    expected.sortStripAllMethods = false;
    expected.simulationStripAutoplay = false;
    expected.evolutionOrientedLayout = true;
    expected.evolutionSlots = factoryProfileSnapshot(0).settings.evolutionSlots;
    expected.simulationPreferences = { circularCycle: ['turbine2', 'black_hole'], cycleLayoutVersion: 1, gravityCycleVersion: 3 };
    expected.simulationPlaybackTheme = 'gold';
    expected.rules.erosion.erosionStages.channels = 4;
    Object.assign(expected.startup, { paletteName: '@random', fill: 'random', brushColor: 'first', separatorPx: 0, boardSize: 249, symmetry: 'off', interfaceMode:'simulation', skipOpeningChoice:true });
    expected.cycles.chiFlow = ['Nova', 'Harmony', 'Ripples'].map(name => structuredClone(CHI_FLOW_PRESETS[name]));
    assert.deepEqual(one, expected);
    assert.equal(two.startup.paletteName, '@random');
    assert.equal(two.startup.fill, 'random');
    assert.equal(three.startup.paletteName, 'Ancient 264');
    assert.equal(three.startup.fill, 'random');
    assert.equal(three.startup.boardSize, 15);
    assert.equal(three.startup.separatorPx, 0);
    assert.equal(three.startup.brushSize, 1);
    assert.equal(three.brush.size, 1);
    assert.deepEqual(snapshots.map(s => s.settings.simulationTheme), ['gold', 'gold', 'teal']);
    assert.deepEqual(two.cycles.chiFlow, one.cycles.chiFlow);
    assert.deepEqual(three.cycles.chiFlow.map(r => r.flow), [[1], [3, 5, 7], [4, 5, 6, 7, 8]]);
    assert(three.cycles.chiFlow.every(r => r.reachPercent === 400));
    for (const settings of [two, three]) {
        assert.equal(settings.startup.interfaceMode, settings === two ? 'creative' : 'simulation');
        assert.deepEqual({ ...settings.rules, erosion: one.rules.erosion }, one.rules);
        assert.equal(settings.simulationInit.boardSize, one.simulationInit.boardSize);
        assert.deepEqual(settings.smoothing, one.smoothing);
        assert.deepEqual(settings.cycles.gameOfLife.slice(1), one.cycles.gameOfLife.slice(1));
        if (settings === two) assert.deepEqual(settings.cycles.gameOfLife[0], one.cycles.gameOfLife[0]);
    }
    assert.deepEqual(three.sortCycle, one.sortCycle);
    assert.deepEqual(two.sortCycle, one.sortCycle);
});

test('legacy untouched copies receive new defaults once, while edited profiles and drafts survive', () => {
    const disk = storage();
    const old = initial(); delete old.settings.simulationTheme;
    const legacy = { profileOneStartupVersion: 1, version: 1, selected: 1, profiles: [0, 1, 2].map(() => ({ saved: structuredClone(old), draft: structuredClone(old) })) };
    legacy.profiles[2].draft.settings.brush.size = 9;
    disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify(legacy));
    const state = createProfileState(initial(), disk);
    assert.equal(state.selected, 1);
    assert.equal(state.draft(1).settings.startup.paletteName, '@random');
    assert.equal(state.dirty(1), false);
    assert.equal(state.draft(2).settings.brush.size, 9);
    assert.equal(state.dirty(2), true);
    assert.equal(state.draft(2).settings.simulationTheme, 'teal');
    state.persist();
    const reopened = createProfileState(initial(), disk);
    assert.deepEqual(reopened.draft(2), state.draft(2));
});

test('profile themes survive switching, saving and reopening independently', () => {
    const disk = storage();
    const state = createProfileState(initial(), disk);
    for (let i = 0; i < 3; i++) {
        state.select(i); state.observe(state.draft());
        state.capture(change(state.draft(), s => { s.simulationTheme = ['teal', 'blue', 'gold'][i]; }));
        state.save();
    }
    const reopened = createProfileState(initial(), disk);
    assert.deepEqual([0, 1, 2].map(i => reopened.draft(i).settings.simulationTheme), ['teal', 'blue', 'gold']);
    assert.deepEqual([0, 1, 2].map(i => reopened.dirty(i)), [false, false, false]);
});

test('factory reset restores the selected profile independently of personal saved settings', () => {
    const disk = storage();
    const custom = change(initial(), s => {
        s.brush.size = 9;
        s.nudgeIntervalMs = 20;
        s.smoothing.display = false;
    });
    // Existing personal baselines must never become factory reset defaults.
    const state = createProfileState(custom, disk);
    for (const index of [1, 2, 0]) {
        const otherProfiles = [0, 1, 2].map(i => state.draft(i));
        state.select(index);
        state.replace(factoryProfileSnapshot(index));
        assert.equal(state.dirty(index), false);
        assert.equal(state.draft().settings.brush.size, 1);
        assert.equal(state.draft().settings.nudgeIntervalMs, 35);
        assert.equal(state.draft().settings.smoothing.display, true);
        for (const other of [0, 1, 2].filter(i => i !== index)) assert.deepEqual(state.draft(other), otherProfiles[other]);
        assert.deepEqual(createProfileState(initial(), disk).draft(), factoryProfileSnapshot(index));
    }
    assert.deepEqual([0, 1, 2].map(i => factoryProfileSnapshot(i).settings.simulationTheme), ['gold', 'gold', 'teal']);
    for (const index of [0, 1, 2]) {
        const preferences = factoryProfileSnapshot(index).settings.simulationPreferences;
        assert.equal(preferences.geometricFlowVisible, true);
        assert.equal(preferences.breatheVisible, false);
        assert.equal(preferences.fibonacciVisible, true);
        assert.equal(preferences.rememberSimulationModes, true);
    }
    assert.equal(factoryProfileSnapshot(1).settings.startup.paletteName, '@random');
    assert.equal(factoryProfileSnapshot(2).settings.startup.paletteName, 'Ancient 264');
    assert.throws(() => factoryProfileSnapshot(3));
});

test('profile initialization and opening use the requested brushes, color meanings and symmetry', () => {
    const snapshots = [0, 1, 2].map(factoryProfileSnapshot);
    assert.deepEqual(snapshots.map(s => s.settings.simulationInit.brushSize), [1, 1, 1]);
    assert.deepEqual(snapshots.map(s => s.settings.startup.brushSize), [1, 1, 1]);
    assert.deepEqual(snapshots.map(s => s.settings.brush.size), [1, 1, 1]);
    const second = snapshots[1].settings;
    assert.deepEqual(second.simulationInit, snapshots[0].settings.simulationInit);
    assert.equal(second.simulationInit.brushColor, snapshots[0].settings.simulationInit.brushColor);
    assert.equal(second.startup.brushColor, 'none');
    assert.equal(second.brush.symmetry, 'off');
    assert.equal(snapshots[2].settings.simulationInit.brushColor, 'rainbow');
    assert.equal(snapshots[2].settings.startup.brushColor, 'lightest');
});

test('existing default brushes update once while saved personal sizes survive', () => {
    const disk = storage();
    const profiles = [0, 1, 2].map(i => ({ saved: factoryProfileSnapshot(i, {legacyOrder:true}), draft: factoryProfileSnapshot(i, {legacyOrder:true}) }));
    for (const profile of profiles) for (const kind of ['saved', 'draft']) {
        const settings = profile[kind].settings;
        settings.simulationInit = { boardSize: 249, brushSize: 7 };
        settings.startup.brushSize = 1; settings.startup.brushColor = 'none';
        settings.brush.size = 1;
    }
    profiles[2].draft.settings.simulationInit.brushSize = 9;
    disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ profileOneStartupVersion: 1, version: 1, defaultsVersion: 1, selected: 1, profiles }));
    const state = createProfileState(initial(), disk);
    assert.equal(state.draft(0).settings.simulationInit.brushSize, 1);
    assert.equal(state.draft(1).settings.simulationInit.brushSize, 1);
    assert.equal(state.draft(2).settings.simulationInit.brushSize, 9);
    assert.equal(state.dirty(0), false); assert.equal(state.dirty(1), false); assert.equal(state.dirty(2), true);
    state.persist();
    assert.deepEqual(createProfileState(initial(), disk).draft(2), state.draft(2));
});

test('factory erosion defaults map UI stages I/V, III/V and IV/V to both carving modes', () => {
    assert.deepEqual([0, 1, 2].map(i => factoryProfileSnapshot(i).settings.rules.erosion.erosionStages), [
        { 'channels-solid': 0, channels: 4 },
        { 'channels-solid': 0, channels: 4 },
        { 'channels-solid': 3, channels: 4 }
    ]);
});

test('erosion defaults migrate once and retain personal per-mode and legacy acceleration values', () => {
    const disk = storage();
    const profiles = [0, 1, 2].map(index => ({ saved: factoryProfileSnapshot(index, {legacyOrder:true}), draft: factoryProfileSnapshot(index, {legacyOrder:true}) }));
    for (const profile of profiles) for (const kind of ['saved', 'draft']) delete profile[kind].settings.rules.erosion.erosionStages;
    for(const kind of ['saved','draft']) profiles[1][kind].settings.rules.erosion.erosionStages = { channels: 1 };
    for(const kind of ['saved','draft']) profiles[2][kind].settings.rules.erosion.erosionEvents = 7;
    disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ profileOneStartupVersion: 1, version: 1, defaultsVersion: 2, selected: 1, profiles }));
    const state = createProfileState(initial(), disk);
    assert.deepEqual(state.draft(0).settings.rules.erosion.erosionStages, { 'channels-solid': 0, channels: 4 });
    assert.deepEqual(state.draft(1).settings.rules.erosion.erosionStages, { 'channels-solid': 0, channels: 1 });
    assert.equal(state.draft(2).settings.rules.erosion.erosionEvents, 7);
    assert.equal(state.draft(2).settings.rules.erosion.erosionStages, undefined);
    state.persist();
    assert.deepEqual(createProfileState(initial(), disk).draft(1), state.draft(1));
});

test('startup resolves profile separators and board size before rendering, including old saved defaults', () => {
    const disk = storage();
    const profiles = [0, 1, 2].map(i => ({ saved: factoryProfileSnapshot(i, {legacyOrder:true}), draft: factoryProfileSnapshot(i, {legacyOrder:true}) }));
    for (const profile of profiles) for (const kind of ['saved', 'draft']) {
        profile[kind].settings.startup.separatorPx = 2;
        profile[kind].settings.startup.boardSize = 7;
    }
    for (const selected of [0, 1, 2]) {
        disk.setItem(STARTUP_PROFILE_KEY, String(selected));
        disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ profileOneStartupVersion: 1, version: 1, defaultsVersion: 3, selected, profiles }));
        const startup = loadProfileStartup(initial().settings.startup, disk);
        assert.equal(startup.separatorPx, [2, 0, 0][selected]);
        assert.equal(startup.boardSize, [21, 249, 15][selected]);
    }
    profiles[1].draft.settings.startup.boardSize = 21;
    profiles[1].draft.settings.startup.separatorPx = 3;
    disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ profileOneStartupVersion: 1, version: 1, defaultsVersion: 3, selected: 1, profiles }));
    disk.setItem(STARTUP_PROFILE_KEY, '1');
    const personal = loadProfileStartup(initial().settings.startup, disk);
    assert.equal(personal.boardSize, 21); assert.equal(personal.separatorPx, 3);
    assert.equal(defaultProfileSnapshots(initial(), {legacyOrder:true})[2].settings.startup.separatorPx, 0);
    assert.equal(factoryProfileSnapshot(0, {legacyOrder:true}).settings.startup.separatorPx, 2);
    assert.equal(factoryProfileSnapshot(1, {legacyOrder:true}).settings.startup.separatorPx, 0);
});

test('profile 3 defaults use a random 15x15 board, rainbow hold and Paint 1 in the first Life slot', () => {
    const profile = factoryProfileSnapshot(2);
    assert.equal(profile.settings.startup.boardSize, 15);
    assert.equal(profile.settings.startup.fill, 'random');
    assert.equal(profile.settings.startup.separatorPx, 0);
    assert.deepEqual(profile.settings.simulationInit, { boardSize: 249, brushSize: 1, brushColor: 'rainbow', symmetry: 'horizontal' });
    assert.deepEqual(profile.settings.cycles.gameOfLife[0], { survival: [0,1,2,3,4,5,6,7,8], birth: [1,2,3,4,5,6,7,8] });
    assert.equal(profile.identity.gameOfLife.index, 0);
    assert.equal(profile.identity.gameOfLife.sources[0], 'btnGolPresetPaint2');
    assert.deepEqual(profile.identity.gameOfLife.yoursRules, profile.settings.cycles.gameOfLife[0]);
});

test('Paint 3 replaces the old factory Life slot while explicit presets and V1 settings keep their rules', () => {
    const { btnGolPresetPaint3: paint3, btnGolPresetPaint: paint4 } = GAME_OF_LIFE_PRESETS;
    assert.deepEqual(paint3, { survival: [0,1,2,3,4,5,6,7,8], birth: [3,4,5,6,7,8] });
    assert.deepEqual(factoryProfileSnapshot(0, {legacyOrder:true}).settings.cycles.gameOfLife[0], paint3);
    assert.deepEqual(readProfileFile('FYI_SETTINGS_V1\n{"version":1,"settings":{}}').settings.cycles.gameOfLife[0], paint4);

    const disk = storage();
    const profiles = [0, 1, 2].map(index => ({ saved: factoryProfileSnapshot(index, {legacyOrder:true}), draft: factoryProfileSnapshot(index, {legacyOrder:true}) }));
    for (const [index, profile] of profiles.slice(0, 2).entries()) {
        for (const snapshot of [profile.saved, profile.draft]) {
            snapshot.settings.cycles.gameOfLife[0] = structuredClone(paint4);
            snapshot.identity.gameOfLife.yoursRules = structuredClone(paint4);
            if (index === 1) snapshot.identity.gameOfLife.sources[0] = 'btnGolPresetPaint';
        }
    }
    disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ profileOneStartupVersion: 1, version: 1, defaultsVersion: 14, selected: 0, profiles }));
    const state = createProfileState(initial(), disk);
    assert.deepEqual(state.draft(0).settings.cycles.gameOfLife[0], paint3);
    assert.deepEqual(state.draft(0).identity.gameOfLife.yoursRules, paint3);
    assert.deepEqual(state.draft(1), profiles[1].draft);
    assert.deepEqual(state.draft(2), withCurrentProfileThreeDefaults(profiles[2].draft));
    assert(state.persist());
    assert.deepEqual(createProfileState(initial(), disk).draft(0), state.draft(0));
});

test('profile 3 update preserves other profiles and explicit personal initialization choices', () => {
    const disk = storage();
    const profiles = [0, 1, 2].map(i => ({ saved: factoryProfileSnapshot(i, {legacyOrder:true}), draft: factoryProfileSnapshot(i, {legacyOrder:true}) }));
    Object.assign(profiles[2].saved.settings.startup, { boardSize: 7, fill: 'dark', separatorPx: 2 });
    Object.assign(profiles[2].saved.settings.simulationInit, { brushSize: 3, brushColor: 'lightest' });
    delete profiles[2].saved.settings.simulationInit.symmetry;
    Object.assign(profiles[2].draft.settings.simulationInit, { brushSize: 9, brushColor: 'first', symmetry: 'off' });
    disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ profileOneStartupVersion: 1, version: 1, defaultsVersion: 4, selected: 2, profiles }));
    const state = createProfileState(initial(), disk);
    assert.equal(state.draft(2).settings.simulationInit.brushSize, 9);
    assert.equal(state.draft(2).settings.simulationInit.brushColor, 'first');
    assert.equal(state.draft(2).settings.simulationInit.symmetry, 'off');
    profiles[0].draft.settings.evolutionOrientedLayout=true;
    profiles[0].draft.settings.evolutionSlots=factoryProfileSnapshot(0).settings.evolutionSlots;
    profiles[0].draft.settings.simulationPreferences.circularCycle=['turbine2','black_hole'];
    assert.deepEqual(state.draft(0), profiles[0].draft); assert.deepEqual(state.draft(1), profiles[1].draft);
    state.persist(); const stored = JSON.parse(disk.getItem(PROFILE_STORAGE_KEY));
    assert.equal(stored.profiles[2].saved.settings.startup.boardSize, 15);
    assert.equal(stored.profiles[2].saved.settings.startup.separatorPx, 0);
    assert.equal(stored.profiles[2].saved.settings.simulationInit.brushColor, 'rainbow');
    assert.equal(stored.profiles[2].saved.settings.simulationInit.symmetry, 'horizontal');
});

test('opening brushes update to 1 without changing long-press sizes or personal overrides', () => {
    const disk = storage();
    const profiles = [0, 1, 2].map(i => ({ saved: factoryProfileSnapshot(i, {legacyOrder:true}), draft: factoryProfileSnapshot(i, {legacyOrder:true}) }));
    for (const [i, oldSize] of [1, 11, 3].entries()) for (const kind of ['saved', 'draft']) {
        profiles[i][kind].settings.startup.brushSize = oldSize;
        profiles[i][kind].settings.brush.size = oldSize;
    }
    profiles[2].draft.settings.brush.size = 9;
    disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ profileOneStartupVersion: 1, version: 1, defaultsVersion: 5, selected: 2, profiles }));
    const state = createProfileState(initial(), disk);
    assert.deepEqual([0, 1, 2].map(i => state.draft(i).settings.startup.brushSize), [1, 1, 1]);
    assert.deepEqual([0, 1, 2].map(i => state.draft(i).settings.simulationInit.brushSize), [1, 1, 1]);
    assert.equal(state.draft(2).settings.brush.size, 9);
    assert.equal(loadProfileStartup(initial().settings.startup, disk).brushSize, 1);
});

test('profile 1 default upgrade preserves personal choices and other profiles and persists once', () => {
    const disk = storage();
    const profiles = defaultProfileSnapshots(initial(), {legacyOrder:true}).map(snapshot => ({saved: structuredClone(snapshot), draft: structuredClone(snapshot)}));
    for (const kind of ['saved', 'draft']) {
        profiles[0][kind].settings.startup = structuredClone(initial().settings.startup);
        profiles[0][kind].settings.cycles.chiFlow = defaultWorkspaceSettings().cycles.chiFlow;
    }
    profiles[0].draft.settings.startup.paletteName = 'Ancient 264';
    for(const kind of ['saved','draft']) profiles[0][kind].settings.cycles.chiFlow[1].reach = 3;
    disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify({profileOneStartupVersion: 1, version: 1, defaultsVersion:6, selected:0, profiles}));
    const state = createProfileState(initial(), disk);
    state.persist();
    assert.equal(JSON.parse(disk.getItem(PROFILE_STORAGE_KEY)).profiles[0].saved.settings.startup.paletteName, '@random');
    assert.equal(state.draft().settings.startup.paletteName, 'Ancient 264');
    assert.equal(state.draft().settings.startup.brushColor, 'none');
    assert.equal(state.draft().settings.cycles.chiFlow[1].reach, 3);
    for(const index of [1,2]) {
        const expected=structuredClone(profiles[index].draft);
        expected.settings.evolutionTuning=validateEvolutionTuning(INITIAL_EVOLUTION_TUNING);
        expected.settings.rules.contour.growth=structuredClone(INITIAL_CRACKS_GROWTH);
        assert.deepEqual(state.draft(index),index===2 ? withCurrentProfileThreeDefaults(expected) : expected);
    }
    state.persist();
    assert.deepEqual(createProfileState(initial(), disk).draft(), state.draft());
    const factory = factoryProfileSnapshot(0, {legacyOrder:true});
    assert.deepEqual(factory.identity.chiFlow.sources, ['Nova','Harmony','Ripples']);
    assert.equal(factory.identity.chiFlow.index, 0);
    assert.deepEqual(factory.identity.chiFlow.yoursRules, CHI_FLOW_PRESETS.Nova);
    assert.equal(loadProfileStartup(initial().settings.startup, storage()).paletteName, '@random');
});

test('version 16 updates previous factory Chi Flow cycles and preserves saved custom cycles', () => {
    const previous = [factoryProfileSnapshot(0, {legacyOrder:true}), factoryProfileSnapshot(1, {legacyOrder:true}), factoryProfileSnapshot(2, {legacyOrder:true})];
    for (const [index, sources] of [['Harmony', 'Ripples', 'Alexis'], ['Electric', 'Harmony', 'Alexis']].entries()) {
        const snapshot = previous[index];
        const slots = sources.map(name => ({
            ...structuredClone(CHI_FLOW_PRESETS[name]), ...(index === 1 ? { reachPercent: 400 } : {})
        }));
        snapshot.settings.cycles.chiFlow = slots;
        snapshot.identity.chiFlow = { index: 1, sources, yoursRules: structuredClone(slots[0]) };
    }
    const personalRules = { awakening: [1], flow: [2, 4], reach: 2 };
    previous[0].identity.chiFlow.yoursRules = personalRules;
    const profiles = previous.map(snapshot => ({ saved: snapshot, draft: structuredClone(snapshot) }));
    const disk = storage();
    const oldStore = () => disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify({
        profileOneStartupVersion: 1, version: 1, defaultsVersion: 15, selected: 0, profiles
    }));
    oldStore();
    const upgraded = createProfileState(initial(), disk);
    for (const index of [0, 1]) {
        const factory = factoryProfileSnapshot(index, {legacyOrder:true}), draft = upgraded.draft(index);
        assert.deepEqual(draft.settings.cycles.chiFlow, factory.settings.cycles.chiFlow);
        assert.deepEqual(draft.identity.chiFlow.sources, factory.identity.chiFlow.sources);
        assert.equal(draft.identity.chiFlow.index, 1);
        assert.deepEqual(draft.identity.chiFlow.yoursRules, index === 0 ? personalRules : factory.identity.chiFlow.yoursRules);
    }
    assert.deepEqual(upgraded.draft(2).settings.cycles.chiFlow, previous[2].settings.cycles.chiFlow);
    upgraded.persist();
    assert.deepEqual(createProfileState(initial(), disk).draft(0), upgraded.draft(0));

    previous[0].settings.cycles.chiFlow[1].reachPercent = 200;
    previous[1].settings.cycles.chiFlow[2] = structuredClone(CHI_FLOW_PRESETS.Nova);
    previous[1].identity.chiFlow.sources[2] = 'Nova';
    oldStore();
    const custom = createProfileState(initial(), disk);
    for (const [index, old] of previous.entries()) {
        assert.deepEqual(custom.draft(index).settings.cycles.chiFlow, old.settings.cycles.chiFlow);
        assert.deepEqual(custom.draft(index).identity.chiFlow, old.identity.chiFlow);
    }
});

test('historical profile-one startup upgrades keep symmetry off without changing other profiles', () => {
    const first = factoryProfileSnapshot(0, {legacyOrder:true});
    assert.equal(first.settings.startup.boardSize, 21);
    assert.equal(first.settings.startup.separatorPx, 2);
    assert.equal(first.settings.startup.symmetry, 'off');
    assert.equal(first.settings.brush.symmetry, 'off');
    const disk = storage();
    const profiles = [0,1,2].map(index => ({saved:factoryProfileSnapshot(index, {legacyOrder:true}),draft:factoryProfileSnapshot(index, {legacyOrder:true})}));
    profiles[0].saved.settings.startup.boardSize = 7;
    profiles[0].draft.settings.startup.boardSize = 21;
    disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify({profileOneStartupVersion: 1, version: 1, defaultsVersion:8, selected:0, profiles}));
    const state = createProfileState(initial(), disk);
    state.persist();
    assert.equal(JSON.parse(disk.getItem(PROFILE_STORAGE_KEY)).profiles[0].saved.settings.startup.boardSize,21);
    assert.equal(state.draft().settings.startup.boardSize,21);
    assert.deepEqual(state.draft(1),profiles[1].draft);
    assert.deepEqual(state.draft(2),withCurrentProfileThreeDefaults(profiles[2].draft));
});

test('channel acceleration V upgrades previous defaults once and retains custom stages and old recordings', () => {
    const disk=storage();
    const profiles=[0,1,2].map(i=>({saved:factoryProfileSnapshot(i, {legacyOrder:true}),draft:factoryProfileSnapshot(i, {legacyOrder:true})}));
    for(const [i,p] of profiles.entries()) for(const kind of ['saved','draft']) p[kind].settings.rules.erosion.erosionStages.channels=[0,3,4][i];
    for(const kind of ['saved','draft']) profiles[1][kind].settings.rules.erosion.erosionStages.channels=1;
    disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({profileOneStartupVersion: 1, version: 1,defaultsVersion:9,selected:0,profiles}));
    const state=createProfileState(initial(),disk);
    assert.equal(state.draft(0).settings.rules.erosion.erosionStages.channels,4);
    assert.equal(state.draft(1).settings.rules.erosion.erosionStages.channels,1);
    assert.equal(state.draft(2).settings.rules.erosion.erosionStages.channels,4);
    state.persist();
    assert.deepEqual(createProfileState(initial(),disk).draft(1),state.draft(1));
});

test('version 11 updates former profile-one defaults without losing custom drafts or preset cycles', () => {
    const disk=storage();
    const profiles=[0,1,2].map(i=>({saved:factoryProfileSnapshot(i, {legacyOrder:true}),draft:factoryProfileSnapshot(i, {legacyOrder:true})}));
    const former={paletteName:'Autumn into Winter 264',boardSize:249,separatorPx:0,fill:'dark',brushColor:'rainbow'};
    for(const kind of ['saved','draft'])Object.assign(profiles[0][kind].settings.startup,former);
    Object.assign(profiles[0].draft.settings.startup,{paletteName:'Ancient 264',boardSize:149,separatorPx:2,fill:'light',brushColor:'lightest'});
    disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({profileOneStartupVersion: 1, version: 1,defaultsVersion:10,selected:0,profiles}));
    const state=createProfileState(initial(),disk);state.persist();
    const saved=JSON.parse(disk.getItem(PROFILE_STORAGE_KEY));
    assert.equal(saved.defaultsVersion, 27);
    assert.deepEqual(saved.profiles[0].saved.settings.startup,factoryProfileSnapshot(0,{legacyOrder:true}).settings.startup);
    profiles[0].draft.settings.evolutionOrientedLayout=true;
    profiles[0].draft.settings.evolutionSlots=factoryProfileSnapshot(0).settings.evolutionSlots;
    profiles[0].draft.settings.simulationPreferences.circularCycle=['turbine2','black_hole'];
    assert.deepEqual(state.draft(),profiles[0].draft);
    assert.deepEqual(state.draft(1),profiles[1].draft);assert.deepEqual(state.draft(2),withCurrentProfileThreeDefaults(profiles[2].draft));
    assert.deepEqual(saved.profiles[0].saved.settings.cycles.gameOfLife,factoryProfileSnapshot(0, {legacyOrder:true}).settings.cycles.gameOfLife);
    assert.deepEqual(saved.profiles[0].saved.settings.cycles.chiFlow,['Nova','Harmony','Ripples'].map(name=>CHI_FLOW_PRESETS[name]));
    assert.deepEqual(createProfileState(initial(),disk).draft(),state.draft());
});

test('saved fixed startup palettes survive the random factory default', () => {
    const disk = storage();
    const profiles = [0,1,2].map(i => ({ saved: factoryProfileSnapshot(i, {legacyOrder:true}), draft: factoryProfileSnapshot(i, {legacyOrder:true}) }));
    for (const kind of ['saved', 'draft']) profiles[0][kind].settings.startup.paletteName = 'Hearts';
    disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ profileOneStartupVersion: 1, version: 1, defaultsVersion: 11, selected: 0, profiles }));
    const state = createProfileState(initial(), disk);
    assert.equal(state.draft().settings.startup.paletteName, 'Hearts');
    state.persist();
    assert.equal(loadProfileStartup(initial().settings.startup, disk).paletteName, 'Hearts');
    assert.equal(factoryProfileSnapshot(0, {legacyOrder:true}).settings.startup.paletteName, '@random');
    assert.deepEqual(state.draft(1), {...profiles[1].draft,settings:{...profiles[1].draft.settings,evolutionTuning:validateEvolutionTuning(INITIAL_EVOLUTION_TUNING)}});
    assert.deepEqual(state.draft(2), withCurrentProfileThreeDefaults({...profiles[2].draft,settings:{...profiles[2].draft.settings,evolutionTuning:validateEvolutionTuning(INITIAL_EVOLUTION_TUNING)}}));
});

test('saved random and personal startup choices survive the random default', () => {
    for (const paletteName of ['@random', 'Journey']) {
        const disk = storage();
        const profiles = [0,1,2].map(i => ({ saved: factoryProfileSnapshot(i, {legacyOrder:true}), draft: factoryProfileSnapshot(i, {legacyOrder:true}) }));
        for (const kind of ['saved', 'draft']) profiles[0][kind].settings.startup.paletteName = paletteName;
        disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ profileOneStartupVersion: 1, version: 1, defaultsVersion: 11, selected: 0, profiles }));
        const state = createProfileState(initial(), disk);
        assert.equal(state.draft().settings.startup.paletteName, paletteName);
        state.persist();
        assert.equal(loadProfileStartup(initial().settings.startup, disk).paletteName, paletteName);
        assert.deepEqual(state.draft(1), profiles[1].draft);
        assert.deepEqual(state.draft(2), withCurrentProfileThreeDefaults(profiles[2].draft));
    }
});

test('shared Game of Life genetics returns to RGB unless explicitly saved, and reset clears it',()=>{
    const disk=storage(),state=createProfileState(initial(),disk);
    state.observe(state.draft());state.capture(change(state.draft(),s=>{s.gameOfLifeGenetics='palette-order';}));
    assert(state.dirty(0));assert.equal(state.draft().settings.gameOfLifeGenetics,'palette-order');
    assert.equal(createProfileState(initial(),disk).draft().settings.gameOfLifeGenetics,undefined);
    assert(state.save());assert.equal(createProfileState(initial(),disk).draft().settings.gameOfLifeGenetics,'palette-order');
    state.replace(factoryProfileSnapshot(0));assert.equal(state.draft().settings.gameOfLifeGenetics,undefined);assert(!state.dirty(0));
});


test('small startup separators replace former Medium defaults once while preserving other choices and profiles',()=>{
 for(const value of [0,2,3,5,6]){
  const disk=storage(),profiles=[0,1,2].map(i=>({saved:factoryProfileSnapshot(i, {legacyOrder:true}),draft:factoryProfileSnapshot(i, {legacyOrder:true})}));
  for(const kind of ['saved','draft'])profiles[0][kind].settings.startup.separatorPx=value;
  disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({profileOneStartupVersion: 1, version: 1,defaultsVersion:11,selected:0,profiles}));
  const state=createProfileState(initial(),disk);state.persist();const stored=JSON.parse(disk.getItem(PROFILE_STORAGE_KEY));
  for(const kind of ['saved','draft'])assert.equal(stored.profiles[0][kind].settings.startup.separatorPx,value===3?2:value);
  assert.deepEqual(state.draft(1),profiles[1].draft);assert.deepEqual(state.draft(2),withCurrentProfileThreeDefaults(profiles[2].draft));
  stored.profiles[0].saved.settings.startup.separatorPx=3;stored.profiles[0].draft.settings.startup.separatorPx=3;disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify(stored));
  assert.equal(createProfileState(initial(),disk).draft().settings.startup.separatorPx,3,'explicit Medium after upgrading remains a personal choice');
 }
});

test('brightness default migration changes only missing smoothing and retains explicit values',()=>{
 const disk=storage(),profiles=[0,1,2].map(i=>({saved:factoryProfileSnapshot(i, {legacyOrder:true}),draft:factoryProfileSnapshot(i, {legacyOrder:true})}));
 for(const kind of ['saved','draft']){
  profiles[0][kind].settings.evolutionTuning={brightnessEvo:{contrast:.7},breathe:{speed:2}};
  profiles[1][kind].settings.evolutionTuning.brightnessEvo.smoothing=.5;
  profiles[2][kind].settings.evolutionTuning.brightnessEvo.smoothing=.75;
 }
 disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({profileOneStartupVersion: 1, version: 1,defaultsVersion:12,selected:0,profiles}));
 const state=createProfileState(initial(),disk);
 assert.equal(state.draft(0).settings.evolutionTuning.brightnessEvo.smoothing,.1);
 assert.equal(state.draft(0).settings.evolutionTuning.brightnessEvo.contrast,.7);
 assert.equal(state.draft(0).settings.evolutionTuning.breathe.speed,2);
 assert.equal(state.draft(1).settings.evolutionTuning.brightnessEvo.smoothing,.5);
 assert.equal(state.draft(2).settings.evolutionTuning.brightnessEvo.smoothing,.75);
 state.persist();assert.deepEqual(createProfileState(initial(),disk).draft(),state.draft());
});

test('profiles saved by retired swipes retain active choices, Yours and unrelated preferences',()=>{
 const disk=storage(),profiles=[0,1,2].map(i=>({saved:factoryProfileSnapshot(i, {legacyOrder:true}),draft:factoryProfileSnapshot(i, {legacyOrder:true})}));
 const saved=profiles[0].saved,yours=structuredClone(saved.identity.gameOfLife.yoursRules),slots=structuredClone(saved.settings.cycles);
 saved.settings.nudgeIntervalMs=37;saved.identity.gameOfLife.index=2;saved.identity.chiFlow.index=1;
 saved.settings.evolutionSelections={gameOfLife:{survival:[1,8],birth:[0,4]},chiFlow:{awakening:[2,3],flow:[4],reach:0,reachPercent:400}};
 profiles[0].draft=structuredClone(saved);disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({profileOneStartupVersion: 1, version: 1,defaultsVersion:13,selected:0,profiles}));
 const loaded=createProfileState(initial(),disk);assert.equal(loaded.storageError,false);const value=loaded.draft();
 assert.equal(value.settings.evolutionSelections,undefined);assert.equal(value.settings.nudgeIntervalMs,37);
 assert.deepEqual(value.settings.cycles.gameOfLife[2],saved.settings.evolutionSelections.gameOfLife);
 assert.deepEqual(value.settings.cycles.chiFlow[1],saved.settings.evolutionSelections.chiFlow);
 assert.deepEqual(value.settings.cycles.gameOfLife[0],slots.gameOfLife[0]);assert.deepEqual(value.identity.gameOfLife.yoursRules,yours);
 loaded.persist();assert.deepEqual(createProfileState(initial(),disk).draft(),value);
 const withoutIdentity=validateProfileSnapshot({settings:saved.settings});assert.equal(withoutIdentity.identity.gameOfLife.index,0);assert.deepEqual(withoutIdentity.settings.cycles.gameOfLife[0],saved.settings.evolutionSelections.gameOfLife);
 assert.throws(()=>validateProfileSnapshot({...saved,identity:{}}));
});

test('profile Cracks defaults migrate once without overriding explicit custom or legacy growth',()=>{
 const disk=storage(),profiles=[0,1,2].map(i=>({saved:factoryProfileSnapshot(i, {legacyOrder:true}),draft:factoryProfileSnapshot(i, {legacyOrder:true})}));
 const custom={branchChance:23,branchInterval:17,curvature:45,area:'dead'};
 for(const kind of ['saved','draft']){
  delete profiles[0][kind].settings.rules.contour.growth;
  profiles[0][kind].settings.nudgeIntervalMs=37;
  profiles[1][kind].settings.rules.contour.growth=structuredClone(custom);
  profiles[2][kind].settings.rules.contour.growth=structuredClone(DEFAULT_CRACKS_GROWTH);
 }
 disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({profileOneStartupVersion: 1, version: 1,defaultsVersion:13,selected:0,profiles}));
 const state=createProfileState(initial(),disk);
 assert.deepEqual(state.draft(0).settings.rules.contour.growth,INITIAL_CRACKS_GROWTH);
 assert.deepEqual(state.draft(1).settings.rules.contour.growth,custom);
 assert.equal(state.draft(2).settings.rules.contour.growth,undefined,'explicit legacy values keep the canonical legacy fallback');
 assert.equal(state.draft(0).settings.nudgeIntervalMs,37);
 state.observe(state.draft());const legacy=state.draft();delete legacy.settings.rules.contour.growth;state.capture(legacy);state.save();
 const reopened=createProfileState(initial(),disk);assert.equal(reopened.draft(0).settings.rules.contour.growth,undefined,'later legacy preset choices cannot be replaced by the current default');
 assert.deepEqual(reopened.draft(1).settings.rules.contour.growth,custom);
 for(const i of [0,1,2])assert.deepEqual(factoryProfileSnapshot(i, {legacyOrder:true}).settings.rules.contour.growth,INITIAL_CRACKS_GROWTH);
});

test('older profiles adopt browser simulation preferences once and keep later profile choices independent', () => {
    const browser = storage();
    const legacy = createProfileState(initial(), browser);
    legacy.persist();
    const first = change(initial(), settings => {
        settings.simulationPreferences = { geometricFlowVisible: true, gravityCycleVersion: 2, gravityCycle: ['reverse_right'], magnetAnchorLimit: 600 };
    });
    const migrated = createProfileState(first, browser);
    assert.deepEqual(migrated.draft(1).settings.simulationPreferences, first.settings.simulationPreferences);
    const custom = change(migrated.draft(), settings => {
        settings.simulationPreferences = { geometricFlowVisible: false, gravityCycleVersion: 2, gravityCycle: ['up'], magnetAnchorLimit: 1000 };
    });
    migrated.replace(custom);
    const reopened = createProfileState(first, browser);
    assert.deepEqual(reopened.draft().settings.simulationPreferences, custom.settings.simulationPreferences);
    assert.deepEqual(reopened.draft(1).settings.simulationPreferences, first.settings.simulationPreferences);
});


test('factory profiles retain legacy board settings with current layout and chooser defaults',()=>{
 const formerTwo=factoryProfileSnapshot(1,{legacyOrder:true});formerTwo.settings.evolutionOrientedLayout=true;
 formerTwo.settings.evolutionSlots=factoryProfileSnapshot(0).settings.evolutionSlots;
 formerTwo.settings.simulationPreferences.circularCycle=['turbine2','black_hole'];
 assert.deepEqual(factoryProfileSnapshot(0),formerTwo);
 for(const [index,formerIndex] of [[1,0],[2,2]]){
  const former=factoryProfileSnapshot(formerIndex,{legacyOrder:true});former.settings.startup.skipOpeningChoice=true;
  assert.deepEqual(factoryProfileSnapshot(index),index===2 ? withCurrentProfileThreeDefaults(former) : former);
 }
});

test('profiles 1 and 3 exchange their full factory layouts and retain personal arrangements',()=>{
 const focusLayout=[
    'sandpile', 'dla', 'gameOfLife', 'brightnessEvo', 'islands',
    'nudgeBrighter', 'gravitationalSort', null, 'erosion', 'magnet',
    null, 'tree', 'network', 'contour', null,
    'spiral', 'pulseSparks', null, 'polyrhythm', 'ink',
    null, null, 'apollonian', null, null,
    'cymatics', 'crystal', null, 'voronoi', 'turing',
    // Stockpile, in display order.
    'breathe', 'octagonal', 'pinwheel-map', 'fibonacci'
 ];
 const oldFirst=[
  'sandpile','gameOfLife',null,'brightnessEvo','islands',
  'nudgeBrighter','gravitationalSort',null,'erosion','magnet',
  'network','dla',null,'spiral','ink',
  'tree',null,null,null,'contour',
  'crystal','fibonacci','pulseSparks','apollonian','voronoi',
  'cymatics','polyrhythm',null,null,'turing',
  'breathe','octagonal','pinwheel-map'
 ];
 const factory=[0,1,2].map(index=>factoryProfileSnapshot(index));
 const jasmineLayout=[
  'spiral','sandpile','gameOfLife','brightnessEvo','islands',
  'contour','gravitationalSort',null,'erosion','magnet',
  'cymatics','ink',null,'network','dla',
  'nudgeBrighter',null,null,null,'tree',
  null,'crystal','apollonian','voronoi',null,
  null,'polyrhythmCircles',null,'polyrhythm',null,
  'breathe','octagonal','pinwheel-map','pulseSparks','turing','fibonacci'
 ];
 const gemsLayout=[
    'spiral', 'sandpile', 'gameOfLife', 'brightnessEvo', 'islands',
    'nudgeBrighter', 'gravitationalSort', null, 'erosion', 'magnet',
    'contour', null, null, null, 'colorVortices',
    'network', 'tree', null, 'dla', 'cymatics',
    null, null, 'crystal', null, null,
    'apollonian', 'polyrhythmCircles', null, 'polyrhythm', 'voronoi',
    // Stockpile, in display order.
    'breathe', 'octagonal', 'pinwheel-map', 'pulseSparks', 'turing', 'fibonacci', 'ink'
];
 const electricDreamsLayout=[
    'spiral', 'sandpile', 'gameOfLife', 'brightnessEvo', 'islands',
    'nudgeBrighter', 'gravitationalSort', null, 'erosion', 'magnet',
    'dla', 'network', 'pulseSparks', 'tree', 'colorVortices',
    'contour', null, null, null, 'cymatics',
    null, null, 'crystal', null, null,
    'apollonian', 'polyrhythmCircles', null, 'polyrhythm', 'voronoi',
    'breathe', 'octagonal', 'pinwheel-map', 'turing', 'ink', 'fibonacci'
 ];
 const goldenMidnightLayout=[
  'sandpile','contour','gameOfLife','brightnessEvo','islands',
  'nudgeBrighter','gravitationalSort',null,'erosion','magnet',
  null,'tree','network','dla',null,
  'cymatics','polyrhythmCircles',null,'polyrhythm','ink',
  null,'spiral',null,'apollonian',null,
  null,'crystal',null,'voronoi',null,
  'breathe','octagonal','pinwheel-map','pulseSparks','turing','fibonacci'
 ];
 const opalineLayout=[
  'sandpile','contour','gameOfLife','brightnessEvo','islands',
  'nudgeBrighter','gravitationalSort',null,'erosion','magnet',
  null,'tree','network','cymatics',null,
  'spiral','polyrhythmCircles',null,'polyrhythm','ink',
  null,null,'apollonian',null,null,
  'dla','crystal',null,'voronoi','turing',
  'breathe','octagonal','pinwheel-map','fibonacci','pulseSparks'
 ];
 assert.deepEqual(factory[0].settings.evolutionSlots,electricDreamsLayout);
 assert.deepEqual(factory[2].settings.evolutionSlots,validateEvolutionSlots(oldFirst));
 const fresh=createProfileState(initial(),storage());
 assert.deepEqual(fresh.draft(0).settings.evolutionSlots,electricDreamsLayout);
 assert.deepEqual(fresh.draft(2).settings.evolutionSlots,validateEvolutionSlots(oldFirst));

 const profiles=factory.map(snapshot=>({saved:structuredClone(snapshot),draft:structuredClone(snapshot)}));
 profiles[0].saved.settings.evolutionSlots=oldFirst;
 profiles[0].draft.settings.evolutionSlots=oldFirst;
 const combined=parkTessellationModes(focusLayout);
 profiles[2].saved.settings.evolutionSlots=combined.slots;
 profiles[2].saved.settings.evolutionTessellationHomes=combined.homes;
 const custom=[...focusLayout];
 [custom[0],custom[1]]=[custom[1],custom[0]];
 profiles[2].draft.settings.evolutionSlots=custom;
 const disk=storage();
 disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({
  version:1,defaultsVersion:23,profileOneStartupVersion:1,profileOneEvolutionLayoutVersion:1,
  selected:2,profiles
 }));
 const upgraded=createProfileState(initial(),disk);
 assert.deepEqual(upgraded.draft(0),factory[0]);
 assert.deepEqual(upgraded.draft(1),profiles[1].draft);
 assert.deepEqual(upgraded.draft(2),validateProfileSnapshot(profiles[2].draft));
 const persisted=JSON.parse(disk.getItem(PROFILE_STORAGE_KEY));
 const newCombined=parkTessellationModes(validateEvolutionSlots(oldFirst));
 assert.deepEqual(persisted.profiles[2].saved.settings.evolutionSlots,newCombined.slots);
 assert.deepEqual(persisted.profiles[2].saved.settings.evolutionTessellationHomes ?? {},newCombined.homes);
 assert.deepEqual(createProfileState(initial(),disk).draft(0),factory[0]);
 upgraded.replace(factory[2]);
 assert.deepEqual(createProfileState(initial(),disk).draft(2),factory[2]);

 // The former default, including its automatically placed circle control, migrates.
 // A custom draft and the user's saved orientation choice are retained.
 profiles[0].saved.settings.evolutionSlots=placePolyrhythmCircles(focusLayout);
 profiles[0].draft.settings.evolutionSlots=custom;
 profiles[0].draft.settings.evolutionOrientedLayout=false;
 disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({
  version:1,defaultsVersion:25,profileOneStartupVersion:1,profileOneEvolutionLayoutVersion:1,
  selected:0,profiles
 }));
 const current=createProfileState(initial(),disk);
 assert.deepEqual(current.draft(0).settings.evolutionSlots,validateEvolutionSlots(custom));
 assert.equal(current.draft(0).settings.evolutionOrientedLayout,false);
 assert.deepEqual(JSON.parse(disk.getItem(PROFILE_STORAGE_KEY)).profiles[0].saved.settings.evolutionSlots,electricDreamsLayout);

 profiles[0].saved.settings.evolutionSlots=opalineLayout;
 disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({
  version:1,defaultsVersion:26,profileOneStartupVersion:1,profileOneEvolutionLayoutVersion:2,
  selected:0,profiles
 }));
 const migrated=createProfileState(initial(),disk);
 assert.deepEqual(migrated.draft(0).settings.evolutionSlots,validateEvolutionSlots(custom));
 assert.deepEqual(JSON.parse(disk.getItem(PROFILE_STORAGE_KEY)).profiles[0].saved.settings.evolutionSlots,electricDreamsLayout);

 profiles[0].saved.settings.evolutionSlots=goldenMidnightLayout;
 disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({
  version:1,defaultsVersion:26,profileOneStartupVersion:1,profileOneEvolutionLayoutVersion:3,
  selected:0,profiles
 }));
 assert.deepEqual(createProfileState(initial(),disk).draft(0).settings.evolutionSlots,validateEvolutionSlots(custom));
 assert.deepEqual(JSON.parse(disk.getItem(PROFILE_STORAGE_KEY)).profiles[0].saved.settings.evolutionSlots,electricDreamsLayout);
 profiles[0].saved.settings.evolutionSlots=jasmineLayout;
 profiles[0].draft.settings.evolutionSlots=jasmineLayout;
 disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({
  version:1,defaultsVersion:27,profileOneStartupVersion:1,profileOneEvolutionLayoutVersion:4,
  selected:0,profiles
 }));
 const gemsUpgrade=createProfileState(initial(),disk);
 assert.deepEqual(gemsUpgrade.draft(0).settings.evolutionSlots,electricDreamsLayout);
 assert.deepEqual(gemsUpgrade.draft(1).settings.evolutionSlots,profiles[1].draft.settings.evolutionSlots);
 assert.deepEqual(gemsUpgrade.draft(2).settings.evolutionSlots,validateEvolutionSlots(custom));

 profiles[0].saved.settings.evolutionSlots=gemsLayout;
 profiles[0].draft.settings.evolutionSlots=custom;
 disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({
  version:1,defaultsVersion:27,profileOneStartupVersion:1,profileOneEvolutionLayoutVersion:5,
  selected:0,profiles
 }));
 const electricDreamsUpgrade=createProfileState(initial(),disk);
 assert.deepEqual(electricDreamsUpgrade.draft(0).settings.evolutionSlots,validateEvolutionSlots(custom));
 assert.deepEqual(JSON.parse(disk.getItem(PROFILE_STORAGE_KEY)).profiles[0].saved.settings.evolutionSlots,electricDreamsLayout);
 assert.deepEqual(electricDreamsUpgrade.draft(1).settings.evolutionSlots,profiles[1].draft.settings.evolutionSlots);
 assert.deepEqual(electricDreamsUpgrade.draft(2).settings.evolutionSlots,validateEvolutionSlots(custom));

});

test('profiles 1 and 3 use Circle in their factory Circular Modes cycle and retain custom cycles', () => {
 const factory = factoryProfileSnapshot(2);
 const expected = ['turbine2','black_hole'];
 const previous = ['turbine2','flow','left'];
 const custom = ['a','tornado'];
 assert.deepEqual(factory.settings.simulationPreferences.circularCycle,expected);
 assert.deepEqual(factoryProfileSnapshot(0).settings.simulationPreferences.circularCycle,expected);
 assert.deepEqual(factoryProfileSnapshot(1).settings.simulationPreferences.circularCycle,['turbine2','left']);
 assert.deepEqual(createProfileState(initial(),storage()).draft(2).settings.simulationPreferences.circularCycle,expected);

 const disk=storage();
 const profiles=[0,1,2].map(index=>({saved:factoryProfileSnapshot(index),draft:factoryProfileSnapshot(index)}));
 profiles[0].saved.settings.simulationPreferences.circularCycle=custom;
 profiles[0].draft.settings.simulationPreferences.circularCycle=previous;
 profiles[2].saved.settings.simulationPreferences.circularCycle=previous;
 profiles[2].draft.settings.simulationPreferences.circularCycle=custom;
 disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({
  version:1,defaultsVersion:22,profileOneStartupVersion:1,profileOneEvolutionLayoutVersion:1,selected:2,profiles
 }));
 const upgraded=createProfileState(initial(),disk);
 assert.deepEqual(upgraded.draft(2).settings.simulationPreferences.circularCycle,custom);
 const stored=JSON.parse(disk.getItem(PROFILE_STORAGE_KEY));
 assert.deepEqual(stored.profiles[2].saved.settings.simulationPreferences.circularCycle,expected);
 assert.deepEqual(upgraded.draft(0).settings.simulationPreferences.circularCycle,expected);
 assert.deepEqual(stored.profiles[0].saved.settings.simulationPreferences.circularCycle,custom);
 assert.deepEqual(upgraded.draft(1),profiles[1].draft);
 upgraded.replace(factory);
 assert.deepEqual(createProfileState(initial(),disk).draft(2).settings.simulationPreferences.circularCycle,expected);
});

test('sort strip defaults Off per profile, autosaves independent drafts and migrates only an explicit legacy On',()=>{
 for(const index of [0,1,2])assert.equal(factoryProfileSnapshot(index, {legacyOrder:true}).settings.sortStripAllMethods,false);
 for(const legacy of [null,'false','true']){
  const disk=storage(),profiles=[0,1,2].map(i=>({saved:factoryProfileSnapshot(i, {legacyOrder:true}),draft:factoryProfileSnapshot(i, {legacyOrder:true})}));
  for(const profile of profiles)for(const kind of ['saved','draft'])delete profile[kind].settings.sortStripAllMethods;
  disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({profileOneStartupVersion: 1, version: 1,defaultsVersion:17,selected:1,profiles}));disk.setItem(STARTUP_PROFILE_KEY,'1');if(legacy!==null)disk.setItem('colorGridSortStripAllMethods',legacy);
  const state=createProfileState(initial(),disk);
  assert.deepEqual([0,1,2].map(i=>state.draft(i).settings.sortStripAllMethods),[false,legacy==='true',false]);
  state.select(0);state.observe(state.draft());const custom=change(state.draft(),s=>{s.sortStripAllMethods=true;});state.capture(custom);
  const reopened=createProfileState(initial(),disk);assert.equal(reopened.draft(0).settings.sortStripAllMethods,true);assert.equal(reopened.draft(2).settings.sortStripAllMethods,false);
  reopened.select(1);reopened.replace(factoryProfileSnapshot(1, {legacyOrder:true}));assert.equal(createProfileState(initial(),disk).draft(1).settings.sortStripAllMethods,false,'Reset stays Off even with the old global On key');
 }
});


test('simulation strip autoplay defaults Off and persists independently in each profile',()=>{
 for(const i of [0,1,2])assert.equal(factoryProfileSnapshot(i).settings.simulationStripAutoplay,false);
 const disk=storage(),state=createProfileState(initial(),disk);
 state.select(0);state.observe(state.draft());state.capture(change(state.draft(),s=>{s.simulationStripAutoplay=true;}));
 const reopened=createProfileState(initial(),disk);
 assert.deepEqual([0,1,2].map(i=>reopened.draft(i).settings.simulationStripAutoplay),[true,false,false]);
 reopened.select(0);reopened.replace(factoryProfileSnapshot(0));
 assert.equal(createProfileState(initial(),disk).draft(0).settings.simulationStripAutoplay,false);
});


test('Nova updates the former factory cycle while preserving custom Chi Flow choices', () => {
    const profiles = [0, 1, 2].map(index => ({saved: factoryProfileSnapshot(index), draft: factoryProfileSnapshot(index)}));
    const prior = ['Topography', 'Harmony', 'Ripples'];
    const previous = profiles[0].saved;
    previous.settings.cycles.chiFlow = prior.map(name => structuredClone(CHI_FLOW_PRESETS[name]));
    previous.identity.chiFlow = { ...previous.identity.chiFlow, index: 2, sources: [...prior], yoursRules: structuredClone(CHI_FLOW_PRESETS.Wildfire) };
    const personal = structuredClone(previous);
    personal.settings.cycles.chiFlow[1] = structuredClone(CHI_FLOW_PRESETS.Electric);
    personal.identity.chiFlow.sources[1] = 'Electric';
    profiles[0].draft = structuredClone(previous);
    profiles[1] = {saved: personal, draft: structuredClone(personal)};
    const disk = storage();
    disk.setItem(PROFILE_STORAGE_KEY, JSON.stringify({
        version: 1, defaultsVersion: 26, profileOneStartupVersion: 1, profileOneEvolutionLayoutVersion: 4,
        selected: 0, profiles
    }));
    const result = createProfileState(initial(), disk);
    const stored = JSON.parse(disk.getItem(PROFILE_STORAGE_KEY));
    assert.deepEqual(result.draft(1).settings.cycles.chiFlow, personal.settings.cycles.chiFlow);
    assert.deepEqual(stored.profiles[0].saved.settings.cycles.chiFlow, ['Nova', 'Harmony', 'Ripples'].map(name => CHI_FLOW_PRESETS[name]));
    assert.deepEqual(stored.profiles[0].saved.identity.chiFlow, { ...previous.identity.chiFlow, sources: ['Nova', 'Harmony', 'Ripples'] });
    assert.deepEqual(stored.profiles[1], profiles[1]);
    assert.deepEqual(stored.profiles[2], profiles[2]);
});
