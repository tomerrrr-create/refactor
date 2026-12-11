import {treeRetirementOpacity} from './tree-aging.js';
import {treeLifeAge,advanceTreeLifeAge,validateTreeLifeAge} from './tree-season-time.js';
import {canopyAnchor,canopyHash} from './tree-canopy.js';
import {leafPaletteChoices} from './tree-leaves.js';
import {darkGroundLeafInk} from './tree-leaf-ground.js';
export const MAX_TREE_FRUITS=96,MAX_FALLEN_TREE_FRUITS=128;
export function treeFruitCycle(fruit){
    const bloom=170+fruit.seed%111,grow=bloom+260+(fruit.seed>>>7)%181,drop=grow+340+(fruit.seed>>>14)%241,period=drop+360+(fruit.seed>>>21)%321,age=fruit.age;
    return {bloom,grow,drop,period,phase:age<bloom?'flower':age<grow?'growing':age<drop?'ripe':'rest',progress:age<bloom?age/bloom:age<grow?(age-bloom)/(grow-bloom):age<drop?(age-grow)/(drop-grow):0};
}
export function treeFruitAnchor(living,fruit,n){
    const a=canopyAnchor(living,fruit.node),side=fruit.seed&1?1:-1;
    return {x:a.x+side*Math.max(2,n*.022),y:a.y+Math.max(2,n*.018),wood:a.node.ink};
}
const paletteCache=new Map();
function fruitColors(palette,wood,background,seed,styles){
    if(styles.has(wood)){const p=styles.get(wood);return {green:p.green,ripe:p.ripe[canopyHash(seed)%p.ripe.length],petal:p.petals[canopyHash(seed^0xa3)%p.petals.length],center:p.center};}
    const key=palette.join(',')+'/'+wood+'/'+background;
    if(!paletteCache.has(key)){
        const colors=palette.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))),pool=leafPaletteChoices(palette,wood,background,100);
        const near=target=>[...pool].sort((a,b)=>colors[a].reduce((s,c,j)=>s+(c-target[j])**2,0)-colors[b].reduce((s,c,j)=>s+(c-target[j])**2,0)||palette[a].toLowerCase().localeCompare(palette[b].toLowerCase()));
        const ripe=[...pool].sort((a,b)=>{const score=i=>{const [r,g,b]=colors[i];return (r-b)*1.3+(r-g)*.6+Math.max(r,g,b)*.3;};return score(b)-score(a)||palette[a].toLowerCase().localeCompare(palette[b].toLowerCase());}).slice(0,8);
        if(paletteCache.size>=8)paletteCache.delete(paletteCache.keys().next().value);
        paletteCache.set(key,{green:near([80,170,70])[0],ripe,petals:near([250,190,225]).slice(0,5),center:near([255,210,80])[0]});
    }
    const p=paletteCache.get(key);styles.set(wood,p);return {green:p.green,ripe:p.ripe[canopyHash(seed)%p.ripe.length],petal:p.petals[canopyHash(seed^0xa3)%p.petals.length],center:p.center};
}
const radius=(n,seed)=>Math.max(1.2,n*.014)*(.85+(seed%31)/100);
export function fallenTreeFruitPose(fruit,n,clock){
    if(fruit.landedAt!==undefined)return {x:fruit.x,y:fruit.y};
    const age=treeLifeAge(fruit,clock),drift=((fruit.seed%101)/100-.5)*Math.max(.025,n*.0005);
    return {x:fruit.x+age*drift,y:fruit.y+age*.12+age*age*.025};
}
export function updateTreeOrchard(living,n,rules,palette,background,season){
    const styles=new Map(),timingScale=season?.timingScale??1;
    for(const fruit of living.fallenFruits)advanceTreeLifeAge(fruit,living.clock,timingScale,fruit.landedAt??fruit.born);
    living.fallenFruits=living.fallenFruits.filter(fruit=>fruit.landedAt===undefined||treeLifeAge(fruit,living.clock,fruit.landedAt)<1000+fruit.seed%601);
    for(const fruit of living.fallenFruits){
        if(fruit.landedAt!==undefined)continue;
        const pose=fallenTreeFruitPose(fruit,n,living.clock),r=radius(n,fruit.seed);
        if(pose.y+r>=n-1){fruit.x=Math.max(r,Math.min(n-1-r,pose.x));fruit.y=Math.max(0,n-1-r);fruit.landedAt=living.clock;if(fruit.seasonAge!==undefined)fruit.seasonAge=0;}
    }
    for(const fruit of living.fruits){
        const cycle=treeFruitCycle(fruit);
        const rates=season?({spring:{flower:1,growing:.9,ripe:.3,rest:4},summer:{flower:1,growing:1.3,ripe:.45,rest:.12},autumn:{flower:3,growing:2,ripe:2.5,rest:.02},winter:{flower:4,growing:3,ripe:3,rest:0}})[season.name]:null;
        let next=fruit.age+(rates?.[cycle.phase]??1)*timingScale;
        const autumnReady=season?.name==='autumn'&&living.seasonClock%living.seasonLength>(fruit.seed%100)/100*living.seasonLength*.22;
        if(season&&fruit.age<cycle.drop&&next>=cycle.drop&&!autumnReady&&season.name!=='winter')next=cycle.drop-.001;
        if(fruit.age<cycle.drop&&next>=cycle.drop&&fruit.seed%100<rules.fruitDensity){
            const pose=treeFruitAnchor(living,fruit,n);
            if(pose.x>=0&&pose.x<n&&pose.y>=0&&pose.y<n){const ink=fruitColors(palette,pose.wood,background,fruit.seed,styles).ripe;living.fallenFruits.push({x:pose.x,y:pose.y,born:living.clock,...(timingScale!==1?{seasonAge:0}:{}),seed:fruit.seed,ink});}
        }
        if(next>=cycle.period){next%=cycle.period;fruit.cycle++;}fruit.age=next;
    }
    if(living.fallenFruits.length>MAX_FALLEN_TREE_FRUITS)living.fallenFruits=living.fallenFruits.slice(-MAX_FALLEN_TREE_FRUITS);
    if(living.clock%12||(!rules.flowerDensity&&!rules.fruitDensity)||season?.name==='winter')return;
    const limit=Math.min(MAX_TREE_FRUITS,Math.max(12,Math.round(n*.36))),attached=new Set(living.fruits.map(v=>v.node));
    for(const leaf of living.leaves){
        if(living.fruits.length>=limit)break;
        if(living.nodes[leaf.node].retirement!==undefined||attached.has(leaf.node)||treeLifeAge(leaf,living.clock)<200)continue;
        const seed=canopyHash(leaf.seed^0x83d2),candidate={node:leaf.node,seed},pose=treeFruitAnchor(living,candidate,n),margin=radius(n,seed)+1;
        if(pose.x<margin||pose.x>n-1-margin||pose.y<margin||pose.y>n-1-margin||living.fruits.some(other=>{const p=treeFruitAnchor(living,other,n);return Math.hypot(p.x-pose.x,p.y-pose.y)<Math.max(3,n*.055);}))continue;
        living.fruits.push({...candidate,born:living.clock,age:0,cycle:0});attached.add(leaf.node);
    }
}
function disc(n,x,y,r,paint){
    for(let row=Math.max(0,Math.floor(y-r));row<=Math.min(n-1,Math.ceil(y+r));row++)for(let col=Math.max(0,Math.floor(x-r));col<=Math.min(n-1,Math.ceil(x+r));col++)if((col-x)**2+(row-y)**2<=r*r+.2)paint(col,row);
}
export function drawTreeOrchard(living,n,rules,palette,background,paint){
    const styles=new Map();
    for(const fruit of living.fallenFruits){
        if(fruit.seed%100>=rules.fruitDensity)continue;
        const pose=fallenTreeFruitPose(fruit,n,living.clock),r=radius(n,fruit.seed),age=fruit.landedAt===undefined?0:treeLifeAge(fruit,living.clock,fruit.landedAt),life=1000+fruit.seed%601;
        const dark=age?darkGroundLeafInk(palette,fruit.ink,background,100):fruit.ink,fade=Math.max(0,(age-(life-250))/250);
        disc(n,pose.x,pose.y,r,(x,y)=>{const rank=canopyHash(fruit.seed^Math.imul(x,73856093)^Math.imul(y,19349663))/0x100000000;if(rank<fade)return;paint(x,y,rank<Math.max(0,(age-120)/600)?dark:fruit.ink);});
    }
    for(const fruit of living.fruits){
        const cycle=treeFruitCycle(fruit);if(cycle.phase==='rest')continue;
        if((fruit.seed>>>8)%100>=100*treeRetirementOpacity(living.nodes[fruit.node]))continue;
        const pose=treeFruitAnchor(living,fruit,n),inks=fruitColors(palette,pose.wood,background,fruit.seed,styles),r=radius(n,fruit.seed);
        if(cycle.phase==='flower'){
            if(fruit.seed%100>=rules.flowerDensity)continue;
            const size=r*Math.min(1,cycle.progress*4);
            for(let petal=0;petal<5;petal++){const angle=petal*Math.PI*2/5;disc(n,pose.x+Math.cos(angle)*size*.7,pose.y+Math.sin(angle)*size*.7,Math.max(.4,size*.48),(x,y)=>paint(x,y,inks.petal));}
            if(size>.5)disc(n,pose.x,pose.y,Math.max(.45,size*.3),(x,y)=>paint(x,y,inks.center));
        }else{
            if(fruit.seed%100>=rules.fruitDensity)continue;
            const size=r*(cycle.phase==='growing'?.2+cycle.progress*.8:1),ripeness=cycle.phase==='ripe'?cycle.progress:0;
            for(let stem=1;stem<=Math.max(1,Math.round(n*.008));stem++){const x=Math.round(pose.x),y=Math.round(pose.y-size-stem);if(x>=0&&x<n&&y>=0&&y<n)paint(x,y,pose.wood);}
            disc(n,pose.x,pose.y,size,(x,y)=>paint(x,y,canopyHash(fruit.seed^Math.imul(x,73856093)^Math.imul(y,19349663))/0x100000000<ripeness?inks.ripe:inks.green));
        }
    }
}
export function validateTreeOrchard(living,n){
    const seed=v=>Number.isInteger(v)&&v>=0&&v<=0xffffffff,clock=v=>Number.isSafeInteger(v)&&v>=0&&v<=living.clock;
    if(!Number.isSafeInteger(living.canopyCursor)||living.canopyCursor<0||!Array.isArray(living.fruits)||living.fruits.length>MAX_TREE_FRUITS||new Set(living.fruits.map(v=>v?.node)).size!==living.fruits.length||living.fruits.some(fruit=>!fruit||!Number.isInteger(fruit.node)||fruit.node<0||fruit.node>=living.nodes.length||!living.nodes[fruit.node].order||!seed(fruit.seed)||!clock(fruit.born)||!Number.isFinite(fruit.age)||fruit.age<0||fruit.age>=treeFruitCycle(fruit).period||!Number.isSafeInteger(fruit.cycle)||fruit.cycle<0||fruit.cycle>living.clock))throw Error('Invalid Tree fruit attachment');
    for(const fruit of living.fallenFruits??[])if(fruit)validateTreeLifeAge(fruit,living.clock,fruit.landedAt??fruit.born);
    if(!Array.isArray(living.fallenFruits)||living.fallenFruits.length>MAX_FALLEN_TREE_FRUITS||living.fallenFruits.some(fruit=>!fruit||![fruit.x,fruit.y].every(Number.isFinite)||Math.abs(fruit.x)>n*16384||Math.abs(fruit.y)>n*16384||!clock(fruit.born)||!seed(fruit.seed)||!Number.isInteger(fruit.ink)||fruit.ink<0||fruit.ink>=living.palette.length||(fruit.landedAt!==undefined&&(!clock(fruit.landedAt)||fruit.landedAt<fruit.born))))throw Error('Invalid fallen Tree fruit');
}
