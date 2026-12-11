import test from 'node:test';
import assert from 'node:assert/strict';
import {runSpiralGeneration} from '../js/simulations/spiral.js';
import {sortColorsArray, SORT_MODES} from '../js/colors.js';
import {defaultWorkspaceSettings, defaultSimulationPreferences, serializeWorkspaceSettings, deserializeWorkspaceSettings} from '../js/workspace-settings.js';
import {validateProfileSnapshot} from '../js/profile-state.js';

function makeBoard(n, size = 24) {
    let seed = 391;
    return Array.from({length: n*n}, (_, id) => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return {k: Math.floor(seed / 2**32 * size), v: id, isGold: id % 523 === 0};
    });
}
function advance(n, board, rules, count) {
    for (let i=0; i<count; i++) runSpiralGeneration({n,currentBoardState:board,spiralRules:rules});
}
function focalRanks(n, board) {
    const center=(n-1)/2, offset=(n-1)*.23;
    return [-1,1].map(side => board.filter((_,i) => Math.hypot(i%n-center-side*offset,Math.floor(i/n)-center)<n*.055));
}
const average = tiles => tiles.reduce((total,tile)=>total+tile.k,0)/tiles.length;

test('Infinity preserves whole tiles, gold anchors and exact continuation across cache/size changes', () => {
    for (const n of [1,2,16,51,100,16]) {
        const initial=makeBoard(n), board=initial.slice(), rules={method:'infinity'};
        advance(n,board,rules,257);
        assert.equal(new Set(board).size,initial.length);
        assert.deepEqual(board.map(t=>t.v).sort((a,b)=>a-b),initial.map(t=>t.v));
        initial.forEach((tile,i)=>{if(tile.isGold)assert.strictEqual(board[i],tile);});
        const checkpoint=board.slice(), recorded=JSON.parse(JSON.stringify(rules));
        advance(n,board,rules,31);
        advance(3,makeBoard(3),{method:'infinity'},5);
        advance(n,checkpoint,recorded,31);
        assert.deepEqual(checkpoint,board);
        assert.deepEqual(recorded,rules);
        if(n>2)assert.notDeepEqual(board,initial);
    }
});

test('both Infinity foci attract the beginning of every selected color order, including after a live remap', () => {
    const n=81;
    const colors=['#000000','#ffffff','#e31324','#238e35','#1832c8','#f7dd29','#a81fc1','#13bccb','#5b2931','#80d25b','#ed9253','#7e7e7e'];
    const board=makeBoard(n,colors.length);
    let palette=colors;
    for(const {method} of SORT_MODES) {
        const sorted=sortColorsArray(colors,method);
        for(const tile of board) tile.k=sorted.indexOf(palette[tile.k]);
        palette=sorted;
        advance(n,board,{method:'infinity'},400);
        for(const focus of focalRanks(n,board)) assert(average(focus)<1.5,method+' focal ranks');
        // This tests actual colors too: remapping retains pigment, then rank
        // comparisons bring the new order's first entries to both foci.
        for(const focus of focalRanks(n,board)) {
            const first=focus.filter(tile=>sorted.slice(0,3).includes(palette[tile.k]));
            assert(first.length/focus.length>.85,method+' focal colors');
        }
    }
});

test('Infinity remains live after settling, responds to fresh paint and differs from single-center flow', () => {
    const n=61, board=makeBoard(n), rules={method:'infinity'};
    advance(n,board,rules,600);
    const settled=board.slice();
    advance(n,board,rules,40);
    assert.notDeepEqual(board,settled);
    for(let i=0;i<n;i++)board[(n-1)*n+i]={k:0,v:-i-1,isGold:false};
    advance(n,board,rules,100);
    assert(board.slice(0,(n-1)*n).some(tile=>tile.v<0));
    const diamond=makeBoard(n);advance(n,diamond,{method:'radial'},740);
    assert.notDeepEqual(board,diamond);
});

test('Infinity selection and custom cycle survive settings and profile serialization', () => {
    const settings=defaultWorkspaceSettings();
    settings.rules.spiral={...settings.rules.spiral,method:'infinity'};
    settings.simulationPreferences={...defaultSimulationPreferences(),geometricFlowCycle:['infinity']};
    const decoded=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
    assert.equal(decoded.rules.spiral.method,'infinity');
    assert.deepEqual(decoded.simulationPreferences.geometricFlowCycle,['infinity']);
    assert.equal(validateProfileSnapshot({settings}).settings.rules.spiral.method,'infinity');
});
