import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const toggle = source.slice(source.indexOf('function togglePlayPauseLife('), source.indexOf('function getRandomGridPosition('));
for (const simulation of ['gameOfLife', 'sandpile', 'islands', 'contour']) {
    test(`${simulation}: macro can install generation-one commands before the first frame`, () => {
        const c = vm.createContext({updateTreeGrowthDebug() {}, armedSimulation: simulation, isLifePlaying: false, isExecutingMacroCommand: true, isMacroPlaying:false, cracksState:null, contourMode:'contours',
            currentSortMethod: 'luminance', currentGenerationCount: 0, dom: { iconPlay: { style: {} }, iconPause: { style: {} }, btnStepForward: {} },
            window: { logArtEvent() {} }, setSimulationRunning() {}, updateUndoRedoButtons() {}, getCurrentState: () => ({}), contourRules: {}, getContourRecordingRules: () => ({}),
            islandsSession: {islandsVersion:1,seed:42,state:42,steps:0}, getGameOfLifeRecordingRules: () => ({}), getChiFlowRecordingRules: () => ({}) });
        let callback, generations = 0;
        c.gameLoop = () => generations++;
        c.requestAnimationFrame = fn => { callback = fn; return 1; };
        vm.runInContext(toggle, c);
        c.togglePlayPauseLife();
        if (simulation === 'contour') assert.equal(generations, 1); // Other evolutions retain their existing timing.
        else { assert.equal(generations, 0); callback(); assert.equal(generations, 1); }
        c.isLifePlaying = false; c.isExecutingMacroCommand = false; generations = 0;
        c.togglePlayPauseLife(); assert.equal(generations, 1); // Manual Play remains immediate.
    });
}
