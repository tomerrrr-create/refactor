import test from 'node:test';
import assert from 'node:assert/strict';
import { GOLDEN_WAVE_RATIO, setGoldenWaveNeighbors, setGoldenWaveWrap, smartGoldenWaveSources, fixedGoldenWaveSources, setGoldenWaveSources } from '../js/simulations/golden-waves.js';
import { FIBONACCI_MODES, createFibonacciState, runFibonacciGeneration, validateFibonacciState, setFibonacciMode } from '../js/simulations/fibonacci.js';

const board = n => Array.from({ length:n*n },()=>({ k:10,v:10,isGold:false }));
const step = (tiles,state,count=64) => runFibonacciGeneration({ currentBoardState:tiles,currentPalette:Array(count) },state);

test('legacy version-15 recordings retain their analytic waves in ratio phi',()=>{
    const n=13,tiles=board(n),state=createFibonacciState(n,0,'golden-waves',100,0,15);
    assert.equal(FIBONACCI_MODES[0],'golden-waves');
    assert.equal(state.version,15);
    assert.equal(step(tiles,state),tiles);
    for(let row=0;row<n;row++)for(let column=0;column<n;column++) {
        const x=column*6*Math.PI/(n-1)-.055;
        const y=(row*6*Math.PI/(n-1)-.055)/GOLDEN_WAVE_RATIO;
        const speed=.16+.84*(Math.sin(x)+Math.sin(y)+2)/4;
        assert(Math.abs(tiles[row*n+column].v-10-speed)<1e-12);
        assert(speed>=.16&&speed<=1);
    }
    assert(new Set(tiles.map(t=>t.v)).size>n,'the crossing field varies along both axes');
});

test('wave encounters leave refractive memory that changes the future even on identical artwork',()=>{
    const n=31,tiles=board(n),state=createFibonacciState(n,0,'golden-waves',100);
    for(let i=0;i<500;i++)step(tiles,state);
    assert.equal(state.version,16);
    assert(state.waves.memory.some(value=>value>.2),'encounters leave a substantial trail');
    const withoutTrail=validateFibonacciState(state),alternate=structuredClone(tiles);
    withoutTrail.waves.memory.fill(0);
    for(let i=0;i<100;i++){step(tiles,state);step(alternate,withoutTrail);}
    assert(tiles.filter((tile,index)=>tile.k!==alternate[index].k).length>n*n/4,'past encounters affect the next artwork');
    const earlier=[...state.waves.memory];
    for(let i=0;i<500;i++)step(tiles,state);
    assert(earlier.reduce((sum,value,index)=>sum+Math.abs(value-state.waves.memory[index]),0)>5,'the medium keeps evolving after the initial wave fronts');
});

test('painting perturbs wave paths beyond the painted area; an unused trail decays',()=>{
    const n=31,tiles=board(n),state=createFibonacciState(n,0,'golden-waves',100);
    state.waves.memory[0]=1;
    step(tiles,state);assert.equal(state.waves.memory[0],.996);
    for(let i=0;i<300;i++)step(tiles,state);
    const alternate=structuredClone(tiles),other=validateFibonacciState(state);
    const center=Math.floor(n*n/2);
    alternate[center].k=(alternate[center].k+25)%64;alternate[center].v=alternate[center].k;
    for(let i=0;i<100;i++){step(tiles,state);step(alternate,other);}
    assert(tiles.filter((tile,index)=>index!==center&&tile.k!==alternate[index].k).length>30);
    assert.notDeepEqual(state.waves.memory,other.waves.memory);
});

test('serialized memory is detached from live buffers, validates strictly and resumes exactly',()=>{
    const tiles=board(17),state=createFibonacciState(17,0,'golden-waves',95,768);
    for(let i=0;i<120;i++)step(tiles,state);
    const saved=validateFibonacciState(state),text=JSON.stringify(saved),replay=structuredClone(tiles);
    for(let i=0;i<40;i++)step(tiles,state);
    assert.equal(JSON.stringify(saved),text,'live simulation cannot mutate a history checkpoint');
    for(let i=0;i<40;i++)step(replay,saved);
    assert.deepEqual(saved,state);assert.deepEqual(replay,tiles);
    for(const change of [memory=>memory.a.pop(),memory=>memory.memory[0]=2,memory=>memory.b[0]=NaN,memory=>memory.pigments[0]=-2]) {
        const invalid=structuredClone(state);change(invalid.waves);
        assert.throws(()=>validateFibonacciState(invalid));
    }
    const missing={...state};delete missing.waves;assert.throws(()=>validateFibonacciState(missing));
});

test('a mid-run recipe can reconstruct exact fractional colors from its wave runtime',()=>{
  for(const chance of [90,95,100])for(const count of [1,30]) {
    const tiles=board(17),state=createFibonacciState(17,0,'golden-waves',chance);
    for(let i=0;i<120;i++)step(tiles,state);
    const restored=validateFibonacciState(state),compressed=tiles.map(tile=>({...tile,v:tile.k}));
    for(let i=0;i<count;i++){step(tiles,state);step(compressed,restored);}
    assert.deepEqual(compressed,tiles);assert.deepEqual(restored,state);
  }
});

test('Golden Waves retains exact continuation, live paint and protected cells through JSON checkpoints',()=>{
    for(const n of [1,21])for(const chance of [95,100]) {
        const tiles=board(n),state=createFibonacciState(n,0,'golden-waves',chance,27421);
        tiles.at(-1).isGold=true;
        for(let i=0;i<45;i++)step(tiles,state);
        tiles[0]={k:37,v:37,isGold:n===1};
        const restored=validateFibonacciState(JSON.parse(JSON.stringify(state)));
        const replay=structuredClone(tiles),gold=structuredClone(tiles.at(-1));
        for(let i=0;i<100;i++) { step(tiles,state);step(replay,restored); }
        assert.deepEqual(tiles,replay);assert.deepEqual(state,restored);
        assert.deepEqual(tiles.at(-1),gold);
        assert(tiles.every(t=>t.k>=0&&t.k<64&&Number.isFinite(t.v)));
    }
});

test('Golden Waves switches with every current mode without leaking its checkpoint version',()=>{
    for(const mode of [...FIBONACCI_MODES,'crystal','voronoi','restart','branching']) {
        const state=createFibonacciState(21,0,mode),tiles=board(21);
        step(tiles,state);setFibonacciMode(state,'golden-waves');
        assert.equal(validateFibonacciState(state).version,16);
        step(tiles,state);setFibonacciMode(state,mode);
        assert.deepEqual(validateFibonacciState(state),state);
        step(tiles,state);assert.deepEqual(validateFibonacciState(state),state);
    }
    const state=createFibonacciState(21,0,'golden-waves');
    for(const patch of [{version:8},{version:14},{frame:1},{outgoing:{origin:0,orientation:0}},{map:{}},{roundness:0}]) {
        assert.throws(()=>validateFibonacciState({...state,...patch}));
    }
});


test('smart placements respect margins and separation, vary by seed, and replay exactly',()=>{
    for(const n of [1,2,3,21,249])for(let seed=0;seed<100;seed++) {
        const sources=smartGoldenWaveSources(n,seed);
        assert.deepEqual(sources,smartGoldenWaveSources(n,seed));
        const margin=Math.floor(n*.15);
        for(const i of sources){assert(i%n>=margin&&i%n<n-margin);assert(Math.floor(i/n)>=margin&&Math.floor(i/n)<n-margin);}
        if(n>1)assert(Math.hypot(sources[0]%n-sources[1]%n,Math.floor(sources[0]/n)-Math.floor(sources[1]/n))>=Math.max(1,(n-1)*.4));
    }
    assert(new Set(Array.from({length:50},(_,seed)=>smartGoldenWaveSources(41,seed).join(','))).size>30);
    const state=createFibonacciState(21,0,'golden-waves',100),tiles=board(21);
    setGoldenWaveSources(state,true,12345);
    for(let i=0;i<100;i++)step(tiles,state);
    const snapshot=validateFibonacciState(state),replay=structuredClone(tiles);
    assert.equal(snapshot.version,17);assert.deepEqual(snapshot.sources,state.sources);
    for(let i=0;i<50;i++){step(tiles,state);step(replay,snapshot);}
    assert.deepEqual(tiles,replay);assert.deepEqual(state,snapshot);
    for(const sources of [[0,0],[-1,2],[0,500],[0],[0,1.5]])assert.throws(()=>validateFibonacciState({...state,sources}));
    const memory=structuredClone(state.waves);setGoldenWaveSources(state,false,0);
    assert.equal(state.version,16);assert.equal(state.sources,undefined);assert.deepEqual(state.waves,memory);
});


test('2–8 sources keep legacy defaults, spacing, all drives and exact replay',()=>{
 for(const count of [2,3,4,5,6,7,8])for(const smart of [false,true]) {
  for(const n of [1,2,3,17]) {
   const state=createFibonacciState(n,0,'golden-waves',100),tiles=board(n);
   setGoldenWaveSources(state,smart,5423,count);
   assert.equal(state.sourceCount??2,count);
   assert.equal(state.sources?.length??2,count);
   const sources=state.sources??fixedGoldenWaveSources(n);
   if(n*n>=count)assert.equal(new Set(sources).size,count);
   step(tiles,state);
   if(count>2 && n*n>=count) sources.forEach((index,order)=>assert(Math.abs(state.waves[order%2?'b':'a'][index]-1.2*Math.sin(.16/GOLDEN_WAVE_RATIO**order))<1e-12));
   for(let i=0;i<25;i++)step(tiles,state);
   const saved=validateFibonacciState(state),replay=structuredClone(tiles);
   for(let i=0;i<25;i++){step(tiles,state);step(replay,saved);}
   assert.deepEqual(replay,tiles);assert.deepEqual(saved,state);
  }
 }
 const state=createFibonacciState(17,0,'golden-waves');setGoldenWaveSources(state,true,9,8);
 for(const patch of [{sourceCount:9},{sourceCount:2},{smartSources:1},{sources:[0,1]},{sources:Array(8).fill(0)}])assert.throws(()=>validateFibonacciState({...state,...patch}));
});

test('eight-neighbor propagation includes diagonals; default four remains identical',()=>{
 const n=9,four=createFibonacciState(n,0,'golden-waves',100),eight=validateFibonacciState(four),a=board(n),b=board(n),center=4*n+4,diagonal=5*n+5;
 four.waves.a[center]=1;eight.waves.a[center]=1;setGoldenWaveNeighbors(eight,true);step(a,four);step(b,eight);assert.equal(four.waves.a[diagonal],0);assert(eight.waves.a[diagonal]>0);
 const legacy=createFibonacciState(n,0,'golden-waves',95),unchanged=validateFibonacciState(legacy),x=board(n),y=board(n);setGoldenWaveNeighbors(unchanged,false);
 for(let i=0;i<200;i++){step(x,legacy);step(y,unchanged);}assert.deepEqual(x,y);assert.deepEqual(legacy,unchanged);
});
test('eight-neighbor checkpoints, multi-source placement changes and small reflected boards remain stable',()=>{
 for(const n of [1,2,3,17])for(const count of [2,8]){
  const state=createFibonacciState(n,0,'golden-waves',95,1234),tiles=board(n);setGoldenWaveSources(state,true,1234,count);setGoldenWaveNeighbors(state,true);tiles[0].isGold=true;
  for(let i=0;i<240;i++)step(tiles,state);const restored=validateFibonacciState(JSON.parse(JSON.stringify(state))),copy=structuredClone(tiles);assert.equal(restored.waveNeighbors,8);
  for(let i=0;i<60;i++){step(tiles,state);step(copy,restored);}assert.deepEqual(state,restored);assert.deepEqual(tiles,copy);assert.equal(tiles[0].k,10);assert(state.waves.memory.every(v=>v>=0&&v<=1));
  setGoldenWaveSources(state,false,1234,count);assert.equal(state.waveNeighbors,8);validateFibonacciState(state);
  const memory=structuredClone(state.waves);setGoldenWaveNeighbors(state,false);assert.equal(state.waveNeighbors,undefined);assert.deepEqual(state.waves,memory);
 }
 const state=createFibonacciState(9,0,'golden-waves');for(const waveNeighbors of [4,7,true,NaN])assert.throws(()=>validateFibonacciState({...state,waveNeighbors}));
 const old=createFibonacciState(9,0,'golden-waves',100,0,15);assert.throws(()=>validateFibonacciState({...old,waveNeighbors:8}));setGoldenWaveNeighbors(old,true);assert.equal(old.version,16);validateFibonacciState(old);setFibonacciMode(old,'corners');assert.equal(old.waveNeighbors,undefined);validateFibonacciState(old);
});

test('wrapped waves cross horizontal, vertical and diagonal seams only when enabled',()=>{
 const n=9;for(const eight of [false,true]){const original=createFibonacciState(n,0,'golden-waves',100),wrapped=validateFibonacciState(original),a=board(n),b=board(n);setGoldenWaveNeighbors(original,eight);setGoldenWaveNeighbors(wrapped,eight);original.waves.a[0]=wrapped.waves.a[0]=1;setGoldenWaveWrap(wrapped,true);step(a,original);step(b,wrapped);for(const index of [n-1,n*(n-1)]){assert.equal(original.waves.a[index],0);assert(wrapped.waves.a[index]>0);}assert.equal(original.waves.a[n*n-1],0);assert.equal(wrapped.waves.a[n*n-1]>0,eight);}
});
test('periodic topology has no privileged seam for either neighborhood',()=>{
 const n=11,move=i=>((Math.floor(i/n)+3)%n)*n+(i%n+4)%n;
 for(const eight of [false,true]){const state=createFibonacciState(n,0,'golden-waves',100,1234),tiles=board(n);setGoldenWaveSources(state,true,1234,2);setGoldenWaveNeighbors(state,eight);setGoldenWaveWrap(state,true);state.waves.a[0]=1;const shifted=validateFibonacciState(state),copy=board(n);shifted.sources=state.sources.map(move);for(const key of Object.keys(state.waves))for(let i=0;i<n*n;i++)shifted.waves[key][move(i)]=state.waves[key][i];
 for(let i=0;i<70;i++){step(tiles,state);step(copy,shifted);}for(let i=0;i<n*n;i++){assert.deepEqual(copy[move(i)],tiles[i]);for(const key of Object.keys(state.waves))assert.equal(shifted.waves[key][move(i)],state.waves[key][i]);}}
});
test('boundary changes preserve live memory and exact recorded continuation; missing marker retains reflection',()=>{
 for(const n of [1,2,3,17])for(const eight of [false,true]){const state=createFibonacciState(n,0,'golden-waves',95,1234),tiles=board(n);setGoldenWaveNeighbors(state,eight);for(let i=0;i<40;i++)step(tiles,state);const memory=structuredClone(state.waves);setGoldenWaveWrap(state,true);assert.deepEqual(state.waves,memory);for(let i=0;i<160;i++)step(tiles,state);const saved=validateFibonacciState(JSON.parse(JSON.stringify(state))),copy=structuredClone(tiles);assert.equal(saved.waveWrap,true);for(let i=0;i<70;i++){step(tiles,state);step(copy,saved);}assert.deepEqual(state,saved);assert.deepEqual(tiles,copy);const m=structuredClone(state.waves);setGoldenWaveWrap(state,false);assert.equal(state.waveWrap,undefined);assert.deepEqual(state.waves,m);validateFibonacciState(state);}
 const a=createFibonacciState(9,0,'golden-waves'),b=validateFibonacciState(a),x=board(9),y=board(9);setGoldenWaveWrap(b,false);for(let i=0;i<180;i++){step(x,a);step(y,b);}assert.deepEqual(x,y);assert.deepEqual(a,b);for(const waveWrap of [false,1,'true'])assert.throws(()=>validateFibonacciState({...a,waveWrap}));const legacy=createFibonacciState(9,0,'golden-waves',100,0,15);assert.throws(()=>validateFibonacciState({...legacy,waveWrap:true}));setGoldenWaveWrap(legacy,true);assert.equal(legacy.version,16);validateFibonacciState(legacy);setFibonacciMode(legacy,'corners');assert.equal(legacy.waveWrap,undefined);validateFibonacciState(legacy);
});
