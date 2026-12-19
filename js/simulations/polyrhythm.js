const IMPLICIT_RECORDED_RATIO = Object.freeze({ horizontal: 3, vertical: 4 });
export const DEFAULT_POLYRHYTHM_RATIO = Object.freeze({ horizontal: 4, vertical: 8 });
export const POLYRHYTHM_MAX_BEATS = 12;
export const DEFAULT_POLYRHYTHM_SORT_ALLOWANCE = 25;
export const POLYRHYTHM_MAX_BLOCK_SIZE = 327;
export const POLYRHYTHM_MAX_ROTATION_STEPS = 4 * (POLYRHYTHM_MAX_BLOCK_SIZE - 1);
export const DEFAULT_POLYRHYTHM_ROTATION = Object.freeze({size:2,skipPercent:0,direction:'clockwise',steps:1});

export const POLYRHYTHM_PRESETS = Object.freeze([
    { name:'standard', ratio:DEFAULT_POLYRHYTHM_RATIO, rotation:DEFAULT_POLYRHYTHM_ROTATION, blendSharedBeat:true, sortAware:false, sortAllowance:DEFAULT_POLYRHYTHM_SORT_ALLOWANCE, enabled:true },
    { name:'weave', ratio:DEFAULT_POLYRHYTHM_RATIO, rotation:{...DEFAULT_POLYRHYTHM_ROTATION,size:4,steps:2}, blendSharedBeat:true, sortAware:false, sortAllowance:DEFAULT_POLYRHYTHM_SORT_ALLOWANCE, enabled:true },
    { name:'echoes', ratio:DEFAULT_POLYRHYTHM_RATIO, rotation:{...DEFAULT_POLYRHYTHM_ROTATION,size:3,skipPercent:1}, blendSharedBeat:true, sortAware:false, sortAllowance:DEFAULT_POLYRHYTHM_SORT_ALLOWANCE, enabled:true }
]);
export const POLYRHYTHM_CYCLE = Object.freeze(POLYRHYTHM_PRESETS.map((_,index)=>index));

function validPercent(value) {
    return Number.isInteger(value) && value>=0 && value<=100;
}

function validSeed(value) {
    return Number.isInteger(value) && value>=0 && value<=0xffffffff;
}

export function validatePolyrhythmCycle(slots) {
    if (!Array.isArray(slots) || slots.length !== POLYRHYTHM_PRESETS.length) throw new Error('Invalid Polyrhythm cycle');
    const legacyOrder = slots.every(slot=>slot?.sortAware===undefined);
    const ordered = legacyOrder ? [slots[0],slots[2],slots[1]] : slots;
    const normalized = POLYRHYTHM_CYCLE.map(index=>{
        const {ratio,rotation,blendSharedBeat,sortAware,sortAllowance = DEFAULT_POLYRHYTHM_SORT_ALLOWANCE,enabled=true,reduceFlicker=false,staggerRotation=false} = ordered[index] ?? {};
        if (!ratio || !rotation || typeof blendSharedBeat !== 'boolean' || typeof enabled !== 'boolean' ||
            typeof reduceFlicker !== 'boolean' || typeof staggerRotation !== 'boolean') throw new Error('Invalid Polyrhythm cycle slot');
        if ((sortAware !== undefined && typeof sortAware !== 'boolean') || !validPercent(sortAllowance)) {
            throw new Error('Invalid Polyrhythm sort setting');
        }
        const {size,skipPercent,steps} = validatePolyrhythmRotation(rotation);
        const beats = validatePolyrhythmRatio(ratio);
        const experiments = {...(reduceFlicker ? {reduceFlicker} : {}), ...(staggerRotation ? {staggerRotation} : {})};
        // The previous factory slot was 5:8. Preserve edited legacy slots and new explicit 5:8 choices.
        if (legacyOrder && index===1 && beats.horizontal===5 && beats.vertical===8 &&
            size===2 && skipPercent===0 && steps===2 && blendSharedBeat) {
            const preset=POLYRHYTHM_PRESETS[index];
            return {ratio:{...preset.ratio},rotation:{size:preset.rotation.size,skipPercent,steps},blendSharedBeat,sortAware:false,sortAllowance,enabled,...experiments};
        }
        return {ratio:beats,rotation:{size,skipPercent,steps},blendSharedBeat,sortAware:sortAware??false,sortAllowance,enabled,...experiments};
    });
    if (!normalized.some(slot=>slot.enabled)) throw new Error('Polyrhythm cycle needs an enabled slot');
    return normalized;
}

export function validatePolyrhythmRotation(value = DEFAULT_POLYRHYTHM_ROTATION) {
    const {size,skipPercent,direction = 'clockwise',steps} = value ?? {};
    if (!Number.isInteger(size) || size < 2 || size > POLYRHYTHM_MAX_BLOCK_SIZE ||
        !validPercent(skipPercent) ||
        !['clockwise','counterclockwise'].includes(direction) ||
        !Number.isInteger(steps) || steps < 1 || steps > POLYRHYTHM_MAX_ROTATION_STEPS) {
        throw new Error('Invalid Polyrhythm block rotation');
    }
    return {size,skipPercent,direction,steps};
}

export function samePolyrhythmRotation(first, second) {
    return first.size===second.size && first.skipPercent===second.skipPercent &&
        first.direction===second.direction && first.steps===second.steps;
}

export function validatePolyrhythmRatio(value = DEFAULT_POLYRHYTHM_RATIO) {
    const {horizontal,vertical} = value ?? {};
    if (![horizontal,vertical].every(beat => Number.isInteger(beat) && beat >= 1 && beat <= POLYRHYTHM_MAX_BEATS)) {
        throw new Error('Invalid Polyrhythm ratio');
    }
    return {horizontal,vertical};
}

export function samePolyrhythmRatio(first, second) {
    return first.horizontal === second.horizontal && first.vertical === second.vertical;
}

export function polyrhythmStateRatio(state) {
    return state.ratio === undefined ? IMPLICIT_RECORDED_RATIO : state.ratio;
}

function gcd(a,b) {
    while (b) [a,b] = [b,a % b];
    return a;
}

function timing({horizontal,vertical}) {
    const divisor = gcd(horizontal,vertical);
    const horizontalPeriod = vertical / divisor;
    const verticalPeriod = horizontal / divisor;
    return {horizontalPeriod,verticalPeriod,meetingPeriod:horizontalPeriod * verticalPeriod};
}

export function createPolyrhythmState(n, ratio = DEFAULT_POLYRHYTHM_RATIO, coordinated = false,
    rotation = DEFAULT_POLYRHYTHM_ROTATION, rotationRandom = 0, sortAware = false, {allowance=0,seed=0,staggerRotation=false} = {}) {
    return { version: 1, n, phase: 0,
        ...(samePolyrhythmRatio(ratio,IMPLICIT_RECORDED_RATIO) ? {} : {ratio:{...ratio}}),
        ...(coordinated ? {coordinated:true} : {}),
        ...(staggerRotation ? {staggerRotation:true} : {}),
        ...(sortAware ? {sortAware:true} : {}),
        ...(sortAware && allowance>0 ? {sortAllowance:allowance,sortRandom:seed} : {}),
        ...(samePolyrhythmRotation(rotation,DEFAULT_POLYRHYTHM_ROTATION) ? {} : {rotation:{...rotation}}),
        ...(rotation.skipPercent ? {rotationRandom} : {}) };
}

export function restorePolyrhythmState(state) {
    if (state?.version !== 1 || !Number.isInteger(state.n) || state.n < 1 || state.n > 327 ||
        !Number.isInteger(state.phase) || state.phase < 0 ||
        (state.coordinated !== undefined && typeof state.coordinated !== 'boolean') ||
        (state.sortAware !== undefined && typeof state.sortAware !== 'boolean') ||
        (state.staggerRotation !== undefined && typeof state.staggerRotation !== 'boolean')) {
        throw new Error('Invalid Polyrhythm state');
    }
    const ratio = validatePolyrhythmRatio(polyrhythmStateRatio(state));
    const rotation = validatePolyrhythmRotation(state.rotation);
    const {meetingPeriod} = timing(ratio);
    if (state.phase >= cycleLength(meetingPeriod, state)) throw new Error('Invalid Polyrhythm state');
    if (rotation.skipPercent && !validSeed(state.rotationRandom)) throw new Error('Invalid Polyrhythm rotation seed');
    if (state.pendingRotation !== undefined && (state.pendingRotation !== true || !state.staggerRotation ||
        state.coordinated || meetingPeriod === 1 || state.phase % meetingPeriod !== 0)) {
        throw new Error('Invalid pending Polyrhythm rotation');
    }
    const allowance=state.sortAllowance===undefined ? 0 : state.sortAllowance;
    if (!validPercent(allowance) || (allowance>0 && (!state.sortAware || !validSeed(state.sortRandom)))) {
        throw new Error('Invalid Polyrhythm sort chance');
    }
    return {...createPolyrhythmState(state.n,ratio,state.coordinated??false,rotation,state.rotationRandom,
        state.sortAware,{allowance,seed:state.sortRandom,staggerRotation:state.staggerRotation}),
        phase:state.phase,...(state.pendingRotation ? {pendingRotation:true} : {})};
}

function exchange(first, second) {
    if (first.isGold || second.isGold) return;
    const k = first.k, v = first.v;
    first.prevK = second.prevK = null;
    first.k = second.k;
    first.v = second.v;
    second.k = k;
    second.v = v;
}

function rotateClockwise(topLeft, topRight, bottomRight, bottomLeft) {
    if (topLeft.isGold || topRight.isGold || bottomRight.isGold || bottomLeft.isGold) return;
    const k = bottomLeft.k, v = bottomLeft.v;
    topLeft.prevK = topRight.prevK = bottomRight.prevK = bottomLeft.prevK = null;
    bottomLeft.k = bottomRight.k;
    bottomLeft.v = bottomRight.v;
    bottomRight.k = topRight.k;
    bottomRight.v = topRight.v;
    topRight.k = topLeft.k;
    topRight.v = topLeft.v;
    topLeft.k = k;
    topLeft.v = v;
}

// Move each pigment one place along a closed path, leaving protected cells fixed.
function shiftPath(board, length, indexAt) {
    let first = null, k, v;
    for (let offset = 0; offset < length; offset++) {
        const tile = board[indexAt(offset)];
        if (tile.isGold) continue;
        const nextK = tile.k, nextV = tile.v;
        if (first) {
            tile.k = k;
            tile.v = v;
            tile.prevK = null;
        } else first = tile;
        k = nextK;
        v = nextV;
    }
    if (first) {
        first.k = k;
        first.v = v;
        first.prevK = null;
    }
}

function polyrhythmRingIndex(n, topLeft, side, offset) {
    if (offset < side) return topLeft + offset;
    if (offset < 2 * side) return topLeft + side + (offset - side) * n;
    if (offset < 3 * side) return topLeft + side * (n + 1) - (offset - 2 * side);
    return topLeft + side * n - (offset - 3 * side) * n;
}

function rotateRing(n, board, topLeft, side, steps) {
    const length = 4 * side;
    const shift = ((steps % length) + length) % length;
    if (!shift) return;
    const count = gcd(length,shift);
    for (let start = 0; start < count; start++) {
        let offset = start;
        const first = board[polyrhythmRingIndex(n,topLeft,side,start)];
        let k = first.k, v = first.v;
        do {
            offset = (offset + shift) % length;
            const tile = board[polyrhythmRingIndex(n,topLeft,side,offset)];
            const nextK = tile.k, nextV = tile.v;
            tile.k = k;
            tile.v = v;
            tile.prevK = null;
            k = nextK;
            v = nextV;
        } while (offset !== start);
    }
}

function protectedBlock(n, board, x, y, size) {
    for (let row = y; row < y + size; row++) {
        for (let column = x; column < x + size; column++) {
            if (board[row*n+column].isGold) return true;
        }
    }
    return false;
}

function rankDifferenceDelta(neighbor, before, after) {
    if (neighbor.isGold) return 0;
    return Math.abs(neighbor.k-after) - Math.abs(neighbor.k-before);
}

// Compare only edges a turn can change against the surrounding drawing.
// Ties keep the regular turn, including blocks that cover the whole board.
function preservesPaletteContinuity(n, board, x, y, size, steps) {
    const side = size-1, length = 4*side, topLeft = y*n+x;
    const shift = ((steps % length) + length) % length;
    if (!shift) return true;
    let delta = 0;
    for (let offset=0; offset<length; offset++) {
        const index = polyrhythmRingIndex(n,topLeft,side,offset);
        const fromIndex = polyrhythmRingIndex(n,topLeft,side,(offset+length-shift)%length);
        const before=board[index].k, after=board[fromIndex].k;
        if (before===after) continue;
        const row=Math.floor(index/n), column=index%n;
        if (row===y && y>0) delta+=rankDifferenceDelta(board[index-n],before,after);
        if (row===y+side && row<n-1) delta+=rankDifferenceDelta(board[index+n],before,after);
        if (column===x && x>0) delta+=rankDifferenceDelta(board[index-1],before,after);
        if (column===x+side && column<n-1) delta+=rankDifferenceDelta(board[index+1],before,after);
    }
    return delta<=0;
}

function allowPaletteTurn(state) {
    const chance=state.sortAllowance??0;
    if (!chance) return false;
    // Keep this stream separate from the regular block skip chance.
    state.sortRandom=(Math.imul(state.sortRandom,1664525)+1013904223)>>>0;
    return state.sortRandom < chance * 0x100000000 / 100;
}

function rotateConfiguredBlocks(n, board, state, shifted, group = null) {
    const {size,skipPercent,direction,steps} = state.rotation??DEFAULT_POLYRHYTHM_ROTATION;
    const offset = shifted && (size === 2 || size < n) ? n % size || 1 : 0;
    const signedSteps = direction === 'clockwise' ? steps : -steps;
    if (skipPercent === 100) return;
    for (let y = offset; y + size <= n; y += size) {
        for (let x = offset; x + size <= n; x += size) {
            if (group !== null && ((x - offset + y - offset) / size) % 2 !== group) continue;
            if (protectedBlock(n,board,x,y,size)) continue;
            if (skipPercent) {
                state.rotationRandom = (Math.imul(state.rotationRandom,1664525)+1013904223)>>>0;
                if (state.rotationRandom < skipPercent * 0x100000000 / 100) continue;
            }
            if (state.sortAware && state.sortAllowance!==100 &&
                !preservesPaletteContinuity(n,board,x,y,size,signedSteps) && !allowPaletteTurn(state)) continue;
            for (let inset = 0, side = size - 1; side > 0; inset++, side -= 2) {
                const topLeft = (y+inset)*n+x+inset;
                rotateRing(n,board,topLeft,side,signedSteps);
            }
        }
    }
}

function advanceCoordinated(n, board, beat, horizontalPeriod, verticalPeriod, meetingPeriod) {
    if (beat % meetingPeriod === 0) {
        for (let inset = 0, side = n - 1; side > 0; inset++, side -= 2) {
            shiftPath(board, 4 * side, offset => polyrhythmRingIndex(n, inset*(n+1), side, offset));
        }
        return;
    }
    const forward = beat < meetingPeriod;
    if (beat % horizontalPeriod === 0) {
        for (let row = 0; row < n; row++) {
            shiftPath(board, n, offset => row * n + (forward ? offset : n - 1 - offset));
        }
    } else if (beat % verticalPeriod === 0) {
        for (let column = 0; column < n; column++) {
            shiftPath(board, n, offset => (forward ? offset : n - 1 - offset) * n + column);
        }
    }
}

function cycleLength(meetingPeriod, {staggerRotation, coordinated}) {
    return staggerRotation && !coordinated && meetingPeriod === 1 ? 4 : 2 * meetingPeriod;
}

export function runPolyrhythmGeneration(n, board, state, previousColors) {
    const beat = state.phase + 1;
    const {horizontalPeriod,verticalPeriod,meetingPeriod} = timing(polyrhythmStateRatio(state));
    const sharedBeat = beat % meetingPeriod === 0;
    const verticalBeat = beat % verticalPeriod === 0; // Includes every shared beat.
    const stagger = state.staggerRotation === true && !state.coordinated;
    const deferredRotation = stagger && meetingPeriod > 1 && state.pendingRotation === true;
    const blendBeat = verticalBeat || deferredRotation;
    if (blendBeat && previousColors) {
        for (let i = 0; i < board.length; i++) previousColors[i] = board[i].k;
    }
    if (state.coordinated) {
        advanceCoordinated(n, board, beat, horizontalPeriod, verticalPeriod, meetingPeriod);
    } else if (sharedBeat) {
        const offset = (beat / meetingPeriod - 1) % 2;
        if (stagger && meetingPeriod === 1) {
            rotateConfiguredBlocks(n, board, state, (state.phase >> 1) % 2, state.phase % 2);
        } else if (stagger) {
            rotateConfiguredBlocks(n, board, state, offset, 0);
            state.pendingRotation = true;
        } else if (state.rotation || state.sortAware) rotateConfiguredBlocks(n,board,state,offset);
        else {
            for (let y = offset; y + 1 < n; y += 2) {
                for (let x = offset; x + 1 < n; x += 2) {
                    const i = y * n + x;
                    rotateClockwise(board[i], board[i + 1], board[i + n + 1], board[i + n]);
                }
            }
        }
    } else if (beat % horizontalPeriod === 0) {
        const offset = (beat / horizontalPeriod - 1) % 2;
        for (let y = 0; y < n; y++) {
            for (let x = offset; x + 1 < n; x += 2) {
                const i = y * n + x;
                exchange(board[i], board[i + 1]);
            }
        }
    } else if (verticalBeat) {
        const offset = (beat / verticalPeriod - 1) % 2;
        for (let y = offset; y + 1 < n; y += 2) {
            for (let x = 0; x < n; x++) {
                const i = y * n + x;
                exchange(board[i], board[i + n]);
            }
        }
    }
    if (deferredRotation) {
        rotateConfiguredBlocks(n, board, state, state.phase === 0 ? 1 : 0, 1);
        delete state.pendingRotation;
    }
    state.phase = beat % cycleLength(meetingPeriod, state);
    return blendBeat;
}
