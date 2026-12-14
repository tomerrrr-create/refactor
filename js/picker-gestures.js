// Shared interaction for cycling controls with a picker. Mouse drags and touch
// swipes open the same picker; ordinary desktop clicks retain their action.
export function bindPickerGestures(button, {
    onTap, onOpen, onSwipeDown, onSwipeSide, onHold, onExtendedHold, canInteract, canOpen = () => true, canSwipeSide = () => true, canSwipeDown = () => true,
    onSwipeSideFallback, onHorizontalDrag, shouldCommitHorizontalDrag, canStart = () => true, upwardSwipeDistance,
    swipeOnly = () => false, nativeTouchTap = () => false, beforeStart = () => {}, onEnd = () => {}, holdMs = 600, extendedHoldMs = holdMs * 2
}) {
    const TAP_SLOP = 8, SWIPE_DISTANCE = 24, VERTICAL_RATIO = 1.25;
    let active = null, holdTimer = null, extendedHoldTimer = null, suppressClick = false;

    function clearHoldTimers() {
        clearTimeout(holdTimer);
        clearTimeout(extendedHoldTimer);
    }

    function clearGlow() { button.classList.remove('picker-swipe-glow'); }
    function swipeReady(state, direction = -1, minimum = SWIPE_DISTANCE) {
        const distance = (state.currentY - state.y) * direction;
        return !state.held && distance >= minimum &&
            distance >= Math.abs(state.currentX - state.x) * VERTICAL_RATIO;
    }
    function canOpenOnSwipe(state) {
        return onOpen && swipeReady(state, -1, upwardSwipeDistance?.()) && canOpen();
    }
    function sidewaysReady(state) {
        const dx = Math.abs(state.currentX - state.x), dy = Math.abs(state.currentY - state.y);
        return !state.held && dx >= SWIPE_DISTANCE && dx >= dy * 2;
    }
    function releaseCapture(id) {
        if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    }
    function cancel() {
        if (!active) return;
        const id = active.id;
        active = null; suppressClick = true;
        clearHoldTimers(); clearGlow(); releaseCapture(id);
        onEnd();
    }
    function updatePosition(event) {
        const state = active;
        state.currentX = event.clientX; state.currentY = event.clientY;
        if (Math.hypot(state.currentX - state.x, state.currentY - state.y) >= TAP_SLOP) {
            state.moved = true; clearHoldTimers();
        }
        if (shouldCommitHorizontalDrag && state.moved && !state.held) {
            const dx = Math.abs(state.currentX - state.x), dy = Math.abs(state.currentY - state.y);
            if (!state.axis && dx >= dy * 1.5 && !(onSwipeSide && canSwipeSide())) state.axis = 'horizontal';
            if (!state.axis && dy >= dx * 1.5) state.axis = 'vertical';
            if (state.axis === 'horizontal') {
                state.samples.push([event.timeStamp, state.currentX]);
                while (state.samples.length > 1 && event.timeStamp - state.samples[0][0] > 90) state.samples.shift();
            }
        }
        button.classList.toggle('picker-swipe-glow', state.axis !== 'horizontal' && !button.disabled && canInteract() &&
            (canOpenOnSwipe(state) || (!swipeOnly() && ((onSwipeDown && canSwipeDown() && swipeReady(state, 1)) ||
                (onSwipeSide && canSwipeSide() && sidewaysReady(state))))));
    }
    button.addEventListener('pointerdown', event => {
        if (event.isPrimary === false || event.button !== 0 || active || !canStart(event)) return;
        suppressClick = false;
        if (button.disabled || !canInteract()) { suppressClick = true; return; }
        beforeStart();
        active = {
            id: event.pointerId, x: event.clientX, y: event.clientY,
            currentX: event.clientX, currentY: event.clientY,
            touch: event.pointerType === 'touch' || event.pointerType === 'pen',
            moved: false, held: false, samples: shouldCommitHorizontalDrag ? [[event.timeStamp, event.clientX]] : []
        };
        button.setPointerCapture(event.pointerId);
        if (swipeOnly()) return;
        holdTimer = setTimeout(() => {
            if (!active || active.moved) return;
            if (button.disabled || !canInteract() || swipeOnly()) { cancel(); return; }
            active.held = true; clearGlow();
            active.suppressExtendedHold = onHold?.({ touch: active.touch }) === true;
        }, holdMs);
        if (onExtendedHold) {
            extendedHoldTimer = setTimeout(() => {
                if (!active || active.moved || !active.held || active.suppressExtendedHold) return;
                if (button.disabled || !canInteract() || swipeOnly()) { cancel(); return; }
                onExtendedHold();
            }, extendedHoldMs);
        }
    });
    button.addEventListener('pointermove', event => {
        if (!active || active.id !== event.pointerId) return;
        updatePosition(event);
        if (onHorizontalDrag) {
            const dx = active.currentX - active.x, dy = active.currentY - active.y;
            const horizontal = shouldCommitHorizontalDrag ? active.axis === 'horizontal'
                : Math.abs(dx) >= TAP_SLOP && Math.abs(dx) >= Math.abs(dy) * 2;
            const preview = !active.held && horizontal && !button.disabled && canInteract() && !(onSwipeSide && canSwipeSide());
            if (preview || !shouldCommitHorizontalDrag) onHorizontalDrag(preview ? dx : 0);
        }
    });
    button.addEventListener('pointerup', event => {
        if (!active || active.id !== event.pointerId) return;
        updatePosition(event);
        const state = active, horizontal = sidewaysReady(state);
        const direction = state.currentX > state.x ? 1 : -1;
        const drawerDrag = state.axis === 'horizontal';
        const open = !drawerDrag && canOpenOnSwipe(state);
        const shortcuts = !swipeOnly();
        const down = shortcuts && !drawerDrag && onSwipeDown && canSwipeDown() && swipeReady(state, 1);
        const side = shortcuts && onSwipeSide && horizontal && canSwipeSide();
        // CSS zoom geometry differs in older desktop browsers. Ask the browser's
        // hit tester, using the same viewport coordinates as pointer events.
        // Pointer capture alone cannot tell whether release was over the button.
        const hit = state.moved || state.held ? null : document.elementFromPoint(state.currentX, state.currentY);
        const tap = hit === button || (hit !== null && button.contains(hit));
        active = null; clearHoldTimers(); clearGlow(); releaseCapture(state.id);
        const allowed = !button.disabled && canInteract();
        let velocity = 0;
        if (drawerDrag) {
            const [sampleTime, sampleX] = state.samples[0];
            const elapsed = event.timeStamp - sampleTime;
            if (elapsed >= 8) velocity = (state.currentX - sampleX) / elapsed;
        }
        const distance = state.currentX - state.x;
        const useFallback = shortcuts && !open && !down && !side && (shouldCommitHorizontalDrag
            ? drawerDrag && shouldCommitHorizontalDrag(distance, velocity)
            : horizontal && Boolean(onSwipeSideFallback));
        onEnd(allowed && useFallback);
        const handleTouchHere = state.touch && !nativeTouchTap();
        suppressClick = handleTouchHere || !tap;
        if (!allowed) return;
        if (open) onOpen();
        else if (down) onSwipeDown();
        else if (side) onSwipeSide(direction);
        else if (useFallback) onSwipeSideFallback(direction, velocity);
        else if (shortcuts && handleTouchHere && tap) onTap?.();
    });
    button.addEventListener('click', event => {
        // Ignore the compatibility click following a handled pointer gesture.
        // Native/programmatic activation without a pointer stays supported.
        if (suppressClick && (event.detail !== 0 || event.pointerType === 'touch' || event.pointerType === 'pen')) {
            suppressClick = false; return;
        }
        if (!button.disabled && canInteract() && !swipeOnly()) onTap?.();
    });
    button.addEventListener('pointercancel', event => { if (active?.id === event.pointerId) cancel(); });
    button.addEventListener('lostpointercapture', event => { if (active?.id === event.pointerId) cancel(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
    window.addEventListener('blur', cancel);
}
