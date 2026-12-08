import {treeSeasonTimingScale,advanceTreeLifeAge} from './tree-season-time.js';
// A saved, bounded year clock drives smooth rates; leaf ages remain individual.
const RATES=[
    {budding:1.3,mature:.65,aging:1.5,rest:3.5,growth:1.25,recruit:1},
    {budding:1,mature:.12,aging:.35,rest:.25,growth:.9,recruit:.65},
    {budding:.6,mature:3.8,aging:2.3,rest:.08,growth:.45,recruit:.12},
    {budding:2,mature:4.5,aging:3,rest:0,growth:.15,recruit:0}
];
export function advanceTreeSeasons(living,rules){
    if(living.version<12)return null;
    const length=rules.seasonLength??1200;
    if(length!==living.seasonLength){living.seasonClock=Math.round(living.seasonClock*length/living.seasonLength)%(length*4);living.seasonLength=length;}
    if(!rules.seasonsEnabled)return null;
    living.seasonClock=(living.seasonClock+1)%(length*4);
    const season=treeSeasonAt(living.seasonClock,length),scale=treeSeasonTimingScale(rules);
    if(scale!==1)season.timingScale=scale;
    return season;
}
export function treeSeasonAt(clock,length){
    const position=((clock%(4*length))+4*length)%(4*length)/length,index=Math.floor(position),fraction=position-index;
    const t=Math.max(0,Math.min(1,(fraction-.8)/.2)),blend=t*t*(3-2*t),a=RATES[index],b=RATES[(index+1)%4];
    const rates={};for(const key of Object.keys(a))rates[key]=a[key]+(b[key]-a[key])*blend;
    return {name:['spring','summer','autumn','winter'][index],...rates};
}
export const seasonalLeafClock=(leaf,clock)=>clock+(leaf.seasonOffset??0);
export function advanceSeasonalLeaf(leaf,clock,season,cycleAt){
    advanceTreeLifeAge(leaf,clock,season?.timingScale??1);
    const before=cycleAt(leaf,seasonalLeafClock(leaf,clock-1));
    if(season){
        const speed=season[before.phase]*(.95+(leaf.seed%11)/100)*(season.timingScale??1);
        leaf.seasonOffset=(leaf.seasonOffset??0)+speed-1;
    }
    const after=cycleAt(leaf,seasonalLeafClock(leaf,clock));
    const event=cycle=>cycle.cycle+(cycle.phaseAge>=cycle.shedAt?1:0);
    return {cycle:after,shed:event(after)>event(before)};
}
export function recruitTreeSeasonLeaves(clock,season){
    if(!season)return true;
    if(season.recruit<=.02)return false;
    return Math.floor(clock/8)%Math.max(1,Math.round(1/season.recruit))===0;
}
