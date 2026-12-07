// A finite, seeded growth budget creates a trunk and tapered, asymmetric limbs.
// Tips live in Tree snapshots, so history and recipes keep their exact progress.
export function runTreeGrowth(context, state) {
    const { n, currentBoardState, currentPalette, treeRules } = context;
    const growth = treeRules;
    const leaderGrowth=context.growthStyle==='leader';
    const line = Math.max(0, currentPalette.indexOf(context.treeBrush?.color));
    const rainbow = context.treeBrush?.rainbow === true;
    const random = () => {
        let x = state.random;
        x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
        state.random = x >>> 0;
        return state.random / 0x100000000;
    };
    let board = currentBoardState;
    const stroke = (x, y, width) => {
        const radius = Math.max(.55, width / 2);
        for (let row = Math.max(0, Math.ceil(y-radius)); row <= Math.min(n-1, Math.floor(y+radius)); row++) {
            for (let col = Math.max(0, Math.ceil(x-radius)); col <= Math.min(n-1, Math.floor(x+radius)); col++) {
                if ((col-x)**2 + (row-y)**2 > radius**2 + .25) continue;
                const index = row*n+col;
                if (board[index].isGold) continue;
                const color = rainbow ? Math.floor(random()*currentPalette.length) : line;
                if(context.suppressPaint)continue;
                if(context.onPaint)context.onPaint(index,board[index],color);
                if (board[index].k === color && board[index].v === color) continue;
                if (board === currentBoardState) board = currentBoardState.slice();
                board[index] = { ...board[index], k:color, v:color };
            }
        }
    };
    const seed = state.pendingSeed;
    state.pendingSeed = null;
    if (seed !== null || state.roots === 0) {
        const x = seed === null ? Math.max(0, Math.min(n-1, n*(.45+random()*.1))) : seed%n;
        const y = seed === null ? n-1 : Math.floor(seed/n);
        const index = Math.round(y)*n+Math.round(x);
        if (!board[index].isGold) {
            const segment = Math.max(1, n*.2*(leaderGrowth ? .75+random()*.5 : 1));
            state.tips.push({ x,y,angle:-Math.PI/2+(random()-.5)*.12,age:0,
                width:Math.max(1,n*((context.treeRules?.trunkWidth??4.5)/100)),budget:Math.max(1,n*((context.treeRules?.lengthBudget??160)/100)),segment,remaining:segment,depth:0 });
            if(context.onRoot)state.tips[state.tips.length-1].node=context.onRoot(state.tips[state.tips.length-1]);
            state.roots++;
            stroke(x,y,Math.max(1,n*((context.treeRules?.trunkWidth??4.5)/100)));
        } else state.roots++; // A blocked seed waits for a new painted nucleus.
    }
    const next = [];
    for (const tip of state.tips) {
        const leading=leaderGrowth||(growth.centralLeader===true&&tip.centralLeader===true);
        if (tip.budget < 1 || tip.width < .45) continue;
        const constrain=context.constrainAngle??((tip,angle)=>Math.max(-Math.PI+.12,Math.min(-.12,angle)));
        const angle=constrain(tip,tip.angle+(random()-.5)*.055*growth.curvature/100);
        const x = tip.x+Math.cos(angle)*.8, y = tip.y+Math.sin(angle)*.8;
        const col = Math.round(x), row = Math.round(y);
        if(context.canAdvance?!context.canAdvance(tip,x,y):x<0||y<0||x>n-1||y>n-1||board[row*n+col].isGold)continue;
        // The original growth drew for material slowdown even at 0% influence.
        // Retain that draw so later branch angles and splits use the same sequence.
        random();
        const width = Math.max(.4,tip.width*.997);
        stroke(x,y,width);
        const budget = Math.max(0,tip.budget-.8), remaining = Math.max(0,tip.remaining-.8);
        const limb = {...tip,x,y,angle,width,budget,remaining,age:tip.age+1};
        if(context.onSegment)limb.node=context.onSegment(tip,limb);
        if (!remaining && tip.depth<7 && budget>4 && growth.branchChance>0 &&
            (!context.canBranch || context.canBranch(limb)) &&
            ((!leading&&tip.depth===0) || random()<growth.branchChance/100)) {
            if(leading&&(tip.depth===0||random()>=.12)){
                // Continue the leading axis and spend less material on one
                // lateral shoot. D and opt-in marked renewal leaders use these draws.
                const side=random()<.5?-1:1,share=.16+random()*.12;
                const spacing=Math.max(2,tip.segment*(.6+growth.branchInterval/100));
                const leaderSegment=spacing*(.75+random()*.5);
                next.push({...limb,angle:constrain(limb,angle+(random()-.5)*.12),
                    width:width*Math.sqrt(1-share),budget:budget*(.94+random()*.04),
                    segment:leaderSegment,remaining:leaderSegment});
                if(next.length<48){
                    const sideSegment=spacing*(.7+random()*.6);
                    next.push({...limb,angle:constrain(limb,angle+side*(.4+random()*.45)),
                        width:width*Math.sqrt(share)*.94,budget:budget*(.4+random()*.2),
                        segment:sideSegment,remaining:sideSegment,depth:tip.depth+1,...(tip.centralLeader?{centralLeader:false}:{})});
                }
                continue;
            }
            const share = .42+random()*.16;
            const segment = Math.max(2,tip.segment*(.6+growth.branchInterval/100));
            const spread = .32+random()*.25;
            for (const [side,fraction] of [[-1,share],[1,1-share]]) {
                if (next.length>=48) break;
                next.push({...limb,angle:constrain(limb,angle+side*spread*(.85+random()*.3)),
                    width:width*Math.sqrt(fraction)*.94,budget:budget*(.66+random()*.12),
                    segment,remaining:segment,depth:tip.depth+1});
            }
        } else next.push({...limb,remaining:remaining || Math.max(2,tip.segment*.45)});
    }
    state.tips = next.slice(0,48);
    state.steps++;
    return {nextBoardState:board,nextTreeState:state};
}
