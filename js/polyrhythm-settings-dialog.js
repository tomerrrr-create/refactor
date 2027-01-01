import { moveSettingsResetDot, renderSettingsResetDot, settingsMatch } from './settings-reset-dot.js';
import { setSimulationSettingsHelp } from './simulation-settings-help.js';
import { focusSettingsHeading } from './dialog-focus.js';
import { POLYRHYTHM_PRESETS, POLYRHYTHM_CYCLE, POLYRHYTHM_PALETTE_TONES, POLYRHYTHM_MAX_BEATS,
    POLYRHYTHM_MIN_BLOCK_SIZE, POLYRHYTHM_MAX_BLOCK_SIZE, POLYRHYTHM_MAX_ROTATION_STEPS, POLYRHYTHM_MAX_PERIMETER_WIDTH,
    DEFAULT_POLYRHYTHM_BLOCK_GROUPS, polyrhythmUnifiedBlockGroup, validatePolyrhythmCycle } from './simulations/polyrhythm.js';

const displayOptions=[
    ['blendSharedBeat','polyrhythm_display_blend'],
    ['reduceFlicker','polyrhythm_reduce_flicker'],
    ['smoothTransition','polyrhythm_smooth_transition']
];

export function showPolyrhythmCycleIcon(svg,index) {
    svg.querySelectorAll('[data-polyrhythm-icon]').forEach(icon=>{
        icon.setAttribute('display',Number(icon.dataset.polyrhythmIcon)===index?'inline':'none');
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
        <section class="settings-cycle-selection" data-settings-cycle-intro>
            <div class="preset-cycle-toolbar polyrhythm-cycle-toolbar" dir="ltr" role="group"></div>
            <p class="settings-cycle-current" aria-live="polite"></p>
        </section>
        <div class="polyrhythm-block-size polyrhythm-settings-fields">
            ${numberField('size',POLYRHYTHM_MIN_BLOCK_SIZE,POLYRHYTHM_MAX_BLOCK_SIZE)}
            ${numberField('perimeterWidth',1,POLYRHYTHM_MAX_PERIMETER_WIDTH)}
            <label class="polyrhythm-unified-block"><input type="checkbox" name="unifiedEnabled"><span data-unified-label></span></label>
            <label class="polyrhythm-unified-block"><input type="checkbox" name="disableShift"><span data-shift-label></span></label>
            <label class="polyrhythm-unified-block"><input type="checkbox" name="centerBlocks"><span data-center-blocks-label></span></label>
        </div>
        <details class="pulse-settings-panel pulse-engine-panel" data-polyrhythm-advanced>
            <summary></summary>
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
                        ${numberField('presetSize',POLYRHYTHM_MIN_BLOCK_SIZE,POLYRHYTHM_MAX_BLOCK_SIZE)}
                        ${numberField('skipPercent',0,100)}
                        ${numberField('steps',1,POLYRHYTHM_MAX_ROTATION_STEPS)}
                    </div>
                </details>
                <details data-settings-section="color">
                    <summary id="polyrhythm-palette-tone-label" data-label="polyrhythm_palette_tone"></summary>
                    <div class="polyrhythm-settings-fields">
                        <div class="polyrhythm-tone-options" role="radiogroup" aria-labelledby="polyrhythm-palette-tone-label">
                            ${['none',...POLYRHYTHM_PALETTE_TONES].map(tone=>`<label><input type="radio" name="paletteTone" value="${tone}"><span></span></label>`).join('')}
                        </div>
                        <label><span></span><input type="checkbox" name="circularMean" role="switch"></label>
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
        </details>
        <footer><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer>
    </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const { horizontal, vertical, blockRotationOnly, size, perimeterWidth, presetSize, skipPercent, steps, paletteTone, circularMean, rotationFramesOnly, noIntermediateColors, paletteAlternate, unifiedEnabled, disableShift, centerBlocks } = form.elements;
    const toneButtons=[...form.querySelectorAll('input[name="paletteTone"]')];
    const displayInputs=[...form.querySelectorAll('[data-display-effect]')];
    const sections=[...form.querySelectorAll('[data-settings-section]')];
    const resetButton=form.querySelector('[data-reset]');
    const factorySlots=validatePolyrhythmCycle(POLYRHYTHM_PRESETS);
    const advanced=form.querySelector('[data-polyrhythm-advanced]');
    const basicGrid=size.closest('.polyrhythm-block-size');
    const advancedGrid=document.createElement('div');
    advancedGrid.className='polyrhythm-block-size polyrhythm-settings-fields polyrhythm-advanced-grid';
    const gridOptions=[perimeterWidth.closest('.polyrhythm-number-row'), ...[unifiedEnabled, disableShift, centerBlocks].map(input=>input.closest('label'))];
    const toolbar = dialog.querySelector('.polyrhythm-cycle-toolbar');
    const currentMode = dialog.querySelector('.settings-cycle-current');
    const summaries = sections.map(section=>section.querySelector('summary'));
    // Reveal invalid fields before the browser tries to focus them.
    form.addEventListener('invalid',event=>{
        const section=event.target.closest('details');
        if (section) {
            advanced.open=true;
            section.open=true;
        }
    },true);
    let slots, index, lastPaletteTone, blockGroups, visibleModes, titleKey, membershipKey;
    const cycleChecks=[];
    // X origins center the visible paths inside each settings tile. The drawer uses its original viewBox.
    const iconViewBoxOffsets=[-.55,0,0,.55,0,.55,-1.05];
    const slotButtons=POLYRHYTHM_PRESETS.map((_,position)=>{
        const button=document.createElement('button');
        button.type='button';
        button.className='cycle-slot-button';
        button.dataset.cycleSlot=String(position);
        const svg=iconButton.querySelector('svg').cloneNode(true);
        showPolyrhythmCycleIcon(svg,position);
        svg.setAttribute('viewBox', `${iconViewBoxOffsets[position]} 0 24 24`);
        button.append(svg);
        button.onclick=()=>{
            if (position===index || !form.reportValidity()) return;
            storeBlockFields();
            slots[index]=readValues();
            index=position;
            setValues(slots[index]);
        };
        const item=document.createElement('div');
        item.className='polyrhythm-cycle-item';
        const label=document.createElement('label');
        label.className='toolbar-cycle-toggle';
        const checkbox=document.createElement('input');
        checkbox.type='checkbox';
        checkbox.dataset.cycleEnabled=String(position);
        checkbox.addEventListener('change',updateCycleMembership);
        label.innerHTML = '<svg class="polyrhythm-membership-dot" aria-hidden="true" width="5" height="5" viewBox="0 0 5 5"><circle cx="2.5" cy="2.5" r="2.5"/></svg>';
        label.prepend(checkbox);
        item.append(button,label);
        cycleChecks.push(checkbox);
        return button;
    });
    toolbar.append(...POLYRHYTHM_CYCLE.map(position=>slotButtons[position].parentElement));
    moveSettingsResetDot(resetButton, toolbar);
    function updateCycleMembership() {
        const count=visibleModes.filter(position=>cycleChecks[position].checked).length;
        cycleChecks.forEach((checkbox,position)=>{
            checkbox.disabled=!visibleModes.includes(position) || (count===1 && checkbox.checked);
            checkbox.nextElementSibling.querySelector('circle').setAttribute('fill', checkbox.checked ? '#d5aa48' : '#756033');
        });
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
            renderReset();
        }
        minus.onclick=()=>step(-1);
        plus.onclick=()=>step(1);
        input.addEventListener('input',update);
        return {input,minus,plus,update};
    });
    function updatePaletteFields() {
        const inactive=paletteTone.value==='none';
        circularMean.disabled=inactive;
        paletteAlternate.disabled=inactive;
        if (!inactive) lastPaletteTone=paletteTone.value;
    }
    function storeBlockFields() {
        const group=blockGroups[polyrhythmUnifiedBlockGroup(index)];
        if (perimeterWidth.checkValidity()) group.perimeterWidth=perimeterWidth.valueAsNumber;
        if (group.enabled && size.checkValidity()) group.size=size.valueAsNumber;
        if (!group.enabled && presetSize.checkValidity()) {
            const slot=slots[index];
            slots[index]={...slot,rotation:{...slot.rotation,size:presetSize.valueAsNumber}};
        }
    }
    function showBlockSize() {
        const group=blockGroups[polyrhythmUnifiedBlockGroup(index)];
        unifiedEnabled.checked=group.enabled;
        disableShift.checked=group.disableShift;
        centerBlocks.checked=group.centerBlocks;
        perimeterWidth.value=group.perimeterWidth;
        size.value=group.size;
        size.disabled=!group.enabled;
        presetSize.value=slots[index].rotation.size;
        presetSize.disabled=group.enabled;
        presetSize.closest('.polyrhythm-number-row').hidden=group.enabled;
        steppers.forEach(({update})=>update());
        updateSummaries();
    }
    function updateSummaries() {
        const color = paletteTone.value!=='none'
            ? [getText('save_reset_yes'), getText('polyrhythm_palette_tone_'+paletteTone.value)]
            : [getText('save_reset_no')];
        const values = [
            blockRotationOnly.checked ? '–' : [horizontal,vertical].map(input=>input.value || '–').join(', '),
            [unifiedEnabled.checked ? size : presetSize,skipPercent,steps].map(input=>input.value || '–').join(', '),
            color.join(', ')
        ];
        summaries.forEach((summary,position)=>{
            const title=getText(summary.dataset.label);
            const text=document.createElement('span');
            text.textContent=title;
            if (position<values.length) {
                const value=document.createElement('bdi');
                value.className='polyrhythm-settings-summary-value';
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
        renderSlotIntro();
    }
    function renderSlotIntro() {
        const name=getText('polyrhythm_preset_'+POLYRHYTHM_PRESETS[index].name);
        if (currentMode.textContent!==name) currentMode.textContent=name;
        const circles=polyrhythmUnifiedBlockGroup(index)==='circles';
        setSimulationSettingsHelp(dialog, circles
            ? (blockRotationOnly.checked ? 'polyrhythmCircleRotation' : 'polyrhythmCircles')
            : (blockRotationOnly.checked ? 'polyrhythmSquareRotation' : 'polyrhythm'));
    }
    unifiedEnabled.addEventListener('change',()=>{
        storeBlockFields();
        blockGroups[polyrhythmUnifiedBlockGroup(index)].enabled=unifiedEnabled.checked;
        showBlockSize();
    });
    blockRotationOnly.addEventListener('change',updateBeatFields);
    disableShift.addEventListener('input',()=>{blockGroups[polyrhythmUnifiedBlockGroup(index)].disableShift=disableShift.checked;});
    centerBlocks.addEventListener('input',()=>{blockGroups[polyrhythmUnifiedBlockGroup(index)].centerBlocks=centerBlocks.checked;});
    for (const button of toneButtons) button.addEventListener('change',updatePaletteFields);
    function refreshSettingsSummary() {
        updateSummaries();
        renderReset();
    }
    form.addEventListener('input',refreshSettingsSummary);
    form.addEventListener('change',refreshSettingsSummary);
    function configuredSlots() {
        const current = readValues();
        return slots.map((slot, position) => visibleModes.includes(position)
            ? { ...(position === index ? current : slot), [membershipKey]:cycleChecks[position].checked }
            : slot);
    }
    function renderReset() {
        const group = polyrhythmUnifiedBlockGroup(index);
        let atDefaults = false;
        if (form.checkValidity()) {
            storeBlockFields();
            try {
                const configured = validatePolyrhythmCycle(configuredSlots());
                atDefaults = settingsMatch(blockGroups[group], DEFAULT_POLYRHYTHM_BLOCK_GROUPS[group])
                    && visibleModes.every(position => settingsMatch(configured[position], factorySlots[position]));
            } catch {
                // Invalid drafts can still be restored.
            }
        }
        renderSettingsResetDot(resetButton, getText, atDefaults);
    }
    function readValues() {
        return {
            ...slots[index],
            ratio:{horizontal:horizontal.valueAsNumber,vertical:vertical.valueAsNumber},
            blockRotationOnly:blockRotationOnly.checked,
            rotation:{...slots[index].rotation,skipPercent:skipPercent.valueAsNumber,steps:steps.valueAsNumber},
            ...Object.fromEntries(displayInputs.map(input=>[input.name,input.checked])),
            rotationFramesOnly:rotationFramesOnly.checked,
            noIntermediateColors:noIntermediateColors.checked,
            paletteInfluence:paletteTone.value!=='none',
            circularMean:circularMean.checked,
            paletteAlternate:paletteAlternate.checked,
            paletteTone:lastPaletteTone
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
        circularMean.checked = circular;
        paletteAlternate.checked=slot.paletteAlternate===true;
        lastPaletteTone=tone;
        paletteTone.value=influence?tone:'none';
        updatePaletteFields();
        skipPercent.value=rotation.skipPercent;
        steps.value=rotation.steps;
        updateBeatFields();
        showBlockSize();
        slotButtons.forEach((button,position)=>button.setAttribute('aria-pressed',String(index===position)));
        renderReset();
    }
    function renderLabels() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText(titleKey);
        dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
        toolbar.setAttribute('aria-label',getText('polyrhythm_presets'));
        renderSlotIntro();
        form.querySelector('[data-unified-label]').textContent=getText('polyrhythm_unified_block_size');
        form.querySelector('[data-shift-label]').textContent=getText('polyrhythm_disable_block_shift');
        form.querySelector('[data-center-blocks-label]').textContent=getText('polyrhythm_center_blocks');
        advanced.querySelector('summary').textContent=getText('pulse_engine_tuning');
        slotButtons.forEach((button,position)=>{
            button.title=getText('cycle_position')+' '+(POLYRHYTHM_CYCLE.indexOf(position)+1)+' · '+getText('polyrhythm_preset_'+POLYRHYTHM_PRESETS[position].name);
            button.setAttribute('aria-label',button.title);
            cycleChecks[position].setAttribute('aria-label',getText('polyrhythm_cycle_enabled')+' · '+getText('polyrhythm_preset_'+POLYRHYTHM_PRESETS[position].name));
        });
        updateSummaries();
        for (const [key,label] of displayOptions) form.elements[key].previousElementSibling.textContent=getText(label);
        for (const button of toneButtons) button.nextElementSibling.textContent=getText('polyrhythm_palette_tone_'+button.value);
        for (const [input, key] of [[blockRotationOnly,'polyrhythm_block_rotation_only'], [circularMean,'polyrhythm_circular_mean'], [rotationFramesOnly,'polyrhythm_rotation_frames_only'], [noIntermediateColors,'polyrhythm_no_intermediate_colors'], [paletteAlternate,'polyrhythm_palette_alternate']]) {
            const label = input.closest('label');
            label.querySelector('span').textContent = getText(key);
            label.title = getText(key+'_help');
        }
        for (const {input,minus,plus} of steppers) {
            const key=input===presetSize ? 'size' : input.name;
            const label=getText('polyrhythm_'+(rotationKeys.includes(key)?'rotation_':'')+key);
            input.labels[0].textContent=label;
            minus.setAttribute('aria-label',getText('pulse_step_decrease')+' · '+label);
            plus.setAttribute('aria-label',getText('pulse_step_increase')+' · '+label);
        }
        renderReset();
        dialog.querySelector('[data-cancel]').textContent = getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent = getText('gs_modal_save_close');
    }
    resetButton.onclick = () => {
        const group=polyrhythmUnifiedBlockGroup(index);
        blockGroups[group]={...DEFAULT_POLYRHYTHM_BLOCK_GROUPS[group]};
        for (const position of visibleModes) {
            slots[position] = structuredClone(factorySlots[position]);
            cycleChecks[position].checked = slots[position][membershipKey] ?? slots[position].enabled;
        }
        updateCycleMembership();
        setValues(slots[index]);
    };
    dialog.querySelector('[data-close]').onclick = dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
    dialog.addEventListener('click',event => { if (event.target === dialog) dialog.close(); });
    form.addEventListener('submit',event => {
        event.preventDefault();
        storeBlockFields();
        if (saveCycle(configuredSlots(),index,blockGroups)) dialog.close();
    });
    onLanguageChange(() => { if (dialog.open) renderLabels(); });
    return {
        open() {
            advanced.open=false;
            for (const section of sections) section.open=false;
            const {slots:configured,index:activeIndex,blockGroups:configuredGroups,modes,titleKey:key,membershipKey:field}=getCycle();
            visibleModes=modes;
            titleKey=key;
            if (polyrhythmUnifiedBlockGroup(activeIndex)==='circles') {
                basicGrid.append(...gridOptions);
                advancedGrid.remove();
            } else {
                advancedGrid.append(...gridOptions);
                advanced.querySelector('.polyrhythm-settings-sections').prepend(advancedGrid);
            }
            membershipKey=field;
            slots=[...configured];
            index=activeIndex;
            blockGroups=structuredClone(configuredGroups);
            cycleChecks.forEach((checkbox,position)=>{
                checkbox.checked=slots[position][membershipKey] ?? slots[position].enabled;
                slotButtons[position].parentElement.hidden=!visibleModes.includes(position);
            });
            if (!visibleModes.some(position=>cycleChecks[position].checked)) cycleChecks[visibleModes[0]].checked=true;
            updateCycleMembership();
            setValues(slots[index]);
            renderLabels();
            dialog.showModal();
            focusSettingsHeading(dialog);
        }
    };
}
