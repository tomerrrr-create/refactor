// Transient display-space index. Only E uses it; snapshots retain the tree,
// and this index is rebuilt from its current pose whenever growth needs it.
export function createTreeSpace(living,n,board){
    const cell=Math.max(3,n*.025),buckets=new Map(),segments=[];
    const padding=Math.max(2,...living.nodes.map(node=>node.base*.11+.5));
    const key=(x,y)=>Math.floor(x/cell)+','+Math.floor(y/cell);
    for(const node of living.nodes){
        const parent=living.nodes[node.parent]??node;
        const segment={ax:parent.px,ay:parent.py,bx:node.px,by:node.py,r:Math.max(.55,parent.width/2,node.width/2)};
        const id=segments.push(segment)-1;
        for(let y=Math.max(0,Math.floor((Math.min(segment.ay,segment.by)-segment.r-padding)/cell));y<=Math.min(Math.floor(n/cell),Math.floor((Math.max(segment.ay,segment.by)+segment.r+padding)/cell));y++)
            for(let x=Math.max(0,Math.floor((Math.min(segment.ax,segment.bx)-segment.r-padding)/cell));x<=Math.min(Math.floor(n/cell),Math.floor((Math.max(segment.ax,segment.bx)+segment.r+padding)/cell));x++){
                const k=x+','+y;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(id);
            }
    }
    const distance=(p,s)=>{
        const dx=s.bx-s.ax,dy=s.by-s.ay,length=dx*dx+dy*dy;
        const t=length?Math.max(0,Math.min(1,((p.x-s.ax)*dx+(p.y-s.ay)*dy)/length)):0;
        return Math.hypot(p.x-s.ax-t*dx,p.y-s.ay-t*dy);
    };
    const nearby=p=>(buckets.get(key(p.x,p.y))??[]).map(i=>segments[i]);
    const occupied=p=>nearby(p).some(s=>distance(p,s)<=s.r+.4);
    const allowed=(from,to,width)=>{
        const radius=Math.max(.55,width/2);
        if(to.x<radius||to.y<radius||to.x>n-1-radius||to.y>n-1-radius)return false;
        for(let y=Math.max(0,Math.floor(to.y-radius));y<=Math.min(n-1,Math.ceil(to.y+radius));y++)
            for(let x=Math.max(0,Math.floor(to.x-radius));x<=Math.min(n-1,Math.ceil(to.x+radius));x++)
                if(board[y*n+x].isGold&&Math.hypot(x-to.x,y-to.y)<=radius+.7)return false;
        // Permit a shoot to emerge from its supporting wood and to continue
        // from its own tip. Once outside wood, it cannot cross back into it.
        return !nearby(to).some(s=>distance(to,s)<=s.r+radius+.4&&distance(from,s)>s.r+radius+.4);
    };
    return {
        allowed,
        density(center,radius){
            let occupiedSamples=0,count=0;
            for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
                if(x*x+y*y>4)continue;const p={x:center.x+x*radius/2,y:center.y+y*radius/2};
                count++;if(p.x<0||p.y<0||p.x>=n||p.y>=n||occupied(p))occupiedSamples++;
            }
            return occupiedSamples/count;
        },
        corridor(start,angle,limit,width){
            let previous=start,distance=0,open=0;
            for(let step=.8;step<=limit;step+=.8){
                const next={x:start.x+Math.cos(angle)*step,y:start.y+Math.sin(angle)*step};
                if(!allowed(previous,next,width))break;
                distance=step;if(!occupied(next))open+=.8;previous=next;
            }
            return {distance,open};
        }
    };
}
