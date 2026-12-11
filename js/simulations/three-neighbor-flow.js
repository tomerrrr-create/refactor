// Octagon targeting with three forward candidates instead of one. The first
// eligible candidate wins; a failed movement gate never retries another one.
export const THREE_NEIGHBOR_PERIOD = 65536;
const NEIGHBORS = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
let geometry;

export function threeNeighborTargets(n, index) {
    const row = Math.floor(index / n), col = index % n, center = (n - 1) / 2;
    const dy = row - center, dx = col - center, distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < .5) return [];
    // Same target and directional scoring as the original Octagon.
    const angle = Math.atan2(dy, dx) + .105;
    const radius = Math.max(.3, distance - .78);
    const desiredDX = center + radius * Math.cos(angle) - col;
    const desiredDY = center + radius * Math.sin(angle) - row;
    const length = Math.sqrt(desiredDX * desiredDX + desiredDY * desiredDY) || 1;
    const candidates = [];
    for (const [dr, dc] of NEIGHBORS) {
        const nr = row + dr, nc = col + dc;
        if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
        const score = (dc * desiredDX + dr * desiredDY) / (Math.sqrt(dc * dc + dr * dr) * length);
        if (score > .15) candidates.push({index: nr * n + nc, score});
    }
    // Stable ties retain Octagon's existing neighbor priority. No fourth
    // candidate may enter because of pigment, gold or a failed swap.
    return candidates.sort((a,b) => b.score - a.score).slice(0,3).map(candidate => candidate.index);
}

function prepare(n) {
    const targets = new Int32Array(n * n * 3).fill(-1);
    for (let i = 0; i < n * n; i++) targets.set(threeNeighborTargets(n,i), i * 3);
    return {n,targets};
}

function movementSample(index, phase) {
    let value = Math.imul(index + 1, 0x9e3779b9) ^ Math.imul(phase + 1, 0x85ebca6b);
    value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
    value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

export function runThreeNeighborFlowGeneration(n, board, phase = 0) {
    if (geometry?.n !== n) geometry = prepare(n);
    const {targets} = geometry;
    for (let i = 0; i < board.length; i++) {
        if (board[i].isGold) continue;
        for (let slot = i * 3; slot < i * 3 + 3; slot++) {
            const target = targets[slot];
            if (target < 0 || board[target].isGold || board[i].k >= board[target].k) continue;
            if (movementSample(i,phase) < .6) {
                const tile = board[i]; board[i] = board[target]; board[target] = tile;
            }
            break;
        }
    }
    return board;
}
