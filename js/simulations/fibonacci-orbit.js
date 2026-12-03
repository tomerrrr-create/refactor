// A logarithmic spiral gains a factor of phi in radius every quarter turn.
// Trace continuous paths before spreading color from them onto the square grid.
const PHI = (1 + Math.sqrt(5)) / 2;
const TIGHTNESS = Math.log(PHI) / (Math.PI / 2);
const BRANCH_RADII = [5, 13, 34, 89];
const ROOT_SPEED = .78;
const SAMPLE_DISTANCE = .48;

function traceSpiral(n, { x, y, heading, delay, speed, radiusLimit, handedness, branches }, visit) {
    const startRadius = .65;
    const tangent = Math.atan2(handedness, TIGHTNESS);
    const startAngle = heading - tangent;
    const centerX = x - startRadius * Math.cos(startAngle);
    const centerY = y - startRadius * Math.sin(startAngle);
    const lengthFactor = Math.hypot(1, TIGHTNESS) / TIGHTNESS;
    let branch = 0;
    for (let radius = startRadius; radius <= radiusLimit; radius += SAMPLE_DISTANCE / lengthFactor) {
        const angle = startAngle + handedness * Math.log(radius / startRadius) / TIGHTNESS;
        const px = centerX + radius * Math.cos(angle), py = centerY + radius * Math.sin(angle);
        const frame = delay + 1 + Math.ceil((radius - startRadius) * lengthFactor / speed);
        const column = Math.round(px), row = Math.round(py);
        if (column < 0 || column >= n || row < 0 || row >= n) continue;
        visit(row * n + column, frame);

        if (branches && radius >= BRANCH_RADII[branch]) {
            branch++;
            const branchLimit = Math.min(n * .29, radius / PHI);
            traceSpiral(n, {
                x: px, y: py, heading: angle + tangent - handedness * .75,
                delay: frame + 5, radiusLimit: branchLimit,
                handedness: -handedness, speed: speed * .74, branches: false
            }, visit);
        }
    }
}

export function spiralOrbitArrivals(n, sources) {
    const arrivals = new Uint32Array(n * n).fill(0xffffffff);
    const batches = [];
    function visit(index, frame) {
        if (frame >= arrivals[index]) return;
        arrivals[index] = frame;
        (batches[frame] ??= []).push(index);
    }
    const scale = Math.min(1, Math.max(.095, (n - 1) / 12));
    for (const [index, source] of sources.entries()) {
        traceSpiral(n, {
            x: source.origin % n, y: Math.floor(source.origin / n),
            heading: Math.atan2(source.inwardY, source.inwardX), delay: source.delay,
            speed: ROOT_SPEED * (1 - index * .035) / Math.sqrt(scale),
            radiusLimit: n * 1.55, handedness: 1, branches: true
        }, visit);
    }

    // Spread from the paths more slowly than their tips travel, so the curved
    // arms remain visible as they broaden and eventually cover the board.
    const axialTime = Math.max(1, Math.round(15 * scale));
    const diagonalTime = Math.max(axialTime, Math.round(21 * scale));
    for (let frame = 1; frame < batches.length; frame++) {
        for (const cell of batches[frame] ?? []) {
            if (arrivals[cell] !== frame) continue;
            const row = Math.floor(cell / n), column = cell % n;
            for (let dy = Math.max(-1, -row); dy <= Math.min(1, n - 1 - row); dy++) {
                for (let dx = Math.max(-1, -column); dx <= Math.min(1, n - 1 - column); dx++) {
                    if (dx || dy) visit(cell + dy * n + dx, frame + (dx && dy ? diagonalTime : axialTime));
                }
            }
        }
    }
    return arrivals;
}
