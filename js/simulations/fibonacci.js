import { getFibonacciBloomPlan } from './fibonacci-bloom.js';
import { advanceGoldenWaves, GOLDEN_WAVE_VERSION, LEGACY_GOLDEN_WAVE_VERSION, SMART_GOLDEN_WAVE_VERSION, MULTI_GOLDEN_WAVE_VERSION, isGoldenWaveSourceCount, createGoldenWaveMemory, restoreGoldenWaveMemory } from './golden-waves.js';
import { spiralOrbitArrivals } from './fibonacci-orbit.js';
import { growFibonacciCrystal, validateCrystalSettings } from './fibonacci-crystal.js';
import { MIN_PATTERN_GROWTH_SPEED } from './pattern-growth.js';
import { createFibonacciMap, FIBONACCI_MAPS, growFibonacciMap, validateFibonacciMap } from './fibonacci-maps.js';

export const FIBONACCI_MODES = Object.freeze(['golden-waves', 'corners', 'recursive', 'bloom']);
export const isRecursiveFibonacciMode = mode => mode === 'recursive' || mode === 'corners';
const recordedModes = new Set([...FIBONACCI_MODES, 'restart', 'branching', 'continuous', 'crystal', ...FIBONACCI_MAPS]);
export const DEFAULT_FIBONACCI_COLOR_ADVANCE = 95;
export const FIBONACCI_COLOR_ADVANCE_RANGE = Object.freeze([90, 100, 1]);

export function isFibonacciColorAdvance(value) {
    const [min, max, step] = FIBONACCI_COLOR_ADVANCE_RANGE;
    return Number.isInteger(value) && value >= min && value <= max && (value - min) % step === 0;
}
// Earlier settings allowed 60–85 in multiples of five. Keep those values
// intact when replaying a checkpoint, and clamp them in editable preferences.
export function normalizeFibonacciColorAdvance(value) {
    if (isFibonacciColorAdvance(value)) return value;
    if (Number.isInteger(value) && value >= 60 && value <= 85 && value % 5 === 0) {
        return FIBONACCI_COLOR_ADVANCE_RANGE[0];
    }
}

const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const FIBONACCI_VERSION = 8;
const CONTINUOUS_RECURSION_VERSION = 9;
const ORIGINAL_BLOOM_VERSION = 10;
const EDGE_BLOOM_VERSION = 11;
const ROTATED_BLOOM_VERSION = 12;
const ORIGINAL_ORBIT_BLOOM_VERSION = 13;
const ORBIT_BLOOM_VERSION = 14;
const ORBIT_WAVE_PERIOD = 128;
const ORBIT_WAVE_CREST = 44;
const BLOOM_VERSIONS = [EDGE_BLOOM_VERSION, ROTATED_BLOOM_VERSION, ORBIT_BLOOM_VERSION, ORIGINAL_ORBIT_BLOOM_VERSION];
const EDGE_BLOOM_ANGLE = Math.PI * (3 - Math.sqrt(5));
const EDGE_BLOOM_DELAYS = [0, 8, 13, 21, 34];
const EDGE_BLOOM_ROUNDNESS = 2;
const RECURSIVE_BACKGROUND_TRANSITION = 24;
const HANDOFF_HOLD = 3;
const HANDOFF_COVERAGE = .05;
const HANDOFF_FADE = 24;
const BRANCH_DELAY = 4;
const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2;
const RECURSIVE_BRANCH_SIDES = [13, 21, 34, 55, 89];
export const RECURSIVE_BRANCH_STARTS = Object.freeze(RECURSIVE_BRANCH_SIDES.slice(0, 3));
export const DEFAULT_RECURSIVE_SPIRAL_SETTINGS = Object.freeze({ branchStart: 1, branchLimit: 4, backgroundPace: 2 });
export const DEFAULT_CORNER_ROUNDNESS = 2;
export const DEFAULT_BLOOM_ROTATION = 0;
export const BLOOM_ROTATION_OPTIONS = Object.freeze(BLOOM_VERSIONS.map((_, index) => index));
export const isBloomRotation = value => Number.isInteger(value) && value >= 0 && value < BLOOM_VERSIONS.length;
export const getBloomRotation = state => Math.max(0, BLOOM_VERSIONS.indexOf(state.version));

export function setBloomRotation(state, rotation) {
    if (getBloomRotation(state) === rotation) return;
    state.version = BLOOM_VERSIONS[rotation];
    state.frame = 0;
    delete state.filledAt;
}
export const CORNER_ROUNDNESS_RANGE = Object.freeze([0, 2, 1]);
export const isCornerRoundness = value => Number.isInteger(value) &&
    value >= CORNER_ROUNDNESS_RANGE[0] && value <= CORNER_ROUNDNESS_RANGE[1];
export const RECURSIVE_SPIRAL_LIMITS = Object.freeze({ branchStart: [0, 2, 1], branchLimit: [2, 6, 1], backgroundPace: [1, 3, 1] });

export function validateRecursiveSpiralSettings(settings) {
    return Object.fromEntries(Object.entries(RECURSIVE_SPIRAL_LIMITS).map(([key, [min, max]]) => {
        const value = settings?.[key];
        if (!Number.isInteger(value) || value < min || value > max) throw new Error('Invalid recursive spiral setting: ' + key);
        return [key, value];
    }));
}
const RECURSIVE_BRANCH_SIZES = [34, 21, 13];
const MAX_SUBSPIRALS = 12;
const MAX_BRANCH_OVERLAP = .12;
const recursiveSchedules = [];
// Two incoming and two outgoing spirals can overlap during a handoff.
const plans = [];
const roundedPlans = new WeakMap();
const edgeBloomPlans = [];
const edgeBranchTemplates = new Map();
let colorGroups;
let branchingCells;

export function createFibonacciState(n, orientation = 0, mode = 'restart',
    colorAdvance = DEFAULT_FIBONACCI_COLOR_ADVANCE, seed = 0,
    version = mode === 'golden-waves' ? GOLDEN_WAVE_VERSION : mode === 'bloom' ? EDGE_BLOOM_VERSION
        : isRecursiveFibonacciMode(mode) ? CONTINUOUS_RECURSION_VERSION : FIBONACCI_VERSION) {
    if (mode === 'corners') orientation = 0;
    return { version, n, orientation, mode, frame: 0, origin: initialFibonacciOrigin(n, mode), colorAdvance, seed, generation: 0,
        ...(mode === 'golden-waves' && [GOLDEN_WAVE_VERSION, SMART_GOLDEN_WAVE_VERSION, MULTI_GOLDEN_WAVE_VERSION].includes(version) ? { waves: createGoldenWaveMemory(n) } : {}),
        ...(mode === 'crystal' ? { crystalFrame: 0 } : {}),
        ...(FIBONACCI_MAPS.includes(mode) ? { map: createFibonacciMap(mode, seed) } : {}) };
}

function initialFibonacciOrigin(n, mode) {
    if (mode === 'corners') return 0;
    const center = Math.floor((n - 1) / 2);
    return center * n + center;
}

const wrap = (coordinate, n) => (coordinate % n + n) % n;

function addSquares(n, origin, orientation, addBatch, finishSquare, maxSide, clip) {
    let top = Math.floor(origin / n), bottom = top, left = origin % n, right = left;
    let lastCell = origin;
    if (n === 1) return { origin, orientation };
    for (let direction = orientation; ; direction = (direction + 1) % directions.length) {
        const [dr, dc] = directions[direction];
        const side = dr ? right - left + 1 : bottom - top + 1;
        if (side > maxSide) return { origin: lastCell, orientation: direction };
        const edge = dr > 0 ? bottom : dr < 0 ? top : dc > 0 ? right : left;
        const end = edge + (dr || dc) * side;
        // Keep the Fibonacci bounds in unwrapped space. Limit both axes to
        // one pass across the board so an oversized square can finish filling it.
        const depth = dr ? bottom - top + 1 : right - left + 1;
        const strips = clip ? side : Math.min(side, n - depth);
        const crossEdge = dr ? left : top;
        const firstAlong = clip ? Math.max(0, -crossEdge) : 0;
        const endAlong = clip ? Math.min(side, n - crossEdge) : Math.min(side, n);
        let visible = false;
        for (let strip = 1; strip <= strips; strip++) {
            const position = edge + (dr || dc) * strip;
            if (clip && (position < 0 || position >= n)) continue;
            const batch = [];
            for (let along = firstAlong; along < endAlong; along++) {
                const row = dr ? position : top + along;
                const column = dc ? position : left + along;
                lastCell = clip ? row * n + column : wrap(row, n) * n + wrap(column, n);
                batch.push(lastCell);
            }
            if (batch.length) {
                addBatch(batch);
                visible = true;
            }
        }
        if (dr > 0) bottom = end;
        if (dr < 0) top = end;
        if (dc > 0) right = end;
        if (dc < 0) left = end;
        if (clip ? visible : strips === side && endAlong === side) {
            finishSquare({ side, direction, top, bottom, left, right });
        }
        const filled = clip ? top <= 0 && left <= 0 && bottom >= n - 1 && right >= n - 1
            : bottom - top + 1 >= n && right - left + 1 >= n;
        if (filled) {
            return { origin: lastCell, orientation: (direction + 1) % directions.length };
        }
    }
}

function getPlan(n, { orientation, origin, clip = false }, maxSide = Infinity) {
    const cached = !clip && maxSide === Infinity && plans.find(plan => plan.n === n && plan.orientation === orientation && plan.origin === origin);
    if (cached) return cached;

    const cells = [origin];
    const frameEnds = [0, 1];
    const stripEnds = [0, 1];
    const squares = [];
    const nextRound = addSquares(n, origin, orientation, batch => {
        if (frameEnds.length > 2) frameEnds.push(cells.length, cells.length, cells.length);
        cells.push(...batch);
        frameEnds.push(cells.length);
        stripEnds.push(cells.length);
    }, square => squares.push({ ...square, frame: frameEnds.length - 1 }), maxSide, clip);
    if (clip || maxSide !== Infinity) return { cells, frameEnds, squares };

    const rank = new Int32Array(n * n);
    cells.forEach((cell, index) => { rank[cell] = index + 1; });
    const visibleFrame = frameEnds.findIndex(count => count >= cells.length * .01);
    const establishedFrame = frameEnds.findIndex(count => count >= cells.length * HANDOFF_COVERAGE);
    const plan = { n, orientation, origin, cells, frameEnds, stripEnds, rank, nextRound, visibleFrame, establishedFrame, squares };
    if (plans.length === 4) plans.shift();
    plans.push(plan);
    return plan;
}

function getRoundedPlan(plan, roundness) {
    let variants = roundedPlans.get(plan);
    if (!variants) roundedPlans.set(plan, variants = new Map());
    if (variants.has(roundness)) return variants.get(roundness);

    const lastFrame = plan.frameEnds.length - 1;
    const batches = Array.from({ length: lastFrame + 1 }, () => []);
    const radiusRatio = roundness === 1 ? .18 : .42;
    const delaysByWidth = new Map();
    // Delay the outer ends of each strip along a circular arc. Each cell still
    // joins once, and the original square milestones continue to drive branching.
    for (let frame = 1; frame <= lastFrame; frame++) {
        const start = plan.frameEnds[frame - 1], width = plan.frameEnds[frame] - start;
        if (!width) continue;
        let delays = delaysByWidth.get(width);
        if (!delays) {
            const radius = Math.floor(width * radiusRatio);
            delays = Uint16Array.from({ length: width }, (_, along) => {
                const inset = Math.max(0, radius - Math.min(along, width - 1 - along));
                return Math.floor(radius - Math.sqrt(radius ** 2 - inset ** 2));
            });
            delaysByWidth.set(width, delays);
        }
        for (let along = 0; along < width; along++) {
            batches[Math.min(lastFrame, frame + delays[along])].push(plan.cells[start + along]);
        }
    }
    const cells = [], frameEnds = [0];
    for (let frame = 1; frame <= lastFrame; frame++) {
        cells.push(...batches[frame]);
        frameEnds.push(cells.length);
    }
    const rounded = { cells, frameEnds };
    variants.set(roundness, rounded);
    return rounded;
}

export function setCornerRoundness(state, roundness) {
    if ((state.roundness ?? 0) !== roundness) {
        state.origin = 0;
        state.orientation = 0;
        state.frame = 0;
        delete state.filledAt;
        delete state.roundBranching;
    }
    state.roundness = roundness;
}

function outwardCorners({ direction, top, bottom, left, right }) {
    const [dr, dc] = directions[direction];
    if (dr) {
        const row = dr > 0 ? bottom + 1 : top - 1;
        return [[row, left - 1], [row, right + 1]];
    }
    const column = dc > 0 ? right + 1 : left - 1;
    return [[top - 1, column], [bottom + 1, column]];
}

function placeEdgeBranch(n, row, column, orientation, maxSide) {
    // The largest candidate branch fits around this center in every orientation.
    const size = 129, center = 64;
    const key = maxSide * directions.length + orientation;
    let template = edgeBranchTemplates.get(key);
    if (!template) {
        template = getPlan(size, { origin: center * size + center, orientation }, maxSide);
        edgeBranchTemplates.set(key, template);
    }
    const rowOffset = row - center, columnOffset = column - center;
    const bounds = template.squares.at(-1);
    if (bounds.top + rowOffset < 0 || bounds.left + columnOffset < 0 ||
        bounds.bottom + rowOffset >= n || bounds.right + columnOffset >= n) return;
    return {
        frameEnds: template.frameEnds,
        cells: template.cells.map(cell => (Math.floor(cell / size) + rowOffset) * n + cell % size + columnOffset),
        squares: template.squares.map(square => ({
            ...square, top: square.top + rowOffset, bottom: square.bottom + rowOffset,
            left: square.left + columnOffset, right: square.right + columnOffset
        }))
    };
}

// A round's tree is a pure function of its board size, origin and orientation.
// Checkpoints can retain just the root and frame, even when branches are active.
export function getFibonacciBranchSchedule(n, { origin, orientation, recursiveSettings, roundBranching, clip = false }) {
    const { branchStart, branchLimit } = roundBranching ?? recursiveSettings ?? DEFAULT_RECURSIVE_SPIRAL_SETTINGS;
    const cached = !clip && recursiveSchedules.find(schedule => schedule.n === n && schedule.origin === origin &&
        schedule.orientation === orientation && schedule.branchStart === branchStart && schedule.branchLimit === branchLimit);
    if (cached) return cached;
    const branchSides = RECURSIVE_BRANCH_SIDES.slice(branchStart, branchStart + 3);
    const primary = getPlan(n, { origin, orientation, clip });
    const end = primary.frameEnds.length - 1;
    const occupied = new Uint8Array(n * n);
    const branches = [];
    const queue = [];
    const enqueue = (plan, start, depth) => {
        for (const square of plan.squares) {
            if (branchSides.includes(square.side)) queue.push({ square, frame: start + square.frame, plan, depth });
        }
        queue.sort((a, b) => a.frame - b.frame);
    };
    enqueue(primary, 0, 0);

    while (queue.length && branches.length < MAX_SUBSPIRALS) {
        const { square, frame, plan: parent, depth } = queue.shift();
        if (branches.filter(branch => branch.end > frame).length >= branchLimit - 1) continue;
        const nextRoot = depth && queue.find(event => event.depth === 0);
        const parentCount = parent.frameEnds[square.frame];
        const activeParent = new Set(parent.cells.slice(0, parentCount));
        let chosen;
        // Try both outer corners and turn the little spiral to fit the free space.
        // A smaller Fibonacci square is preferable to overlapping another branch.
        for (const maxSide of RECURSIVE_BRANCH_SIZES) {
            if (chosen) break;
            for (const [row, column] of outwardCorners(square)) {
                if (chosen) break;
                if (clip && (row < 0 || row >= n || column < 0 || column >= n)) continue;
                const childOrigin = wrap(row, n) * n + wrap(column, n);
                for (const turn of [0, -1, 1, 2]) {
                    const childOrientation = (square.direction + turn + directions.length) % directions.length;
                    const plan = clip ? placeEdgeBranch(n, row, column, childOrientation, maxSide)
                        : getPlan(n, { origin: childOrigin, orientation: childOrientation }, maxSide);
                    const bounds = plan?.squares.at(-1);
                    if (bounds?.side !== maxSide || bounds.top < 0 || bounds.left < 0 || bounds.bottom >= n || bounds.right >= n) continue;
                    const branchEnd = frame + plan.frameEnds.length - 1;
                    if (branchEnd > end) continue;
                    // Keep a growth slot for the root's next planned branch.
                    if (nextRoot && branchEnd > nextRoot.frame &&
                        branches.filter(branch => branch.end > nextRoot.frame).length >= branchLimit - 2) continue;
                    const overlap = plan.cells.reduce((count, cell) => count + Number(occupied[cell] || activeParent.has(cell)), 0);
                    if (overlap > plan.cells.length * MAX_BRANCH_OVERLAP) continue;
                    chosen = { start: frame, end: branchEnd, origin: childOrigin, orientation: childOrientation, depth: depth + 1, plan };
                    break;
                }
            }
        }
        if (!chosen) continue;
        for (const cell of chosen.plan.cells) occupied[cell] = 1;
        branches.push(chosen);
        enqueue(chosen.plan, frame, chosen.depth);
    }

    const schedule = { n, origin, orientation, branchStart, branchLimit, primary, branches };
    if (clip) return schedule;
    if (recursiveSchedules.length === 2) recursiveSchedules.shift();
    recursiveSchedules.push(schedule);
    return schedule;
}

function edgeBloomSources(n, seed) {
    const last = n - 1;
    const margin = Math.min(Math.floor(last / 2), Math.max(1, Math.round(last * .045)));
    const alongEdge = value => Math.max(margin, Math.min(last - margin, Math.round((value + 1) * last / 2)));
    const rotation = seed / 2 ** 32 * 2 * Math.PI + Math.PI / 12;
    // A strip in the recursive planner takes four frames. Use those growth
    // steps for the stagger, with shorter delays on small boards.
    const delayScale = Math.min(4, last / 12);
    const sources = [];
    for (const [index, delay] of EDGE_BLOOM_DELAYS.entries()) {
        const angle = rotation + index * EDGE_BLOOM_ANGLE;
        const x = Math.cos(angle), y = Math.sin(angle);
        let row, column, orientation;
        if (Math.abs(x) > Math.abs(y)) {
            row = alongEdge(y / Math.abs(x));
            column = x > 0 ? last : 0;
            orientation = x > 0 ? 2 : 0;
        } else {
            row = y > 0 ? last : 0;
            column = alongEdge(x / Math.abs(y));
            orientation = y > 0 ? 3 : 1;
        }
        const origin = row * n + column;
        if (!sources.some(source => source.origin === origin)) {
            sources.push({ origin, orientation, delay: Math.round(delay * delayScale), inwardX: -x, inwardY: -y });
        }
    }
    return sources;
}

function addBloomSpirals(n, source, arrivals) {
    const { primary, branches } = getFibonacciBranchSchedule(n, { ...source, clip: true });
    function add(spiral, delay) {
        const { cells, frameEnds } = getRoundedPlan(spiral, EDGE_BLOOM_ROUNDNESS);
        for (let frame = 1; frame < frameEnds.length; frame++) {
            for (let i = frameEnds[frame - 1]; i < frameEnds[frame]; i++) {
                const cell = cells[i];
                arrivals[cell] = Math.min(arrivals[cell], frame + delay);
            }
        }
    }
    add(primary, source.delay);
    for (const branch of branches) add(branch.plan, source.delay + branch.start - 1);
}

function addRotatedBloomSpirals(n, source, arrivals) {
    const { origin, delay, inwardX, inwardY } = source;
    const row = Math.floor(origin / n), column = origin % n;
    const horizontal = (x, y) => Math.round((x - column) * inwardX + (y - row) * inwardY);
    const vertical = (x, y) => Math.round((y - row) * inwardX - (x - column) * inwardY);
    const corners = [[0, 0], [0, n - 1], [n - 1, 0], [n - 1, n - 1]];
    const horizontalBounds = corners.map(([x, y]) => horizontal(x, y));
    const verticalBounds = corners.map(([x, y]) => vertical(x, y));
    const left = Math.min(...horizontalBounds), top = Math.min(...verticalBounds);
    const size = 1 + Math.max(Math.max(...horizontalBounds) - left, Math.max(...verticalBounds) - top);
    const localArrivals = new Uint32Array(size * size).fill(0xffffffff);
    addBloomSpirals(size, { origin: -top * size - left, orientation: 0, delay }, localArrivals);

    // Inverse sample each board cell in the spiral's local coordinates.
    // This rotates the timing of the original rectangles without holes from
    // rounding forward-projected cells onto the square board.
    for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
            const cell = y * n + x;
            const localCell = (vertical(x, y) - top) * size + horizontal(x, y) - left;
            arrivals[cell] = Math.min(arrivals[cell], localArrivals[localCell]);
        }
    }
}

function getOrbitArrivals(n, seed) {
    const { cells, frameEnds } = getEdgeBloomPlan(n, seed, 1);
    const arrivals = new Uint32Array(n * n);
    const center = (n - 1) / 2;
    const scale = 1 / Math.max(1, center);
    const rotation = seed / 2 ** 32 * 2 * Math.PI;
    for (let frame = 1; frame < frameEnds.length; frame++) {
        for (let i = frameEnds[frame - 1]; i < frameEnds[frame]; i++) {
            const cell = cells[i];
            const x = (cell % n - center) * scale;
            const y = (Math.floor(cell / n) - center) * scale;
            const radius = Math.hypot(x, y);
            let release = frame;
            if (n > 1 && radius < 1 && frame > 1) {
                // The open edge admits the original seeds. Within it, concentric
                // fronts move inward as the leading sector winds around the center.
                const depth = 1 - radius;
                const phase = Math.atan2(y, x) - rotation - Math.PI * 1.5 * depth;
                const sweep = (1 - Math.cos(phase)) / 2;
                const centerFade = Math.min(1, radius * 5);
                release = Math.round(n * (7 * Math.sqrt(depth) + 1.3 * depth ** .3 * sweep * centerFade));
            }
            // A tile needs both its rotated Fibonacci rectangle and the shared front.
            arrivals[cell] = Math.max(frame, release);
        }
    }
    return arrivals;
}

function getEdgeBloomPlan(n, seed, rotation, curved = false) {
    if (rotation === 3) rotation = 2; // Orbit Classic uses the timed-rectangle plan.
    const cached = edgeBloomPlans.find(plan => plan.n === n && plan.seed === seed &&
        plan.rotation === rotation && plan.curved === curved);
    if (cached) return cached;

    // Keep the first arrival at each cell so overlapping spirals advance color once.
    const arrivals = curved ? spiralOrbitArrivals(n, edgeBloomSources(n, seed))
        : rotation === 2 ? getOrbitArrivals(n, seed) : new Uint32Array(n * n).fill(0xffffffff);
    if (rotation !== 2) {
        for (const source of edgeBloomSources(n, seed)) {
            if (rotation) addRotatedBloomSpirals(n, source, arrivals);
            else addBloomSpirals(n, source, arrivals);
        }
    }

    const frameCounts = [];
    for (const frame of arrivals) frameCounts[frame] = (frameCounts[frame] ?? 0) + 1;
    const frameEnds = [0];
    for (let frame = 1; frame < frameCounts.length; frame++) {
        frameEnds.push(frameEnds[frame - 1] + (frameCounts[frame] ?? 0));
    }
    const cells = new Uint32Array(n * n);
    const offsets = frameEnds.slice();
    arrivals.forEach((frame, cell) => { cells[offsets[frame - 1]++] = cell; });
    const plan = { n, seed, rotation, curved, cells, frameEnds };
    if (edgeBloomPlans.length === 3) edgeBloomPlans.shift();
    edgeBloomPlans.push(plan);
    return plan;
}

function getOrbitWavePhases(plan) {
    if (plan.wavePhases) return plan.wavePhases;
    const { n, seed } = plan;
    const center = (n - 1) / 2;
    const scale = 1 / Math.max(1, center);
    const rotation = seed / 2 ** 32 * 2 * Math.PI;
    const phases = new Uint8Array(n * n);
    for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
            const dx = (x - center) * scale, dy = (y - center) * scale;
            const radius = Math.hypot(dx, dy);
            const angle = Math.atan2(dy, dx) - rotation;
            // Mostly radial phase, with a small twist so the crests bend as
            // they travel around and inward rather than all pulsing in place.
            const bend = .13 * Math.cos(angle - Math.PI * radius) * Math.min(1, 4 * radius);
            phases[y * n + x] = Math.round((2.2 * radius + bend) * ORBIT_WAVE_PERIOD) & (ORBIT_WAVE_PERIOD - 1);
        }
    }
    plan.wavePhases = phases;
    return phases;
}

function validateOrigin(n, { origin, orientation }) {
    if (!Number.isInteger(origin) || origin < 0 || origin >= n ** 2 ||
        !Number.isInteger(orientation) || orientation < 0 || orientation >= directions.length) {
        throw new Error('Invalid Fibonacci origin');
    }
    return { origin, orientation };
}

function secondSpiral(plan) {
    return {
        origin: plan.cells[Math.floor((plan.cells.length - 1) / GOLDEN_RATIO)],
        orientation: (plan.nextRound.orientation + 2) % directions.length
    };
}

function handoffTiming(version, primary, secondary) {
    const primaryEnd = primary.frameEnds.length - 1;
    const lastFrame = secondary ? Math.max(primaryEnd, BRANCH_DELAY + secondary.frameEnds.length - 1) : primaryEnd;
    if (version === 7) {
        if (!secondary) {
            return { lastFrame, hold: HANDOFF_HOLD,
                handoffEnd: Math.min(lastFrame, HANDOFF_HOLD + Math.max(HANDOFF_FADE, primary.visibleFrame)) };
        }
        const hold = Math.min(lastFrame - 1, BRANCH_DELAY + Math.max(HANDOFF_HOLD, secondary.visibleFrame));
        return { lastFrame, hold, handoffEnd: Math.min(lastFrame, hold + HANDOFF_FADE) };
    }
    const visible = secondary ? Math.max(primary.establishedFrame, BRANCH_DELAY + secondary.establishedFrame)
        : primary.establishedFrame;
    const hold = Math.min(lastFrame - 1, Math.max(HANDOFF_HOLD, visible));
    return { lastFrame, hold, handoffEnd: Math.min(lastFrame, hold + HANDOFF_FADE) };
}

function validateBranch(n, primary, branch) {
    const copy = validateOrigin(n, branch ?? {});
    if (copy.origin === primary.origin || copy.orientation !== (primary.orientation + 2) % directions.length) {
        throw new Error('Invalid Fibonacci branch');
    }
    return copy;
}

export function setFibonacciMode(state, mode, layoutSeed = state.seed) {
    if (state.mode === mode) return;
    if (state.mode === 'golden-waves') { state.version = FIBONACCI_VERSION; delete state.waves; delete state.sources; delete state.sourceCount; delete state.smartSources; delete state.waveNeighbors; delete state.waveWrap; }
    delete state.roundness;
    const resetOrigin = [state.mode, mode].some(value => value === 'corners' || value === 'bloom');
    if (resetOrigin || isRecursiveFibonacciMode(state.mode) || isRecursiveFibonacciMode(mode)) {
        if (resetOrigin) {
            state.origin = initialFibonacciOrigin(state.n, mode);
            state.orientation = mode === 'corners' ? 0 : state.seed & 3;
            state.frame = 0;
        } else {
            const plan = getPlan(state.n, state);
            state.frame = Math.min(state.frame, plan.frameEnds.length - 1);
        }
        delete state.branch;
        delete state.outgoing;
        delete state.filledAt;
        delete state.recursiveSettings;
        delete state.roundBranching;
        if (mode === 'bloom') state.version = EDGE_BLOOM_VERSION;
        else if (isRecursiveFibonacciMode(mode)) state.version = CONTINUOUS_RECURSION_VERSION;
        else if (state.version === CONTINUOUS_RECURSION_VERSION || state.version === ORIGINAL_BLOOM_VERSION || BLOOM_VERSIONS.includes(state.version)) {
            state.version = FIBONACCI_VERSION;
        }
    } else if (state.mode === 'branching' && mode !== 'branching') {
        const plan = getPlan(state.n, state);
        state.frame = Math.min(state.frame, plan.frameEnds.length - 1);
        delete state.branch;
        if (state.frame >= handoffTiming(state.version, plan).handoffEnd) delete state.outgoing;
        else if (state.outgoing?.branch) state.outgoing = validateOrigin(state.n, state.outgoing);
    }
    if (mode === 'crystal') state.crystalFrame = 0;
    else {
        delete state.crystalFrame;
        delete state.crystalSettings;
        delete state.crystalFront;
    }
    if (FIBONACCI_MAPS.includes(mode)) state.map = createFibonacciMap(mode, layoutSeed);
    else delete state.map;
    if (mode === 'golden-waves') {
        state.version = GOLDEN_WAVE_VERSION;
        state.waves = createGoldenWaveMemory(state.n);
        state.frame = 0;
        for (const key of ['branch', 'outgoing', 'filledAt', 'recursiveSettings', 'roundBranching']) delete state[key];
    }
    state.mode = mode;
}

export function applyRecursiveSpiralSettings(state, settings) {
    const active = state.roundBranching ?? state.recursiveSettings ?? DEFAULT_RECURSIVE_SPIRAL_SETTINGS;
    const changedGeometry = active.branchStart !== settings.branchStart || active.branchLimit !== settings.branchLimit;
    const earliest = RECURSIVE_BRANCH_STARTS[Math.min(active.branchStart, settings.branchStart)];
    const firstSquare = changedGeometry && getPlan(state.n, state).squares.find(square => square.side === earliest);
    // Once a branch could have appeared, finish this round with its original geometry.
    if (firstSquare && state.frame >= firstSquare.frame) state.roundBranching = active;
    else delete state.roundBranching;
    if (state.outgoing) {
        state.filledAt = state.generation;
        delete state.outgoing;
    }
    state.version = CONTINUOUS_RECURSION_VERSION;
    state.recursiveSettings = settings;
}

export function validateFibonacciState(state) {
    const goldenWaves = state?.mode === 'golden-waves' && [LEGACY_GOLDEN_WAVE_VERSION, GOLDEN_WAVE_VERSION, SMART_GOLDEN_WAVE_VERSION, MULTI_GOLDEN_WAVE_VERSION].includes(state.version);
    const continuous = isRecursiveFibonacciMode(state?.mode) && state.version === CONTINUOUS_RECURSION_VERSION;
    const edgeBloom = state?.mode === 'bloom' && BLOOM_VERSIONS.includes(state.version);
    const originalBloom = state?.mode === 'bloom' && state.version === ORIGINAL_BLOOM_VERSION;
    const legacy = state?.mode !== 'corners' && state?.mode !== 'bloom' && state?.mode !== 'golden-waves' &&
        (state?.version === FIBONACCI_VERSION || (state?.version === 7 && state.mode !== 'recursive'));
    if ((!continuous && !legacy && !edgeBloom && !originalBloom && !goldenWaves) || !Number.isSafeInteger(state.n) || state.n < 1 || state.n > 327 ||
        !recordedModes.has(state.mode) ||
        !Number.isSafeInteger(state.frame) || state.frame < 0 || state.frame > 4 * state.n ** 2 ||
        normalizeFibonacciColorAdvance(state.colorAdvance) === undefined ||
        state.seed !== (state.seed >>> 0) || state.generation !== (state.generation >>> 0)) {
        throw new Error('Invalid Fibonacci checkpoint');
    }
    const { version, n, mode, frame, colorAdvance, seed, generation } = state;
    const { origin, orientation } = validateOrigin(n, state);
    const copy = { version, n, orientation, mode, frame, origin, colorAdvance, seed, generation };
    if (state.roundness !== undefined) {
        if (mode !== 'corners' || !isCornerRoundness(state.roundness)) throw new Error('Invalid Corner Spirals roundness');
        copy.roundness = state.roundness;
    }
    if (state.filledAt !== undefined) {
        if ((!continuous && !edgeBloom) || !frame || state.filledAt !== (state.filledAt >>> 0)) throw new Error('Invalid Fibonacci background');
        copy.filledAt = state.filledAt;
    }
    if (continuous && state.outgoing !== undefined) throw new Error('Unexpected Fibonacci handoff');
    for (const key of ['recursiveSettings', 'roundBranching']) {
        if (state[key] === undefined) continue;
        if (!continuous) throw new Error('Unexpected recursive spiral settings');
        copy[key] = validateRecursiveSpiralSettings(state[key]);
    }
    if (mode === 'crystal') {
        if (state.crystalFrame !== (state.crystalFrame >>> 0)) throw new Error('Invalid Fibonacci crystal frame');
        copy.crystalFrame = state.crystalFrame;
        if (state.crystalSettings !== undefined) copy.crystalSettings = validateCrystalSettings(state.crystalSettings);
        if (state.crystalFront !== undefined) {
            if (!copy.crystalSettings || !Number.isSafeInteger(state.crystalFront) || state.crystalFront < state.crystalFrame * MIN_PATTERN_GROWTH_SPEED ||
                state.crystalFront > state.crystalFrame * 200) throw new Error('Invalid Penrose Crystal front');
            copy.crystalFront = state.crystalFront;
        }
    } else if (state.crystalFrame !== undefined || state.crystalSettings !== undefined || state.crystalFront !== undefined) {
        throw new Error('Unexpected Fibonacci crystal state');
    }
    if (FIBONACCI_MAPS.includes(mode)) copy.map = validateFibonacciMap(mode, n, state.map);
    else if (state.map !== undefined) throw new Error('Unexpected Fibonacci map state');
    if (goldenWaves) {
        if(state.waveWrap!==undefined){if(state.waveWrap!==true||version===LEGACY_GOLDEN_WAVE_VERSION)throw Error('Invalid Golden Waves boundary');copy.waveWrap=true;}
        if(state.waveNeighbors!==undefined){if(state.waveNeighbors!==8||version===LEGACY_GOLDEN_WAVE_VERSION)throw Error('Invalid Golden Waves neighborhood');copy.waveNeighbors=8;}
        if (frame !== 0 || state.branch !== undefined || state.outgoing !== undefined) throw new Error('Invalid Golden Waves checkpoint');
        if (version !== LEGACY_GOLDEN_WAVE_VERSION) copy.waves = restoreGoldenWaveMemory(n, state.waves);
        else if (state.waves !== undefined) throw new Error('Unexpected Golden Waves memory');
        if (version === SMART_GOLDEN_WAVE_VERSION || version === MULTI_GOLDEN_WAVE_VERSION) {
            const count=version===MULTI_GOLDEN_WAVE_VERSION?state.sourceCount:2;
            if (!isGoldenWaveSourceCount(count) || (version===MULTI_GOLDEN_WAVE_VERSION && (count<3||typeof state.smartSources!=='boolean')) || !Array.isArray(state.sources) || state.sources.length!==count || state.sources.some(i=>!Number.isInteger(i)||i<0||i>=n*n) || (n*n>=count && new Set(state.sources).size!==count)) throw new Error('Invalid Golden Waves sources');
            copy.sources=[...state.sources];
            if(version===MULTI_GOLDEN_WAVE_VERSION){copy.sourceCount=count;copy.smartSources=state.smartSources;}
        } else if (state.sources !== undefined) throw new Error('Unexpected Golden Waves sources');
        if(version!==MULTI_GOLDEN_WAVE_VERSION&&(state.sourceCount!==undefined||state.smartSources!==undefined))throw new Error('Unexpected Golden Waves source configuration');
        return copy;
    }
    if(state.waveWrap!==undefined)throw Error('Unexpected Golden Waves boundary');
    if(state.waveNeighbors!==undefined)throw Error('Unexpected Golden Waves neighborhood');
    if (state.sources !== undefined) throw new Error('Unexpected Golden Waves sources');
    if (state.waves !== undefined) throw new Error('Unexpected Golden Waves memory');
    if (edgeBloom || originalBloom) {
        const plan = edgeBloom ? getEdgeBloomPlan : getFibonacciBloomPlan;
        if (state.branch !== undefined || state.outgoing !== undefined ||
            (frame && frame >= plan(n, seed, getBloomRotation(state), version === ORBIT_BLOOM_VERSION).frameEnds.length)) {
            throw new Error('Invalid Golden Bloom checkpoint');
        }
        return copy;
    }
    if (!frame && state.outgoing === undefined && state.branch === undefined) return copy;
    const plan = getPlan(n, copy);
    let secondary;
    if (state.branch !== undefined) {
        if (mode !== 'branching' || n === 1 || !frame) throw new Error('Invalid Fibonacci branch');
        copy.branch = validateBranch(n, copy, state.branch);
        secondary = getPlan(n, copy.branch);
    }
    const { lastFrame, handoffEnd } = handoffTiming(version, plan, secondary);
    if (frame > lastFrame) throw new Error('Invalid Fibonacci growth frame');
    if (state.outgoing !== undefined) {
        if (!state.outgoing || frame < 1 || frame >= handoffEnd) throw new Error('Invalid Fibonacci handoff');
        const outgoing = validateOrigin(n, state.outgoing);
        const previous = getPlan(n, outgoing);
        const { nextRound } = previous;
        if (nextRound.origin !== copy.origin || nextRound.orientation !== copy.orientation) {
            throw new Error('Invalid Fibonacci handoff origin');
        }
        if (copy.branch) {
            const expected = secondSpiral(previous);
            if (copy.branch.origin !== expected.origin || copy.branch.orientation !== expected.orientation) {
                throw new Error('Invalid Fibonacci branch origin');
            }
        }
        if (state.outgoing.branch !== undefined) {
            if (!copy.branch) throw new Error('Invalid outgoing Fibonacci branch');
            outgoing.branch = validateBranch(n, outgoing, state.outgoing.branch);
        }
        copy.outgoing = outgoing;
    }
    return copy;
}

function getColorAdvanceGroups({ n, colorAdvance, seed, generation }) {
    if (colorAdvance === 100) return null;
    if (colorGroups?.n !== n) {
        // Each 2×2 patch shares one decision. Partial patches at the edges
        // use the same rule on odd-sized boards.
        const width = Math.ceil(n / 2);
        const cellGroups = new Uint16Array(n * n);
        for (let row = 0; row < n; row++) {
            for (let col = 0; col < n; col++) {
                cellGroups[row * n + col] = (row >> 1) * width + (col >> 1);
            }
        }
        colorGroups = { n, cellGroups, advances: new Uint8Array(width * width) };
    }
    const { advances } = colorGroups;
    const salt = Math.imul(generation, 0x9e3779b9) ^ seed;
    const threshold = colorAdvance / 100 * 2 ** 32;
    for (let group = 0; group < advances.length; group++) {
        let bits = Math.imul(group ^ salt, 0x85ebca6b);
        bits = Math.imul(bits ^ (bits >>> 16), 0xc2b2ae35);
        advances[group] = ((bits ^ (bits >>> 13)) >>> 0) < threshold ? 1 : 0;
    }
    return colorGroups;
}

function advanceColor(board, index, colorCount, groups) {
    const cell = board[index];
    if (!cell.isGold && (!groups || groups.advances[groups.cellGroups[index]])) {
        cell.k = cell.v = (cell.k + 1) % colorCount;
    }
}

function advanceOrbitWave(board, colorCount, groups, state, plan) {
    const { cells, frameEnds } = plan;
    const previousCount = frameEnds[state.frame];
    state.frame = Math.min(state.frame + 1, frameEnds.length - 1);
    if (state.frame === frameEnds.length - 1) state.filledAt ??= state.generation;

    const phases = getOrbitWavePhases(plan);
    const tick = state.generation & (ORBIT_WAVE_PERIOD - 1);
    const backgroundTick = (tick & 3) === 0;
    const count = frameEnds[state.frame];
    for (let i = 0; i < count; i++) {
        const cell = cells[i];
        const phase = (phases[cell] + tick) & (ORBIT_WAVE_PERIOD - 1);
        if (i >= previousCount || backgroundTick || phase < ORBIT_WAVE_CREST) {
            advanceColor(board, cell, colorCount, groups);
        }
    }
}

function uniqueSpiralAdvance(board, colorCount, groups) {
    if (branchingCells?.length !== board.length) branchingCells = new Uint8Array(board.length);
    else branchingCells.fill(0);
    return (plan, count) => {
        for (let i = 0; i < count; i++) {
            const cell = plan.cells[i];
            if (branchingCells[cell]) continue;
            branchingCells[cell] = 1;
            advanceColor(board, cell, colorCount, groups);
        }
    };
}

function fourCornerAdvance(board, colorCount, groups, n) {
    if (branchingCells?.length !== board.length) branchingCells = new Uint8Array(board.length);
    else branchingCells.fill(0);

    let remaining = board.length;
    const last = n - 1;
    const visit = index => {
        if (!branchingCells[index]) {
            branchingCells[index] = 1;
            remaining--;
            advanceColor(board, index, colorCount, groups);
        }
    };
    // Rotate the same recursive paths about the board center so all four
    // corners grow together. Intersections advance each pigment only once.
    return (plan, count) => {
        for (let i = 0; i < count && remaining; i++) {
            const cell = plan.cells[i];
            const row = Math.floor(cell / n);
            const column = cell % n;
            visit(cell);
            visit(column * n + last - row);
            visit(board.length - 1 - cell);
            visit((last - column) * n + row);
        }
    };
}

function runBranchingGeneration(board, colorCount, groups, state, primary) {
    let secondary = state.branch && getPlan(state.n, state.branch);
    let timing = handoffTiming(state.version, primary, secondary);
    if (state.frame === timing.lastFrame) {
        state.outgoing = { origin: state.origin, orientation: state.orientation,
            ...(state.branch ? { branch: state.branch } : {}) };
        state.branch = secondSpiral(primary);
        Object.assign(state, primary.nextRound, { frame: 0 });
        primary = getPlan(state.n, state);
        secondary = getPlan(state.n, state.branch);
        timing = handoffTiming(state.version, primary, secondary);
    }
    state.frame++;

    const advanceSpiral = uniqueSpiralAdvance(board, colorCount, groups);

    if (state.outgoing) {
        const { hold, handoffEnd } = timing;
        if (state.frame >= handoffEnd) {
            delete state.outgoing;
        } else {
            const advanceOutgoing = origin => {
                const plan = getPlan(state.n, origin);
                const strips = plan.stripEnds.length - 1;
                const elapsed = Math.max(0, state.frame - hold);
                const retired = elapsed ? Math.ceil(strips * elapsed / (handoffEnd - hold)) : 0;
                advanceSpiral(plan, plan.stripEnds[strips - retired]);
            };
            advanceOutgoing(state.outgoing);
            if (state.outgoing.branch) advanceOutgoing(state.outgoing.branch);
        }
    }

    advanceSpiral(primary, primary.frameEnds[Math.min(state.frame, primary.frameEnds.length - 1)]);
    if (secondary) {
        const frame = Math.max(0, Math.min(state.frame - BRANCH_DELAY, secondary.frameEnds.length - 1));
        advanceSpiral(secondary, secondary.frameEnds[frame]);
    }
    return board;
}

function advanceRecursiveBackground(board, colorCount, groups, { n, generation, seed, filledAt, recursiveSettings }) {
    const age = (generation - filledAt) >>> 0;
    const pausePatches = 3 - (recursiveSettings ?? DEFAULT_RECURSIVE_SPIRAL_SETTINGS).backgroundPace;
    for (let row = 0; row < n; row += 2) {
        const rows = Math.min(2, n - row);
        for (let col = 0; col < n; col += 2) {
            const index = row * n + col;
            const phase = Math.imul(index ^ seed, 0x85ebca6b) >>> 0;
            // Offset the slower cadence across patches, easing into it as the first round ends.
            if (age > (phase >>> 8) % RECURSIVE_BACKGROUND_TRANSITION && (generation + phase) % 3 < pausePatches) continue;
            if (!branchingCells[index]) advanceColor(board, index, colorCount, groups);
            if (col + 1 < n && !branchingCells[index + 1]) advanceColor(board, index + 1, colorCount, groups);
            if (rows === 2) {
                if (!branchingCells[index + n]) advanceColor(board, index + n, colorCount, groups);
                if (col + 1 < n && !branchingCells[index + n + 1]) advanceColor(board, index + n + 1, colorCount, groups);
            }
        }
    }
}

function runRecursiveGeneration(board, colorCount, groups, state) {
    let { primary, branches } = getFibonacciBranchSchedule(state.n, state);
    if (state.n > 1 && state.frame === primary.frameEnds.length - 1) {
        if (state.version === CONTINUOUS_RECURSION_VERSION) state.filledAt ??= state.generation;
        else state.outgoing = { origin: state.origin, orientation: state.orientation };
        Object.assign(state, primary.nextRound, { frame: 0 });
        delete state.roundBranching;
        ({ primary, branches } = getFibonacciBranchSchedule(state.n, state));
    }
    state.frame = Math.min(state.frame + 1, primary.frameEnds.length - 1);

    const advance = state.mode === 'corners' ? fourCornerAdvance(board, colorCount, groups, state.n)
        : uniqueSpiralAdvance(board, colorCount, groups);

    const shape = state.roundness ? getRoundedPlan(primary, state.roundness) : primary;
    advance(shape, shape.frameEnds[state.frame]);
    for (const branch of branches) {
        const frame = Math.min(state.frame - branch.start + 1, branch.plan.frameEnds.length - 1);
        if (frame > 0) {
            const branchShape = state.roundness ? getRoundedPlan(branch.plan, state.roundness) : branch.plan;
            advance(branchShape, branchShape.frameEnds[frame]);
        }
    }
    if (state.filledAt !== undefined) advanceRecursiveBackground(board, colorCount, groups, state);
    if (state.outgoing) {
        const { hold, handoffEnd } = handoffTiming(state.version, primary);
        if (state.frame >= handoffEnd) delete state.outgoing;
        else {
            const previous = getPlan(state.n, state.outgoing);
            const strips = previous.stripEnds.length - 1;
            const elapsed = Math.max(0, state.frame - hold);
            const retired = elapsed ? Math.ceil(strips * elapsed / (handoffEnd - hold)) : 0;
            advance(previous, previous.stripEnds[strips - retired]);
        }
    }
    return board;
}

export function runFibonacciGeneration({ currentBoardState, currentPalette, growthPaletteSize = currentPalette.length }, state) {
    const colorCount = currentPalette.length;
    const groups = getColorAdvanceGroups(state);
    state.generation = (state.generation + 1) >>> 0;
    if (state.mode === 'golden-waves') return advanceGoldenWaves(currentBoardState, colorCount, state, groups);
    if (state.mode === 'bloom') {
        if (state.version === ORIGINAL_BLOOM_VERSION) {
            const { cells, frameEnds } = getFibonacciBloomPlan(state.n, state.seed);
            state.frame = Math.min(state.frame + 1, frameEnds.length - 1);
            for (let i = 0; i < frameEnds[state.frame]; i++) advanceColor(currentBoardState, cells[i], colorCount, groups);
        } else {
            const curved = state.version === ORBIT_BLOOM_VERSION;
            const plan = getEdgeBloomPlan(state.n, state.seed, getBloomRotation(state), curved);
            if (curved) {
                advanceOrbitWave(currentBoardState, colorCount, groups, state, plan);
                return currentBoardState;
            }
            if (state.n > 1 && state.frame === plan.frameEnds.length - 1) {
                state.filledAt ??= state.generation;
                state.frame = 0;
            }
            state.frame = Math.min(state.frame + 1, plan.frameEnds.length - 1);
            const advance = uniqueSpiralAdvance(currentBoardState, colorCount, groups);
            advance(plan, plan.frameEnds[state.frame]);
            if (state.filledAt !== undefined) advanceRecursiveBackground(currentBoardState, colorCount, groups, state);
        }
        return currentBoardState;
    }
    if (state.mode === 'crystal') {
        growFibonacciCrystal(state, index => advanceColor(currentBoardState, index, colorCount, groups), growthPaletteSize);
        return currentBoardState;
    }
    if (state.map) {
        growFibonacciMap(state, index => advanceColor(currentBoardState, index, colorCount, groups), growthPaletteSize);
        return currentBoardState;
    }
    if (isRecursiveFibonacciMode(state.mode)) return runRecursiveGeneration(currentBoardState, colorCount, groups, state);
    let plan = getPlan(state.n, state);
    if (state.mode === 'branching' && state.n > 1) {
        return runBranchingGeneration(currentBoardState, colorCount, groups, state, plan);
    }
    if (state.mode === 'restart' && state.n > 1 && state.frame === plan.frameEnds.length - 1) {
        state.outgoing = { origin: state.origin, orientation: state.orientation };
        Object.assign(state, plan.nextRound, { frame: 0 });
        plan = getPlan(state.n, state);
    }

    state.frame = Math.min(state.frame + 1, plan.frameEnds.length - 1);
    const count = plan.frameEnds[state.frame];
    if (state.outgoing) {
        const { hold, handoffEnd } = handoffTiming(state.version, plan);
        if (state.frame >= handoffEnd) {
            delete state.outgoing;
        } else {
            const previous = getPlan(state.n, state.outgoing);
            const stripCount = previous.stripEnds.length - 1;
            const elapsed = Math.max(0, state.frame - hold);
            const retired = elapsed ? Math.ceil(stripCount * elapsed / (handoffEnd - hold)) : 0;
            const remaining = previous.stripEnds[stripCount - retired];
            for (let i = 0; i < remaining; i++) {
                const cell = previous.cells[i];
                if (plan.rank[cell] > count) advanceColor(currentBoardState, cell, colorCount, groups);
            }
        }
    }
    for (let i = 0; i < count; i++) advanceColor(currentBoardState, plan.cells[i], colorCount, groups);
    return currentBoardState;
}
