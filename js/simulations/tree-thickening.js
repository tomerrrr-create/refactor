// F alone: bounded proportional maturation preserves the original taper.
// A reverse pass lets mature daughter limbs contribute to their support.
// Targets are transient: the recorded geometry is sufficient for exact replay.
export function balancedTreeWidths(living,n,strength){
    const {nodes,clock}=living,targets=new Float64Array(nodes.length),areas=new Float64Array(nodes.length);
    for(let i=nodes.length-1;i>=0;i--){
        const node=nodes[i],root=nodes[node.root],age=Math.max(0,clock-node.born);
        const maturity=n*.018*(Math.sqrt(1+age*strength/2500)-1);
        const factor=1+.9*(1-Math.exp(-maturity/Math.max(.1,root.base*.9)));
        const limit=Math.max(node.base,Math.min(64,Math.max(root.base,n*.095),node.base*2.2));
        targets[i]=Math.min(limit,Math.max(node.base*factor,Math.sqrt(areas[i])));
        if(node.parent>=0)areas[node.parent]+=targets[i]**2;
    }
    return targets;
}
