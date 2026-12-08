// Recorded phenology timing; wood growth and the visible generation clock stay unchanged.
export const treeSeasonTimingScale=rules=>rules.seasonTimingVersion===1&&rules.seasonsEnabled?1200/(rules.seasonLength??1200):1;
export const treeLifeAge=(particle,clock,origin=particle.born)=>particle.seasonAge??Math.max(0,clock-origin);
export function advanceTreeLifeAge(particle,clock,scale=1,origin=particle.born){
    if(scale===1&&particle.seasonAge===undefined)return;
    const previous=particle.seasonAge??Math.max(0,clock-1-origin);
    if(particle.fadeStart!==undefined&&particle.fadeAge===undefined)particle.fadeAge=previous-Math.max(0,clock-1-particle.fadeStart);
    particle.seasonAge=previous+scale;
}
export function validateTreeLifeAge(particle,clock,origin=particle.born){
    if(particle.seasonAge!==undefined&&(!Number.isFinite(particle.seasonAge)||particle.seasonAge<0||particle.seasonAge>4*(clock-origin)+1e-6))throw Error('Invalid Tree seasonal age');
    if(particle.fadeAge!==undefined&&(particle.fadeStart===undefined||particle.seasonAge===undefined||!Number.isFinite(particle.fadeAge)||particle.fadeAge<0||particle.fadeAge>particle.seasonAge))throw Error('Invalid Tree seasonal fade');
}
