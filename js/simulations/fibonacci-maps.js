// Geometry and replay state for the four map-based Fibonacci modes.
import { MIN_PATTERN_GROWTH_SPEED, resolvePatternGrowthSpeed, validatePatternGrowthMode } from './pattern-growth.js';

export const FIBONACCI_MAPS = Object.freeze(['pinwheel-map', 'octagonal', 'apollonian', 'voronoi']);
const SCALE = [1, 3, 1];
export const MAP_LIMITS = {
    growthSpeed: [25, 200, 25],
    tileSize: SCALE,
    circleMinimum: SCALE,
    seedDensity: SCALE,
    crystalEdges: [0, 200, 25]
};
export const MAP_DEFAULTS = {
    'pinwheel-map': { growthSpeed: 25, tileSize: 3, crystalEdges: 75 },
    octagonal: { growthSpeed: 25, tileSize: 3, crystalEdges: 50 },
    apollonian: { growthSpeed: 50, circleMinimum: 1, crystalEdges: 200 },
    voronoi: { growthSpeed: 25, seedDensity: 1, crystalEdges: 75 }
};
export const DEFAULT_MAP_PREFERENCES = Object.fromEntries(Object.entries(MAP_DEFAULTS)
    .map(([mode, settings]) => [mode, { ...settings, growthSpeedAuto: true }]));
const TANGENT_CIRCLES_VERSION = 5;
const MAX_SEEDS = 32;
const FRAME_MAX = 0xffffffff;
let cachedPlan;

export function validateMapSettings(mode, settings) {
    const clean = {};
    for (const key of Object.keys(MAP_DEFAULTS[mode])) {
        const [min, max, step] = MAP_LIMITS[key];
        const value = settings?.[key];
        if (!Number.isInteger(value) || value < min || value > max || (value - min) % step !== 0) {
            throw new Error('Invalid Fibonacci map setting: ' + key);
        }
        clean[key] = value;
    }
    return { ...clean, ...validatePatternGrowthMode(settings) };
}

export function createFibonacciMap(mode, layoutSeed = 0) {
    return { version: mode === 'apollonian' ? TANGENT_CIRCLES_VERSION : 1, frame: 0, front: 0, settings: { ...MAP_DEFAULTS[mode] },
        ...(mode === 'voronoi' ? { seeds: [] } : {}), ...(mode === 'apollonian' ? { layoutSeed } : {}) };
}

export function validateFibonacciMap(mode, n, map) {
    const { version, frame, front, seeds, settings, layoutSeed } = map ?? {};
    const growingCircles = mode === 'apollonian' && Number.isInteger(version) && version >= 2 && version <= TANGENT_CIRCLES_VERSION;
    if ((version !== 1 && !growingCircles) || frame !== (frame >>> 0) || !Number.isSafeInteger(front) ||
        front < frame * MIN_PATTERN_GROWTH_SPEED || front > frame * 200) throw new Error('Invalid Fibonacci map checkpoint');
    if (growingCircles ? layoutSeed !== (layoutSeed >>> 0) : layoutSeed !== undefined) {
        throw new Error('Invalid Tangent Circles layout seed');
    }
    if (mode === 'voronoi') {
        if (!Array.isArray(seeds) || seeds.length > MAX_SEEDS || new Set(seeds).size !== seeds.length ||
            seeds.some(index => !Number.isInteger(index) || index < 0 || index >= n * n)) {
            throw new Error('Invalid Voronoi seeds');
        }
    } else if (seeds !== undefined) throw new Error('Unexpected Fibonacci map seeds');
    return { version, frame, front, settings: validateMapSettings(mode, settings), ...(seeds ? { seeds: [...seeds] } : {}),
        ...(growingCircles ? { layoutSeed } : {}) };
}

export function seedFibonacciMap(state, changes) {
    if (state?.mode !== 'voronoi') return;
    const samples = Array.from(changes, change => change.i);
    if (samples.length) addVoronoiSeed(state, samples[Math.floor(samples.length / 2)]);
}

export function addVoronoiSeed(state, point) {
    if (state?.mode !== 'voronoi') return false;
    const { n, map } = state;
    const { seeds } = map;
    if (!Number.isInteger(point) || point < 0 || point >= n * n) return false;
    const distance = Math.max(1, n / 30);
    if (seeds.some(index => Math.hypot(index % n - point % n, (index / n | 0) - (point / n | 0)) < distance)) return false;
    state.map = { ...map, seeds: [...seeds.slice(1 - MAX_SEEDS), point] };
    return true;
}

const phase = (x, y) => Math.round(Math.hypot(x, y) * 1.1 + Math.atan2(y, x) * 7);
function makePlan(n) {
    const size = n * n;
    const period = new Uint8Array(size);
    period.fill(7);
    const edge = new Float32Array(size);
    edge.fill(Infinity);
    return { period, edge, offsets: new Int16Array(size), delay: new Uint16Array(size) };
}

function rasterPolygon(n, plan, vertices, interval, offset) {
    const polygon = vertices.map(([x, y]) => [x + (n - 1) / 2, y + (n - 1) / 2]);
    const columns = polygon.map(point => point[0]), rows = polygon.map(point => point[1]);
    const left = Math.max(0, Math.ceil(Math.min(...columns) - 1e-6));
    const right = Math.min(n - 1, Math.floor(Math.max(...columns) + 1e-6));
    const top = Math.max(0, Math.ceil(Math.min(...rows) - 1e-6));
    const bottom = Math.min(n - 1, Math.floor(Math.max(...rows) + 1e-6));
    if (left > right || top > bottom) return;
    const centerX = columns.reduce((sum, x) => sum + x, 0) / columns.length;
    const centerY = rows.reduce((sum, y) => sum + y, 0) / rows.length;
    const sides = polygon.map(([x, y], i) => {
        const [nextX, nextY] = polygon[(i + 1) % polygon.length];
        const dx = nextX - x, dy = nextY - y;
        const sign = Math.sign(dx * (centerY - y) - dy * (centerX - x)) / Math.hypot(dx, dy);
        return [-dy * sign, dx * sign, (dy * x - dx * y) * sign];
    });
    for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) {
            let distance = Infinity;
            for (let side = 0; side < sides.length; side++) {
                const coefficients = sides[side];
                const edge = coefficients[0] * x + coefficients[1] * y + coefficients[2];
                if (edge < distance) distance = edge;
                if (distance < -1e-6) break;
            }
            if (distance < -1e-6) continue;
            const index = y * n + x;
            plan.edge[index] = Math.max(0, distance);
            plan.period[index] = interval;
            plan.offsets[index] = offset;
        }
    }
}

function drawPinwheel(n, plan, tileSize, refinement) {
    // A 1:2 right triangle, inflated by sqrt(5), has grid vertices
    // (0,0), (4,2), (-1,2). These five children are all similar to it.
    const children = [
        [[0, 2], [-1, 2], [0, 0]], [[0, 1], [0, 0], [2, 1]],
        [[2, 2], [2, 1], [4, 2]], [[2, 1], [2, 2], [0, 1]],
        [[0, 2], [0, 1], [2, 2]]
    ];
    const resolution = Math.max(2.7, Math.min(12, n / 8));
    const depth = Math.max(0, Math.round(Math.log(n / resolution) / Math.log(Math.sqrt(5))) + refinement - tileSize);
    function split(a, b, c, remaining) {
        if (remaining === 0) {
            const [ax, ay] = a, [bx, by] = b;
            const angle = Math.atan2(by - ay, bx - ax);
            rasterPolygon(n, plan, [a, b, c], 4 + Math.abs(Math.round(angle * 3)) % 3, phase(ax, ay) + Math.round(angle * 13));
            return;
        }
        for (const child of children) {
            const points = child.map(([x, y]) => {
                const u = (2 * x + y) / 10, v = (4 * y - 2 * x) / 10;
                return [a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]),
                    a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1])];
            });
            split(points[0], points[2], points[1], remaining - 1);
        }
    }
    split([-n, -n / 2], [n, -n / 2], [-n, n / 2], depth);
    split([n, n / 2], [-n, n / 2], [n, -n / 2], depth);
}

function drawOctagonal(n, plan, tileSize) {
    // Dual of four families of straight lines, at multiples of 45 degrees.
    // Each intersection contributes a square or a 45-degree rhombus.
    const axes = Array.from({ length: 4 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
    const shifts = [.21, .37, .16, .29];
    const side = Math.max(2.5, Math.min(11, n / 8)) * [.72, 1, 1.55][tileSize - 1];
    const extent = Math.ceil(n / side / 2) + 3;
    for (let i = 0; i < axes.length; i++) {
        const [ix, iy] = axes[i];
        for (let j = i + 1; j < axes.length; j++) {
            const [jx, jy] = axes[j], determinant = ix * jy - iy * jx;
            for (let k = -extent; k <= extent; k++) {
                for (let l = -extent; l <= extent; l++) {
                    const a = k + shifts[i], b = l + shifts[j];
                    const x = (a * jy - b * iy) / determinant, y = (ix * b - jx * a) / determinant;
                    if (Math.abs(x) > extent || Math.abs(y) > extent) continue;
                    let px = 0, py = 0;
                    for (let order = 0; order < axes.length; order++) {
                        const [dx, dy] = axes[order];
                        const level = order === i ? k - 1 : order === j ? l - 1 : Math.floor(x * dx + y * dy - shifts[order]);
                        px += dx * level; py += dy * level;
                    }
                    px = (px + 1.1) * side; py = (py + 1.1) * side;
                    const u = ix * side, v = iy * side, w = jx * side, z = jy * side;
                    rasterPolygon(n, plan, [[px, py], [px + u, py + v], [px + u + w, py + v + z], [px + w, py + z]],
                        j - i === 2 ? 4 : 6, phase(px + (u + w) / 2, py + (v + z) / 2));
                }
            }
        }
    }
}

function drawCircles(n, plan, size) {
    const center = (n - 1) / 2;
    const outer = n * .73;
    const inner = outer * Math.sqrt(3) / (2 + Math.sqrt(3));
    // The signed enclosing circle and its three tangent circles start a
    // Descartes configuration. Reflecting one generates the next circle.
    const initial = [{ k: -1 / outer, x: 0, y: 0 }];
    for (let index = 0; index < 3; index++) {
        const angle = index * 2 * Math.PI / 3 - Math.PI / 2;
        initial.push({ k: 1 / inner, x: (outer - inner) * Math.cos(angle), y: (outer - inner) * Math.sin(angle) });
    }
    const minimum = Math.max(1, n / 125) * [1, 2.25, 4][size - 1];
    const speed = Math.max(.5, n / 150);
    function paintCircle({ k, x, y }, order) {
        const radius = 1 / k, cx = x + center, cy = y + center;
        const offset = phase(x, y);
        for (let row = Math.max(0, Math.ceil(cy - radius)); row <= Math.min(n - 1, Math.floor(cy + radius)); row++) {
            for (let col = Math.max(0, Math.ceil(cx - radius)); col <= Math.min(n - 1, Math.floor(cx + radius)); col++) {
                const inward = radius - Math.hypot(col - cx, row - cy);
                if (inward < 0) continue;
                const index = row * n + col;
                plan.edge[index] = inward;
                plan.delay[index] = Math.round(Math.min(65, inward / speed)) + Math.min(65, order * 17);
                plan.period[index] = radius < n / 20 ? 4 : 6;
                plan.offsets[index] = offset;
            }
        }
    }
    for (const circle of initial.slice(1)) paintCircle(circle, 0);
    function fillGap(circles, previous, order) {
        for (let i = 0; i < 4; i++) {
            if (i === previous) continue;
            const old = circles[i], others = circles.filter((_, index) => index !== i);
            const k = 2 * others.reduce((sum, circle) => sum + circle.k, 0) - old.k;
            if (k <= 0 || 1 / k < minimum) continue;
            const reflected = {
                k,
                x: (2 * others.reduce((sum, circle) => sum + circle.k * circle.x, 0) - old.k * old.x) / k,
                y: (2 * others.reduce((sum, circle) => sum + circle.k * circle.y, 0) - old.k * old.y) / k
            };
            paintCircle(reflected, order);
            const next = [...circles];
            next[i] = reflected;
            fillGap(next, i, order + 1);
        }
    }
    fillGap(initial, -1, 1);
}

const INACTIVE_CIRCLE_CELL = 65535;

function fillBoardCircleGaps(n, centerX, centerY, innerRadius, minimum, packed, schedule, startTime = () => 0) {
    const edge = n - 1;
    const farthestX = Math.max(centerX, edge - centerX);
    const farthestY = Math.max(centerY, edge - centerY);
    // Give circles centered at a corner room to grow past the canvas edge.
    const enclosure = Math.hypot(farthestX, farthestY) + n * .085;
    const step = Math.ceil(n / 95);
    const positions = Array.from({ length: Math.ceil(edge / step) + 1 }, (_, i) => Math.min(i * step, edge));
    const candidates = [];
    const corners = [];
    for (const cy of positions) {
        for (const cx of positions) {
            const distance = Math.hypot(cx - centerX, cy - centerY);
            const isCorner = (cx === 0 || cx === edge) && (cy === 0 || cy === edge);
            if (!isCorner && distance < innerRadius - n * .055) continue;
            const candidate = { cx, cy, radius: enclosure - distance, ready: 0 };
            candidates.push(candidate);
            if (isCorner) corners.push(candidate);
        }
    }
    function constrain({ cx, cy, radius, ready }) {
        for (const candidate of candidates) {
            if (candidate.radius <= 0) continue;
            const dx = candidate.cx - cx, dy = candidate.cy - cy, reach = radius + candidate.radius;
            const distanceSquared = dx * dx + dy * dy;
            if (distanceSquared >= reach * reach) continue;
            candidate.radius = Math.sqrt(distanceSquared) - radius;
            candidate.ready = ready;
        }
    }
    for (const circle of packed) constrain(circle);
    function add(candidate, order, minimumRadius = minimum) {
        const { cx, cy, radius, ready } = candidate;
        if (radius < minimumRadius) return;
        const birth = Math.max(41 + Math.floor(order / 3), ready + 4, startTime(radius, order)) + order % 4;
        const circle = schedule({ x: cx - centerX, y: cy - centerY }, birth, { cx, cy, radius }, true);
        constrain({ cx, cy, radius, ready: circle.ready });
    }
    // Even on small boards, a clipped corner circle can contribute a pixel.
    for (const [index, corner] of corners.entries()) add(corner, index, Number.EPSILON);
    for (let order = corners.length; order < 144; order++) {
        let best;
        for (const candidate of candidates) {
            if (candidate.radius >= minimum && (!best || candidate.radius > best.radius)) best = candidate;
        }
        if (!best) break;
        add(best, order);
    }
}

function tangentEnclosureRadius(radii) {
    // Descartes' negative curvature gives the common enclosing circle.
    const [ka, kb, kc] = radii.map(radius => 1 / radius);
    return 1 / (2 * Math.sqrt(ka * kb + kb * kc + kc * ka) - ka - kb - kc);
}

function unequalTangentCircles(outerRadius, angle, version) {
    const previousRadii = [1, .75, .55];
    const radii = version === 4 ? previousRadii : [.30, .55, .75];
    const [a, b, c] = radii;
    const radius = tangentEnclosureRadius(radii);
    const ab = a + b, ac = a + c, bc = b + c;
    const x = (ab ** 2 + ac ** 2 - bc ** 2) / (2 * ab);
    const y = Math.sqrt(ac ** 2 - x ** 2);
    // Intersect the three tangency distances to locate the enclosure center.
    const cx = (ab ** 2 + (radius - a) ** 2 - (radius - b) ** 2) / (2 * ab);
    const cy = (ac ** 2 + (radius - a) ** 2 - (radius - c) ** 2 - 2 * x * cx) / (2 * y);
    // Use the same unit of length across versions for these opening radii.
    const scale = outerRadius / tangentEnclosureRadius(previousRadii);
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const circles = [[0, 0], [ab, 0], [x, y]].map(([px, py], index) => ({
        k: 1 / (radii[index] * scale),
        x: ((px - cx) * cos - (py - cy) * sin) * scale,
        y: ((px - cx) * sin + (py - cy) * cos) * scale
    }));
    return { circles, enclosureRadius: version === 4 ? outerRadius : radius * scale };
}

function scheduleUnequalCircleGaps({ initial, minimum, tinyRadius, reflect, transform, schedule }) {
    const larger = [], tiny = [];
    function findGaps(circles, previous, depth) {
        if (depth === 16) return;
        for (let slot = 0; slot < 4; slot++) {
            if (slot === previous) continue;
            const circle = reflect(circles, slot);
            if (circle.k <= 0) continue;
            const geometry = transform(circle);
            if (geometry.radius < minimum) continue;
            const neighbors = circles.filter((_, index) => index !== slot);
            const earliest = Math.max(...neighbors.map(neighbor => neighbor.ready)) + 3;
            const pending = geometry.radius < tinyRadius ? tiny : larger;
            pending.push({ circles, slot, depth, circle, geometry, earliest });
        }
    }

    findGaps(initial, -1, 0);
    let clock = 0, mediumReady = Math.max(...initial.map(circle => circle.ready));
    let tinyStart, tinyWave;
    let tinyCount = 0;
    while (larger.length || tiny.length) {
        const isTiny = larger.length === 0;
        const queue = isTiny ? tiny : larger;
        if (isTiny && tinyCount % 5 === 0) {
            tinyStart ??= mediumReady + 8;
            tinyWave = tinyWave === undefined ? tinyStart : Math.max(clock, tinyWave) + 7;
        }
        const earliest = queue.reduce((first, gap) => Math.min(first, gap.earliest), Infinity);
        clock = Math.max(clock, earliest, isTiny ? tinyWave : 0);

        let best = -1;
        for (const [index, gap] of queue.entries()) {
            if (gap.earliest <= clock && (best < 0 || gap.geometry.radius > queue[best].geometry.radius)) best = index;
        }
        const [{ circles, slot, depth, circle, geometry }] = queue.splice(best, 1);
        const next = [...circles];
        next[slot] = schedule(circle, clock, geometry);
        if (isTiny) tinyCount++;
        else {
            mediumReady = Math.max(mediumReady, next[slot].ready);
            clock += 2;
        }
        findGaps(next, slot, depth + 1);
    }
    return tinyStart ?? mediumReady + 8;
}

function drawGrowingCircles(n, plan, size, seed, version) {
    const fillBoard = version >= 3;
    // All circles are constructed at their final size. Only their radius of
    // activation changes over time, so children start in fully formed gaps.
    const center = (n - 1) / 2;
    const minimum = Math.max(1.25, n / 190) * [1, 1.45, 2.2][size - 1];
    let cursor = seed;
    function random() {
        cursor = (Math.imul(cursor, 1664525) + 1013904223) >>> 0;
        return cursor / 2 ** 32;
    }
    const angle = random() * Math.PI * 2;
    const outer = n * (.56 + .05 * random());
    const shiftX = center + (random() - .5) * n * .13;
    const shiftY = center + (random() - .5) * n * .13;
    const ringRadius = outer / 3;
    const inversionDistance = outer / (.08 + .09 * random());
    const inversionAngle = random() * Math.PI * 2;
    const inversionX = inversionDistance * Math.cos(inversionAngle);
    const inversionY = inversionDistance * Math.sin(inversionAngle);
    const power = inversionDistance ** 2 - outer ** 2;
    const disk = (radius, distance, direction) => ({ k: 1 / radius, x: distance * Math.cos(direction), y: distance * Math.sin(direction) });
    function reflect(circles, slot) {
        const old = circles[slot];
        let k = -old.k, x = -old.k * old.x, y = -old.k * old.y;
        for (let index = 0; index < circles.length; index++) {
            if (index === slot) continue;
            const circle = circles[index];
            k += 2 * circle.k;
            x += 2 * circle.k * circle.x;
            y += 2 * circle.k * circle.y;
        }
        return { k, x: x / k, y: y / k };
    }
    function transform(circle) {
        if (version >= 4) {
            return { radius: 1 / circle.k, cx: circle.x + shiftX, cy: circle.y + shiftY };
        }
        // Inversion preserves tangency while loosening the symmetry and
        // making some branches more prominent in each run.
        const dx = circle.x - inversionX, dy = circle.y - inversionY;
        const unwarpedRadius = 1 / circle.k;
        const scale = power / (dx * dx + dy * dy - unwarpedRadius ** 2);
        return { radius: unwarpedRadius * scale, cx: inversionX + scale * dx + shiftX, cy: inversionY + scale * dy + shiftY };
    }
    const packed = [];
    function schedule(circle, birth, { radius, cx, cy } = transform(circle), aroundEdges = false) {
        const duration = Math.round(5 + 21 * Math.sqrt(radius / n));
        const ready = birth + duration;
        if (fillBoard && !aroundEdges) packed.push({ cx, cy, radius, ready });
        const offset = phase(circle.x, circle.y);
        for (let row = Math.max(0, Math.ceil(cy - radius)); row <= Math.min(n - 1, Math.floor(cy + radius)); row++) {
            for (let col = Math.max(0, Math.ceil(cx - radius)); col <= Math.min(n - 1, Math.floor(cx + radius)); col++) {
                const distance = Math.hypot(col - cx, row - cy);
                if (distance > radius) continue;
                const index = row * n + col;
                if (aroundEdges && plan.delay[index] !== INACTIVE_CIRCLE_CELL) continue;
                plan.edge[index] = radius - distance;
                plan.delay[index] = birth + Math.round(duration * distance / radius);
                plan.period[index] = radius < n / 20 ? 4 : 7;
                plan.offsets[index] = offset;
            }
        }
        return { ...circle, ready };
    }

    plan.delay.fill(INACTIVE_CIRCLE_CELL);
    if (n === 1) { plan.delay[0] = 0; return; }

    if (version >= 4) {
        const { circles, enclosureRadius } = unequalTangentCircles(outer, angle, version);
        const seeds = circles.map((circle, index) => schedule(circle, index * 6));
        const enclosure = { k: -1 / enclosureRadius, x: 0, y: 0, ready: 0 };
        const tinyRadius = Math.max(minimum * 1.35, n * .036);
        const tinyStart = scheduleUnequalCircleGaps({
            initial: [enclosure, ...seeds], minimum, tinyRadius, reflect, transform, schedule
        });
        const edgeStart = Math.max(...seeds.map(circle => circle.ready)) + 8;
        fillBoardCircleGaps(n, shiftX, shiftY, enclosureRadius, minimum, packed, schedule, (radius, order) =>
            radius < tinyRadius ? tinyStart + Math.floor(order / 5) * 7 : edgeStart);
        return;
    }

    function fillGaps(circles, previous, depth, branchSeed) {
        if (depth === 16) return;
        for (let slot = 0; slot < 4; slot++) {
            if (slot === previous) continue;
            const circle = reflect(circles, slot);
            if (circle.k <= 0) continue;
            const geometry = transform(circle);
            if (geometry.radius < minimum) continue;
            const ready = Math.max(...circles.map((neighbor, index) => index === slot ? 0 : neighbor.ready));
            // Each gap owns its timing so a change in minimum size can prune
            // a branch without rescheduling the circles that remain.
            const gapSeed = Math.imul(branchSeed ^ (slot + 1), 0x9e3779b9);
            const birth = ready + 2 + ((gapSeed ^ (gapSeed >>> 16)) >>> 0) % 13;
            const next = [...circles];
            next[slot] = schedule(circle, birth, geometry);
            fillGaps(next, slot, depth + 1, gapSeed);
        }
    }

    // Six disks surround an equal central disk. They leave six triangular
    // gaps inside the ring and six more against the enclosing circle.
    const directions = Array.from({ length: 6 }, (_, i) => angle + i * Math.PI / 3);
    const rings = directions.map(direction => disk(ringRadius, 2 * ringRadius, direction));
    const core = disk(ringRadius, 0, 0);
    const innerGap = direction => disk(ringRadius / (3 + 2 * Math.sqrt(3)), 2 * ringRadius / Math.sqrt(3), direction);
    const firstGap = innerGap(angle + Math.PI / 6);
    const opening = [core, rings[0], rings[1], schedule(firstGap, 0)];
    const starters = [0, 1].map((slot, i) => schedule(reflect(opening, slot), 4 + 4 * i));
    const openingReady = Math.max(opening[3].ready, ...starters.map(circle => circle.ready));
    const ringOrder = random() < .5 ? [0, 1, 5, 2, 4, 3] : [1, 0, 2, 5, 3, 4];
    const grownCore = schedule(core, openingReady + 2);
    for (const [index, slot] of ringOrder.entries()) {
        rings[slot] = schedule(rings[slot], openingReady + 5 + index * 5 + Math.floor(random() * 6));
    }
    const enclosure = { ...disk(-outer, 0, 0), ready: 0 };
    const sideRadius = ringRadius * (3 - Math.sqrt(3)) ** 2 / (2 * (4 - Math.sqrt(3)));
    for (const [index, direction] of directions.entries()) {
        const left = rings[index], right = rings[(index + 1) % rings.length];
        const side = schedule(disk(sideRadius, outer - sideRadius, direction + Math.PI / 6), Math.max(left.ready, right.ready) + 2);
        fillGaps([enclosure, left, right, side], 3, 0, seed ^ (index + 7));
        const neighbors = [grownCore, left, right];
        if (index === 0) {
            const base = [...neighbors, opening[3]];
            for (const [slot, starter] of starters.entries()) {
                const next = [...base];
                next[slot] = starter;
                fillGaps(next, slot, 0, seed ^ (slot + 13));
            }
            const birth = Math.max(grownCore.ready, left.ready, opening[3].ready) + 4;
            base[2] = schedule(reflect(base, 2), birth);
            fillGaps(base, 2, 0, seed ^ 15);
        } else {
            const inner = schedule(innerGap(direction + Math.PI / 6), Math.max(grownCore.ready, left.ready, right.ready) + 2);
            fillGaps([...neighbors, inner], 3, 0, seed ^ index);
        }
    }
    if (fillBoard) fillBoardCircleGaps(n, shiftX, shiftY, outer, minimum, packed, schedule);
}

function drawVoronoi(state, plan) {
    const { n, orientation, map } = state;
    const density = [4, 8, 14][map.settings.seedDensity - 1];
    const center = (n - 1) / 2;
    const points = [[center, center]];
    for (let i = 0; i < density; i++) {
        const angle = (i + orientation / 2) * Math.PI * (3 - Math.sqrt(5));
        const radius = n * .48 * Math.sqrt((i + 1) / density);
        points.push([center + radius * Math.cos(angle), center + radius * Math.sin(angle)]);
    }
    for (const index of map.seeds) points.push([index % n, index / n | 0]);
    const xs = Float64Array.from(points, point => point[0]);
    const ys = Float64Array.from(points, point => point[1]);
    const count = points.length;
    const separation = new Float64Array(count * count);
    const offsets = Int16Array.from(points, ([x, y]) => phase(x - center, y - center));
    for (let i = 0; i < count; i++) {
        for (let j = i + 1; j < count; j++) {
            const gap = Math.hypot(xs[i] - xs[j], ys[i] - ys[j]);
            separation[i * count + j] = separation[j * count + i] = gap;
        }
    }
    const speed = Math.max(.35, n / 120);
    for (let row = 0; row < n; row++) {
        for (let col = 0; col < n; col++) {
            let first = Infinity, second = Infinity, owner = 0, runnerUp = 0;
            for (let i = 0; i < count; i++) {
                const dx = xs[i] - col, dy = ys[i] - row, distance = dx * dx + dy * dy;
                if (distance < first) {
                    second = first; runnerUp = owner; first = distance; owner = i;
                } else if (distance < second) {
                    second = distance; runnerUp = i;
                }
            }
            const index = row * n + col;
            const gap = separation[owner * count + runnerUp];
            plan.edge[index] = gap ? (second - first) / (2 * gap) : Infinity;
            plan.delay[index] = Math.floor(Math.sqrt(first) / speed);
            plan.period[index] = 4 + owner % 3;
            plan.offsets[index] = offsets[owner];
        }
    }
}

function getPlan(state) {
    const { n, orientation, mode, map } = state;
    const scale = map.settings.tileSize ?? map.settings.circleMinimum ?? map.settings.seedDensity;
    const refinement = mode === 'pinwheel-map' ? Math.min(2, Math.floor(map.front / 2400)) : 0;
    if (cachedPlan?.n === n && cachedPlan.mode === mode && cachedPlan.scale === scale &&
        cachedPlan.orientation === orientation && cachedPlan.seeds === map.seeds && cachedPlan.refinement === refinement &&
        cachedPlan.layoutSeed === map.layoutSeed && cachedPlan.version === map.version) return cachedPlan;
    const plan = makePlan(n);
    const growingCircles = mode === 'apollonian' && map.version >= 2;
    if (mode === 'voronoi') drawVoronoi(state, plan);
    else if (growingCircles) drawGrowingCircles(n, plan, scale, map.layoutSeed, map.version);
    else {
        if (mode === 'pinwheel-map') drawPinwheel(n, plan, scale, refinement);
        if (mode === 'octagonal') drawOctagonal(n, plan, scale);
        if (mode === 'apollonian') drawCircles(n, plan, scale);
        const speed = Math.max(.5, n / 150), center = (n - 1) / 2;
        for (let index = 0; index < plan.delay.length; index++) {
            // Circle interiors develop inward after their rims appear.
            const distance = Math.hypot(index % n - center, (index / n | 0) - center);
            plan.delay[index] += Math.floor(Math.max(0, distance - 1.5) / speed);
        }
    }
    cachedPlan = { ...plan, n, mode, scale, orientation, seeds: map.seeds, refinement, layoutSeed: map.layoutSeed, version: map.version, growingCircles };
    return cachedPlan;
}

export function growFibonacciMap(state, advance, colorCount) {
    const { period, edge, offsets, delay, growingCircles } = getPlan(state);
    const { map } = state;
    const nextFront = map.front + resolvePatternGrowthSpeed(map.settings, colorCount);
    const edgeWidth = map.settings.crystalEdges ? .65 * map.settings.crystalEdges / 100 : -1;
    for (let index = 0; index < delay.length; index++) {
        if (growingCircles && delay[index] === INACTIVE_CIRCLE_CELL) continue;
        const arrival = delay[index] * 100;
        if (arrival >= nextFront) continue;
        const interval = edge[index] <= edgeWidth ? 2 : period[index];
        if (arrival >= map.front || (map.frame - delay[index] + offsets[index]) % interval === 0) advance(index);
    }
    state.map = { ...map, frame: Math.min(FRAME_MAX, map.frame + 1), front: Math.min(FRAME_MAX * 200, nextFront) };
}
