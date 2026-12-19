import { focusSettingsHeading } from './dialog-focus.js';
import { POLYRHYTHM_PRESETS, POLYRHYTHM_MAX_BEATS, DEFAULT_POLYRHYTHM_SORT_ALLOWANCE,
    POLYRHYTHM_MAX_BLOCK_SIZE, POLYRHYTHM_MAX_ROTATION_STEPS } from './simulations/polyrhythm.js';

export function showPolyrhythmCycleIcon(svg,index) {
    svg.querySelectorAll('[data-polyrhythm-icon]').forEach((icon,position)=>{
        icon.setAttribute('display',position===index?'inline':'none');
    });
}

function numberField(name,min,max) {
    const id = 'polyrhythm-'+name;
    return `<div class="polyrhythm-number-row">
        <label for="${id}"></label>
        <div class="polyrhythm-stepper" dir="ltr">
            <button type="button" data-step="-1">−</button>
            <input id="${id}" name="${name}" type="number" min="${min}" max="${max}" step="1" required>
            <button type="button" data-step="1">+</button>
        </div>
    </div>`;
}

export function createPolyrhythmSettingsDialog({getCycle,saveCycle,iconButton,getText,getLang,onLanguageChange}) {
    const dialog = document.createElement('dialog');
    dialog.id = 'polyrhythmSettingsDialog';
    dialog.className = 'erosion-settings-dialog ink-settings-dialog';
    dialog.setAttribute('aria-labelledby','polyrhythmSettingsTitle');
    dialog.innerHTML = `<form>
        <header><h2 id="polyrhythmSettingsTitle"></h2><button type="button" data-close>×</button></header>
        <div class="preset-cycle-toolbar polyrhythm-cycle-toolbar" role="group" dir="ltr"></div>
        <p class="polyrhythm-cycle-label"></p>
        <div class="polyrhythm-settings-fields">
            ${numberField('horizontal',1,POLYRHYTHM_MAX_BEATS)}
            ${numberField('vertical',1,POLYRHYTHM_MAX_BEATS)}
            <label><span></span><input type="checkbox" name="blendSharedBeat" role="switch"></label>
            <label><span></span><input type="checkbox" name="reduceFlicker" role="switch"></label>
        </div>
        <fieldset class="polyrhythm-settings-fields">
            <legend></legend>
            <label><span></span><input type="checkbox" name="sortAware" role="switch"></label>
            <div class="polyrhythm-sort-slider" hidden>
                <label for="polyrhythm-sort-allowance"></label>
                <output for="polyrhythm-sort-allowance" dir="ltr"></output>
                <input id="polyrhythm-sort-allowance" name="sortAllowance" type="range" min="0" max="100" step="1" value="${DEFAULT_POLYRHYTHM_SORT_ALLOWANCE}">
            </div>
            <label><span></span><input type="checkbox" name="staggerRotation" role="switch"></label>
            ${numberField('size',2,POLYRHYTHM_MAX_BLOCK_SIZE)}
            ${numberField('skipPercent',0,100)}
            ${numberField('steps',1,POLYRHYTHM_MAX_ROTATION_STEPS)}
        </fieldset>
        <footer><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer>
    </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const { horizontal, vertical, blendSharedBeat, reduceFlicker, staggerRotation, sortAware, sortAllowance, size, skipPercent, steps } = form.elements;
    const toolbar = dialog.querySelector('.polyrhythm-cycle-toolbar');
    const cycleLabel = dialog.querySelector('.polyrhythm-cycle-label');
    const sortSlider = sortAllowance.parentElement;
    const sortPercentage = sortSlider.querySelector('output');
    let slots, index;
    const cycleChecks=[];
    const slotButtons=POLYRHYTHM_PRESETS.map((_,position)=>{
        const button=document.createElement('button');
        button.type='button';
        button.className='cycle-slot-button';
        button.dataset.cycleSlot=String(position);
        const svg=iconButton.querySelector('svg').cloneNode(true);
        showPolyrhythmCycleIcon(svg,position);
        button.append(svg);
        button.onclick=()=>{
            if (position===index || !form.reportValidity()) return;
            slots[index]=readValues();
            index=position;
            setValues(slots[index]);
        };
        const item=document.createElement('div');
        item.className='polyrhythm-cycle-item';
        const label=document.createElement('label');
        const checkbox=document.createElement('input');
        checkbox.type='checkbox';
        checkbox.dataset.cycleEnabled=String(position);
        checkbox.addEventListener('change',updateCycleMembership);
        label.append(checkbox);
        item.append(button,label);
        toolbar.append(item);
        cycleChecks.push(checkbox);
        return button;
    });
    function updateCycleMembership() {
        const count=cycleChecks.filter(checkbox=>checkbox.checked).length;
        cycleChecks.forEach(checkbox=>{checkbox.disabled=count===1 && checkbox.checked;});
    }
    const rotationFields = dialog.querySelector('fieldset');
    const rotationKeys = ['size','skipPercent','steps'];
    const steppers = Array.from(form.querySelectorAll('input[type=number]'),input=>{
        const [minus,plus] = input.parentElement.querySelectorAll('button');
        const min=Number(input.min),max=Number(input.max);
        function update(){
            minus.disabled=input.valueAsNumber<=min;
            plus.disabled=input.valueAsNumber>=max;
        }
        function step(delta){
            const value=Number.isFinite(input.valueAsNumber)?Math.round(input.valueAsNumber):min;
            input.valueAsNumber=Math.max(min,Math.min(max,value+delta));
            update();
        }
        minus.onclick=()=>step(-1);
        plus.onclick=()=>step(1);
        input.addEventListener('input',update);
        return {input,minus,plus,update};
    });
    function updateSortSlider() {
        sortSlider.hidden = !sortAware.checked;
        sortPercentage.value = sortAllowance.value+'%';
        sortAllowance.setAttribute('aria-valuetext',sortPercentage.value);
    }
    sortAware.addEventListener('change',updateSortSlider);
    sortAllowance.addEventListener('input',updateSortSlider);
    function readValues() {
        return {
            ratio:{horizontal:horizontal.valueAsNumber,vertical:vertical.valueAsNumber},
            rotation:{size:size.valueAsNumber,skipPercent:skipPercent.valueAsNumber,steps:steps.valueAsNumber},
            blendSharedBeat:blendSharedBeat.checked,
            reduceFlicker:reduceFlicker.checked,
            staggerRotation:staggerRotation.checked,
            sortAware:sortAware.checked,
            sortAllowance:sortAllowance.valueAsNumber
        };
    }
    function setValues({ratio,rotation,blendSharedBeat:blend,reduceFlicker:reduce=false,staggerRotation:stagger=false,sortAware:followSort,sortAllowance:allowance}) {
        horizontal.value = ratio.horizontal;
        vertical.value = ratio.vertical;
        blendSharedBeat.checked = blend;
        reduceFlicker.checked = reduce;
        staggerRotation.checked = stagger;
        sortAware.checked = followSort;
        sortAllowance.value = allowance;
        updateSortSlider();
        for (const key of rotationKeys) form.elements[key].value = rotation[key];
        steppers.forEach(({update})=>update());
        slotButtons.forEach((button,position)=>button.setAttribute('aria-pressed',String(index===position)));
    }
    function renderLabels() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('help_polyrhythm');
        dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
        toolbar.setAttribute('aria-label',getText('polyrhythm_presets'));
        cycleLabel.textContent=getText('polyrhythm_cycle_enabled');
        slotButtons.forEach((button,position)=>{
            button.title=getText('cycle_position')+' '+(position+1)+' · '+getText('polyrhythm_preset_'+POLYRHYTHM_PRESETS[position].name);
            button.setAttribute('aria-label',button.title);
            cycleChecks[position].setAttribute('aria-label',cycleLabel.textContent+' · '+getText('polyrhythm_preset_'+POLYRHYTHM_PRESETS[position].name));
        });
        blendSharedBeat.closest('label').querySelector('span').textContent=getText('polyrhythm_display_blend');
        for (const [input, key] of [[reduceFlicker,'polyrhythm_reduce_flicker'], [staggerRotation,'polyrhythm_stagger_rotation']]) {
            const label = input.closest('label');
            label.querySelector('span').textContent = getText(key);
            label.title = getText(key+'_help');
        }
        const sortLabel = sortAware.closest('label');
        sortLabel.querySelector('span').textContent=getText('polyrhythm_sort_aware');
        sortLabel.title=getText('polyrhythm_sort_aware_help');
        sortSlider.querySelector('label').textContent=getText('polyrhythm_sort_allowance');
        rotationFields.querySelector('legend').textContent = getText('polyrhythm_rotation');
        for (const {input,minus,plus} of steppers) {
            const key=input.name;
            const label=getText('polyrhythm_'+(rotationKeys.includes(key)?'rotation_':'')+key);
            input.labels[0].textContent=label;
            minus.setAttribute('aria-label',getText('pulse_step_decrease')+' · '+label);
            plus.setAttribute('aria-label',getText('pulse_step_increase')+' · '+label);
        }
        dialog.querySelector('[data-reset]').textContent = getText('evolution_reset_default');
        dialog.querySelector('[data-cancel]').textContent = getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent = getText('gs_modal_save_close');
    }
    dialog.querySelector('[data-reset]').onclick = () => setValues(POLYRHYTHM_PRESETS[index]);
    dialog.querySelector('[data-close]').onclick = dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
    dialog.addEventListener('click',event => { if (event.target === dialog) dialog.close(); });
    form.addEventListener('submit',event => {
        event.preventDefault();
        slots[index]=readValues();
        const configured=slots.map((slot,position)=>({...slot,enabled:cycleChecks[position].checked}));
        if (saveCycle(configured,index)) dialog.close();
    });
    onLanguageChange(() => { if (dialog.open) renderLabels(); });
    return {
        open() {
            ({slots,index}=getCycle());
            slots=[...slots];
            cycleChecks.forEach((checkbox,position)=>{checkbox.checked=slots[position].enabled;});
            updateCycleMembership();
            setValues(slots[index]);
            renderLabels();
            dialog.showModal();
            focusSettingsHeading(dialog);
        }
    };
}
