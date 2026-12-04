// A finite, seeded growth budget creates a trunk and tapered, asymmetric limbs.
// Tips live in the existing Cracks snapshots, so history and recipes keep them.
export function runTreeCracksGeneration(context, state) {
    const { n, currentBoardState, currentPalette, contourRules } = context;
    const growth = contourRules.growth;
    const line = Math.max(0, currentPalette.indexOf(context.cracksBrush?.color));
    const rainbow = context.cracksBrush?.rainbow === true;
    const random = () => {
        let x = state.random;
        x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
        state.random = x >>> 0;
        return state.random / 0x100000000;
    };
    let board = currentBoardState;
    const resistance = index => {
        const material = contourRules.material;
        // A growing limb may overlap its own thick stroke.
        if (!material?.enabled || !material.strength || board[index].k === line) return 0;
        return (1 - board[index].k / Math.max(1, currentPalette.length - 1)) * material.strength / 100;
    };
    const stroke = (x, y, width) => {
        const radius = Math.max(.55, width / 2);
        for (let row = Math.max(0, Math.ceil(y-radius)); row <= Math.min(n-1, Math.floor(y+radius)); row++) {
            for (let col = Math.max(0, Math.ceil(x-radius)); col <= Math.min(n-1, Math.floor(x+radius)); col++) {
                if ((col-x)**2 + (row-y)**2 > radius**2 + .25) continue;
                const index = row*n+col;
                if (board[index].isGold || resistance(index) >= .5) continue;
                const color = rainbow ? Math.floor(random()*currentPalette.length) : line;
                if (board[index].k === color && board[index].v === color) continue;
                if (board === currentBoardState) board = currentBoardState.slice();
                board[index] = { ...board[index], k:color, v:color };
            }
        }
    };
    // An area change can arrive from an older snapshot. Never reinterpret a
    // fracture tip as a limb with a missing growth budget.
    if (state.tips.some(tip => tip.width === undefined)) {
        state.tips = []; state.roots = 0;
    }
    const seed = state.pendingSeed;
    state.pendingSeed = null;
    if (seed !== null || state.roots === 0) {
        const x = seed === null ? Math.max(0, Math.min(n-1, n*(.45+random()*.1))) : seed%n;
        const y = seed === null ? n-1 : Math.floor(seed/n);
        const index = Math.round(y)*n+Math.round(x);
        if (!board[index].isGold && resistance(index) < .5) {
            const segment = Math.max(1, n*.2);
            state.tips.push({ x,y,angle:-Math.PI/2+(random()-.5)*.12,age:0,
                width:Math.max(1,n*.045),budget:Math.max(1,n*1.6),segment,remaining:segment,depth:0 });
            state.roots++;
            stroke(x,y,Math.max(1,n*.045));
        } else state.roots++; // A blocked seed waits for a new painted nucleus.
    }
    const next = [];
    for (const tip of state.tips) {
        if (tip.budget < 1 || tip.width < .45) continue;
        const angle = Math.max(-Math.PI+.12, Math.min(-.12,
            tip.angle+(random()-.5)*.055*growth.curvature/100));
        const x = tip.x+Math.cos(angle)*.8, y = tip.y+Math.sin(angle)*.8;
        const col = Math.round(x), row = Math.round(y);
        if (x<0 || y<0 || x>n-1 || y>n-1 || board[row*n+col].isGold || resistance(row*n+col)>=.5) continue;
        if (random() < resistance(row*n+col)*.8) { next.push(tip); continue; }
        const width = Math.max(.4,tip.width*.997);
        stroke(x,y,width);
        const budget = Math.max(0,tip.budget-.8), remaining = Math.max(0,tip.remaining-.8);
        const limb = {...tip,x,y,angle,width,budget,remaining,age:tip.age+1};
        if (!remaining && tip.depth<7 && budget>4 && growth.branchChance>0 &&
            (tip.depth===0 || random()<growth.branchChance/100)) {
            const share = .42+random()*.16;
            const segment = Math.max(2,tip.segment*(.6+growth.branchInterval/100));
            const spread = .32+random()*.25;
            for (const [side,fraction] of [[-1,share],[1,1-share]]) {
                if (next.length>=48) break;
                next.push({...limb,angle:Math.max(-Math.PI+.12,Math.min(-.12,angle+side*spread*(.85+random()*.3))),
                    width:width*Math.sqrt(fraction)*.94,budget:budget*(.66+random()*.12),
                    segment,remaining:segment,depth:tip.depth+1});
            }
        } else next.push({...limb,remaining:remaining || Math.max(2,tip.segment*.45)});
    }
    state.tips = next.slice(0,48);
    state.steps++;
    return {nextBoardState:board,nextCracksState:state};
}
