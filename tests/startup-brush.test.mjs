import {createPulseControlPresets} from '../js/pulse-control-presets.js';
import {INITIAL_PULSE_RULES,validatePulsePreferences,createPulseCycle,pulsePresetForRules} from '../js/simulations/pulse-sparks.js';
import {DEFAULT_TREE_RULES,validateTreeRules,validateTreePreferences} from '../js/tree-settings.js';
import {vorticesModeFor} from '../js/vortices-modes.js';
import {DEFAULT_NETWORK_PREFERENCES,validateNetworkRules} from '../js/simulations/network.js';
import {DEFAULT_POLYRHYTHM_BLOCK_GROUPS,resolvePolyrhythmBlockGroups,validatePolyrhythmCycle,POLYRHYTHM_PRESETS} from '../js/simulations/polyrhythm.js';
import {validateOilRules} from '../js/simulations/oil.js';
import {DEFAULT_INK_PREFERENCES,validateInkRules} from '../js/simulations/ink.js';
import {validateContourActionRules} from '../js/contour-action-settings.js';
import {INITIAL_CYMATICS_RULES,validateCymaticsRules,validateCymaticsFrequencies,createCymaticsFrequencies,rememberCymaticsFrequency,createCymaticsStrengths,rememberCymaticsStrength,validateCymaticsStrengths,selectCymaticsMap} from '../js/cymatics-settings.js';
import {INITIAL_CRACKS_GROWTH} from '../js/cracks-settings.js';
import {placePolyrhythmCircles,validateEvolutionSlots} from '../js/evolution-drawer-settings.js';
import {restorePolygonFlowPhase} from '../js/simulations/polygon-circulation.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { defaultWorkspaceSettings } from '../js/workspace-settings.js';

const source = await readFile(new URL('../js/app.js', import.meta.url), 'utf8');
const apply = source.slice(source.indexOf('function applyWorkspacePreferences('), source.indexOf('function captureProfileSettings('));
function harness() {
    const noop = () => {};
    const context = vm.createContext({experimentalSimulations:{visible:()=>false},INITIAL_PULSE_RULES,validatePulsePreferences,createPulseCycle,pulsePresetForRules,DEFAULT_TREE_RULES,validateTreeRules,validateTreePreferences,getTreeRules:()=>DEFAULT_TREE_RULES,vorticesModeFor,restorePolygonFlowPhase,activeEvolutionControl:()=>null,DEFAULT_NETWORK_PREFERENCES,validateNetworkRules,validateOilRules,validateInkRules,DEFAULT_INK_PREFERENCES,
        validateContourActionRules, INITIAL_CYMATICS_RULES, validateCymaticsRules, createCymaticsFrequencies, rememberCymaticsFrequency,createCymaticsStrengths,rememberCymaticsStrength, INITIAL_CRACKS_GROWTH, placePolyrhythmCircles, validateEvolutionSlots, evolutionDrawer:null, evolutionSlots:[], gameOfLifeRules: {}, validateEvolutionTuning: value => value, islandsSession: null, armedSimulation: null,
        applySimulationTheme: noop, createPulseControlPresets, defaultPolyrhythmCycle:validatePolyrhythmCycle(POLYRHYTHM_PRESETS), enabledPolyrhythmCycle: () => [0], selectPolyrhythmSlot: noop,
        resolvePolyrhythmBlockGroups,
        normalizeSeparatorCycle: () => null, DEFAULT_SEPARATOR_CYCLE: [5, 3, 1, 0],
        updateGravitationalSortButtonUI: noop, updateSpiralButtonUI: noop,
        updateMagnetButtonUI: noop, updateDlaButtonUI: noop, updateErosionButtonUI: noop,
        resolveSavedBloom: () => ({ enabled: true, intensity: 32 }), softBloom: null,
        document: { getElementById: () => ({}) }, dom: { saveSmoothImage: {} }, modals: null,
        brushSize: 1, updateSymmetryUI: noop, updateEvolutionOrientedLayout: noop, renderToScreen: noop,
        setBrushMode: (paint, continuous) => { context.mode = continuous ? 'continuous' : paint ? 'paint' : 'copy'; }
    });
    vm.runInContext(apply, context);
    return context;
}

test('app opening uses Startup brush and symmetry despite conflicting working profile values', () => {
    for (const mode of ['paint', 'continuous', 'copy']) {
        for (const symmetry of ['off', 'vertical', 'horizontal', 'mandala', 'kaleidoscope']) {
            const settings = defaultWorkspaceSettings();
            Object.assign(settings.startup, { brushMode: mode, symmetry });
            settings.brush = { size: 9, mode: mode === 'copy' ? 'paint' : 'copy', symmetry: symmetry === 'off' ? 'vertical' : 'off' };
            const h = harness();
            h.applyWorkspacePreferences(settings, { startup: true });
            assert.equal(h.mode, mode);
            assert.equal(h.symmetryMode, symmetry);
            assert.equal(h.brushSize, 1, 'Startup brush size already applied must remain intact');
        }
    }
});

test('applying a profile during the session restores its working brush and symmetry', () => {
    const settings = defaultWorkspaceSettings();
    Object.assign(settings.startup, { brushMode: 'continuous', symmetry: 'off' });
    settings.brush = { size: 9, mode: 'copy', symmetry: 'vertical' };
    const h = harness();
    h.applyWorkspacePreferences(settings);
    assert.equal(h.mode, 'copy');
    assert.equal(h.symmetryMode, 'vertical');
    assert.equal(h.brushSize, 9);
});

test('each app opening starts with Quiet Flow despite saved growth; explicit profile changes retain their values',()=>{
 const settings=defaultWorkspaceSettings();settings.rules.contour.growth={branchChance:40,branchInterval:22,curvature:0};settings.rules.contour.lineColor='lightest';const h=harness();
 h.applyWorkspacePreferences(settings,{startup:true});assert.equal(h.contourRules.lineColor,'brush');assert.equal(settings.rules.contour.lineColor,'lightest');assert.deepEqual(JSON.parse(JSON.stringify(h.contourRules.growth)),INITIAL_CRACKS_GROWTH);
 assert.deepEqual(settings.rules.contour.growth,{branchChance:40,branchInterval:22,curvature:0},'opening override does not mutate the stored input');
 h.applyWorkspacePreferences(settings);assert.equal(h.contourRules.lineColor,'brush');assert.deepEqual(h.contourRules.growth,settings.rules.contour.growth);
});

test('new map defaults preserve saved frequency tables even when old default rules were omitted',()=>{
 const h=harness(),settings=defaultWorkspaceSettings();h.applyWorkspacePreferences(settings);assert.equal(h.cymaticsRules.frequency,925);assert.equal(h.cymaticsFrequencies.grid,20000);assert.equal(h.cymaticsFrequencies.circular,811);assert.equal(h.cymaticsFrequencies.clouds,20000);
 settings.cymaticsFrequencies={interference:11831,circular:5000,diagonal:4000,grid:6000};h.applyWorkspacePreferences(settings);assert.equal(h.cymaticsRules.frequency,11831);assert.equal(h.cymaticsFrequencies.interference,11831);assert.equal(h.cymaticsFrequencies.circular,5000);
 settings.rules.cymatics={pattern:'petals',strength:60,mode:'resonance',frequency:440,resonanceVersion:4};delete settings.cymaticsFrequencies;h.applyWorkspacePreferences(settings);assert.equal(h.cymaticsRules.frequency,440);assert.deepEqual(JSON.parse(JSON.stringify(h.cymaticsFrequencies)),{heart:123,diagonal:440,grid:440,circular:440,interference:440,clouds:440,cosmic:440});
});

test('map strengths survive profile loading, including omitted flat defaults and legacy shared strength',()=>{
 const h=harness(),settings=defaultWorkspaceSettings();h.applyWorkspacePreferences(settings);
 assert.equal(h.cymaticsRules.strength,10);assert.equal(h.cymaticsStrengths.cosmic,10);assert.equal(h.cymaticsStrengths.circular,35);
 settings.cymaticsStrengths={interference:65,circular:25};h.applyWorkspacePreferences(settings);
 assert.equal(h.cymaticsRules.strength,65);assert.equal(h.cymaticsStrengths.interference,65);assert.equal(h.cymaticsStrengths.circular,25);
 settings.rules.cymatics={...INITIAL_CYMATICS_RULES,strength:80,resonanceVersion:3};h.applyWorkspacePreferences(settings);
 assert.equal(h.cymaticsStrengths.circular,80);assert.equal(h.cymaticsStrengths.interference,65);
 delete settings.cymaticsStrengths;h.applyWorkspacePreferences(settings);
 assert(Object.values(h.cymaticsStrengths).every(value=>value===80));
});


test('applying a profile migrates legacy Polyrhythm block controls and clears the previous profile override', () => {
    const h = harness();
    const settings = defaultWorkspaceSettings();
    settings.polyrhythmUnifiedBlockSize = {enabled:false,size:8};
    settings.polyrhythmCircleBlockSize = {enabled:true,size:4};
    settings.polyrhythmCenterBlocks=true;
    h.applyWorkspacePreferences(settings);
    assert.deepEqual(h.polyrhythmBlockGroups,{
        squares:{enabled:false,size:8,disableShift:false,centerBlocks:true,perimeterWidth:1},
        circles:{enabled:true,size:4,disableShift:true,centerBlocks:true,perimeterWidth:1}
    });
    h.applyWorkspacePreferences(defaultWorkspaceSettings());
    assert.deepEqual(h.polyrhythmBlockGroups,DEFAULT_POLYRHYTHM_BLOCK_GROUPS);
});
