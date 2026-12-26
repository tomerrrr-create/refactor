import { bindPickerGestures } from './picker-gestures.js';

const SHOW_INTRO_KEY = 'colorGridIntroShow';

// The upward Gravity mode settles each column independently in descending rank order.
export function tutorialGravityRanks(size, reversed, luminance) {
    const randomFill = new Uint16Array(size * size);
    let seed = 783322;
    for (let i = 0; i < randomFill.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        randomFill[i] = Math.floor(seed / 0x100000000 * reversed.length);
    }
    const luminanceRanks = new Map(luminance.map((color, rank) => [color, rank]));
    const reverseToLuminance = reversed.map(color => luminanceRanks.get(color));
    const ranks = new Uint16Array(randomFill.length);
    const column = new Uint16Array(size);
    for (let x = 0; x < size; x++) {
        for (let y = 0; y < size; y++) column[y] = randomFill[y * size + x];
        column.sort();
        for (let y = 0; y < size; y++) ranks[y * size + x] = reverseToLuminance[column[size - 1 - y]];
    }
    return ranks;
}

export function initializeIntroPreferences() {
    const showIntro = document.getElementById('introShowToggle');
    try { showIntro.checked = localStorage.getItem(SHOW_INTRO_KEY) === 'true'; } catch {}
    showIntro.addEventListener('change', () => {
        try { localStorage.setItem(SHOW_INTRO_KEY, String(showIntro.checked)); } catch {}
    });
    return { showIntro: showIntro.checked };
}

export function createStartupIntro({ board, controls, sort, gravity, actionIcons, read, prepare, startChiFlow, startGravity, showGravity, clearBoard, onEnd, getText }) {
    const guide = document.getElementById('startupIntro');
    const card = document.getElementById('startupIntroCard');
    const instruction = document.getElementById('startupIntroInstruction');
    const action = document.getElementById('startupIntroAction');
    const clear = document.getElementById('startupIntroClear');
    const skip = document.getElementById('startupIntroSkip');
    let stage, baseline, entryFocus, frame = 0, advanceTimer = 0, ready = false;
    let target, describedBy;
    const pointers = new Set();
    const active = () => stage !== undefined;
    const stages = {
        draw: { target: board, action: 'animate', run: startChiFlow },
        flow: { target: board, action: 'gravity', run: startGravity },
        gravity: { target: board, action: 'gravity', run: startGravity },
        sideways: { target: gravity, dimControls: true },
        sort: { target: sort, dimControls: true },
        finish: { target: sort, action: 'done', run: dismiss }
    };

    function positionLabel() {
        if (!active()) return;
        const boardBounds = board.getBoundingClientRect();
        const bounds = target.getBoundingClientRect();
        const width = document.documentElement.clientWidth;
        const height = window.innerHeight;
        const panel = controls.getBoundingClientRect();
        let left = bounds.left + (bounds.width - card.offsetWidth) / 2;
        let top = Math.max(boardBounds.bottom + 8, bounds.top - card.offsetHeight - 10);
        if (top < panel.bottom && top + card.offsetHeight > panel.top) {
            top = panel.bottom + 8 + card.offsetHeight <= height
                ? panel.bottom + 8 : panel.top - card.offsetHeight - 8;
        }
        if (boardBounds.left > card.offsetWidth + 20) {
            left = boardBounds.left - card.offsetWidth - 12;
            top = bounds.top + (bounds.height - card.offsetHeight) / 2;
        }
        card.style.left = Math.max(8, Math.min(width - card.offsetWidth - 8, left)) + 'px';
        card.style.top = Math.max(8, Math.min(height - card.offsetHeight - 8, top)) + 'px';
    }

    function restoreTarget() {
        if (!target) return;
        target.classList.remove('startup-intro-target');
        if (describedBy === null) target.removeAttribute('aria-describedby');
        else target.setAttribute('aria-describedby', describedBy);
    }

    function focus() {
        if (!active()) return;
        ready = true;
        (action.hidden ? target : action).focus({ preventScroll: true });
    }

    function showStage(next) {
        window.clearTimeout(advanceTimer);
        advanceTimer = 0;
        const hadActionFocus = document.activeElement === action || document.activeElement === clear;
        restoreTarget();
        stage = next;
        baseline = read();
        const step = stages[next];
        if (next === 'sideways') showGravity();
        guide.dataset.stage = next;
        controls.classList.toggle('startup-intro-dimmed', Boolean(step.dimControls));
        target = step.target;
        describedBy = target.getAttribute('aria-describedby');
        target.setAttribute('aria-describedby', [describedBy, instruction.id].filter(Boolean).join(' '));
        if (next !== 'finish') target.classList.add('startup-intro-target');
        instruction.textContent = getText('intro_step_' + next);
        action.hidden = !step.action;
        if (step.action) {
            const label = getText('intro_action_' + step.action);
            const icon = actionIcons[step.action]?.cloneNode(true);
            action.replaceChildren(label);
            if (icon) {
                icon.removeAttribute('id');
                icon.setAttribute('aria-hidden', 'true');
                icon.querySelectorAll('[data-chi-star]').forEach(star => star.remove());
                action.prepend(icon);
            }
        }
        clear.hidden = next !== 'draw';
        positionLabel();
        if (ready && hadActionFocus) focus();
    }

    function nextStage() {
        const state = read();
        const gravityRunning = state.playing && state.simulation === 'gravitationalSort';
        if (stage === 'draw' && state.playing && state.simulation === 'sandpile' && state.electric) return 'flow';
        if (stage === 'flow' || stage === 'gravity') {
            if (gravityRunning && state.gravityDirection === 'up') return 'sideways';
            if (stage === 'flow' && state.drawing > baseline.drawing) return 'gravity';
        }
        if (stage === 'sideways' && gravityRunning && state.gravityDirection === 'right') return 'sort';
        if (stage === 'sort' && gravityRunning && state.sort !== baseline.sort) return 'finish';
    }

    function checkAction() {
        frame = 0;
        if (!active() || !ready || pointers.size || advanceTimer || !nextStage()) return;
        advanceTimer = window.setTimeout(() => {
            advanceTimer = 0;
            const next = !pointers.size && nextStage();
            if (next) showStage(next);
        }, 180);
    }

    function scheduleCheck() {
        if (active() && !frame) frame = requestAnimationFrame(checkAction);
    }

    function pointerDown(event) { pointers.add(event.pointerId); }
    function pointerEnded(event) {
        pointers.delete(event.pointerId);
        scheduleCheck();
    }

    function handleKeys(event) {
        if (event.key !== 'Escape' || document.querySelector('dialog[open], .modal-visible')) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        dismiss();
    }

    function dismiss() {
        if (!active()) return;
        const hadFocus = guide.contains(document.activeElement);
        window.clearTimeout(advanceTimer);
        cancelAnimationFrame(frame);
        advanceTimer = frame = 0;
        restoreTarget();
        controls.classList.remove('startup-intro-dimmed');
        stage = target = undefined;
        ready = false;
        guide.hidden = true;
        delete guide.dataset.stage;
        pointers.clear();
        window.removeEventListener('resize', positionLabel);
        window.removeEventListener('scroll', positionLabel, true);
        document.removeEventListener('keydown', handleKeys, true);
        document.removeEventListener('pointerdown', pointerDown, true);
        document.removeEventListener('pointerup', pointerEnded, true);
        document.removeEventListener('pointercancel', pointerEnded, true);
        document.removeEventListener('click', scheduleCheck);
        onEnd();
        if (hadFocus) {
            const returnTarget = entryFocus !== document.body && entryFocus?.getClientRects().length
                ? entryFocus : sort;
            returnTarget.focus({ preventScroll: true });
        }
    }

    bindPickerGestures(action, { canInteract: () => ready, onTap: () => stages[stage]?.run?.() });
    bindPickerGestures(clear, { canInteract: () => ready && stage === 'draw', onTap: clearBoard });
    bindPickerGestures(skip, { canInteract: active, onTap: dismiss });

    function start({ deferFocus = false } = {}) {
        if (active()) return;
        entryFocus = document.activeElement;
        prepare();
        guide.hidden = false;
        clear.textContent = getText('intro_action_clear');
        skip.textContent = getText('intro_skip');
        showStage('draw');
        window.addEventListener('resize', positionLabel);
        window.addEventListener('scroll', positionLabel, true);
        document.addEventListener('keydown', handleKeys, true);
        document.addEventListener('pointerdown', pointerDown, true);
        document.addEventListener('pointerup', pointerEnded, true);
        document.addEventListener('pointercancel', pointerEnded, true);
        document.addEventListener('click', scheduleCheck);
        if (!deferFocus) focus();
    }

    return { start, focus, active, teachesSideways: () => stage === 'sideways' };
}
