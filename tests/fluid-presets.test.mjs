import test from 'node:test';
import assert from 'node:assert/strict';
import {FLUID_PRESETS,fluidPresetCopy,matchingFluidPreset} from '../js/fluid-presets.js';
import {DEFAULT_INK_PREFERENCES,validateInkRules} from '../js/simulations/ink.js';
import {INITIAL_OIL_RULES,validateOilRules} from '../js/simulations/oil.js';
test('fluid presets use existing valid rules, distinct choices and four-language explanations',()=>{
 const configurations = [
  ['ink', DEFAULT_INK_PREFERENCES, validateInkRules, ['whirlpools','balanced','thick']],
  ['oil', INITIAL_OIL_RULES, validateOilRules, ['balanced','rounded','pearls','floating','restless']]
 ];
 for(const [kind,defaults,validate,ids] of configurations){
  const presets=FLUID_PRESETS[kind];
  assert.deepEqual(presets.map(preset=>preset.id),ids);
  assert.equal(new Set(presets.map(preset=>JSON.stringify(preset.rules))).size,ids.length);
  assert.deepEqual(presets[0].rules,defaults);
  assert.equal(matchingFluidPreset(kind,defaults).id,ids[0]);
  for(const p of presets){assert.deepEqual(validate(p.rules),p.rules);assert.equal(matchingFluidPreset(kind,p.rules).id,p.id);for(const lang of ['en','he','ru','nl']){const [name,description]=fluidPresetCopy(p,lang);assert(name.length>0&&description.length>10);}}
  assert.equal(matchingFluidPreset(kind,Object.fromEntries(Object.keys(defaults).map(key=>[key,1]))),undefined);
 }
});
