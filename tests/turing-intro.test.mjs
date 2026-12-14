import assert from 'node:assert/strict';
import test from 'node:test';
import { snapshotTuringRuntime, runTuringGeneration } from '../js/simulations/turing.js';

const n = 249;
const currentPalette = Array.from({ length: 264 }, (_, rank) => String(rank));
const turingRules = { feed: 0.034, kill: 0.056, dA: 1, dB: 0.5, timeStep: 1 };

test('Turing eases a dark drawing into a pattern while legacy playback retains its immediate mapping', () => {
    const drawing = Array.from({ length: n * n }, (_, index) => ({
        k: [8, 18, 28, 38][Math.floor((index % n) * 4 / n)],
        isGold: index === 0
    }));
    const step = (currentBoardState, turingState, turingVersion) =>
        runTuringGeneration({ n, currentPalette, currentBoardState, turingState, turingRules, turingVersion });
    const legacy = step(drawing, null, 1);
    assert(legacy.nextBoardState.slice(1).every(({ k }) => k === 0));

    const initial = step(drawing);
    const intro = initial.nextTuringState.intro;
    assert.deepEqual([...intro.ranks], drawing.map(({ k }) => k));
    assert(intro.mix > 0 && intro.mix < 0.03);
    assert(new Set(initial.nextBoardState.map(({ k }) => k)).size > 15);
    assert.equal(initial.nextBoardState[0], drawing[0]);

    const checkpoint = snapshotTuringRuntime(initial.nextTuringState);
    assert.equal(checkpoint.A, initial.nextTuringState.A);
    assert.equal(checkpoint.nextA, undefined);
    const originalA = checkpoint.A.slice();
    const second = step(initial.nextBoardState, initial.nextTuringState);
    assert.deepEqual(checkpoint.A, originalA);
    const resumed = step(initial.nextBoardState, checkpoint);
    assert.deepEqual(resumed.nextBoardState, second.nextBoardState);

    const previousIntro = step(drawing, null, 2);
    assert.notDeepEqual(previousIntro.nextTuringState.B, initial.nextTuringState.B);

    let frame = second;
    for (let i = 2; i < 12; i++) frame = step(frame.nextBoardState, frame.nextTuringState);
    assert.equal(frame.nextTuringState.intro, null);
    assert(new Set(frame.nextBoardState.map(({ k }) => k)).size > 20);
    assert.equal(frame.nextBoardState[0], drawing[0]);
});
