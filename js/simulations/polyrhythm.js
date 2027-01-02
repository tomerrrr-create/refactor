const BLOCK_ROTATION_ONLY_PERIOD = 2;
const IMPLICIT_RECORDED_RATIO = Object.freeze({ horizontal: 3, vertical: 4 });
export const DEFAULT_POLYRHYTHM_RATIO = Object.freeze({ horizontal: 4, vertical: 8 });
export const POLYRHYTHM_MAX_BEATS = 12;
export const POLYRHYTHM_MIN_BLOCK_SIZE = 1;
export const POLYRHYTHM_MAX_BLOCK_SIZE = 327;
export const POLYRHYTHM_MAX_ROTATION_STEPS = 4 * (POLYRHYTHM_MAX_BLOCK_SIZE - 1);
export const POLYRHYTHM_MAX_PERIMETER_WIDTH = 4;
export const DEFAULT_POLYRHYTHM_ROTATION = Object.freeze({size:2,skipPercent:0,direction:'clockwise',steps:1});

export const DEFAULT_POLYRHYTHM_UNIFIED_BLOCK_SIZE = Object.freeze({enabled:true,size:10});
export const DEFAULT_POLYRHYTHM_CIRCLE_BLOCK_SIZE = Object.freeze({enabled:false,size:2});

export function validatePolyrhythmUnifiedBlockSize(value = DEFAULT_POLYRHYTHM_UNIFIED_BLOCK_SIZE) {
    if (typeof value?.enabled !== 'boolean' || !Number.isInteger(value.size) ||
        value.size < POLYRHYTHM_MIN_BLOCK_SIZE || value.size > POLYRHYTHM_MAX_BLOCK_SIZE) {
        throw new Error('Invalid Polyrhythm unified block size');
    }
    return {enabled:value.enabled,size:value.size};
}

export const DEFAULT_POLYRHYTHM_BLOCK_GROUPS = Object.freeze({
    squares:Object.freeze({...DEFAULT_POLYRHYTHM_UNIFIED_BLOCK_SIZE,disableShift:false,centerBlocks:true,perimeterWidth:1}),
    circles:Object.freeze({...DEFAULT_POLYRHYTHM_CIRCLE_BLOCK_SIZE,disableShift:false,centerBlocks:true,perimeterWidth:1})
});

function validPerimeterWidth(value) {
    return Number.isInteger(value) && value >= 1 && value <= POLYRHYTHM_MAX_PERIMETER_WIDTH;
}

export function validatePolyrhythmBlockGroups(value) {
    return Object.fromEntries(Object.keys(DEFAULT_POLYRHYTHM_BLOCK_GROUPS).map(key=>{
        const group=value?.[key];
        const size=validatePolyrhythmUnifiedBlockSize(group);
        const {perimeterWidth=1}=group??{};
        if (typeof group?.disableShift!=='boolean' || typeof group.centerBlocks!=='boolean' || !validPerimeterWidth(perimeterWidth)) {
            throw new Error('Invalid Polyrhythm block group');
        }
        return [key,{...size,disableShift:group.disableShift,centerBlocks:group.centerBlocks,perimeterWidth}];
    }));
}

const originalPresets = [
    { name:'standard', ratio:DEFAULT_POLYRHYTHM_RATIO, rotation:{...DEFAULT_POLYRHYTHM_ROTATION,size:8}, blendSharedBeat:true, reduceFlicker:false, smoothTransition:false, rotationFramesOnly:true, noIntermediateColors:true, blockRotationOnly:true, paletteInfluence:true, paletteTone:'cycle', paletteAlternate:true, enabled:true },
    { name:'weave', ratio:DEFAULT_POLYRHYTHM_RATIO, rotation:DEFAULT_POLYRHYTHM_ROTATION, blendSharedBeat:true, reduceFlicker:false, smoothTransition:false, rotationFramesOnly:true, noIntermediateColors:true, blockRotationOnly:true, paletteInfluence:true, circularMean:true, paletteTone:'towardMean', paletteAlternate:true, enabled:true },
    { name:'echoes', ratio:DEFAULT_POLYRHYTHM_RATIO, rotation:DEFAULT_POLYRHYTHM_ROTATION, blendSharedBeat:true, reduceFlicker:false, smoothTransition:false, rotationFramesOnly:true, noIntermediateColors:true, paletteTone:'single', enabled:false },
    { name:'chord', ratio:DEFAULT_POLYRHYTHM_RATIO, rotation:{...DEFAULT_POLYRHYTHM_ROTATION,size:8}, blendSharedBeat:true, reduceFlicker:false, smoothTransition:false, rotationFramesOnly:true, noIntermediateColors:true, blockRotationOnly:true, paletteInfluence:true, paletteTone:'repel', enabled:true }
];
const circlePresetDefaults = {
    ratio:DEFAULT_POLYRHYTHM_RATIO,
    rotation:{...DEFAULT_POLYRHYTHM_ROTATION,disableShift:true},
    blendSharedBeat:false, reduceFlicker:false, smoothTransition:false,
    rotationFramesOnly:false, noIntermediateColors:true,
    paletteInfluence:true, paletteAlternate:true, enabled:false, enabledInDualMode:true
};
export const POLYRHYTHM_PRESETS = Object.freeze([
    ...originalPresets,
    {...circlePresetDefaults,name:'weaveCircle',circularMean:true,paletteTone:'blockFarthest'},
    {...circlePresetDefaults,name:'standardCircle'},
    {...circlePresetDefaults,name:'chordCircle',rotation:{...circlePresetDefaults.rotation,size:1},blockRotationOnly:true,paletteTone:'cycle'}
]);
export const POLYRHYTHM_PALETTE_TONES = Object.freeze(['towardMean','cycle','repel','single','blockSingle','blockFarthest']);
// Keep preset indices stable in saved cycles while ordering the toolbar separately.
export const POLYRHYTHM_CYCLE = Object.freeze([1,0,3,4,5,6,2]);

export function polyrhythmUnifiedBlockGroup(index) {
    if (Number.isInteger(index) && index >= 0 && index < originalPresets.length) return 'squares';
    if (index >= originalPresets.length && index < POLYRHYTHM_PRESETS.length) return 'circles';
    return undefined;
}

export function resolvePolyrhythmBlockGroups(settings, slots) {
    if (settings.polyrhythmBlockGroups) {
        const groups = validatePolyrhythmBlockGroups(settings.polyrhythmBlockGroups);
        for (const group of Object.values(groups)) group.centerBlocks = true;
        return groups;
    }
    const legacySizes={squares:settings.polyrhythmUnifiedBlockSize,circles:settings.polyrhythmCircleBlockSize};
    return Object.fromEntries(Object.entries(DEFAULT_POLYRHYTHM_BLOCK_GROUPS).map(([key,defaults])=>{
        const first=POLYRHYTHM_CYCLE.find(index=>polyrhythmUnifiedBlockGroup(index)===key);
        const {rotation,blockRotationOnly}=slots[first];
        const {enabled,size}=legacySizes[key]??defaults;
        const disableShift = settings.cycles?.polyrhythm || legacySizes[key]
            ? polyrhythmDisablesBlockShift({...rotation,size:enabled && blockRotationOnly ? size : rotation.size})
            : defaults.disableShift;
        return [key,{...defaults,enabled,size,disableShift}];
    }));
}

export function polyrhythmGroupRotation(slot, group) {
    const rotation=validatePolyrhythmRotation(slot.rotation);
    return {...rotation,size:group.enabled ? group.size : rotation.size,disableShift:group.disableShift};
}

function validPercent(value) {
    return Number.isInteger(value) && value>=0 && value<=100;
}

function validSeed(value) {
    return Number.isInteger(value) && value>=0 && value<=0xffffffff;
}

export function validatePolyrhythmCycle(slots) {
    if (!Array.isArray(slots) || ![3,originalPresets.length,POLYRHYTHM_PRESETS.length].includes(slots.length)) {
        throw new Error('Invalid Polyrhythm cycle');
    }
    const threeSlots=slots.length===3;
    // The old sort flag also marked the current slot order. Import only that marker.
    const legacyOrder = threeSlots && slots.every(slot=>slot?.displayEffects===undefined && slot?.smoothTransition===undefined && slot?.sortAware===undefined);
    const ordered = legacyOrder ? [slots[0],slots[2],slots[1]] : slots;
    const configured = [...ordered,...POLYRHYTHM_PRESETS.slice(ordered.length)];
    const normalized = POLYRHYTHM_PRESETS.map((_,index)=>{
        const {ratio,rotation,displayEffects,blendSharedBeat,smoothTransition,enabled=true,enabledInDualMode,reduceFlicker,
            paletteInfluence=false,circularMean=false,paletteTone:savedTone='towardMean',rotationFramesOnly=true,noIntermediateColors,
            paletteAlternate, blockRotationOnly} = configured[index] ?? {};
        const paletteTone=savedTone==='cycleForward' ? 'repel' : savedTone;
        const savedFlags=[displayEffects,blendSharedBeat,smoothTransition,reduceFlicker,noIntermediateColors,paletteAlternate,blockRotationOnly,enabledInDualMode];
        if (!ratio || !rotation || typeof enabled !== 'boolean' ||
            savedFlags.some(value=>value!==undefined && typeof value!=='boolean') ||
            typeof paletteInfluence !== 'boolean' || typeof circularMean !== 'boolean' || typeof rotationFramesOnly !== 'boolean' ||
            !POLYRHYTHM_PALETTE_TONES.includes(paletteTone)) throw new Error('Invalid Polyrhythm cycle slot');
        const {size,skipPercent,steps,disableShift} = validatePolyrhythmRotation(rotation);
        const shiftPreference=disableShift===undefined ? {} : {disableShift};
        const beats = validatePolyrhythmRatio(ratio);
        const display={
            blendSharedBeat:blendSharedBeat??displayEffects??false,
            reduceFlicker:reduceFlicker??displayEffects??false,
            smoothTransition:smoothTransition??displayEffects??false,
            rotationFramesOnly,
            ...(noIntermediateColors ? {noIntermediateColors} : {})
        };
        const influence = {...(paletteInfluence ? {paletteInfluence} : {}), ...(circularMean ? {circularMean} : {}),
            ...(paletteTone!=='towardMean' ? {paletteTone} : {}),
            ...(paletteAlternate ? {paletteAlternate} : {})};
        // Upgrade the legacy factory slot to the 4:8, 4×4 preset from that migration.
        if (legacyOrder && index===1 && beats.horizontal===5 && beats.vertical===8 &&
            size===2 && skipPercent===0 && steps===2 && display.blendSharedBeat) {
            return {ratio:{horizontal:4,vertical:8},rotation:{size:4,skipPercent,steps,...shiftPreference},...display,...influence,enabled};
        }
        const membership=polyrhythmUnifiedBlockGroup(index)==='circles' ? {enabled,enabledInDualMode:enabledInDualMode??enabled} : {enabled};
        return {ratio:beats,rotation:{size,skipPercent,steps,...shiftPreference},...display,...influence,...(blockRotationOnly ? {blockRotationOnly} : {}),...membership};
    });
    if (!normalized.some(slot=>slot.enabled)) throw new Error('Polyrhythm cycle needs an enabled slot');
    return normalized;
}

export function validatePolyrhythmRotation(value = DEFAULT_POLYRHYTHM_ROTATION) {
    const {size,skipPercent,direction = 'clockwise',steps,disableShift} = value ?? {};
    if (!Number.isInteger(size) || size < POLYRHYTHM_MIN_BLOCK_SIZE || size > POLYRHYTHM_MAX_BLOCK_SIZE ||
        !validPercent(skipPercent) ||
        (disableShift!==undefined && typeof disableShift!=='boolean') ||
        !['clockwise','counterclockwise'].includes(direction) ||
        !Number.isInteger(steps) || steps < 1 || steps > POLYRHYTHM_MAX_ROTATION_STEPS) {
        throw new Error('Invalid Polyrhythm block rotation');
    }
    return {size,skipPercent,direction,steps,...(disableShift===undefined ? {} : {disableShift})};
}

export function samePolyrhythmRotation(first, second) {
    return first.size===second.size && first.skipPercent===second.skipPercent &&
        first.direction===second.direction && first.steps===second.steps && first.disableShift===second.disableShift;
}

export function polyrhythmDisablesBlockShift({size,disableShift}) {
    return disableShift ?? (size===1);
}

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

function gcd(a,b) {
    while (b) [a,b] = [b,a % b];
    return a;
}

function timing({horizontal,vertical}) {
    const divisor = gcd(horizontal,vertical);
    const horizontalPeriod = vertical / divisor;
    const verticalPeriod = horizontal / divisor;
    return {horizontalPeriod,verticalPeriod,meetingPeriod:horizontalPeriod * verticalPeriod};
}

export function polyrhythmRotationPeriod(state) {
    return state.blockRotationOnly ? BLOCK_ROTATION_ONLY_PERIOD : timing(polyrhythmStateRatio(state)).meetingPeriod;
}

export function createPolyrhythmState(n, ratio = DEFAULT_POLYRHYTHM_RATIO, coordinated = false,
    rotation = DEFAULT_POLYRHYTHM_ROTATION, rotationRandom = 0, paletteMean, paletteTone,
    {paletteAlternate, blockRotationOnly, presetIndex, centerBlocks, perimeterWidth=1} = {}) {
    return { version: 1, n, phase: 0,
        ...(presetIndex!==undefined ? {presetIndex} : {}),
        ...(centerBlocks ? {centerBlocks:true} : {}),
        ...(perimeterWidth!==1 ? {perimeterWidth} : {}),
        ...(samePolyrhythmRatio(ratio,IMPLICIT_RECORDED_RATIO) ? {} : {ratio:{...ratio}}),
        ...(coordinated ? {coordinated:true} : {}),
        ...(blockRotationOnly ? {blockRotationOnly:true} : {}),
        ...(paletteMean ? {paletteMean} : {}),
        ...(paletteMean && paletteTone && paletteTone!=='towardMean' ? {paletteTone} : {}),
        ...(paletteMean && paletteAlternate ? {paletteAlternate:true} : {}),
        ...(samePolyrhythmRotation(rotation,DEFAULT_POLYRHYTHM_ROTATION) ? {} : {rotation:{...rotation}}),
        ...(rotation.skipPercent ? {rotationRandom} : {}) };
}

export function restorePolyrhythmState(state) {
    if (state?.version !== 1 || !Number.isInteger(state.n) || state.n < 1 || state.n > 327 ||
        !Number.isInteger(state.phase) || state.phase < 0 ||
        (state.presetIndex !== undefined && (!Number.isInteger(state.presetIndex) || !POLYRHYTHM_PRESETS[state.presetIndex])) ||
        (state.centerBlocks !== undefined && typeof state.centerBlocks !== 'boolean') ||
        (state.perimeterWidth !== undefined && !validPerimeterWidth(state.perimeterWidth)) ||
        (state.blockRotationOnly !== undefined && typeof state.blockRotationOnly !== 'boolean') ||
        (state.coordinated !== undefined && typeof state.coordinated !== 'boolean') ||
        (state.paletteMean !== undefined && !['linear','circular'].includes(state.paletteMean)) ||
        (state.paletteTone !== undefined && (!state.paletteMean || !POLYRHYTHM_PALETTE_TONES.includes(state.paletteTone))) ||
        (state.paletteTurn !== undefined && (!['single','blockSingle','blockFarthest'].includes(state.paletteTone) || !validSeed(state.paletteTurn))) ||
        (state.paletteAlternate !== undefined && (!state.paletteMean || typeof state.paletteAlternate!=='boolean'))) {
        throw new Error('Invalid Polyrhythm state');
    }
    const ratio = validatePolyrhythmRatio(polyrhythmStateRatio(state));
    const rotation = validatePolyrhythmRotation(state.rotation);
    if (state.phase >= 2 * polyrhythmRotationPeriod(state)) throw new Error('Invalid Polyrhythm state');
    if (rotation.skipPercent && !validSeed(state.rotationRandom)) throw new Error('Invalid Polyrhythm rotation seed');
    return {...createPolyrhythmState(state.n,ratio,state.coordinated??false,rotation,state.rotationRandom,state.paletteMean,state.paletteTone,state),
        phase:state.phase,...(state.paletteTurn!==undefined ? {paletteTurn:state.paletteTurn} : {})};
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

function polyrhythmRingIndex(n, topLeft, side, offset) {
    if (offset < side) return topLeft + offset;
    if (offset < 2 * side) return topLeft + side + (offset - side) * n;
    if (offset < 3 * side) return topLeft + side * (n + 1) - (offset - 2 * side);
    return topLeft + side * n - (offset - 3 * side) * n;
}

function rotateRing(n, board, topLeft, side, steps) {
    const length = 4 * side;
    const shift = ((steps % length) + length) % length;
    if (!shift) return;
    const count = gcd(length,shift);
    for (let start = 0; start < count; start++) {
        let offset = start;
        const first = board[polyrhythmRingIndex(n,topLeft,side,start)];
        let k = first.k, v = first.v;
        do {
            offset = (offset + shift) % length;
            const tile = board[polyrhythmRingIndex(n,topLeft,side,offset)];
            const nextK = tile.k, nextV = tile.v;
            tile.k = k;
            tile.v = v;
            tile.prevK = null;
            k = nextK;
            v = nextV;
        } while (offset !== start);
    }
}

function protectedBlock(n, board, x, y, size) {
    for (let row = y; row < y + size; row++) {
        for (let column = x; column < x + size; column++) {
            if (board[row*n+column].isGold) return true;
        }
    }
    return false;
}

const PALETTE_MEAN_EPSILON = 1e-8;
let circularRanks;
function circularRankVectors(length) {
    if (circularRanks?.length !== length) {
        const angle = 2*Math.PI/length;
        circularRanks = {length, angle,
            cos:Float64Array.from({length},(_,rank)=>Math.cos(rank*angle)),
            sin:Float64Array.from({length},(_,rank)=>Math.sin(rank*angle))};
    }
    return circularRanks;
}

function visitPaletteRegion(n, x, y, size, padding, visit) {
    const first = y-padding, end = y+size+padding;
    const left = Math.max(0,x-padding), right = Math.min(n,x+size+padding);
    for (let row=Math.max(0,first); row<Math.min(n,end); row++) {
        const borderOnly=padding>0 && row>=y && row<y+size;
        const start=row*n;
        for (let column=left; column<right; column++) {
            if (borderOnly && column===x) column+=size;
            if (column>=right) break;
            visit(start+column);
        }
    }
}

function regionMean(ranks, n, x, y, size, padding, circle) {
    const first=Math.max(0,y-padding), bottom=Math.min(n,y+size+padding);
    const left=Math.max(0,x-padding), right=Math.min(n,x+size+padding);
    let sum=0, cross=0, count=0;
    for (let row=first; row<bottom; row++) {
        const borderOnly=padding>0 && row>=y && row<y+size;
        const start=row*n;
        for (let column=left; column<right; column++) {
            if (borderOnly && column===x) column+=size;
            if (column>=right) break;
            const rank=ranks[start+column];
            if (rank<0) continue;
            sum+=circle ? circle.cos[rank] : rank;
            if (circle) cross+=circle.sin[rank];
            count++;
        }
    }
    if (!count) return null;
    if (!circle) return sum/count;
    // Opposing colors can cancel and leave no meaningful direction.
    if (sum*sum+cross*cross <= (count*PALETTE_MEAN_EPSILON)**2) return null;
    return (Math.atan2(cross,sum)/circle.angle+circle.length)%circle.length;
}

function paletteDistance(from, to, circle) {
    const delta=to-from;
    if (!circle) return delta;
    const length=circle.length;
    const shortest=(delta+length*1.5)%length-length/2;
    // At exactly half a palette, neither direction is shorter.
    return Math.abs(Math.abs(shortest)-length/2)<PALETTE_MEAN_EPSILON ? 0 : shortest;
}

function applyPaletteMeanTurns(board,n,size,length,circle,turns,state) {
    const votes=new Int8Array(board.length);
    const cyclic=state.paletteTone==='cycle';
    const wrap=cyclic || state.paletteTone==='repel';
    const farthest=state.paletteTone==='blockFarthest';
    const single=state.paletteTone==='single' || state.paletteTone==='blockSingle' || farthest;
    for (const {x,y,target,exterior,fixedStep} of turns) {
        let pick=-1, pickStep=0, candidates=0, farthestDistance=0;
        let random=(Math.imul(state.paletteTurn??0,0x45d9f3b)+Math.imul(y*n+x+1,0x27d4eb2d))>>>0;
        visitPaletteRegion(n,x,y,size,exterior ? state.perimeterWidth??1 : 0,index=>{
            const tile=board[index];
            if (tile.isGold) return;
            const distance=fixedStep ?? (cyclic ? (exterior ? -1 : 1) : paletteDistance(tile.k,target,circle));
            const magnitude=Math.abs(distance);
            if (magnitude<=.5+PALETTE_MEAN_EPSILON) return;
            const step=Math.sign(distance);
            if (!single) votes[index]+=step;
            else {
                if (farthest) {
                    if (magnitude<farthestDistance-PALETTE_MEAN_EPSILON) return;
                    if (magnitude>farthestDistance+PALETTE_MEAN_EPSILON) {
                        farthestDistance=magnitude;
                        candidates=0;
                    }
                }
                // Reservoir sampling keeps the selection uniform without storing candidates.
                random=(Math.imul(random,1664525)+1013904223)>>>0;
                if (random/0x100000000 < 1/++candidates) {
                    pick=index;
                    pickStep=step;
                }
            }
        });
        if (pick!==-1) votes[pick]+=pickStep;
    }
    // Resolve all overlapping requests before changing any ranks. Ties cancel.
    for (let index=0; index<votes.length; index++) {
        if (!votes[index]) continue;
        const tile=board[index];
        const next=tile.k+Math.sign(votes[index]);
        tile.k=tile.v=circle || wrap ? (next+length)%length : Math.max(0,Math.min(length-1,next));
        tile.prevK=null;
    }
}

function rotateConfiguredBlocks(n, board, state, shifted, paletteLength) {
    const rotation=state.rotation??DEFAULT_POLYRHYTHM_ROTATION;
    const {size,skipPercent,direction,steps} = rotation;
    const remainder = n % size;
    const shiftBlocks = shifted && !polyrhythmDisablesBlockShift(rotation) && (size === 2 || size < n);
    const center = state.centerBlocks && size <= n && remainder >= 2;
    // Retain the legacy origin for old recordings and for narrow remainders.
    const offset = center ? Math.floor(remainder / 2) + Number(shiftBlocks)
        : shiftBlocks ? (state.blockRotationOnly ? Number(size < n) : remainder || 1) : 0;
    const signedSteps = direction === 'clockwise' ? steps : -steps;
    if (skipPercent === 100) return;
    const repel=state.paletteTone==='repel';
    const blockOnly=state.paletteTone==='blockSingle' || state.paletteTone==='blockFarthest';
    const colorBeat=!state.paletteAlternate || shifted;
    const ranks=state.paletteMean && paletteLength>1 && colorBeat ? Int32Array.from(board,tile=>tile.isGold ? -1 : tile.k) : null;
    const circle=ranks && state.paletteMean==='circular' ? circularRankVectors(paletteLength) : null;
    const turns=ranks ? [] : null;
    const perimeterWidth=state.perimeterWidth??1;
    for (let y = offset; y + size <= n; y += size) {
        for (let x = offset; x + size <= n; x += size) {
            if (protectedBlock(n,board,x,y,size)) continue;
            if (skipPercent) {
                state.rotationRandom = (Math.imul(state.rotationRandom,1664525)+1013904223)>>>0;
                if (state.rotationRandom < skipPercent * 0x100000000 / 100) continue;
            }
            if (ranks) {
                const block=regionMean(ranks,n,x,y,size,0,circle);
                const edge=regionMean(ranks,n,x,y,size,perimeterWidth,circle);
                if (block!==null && edge!==null) {
                    const difference=repel ? edge-block : paletteDistance(block,edge,circle);
                    if (Math.abs(difference)>PALETTE_MEAN_EPSILON) {
                        if (repel) {
                            const direction=Math.sign(difference);
                            turns.push({x,y,exterior:false,fixedStep:-direction}, {x,y,exterior:true,fixedStep:direction});
                        } else {
                            const exterior=!blockOnly && difference<0;
                            turns.push({x,y,target:exterior ? block : edge,exterior});
                        }
                    }
                }
            }
            for (let inset = 0, side = size - 1; side > 0; inset++, side -= 2) {
                const topLeft = (y+inset)*n+x+inset;
                rotateRing(n,board,topLeft,side,signedSteps);
            }
        }
    }
    if (turns?.length) {
        applyPaletteMeanTurns(board,n,size,paletteLength,circle,turns,state);
        if (state.paletteTone==='single' || blockOnly) state.paletteTurn=((state.paletteTurn??0)+1)>>>0;
    }
}

function advanceCoordinated(n, board, beat, horizontalPeriod, verticalPeriod, meetingPeriod) {
    if (beat % meetingPeriod === 0) {
        for (let inset = 0, side = n - 1; side > 0; inset++, side -= 2) {
            shiftPath(board, 4 * side, offset => polyrhythmRingIndex(n, inset*(n+1), side, offset));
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

export function runPolyrhythmGeneration(n, board, state, previousColors, paletteLength) {
    const beat = state.phase + 1;
    if (state.blockRotationOnly) {
        const turn = beat % BLOCK_ROTATION_ONLY_PERIOD === 0;
        if (turn) {
            if (previousColors) {
                for (let i = 0; i < board.length; i++) previousColors[i] = board[i].k;
            }
            rotateConfiguredBlocks(n,board,state,beat === 2 * BLOCK_ROTATION_ONLY_PERIOD,paletteLength);
        }
        state.phase = beat % (2 * BLOCK_ROTATION_ONLY_PERIOD);
        return turn;
    }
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
        if (state.rotation || state.paletteMean) rotateConfiguredBlocks(n,board,state,offset,paletteLength);
        else {
            for (let y = offset; y + 1 < n; y += 2) {
                for (let x = offset; x + 1 < n; x += 2) {
                    const i = y * n + x;
                    rotateClockwise(board[i], board[i + 1], board[i + n + 1], board[i + n]);
                }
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
