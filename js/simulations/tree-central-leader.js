// Opt-in renewal only. Selection is deterministic and consumes no growth RNG.
export function chooseCentralLeader(living,n,space,tips,rules){
    const {nodes,clock}=living;
    const forks=new Map();
    for(const node of nodes){const p=nodes[node.parent];if(node.order>0&&p?.order===0&&!forks.has(node.root))forks.set(node.root,p);}
    const blockedRoots=new Set(tips.filter(t=>t.centralLeader).map(t=>nodes[t.node]?.root));
    for(const site of living.budSites)if(site.centralLeader&&clock-site.born<600)blockedRoots.add(nodes[site.node]?.root);
    const centers=new Map();for(const [root,fork]of forks){
        if(blockedRoots.has(root))continue;
        for(const height of [.26,.18,.34]){
            const center={x:fork.px,y:Math.max(n*.07,fork.py-n*height)};
            if(space.density(center,Math.max(3,n*.065))<=.3){centers.set(root,center);break;}
        }
    }
    if(!centers.size)return null;
    const start=(Math.imul(clock+1,2654435761)>>>0)%nodes.length;
    let best=null;
    for(let attempt=0;attempt<Math.min(256,nodes.length);attempt++){
        const nodeIndex=(start+attempt)%nodes.length,node=nodes[nodeIndex],target=centers.get(node.root),fork=forks.get(node.root);
        if(!target||node.order<1||clock-node.born<80||node.width<.75||node.py<target.y+2||node.py>fork.py+n*.025||Math.abs(node.px-target.x)>n*.25)continue;
        const position={x:node.px,y:node.py};
        if(living.budSites.some(site=>{const p=nodes[site.node];return Math.hypot(p.px-position.x,p.py-position.y)<Math.max(3,n*.045);})||tips.some(t=>{const p=nodes[t.node];return p&&Math.hypot(p.px-position.x,p.py-position.y)<Math.max(2,n*.035);}))continue;
        const desired=Math.atan2(target.y-position.y,target.x-position.x),width=Math.max(.65,Math.min(node.width*.45,nodes[node.root].base*.22));
        const limit=Math.max(5,Math.min(n*.24,n*.2*Math.sqrt(rules.lengthBudget/160)));
        for(const offset of [0,-.15,.15]){
            const worldAngle=Math.max(-Math.PI+.2,Math.min(-.2,desired+offset));
            if(Math.sin(worldAngle)>-.55)continue;
            const path=space.corridor(position,worldAngle,limit,width);
            if(path.open<Math.max(4,n*.045))continue;
            const budget=Math.min(limit,path.distance-.8),end={x:position.x+Math.cos(worldAngle)*budget,y:position.y+Math.sin(worldAngle)*budget};
            const gain=Math.abs(position.x-target.x)-Math.abs(end.x-target.x);
            if(gain< -n*.025||end.y>position.y-n*.05)continue;
            const score=path.open+gain*1.5-Math.abs(offset)*4-Math.abs(position.y-fork.py)*.08;
            if(!best||score>best.score)best={nodeIndex,worldAngle,width,budget,segment:Math.max(3,budget*.6),score};
        }
    }
    return best;
}
