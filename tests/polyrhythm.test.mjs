import test from 'node:test';
import assert from 'node:assert/strict';
import {createPolyrhythmState,restorePolyrhythmState,runPolyrhythmGeneration,validatePolyrhythmRatio} from '../js/simulations/polyrhythm.js';
import {defaultWorkspaceSettings,deserializeWorkspaceSettings,serializeWorkspaceSettings} from '../js/workspace-settings.js';

const makeBoard = n => Array.from({length:n*n}, (_,k)=>({k,v:k+.25,isGold:false,prevK:null}));
const colors = board => board.map(tile=>tile.k);

test('three horizontal beats and four vertical beats share one clockwise turn',()=>{
 const initial=[0,1,2,3];
 for(const [phase,expected] of [[0,initial],[2,[2,3,0,1]],[3,[1,0,3,2]],[11,[2,0,3,1]],[23,initial]]){
  const board=makeBoard(2);
  const state=restorePolyrhythmState({version:1,n:2,phase});
  runPolyrhythmGeneration(2,board,state);
  assert.deepEqual(colors(board),expected);
  assert.deepEqual(board.map(tile=>tile.v),expected.map(k=>k+.25));
  assert.equal(state.phase,(phase+1)%24);
 }
});

test('painted colors enter the rhythm, gold stays fixed and a saved phase continues exactly',()=>{
 const n=249, board=makeBoard(n), state=createPolyrhythmState(n);
 board[0].isGold=true;
 board[1].k=3;
 board[1].v=3;
 const histogram=colors(board).sort((a,b)=>a-b);
 for(let i=0;i<11;i++) runPolyrhythmGeneration(n,board,state);
 const checkpoint=JSON.parse(JSON.stringify(state)), copy=structuredClone(board);
 const resumed=restorePolyrhythmState(checkpoint);
 for(let i=0;i<37;i++){
  runPolyrhythmGeneration(n,board,state);
  runPolyrhythmGeneration(n,copy,resumed);
 }
 assert.deepEqual(board,copy);
 assert.deepEqual(state,resumed);
 assert.equal(board[0].k,0);
 assert.deepEqual(colors(board).sort((a,b)=>a-b),histogram);
 assert.throws(()=>restorePolyrhythmState({...checkpoint,phase:24}),/Invalid Polyrhythm state/);
});

test('custom ratios control the spacing of beats and round-trip in snapshots and profiles',()=>{
 const ratio=validatePolyrhythmRatio({horizontal:2,vertical:5});
 const original=createPolyrhythmState(2,ratio);
 for(const [phase,expected] of [[0,[0,1,2,3]],[1,[2,3,0,1]],[4,[1,0,3,2]],[9,[2,0,3,1]]]){
  const board=makeBoard(2), state=restorePolyrhythmState(JSON.parse(JSON.stringify({...original,phase})));
  runPolyrhythmGeneration(2,board,state);
  assert.deepEqual(colors(board),expected);
  assert.deepEqual(state.ratio,ratio);
 }
 assert.throws(()=>restorePolyrhythmState({...original,phase:20}),/Invalid Polyrhythm state/);
 for (const horizontal of [0,13,2.5,'2']) assert.throws(()=>validatePolyrhythmRatio({horizontal,vertical:5}),/Invalid Polyrhythm ratio/);
 const settings=defaultWorkspaceSettings();
 settings.simulationPreferences={polyrhythmRatio:ratio};
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).simulationPreferences.polyrhythmRatio,ratio);
});
