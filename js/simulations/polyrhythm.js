const HORIZONTAL_PERIOD = 4;
const VERTICAL_PERIOD = 3;
const MEETING_PERIOD = 12;
// The partition also alternates on each meeting.
const PHASE_COUNT = 2 * MEETING_PERIOD;

export function createPolyrhythmState(n) {
    return { version: 1, n, phase: 0 };
}

export function restorePolyrhythmState(state) {
    if (state?.version !== 1 || !Number.isInteger(state.n) || state.n < 1 || state.n > 327 ||
        !Number.isInteger(state.phase) || state.phase < 0 || state.phase >= PHASE_COUNT) {
        throw new Error('Invalid Polyrhythm state');
    }
    return { version: 1, n: state.n, phase: state.phase };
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

export function runPolyrhythmGeneration(n, board, state) {
    const beat = state.phase + 1;
    if (beat % MEETING_PERIOD === 0) {
        const offset = (beat / MEETING_PERIOD - 1) % 2;
        for (let y = offset; y + 1 < n; y += 2) {
            for (let x = offset; x + 1 < n; x += 2) {
                const i = y * n + x;
                rotateClockwise(board[i], board[i + 1], board[i + n + 1], board[i + n]);
            }
        }
    } else if (beat % HORIZONTAL_PERIOD === 0) {
        const offset = (beat / HORIZONTAL_PERIOD - 1) % 2;
        for (let y = 0; y < n; y++) {
            for (let x = offset; x + 1 < n; x += 2) {
                const i = y * n + x;
                exchange(board[i], board[i + 1]);
            }
        }
    } else if (beat % VERTICAL_PERIOD === 0) {
        const offset = (beat / VERTICAL_PERIOD - 1) % 2;
        for (let y = offset; y + 1 < n; y += 2) {
            for (let x = 0; x < n; x++) {
                const i = y * n + x;
                exchange(board[i], board[i + n]);
            }
        }
    }
    state.phase = beat % PHASE_COUNT;
}
