import test from 'node:test';
import assert from 'node:assert/strict';
import {TREE_MODES,TREE_HUMAN_MODES,treeCycleModes,validateTreeRules} from '../js/tree-settings.js';
import {defaultEvolutionCycleMode} from '../js/evolution-mode-memory.js';
import {createExperimentalSimulationFlags} from '../js/experimental-simulations.js';
import {defaultWorkspaceSettings,defaultSimulationPreferences,serializeWorkspaceSettings,deserializeWorkspaceSettings,validateWorkspaceSettings} from '../js/workspace-settings.js';
import {createProfileState} from '../js/profile-state.js';
const disk=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};};
test('H then F are the default human choices; all recorded modes remain valid',()=>{
 assert.deepEqual(treeCycleModes(),['living-h','living-f']);assert.equal(defaultEvolutionCycleMode('tree'),'living-h');
 assert.equal(treeCycleModes(true),TREE_HUMAN_MODES);assert.deepEqual(TREE_HUMAN_MODES,['living-h','living-f','living-a']);assert.equal(TREE_MODES.length,9);
 for(const mode of TREE_MODES)assert.doesNotThrow(()=>validateTreeRules({mode}));
});
test('comparison visibility defaults Off and survives reopening without hiding Tree itself',()=>{
 const storage=disk(),flags=createExperimentalSimulationFlags({storage});assert.equal(flags.visible('treeVariants'),false);assert.equal(flags.visible('tree'),true);
 flags.set('treeVariants',true);assert.equal(createExperimentalSimulationFlags({storage}).visible('treeVariants'),true);
 flags.set('treeVariants',false);assert.deepEqual(treeCycleModes(flags.visible('treeVariants')),['living-h','living-f']);
});
test('comparison visibility exports/imports and auto-persists independently per profile',()=>{
 const storage=disk(),snapshot={settings:{...defaultWorkspaceSettings(),simulationPreferences:defaultSimulationPreferences()}},profiles=createProfileState(snapshot,storage);
 assert.equal(snapshot.settings.simulationPreferences.treeVariantsVisible,false);
 const changed=structuredClone(profiles.draft());changed.settings.simulationPreferences.treeVariantsVisible=true;profiles.capture(changed);
 const restored=createProfileState(snapshot,storage);assert.equal(restored.draft().settings.simulationPreferences.treeVariantsVisible,true);restored.select(1);assert.equal(restored.draft().settings.simulationPreferences.treeVariantsVisible,false);
 assert.equal(deserializeWorkspaceSettings(serializeWorkspaceSettings(changed.settings)).simulationPreferences.treeVariantsVisible,true);
 changed.settings.simulationPreferences.treeVariantsVisible='true';assert.throws(()=>validateWorkspaceSettings(changed.settings));
});

test('Tree master defaults On, persists per profile, and retains child choices',()=>{
 const storage=disk(),flags=createExperimentalSimulationFlags({storage});assert.equal(flags.visible('tree'),true);flags.set('treeVariants',true);flags.set('treeGrowthDebug',true);flags.set('tree',false);
 const restored=createExperimentalSimulationFlags({storage});assert.equal(restored.visible('tree'),false);assert.equal(restored.visible('treeVariants'),true);assert.equal(restored.visible('treeGrowthDebug'),true);
 const snapshot={settings:{...defaultWorkspaceSettings(),simulationPreferences:defaultSimulationPreferences()}},profiles=createProfileState(snapshot,storage);assert.equal(snapshot.settings.simulationPreferences.treeVisible,true);
 const changed=profiles.draft();changed.settings.simulationPreferences.treeVisible=false;profiles.capture(changed);
 const reopened=createProfileState(snapshot,storage);assert.equal(reopened.draft().settings.simulationPreferences.treeVisible,false);reopened.select(1);assert.equal(reopened.draft().settings.simulationPreferences.treeVisible,true);
 assert.equal(deserializeWorkspaceSettings(serializeWorkspaceSettings(changed.settings)).simulationPreferences.treeVisible,false);changed.settings.simulationPreferences.treeVisible='false';assert.throws(()=>validateWorkspaceSettings(changed.settings));
});
