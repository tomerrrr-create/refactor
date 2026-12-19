const IMPLICIT_RECORDED_RATIO = Object.freeze({ horizontal: 3, vertical: 4 });
export const DEFAULT_POLYRHYTHM_RATIO = Object.freeze({ horizontal: 4, vertical: 8 });
export const POLYRHYTHM_MAX_BEATS = 12;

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

function timing({horizontal,vertical}) {
    let a = horizontal, b = vertical;
    while (b) [a,b] = [b,a % b];
    const horizontalPeriod = vertical / a;
    const verticalPeriod = horizontal / a;
    return {horizontalPeriod,verticalPeriod,meetingPeriod:horizontalPeriod * verticalPeriod};
}

export function createPolyrhythmState(n, ratio = DEFAULT_POLYRHYTHM_RATIO, coordinated = false) {
    return { version: 1, n, phase: 0,
        ...(samePolyrhythmRatio(ratio,IMPLICIT_RECORDED_RATIO) ? {} : {ratio:{...ratio}}),
        ...(coordinated ? {coordinated:true} : {}) };
}

export function restorePolyrhythmState(state) {
    if (state?.version !== 1 || !Number.isInteger(state.n) || state.n < 1 || state.n > 327 ||
        !Number.isInteger(state.phase) || state.phase < 0 ||
        (state.coordinated !== undefined && typeof state.coordinated !== 'boolean')) {
        throw new Error('Invalid Polyrhythm state');
    }
    const ratio = validatePolyrhythmRatio(polyrhythmStateRatio(state));
    if (state.phase >= 2 * timing(ratio).meetingPeriod) throw new Error('Invalid Polyrhythm state');
    return {...createPolyrhythmState(state.n,ratio,state.coordinated??false),phase:state.phase};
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

function ringIndex(n, inset, side, offset) {
    const topLeft = inset * (n + 1);
    if (offset < side) return topLeft + offset;
    if (offset < 2 * side) return topLeft + side + (offset - side) * n;
    if (offset < 3 * side) return topLeft + side * (n + 1) - (offset - 2 * side);
    return topLeft + side * n - (offset - 3 * side) * n;
}

function advanceCoordinated(n, board, beat, horizontalPeriod, verticalPeriod, meetingPeriod) {
    if (beat % meetingPeriod === 0) {
        for (let inset = 0, side = n - 1; side > 0; inset++, side -= 2) {
            shiftPath(board, 4 * side, offset => ringIndex(n, inset, side, offset));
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

export function runPolyrhythmGeneration(n, board, state, previousColors) {
    const beat = state.phase + 1;
    const {horizontalPeriod,verticalPeriod,meetingPeriod} = timing(polyrhythmStateRatio(state));
    const sharedBeat = beat % meetingPeriod === 0;
    const verticalBeat = beat % verticalPeriod === 0; // Includes every shared beat.
    if (verticalBeat && previousColors) {
        for (let i = 0; i < board.length; i++) previousColors[i] = board[i].k;
    }
    if (state.coordinated) {
        advanceCoordinated(n, board, beat, horizontalPeriod, verticalPeriod, meetingPeriod);
    } else if (sharedBeat) {
        const offset = (beat / meetingPeriod - 1) % 2;
        for (let y = offset; y + 1 < n; y += 2) {
            for (let x = offset; x + 1 < n; x += 2) {
                const i = y * n + x;
                rotateClockwise(board[i], board[i + 1], board[i + n + 1], board[i + n]);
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
    state.phase = beat % (2 * meetingPeriod);
    return verticalBeat;
}
