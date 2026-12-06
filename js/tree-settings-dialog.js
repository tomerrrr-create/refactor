import {defaultTreeRulesForMode,hasTreeFoliage,isLivingTreeMode,treeControlsForMode,validateTreeRules} from './tree-settings.js';
import {focusSettingsHeading} from './dialog-focus.js';
export function createTreeSettingsDialog({getRules,saveRules,canOpen,getText,getLang,onLanguageChange,button}){
    const dialog=document.createElement('dialog');dialog.id='treeSettingsDialog';dialog.className='cracks-settings-dialog';dialog.setAttribute('aria-labelledby','treeSettingsTitle');
    dialog.innerHTML='<form><header class="cracks-settings-header"><h2 id="treeSettingsTitle"></h2><button type="button" data-close>×</button></header><div class="cracks-settings-body"><section class="cracks-settings-panel cracks-growth-panel tree-settings-group" data-tree-group="growth" aria-labelledby="treeGrowthHeading"><h3 id="treeGrowthHeading"></h3><div data-tree-controls="growth"></div></section><section class="cracks-settings-panel cracks-growth-panel tree-settings-group" data-tree-group="foliage" aria-labelledby="treeFoliageHeading" hidden><h3 id="treeFoliageHeading"></h3><div data-tree-controls="foliage"></div></section><section class="cracks-settings-panel cracks-growth-panel tree-settings-group" data-tree-group="fruit" aria-labelledby="treeFruitHeading" hidden><h3 id="treeFruitHeading"></h3><div data-tree-controls="fruit"></div></section><section class="cracks-settings-panel cracks-growth-panel tree-settings-group" data-tree-group="seasons" aria-labelledby="treeSeasonsHeading" hidden><h3 id="treeSeasonsHeading"></h3><div data-tree-controls="seasons"></div></section><section class="cracks-settings-panel cracks-growth-panel tree-settings-group" data-tree-group="bending" aria-labelledby="treeBendingHeading" hidden><h3 id="treeBendingHeading"></h3><div data-tree-controls="bending"></div><button type="button" data-reset-bending></button></section></div><footer class="cracks-settings-actions"><button type="button" data-cancel></button><button type="submit" class="save-btn"></button><button type="button" data-reset></button></footer></form>';
    document.body.append(dialog);let draft;
    const bendingKeys=new Set(['bendingDelay','bending']);
    const controls=()=>treeControlsForMode(draft?.mode);
    const groupFor=c=>['flowerDensity','fruitDensity'].includes(c.key)?'fruit':['seasonsEnabled','seasonLength'].includes(c.key)?'seasons':['leafDensity','leafColorVariety','leafSize'].includes(c.key)?'foliage':bendingKeys.has(c.key)?'bending':'growth';
    function render(){
        dialog.dir=getLang()==='he'?'rtl':'ltr';dialog.querySelector('h2').textContent=getText('tree_settings_title')+' · '+getText('tree_mode_'+(draft.mode??'classic'));
        dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
        for(const [selector,key] of [['[data-cancel]','gs_modal_cancel'],['[type=submit]','gs_modal_save_close'],['[data-reset]','evolution_reset_default']])dialog.querySelector(selector).textContent=getText(key);
        dialog.querySelector('#treeGrowthHeading').textContent=getText('tree_growth_group');
        dialog.querySelector('#treeFoliageHeading').textContent=getText('tree_foliage_group');
        dialog.querySelector('[data-tree-group=foliage]').hidden=!hasTreeFoliage(draft.mode);
        dialog.querySelector('#treeFruitHeading').textContent=getText('tree_fruit_group');
        dialog.querySelector('[data-tree-group=fruit]').hidden=!['living-g','living-h'].includes(draft.mode);
        dialog.querySelector('#treeSeasonsHeading').textContent=getText('tree_seasons_group');
        dialog.querySelector('[data-tree-group=seasons]').hidden=!hasTreeFoliage(draft.mode);
        dialog.querySelector('#treeBendingHeading').textContent=getText('tree_bending_group');
        dialog.querySelector('[data-tree-group=bending]').hidden=!isLivingTreeMode(draft.mode);
        dialog.querySelector('[data-reset-bending]').textContent=getText('tree_reset_bending');
        for(const c of controls()){const input=dialog.querySelector('#tree-'+c.key);
            dialog.querySelector(`label[for="${input.id}"]`).textContent=getText(c.label);
            if(c.type==='checkbox'){input.checked=draft[c.key];continue;}
            input.disabled=c.key==='seasonLength'&&!draft.seasonsEnabled;
            const text=draft[c.key]+(c.unit==='generations'?' '+getText('tree_generations'):c.key==='branchInterval'?'':'%');
            input.value=draft[c.key];input.setAttribute('aria-valuetext',text);
            input.style.setProperty('--range-fill',((draft[c.key]-c.min)/(c.max-c.min)*100)+'%');dialog.querySelector(`output[for="${input.id}"]`).value=text;
        }
    }
    dialog.querySelector('.cracks-settings-body').addEventListener('input',e=>{const key=e.target.dataset.treeSetting;if(key){draft[key]=e.target.type==='checkbox'?e.target.checked:Number(e.target.value);render();}});
    for(const selector of ['[data-close]','[data-cancel]'])dialog.querySelector(selector).addEventListener('click',()=>dialog.close());
    dialog.querySelector('[data-reset]').addEventListener('click',()=>{draft=defaultTreeRulesForMode(draft.mode);render();});
    dialog.querySelector('[data-reset-bending]').addEventListener('click',()=>{const defaults=defaultTreeRulesForMode(draft.mode);draft.bendingDelay=defaults.bendingDelay;draft.bending=defaults.bending;render();});
    dialog.querySelector('form').addEventListener('submit',e=>{e.preventDefault();if(saveRules(validateTreeRules(draft))!==false)dialog.close();});
    let outside=false;const isOutside=e=>{const r=dialog.getBoundingClientRect();return e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);};
    dialog.addEventListener('pointerdown',e=>{outside=isOutside(e);});dialog.addEventListener('click',e=>{if(outside&&isOutside(e))dialog.close();outside=false;});
    dialog.addEventListener('close',()=>{if(dialog.open)return;draft=null;button.focus({preventScroll:true});});onLanguageChange(()=>{if(dialog.open)render();});
    return {open(){if(dialog.open||!canOpen())return;draft=validateTreeRules(getRules());for(const group of ['growth','foliage','fruit','seasons','bending'])dialog.querySelector(`[data-tree-controls=${group}]`).innerHTML=controls().filter(c=>groupFor(c)===group).map(c=>c.type==='checkbox'?`<div class="cracks-control tree-season-toggle"><label for="tree-${c.key}"></label><input id="tree-${c.key}" data-tree-setting="${c.key}" class="technician-switch" type="checkbox" role="switch"></div>`:`<div class="cracks-control"><label for="tree-${c.key}"></label><output for="tree-${c.key}"></output><input id="tree-${c.key}" data-tree-setting="${c.key}" type="range" min="${c.min}" max="${c.max}" step="${c.step}"></div>`).join('');render();dialog.showModal();dialog.querySelector('.cracks-settings-body').scrollTop=0;focusSettingsHeading(dialog);}};
}
