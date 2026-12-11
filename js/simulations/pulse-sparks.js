// An excitable eight-neighbor medium. Signals carry emission identities so
// branches of one wave do not collide with themselves. Runtime is explicit.
export const PULSE_INTERVAL = 8;
export const PULSE_LIFETIME = 12;
const REFRACTORY = 4;
const NEIGHBORS = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
const norm = (value, length) => ((value % length) + length) % length;
const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;

export function pulseOrdinals(length) {
    const selected = new Uint8Array(length + 1);
    for (let a = 1, b = 2; a <= length; [a,b] = [b,a+b]) selected[a] = 1;
    for (let value = 2; value <= length; value++) {
        let prime = true;
        for (let divisor = 2; divisor * divisor <= value; divisor++) if (value % divisor === 0) { prime = false; break; }
        if (prime) selected[value] = 1;
    }
    return selected;
}

function emissionPhase(index) {
    const value = Math.imul(index + 1, 0x9e3779b9);
    return ((value ^ (value >>> 16)) >>> 0) % PULSE_INTERVAL;
}

export function createPulseState(n) {
    if (!integer(n,1,327)) throw Error('Invalid pulse board size');
    return {version:1,n,frame:0,offset:0,front:[],cooldown:Array(n*n).fill(0),sparks:[]};
}

export function restorePulseState(value) {
    if (!value || value.version !== 1) throw Error('Invalid pulse runtime');
    const state = createPulseState(value.n), count = value.n * value.n;
    if (!integer(value.frame,0,Math.floor(Number.MAX_SAFE_INTEGER / count)-1) || !integer(value.offset,0,263) ||
        !Array.isArray(value.cooldown) || value.cooldown.length !== count || value.cooldown.some(v=>!integer(v,0,REFRACTORY)) ||
        !Array.isArray(value.front) || value.front.length > count || !Array.isArray(value.sparks) || value.sparks.length > count) throw Error('Invalid pulse runtime');
    const seen = new Set();
    for (const wave of value.front) {
        if (!Array.isArray(wave) || wave.length !== 3 || !integer(wave[0],0,count-1) || !integer(wave[1],0,Number.MAX_SAFE_INTEGER) || !integer(wave[2],1,PULSE_LIFETIME) || seen.has(wave[0])) throw Error('Invalid pulse wave');
        seen.add(wave[0]);
    }
    seen.clear();
    for (const spark of value.sparks) {
        if (!spark || !integer(spark.index,0,count-1) || !integer(spark.rank,0,263) || typeof spark.base !== 'string' || spark.base.length > 64 || typeof spark.flash !== 'string' || spark.flash.length > 64 || seen.has(spark.index)) throw Error('Invalid pulse spark');
        seen.add(spark.index);
    }
    return {...state,frame:value.frame,offset:value.offset,front:value.front.map(w=>w.slice()),cooldown:value.cooldown.slice(),sparks:value.sparks.map(s=>({...s}))};
}

export function runPulseSparksGeneration(n, board, palette, previous) {
    const state = previous?.n === n ? previous : createPulseState(n);
    const length = palette.length;
    if (!length) return {board,state};
    const count = board.length, resolved = new Set();
    const cooldown = state.cooldown.map(value=>Math.max(0,value-1));
    const setColor = (index, rank) => { board[index].k = rank; board[index].v = rank; board[index].prevK = null; };
    // Resolve from the pre-flash pigment, never from the last palette entry.
    // A brush overwrite or gold pin takes ownership away from the pending spark.
    for (const spark of state.sparks) {
        const tile = board[spark.index];
        if (tile.isGold || palette[norm(tile.k,length)] !== spark.flash) continue;
        const currentRank = palette.indexOf(spark.base);
        setColor(spark.index, ((currentRank < 0 ? spark.rank : currentRank) + 1) % length);
        resolved.add(spark.index); cooldown[spark.index] = REFRACTORY;
    }
    const ordinals = pulseOrdinals(length), present = new Set();
    for (const tile of board) if (!tile.isGold) present.add(norm(tile.k,length));
    let offset = norm(state.offset,length);
    // Shift only when no currently present rank can emit; retain the shift.
    if (present.size) for (let attempt=0; attempt<length; attempt++) {
        if ([...present].some(rank=>ordinals[norm(rank-offset,length)+1])) break;
        offset = (offset + 1) % length;
    }
    const incoming = new Float64Array(count).fill(-1), life = new Uint8Array(count), collision = new Uint8Array(count);
    const owners = new Float64Array(count).fill(-1);
    for (const [index,origin] of state.front) if (!board[index].isGold) owners[index] = origin;
    for (const [index,origin,remaining] of state.front) {
        if (board[index].isGold || remaining <= 1) continue;
        const row = Math.floor(index/n), col = index%n;
        for (const [dr,dc] of NEIGHBORS) {
            const nr=row+dr, nc=col+dc;
            if(nr<0||nr>=n||nc<0||nc>=n)continue;
            const target=nr*n+nc;
            if(board[target].isGold||(cooldown[target]&&owners[target]<0)||resolved.has(target))continue;
            if(owners[target]>=0&&owners[target]!==origin)collision[target]=1;
            if(incoming[target] < 0)incoming[target]=origin;
            else if(incoming[target] !== origin)collision[target]=1;
            life[target]=Math.max(life[target],remaining-1);
        }
    }
    const front=[], sparks=[];
    for(let index=0;index<count;index++) {
        if(incoming[index]<0)continue;
        cooldown[index]=REFRACTORY;
        if(collision[index]) {
            const rank=norm(board[index].k,length);
            sparks.push({index,rank,base:palette[rank],flash:palette[length-1]});
            setColor(index,length-1);
        } else front.push([index,incoming[index],life[index]]);
    }
    // Every source emits once per interval. Fixed spatial phases distribute
    // emissions instead of flashing a dense board in synchronized bursts.
    for(let index=0;index<count;index++) {
        if(state.frame % PULSE_INTERVAL !== emissionPhase(index) || board[index].isGold || cooldown[index] || !ordinals[norm(norm(board[index].k,length)-offset,length)+1])continue;
        front.push([index,state.frame*count+index,PULSE_LIFETIME]); cooldown[index]=REFRACTORY;
    }
    return {board,state:{version:1,n,frame:state.frame+1,offset,front,cooldown,sparks}};
}
