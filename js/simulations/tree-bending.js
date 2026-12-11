import {treeAgingTorque,treeRetirementOpacity,resetTreeAgingProbe} from './tree-aging.js';
const clampBend=value=>Math.max(-1.5,Math.min(1.5,value));
// The moving wood owns only pixels it painted. Restoring that underlay avoids
// trails without erasing existing artwork or a user's later brush strokes.
export function createTreeLayer(context,living){
    const {n,currentPalette}=context;
    const previous=living.palette??currentPalette;
    const remap=k=>{const at=currentPalette.indexOf(previous[k]);return at<0?Math.min(k,currentPalette.length-1):at;};
    const changed=previous.length!==currentPalette.length||previous.some((c,i)=>c!==currentPalette[i]);
    if(changed){
        for(const entry of living.owned)for(const i of [1,2,3,4])entry[i]=remap(entry[i]);
        for(const node of living.nodes)node.ink=remap(node.ink);
        if(living.version>=10)for(const leaf of living.fallingLeaves)leaf.ink=remap(leaf.ink);
        if(living.version>=11)for(const leaf of living.groundLeaves)leaf.ink=remap(leaf.ink);
        if(living.version>=14)for(const fruit of living.fallenFruits)fruit.ink=remap(fruit.ink);
    }
    living.palette=[...currentPalette];
    const owned=new Map(living.owned.map(entry=>[entry[0],entry]));
    const pinned=new Set(living.pinned);
    let board=context.currentBoardState;
    const write=(at,k,v)=>{
        if(board[at].k===k&&board[at].v===v)return;
        if(board===context.currentBoardState)board=board.slice();
        board[at]={...board[at],k,v,prevK:null};
    };
    const capture=(at,tile,color)=>{
        if(pinned.has(at))return;
        if(!owned.has(at)&&!(tile.k===color&&tile.v===color))owned.set(at,[at,tile.k,tile.v,color,color]);
        else if(owned.has(at)){const entry=owned.get(at);entry[3]=entry[4]=color;}
    };
    return {
        capture,
        erase(){
            for(const [at,entry] of owned){
                const tile=board[at];
                if(pinned.has(at)||tile.isGold||tile.k!==entry[3]||tile.v!==entry[4]){pinned.add(at);continue;}
                write(at,entry[1],entry[2]);
            }
            owned.clear();return board;
        },
        render(decorate){
            const wood=decorate?new Set():null;
            const paint=(x,y,width,ink,opacity=1)=>{
                const radius=Math.max(.55,width/2);
                for(let row=Math.max(0,Math.ceil(y-radius));row<=Math.min(n-1,Math.floor(y+radius));row++)
                    for(let col=Math.max(0,Math.ceil(x-radius));col<=Math.min(n-1,Math.floor(x+radius));col++){
                        const at=row*n+col;
                        if((col-x)**2+(row-y)**2>radius**2+.25||board[at].isGold||pinned.has(at))continue;
                        if(opacity<1&&((Math.imul(at+1,2654435761)>>>0)/0x100000000)>=opacity)continue;
                        wood?.add(at);capture(at,board[at],ink);write(at,ink,ink);
                    }
            };
            for(const node of living.nodes){
                const parent=living.nodes[node.parent];
                const distance=parent?Math.hypot(node.px-parent.px,node.py-parent.py):0;
                const samples=Math.max(1,Math.ceil(distance/.8));
                for(let i=1;i<=samples;i++){
                    const t=i/samples;
                    paint(parent?parent.px+(node.px-parent.px)*t:node.px,parent?parent.py+(node.py-parent.py)*t:node.py,
                        parent?parent.width+(node.width-parent.width)*t:node.width,node.ink,treeRetirementOpacity(node));
                }
            }
            if(decorate)decorate((x,y,ink)=>{
                const at=y*n+x;
                if(x<0||y<0||x>=n||y>=n||wood.has(at)||board[at].isGold||pinned.has(at))return;
                capture(at,board[at],ink);write(at,ink,ink);
            },board);
            return board;
        },
        finish(){living.owned=[...owned.values()];living.pinned=[...pinned];}
    };
}

export function bendTree(living,n,strength,delay=240){
    const nodes=living.nodes,loads=nodes.map(()=>0),originalLoads=nodes.map(()=>0);
    // Aging must not rotate a fork safely while pushing its descendants out.
    // Keep old display-space subtree bounds only for the opt-in runtime.
    const bounds=living.aging?.started?nodes.map(node=>({x:node.px,y:node.py,left:node.px-node.width/2,right:node.px+node.width/2,top:node.py-node.width/2,bottom:node.py+node.width/2})):null;
    for(let i=nodes.length-1;i>=0;i--){
        const node=nodes[i],parent=nodes[node.parent];
        if(parent){
            const length=Math.hypot(node.x-parent.x,node.y-parent.y);
            loads[i]+=length*node.width**2;loads[node.parent]+=loads[i];
            // The foundation is the supported baseline. Thickening and new
            // descendants add weight; elapsed time alone adds none.
            originalLoads[i]+=node.born===0?length*node.base**2:0;
            originalLoads[node.parent]+=originalLoads[i];
            if(bounds){const a=bounds[node.parent],b=bounds[i];a.left=Math.min(a.left,b.left);a.right=Math.max(a.right,b.right);a.top=Math.min(a.top,b.top);a.bottom=Math.max(a.bottom,b.bottom);}
        }
    }
    for(let i=0;i<nodes.length;i++){
        const node=nodes[i],parent=nodes[node.parent];
        if(!parent||node.order===0){node.bend=0;node.px=node.x;node.py=node.y;continue;}
        const dx=node.x-parent.x,dy=node.y-parent.y,length=Math.hypot(dx,dy);
        const elapsed=living.clock-node.born;
        const age=living.version>=4?Math.max(0,Math.min(1,(elapsed-delay)/240)):Math.min(1,elapsed/100);
        const maturity=age*age*(3-2*age);
        const addedLoad=living.version>=4?Math.max(0,Math.min(1,
            (loads[i]-originalLoads[i])/Math.max(1,originalLoads[i]*.5))):1;
        const flex=1/(1+(node.width/Math.max(1,n*.018))**3);
        const load=Math.min(2,Math.sqrt(loads[i]+1)/Math.max(1,n*.12));
        const heading=Math.atan2(dy,dx)+parent.bend;
        const torque=.065*(strength/100)*flex*load*Math.cos(heading)*length*(living.version>=4?maturity*addedLoad:age);
        let ageTorque=strength>0?treeAgingTorque(node,parent,heading):0;
        if(ageTorque&&bounds){
            const box=bounds[i],pivot=bounds[node.parent];
            const fits=extra=>{
                const delta=(clampBend(parent.bend+torque+extra)-node.bend)*.12,c=Math.cos(delta),s=Math.sin(delta);
                for(const x of [box.left,box.right])for(const y of [box.top,box.bottom]){
                    const px=parent.px+(x-pivot.x)*c-(y-pivot.y)*s,py=parent.py+(x-pivot.x)*s+(y-pivot.y)*c;
                    if(px<Math.min(0,box.left)-1e-6||px>Math.max(n-1,box.right)+1e-6||py<Math.min(0,box.top)-1e-6||py>Math.max(n-1,box.bottom)+1e-6)return false;
                }
                return true;
            };
            let attempts=0;
            while(ageTorque&&!fits(ageTorque))ageTorque=++attempts===7?0:ageTorque*.5;
        }
        const target=clampBend(parent.bend+torque+ageTorque);
        node.bend+=(target-node.bend)*.12;
        const c=Math.cos(node.bend),s=Math.sin(node.bend);
        node.px=parent.px+dx*c-dy*s;node.py=parent.py+dx*s+dy*c;
    }
}

// Retain forks, roots, and active growth tips; coarsen only straight-through
// chains when necessary so new branches still have room in bounded snapshots.
export function compactTree(living,tips){
    if(living.nodes.length<8192-48)return;
    const children=new Uint16Array(living.nodes.length),active=new Set([...tips.map(t=>t.node),...(living.version>=6?living.budSites.map(site=>site.node):[]),...(living.version>=9?living.leaves.map(leaf=>leaf.node):[])]);
    for(const node of living.nodes)if(node.parent>=0)children[node.parent]++;
    const map=[],nodes=[];
    living.nodes.forEach((node,i)=>{
        const parent=living.nodes[node.parent];
        if(i%2&&parent&&children[i]===1&&!node.agingFork&&!active.has(i)&&node.order===parent.order){map[i]=map[node.parent];return;}
        map[i]=nodes.length;nodes.push({...node,parent:node.parent<0?-1:map[node.parent],root:map[node.root]??nodes.length});
    });
    for(const tip of tips)if(tip.node>=0)tip.node=map[tip.node];
    if(living.version>=6)for(const site of living.budSites)site.node=map[site.node];
    if(living.version>=9)for(const leaf of living.leaves)leaf.node=map[leaf.node];
    if(living.version>=14)for(const fruit of living.fruits)fruit.node=map[fruit.node];
    living.nodes=nodes;
    resetTreeAgingProbe(living);
}
