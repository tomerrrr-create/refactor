import {runLivingTreeGrowth,restoreLivingTree} from './tree-living.js';
import {isLivingTreeMode,validateTreeRules,validateTreeBrush} from '../tree-settings.js';
import {runTreeGrowth} from './tree-growth.js';
export function createTreeState(n,seed=0x51f15e){
    return {version:1,n,random:seed>>>0||1,steps:0,roots:0,tips:[],pendingSeed:null};
}
export const createTreeSession=n=>createTreeState(n,globalThis.crypto.getRandomValues(new Uint32Array(1))[0]);
export function restoreTreeState(value){
    if(!value||value.version!==1||!Number.isInteger(value.n)||value.n<1||value.n>327||
       !Number.isInteger(value.random)||value.random<1||value.random>0xffffffff||
       !Number.isSafeInteger(value.steps)||value.steps<0||!Number.isSafeInteger(value.roots)||value.roots<0||
       (value.pendingSeed!==null&&(!Number.isInteger(value.pendingSeed)||value.pendingSeed<0||value.pendingSeed>=value.n*value.n))||
       !Array.isArray(value.tips)||value.tips.length>48||value.tips.some(t=>
         ![t.x,t.y,t.angle,t.width,t.budget,t.segment,t.remaining].every(Number.isFinite)||((value.living?.version>=7||value.living?.version>=6&&t.bud)?Math.abs(t.x)>value.n*16384||Math.abs(t.y)>value.n*16384:t.x<0||t.x>=value.n||t.y<0||t.y>=value.n)||
         t.width<=0||t.width>64||t.budget<0||t.budget>value.n*4||t.segment<=0||t.segment>value.n*2||t.remaining<0||t.remaining>value.n*2||
         (t.bud!==undefined&&typeof t.bud!=='boolean')||(t.rejuvenated!==undefined&&(value.living?.aging===undefined||typeof t.rejuvenated!=='boolean'))||
         (t.node!==undefined&&(!Number.isInteger(t.node)||t.node< -1||!value.living||!Array.isArray(value.living.nodes)||t.node>=value.living.nodes.length))||
         !Number.isSafeInteger(t.age)||t.age<0||!Number.isInteger(t.depth)||t.depth<0||t.depth>12))throw Error('Invalid Tree runtime');
    return {...value,tips:value.tips.map(t=>({...t})),...(value.living?{living:restoreLivingTree(value.living,value.n)}:{})};
}
export function validateTreeSnapshot(value){
    if(!value||value.treeVersion!==1)throw Error('Invalid Tree snapshot');
    const recorded=value.rules;
    // Older partial F/H snapshots defaulted to the original trunk width.
    const rules=recorded?.trunkWidth===undefined && (recorded?.mode==='living-f'||recorded?.mode==='living-h')
        ? {...recorded,trunkWidth:4.5} : recorded;
    return {treeVersion:1,rules:validateTreeRules(rules),state:restoreTreeState(value.state),brush:validateTreeBrush(value.brush)};
}
export function runTreeGeneration(context,previous,rules,brush){
    const state=restoreTreeState(previous?.n===context.n?previous:createTreeState(context.n));
    const nextContext={...context,treeRules:validateTreeRules(rules),treeBrush:validateTreeBrush(brush)};
    return isLivingTreeMode(nextContext.treeRules.mode)?runLivingTreeGrowth(nextContext,state):runTreeGrowth(nextContext,state);
}
export function queueTreeGrowth(context,previous,changes,rules,brush){
    validateTreeRules(rules);const selected=validateTreeBrush(brush);
    const state=previous?.n===context.n?previous:createTreeState(context.n);
    const line=Math.max(0,context.currentPalette.indexOf(selected.color));
    const available=i=>Number.isInteger(i)&&i>=0&&i<context.n*context.n&&!context.currentBoardState[i].isGold&&(selected.rainbow||context.currentBoardState[i].k!==line);
    let seed=available(state.pendingSeed)?state.pendingSeed:null;
    const samples=[...changes];
    for(const change of samples)if(available(change.i)&&(seed===null||change.i<seed))seed=change.i;
    if(state.living?.version>=3){
        const pinned=new Set(state.living.pinned);
        for(const change of samples)if(Number.isInteger(change.i)&&change.i>=0&&change.i<context.n*context.n)pinned.add(change.i);
        // Copy the sidecar: a brush action must not mutate an older checkpoint.
        return {...state,...(seed===null?{}:{roots:0,pendingSeed:seed}),living:{...state.living,pinned:[...pinned]}};
    }
    return seed===null?state:{...state,roots:0,pendingSeed:seed};
}
