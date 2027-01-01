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
test('Polyrhythm starts in Dual Mode and keeps an explicit opt-out',()=>{
 const saved=new Map();
 const storage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
 const flags=createExperimentalSimulationFlags({storage});
 assert(flags.visible('polyrhythmCircles'));
 flags.set('polyrhythmCircles',false);
 assert.equal(createExperimentalSimulationFlags({storage}).visible('polyrhythmCircles'),false);
});
test('Patterns Combined hides only the secondary Tessellations controls and keeps its choice',()=>{
 const saved=new Map();
 const storage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
 const flags=createExperimentalSimulationFlags({storage});
 assert(flags.visible('patternsCombined'));
 assert.equal(saved.size,0);
 assert(flags.visible('crystal'));
 assert(!flags.visible('octagonal'));
 assert(!flags.visible('pinwheel-map'));
 assert(flags.visible('apollonian'));
 assert(flags.visible('voronoi'));
 assert(createExperimentalSimulationFlags({storage}).visible('patternsCombined'));
 flags.set('patternsCombined',false);
 assert(flags.visible('octagonal'));
 assert(flags.visible('pinwheel-map'));
 const reopened=createExperimentalSimulationFlags({storage});
 assert(!reopened.visible('patternsCombined'));
 assert(reopened.visible('octagonal'));
 assert(reopened.visible('pinwheel-map'));
});
