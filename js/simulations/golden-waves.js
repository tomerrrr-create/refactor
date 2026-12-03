// Version 16: two driven wave fields share a fading refractive memory.
// Version 15 remains the analytic, perpendicular-wave recording format.
export const GOLDEN_WAVE_RATIO = (1 + Math.sqrt(5)) / 2;
export const LEGACY_GOLDEN_WAVE_VERSION = 15;
export const GOLDEN_WAVE_VERSION = 16;
export const SMART_GOLDEN_WAVE_VERSION = 17;

export function smartGoldenWaveSources(n, seed) {
    let cursor = seed >>> 0;
    const random = () => { cursor = (Math.imul(cursor,1664525)+1013904223)>>>0; return cursor/2**32; };
    const margin = Math.floor(n*.15), span = Math.max(1,n-2*margin);
    const point = () => [margin+Math.floor(random()*span),margin+Math.floor(random()*span)];
    const first = point(); let second = first, best = -1;
    for(let attempt=0;attempt<64;attempt++) {
        const candidate=point(), distance=Math.hypot(candidate[0]-first[0],candidate[1]-first[1]);
        if(distance>best){best=distance;second=candidate;}
        if(distance>=Math.max(1,(n-1)*.4))break;
    }
    return [first[1]*n+first[0],second[1]*n+second[0]];
}

export function setGoldenWaveSources(state, enabled, seed) {
    if(!state.waves)return; // Legacy recordings keep their original engine.
    state.version=enabled?SMART_GOLDEN_WAVE_VERSION:GOLDEN_WAVE_VERSION;
    if(enabled)state.sources=smartGoldenWaveSources(state.n,seed);
    else delete state.sources;
}
let horizontal = new Float64Array(0), vertical = new Float64Array(0);

const fields = ['a', 'previousA', 'b', 'previousB', 'memory', 'pigments'];
export function createGoldenWaveMemory(n) {
    return Object.fromEntries(fields.map(key => [key, Array(n*n).fill(key === 'pigments' ? -1 : 0)]));
}

export function restoreGoldenWaveMemory(n, value) {
    const copy = {};
    for (const key of fields) {
        const values = value?.[key];
        if (!Array.isArray(values) || values.length !== n*n || values.some(number =>
            !Number.isFinite(number) || (key === 'pigments'
                ? number < -1 || number > 0xffffffff
                : key === 'memory' ? number < 0 || number > 1 : Math.abs(number) > 3))) {
            throw new Error('Invalid Golden Waves memory: ' + key);
        }
        copy[key] = [...values];
    }
    return copy;
}

const bound = value => Math.max(-3, Math.min(3, value));
const rankOf = (tile, count) => Number.isFinite(tile.v) && Math.round(tile.v) % count === tile.k ? tile.v : tile.k;
function propagate(field, previous, index, left, right, above, below, speed) {
    const value = field[index], velocity = value-previous[index];
    const laplacian = field[left]+field[right]+field[above]+field[below]-4*value;
    return bound(value + .982*velocity + speed*laplacian - .001*value - .002*value**3);
}

export function advanceGoldenWaves(board, colorCount, state, groups) {
    if (state.version === LEGACY_GOLDEN_WAVE_VERSION) return advanceLegacyWaves(board, colorCount, state, groups);
    const { n, waves } = state;
    const { a, b, previousA: nextA, previousB: nextB, memory, pigments } = waves;
    const phase = state.seed / 2 ** 32 * 2 * Math.PI;
    const [sourceA,sourceB] = state.sources ?? [Math.floor(n*.35)*n + Math.min(n-1, Math.floor(n*.25)),
        Math.floor(n*.65)*n + Math.min(n-1, Math.floor(n*.75))];
    // Brush changes inject local impulses. Our own last output is retained so
    // color animation is never mistaken for another brush stroke.
    for (let index = 0; index < board.length; index++) {
        const tile = board[index];
        if (tile.isGold || (pigments[index] >= 0 && tile.k === Math.round(pigments[index])%colorCount)) continue;
        let reference = pigments[index] < 0 ? -1 : Math.round(pigments[index])%colorCount;
        if (reference < 0) {
            // Existing artwork seeds the medium through its local contrast.
            const column = index%n;
            reference = (board[column ? index-1 : index].k + board[column+1<n ? index+1 : index].k +
                board[index>=n ? index-n : index].k + board[index+n<board.length ? index+n : index].k)/4;
        }
        let difference = (tile.k - reference) / colorCount;
        difference -= Math.round(difference);
        a[index] = bound(a[index] + difference*2.4);
        b[index] = bound(b[index] - difference*1.8);
        memory[index] = Math.min(1, memory[index] + Math.abs(difference)*.6);
    }
    for (let row = 0; row < n; row++) for (let column = 0; column < n; column++) {
        const index = row*n + column;
        // Reflecting edges: no wraparound or artificial dark border.
        const left = column ? index-1 : index, right = column+1<n ? index+1 : index;
        const above = row ? index-n : index, below = row+1<n ? index+n : index;
        const overlap = Math.abs(a[index]*b[index]);
        memory[index] = Math.min(1, memory[index]*.996 + .014*overlap/(.025+overlap)*(1-memory[index]));
        const propagation = .18/(1+3.5*memory[index]);
        // Previous fields become next buffers; neighbors read current fields
        // only, so traversal order cannot steer the propagation.
        nextA[index] = propagate(a, nextA, index, left, right, above, below, propagation);
        nextB[index] = propagate(b, nextB, index, left, right, above, below, propagation);
        if (index === sourceA) nextA[index] = 1.2*Math.sin(state.generation*.16 + phase);
        if (index === sourceB) nextB[index] = 1.2*Math.sin(state.generation*.16/GOLDEN_WAVE_RATIO + phase);
        const tile = board[index];
        const last = pigments[index];
        const tracked = last >= 0 && Math.round(last)%colorCount === tile.k;
        if (tracked) tile.v = last;
        if (!tile.isGold && (!groups || groups.advances[groups.cellGroups[index]])) {
            const speed = Math.min(1.2, .04 + .85*Math.abs(nextA[index]-nextB[index]) + .35*memory[index]);
            // INIT_STATE recipes compress the board to integer colors. Runtime
            // pigment coordinates retain sub-color progress across a mid-run
            // recording; a changed brush color instead starts at its new rank.
            const rank = tracked ? last : rankOf(tile,colorCount);
            tile.v = ((rank+speed)%colorCount+colorCount)%colorCount;
            tile.k = Math.round(tile.v)%colorCount;
        }
        pigments[index] = rankOf(tile,colorCount);
    }
    waves.a = nextA; waves.previousA = a;
    waves.b = nextB; waves.previousB = b;
    return board;
}

function advanceLegacyWaves(board, colorCount, state, groups) {
    if (horizontal.length !== state.n) {
        horizontal = new Float64Array(state.n);
        vertical = new Float64Array(state.n);
    }
    const spatial = 6 * Math.PI / Math.max(1, state.n - 1);
    const time = state.generation * .055;
    const offset = state.seed / 2 ** 32 * 2 * Math.PI;
    for (let coordinate = 0; coordinate < state.n; coordinate++) {
        horizontal[coordinate] = Math.sin(coordinate * spatial - time + offset);
        vertical[coordinate] = Math.sin((coordinate * spatial - time) / GOLDEN_WAVE_RATIO + offset);
    }
    for (let row = 0; row < state.n; row++) {
        for (let column = 0; column < state.n; column++) {
            const index = row * state.n + column, tile = board[index];
            if (tile.isGold || (groups && !groups.advances[groups.cellGroups[index]])) continue;
            // Accumulate fractional palette steps on the live pigment. A fresh
            // brush sample changes this pigment without resetting the waves.
            const rank = Number.isFinite(tile.v) && Math.round(tile.v) % colorCount === tile.k ? tile.v : tile.k;
            const speed = .16 + .84 * (horizontal[column] + vertical[row] + 2) / 4;
            tile.v = ((rank + speed) % colorCount + colorCount) % colorCount;
            tile.k = Math.round(tile.v) % colorCount;
        }
    }
    return board;
}
