// Derived geometry only. Pigment remains in the board; phase is recorded by
// the existing circulation clock, so painting, history and replay stay live.
let geometry;
const TAU = 2 * Math.PI;

function prepare(n) {
    const center = (n - 1) / 2, focus = Math.max(.5, (n - 1) * .23);
    const count = n * n, distance = new Float64Array(count);
    const order = Array.from({length: count}, (_, i) => i);
    for (let i = 0; i < count; i++) {
        const x = i % n - center, y = Math.floor(i / n) - center;
        // Cassini distance has two minima and a connected figure-eight saddle.
        distance[i] = Math.sqrt(((x - focus) ** 2 + y * y) * ((x + focus) ** 2 + y * y)) / (2 * focus);
    }
    order.sort((a, b) => distance[a] - distance[b] || a - b);
    const paths = [];
    // Each complete Gerono path traverses both lobes in opposite directions.
    // Deduplicate within a path: its crossing must never duplicate a tile.
    for (let radius = 3; radius <= (n - 1) * .43; radius += 2) {
        const seen = new Set(), path = [];
        const samples = Math.max(64, Math.ceil(radius * 16));
        for (let sample = 0; sample < samples; sample++) {
            const t = sample * TAU / samples;
            const x = Math.round(center + radius * Math.sin(t));
            const y = Math.round(center + radius * .45 * Math.sin(2 * t));
            if (x < 0 || x >= n || y < 0 || y >= n) continue;
            const index = y * n + x;
            if (!seen.has(index)) { seen.add(index); path.push(index); }
        }
        if (path.length > 3) paths.push(path);
    }
    return {n, distance, order, paths, buffer: []};
}

export function runInfinityGeneration(n, board, phase = 0) {
    if (geometry?.n !== n) geometry = prepare(n);
    const {distance, order, paths, buffer} = geometry;
    const gap = Math.max(2, Math.floor(n * .45));
    for (let i = gap; i < order.length; i++) {
        const a = order[i], b = order[i - gap];
        if (board[a].isGold || board[b].isGold || (board[a].k - board[b].k) * (distance[a] - distance[b]) >= 0) continue;
        const tile = board[a]; board[a] = board[b]; board[b] = tile;
    }
    // Adjacent comparisons join the gapped lanes and keep the two focal
    // basins ordered by palette rank, including after a live sort change.
    for (let i = order.length - 1; i > 0; i--) {
        const a = order[i], b = order[i - 1];
        if (board[a].isGold || board[b].isGold ||
            (board[a].k - board[b].k) * (distance[a] - distance[b]) >= 0) continue;
        const tile = board[a]; board[a] = board[b]; board[b] = tile;
    }
    for (let p = phase % 4; p < paths.length; p += 4) {
        buffer.length = 0;
        const path = paths[p];
        for (const index of path) if (!board[index].isGold) buffer.push(board[index]);
        if (buffer.length < 2) continue;
        const stride = Math.max(1, Math.floor(n / 100)) % buffer.length;
        let source = buffer.length - stride;
        for (const index of path) {
            if (board[index].isGold) continue;
            if (source === buffer.length) source = 0;
            board[index] = buffer[source++];
        }
    }
    buffer.length = 0;
    return board;
}
