import {runTreeGrowth} from './tree-growth.js';
export const MAX_TREE_NODES=8192;
export function restoreLivingTree(value,n){
    if(!value||value.version!==1||!['foundation','renewal'].includes(value.phase)||
       !Number.isSafeInteger(value.clock)||value.clock<0||!Number.isSafeInteger(value.thickenCursor)||value.thickenCursor<0||
       !Array.isArray(value.nodes)||value.nodes.length>MAX_TREE_NODES||value.nodes.some((v,i)=>
         ![v.x,v.y,v.width,v.base].every(Number.isFinite)||v.x<0||v.y<0||v.x>=n||v.y>=n||v.width<=0||v.width>64||v.base<=0||v.base>64||
         !Number.isInteger(v.parent)||v.parent< -1||v.parent>=i))throw Error('Invalid living Tree structure');
    return {...value,nodes:value.nodes.map(node=>({...node}))};
}
export function runLivingTreeGrowth(context,state){
    const {n,treeRules:rules,currentPalette,treeBrush}=context;
    const living=state.living??{version:1,phase:'foundation',clock:0,thickenCursor:0,nodes:[]};
    state.living=living;
    const append=(tip,parent=-1)=>{
        if(living.nodes.length===MAX_TREE_NODES)return parent;
        const id=living.nodes.length;living.nodes.push({x:tip.x,y:tip.y,width:tip.width,base:tip.width,parent});return id;
    };
    const traced={...context,onRoot:tip=>append(tip),onSegment:(before,after)=>append(after,before.node??-1)};
    if(living.phase==='foundation'){
        const result=runTreeGrowth(traced,state);
        if(!state.tips.length&&state.roots>0)living.phase='renewal';
        return result;
    }
    living.clock++;
    const random=()=>{let x=state.random;x^=x<<13;x^=x>>>17;x^=x<<5;state.random=x>>>0;return state.random/0x100000000;};
    // Renew buds along retained branches, including when every old tip stopped.
    const interval=Math.max(10,Math.round(60-rules.renewal*.5));
    if(rules.renewal>0&&living.clock%interval===0&&state.tips.length<32){
        for(let attempt=0;attempt<12&&living.nodes.length;attempt++){
            const nodeIndex=Math.floor(random()*living.nodes.length),node=living.nodes[nodeIndex];
            if(node.y<2||node.x<1||node.x>n-2||context.currentBoardState[Math.round(node.y)*n+Math.round(node.x)].isGold)continue;
            const parent=living.nodes[node.parent],heading=parent?Math.atan2(node.y-parent.y,node.x-parent.x):-Math.PI/2;
            const angle=Math.max(-Math.PI+.12,Math.min(-.12,heading+(random()<.5?-1:1)*(.45+random()*.6)));
            const segment=Math.max(2,n*(.035+.04*rules.branchInterval/40));
            state.tips.push({x:node.x,y:node.y,angle,age:0,node:nodeIndex,width:Math.max(.65,node.width*.6),
                budget:Math.max(5,n*(.12+random()*.12)*Math.sqrt(rules.lengthBudget/160)),segment,remaining:segment,depth:0});
            break;
        }
    }
    const result=runTreeGrowth(traced,state);
    let board=result.nextBoardState;
    // Thicken only after the original silhouette is complete. This leaves the
    // entire foundation, including its random sequence, identical to Classic.
    if(rules.thickening>0&&living.nodes.length){
        const line=Math.max(0,currentPalette.indexOf(treeBrush.color));
        for(let i=0;i<Math.min(32,living.nodes.length);i++){
            const node=living.nodes[living.thickenCursor++%living.nodes.length];
            const target=Math.min(64,node.base*(1+.9*rules.thickening/100));
            const width=Math.min(target,node.width+.035+.1*rules.thickening/100);
            if(width<=node.width)continue;
            node.width=width;
            const radius=Math.max(.55,width/2);
            for(let y=Math.max(0,Math.ceil(node.y-radius));y<=Math.min(n-1,Math.floor(node.y+radius));y++)
                for(let x=Math.max(0,Math.ceil(node.x-radius));x<=Math.min(n-1,Math.floor(node.x+radius));x++){
                    const at=y*n+x;if((x-node.x)**2+(y-node.y)**2>radius**2+.25||board[at].isGold)continue;
                    const color=treeBrush.rainbow?Math.floor(random()*currentPalette.length):line;
                    if(board[at].k===color&&board[at].v===color)continue;
                    if(board===context.currentBoardState||board===result.nextBoardState)board=board.slice();
                    board[at]={...board[at],k:color,v:color};
                }
        }
    }
    return {...result,nextBoardState:board};
}
