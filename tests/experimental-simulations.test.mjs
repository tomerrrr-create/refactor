import test from 'node:test';
import assert from 'node:assert/strict';
import {createExperimentalSimulationFlags,EXPERIMENTAL_SIMULATIONS_KEY} from '../js/experimental-simulations.js';
test('Breathe, Geometric Flow, Fibonacci and ordinary evolutions stay visible',()=>{
 const flags=createExperimentalSimulationFlags({storage:{getItem:()=>null}});
 assert(flags.visible('spiral'));assert(flags.visible('breathe'));assert(flags.visible('fibonacci'));
 assert.equal(flags.visible('turing'),true);
 assert(flags.visible('ink'));assert(flags.visible('network'));
 assert.throws(()=>flags.set('breathe',false));
 assert.throws(()=>flags.set('turing',true));assert.throws(()=>flags.set('oil',true));
});
test('retired switches cannot change the availability of The Orb or Fibonacci',()=>{
 const stale={spiral:false,fibonacci:false,expandedGeometricFlow:false,patterns:false,breathe:false};
 const flags=createExperimentalSimulationFlags({storage:{getItem:()=>JSON.stringify(stale)}});
 for(const id of ['spiral','fibonacci','expandedGeometricFlow','patterns','breathe']){
  assert(flags.visible(id));
  assert.throws(()=>flags.set(id,false));
 }
 assert(flags.visible('breathe'));
});
test('invalid or unavailable storage is safe and retains session choices',()=>{
 for(const value of ['bad','[]','true','null']){
  const flags=createExperimentalSimulationFlags({storage:{getItem:()=>value}});
  assert(flags.visible('spiral'));assert(flags.visible('breathe'));assert(flags.visible('fibonacci'));
 }
 const flags=createExperimentalSimulationFlags({storage:{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}}});
 flags.set('treeGrowthDebug',true);assert(flags.visible('treeGrowthDebug'));flags.set('treeGrowthDebug',false);assert(!flags.visible('treeGrowthDebug'));
});
test('Tessellations and split Polyrhythm stay enabled despite old opt-outs',()=>{
 const storage={getItem:()=>JSON.stringify({patternsCombined:false,polyrhythmCircles:false})};
 const flags=createExperimentalSimulationFlags({storage});
 assert(flags.visible('polyrhythmCircles'));
 assert(flags.visible('crystal'));
 assert(!flags.visible('octagonal'));
 assert(!flags.visible('pinwheel-map'));
 assert(flags.visible('apollonian'));
 assert(flags.visible('voronoi'));
 assert.throws(()=>flags.set('patternsCombined',false));
 assert.throws(()=>flags.set('polyrhythmCircles',false));
});
