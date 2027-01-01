import { SORT_MODES } from './colors.js';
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

function fillFinaleSymbols(art, sortSymbols) {
    const symbols = [
        ['tornado', '#btnInk [data-vortices-icon="tornado"]'],
        ['squares', '#btnPolyrhythm > svg', '[data-polyrhythm-icon="1"]'],
        ['diamond', '#iconSpiralRadial'],
        ['circles', '#btnPolyrhythm > svg', '[data-polyrhythm-icon="4"]'],
        ['tree', '#btnTree > svg', '.tree-f-icon']
    ];
    for (const [name, selector, part] of symbols) {
        const source = document.querySelector(selector);
        const icon = source.cloneNode(!part);
        if (part) {
            const glyph = source.querySelector(part).cloneNode(true);
            glyph.removeAttribute('display');
            icon.append(glyph);
        }
        icon.removeAttribute('id');
        icon.removeAttribute('style');
        icon.dataset.finaleSymbol = name;
        art.append(icon);
    }
    for (const { method, icon } of SORT_MODES) {
        const symbol = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        symbol.setAttribute('viewBox', '0 0 24 24');
        symbol.dataset.finaleSort = method;
        symbol.innerHTML = icon;
        sortSymbols.append(symbol);
    }
}

export function createStartupIntro({
    board, controls, sort, gravity, chi, magnet, brush, brightness, play, palette, invert, random, undo,
    actionIcons, read, prepare, startChiFlow, startGravity, startMagnet, selectAnchor,
    startLife, startBrightness, switchToContrast, revealControl, onEnd, onComplete, getText
}) {
    const guide = document.getElementById('startupIntro');
    const card = document.getElementById('startupIntroCard');
    const app = controls.closest('#appContainer');
    const instruction = document.getElementById('startupIntroInstruction');
    const action = document.getElementById('startupIntroAction');
    const skip = document.getElementById('startupIntroSkip');
    const finaleArt = document.getElementById('startupIntroFinaleArt');
    const finaleTitle = document.getElementById('startupIntroFinaleTitle');
    const finaleSort = document.getElementById('startupIntroSortSymbols');
    const finaleNote = document.getElementById('startupIntroFinaleNote');
    fillFinaleSymbols(finaleArt, finaleSort);
    let stage, baseline, entryFocus, frame = 0, advanceTimer = 0, ready = false;
    let target, spotlight, describedBy, inertBefore;
    const pointers = new Set();
    const active = () => stage !== undefined;
    const stages = {
        draw: { target: board, spot: chi, action: 'animate', run: startChiFlow, square: true, shortcut: true },
        flow: { target: board, spot: gravity, action: 'gravity', run: startGravity, square: true, shortcut: true },
        gravity: { target: board, spot: gravity, action: 'gravity', run: startGravity, square: true, shortcut: true },
        sideways: { target: gravity, spot: gravity },
        sort: { target: sort, spot: sort, pulse: true },
        magnet: { target: board, spot: magnet, action: 'magnet', run: startMagnet, square: true, shortcut: true },
        anchor: { target: brush, spot: brush, action: 'anchor', run: selectAnchor, pulse: true },
        magnetDraw: { target: board },
        magnetModes: { target: magnet, spot: magnet, action: 'continue', run: () => showStage('life') },
        life: { target: board, action: 'life', run: startLife },
        brightness: { target: board, spot: brightness, action: 'brightness', run: startBrightness, square: true, shortcut: true },
        contrast: { target: brightness, spot: brightness, action: 'contrast', run: switchToContrast, toolbarOnly: true },
        pause: { target: play, spot: play, pulse: true },
        palette: { target: palette, spot: palette, pulse: true },
        invert: { target: invert, spot: invert, pulse: true },
        random: { target: random, spot: random, pulse: true },
        undo: { target: undo, spot: undo, pulse: true },
        finish: { target: board, action: 'done', run: complete }
    };

    function setLessonDock(docked) {
        if (card.classList.contains('startup-intro-dock') === docked) return;
        const focused = document.activeElement;
        const restoreFocus = card.contains(focused);
        card.classList.toggle('startup-intro-dock', docked);
        guide.classList.toggle('startup-intro-has-dock', docked);
        if (docked) {
            controls.after(card);
            app.classList.add('startup-intro-scroll');
        } else {
            app.scrollTop = 0;
            app.classList.remove('startup-intro-scroll');
            guide.insertBefore(card, skip);
        }
        if (restoreFocus) focused.focus({ preventScroll: true });
    }

    function positionLabel() {
        if (!active() || card.classList.contains('startup-intro-dock')) return;
        const width = document.documentElement.clientWidth;
        const narrow = width < 768;
        if (narrow && (stage === 'magnet' || stage === 'brightness')) {
            setLessonDock(true);
            return;
        }
        const boardBounds = board.getBoundingClientRect();
        const bounds = target.getBoundingClientRect();
        const height = window.innerHeight;
        const panel = controls.getBoundingClientRect();
        const cardWidth = card.offsetWidth;
        const cardHeight = card.offsetHeight;
        let left = bounds.left + (bounds.width - cardWidth) / 2;
        let top = Math.max(boardBounds.bottom + 8, bounds.top - cardHeight - 10);
        if (stage === 'finish') {
            left = boardBounds.left + (boardBounds.width - cardWidth) / 2;
            top = boardBounds.top + (boardBounds.height - cardHeight) / 2;
        } else if (boardBounds.left > cardWidth + 20) {
            left = boardBounds.left - cardWidth - 12;
            top = bounds.top + (bounds.height - cardHeight) / 2;
        } else if (top < panel.bottom && top + cardHeight > panel.top) {
            top = panel.bottom + 8 + cardHeight <= height
                ? panel.bottom + 8 : panel.top - cardHeight - 8;
        }
        left = Math.max(8, Math.min(width - cardWidth - 8, left));
        top = Math.max(8, Math.min(height - cardHeight - 8, top));
        const mobileLayout = narrow || window.matchMedia('(pointer: coarse)').matches;
        const coversBoard = left < boardBounds.right && left + cardWidth > boardBounds.left &&
            top < boardBounds.bottom && top + cardHeight > boardBounds.top;
        if (stage !== 'finish' && mobileLayout && coversBoard) {
            setLessonDock(true);
            return;
        }
        card.style.left = left + 'px';
        card.style.top = top + 'px';
    }

    function relayoutLabel() {
        // Keep a docked card in the scroll flow until the stage or viewport changes.
        setLessonDock(false);
        positionLabel();
    }

    function restoreTarget() {
        if (!target) return;
        target.classList.remove('startup-intro-target');
        spotlight?.classList.remove('startup-intro-spotlight', 'startup-intro-pulse');
        spotlight = undefined;
        if (describedBy === null) target.removeAttribute('aria-describedby');
        else target.setAttribute('aria-describedby', describedBy);
    }

    function focus() {
        if (!active()) return;
        ready = true;
        (action.hidden ? target : action).focus({ preventScroll: true });
    }

    function setFinale(active) {
        for (const element of [finaleArt, finaleTitle, finaleSort, finaleNote]) element.hidden = !active;
        skip.hidden = active;
        controls.classList.toggle('startup-intro-finale-dim', active);
        if (active) {
            inertBefore = { controls: controls.inert, board: board.inert };
            controls.inert = board.inert = true;
            card.setAttribute('role', 'dialog');
            card.setAttribute('aria-modal', 'true');
            card.setAttribute('aria-labelledby', finaleTitle.id);
            card.setAttribute('aria-describedby', instruction.id);
            action.setAttribute('aria-describedby', finaleNote.id);
            finaleTitle.textContent = getText('intro_finish_title');
            finaleNote.textContent = getText('intro_finish_reset');
        } else {
            if (inertBefore) {
                controls.inert = inertBefore.controls;
                board.inert = inertBefore.board;
                inertBefore = undefined;
            }
            controls.classList.remove('startup-intro-finale-reveal');
            action.removeAttribute('aria-describedby');
            for (const name of ['role', 'aria-modal', 'aria-labelledby', 'aria-describedby']) card.removeAttribute(name);
        }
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
            spotlight.classList.toggle('startup-intro-pulse', Boolean(step.pulse));
        }
        controls.classList.toggle('startup-intro-dimmed', Boolean(spotlight));
        setFinale(next === 'finish');
        describedBy = target.getAttribute('aria-describedby');
        target.setAttribute('aria-describedby', [describedBy, instruction.id].filter(Boolean).join(' '));
        if (next !== 'finish') target.classList.add('startup-intro-target');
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
        relayoutLabel();
        if (ready && (hadActionFocus || next === 'finish')) focus();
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
        if (stage === 'finish' && event.key === 'Tab') {
            event.preventDefault();
            action.focus({ preventScroll: true });
        }
        if (event.key !== 'Escape' || document.querySelector('dialog[open], .modal-visible')) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (stage === 'finish') complete();
        else dismiss();
    }

    async function complete() {
        if (!ready || stage !== 'finish') return;
        ready = false;
        const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
        onComplete();
        if (motion) {
            controls.classList.add('startup-intro-finale-reveal');
            const exit = card.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: .97 }], { duration: 420, easing: 'ease-in-out', fill: 'forwards' });
            await exit.finished.catch(() => {});
            dismiss(play);
            exit.cancel();
        } else dismiss(play);
    }

    function dismiss(returnTo) {
        if (!active()) return;
        const hadFocus = guide.contains(document.activeElement) || card.contains(document.activeElement);
        window.clearTimeout(advanceTimer);
        cancelAnimationFrame(frame);
        advanceTimer = frame = 0;
        restoreTarget();
        setFinale(false);
        setLessonDock(false);
        controls.classList.remove('startup-intro-dimmed');
        stage = target = undefined;
        ready = false;
        guide.hidden = true;
        delete guide.dataset.stage;
        pointers.clear();
        window.removeEventListener('resize', relayoutLabel);
        window.removeEventListener('scroll', positionLabel, true);
        document.removeEventListener('keydown', handleKeys, true);
        document.removeEventListener('pointerdown', pointerDown, true);
        document.removeEventListener('pointerup', pointerEnded, true);
        document.removeEventListener('pointercancel', pointerEnded, true);
        document.removeEventListener('click', scheduleCheck);
        onEnd();
        if (hadFocus) {
            const returnTarget = returnTo ?? (entryFocus !== document.body && entryFocus?.getClientRects().length
                ? entryFocus : sort);
            returnTarget.focus({ preventScroll: true });
        }
    }

    bindPickerGestures(action, { canInteract: () => ready, onTap: () => stages[stage]?.run?.() });
    bindPickerGestures(skip, { canInteract: () => active() && stage !== 'finish', onTap: () => dismiss() });

    function start({ deferFocus = false } = {}) {
        if (active()) return;
        entryFocus = document.activeElement;
        prepare();
        guide.hidden = false;
        skip.textContent = getText('intro_skip');
        showStage('draw');
        window.addEventListener('resize', relayoutLabel);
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
