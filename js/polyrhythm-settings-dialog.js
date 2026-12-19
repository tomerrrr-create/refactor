import { focusSettingsHeading } from './dialog-focus.js';
import { POLYRHYTHM_PRESETS, POLYRHYTHM_PALETTE_TONES, POLYRHYTHM_MAX_BEATS,
    POLYRHYTHM_MAX_BLOCK_SIZE, POLYRHYTHM_MAX_ROTATION_STEPS } from './simulations/polyrhythm.js';

const displayOptions=[
    ['blendSharedBeat','polyrhythm_display_blend','<rect x="3" y="5" width="11" height="11" rx="2"/><rect x="10" y="8" width="11" height="11" rx="2"/>'],
    ['reduceFlicker','polyrhythm_reduce_flicker','<path d="M3 12h3l2-5 3.5 10 3-7 2 2H21"/>'],
    ['smoothTransition','polyrhythm_smooth_transition','<path d="m8.7 3.25 3.3 3.5 3.3-3.5M7.5 19.5v1.25m9-1.25v1.25"/><rect x="3" y="7" width="18" height="12.5" rx="3"/><circle cx="17.5" cy="13.25" r=".9" fill="currentColor" stroke="none"/>']
];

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
        <div class="polyrhythm-toolbar" dir="ltr">
            <div class="polyrhythm-display-options" role="group">
                ${displayOptions.map(([key,,icon])=>`<button type="button" class="cycle-slot-button polyrhythm-display-button" data-display-effect="${key}" aria-pressed="false">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>
                </button>`).join('')}
            </div>
            <div class="preset-cycle-toolbar polyrhythm-cycle-toolbar" role="group"></div>
        </div>
        <p class="polyrhythm-cycle-label"></p>
        <fieldset class="polyrhythm-settings-fields polyrhythm-beats">
            <legend></legend>
            ${numberField('horizontal',1,POLYRHYTHM_MAX_BEATS)}
            ${numberField('vertical',1,POLYRHYTHM_MAX_BEATS)}
            <label><span></span><input type="checkbox" name="rotationFramesOnly" role="switch"></label>
            <label><span></span><input type="checkbox" name="noIntermediateColors" role="switch"></label>
        </fieldset>
        <fieldset class="polyrhythm-settings-fields">
            <legend></legend>
            ${numberField('size',2,POLYRHYTHM_MAX_BLOCK_SIZE)}
            ${numberField('skipPercent',0,100)}
            ${numberField('steps',1,POLYRHYTHM_MAX_ROTATION_STEPS)}
            <label><span></span><input type="checkbox" name="paletteInfluence" role="switch"></label>
            <label><span></span><input type="checkbox" name="circularMean" role="switch"></label>
            <div class="polyrhythm-palette-tone">
                <span id="polyrhythm-palette-tone-label"></span>
                <div class="polyrhythm-tone-options" role="radiogroup" aria-labelledby="polyrhythm-palette-tone-label">
                    ${POLYRHYTHM_PALETTE_TONES.map(tone=>`<label><input type="radio" name="paletteTone" value="${tone}"><span></span></label>`).join('')}
                </div>
            </div>
            <label><span></span><input type="checkbox" name="paletteAlternate" role="switch"></label>
        </fieldset>
        <footer><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer>
    </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const { horizontal, vertical, size, skipPercent, steps, paletteInfluence, circularMean, rotationFramesOnly, noIntermediateColors, paletteAlternate } = form.elements;
    const toneButtons=[...form.querySelectorAll('input[name="paletteTone"]')];
    const displayControls=dialog.querySelector('.polyrhythm-display-options');
    const displayButtons=[...displayControls.querySelectorAll('button')];
    for(const button of displayButtons){
        button.onclick=()=>button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
    }
    const toolbar = dialog.querySelector('.polyrhythm-cycle-toolbar');
    const cycleLabel = dialog.querySelector('.polyrhythm-cycle-label');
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
    const beatsFields = dialog.querySelector('.polyrhythm-beats');
    const rotationFields = paletteInfluence.closest('fieldset');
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
    const updatePaletteVisibility=()=>{
        circularMean.disabled=!paletteInfluence.checked;
        paletteAlternate.disabled=!paletteInfluence.checked;
        toneButtons.forEach(button=>{button.disabled=!paletteInfluence.checked;});
    };
    paletteInfluence.addEventListener('change',updatePaletteVisibility);
    function readValues() {
        return {
            ratio:{horizontal:horizontal.valueAsNumber,vertical:vertical.valueAsNumber},
            rotation:{size:size.valueAsNumber,skipPercent:skipPercent.valueAsNumber,steps:steps.valueAsNumber},
            ...Object.fromEntries(displayButtons.map(button=>[button.dataset.displayEffect,button.getAttribute('aria-pressed')==='true'])),
            rotationFramesOnly:rotationFramesOnly.checked,
            noIntermediateColors:noIntermediateColors.checked,
            paletteInfluence:paletteInfluence.checked,
            circularMean:circularMean.checked,
            paletteAlternate:paletteAlternate.checked,
            paletteTone:form.elements.paletteTone.value
        };
    }
    function setValues(slot) {
        const {ratio,rotation,rotationFramesOnly:rotations=true,paletteInfluence:influence=false,circularMean:circular=false,paletteTone:tone='towardMean'}=slot;
        horizontal.value = ratio.horizontal;
        vertical.value = ratio.vertical;
        for(const button of displayButtons) button.setAttribute('aria-pressed',String(slot[button.dataset.displayEffect]===true));
        rotationFramesOnly.checked=rotations;
        noIntermediateColors.checked=slot.noIntermediateColors===true;
        paletteInfluence.checked = influence;
        circularMean.checked = circular;
        paletteAlternate.checked=slot.paletteAlternate===true;
        form.elements.paletteTone.value = tone;
        updatePaletteVisibility();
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
        displayControls.setAttribute('aria-label',getText('polyrhythm_display_effects'));
        displayButtons.forEach((button,i)=>{
            button.title=getText(displayOptions[i][1]);
            button.setAttribute('aria-label',button.title);
        });
        beatsFields.querySelector('legend').textContent=getText('polyrhythm_beats');
        dialog.querySelector('#polyrhythm-palette-tone-label').textContent=getText('polyrhythm_palette_tone');
        for (const button of toneButtons) button.nextElementSibling.textContent=getText('polyrhythm_palette_tone_'+button.value);
        for (const [input, key] of [[paletteInfluence,'polyrhythm_palette_influence'], [circularMean,'polyrhythm_circular_mean'], [rotationFramesOnly,'polyrhythm_rotation_frames_only'], [noIntermediateColors,'polyrhythm_no_intermediate_colors'], [paletteAlternate,'polyrhythm_palette_alternate']]) {
            const label = input.closest('label');
            label.querySelector('span').textContent = getText(key);
            label.title = getText(key+'_help');
        }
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
