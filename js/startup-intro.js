import { bindPickerGestures } from './picker-gestures.js';

const QUICK_START_KEY = 'colorGridIntroQuickStart';
const SHOW_INTRO_KEY = 'colorGridIntroShow';
const INTRO_BOARD_SIZE = 249;

export function initializeIntroPreferences() {
    const quickStart = document.getElementById('introQuickStartToggle');
    const showIntro = document.getElementById('introShowToggle');
    for (const [input, key] of [[quickStart, QUICK_START_KEY], [showIntro, SHOW_INTRO_KEY]]) {
        try { input.checked = localStorage.getItem(key) === 'true'; } catch {}
        input.addEventListener('change', () => {
            try { localStorage.setItem(key, String(input.checked)); } catch {}
        });
    }
    showIntro.disabled = false;
    return { quickStart: quickStart.checked, showIntro: showIntro.checked };
}

export function introStartupSettings(settings) {
    return { ...settings, boardSize: INTRO_BOARD_SIZE, fill: 'dark', separatorPx: 0, sortMethod: 'luminance',
        brushColor: 'darkest', brushMode: 'continuous', interfaceMode: 'simulation' };
}

// Actions are reported by the existing controls: the guide never performs the lesson for the user.
export function createStartupIntro({ board, controls, color, palette, gravity, step, play, symmetry, undo, redo, magnet,
    openColors, openPalettes, colorPicker, palettePicker, read, showGravity, showMagnet, prepare, getText }) {
    const guide = document.getElementById('startupIntro');
    const card = document.getElementById('startupIntroCard');
    const instruction = document.getElementById('startupIntroInstruction');
    const next = document.getElementById('startupIntroNext');
    const skip = document.getElementById('startupIntroSkip');
    const explore = document.getElementById('startupIntroExplore');
    const stages = [
        { id:'palette-tap', button:palette },
        { id:'palette-open', button:palette, picker:palettePicker, open:openPalettes },
        { id:'color-tap', button:color },
        { id:'color-hold', button:color },
        { id:'color-open', button:color, picker:colorPicker, open:openColors },
        { id:'size', button:color },
        { id:'draw', button:board },
        { id:'gravity', button:gravity },
        { id:'step', button:step },
        { id:'play', button:play },
        { id:'pause', button:play },
        { id:'explore', button:symmetry, choice:true },
        { id:'symmetry', button:symmetry },
        { id:'symmetry-draw', button:board },
        { id:'symmetry-next', button:symmetry },
        { id:'symmetry-draw-again', button:board },
        { id:'undo', button:undo },
        { id:'redo', button:redo },
        { id:'magnet', button:magnet },
        { id:'magnet-play', button:play },
        { id:'magnet-pause', button:play }
    ];
    const blocked = new Set();
    let stage = -1, ready = false, complete = false, pickerOpened = false;
    let describedBy = null, baseline, entryFocus, positionTimer;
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
        if (current().choice) next.focus({preventScroll:true});
        else if (current().button !== board) current().button.focus({preventScroll:true});
    }
    function restoreStage() {
        if (!active()) return;
        const button = current().button;
        button.classList.remove('startup-intro-target');
        if (describedBy === null) button.removeAttribute('aria-describedby');
        else button.setAttribute('aria-describedby', describedBy);
    }
    function notify(action) {
        if (!active() || !ready || action !== current().id) return;
        complete = true;
        next.disabled = false;
        positionLabel();
    }
    function checkAction() {
        if (!active() || !ready) return;
        const state = read(), id = current().id;
        if (['pause','magnet-pause'].includes(id) && state.playing) {
            complete = false; next.disabled = true; return;
        }
        if ((id === 'gravity' && state.gravity) ||
            (id === 'step' && state.edits > baseline.edits) ||
            (id === 'play' && state.playing) || (id === 'pause' && !state.playing) ||
            (['draw','symmetry-draw','symmetry-draw-again'].includes(id) && state.edits > baseline.edits) ||
            (['symmetry','symmetry-next'].includes(id) && state.symmetry !== 'off' && state.symmetry !== baseline.symmetry) ||
            (id === 'undo' && state.history < baseline.history) ||
            (id === 'redo' && state.future < baseline.future) ||
            (id === 'magnet' && state.magnet) ||
            (id === 'magnet-play' && state.playing) ||
            (id === 'magnet-pause' && !state.playing)) notify(id);
    }
    function showStage(index) {
        clearTimeout(positionTimer); pickerObserver.disconnect(); restoreStage();
        stage = index;
        if (stage === stages.length) { stage--; dismiss(); return; }
        complete = false; pickerOpened = false; next.disabled = true;
        guide.dataset.stage = current().id;
        if (current().id === 'gravity') showGravity();
        if (current().id === 'magnet') showMagnet();
        if (current().choice) { complete = true; next.disabled = false; }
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
        const nextLabel = getText(current().choice ? 'intro_discover_symmetry' : 'intro_next');
        next.setAttribute('aria-label', nextLabel); next.title = nextLabel;
        card.hidden = false; skip.hidden = false; baseline = read();
        positionLabel(); positionTimer = setTimeout(positionLabel, 300);
        if (ready) { focus(); checkAction(); }
    }
    function dismiss() {
        if (!active()) return;
        const focused = guide.contains(document.activeElement);
        const returnTarget = entryFocus && entryFocus !== document.body && entryFocus.getClientRects().length
            ? entryFocus : (current().button === board ? palette : current().button);
        clearTimeout(positionTimer); pickerObserver.disconnect(); restoreStage();
        stage = -1; ready = false; guide.hidden = true; delete guide.dataset.stage;
        board.classList.remove('startup-intro-board');
        blocked.forEach(element => { element.inert = false; }); blocked.clear();
        window.removeEventListener('resize', positionLabel);
        window.removeEventListener('scroll', positionLabel, true);
        document.removeEventListener('keydown', handleKeys, true);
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
            const targets = current().choice ? [next, skip] : [current().button === board ? null : current().button, complete ? next : null, skip].filter(Boolean);
            const index = targets.indexOf(document.activeElement);
            event.preventDefault(); targets[(index + (event.shiftKey ? targets.length - 1 : 1)) % targets.length].focus({preventScroll:true});
        }
    }
    // Use the same pointer/keyboard activation as the real controls. Touch
    // progression must not depend on a compatibility click after a drawn stroke.
    bindPickerGestures(next, {canInteract:() => active() && complete,
        onTap:() => showStage(stage + 1)});
    bindPickerGestures(skip, {canInteract:active, onTap:dismiss});
    for (const button of [gravity, step, play, symmetry, undo, redo, magnet]) {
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
        if (!deferFocus) focus();
    }
    return {start,focus,active,openPicker,notify};
}
