import { focusSettingsHeading } from './dialog-focus.js';
import { POLYRHYTHM_PRESETS, POLYRHYTHM_PALETTE_TONES, POLYRHYTHM_MAX_BEATS,
    POLYRHYTHM_MAX_BLOCK_SIZE, POLYRHYTHM_MAX_ROTATION_STEPS } from './simulations/polyrhythm.js';

const displayOptions=[
    ['blendSharedBeat','polyrhythm_display_blend'],
    ['reduceFlicker','polyrhythm_reduce_flicker'],
    ['smoothTransition','polyrhythm_smooth_transition']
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
        <div class="preset-cycle-toolbar polyrhythm-cycle-toolbar" dir="ltr" role="group"></div>
        <div class="polyrhythm-settings-sections">
            <details data-settings-section="beats">
                <summary data-label="polyrhythm_beats"></summary>
                <div class="polyrhythm-settings-fields">
                    <label><span></span><input type="checkbox" name="blockRotationOnly" role="switch"></label>
                    ${numberField('horizontal',1,POLYRHYTHM_MAX_BEATS)}
                    ${numberField('vertical',1,POLYRHYTHM_MAX_BEATS)}
                </div>
            </details>
            <details data-settings-section="rotation">
                <summary data-label="polyrhythm_rotation"></summary>
                <div class="polyrhythm-settings-fields">
                    ${numberField('size',2,POLYRHYTHM_MAX_BLOCK_SIZE)}
                    ${numberField('skipPercent',0,100)}
                    ${numberField('steps',1,POLYRHYTHM_MAX_ROTATION_STEPS)}
                </div>
            </details>
            <details data-settings-section="color">
                <summary id="polyrhythm-palette-tone-label" data-label="polyrhythm_palette_tone"></summary>
                <div class="polyrhythm-settings-fields">
                    <label><span></span><input type="checkbox" name="paletteInfluence" role="switch"></label>
                    <label><span></span><input type="checkbox" name="circularMean" role="switch"></label>
                    <div class="polyrhythm-tone-options" role="radiogroup" aria-labelledby="polyrhythm-palette-tone-label">
                        ${POLYRHYTHM_PALETTE_TONES.map(tone=>`<label><input type="radio" name="paletteTone" value="${tone}"><span></span></label>`).join('')}
                    </div>
                    <label><span></span><input type="checkbox" name="paletteAlternate" role="switch"></label>
                </div>
            </details>
            <details data-settings-section="display">
                <summary data-label="technician_group_display"></summary>
                <div class="polyrhythm-settings-fields">
                    ${displayOptions.map(([key])=>`<label><span></span><input type="checkbox" name="${key}" data-display-effect="${key}" role="switch"></label>`).join('')}
                    <label><span></span><input type="checkbox" name="rotationFramesOnly" role="switch"></label>
                    <label><span></span><input type="checkbox" name="noIntermediateColors" role="switch"></label>
                </div>
            </details>
        </div>
        <footer><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer>
    </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const { horizontal, vertical, blockRotationOnly, size, skipPercent, steps, paletteInfluence, circularMean, rotationFramesOnly, noIntermediateColors, paletteAlternate } = form.elements;
    const toneButtons=[...form.querySelectorAll('input[name="paletteTone"]')];
    const displayInputs=[...form.querySelectorAll('[data-display-effect]')];
    const sections=[...form.querySelectorAll('[data-settings-section]')];
    const toolbar = dialog.querySelector('.polyrhythm-cycle-toolbar');
    const summaries = sections.map(section=>section.querySelector('summary'));
    // Reveal invalid fields before the browser tries to focus them.
    form.addEventListener('invalid',event=>{
        const section=event.target.closest('details');
        if (section) section.open=true;
    },true);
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
    const rotationKeys = ['size','skipPercent','steps'];
    const steppers = Array.from(form.querySelectorAll('input[type=number]'),input=>{
        const [minus,plus] = input.parentElement.querySelectorAll('button');
        const min=Number(input.min),max=Number(input.max);
        function update(){
            minus.disabled=input.disabled || input.valueAsNumber<=min;
            plus.disabled=input.disabled || input.valueAsNumber>=max;
        }
        function step(delta){
            const value=Number.isFinite(input.valueAsNumber)?Math.round(input.valueAsNumber):min;
            input.valueAsNumber=Math.max(min,Math.min(max,value+delta));
            update();
            updateSummaries();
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
    function updateSummaries() {
        const paletteTone = form.elements.paletteTone.value;
        const color = paletteInfluence.checked
            ? [getText('save_reset_yes'), getText('polyrhythm_palette_tone_'+paletteTone)]
            : [getText('save_reset_no')];
        const values = [
            blockRotationOnly.checked ? '–' : [horizontal,vertical].map(input=>input.value || '–').join(', '),
            [size,skipPercent,steps].map(input=>input.value || '–').join(', '),
            color.join(', ')
        ];
        summaries.forEach((summary,position)=>{
            const title=getText(summary.dataset.label);
            const text=document.createElement('span');
            text.textContent=title;
            if (position<values.length) {
                const value=document.createElement('bdi');
                value.textContent='('+values[position]+')';
                text.append(' ',value);
            }
            summary.replaceChildren(text);
        });
    }
    function updateBeatFields() {
        for (const input of [horizontal,vertical]) {
            if (blockRotationOnly.checked && !input.checkValidity()) input.value=slots[index].ratio[input.name];
            input.disabled=blockRotationOnly.checked;
        }
        steppers.forEach(({update})=>update());
    }
    blockRotationOnly.addEventListener('change',updateBeatFields);
    paletteInfluence.addEventListener('change',updatePaletteVisibility);
    form.addEventListener('input',updateSummaries);
    form.addEventListener('change',updateSummaries);
    function readValues() {
        return {
            ratio:{horizontal:horizontal.valueAsNumber,vertical:vertical.valueAsNumber},
            blockRotationOnly:blockRotationOnly.checked,
            rotation:{size:size.valueAsNumber,skipPercent:skipPercent.valueAsNumber,steps:steps.valueAsNumber},
            ...Object.fromEntries(displayInputs.map(input=>[input.name,input.checked])),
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
        blockRotationOnly.checked = slot.blockRotationOnly===true;
        for(const input of displayInputs) input.checked=slot[input.name]===true;
        rotationFramesOnly.checked=rotations;
        noIntermediateColors.checked=slot.noIntermediateColors===true;
        paletteInfluence.checked = influence;
        circularMean.checked = circular;
        paletteAlternate.checked=slot.paletteAlternate===true;
        form.elements.paletteTone.value = tone;
        updatePaletteVisibility();
        for (const key of rotationKeys) form.elements[key].value = rotation[key];
        updateBeatFields();
        updateSummaries();
        slotButtons.forEach((button,position)=>button.setAttribute('aria-pressed',String(index===position)));
    }
    function renderLabels() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('help_polyrhythm');
        dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
        toolbar.setAttribute('aria-label',getText('polyrhythm_presets'));
        slotButtons.forEach((button,position)=>{
            button.title=getText('cycle_position')+' '+(position+1)+' · '+getText('polyrhythm_preset_'+POLYRHYTHM_PRESETS[position].name);
            button.setAttribute('aria-label',button.title);
            cycleChecks[position].setAttribute('aria-label',getText('polyrhythm_cycle_enabled')+' · '+getText('polyrhythm_preset_'+POLYRHYTHM_PRESETS[position].name));
        });
        updateSummaries();
        for (const [key,label] of displayOptions) form.elements[key].previousElementSibling.textContent=getText(label);
        for (const button of toneButtons) button.nextElementSibling.textContent=getText('polyrhythm_palette_tone_'+button.value);
        for (const [input, key] of [[blockRotationOnly,'polyrhythm_block_rotation_only'], [paletteInfluence,'polyrhythm_palette_influence'], [circularMean,'polyrhythm_circular_mean'], [rotationFramesOnly,'polyrhythm_rotation_frames_only'], [noIntermediateColors,'polyrhythm_no_intermediate_colors'], [paletteAlternate,'polyrhythm_palette_alternate']]) {
            const label = input.closest('label');
            label.querySelector('span').textContent = getText(key);
            label.title = getText(key+'_help');
        }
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
            for (const section of sections) section.open=false;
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
