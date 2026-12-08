export const MAX_TREE_LEAF_CLUSTERS=160;
// No growth RNG: attachment, age and a saved seed determine each small cluster.
export function updateTreeLeaves(living,n,density,timingScale=1){
    if(!density||living.clock%8)return;
    const limit=Math.min(MAX_TREE_LEAF_CLUSTERS,Math.max(16,Math.round(n*.45)));
    if(living.leaves.length>=limit)return;
    const parents=new Set(living.nodes.map(node=>node.parent)),attached=new Set(living.leaves.map(leaf=>leaf.node));
    let added=0;
    for(let i=0;i<living.nodes.length&&added<2&&living.leaves.length<limit;i++){
        const node=living.nodes[i];
        if(!node.order||parents.has(i)||attached.has(i)||living.clock-node.born<80/timingScale||node.base>Math.max(.9,n*.008))continue;
        if(node.px<2||node.py<2||node.px>n-3||node.py>n-3)continue;
        const seed=(Math.imul(Math.round(node.x*1024),73856093)^Math.imul(Math.round(node.y*1024),19349663)^Math.imul(node.born+1,83492791))>>>0;
        if(seed%100>=density||living.leaves.some(leaf=>{
            if(leaf.seed%100>=density)return false;const other=living.nodes[leaf.node];return Math.hypot(other.px-node.px,other.py-node.py)<Math.max(3,n*.035);
        }))continue;
        living.leaves.push({node:i,born:living.clock,seed});added++;
    }
}
export function leafPaletteIndex(palette,wood,background){
    const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    const colors=palette.map(rgb),distance=(a,b)=>a.reduce((sum,c,i)=>sum+(c-b[i])**2,0);
    let best=wood,score=-1;
    for(let i=0;i<colors.length;i++){
        const againstWood=distance(colors[i],colors[wood]),againstBackground=distance(colors[i],colors[background]);
        const value=Math.min(againstWood,againstBackground)*2+againstBackground*.15;
        if(value>score||(value===score&&palette[i].toLowerCase()<palette[best].toLowerCase())){score=value;best=i;}
    }
    return best;
}
// Stable RGB order breaks ties independently of the user's palette sorting.
// Zero takes the original path; higher values expand a contrast-ranked pool.
export function leafPaletteChoices(palette,wood,background,variety=0){
    const original=leafPaletteIndex(palette,wood,background);
    if(!variety)return [original];
    const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),colors=palette.map(rgb);
    const distance=(a,b)=>a.reduce((sum,c,i)=>sum+(c-b[i])**2,0),seen=new Set();
    const choices=colors.map((color,index)=>({index,contrast:distance(color,colors[background]),score:Math.min(distance(color,colors[wood]),distance(color,colors[background]))*2+distance(color,colors[background])*.15}))
        .filter(({index,contrast})=>index!==background&&contrast>=900)
        .sort((a,b)=>b.score-a.score||palette[a.index].toLowerCase().localeCompare(palette[b.index].toLowerCase()))
        .filter(({index})=>{const color=palette[index].toLowerCase();if(seen.has(color))return false;seen.add(color);return true;});
    if(!choices.length)return [original];
    return choices.slice(0,Math.max(1,Math.ceil(choices.length*variety/100))).map(choice=>choice.index);
}
export function leafPaletteChoice(choices,seed,side){
    const hash=(Math.imul(seed^(side<0?0x9e3779b9:0x85ebca6b),2246822519)>>>0)/0x100000000;
    return choices[Math.min(choices.length-1,Math.floor(hash*choices.length))];
}
export function treeLeafBackground(board,paletteLength){
    const counts=new Uint32Array(paletteLength);for(const tile of board)counts[Math.max(0,Math.min(paletteLength-1,Math.round(tile.k)))]++;
    let background=0;for(let i=1;i<counts.length;i++)if(counts[i]>counts[background])background=i;
    return background;
}
export function drawTreeLeaves(living,n,palette,board,density,paint,background=treeLeafBackground(board,palette.length),variety=0){
    if(!density)return;
    const inks=new Map();
    for(const leaf of living.leaves){
        if(leaf.seed%100>=density)continue;
        const node=living.nodes[leaf.node],parent=living.nodes[node.parent];
        const growth=Math.max(0,Math.min(1,(living.clock-leaf.born)/120));if(!growth)continue;
        const heading=parent?Math.atan2(node.py-parent.py,node.px-parent.px):-Math.PI/2;
        if(!inks.has(node.ink))inks.set(node.ink,leafPaletteChoices(palette,node.ink,background,variety));
        for(const side of [-1,1]){
            const ink=leafPaletteChoice(inks.get(node.ink),leaf.seed,side);
            const angle=heading+side*(.8+(leaf.seed%19)/100);
            const start={x:node.px+Math.cos(heading)*.4,y:node.py+Math.sin(heading)*.4};
            paintTreeLeaf(n,start,angle,leaf.seed,growth,(x,y)=>paint(x,y,ink));
        }
    }
}

// The same pointed pixel shape is used while attached and while tumbling.
export function paintTreeLeaf(n,start,angle,seed,growth,paint,scale=1){
    const c=Math.cos(angle),s=Math.sin(angle);
    const {length,width}=treeLeafDimensions(n,seed,growth,scale);
    const center={x:start.x+c*length*.55,y:start.y+s*length*.55},radius=length+width;
    for(let y=Math.max(0,Math.floor(center.y-radius));y<=Math.min(n-1,Math.ceil(center.y+radius));y++)
        for(let x=Math.max(0,Math.floor(center.x-radius));x<=Math.min(n-1,Math.ceil(center.x+radius));x++){
            const dx=x-start.x,dy=y-start.y,u=dx*c+dy*s,v=-dx*s+dy*c;
            if(u<.2||u>length||Math.abs(v)>Math.max(.45,Math.sin(Math.PI*u/length)*width))continue;
            paint(x,y,u,v);
        }
}

export function treeLeafDimensions(n,seed,growth=1,scale=1){
    const length=Math.max(1,Math.max(2.2,n*.016)*(.85+(seed%31)/100)*growth*scale);
    return {length,width:Math.max(.55,length*.32)};
}
