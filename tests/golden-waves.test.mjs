import test from 'node:test';
import assert from 'node:assert/strict';
import { GOLDEN_WAVE_RATIO } from '../js/simulations/golden-waves.js';
import { FIBONACCI_MODES, createFibonacciState, runFibonacciGeneration, validateFibonacciState, setFibonacciMode } from '../js/simulations/fibonacci.js';

const board = n => Array.from({ length:n*n },()=>({ k:10,v:10,isGold:false }));
const step = (tiles,state,count=64) => runFibonacciGeneration({ currentBoardState:tiles,currentPalette:Array(count) },state);

test('Golden Waves follows two analytic travelling waves with wavelengths in ratio phi',()=>{
    const n=13,tiles=board(n),state=createFibonacciState(n,0,'golden-waves',100);
    assert.equal(FIBONACCI_MODES.at(-1),'golden-waves');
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
        assert.equal(validateFibonacciState(state).version,15);
        step(tiles,state);setFibonacciMode(state,mode);
        assert.deepEqual(validateFibonacciState(state),state);
        step(tiles,state);assert.deepEqual(validateFibonacciState(state),state);
    }
    const state=createFibonacciState(21,0,'golden-waves');
    for(const patch of [{version:8},{version:14},{frame:1},{outgoing:{origin:0,orientation:0}},{map:{}},{roundness:0}]) {
        assert.throws(()=>validateFibonacciState({...state,...patch}));
    }
});
