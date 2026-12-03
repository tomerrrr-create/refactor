// Version 10 Golden Bloom geometry. A seed fixes both the source positions
// and the pigment arrival times so artwork and recordings resume exactly.
const TURN = 2 * Math.PI;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const SOURCE_SPEEDS = [1, .9, 1.08, .96, 1.04];
const plans = [];

function bloomArrival(x, y, sources, speed) {
    let arrival = Infinity;
    for (const source of sources) {
        const dx = x - source.x, dy = y - source.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 1e-9) return 1;

        // A logarithmic arm and a shorter offshoot reach each band before
        // their surroundings. The space between the arms fills in behind them.
        const angle = Math.atan2(dy, dx) - source.phase - 5.6 * Math.log1p(distance * 8);
        const armGap = (1 - Math.cos(angle)) / 2;
        const forkGap = (1 - Math.cos(angle - 1.85)) / 2;
        const arm = 1 + .82 * armGap ** 2;
        const fork = 1.15 + .94 * forkGap ** 2 + Math.max(0, .095 - distance) * 7;
        const time = distance * Math.min(arm, fork) / (speed * source.speed);
        arrival = Math.min(arrival, time);
    }
    return 1 + Math.ceil(arrival);
}

export function getFibonacciBloomPlan(n, seed) {
    const cached = plans.find(plan => plan.n === n && plan.seed === seed);
    if (cached) return cached;

    const center = (n - 1) / 2;
    const rotation = TURN * seed / 2 ** 32;
    const sources = SOURCE_SPEEDS.map((speed, index) => {
        const angle = rotation + index * GOLDEN_ANGLE;
        const radius = .12 + .155 * Math.sqrt(index / (SOURCE_SPEEDS.length - 1));
        return {
            x: (Math.round(center + n * radius * Math.cos(angle)) - center) / n,
            y: (Math.round(center + n * radius * Math.sin(angle)) - center) / n,
            phase: angle + .65, speed
        };
    });
    const speed = Math.max(.0034, .45 / (n * n));
    const arrivals = [];
    for (let row = 0; row < n; row++) {
        const y = (row - center) / n;
        for (let column = 0; column < n; column++) {
            const x = (column - center) / n;
            const theta = Math.atan2(y, x) - rotation;
            // Small angular variations leave an irregular rim inside the board.
            const rim = .427 + .014 * Math.sin(5 * theta) + .007 * Math.cos(8 * theta) + .004 * Math.sin(13 * theta);
            if (x * x + y * y > rim * rim) continue;
            const frame = bloomArrival(x, y, sources, speed);
            (arrivals[frame] ??= []).push(row * n + column);
        }
    }

    const cells = [], frameEnds = [0];
    for (let frame = 1; frame < arrivals.length; frame++) {
        if (arrivals[frame]) cells.push(...arrivals[frame]);
        frameEnds.push(cells.length);
    }
    const plan = { n, seed, cells, frameEnds };
    if (plans.length === 3) plans.shift();
    plans.push(plan);
    return plan;
}
