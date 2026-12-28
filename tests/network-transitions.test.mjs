import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createNetworkState,restoreNetworkState,validateNetworkSnapshot,runNetworkGeneration} from '../js/simulations/network.js';
const palette=Array.from({length:64},(_,i)=>'#'+(i*221991).toString(16).padStart(6,'0'));
const defaults={growth:65,branching:40,persistence:75,mode:'spatial'};
function scene(n,kind='sparse'){return Array.from({length:n*n},(_,i)=>{const x=i%n,y=Math.floor(i/n);let k=kind==='dense'?(i*13+y*7)%64:0;if(kind!=='dense')for(const [a,b,c]of [[.2,.25,60],[.75,.3,46],[.35,.75,32],[.8,.8,55]])if((x-a*n)**2+(y-b*n)**2<5)k=c;return {k,v:k,isGold:i===0};});}
const step=(board,state,rules=defaults)=>runNetworkGeneration({n:state.n,currentBoardState:board,currentPalette:palette,networkRules:rules},state);
test('painting, recoloring and erasure update source ownership',()=>{
 const n=61,board=scene(n),state=createNetworkState(n),rules={...defaults,branching:0};
 for(let frame=0;frame<25;frame++)step(board,state,rules);
 const index=30*n+30;board[index]={k:63,v:63};step(board,state,rules);
 let source=state.sources.find(s=>s[1]===30&&s[2]===30);assert(source,'new patch buds');
 assert(state.agents.some(a=>a.origin===source[0]&&a.k===63));
 const ids=new Set(state.agents.filter(a=>a.origin===source[0]).map(a=>a.id));
 board[index]={k:50,v:50};step(board,state,rules);
 assert(state.agents.some(a=>a.origin===source[0]&&a.k===50));assert(!state.agents.some(a=>ids.has(a.id)));
 board.forEach(t=>{if(!t.isGold)t.k=t.v=0;});step(board,state,rules);
 assert.equal(state.sources.length,0);assert.equal(state.agents.length,0);assert.equal(state.trails.length,0);
});
test('Spatial checkpoints with or without pinned identities remain readable',()=>{
 const board=scene(61),state=createNetworkState(61);
 for(let frame=0;frame<25;frame++)step(board,state);
 const before=state.nextId;
 step(board,state,{...defaults,growth:0});
 assert.equal(state.nextId,before);
 assert.equal(state.sourceMode,'spatial');
 for(const pinned of [false,true]){
  const saved={board:structuredClone(board),state:restoreNetworkState({...state,...(pinned?{stableSources:true}:{})})};
  const copy=structuredClone(saved);
  for(let frame=0;frame<70;frame++){
   step(saved.board,saved.state);
   step(copy.board,copy.state);
  }
  assert.deepEqual(copy,saved);
 }
 for(const invalid of [{transitionVersion:2},{sourceMode:'palette'},{stableSources:false}])assert.throws(()=>restoreNetworkState({...state,...invalid}));
 for(const rules of [{},{mode:'palette'}])assert.throws(()=>validateNetworkSnapshot({networkVersion:1,state,rules}),/retired Palette Order/);
});
// Reference hash captured from the unmodified engine with Spatial rules.
test('fresh Spatial runs retain their original trajectory',()=>{
 const board=scene(61),state=createNetworkState(61);
 for(let frame=0;frame<600;frame++)step(board,state);
 const {transitionVersion,sourceMode,stableSources,...runtime}=state;
 const hash=createHash('sha256').update(JSON.stringify({board,state:runtime})).digest('hex');
 assert.equal(hash,'b7633cdbb671e85e6960a7c244e16d183146785eb6b3449aebe586e2ba1a14a5');
});
