import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSimulationPreferences, defaultWorkspaceSettings, serializeWorkspaceSettings, deserializeWorkspaceSettings,
    isWorkspaceSettingsText, persistWorkspaceSettings, loadWorkspaceSettings, migrateEvolutionSelections } from '../js/workspace-settings.js';

test('settings-only format omits defaults and restores complete preferences in a new browser', () => {
    const settings = defaultWorkspaceSettings();
    const defaults = serializeWorkspaceSettings(settings);
    assert.deepEqual(JSON.parse(defaults.split('\n').slice(1).join('\n')).settings, {});
    settings.simulationInit.brushSize = 11;
    settings.startup.paletteName = 'Hearts';
    settings.cycles.chiFlow[2].reachPercent = 400;
    settings.cycles.gameOfLife[1] = { survival: [0, 8], birth: [4] };
    settings.rules.turing.feed = .029;
    settings.nudgeIntervalMs = 25;
    settings.nudgeAuto = false;
    settings.smoothing.display = true;
    const text = serializeWorkspaceSettings(settings);
    assert.deepEqual(deserializeWorkspaceSettings('\uFEFF' + text.replaceAll('\n', '\r\n')), settings);
    for (const forbidden of ['tiles', 'boardState', 'isGold', 'INIT_STATE']) assert(!text.includes(forbidden));
    let stored;
    const browser = { setItem: (_, text) => { stored = text; }, getItem: () => stored };
    assert(persistWorkspaceSettings(settings, browser));
    assert.deepEqual(loadWorkspaceSettings(browser), settings);
});
test('header distinguishes preferences from macro text and rejects unsupported or malformed settings', () => {
    assert(!isWorkspaceSettingsText('[00:00:00.000] INIT_STATE -> {}'));
    assert(isWorkspaceSettingsText('FYI_SETTINGS_V2\n{}'));
    for (const text of ['FYI_SETTINGS_V2\n{}', 'FYI_SETTINGS_V1\n{', 'FYI_SETTINGS_V1\n{"version":1,"settings":{"tiles":[]}}',
        'FYI_SETTINGS_V1\n{"version":1,"settings":{"nudgeIntervalMs":-1}}',
        'FYI_SETTINGS_V1\n{"version":1,"settings":{"nudgeAuto":"true"}}',
        'FYI_SETTINGS_V1\n{"version":1,"settings":{"smoothing":{"display":"true"}}}']) {
        assert.throws(() => deserializeWorkspaceSettings(text));
    }
});
test('invalid nested rules cannot fall back silently or enter storage', () => {
    const settings = defaultWorkspaceSettings();
    settings.cycles.chiFlow[1].reachPercent = 999;
    assert.throws(() => serializeWorkspaceSettings(settings));
    let writes = 0;
    assert.equal(persistWorkspaceSettings(settings, { setItem() { writes++; } }), false);
    assert.equal(writes, 0);
    settings.cycles.chiFlow[1].reachPercent = 150;
    assert.doesNotThrow(() => serializeWorkspaceSettings(settings));
    settings.rules.gravity.direction = 'unknown';
    assert.throws(() => serializeWorkspaceSettings(settings));
});

test('optional profile themes round-trip without changing legacy V1 settings semantics', () => {
    assert.equal(Object.hasOwn(defaultWorkspaceSettings(), 'simulationTheme'), false);
    for (const simulationTheme of ['blue', 'gold', 'teal']) {
        const settings = { ...defaultWorkspaceSettings(), simulationTheme };
        assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)), settings);
    }
    assert.throws(() => serializeWorkspaceSettings({ ...defaultWorkspaceSettings(), simulationTheme: 'unknown' }));
});

test('per-profile opening choice exports with Startup and rejects invalid types', () => {
    const settings = defaultWorkspaceSettings();
    assert.equal(Object.hasOwn(settings.startup, 'skipOpeningChoice'), false);
    for (const skipOpeningChoice of [true, false]) {
        const extended = { ...settings, startup: { ...settings.startup, skipOpeningChoice } };
        assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(extended)), extended);
    }
    for (const skipOpeningChoice of ['false', 0, null]) {
        assert.throws(() => serializeWorkspaceSettings({ ...settings, startup: { ...settings.startup, skipOpeningChoice } }));
    }
});

test('retired swipe selections remain readable and migrate into ordinary cycle slots',()=>{
 const original=defaultWorkspaceSettings();original.nudgeIntervalMs=37;
 original.evolutionSelections={gameOfLife:{survival:[1,8],birth:[0,4]},chiFlow:{awakening:[2,3],flow:[4],reach:0,reachPercent:400}};
 const imported=deserializeWorkspaceSettings(serializeWorkspaceSettings(original));
 const migrated=migrateEvolutionSelections(imported,{gameOfLife:2,chiFlow:1});
 assert.equal(migrated.evolutionSelections,undefined);assert.equal(migrated.nudgeIntervalMs,37);
 assert.deepEqual(migrated.cycles.gameOfLife[2],original.evolutionSelections.gameOfLife);
 assert.deepEqual(migrated.cycles.chiFlow[1],original.evolutionSelections.chiFlow);
 assert.deepEqual(migrated.cycles.gameOfLife.slice(0,2),original.cycles.gameOfLife.slice(0,2));
 assert.deepEqual(imported,original,'reader migration cannot mutate an existing file snapshot');
 assert.deepEqual(migrateEvolutionSelections(imported).cycles.gameOfLife[0],original.evolutionSelections.gameOfLife);
 for(const bad of [null,[],{unknown:{}},{gameOfLife:{survival:[9],birth:[]}},{chiFlow:{awakening:[0],flow:[],reach:0}}])assert.throws(()=>serializeWorkspaceSettings({...original,evolutionSelections:bad}));
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(migrated)),migrated);
});

test('portable simulation preferences preserve explicit defaults and reject unusable cycles', () => {
    assert.deepEqual(defaultSimulationPreferences().fibonacciCrystal,
        { growthSpeed: 25, tileSize: 1, crystalEdges: 0, growthSpeedAuto: true });
    assert(Object.values(defaultSimulationPreferences().fibonacciMaps).every(settings => settings.growthSpeedAuto === true));
    const settings = { ...defaultWorkspaceSettings(), simulationPreferences: {
        cycleLayoutVersion: 1,
        gravityCycleVersion: 2,
        gravityCycle: ['reverse_up'],
        geometricFlowCycle: ['radial'],
        resonanceCycle: [5],
        circularCycle: ['tornado'],
        magnetAnchorLimit: 600,
        geometricFlowVisible: false,
        fibonacciVisible: true,
        patternsVisible: true,
        fibonacciColorAdvance: 91,
        fibonacciCrystal: { growthSpeed: 50, tileSize: 3, crystalEdges: 175, growthSpeedAuto: false },
        fibonacciMaps: {
            'pinwheel-map': { growthSpeed: 75, tileSize: 1, crystalEdges: 0 },
            apollonian: { growthSpeed: 100, circleMinimum: 3, crystalEdges: 25 },
            voronoi: { growthSpeed: 125, seedDensity: 1, crystalEdges: 175, growthSpeedAuto: true }
        },
        rememberSimulationModes: false,
        wind: { mode: 'ripple', strength: 5, speed: 2, range: .6, colorSpan: 2, trail: false }
    } };
    assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)), settings);
    const legacy = { ...settings, simulationPreferences: { ...settings.simulationPreferences, fibonacciColorAdvance: 85 } };
    assert.equal(deserializeWorkspaceSettings(serializeWorkspaceSettings(legacy)).simulationPreferences.fibonacciColorAdvance, 90);
    for (const invalid of [{ gravityCycle: [] }, { resonanceCycle: [5, 5] }, { circularCycle: ['flow'] },
        { geometricFlowCycle: ['unknown'] }, { magnetAnchorLimit: 1500 }, { rememberSimulationModes: 'false' }, { fibonacciVisible: 1 }, { patternsVisible: 1 }, { fibonacciColorAdvance: 89 }, { fibonacciColorAdvance: 101 },
        { fibonacciCrystal: { growthSpeed: 26, tileSize: 3, crystalEdges: 175 } },
        { fibonacciCrystal: { growthSpeed: 25, tileSize: 3, crystalEdges: 175, growthSpeedAuto: 'true' } },
        { fibonacciMaps: { voronoi: { growthSpeed: 25, seedDensity: 4, crystalEdges: 100 } } }]) {
        assert.throws(() => serializeWorkspaceSettings({ ...settings, simulationPreferences: invalid }));
    }
});

test('pre-regrouping profiles retain tuning and migrate simulation cycle ownership', () => {
    const settings = defaultWorkspaceSettings();
    const previous = {
        gravityCycleVersion: 3,
        geometricFlowCycle: ['radial', 'left', 'down', 'pinwheel'],
        circularCycle: ['turbine2', 'flow', 'circular', 'cosmic'],
        resonanceCycle: [4, 7, 2, 1]
    };
    const snapshot = preferences => 'FYI_SETTINGS_V1\n' + JSON.stringify({
        version: 1, settings: { ...settings, cymaticsFrequencies: { circular: 900 }, simulationPreferences: preferences }
    });
    const migrated = deserializeWorkspaceSettings(snapshot(previous));
    assert.deepEqual(migrated.simulationPreferences, {
        cycleLayoutVersion: 1, gravityCycleVersion: 3, geometricFlowCycle: ['radial', 'down', 'pinwheel'],
        circularCycle: ['turbine2', 'flow', 'left'], resonanceCycle: [3, 4, 1, 7, 6]
    });
    assert.deepEqual(migrated.cymaticsFrequencies, { circular: 900 });

    const custom = deserializeWorkspaceSettings(snapshot({
        ...previous, circularCycle: ['tornado', 'cosmic'], resonanceCycle: [4, 2, 5]
    }));
    assert.deepEqual(custom.simulationPreferences.circularCycle, ['tornado']);
    assert.deepEqual(custom.simulationPreferences.resonanceCycle, [3, 2, 4, 5, 6]);
    custom.simulationPreferences.resonanceCycle = [4];
    assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(custom)), custom);
});


test('Golden Waves source count round-trips and rejects unsupported counts',()=>{
 const settings={...defaultWorkspaceSettings(),simulationPreferences:defaultSimulationPreferences()};
 assert.equal(settings.simulationPreferences.fibonacciSourceCount,2);
 for(let count=2;count<=8;count++){
  settings.simulationPreferences.fibonacciSourceCount=count;
  assert.equal(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).simulationPreferences.fibonacciSourceCount,count);
 }
 for(const count of [1,9,3.5,'4',null]) {
  settings.simulationPreferences.fibonacciSourceCount=count;
  assert.throws(()=>serializeWorkspaceSettings(settings));
 }
});

test('profile sort strip switch round-trips as an optional boolean in older settings format',()=>{
 const base=defaultWorkspaceSettings();
 for(const sortStripAllMethods of [false,true]){const settings={...base,sortStripAllMethods};assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)),settings);}
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(base)),base);
 for(const sortStripAllMethods of ['true',1,null])assert.throws(()=>serializeWorkspaceSettings({...base,sortStripAllMethods}));
});


test('simulation strip autoplay is an optional boolean in portable settings',()=>{
 const base=defaultWorkspaceSettings();
 for(const value of [false,true]){
  const settings={...base,simulationStripAutoplay:value};
  assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)),settings);
 }
 for(const value of ['true',1,null])assert.throws(()=>serializeWorkspaceSettings({...base,simulationStripAutoplay:value}));
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(base)),base);
});


test('retiring the Cracks Tree choice preserves other saved preferences',()=>{
 const settings=defaultWorkspaceSettings();settings.brush.size=7;settings.rules.contour.growth={branchChance:40,branchInterval:15,curvature:90,area:'tree'};
 const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 assert.equal(restored.brush.size,7);assert.deepEqual(restored.rules.contour.growth,{branchChance:40,branchInterval:15,curvature:90});
});

test('Golden Waves defaults to smart placement with four neighbors, retaining explicit personal choices',()=>{
 const prefs=defaultSimulationPreferences();assert.equal(prefs.fibonacciSmartSources,true);assert.equal(prefs.fibonacciEightNeighbors,false);
 for(const smart of [false,true])for(const eight of [false,true]){const settings=defaultWorkspaceSettings();settings.simulationPreferences={...prefs,fibonacciSmartSources:smart,fibonacciEightNeighbors:eight};const restored=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));assert.equal(restored.simulationPreferences.fibonacciSmartSources,smart);assert.equal(restored.simulationPreferences.fibonacciEightNeighbors,eight);}
 const bad=defaultWorkspaceSettings();bad.simulationPreferences={...prefs,fibonacciEightNeighbors:8};assert.throws(()=>validateWorkspaceSettings(bad));
});

test('Golden Waves wrapping defaults Off and round-trips independently from its neighbors setting',()=>{
 const prefs=defaultSimulationPreferences();assert.equal(prefs.fibonacciWrapEdges,false);for(const wrap of [false,true])for(const eight of [false,true]){const settings=defaultWorkspaceSettings();settings.simulationPreferences={...prefs,fibonacciWrapEdges:wrap,fibonacciEightNeighbors:eight};const saved=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));assert.equal(saved.simulationPreferences.fibonacciWrapEdges,wrap);assert.equal(saved.simulationPreferences.fibonacciEightNeighbors,eight);}
 const bad=defaultWorkspaceSettings();bad.simulationPreferences={...prefs,fibonacciWrapEdges:1};assert.throws(()=>validateWorkspaceSettings(bad));
});
