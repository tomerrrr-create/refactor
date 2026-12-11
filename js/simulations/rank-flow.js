// Experimental Octagon variant: only the acceptance law differs. Geometry,
// inward rank priority and complete-tile swaps follow the original Octagon.
export const RANK_FLOW_PERIOD = 65536;

export function rankSwapChance(first, second, paletteLength) {
    const separation = Math.min(1, Math.abs(second - first) / Math.max(1, paletteLength - 1));
    return .6 * separation;
}

// Reproducible uniform gates, keyed by cell and recorded generation phase.
// No global RNG or pigment is cached, so live drawing/sorting remains immediate.
function rankFlowSample(index, phase) {
    let value = Math.imul(index + 1, 0x9e3779b9) ^ Math.imul(phase + 1, 0x85ebca6b);
    value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
    value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

export function runRankFlowGeneration(n, board, paletteLength, phase = 0) {

    const centerR = (n - 1) / 2;
    const centerC = (n - 1) / 2;

    const baseSpinStrength = 0.105;
    const pullStrength = 0.78;

    for (let row = 0; row < n; row++) {
        for (let col = 0; col < n; col++) {
            const i = row * n + col;
            if (board[i].isGold) continue;

            const dy = row - centerR;
            const dx = col - centerC;
            const distToCenter = Math.sqrt(dx * dx + dy * dy);
            if (distToCenter < 0.5) continue;

            const currentAngle = Math.atan2(dy, dx);
            const targetRadius = Math.max(0.3, distToCenter - pullStrength);
            const targetAngle  = currentAngle + baseSpinStrength;

            const targetR = centerR + targetRadius * Math.sin(targetAngle);
            const targetC = centerC + targetRadius * Math.cos(targetAngle);

            const desiredDX = targetC - col;
            const desiredDY = targetR - row;
            const desiredLen = Math.sqrt(desiredDX * desiredDX + desiredDY * desiredDY) || 1;

            const neighbors = [
                {dr: -1, dc: 0}, {dr: 1, dc: 0},
                {dr: 0, dc: -1}, {dr: 0, dc: 1},
                {dr: -1, dc: -1}, {dr: -1, dc: 1},
                {dr: 1, dc: -1}, {dr: 1, dc: 1}
            ];

            let bestScore = -1;
            let bestNr = row;
            let bestNc = col;

            for (const {dr, dc} of neighbors) {
                const nr = row + dr;
                const nc = col + dc;
                if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;

                const moveLen = Math.sqrt(dc * dc + dr * dr) || 1;
                const score = (dc * desiredDX + dr * desiredDY) / (moveLen * desiredLen);

                if (score > bestScore) {
                    bestScore = score;
                    bestNr = nr;
                    bestNc = nc;
                }
            }

            if (bestScore > 0.15) {
                const target_i = bestNr * n + bestNc;

                if (!board[target_i].isGold &&
                    board[i].k < board[target_i].k &&
                    rankFlowSample(i, phase) < rankSwapChance(board[i].k, board[target_i].k, paletteLength)) {

                    [board[i], board[target_i]] =
                     [board[target_i], board[i]];
                }
            }
        }
    }
    return board;
}
