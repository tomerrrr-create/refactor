import { bindPickerGestures } from './picker-gestures.js';

const SHOW_INTRO_KEY = 'colorGridIntroShow';

export function initializeIntroPreferences() {
    const showIntro = document.getElementById('introShowToggle');
    try { showIntro.checked = localStorage.getItem(SHOW_INTRO_KEY) === 'true'; } catch {}
    showIntro.addEventListener('change', () => {
        try { localStorage.setItem(SHOW_INTRO_KEY, String(showIntro.checked)); } catch {}
    });
    return { showIntro: showIntro.checked };
}

// The lesson observes real controls. Only the user's actions change artwork or recipes.
export function createStartupIntro({ board, controls, color, palette, gravity, step, play, sort, symmetry, undo, redo, magnet,
    openColors, openPalettes, colorPicker, palettePicker, read, showGravity, showMagnet, prepare, getText }) {
    const guide = document.getElementById('startupIntro');
    const card = document.getElementById('startupIntroCard');
    const instruction = document.getElementById('startupIntroInstruction');
    const skip = document.getElementById('startupIntroSkip');
    const explore = document.getElementById('startupIntroExplore');
    const stages = [
        { id:'palette-tap', button:palette },
        { id:'palette-open', button:palette, picker:palettePicker, open:openPalettes },
        { id:'color-tap', button:color },
        { id:'color-open', button:color, picker:colorPicker, open:openColors },
        { id:'gravity', button:gravity },
        { id:'step', button:step },
        { id:'play', button:play, delay:600 },
        { id:'magnet', button:magnet, delay:600 },
        { id:'sort', button:sort },
        { id:'color-hold', button:color },
        { id:'draw', button:board, delay:600 },
        { id:'pause', button:play },
        { id:'explore', button:symmetry, choice:true },
        { id:'symmetry', button:symmetry },
        { id:'symmetry-draw', button:board },
        { id:'symmetry-next', button:symmetry },
        { id:'symmetry-draw-again', button:board },
        { id:'undo', button:undo },
        { id:'redo', button:redo }
    ];
    const blocked = new Set(), pointers = new Set();
    let stage = -1, ready = false, complete = false, pickerOpened = false;
    let describedBy = null, baseline, entryFocus, positionTimer, advanceTimer;
    const active = () => stage >= 0;
    const current = () => stages[stage];
    const pickerVisible = () => current()?.picker?.classList.contains('modal-visible');
    const pickerObserver = new MutationObserver(() => {
        if (!active() || pickerVisible()) return;
        card.hidden = false; skip.hidden = false;
        if (pickerOpened) notify(current().id);
        positionLabel();
    });
    function positionLabel() {
        if (!active()) return;
        const bounds = current().button.getBoundingClientRect();
        const viewport = document.documentElement.clientWidth;
        const boardBounds = board.getBoundingClientRect();
        let left = Math.max(8, Math.min(viewport - card.offsetWidth - 8,
            bounds.left + (bounds.width - card.offsetWidth) / 2));
        let top = Math.max(boardBounds.bottom + 8, bounds.top - card.offsetHeight - 10);
        if (current().button !== board && top < bounds.bottom && top + card.offsetHeight > bounds.top) top = bounds.bottom + 10;
        if (boardBounds.left > card.offsetWidth + 20) {
            left = boardBounds.left - card.offsetWidth - 12;
            top = bounds.top - card.offsetHeight / 2;
        }
        if (top + card.offsetHeight > window.innerHeight - 8) top = Math.max(8, bounds.top - card.offsetHeight - 10);
        top = Math.max(8, Math.min(window.innerHeight - card.offsetHeight - 8, top));
        card.style.left = left + 'px'; card.style.top = top + 'px';
    }
    function focus() {
        if (!active()) return;
        ready = true;
        if (current().choice) explore.focus({preventScroll:true});
        else if (current().button !== board) current().button.focus({preventScroll:true});
    }
    function restoreStage() {
        if (!active()) return;
        const button = current().button;
        button.classList.remove('startup-intro-target');
        if (describedBy === null) button.removeAttribute('aria-describedby');
        else button.setAttribute('aria-describedby', describedBy);
    }
    function scheduleAdvance() {
        clearTimeout(advanceTimer);
        if (!active() || !complete || current().choice || pointers.size) return;
        const previous = stage;
        advanceTimer = setTimeout(() => {
            if (stage === previous && complete && !pointers.size) showStage(stage + 1);
        }, current().delay ?? 180);
    }
    function pointerDown(event) { pointers.add(event.pointerId); }
    function pointerEnded(event) { pointers.delete(event.pointerId); scheduleAdvance(); }
    function notify(action) {
        if (!active() || !ready || action !== current().id || complete) return;
        complete = true;
        scheduleAdvance();
    }
    function checkAction() {
        if (!active() || !ready) return;
        const state = read(), id = current().id;
        // A quick second tap must not advance after undoing the requested live state.
        if ((id === 'pause' && state.playing) ||
            (id === 'play' && !state.playing) ||
            (id === 'magnet' && (!state.magnet || !state.playing)) ||
            (id === 'sort' && state.sort !== 'reversed')) {
            complete = false; clearTimeout(advanceTimer); return;
        }
        if ((id === 'gravity' && state.gravity) ||
            (id === 'step' && state.edits > baseline.edits) ||
            (id === 'play' && state.playing) || (id === 'pause' && !state.playing) ||
            (['draw','symmetry-draw','symmetry-draw-again'].includes(id) && state.drawing > baseline.drawing) ||
            (['symmetry','symmetry-next'].includes(id) && state.symmetry !== 'off' && state.symmetry !== baseline.symmetry) ||
            (id === 'undo' && state.history < baseline.history) ||
            (id === 'redo' && state.future < baseline.future) ||
            (id === 'magnet' && state.magnet && state.playing) ||
            (id === 'sort' && state.sort === 'reversed')) notify(id);
    }
    function showStage(index) {
        clearTimeout(advanceTimer); clearTimeout(positionTimer); pickerObserver.disconnect(); restoreStage();
        if (index === stages.length) { dismiss(); return; }
        stage = index;
        complete = false; pickerOpened = false;
        guide.dataset.stage = current().id;
        if (current().id === 'gravity') showGravity();
        if (current().id === 'magnet') showMagnet();
        explore.hidden = !current().choice;
        explore.textContent = getText('intro_discover_symmetry');
        skip.textContent = getText(current().choice ? 'intro_continue_alone' : 'intro_skip');
        for (const element of [board, ...controls.children]) {
            if (element === current().button && !current().choice) {
                if (blocked.delete(element)) element.inert = false;
            } else if (!element.inert) { element.inert = true; blocked.add(element); }
        }
        describedBy = current().button.getAttribute('aria-describedby');
        current().button.setAttribute('aria-describedby', [describedBy,instruction.id].filter(Boolean).join(' '));
        if (!current().choice) current().button.classList.add('startup-intro-target');
        instruction.textContent = getText('intro_step_' + current().id.replaceAll('-','_'));
        card.hidden = false; skip.hidden = false; baseline = read();
        positionLabel(); positionTimer = setTimeout(positionLabel, 300);
        if (ready) { focus(); checkAction(); }
    }
    function dismiss() {
        if (!active()) return;
        const focused = guide.contains(document.activeElement);
        const returnTarget = entryFocus && entryFocus !== document.body && entryFocus.getClientRects().length
            ? entryFocus : (current().button === board ? palette : current().button);
        clearTimeout(advanceTimer); clearTimeout(positionTimer); pickerObserver.disconnect(); restoreStage();
        stage = -1; ready = false; complete = false; guide.hidden = true; delete guide.dataset.stage;
        board.classList.remove('startup-intro-board'); pointers.clear();
        blocked.forEach(element => { element.inert = false; }); blocked.clear();
        window.removeEventListener('resize', positionLabel);
        window.removeEventListener('scroll', positionLabel, true);
        document.removeEventListener('keydown', handleKeys, true);
        document.removeEventListener('pointerdown', pointerDown, true);
        document.removeEventListener('pointerup', pointerEnded, true);
        document.removeEventListener('pointercancel', pointerEnded, true);
        if (focused) returnTarget.focus?.({preventScroll:true});
    }
    function openPicker(button, open) {
        if (!active()) { open(); return; }
        if (!ready || current().button !== button || !current().picker || pickerVisible()) return;
        open();
        if (!pickerVisible()) return;
        pickerOpened = true; card.hidden = true; skip.hidden = true;
        pickerObserver.observe(current().picker, {attributes:true,attributeFilter:['class']});
    }
    function handleKeys(event) {
        if (!active() || !ready || pickerVisible() || document.querySelector('dialog[open], .modal-visible')) return;
        if (event.key === 'Escape') {
            event.preventDefault(); event.stopImmediatePropagation(); dismiss();
        } else if (event.key === 'ArrowUp' && current().open && document.activeElement === current().button) {
            event.preventDefault(); openPicker(current().button, current().open);
        } else if (event.key === 'Tab') {
            const targets = current().choice ? [explore, skip] : [current().button === board ? null : current().button, skip].filter(Boolean);
            const index = targets.indexOf(document.activeElement);
            event.preventDefault(); targets[(index + (event.shiftKey ? targets.length - 1 : 1)) % targets.length].focus({preventScroll:true});
        }
    }
    bindPickerGestures(explore, {canInteract:() => active() && current().choice,
        onTap:() => showStage(stage + 1)});
    bindPickerGestures(skip, {canInteract:active, onTap:dismiss});
    for (const button of [gravity, step, play, sort, symmetry, undo, redo, magnet]) {
        for (const event of ['click','pointerup']) button.addEventListener(event, () => requestAnimationFrame(checkAction));
    }
    board.addEventListener('pointerup', () => requestAnimationFrame(checkAction));
    function start({deferFocus=false}={}) {
        if (active()) return;
        entryFocus = document.activeElement; prepare(); guide.hidden = false;
        board.classList.add('startup-intro-board'); showStage(0);
        window.addEventListener('resize', positionLabel);
        window.addEventListener('scroll', positionLabel, true);
        document.addEventListener('keydown', handleKeys, true);
        document.addEventListener('pointerdown', pointerDown, true);
        document.addEventListener('pointerup', pointerEnded, true);
        document.addEventListener('pointercancel', pointerEnded, true);
        if (!deferFocus) focus();
    }
    return {start,focus,active,openPicker,notify};
}
