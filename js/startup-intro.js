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

export function createStartupIntro({
    board, controls, sort, gravity, chi, magnet, brush, brightness, play, palette, invert, random, undo,
    actionIcons, read, prepare, startChiFlow, startGravity, startMagnet, selectAnchor,
    startLife, startBrightness, switchToContrast, revealControl, onEnd, getText
}) {
    const guide = document.getElementById('startupIntro');
    const card = document.getElementById('startupIntroCard');
    const instruction = document.getElementById('startupIntroInstruction');
    const action = document.getElementById('startupIntroAction');
    const skip = document.getElementById('startupIntroSkip');
    let stage, baseline, entryFocus, frame = 0, advanceTimer = 0, ready = false;
    let target, spotlight, describedBy;
    const pointers = new Set();
    const active = () => stage !== undefined;
    const stages = {
        draw: { target: board, spot: chi, action: 'animate', run: startChiFlow, square: true, shortcut: true },
        flow: { target: board, spot: gravity, action: 'gravity', run: startGravity, square: true, shortcut: true },
        gravity: { target: board, spot: gravity, action: 'gravity', run: startGravity, square: true, shortcut: true },
        sideways: { target: gravity, spot: gravity },
        sort: { target: sort, spot: sort, glow: true },
        magnet: { target: board, spot: magnet, action: 'magnet', run: startMagnet, square: true, shortcut: true },
        anchor: { target: brush, action: 'anchor', run: selectAnchor },
        magnetDraw: { target: board },
        magnetModes: { target: magnet, spot: magnet, action: 'continue', run: () => showStage('life') },
        life: { target: board, action: 'life', run: startLife },
        brightness: { target: board, spot: brightness, action: 'brightness', run: startBrightness, square: true, shortcut: true },
        contrast: { target: brightness, spot: brightness, action: 'contrast', run: switchToContrast, toolbarOnly: true },
        pause: { target: play, spot: play, frame: true },
        palette: { target: palette, spot: palette, frame: true },
        invert: { target: invert, spot: invert },
        random: { target: random, spot: random },
        undo: { target: undo, spot: undo },
        finish: { target: palette, action: 'done', run: dismiss }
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
        if (stage === 'finish') {
            left = boardBounds.left + (boardBounds.width - card.offsetWidth) / 2;
            top = boardBounds.top + (boardBounds.height - card.offsetHeight) / 2;
        } else if (boardBounds.left > card.offsetWidth + 20) {
            left = boardBounds.left - card.offsetWidth - 12;
            top = bounds.top + (bounds.height - card.offsetHeight) / 2;
        } else if (top < panel.bottom && top + card.offsetHeight > panel.top) {
            top = panel.bottom + 8 + card.offsetHeight <= height
                ? panel.bottom + 8 : panel.top - card.offsetHeight - 8;
        }
        card.style.left = Math.max(8, Math.min(width - card.offsetWidth - 8, left)) + 'px';
        card.style.top = Math.max(8, Math.min(height - card.offsetHeight - 8, top)) + 'px';
    }

    function restoreTarget() {
        if (!target) return;
        target.classList.remove('startup-intro-target');
        spotlight?.classList.remove('startup-intro-spotlight', 'startup-intro-glow', 'startup-intro-frame');
        spotlight = undefined;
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
        const hadActionFocus = document.activeElement === action;
        restoreTarget();
        stage = next;
        baseline = read();
        const step = stages[next];
        if (step.spot) revealControl(step.spot);
        const targetVisible = step.target.getClientRects().length > 0;
        guide.dataset.stage = next;
        target = targetVisible ? step.target : board;
        if (step.spot?.getClientRects().length) {
            spotlight = step.spot;
            spotlight.classList.add('startup-intro-spotlight');
            spotlight.classList.toggle('startup-intro-glow', Boolean(step.glow));
            spotlight.classList.toggle('startup-intro-frame', Boolean(step.frame));
        }
        controls.classList.toggle('startup-intro-dimmed', Boolean(spotlight));
        brush.classList.toggle('startup-intro-target', next === 'finish');
        describedBy = target.getAttribute('aria-describedby');
        target.setAttribute('aria-describedby', [describedBy, instruction.id].filter(Boolean).join(' '));
        target.classList.add('startup-intro-target');
        instruction.textContent = getText('intro_step_' + next);
        action.hidden = !step.action || (step.toolbarOnly && targetVisible);
        action.classList.toggle('startup-intro-square-action', Boolean(step.square));
        if (!action.hidden) {
            const label = getText('intro_action_' + step.action);
            const icon = actionIcons[step.action]?.cloneNode(true);
            action.replaceChildren(label);
            if (icon) {
                icon.removeAttribute('id');
                icon.style.removeProperty('display');
                icon.setAttribute('aria-hidden', 'true');
                icon.querySelectorAll('[data-chi-star], [data-brightness-icon="contrast"]').forEach(detail => detail.remove());
                if (step.square) {
                    const tile = document.createElement('span');
                    tile.className = 'startup-intro-action-tile';
                    tile.append(icon);
                    action.append(tile);
                } else action.prepend(icon);
            }
        }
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
        if (stage === 'sort' && gravityRunning && state.sort !== baseline.sort) return 'magnet';
        const magnetRunning = state.playing && state.simulation === 'magnet';
        if (stage === 'magnet' && magnetRunning) return 'anchor';
        if (stage === 'anchor' && magnetRunning && state.anchorSelections > baseline.anchorSelections) return 'magnetDraw';
        if (stage === 'magnetDraw' && magnetRunning && state.drawing > baseline.drawing) return 'magnetModes';
        if (stage === 'life' && state.playing && state.simulation === 'gameOfLife') return 'brightness';
        const brightnessRunning = state.playing && state.simulation === 'brightnessEvo';
        if (stage === 'brightness' && brightnessRunning && state.brightness === 'brightness') return 'contrast';
        if (stage === 'contrast' && brightnessRunning && state.brightness === 'contrast') return 'pause';
        if (stage === 'pause' && !state.playing) return 'palette';
        if (stage === 'palette' && state.palette !== baseline.palette) return 'invert';
        if (stage === 'invert' && state.invert > baseline.invert) return 'random';
        if (stage === 'random' && state.random > baseline.random) return 'undo';
        if (stage === 'undo' && state.undo > baseline.undo) return 'finish';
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
        brush.classList.remove('startup-intro-target');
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
    bindPickerGestures(skip, { canInteract: active, onTap: dismiss });

    function start({ deferFocus = false } = {}) {
        if (active()) return;
        entryFocus = document.activeElement;
        prepare();
        guide.hidden = false;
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

    function activateControl(button) {
        const step = stages[stage];
        if (!ready || !step?.shortcut || button !== step.spot) return false;
        step.run();
        return true;
    }

    return { start, focus, active, activateControl, teachesSideways: () => stage === 'sideways',
        teachesAnchor: () => stage === 'anchor' };
}
