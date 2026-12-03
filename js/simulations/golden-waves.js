// Two perpendicular travelling waves. Their wavelengths (and temporal periods)
// have ratio phi, so the interference has no common mathematical repeat period.
export const GOLDEN_WAVE_RATIO = (1 + Math.sqrt(5)) / 2;
export const GOLDEN_WAVE_VERSION = 15;
let horizontal = new Float64Array(0), vertical = new Float64Array(0);

export function advanceGoldenWaves(board, colorCount, state, groups) {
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
