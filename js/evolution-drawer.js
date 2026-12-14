import { SIMULATION_DRAWER_COLORS, getDrawerColor, getThemeColorLabel, resetDrawerColors, setDrawerColor } from './simulation-theme.js';
import { focusSettingsHeading } from './dialog-focus.js';
import { bindPickerGestures } from './picker-gestures.js';
import { PALETTES } from './data/palettes.js';
import { EVOLUTION_CATALOG, DEFAULT_EVOLUTION_LAYOUT, INTERNAL_NAV_SLOTS, EVOLUTION_PAGE_SIZE, EVOLUTION_DRAWER_SLOT_COUNT, validateEvolutionSlots, moveEvolutionSlot, evolutionControlId, evolutionSlotOrder, DRAWER_NAME_OPTIONS, MAX_DRAWER_NAME_LENGTH, normalizeCustomDrawerName, loadDrawerNames, persistDrawerNames, COMBINED_PATTERN_MEMBERS, parkTessellationModes } from './evolution-drawer-settings.js';

export function createEvolutionDrawer({controls,getSlots,getDefaultSlots=()=>DEFAULT_EVOLUTION_LAYOUT,getActive,isRunning,canNavigate,canFollowMacro,canEdit,isVisible=()=>true,showPatterns=()=>false,getLabelKey=entry=>entry.key,combinePatterns=()=>false,getTessellationHomes=()=>({}),onSave,onResetCycles,onPresentationChange,getText,getLang,onLanguageChange}) {
    const trigger=document.createElement('button');
    trigger.id='btnEvolutionDrawerInternal';trigger.type='button';trigger.className='evolution-drawer-internal';
    trigger.setAttribute('aria-controls','evolutionDrawerDialog');
    trigger.setAttribute('aria-keyshortcuts','Alt+ArrowUp');
    const mapSymbol = document.createElement('span');
    mapSymbol.className = 'drawer-internal-symbol';
    mapSymbol.setAttribute('aria-hidden', 'true');
    mapSymbol.innerHTML = '<span class="drawer-page-dot"></span><span class="drawer-page-name drawer-page-full-name" dir="auto"></span>';
    const compactSymbol = document.createElement('span');
    compactSymbol.className = 'drawer-compact-symbol';
    compactSymbol.setAttribute('aria-hidden', 'true');
    compactSymbol.dir = 'auto';
    trigger.append(compactSymbol);
    const backdrop = controls.querySelector('#simModeBackground');
    const layoutButtons = [...document.querySelectorAll('#evolutionDrawerLayout button')];
    const layoutKey = 'colorGridEvolutionDrawerLayout';
    let drawerLayout = 'compact';
    try {
        const saved = localStorage.getItem(layoutKey);
        if (layoutButtons.some(button => button.value === saved)) drawerLayout = saved;
        else if (localStorage.getItem('colorGridCompactEvolutionDrawer') === 'false') drawerLayout = 'tall';
    } catch {}
    const usesInFrameName = () => drawerLayout !== 'tall';
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const desktopPointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');
    const easing = 'cubic-bezier(.22,.75,.25,1)';
    let swipe = null, dragFrame = 0, preparationFrame = 0;
    let preparedLayers = null, preparationNeeded = true;
    const pageAnimations = new Set();
    const pager = document.createElement('div');
    pager.className = 'drawer-pagination';
    pager.innerHTML = '<span></span><span></span><span></span>';
    const footer = document.createElement('div');
    footer.className = 'drawer-footer';
    footer.setAttribute('aria-hidden', 'true');
    const currentName = document.createElement('span');
    currentName.className = 'drawer-footer-name';
    currentName.dir = 'auto';
    footer.append(pager, currentName);
    backdrop.append(footer);
    controls.append(trigger);
    const dialog=document.createElement('dialog');
    dialog.id='evolutionDrawerDialog';
    dialog.className='erosion-settings-dialog evolution-drawer-dialog';
    dialog.setAttribute('aria-labelledby','evolutionDrawerTitle');
    dialog.innerHTML=`<form><header class="drawer-header"><div class="drawer-title"><span class="drawer-mark" aria-hidden="true"><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h20M4 14h20M4 20h20"/><circle cx="9" cy="8" r="2" fill="currentColor"/><circle cx="19" cy="14" r="2" fill="currentColor"/><circle cx="12" cy="20" r="2" fill="currentColor"/></svg></span><h2 id="evolutionDrawerTitle"></h2></div><div class="drawer-header-actions"><button type="button" data-reset-cycles></button><button type="button" data-close>×</button></div></header><p data-reset-cycles-status role="status" aria-live="polite"></p><div class="drawer-pages"></div><p class="drawer-selection" role="status" aria-live="polite"></p><footer class="drawer-actions"><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer></form>`;
    document.body.append(dialog);
    const tilePalette=PALETTES.find(p=>p.originalName==='Autumn into Winter 264');
    const luminance=hex=>{const channels=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];};
    const darkInk='#141914',lightInk='#FFF9ED',darkLuminance=luminance(darkInk),lightLuminance=luminance(lightInk);
    let draft=null,draftHomes={},selected=null,page=0,cancelNameEdit;
    const slotsNow=()=>validateEvolutionSlots(getSlots());
    function setDraft(slots, homes = {}) {
        if (combinePatterns()) ({slots:draft, homes:draftHomes}=parkTessellationModes(slots,homes));
        else { draft=slots; draftHomes={}; }
    }
    const pageCount=()=>3;
    const displaySlots=()=>{const slots=slotsNow();return evolutionSlotOrder(slots,showPatterns()).map(i=>slots[i]);};
    const entry=id=>EVOLUTION_CATALOG.find(e=>e.id===evolutionControlId(id));
    const label=id=>getText(getLabelKey(entry(id))).split('\n')[0];
    const drawerNames=loadDrawerNames();
    const customDrawerName = index => drawerNames[index]?.custom ?? '';
    const pageLabel = index => customDrawerName(index) || drawerNames[index];
    const drawerTitle = index => pageLabel(index) || getText('drawer_number').replace('{n}', index + 1);
    function setDrawerName(index, name, { custom = false } = {}) {
        const options = DRAWER_NAME_OPTIONS[index];
        if (!options) return;
        const customName = custom ? normalizeCustomDrawerName(name) : '';
        if (custom ? !customName : !options.includes(name)) return;
        if (pageLabel(index) === (custom ? customName : name) && custom === Boolean(customDrawerName(index))) return;
        drawerNames[index] = custom ? { custom: customName } : name;
        persistDrawerNames(drawerNames);
        refresh();
        invalidateLayers();
        if(dialog.open)render();
    }
    const navigateAllowed=()=>canNavigate();
    const canOpenMap=()=>navigateAllowed()&&(canEdit()||(showPatterns()&&isRunning()));
    function icon(id){
        const source=document.getElementById(entry(id).button),holder=document.createElement('span');
        holder.className='drawer-icon';holder.setAttribute('aria-hidden','true');
        const svgs=[...source.querySelectorAll(':scope > svg')];
        const svg=svgs.find(e=>getComputedStyle(e).display!=='none')||svgs[0];
        if(svg){
            const copy=svg.cloneNode(true),original=[svg,...svg.querySelectorAll('*')],cloned=[copy,...copy.querySelectorAll('*')];
            for(let i=0;i<cloned.length;i++){
                cloned[i].removeAttribute('id');
                if(getComputedStyle(original[i]).display==='none')cloned[i].style.display='none';
            }
            copy.style.display='block';holder.append(copy);
        } else holder.textContent=source.textContent.trim().slice(0,2);
        return holder;
    }
    function applyLayout(){
        cancelAnimations();
        preparedLayers = null;
        if(page>=pageCount())page=0;
        const slots=displaySlots();
        for(const e of EVOLUTION_CATALOG){
            const button=document.getElementById(e.button),at=slots.indexOf(e.id),local=at%EVOLUTION_PAGE_SIZE;
            button.dataset.evolutionId=e.id;
            button.toggleAttribute('data-evolution-feature-hidden',!isVisible(e.id));
            if(at<0){
                delete button.dataset.evolutionSlot;
                delete button.dataset.evolutionPage;
                continue;
            }
            button.dataset.evolutionSlot=String(at);
            button.dataset.evolutionPage=String(Math.floor(at/EVOLUTION_PAGE_SIZE));
            button.style.setProperty('--evolution-row',2+Math.floor(local/5));
            button.style.setProperty('--evolution-column',3+local%5);
        }
        presentPage();
        invalidateLayers();
    }
    function presentPage() {
        for (const button of controls.querySelectorAll('[data-evolution-slot]')) {
            button.toggleAttribute('data-evolution-page-hidden', Number(button.dataset.evolutionPage) !== page);
        }
        controls.dataset.evolutionPage = String(page);
        controls.dataset.drawerColor = getDrawerColor(page);
        refresh();
    }
    function refresh(){
        const active=getActive(),slots=displaySlots();
        const at=active?slots.indexOf(evolutionControlId(active)):-1;
        const otherPage=at>=0&&isVisible(evolutionControlId(active))&&Math.floor(at/EVOLUTION_PAGE_SIZE)!==page;
        const name = pageLabel(page);
        const text=getText(name ? 'drawer_navigation' : 'drawer_navigation_unnamed')
            .replace('{n}',page+1).replace('{total}',pageCount()).replace('{name}', () => name);
        const activeText=otherPage?getText(isRunning()?'drawer_running_elsewhere':'drawer_selected_elsewhere').replace('{name}',label(active)).replace('{n}',Math.floor(at/EVOLUTION_PAGE_SIZE)+1):'';
        trigger.disabled=!navigateAllowed();trigger.dataset.parkedActive=String(otherPage);trigger.dataset.page=String(page);
        if (currentName.textContent !== name) currentName.textContent = name;
        currentName.hidden = usesInFrameName() || !name;
        const compactName = drawerCompactName(page);
        if (compactSymbol.textContent !== compactName) compactSymbol.textContent = compactName;
        compactSymbol.hidden = !usesInFrameName() || !name;
        pager.toggleAttribute('data-two-drawers', !showPatterns());
        for (let index = 0; index < 3; index++) {
            const dot = pager.children[index];
            dot.toggleAttribute('data-current', index === page);
            dot.toggleAttribute('data-parked-active', otherPage && Math.floor(at / EVOLUTION_PAGE_SIZE) === index);
        }
        trigger.title=getText('drawer_switch_tooltip');
        trigger.setAttribute('aria-label',[text,activeText,getText('drawer_open_hint'),getText('drawer_reset_modes_hold')].filter(Boolean).join(' — '));
        if(dialog.open){
            if(!canOpenMap())dialog.close();
            else if(dialog.hasAttribute('data-view-only')===canEdit())render();
        }
    }
    function followMacro() {
        if (!canFollowMacro()) return;
        const active = entry(getActive());
        if (!active || !isVisible(active.id)) return;
        const target = Number(document.getElementById(active.button).dataset.evolutionPage);
        if (!(target >= 0 && target < pageCount()) || target === page) return;
        page = target;
        applyLayout();
    }
    const nextPage = step => (page + step + pageCount()) % pageCount();

    function drawerCompactName(index) {
        const name = pageLabel(index);
        return !customDrawerName(index) && name === 'Geometry' &&
            (matchMedia('(max-width:360px)').matches || (trigger.clientWidth > 0 && trigger.clientWidth <= 43))
            ? 'Geo' : name;
    }

    function updatePresentation() {
        controls.toggleAttribute('data-tall-evolution-drawer', drawerLayout !== 'compact');
        controls.toggleAttribute('data-drawer-footer-below-frame', drawerLayout === 'below-frame');
        for (const button of layoutButtons) {
            button.setAttribute('aria-pressed', String(button.value === drawerLayout));
        }
    }

    function drawerInk(index) {
        return [...controls.querySelectorAll(
            `[data-evolution-page="${index}"][data-evolution-slot]:not([data-evolution-feature-hidden]) > :not([hidden])`
        )].filter(element => {
            const style = getComputedStyle(element);
            return style.display !== 'none' && style.visibility !== 'hidden';
        });
    }

    function animate(element, frames, options, onFinish) {
        const animation = element.animate(frames, options);
        pageAnimations.add(animation);
        animation.onfinish = () => {
            pageAnimations.delete(animation);
            onFinish?.();
            schedulePreparation();
        };
        animation.oncancel = () => pageAnimations.delete(animation);
        return animation;
    }

    const viewport = document.createElement('div');
    viewport.className = 'drawer-motion';
    viewport.setAttribute('aria-hidden', 'true');
    viewport.inert = true;
    const track = document.createElement('div');
    track.className = 'drawer-motion-track';
    viewport.append(track);
    const background = document.createElement('div');
    background.className = 'drawer-motion-background';
    background.setAttribute('aria-hidden', 'true');
    const backgroundTrack = document.createElement('div');
    backgroundTrack.className = 'drawer-motion-track';
    background.append(backgroundTrack);

    function clearSwipe() {
        cancelAnimationFrame(dragFrame);
        dragFrame = 0;
        viewport.remove();
        background.remove();
        swipe = null;
        controls.removeAttribute('data-drawer-moving');
        schedulePreparation();
    }

    function cancelAnimations() {
        pageAnimations.forEach(animation => animation.cancel());
        pageAnimations.clear();
        clearSwipe();
    }

    function copyInk(ink, frame, zoom) {
        const box = ink.getBoundingClientRect();
        const copy = ink.cloneNode(true);
        const originals = [ink, ...ink.querySelectorAll('*')];
        const paint = ['display', 'opacity', 'color', 'fill', 'fill-opacity', 'stroke', 'stroke-opacity',
            'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'filter', 'font', 'text-shadow'];
        [copy, ...copy.querySelectorAll('*')].forEach((element, index) => {
            element.removeAttribute('id');
            const style = getComputedStyle(originals[index]);
            for (const property of paint) element.style.setProperty(property, style.getPropertyValue(property));
        });
        Object.assign(copy.style, {
            position: 'absolute', margin: '0', inset: 'auto', transform: 'none', translate: 'none',
            left: `${(box.left - frame.left) / zoom}px`, top: `${(box.top - frame.top) / zoom}px`,
            width: `${box.width / zoom}px`, height: `${box.height / zoom}px`
        });
        return copy;
    }

    function captureLayer(index, frame, zoom) {
        const layer = document.createElement('div');
        layer.className = 'drawer-motion-layer';
        const ink = drawerInk(index);
        const activeButton = isRunning() && ink.find(element => element.parentElement.classList.contains('simulation-active'))?.parentElement;
        if (activeButton) {
            const box = activeButton.getBoundingClientRect();
            const halo = document.createElement('div');
            halo.className = 'drawer-motion-halo';
            Object.assign(halo.style, {
                left: `calc(${(box.left - frame.left) / zoom}px - 6px)`,
                top: `calc(${(box.top - frame.top) / zoom}px - 6px)`,
                width: `calc(${box.width / zoom}px + 12px)`,
                height: `calc(${box.height / zoom}px + 12px)`
            });
            layer.append(halo);
        }
        for (const element of ink) layer.append(copyInk(element, frame, zoom));
        if (usesInFrameName() && pageLabel(index)) {
            const name = copyInk(compactSymbol, frame, zoom);
            name.hidden = false;
            name.style.removeProperty('display');
            name.textContent = drawerCompactName(index);
            layer.append(name);
        }
        return layer;
    }

    function captureBackground() {
        const surface = document.createElement('div');
        surface.className = 'drawer-motion-layer';
        surface.style.background = getComputedStyle(backdrop).background;
        const texture = document.createElement('div');
        texture.className = 'drawer-motion-texture';
        const style = getComputedStyle(backdrop, '::before');
        Object.assign(texture.style, { background: style.background, mask: style.mask, opacity: style.opacity });
        surface.append(texture);
        return surface;
    }

    function prepareLayers() {
        const frame = backdrop.getBoundingClientRect();
        if (!frame.width || !backdrop.offsetWidth) return;
        const zoom = frame.width / backdrop.offsetWidth;
        const layers = [], backdrops = [];
        controls.setAttribute('data-drawer-measuring', '');
        try {
            for (let index = 0; index < pageCount(); index++) {
                controls.dataset.evolutionPage = String(index);
                controls.dataset.drawerColor = getDrawerColor(index);
                layers.push(captureLayer(index, frame, zoom));
                backdrops.push(captureBackground());
            }
        } finally {
            controls.dataset.evolutionPage = String(page);
            controls.dataset.drawerColor = getDrawerColor(page);
            controls.removeAttribute('data-drawer-measuring');
        }
        // In a two-page drawer the same neighbor is visible from either side.
        preparedLayers = {
            layers, backdrops, zoom, width: frame.width / zoom,
            alternateLayer: layers.length === 2 ? layers.map(layer => layer.cloneNode(true)) : [],
            alternateBackdrop: backdrops.length === 2 ? backdrops.map(layer => layer.cloneNode(true)) : []
        };
        preparationNeeded = false;
    }

    function schedulePreparation() {
        if (preparationFrame || swipe || pageAnimations.size || !preparationNeeded || reducedMotion.matches || !navigateAllowed()) return;
        preparationFrame = requestAnimationFrame(() => {
            preparationFrame = 0;
            if (!swipe && !pageAnimations.size && navigateAllowed()) prepareLayers();
        });
    }

    function invalidateLayers() {
        preparationNeeded = true;
        schedulePreparation();
    }

    function positionTrack(offset) {
        const translate = `${offset}px 0`;
        track.style.translate = translate;
        backgroundTrack.style.translate = translate;
        swipe.rendered = offset;
    }

    function mountMotion(offset) {
        const { layers, backdrops, alternateLayer, alternateBackdrop, width, zoom } = preparedLayers;
        const indices = [nextPage(-1), page, nextPage(1)];
        const art = indices.map((index, i) => i === 2 && layers.length === 2 ? alternateLayer[index] : layers[index]);
        const surfaces = indices.map((index, i) => i === 2 && layers.length === 2 ? alternateBackdrop[index] : backdrops[index]);
        for (let i = 0; i < indices.length; i++) {
            art[i].style.left = surfaces[i].style.left = `${(i - 1) * 100}%`;
        }
        track.replaceChildren(...art);
        backgroundTrack.replaceChildren(...surfaces);
        if (!viewport.isConnected) {
            controls.append(viewport);
            backdrop.prepend(background);
            controls.setAttribute('data-drawer-moving', '');
        }
        swipe = { width, zoom, start: offset, offset, rendered: offset, settle: null };
        positionTrack(offset);
    }

    function beginDrag() {
        if (swipe?.settle) {
            const { art, surface, from, to, step } = swipe.settle;
            const progress = art.effect.getComputedTiming().progress ?? 0;
            const offset = from + (to - from) * progress + step * swipe.width;
            art.cancel();
            surface.cancel();
            mountMotion(offset);
        }
        if (swipe) return true;
        if (!preparedLayers) prepareLayers();
        if (!preparedLayers) return false;
        pageAnimations.forEach(animation => animation.cancel());
        pageAnimations.clear();
        mountMotion(0);
        return true;
    }

    function previewSwipe(distance) {
        if (reducedMotion.matches || !canSwipePage() || (!distance && !swipe)) return;
        if (!beginDrag()) return;
        const { width, start, zoom } = swipe;
        swipe.offset = Math.max(-width, Math.min(width, start + distance / zoom));
        if (dragFrame) return;
        dragFrame = requestAnimationFrame(() => {
            dragFrame = 0;
            positionTrack(swipe.offset);
        });
    }

    function settleSwipe(step, speed = 0) {
        cancelAnimationFrame(dragFrame);
        dragFrame = 0;
        const from = swipe.rendered, to = -step * swipe.width;
        const remaining = Math.abs(to - from);
        if (remaining < 0.5) { clearSwipe(); return; }
        const duration = Math.round(Math.max(140, Math.min(250, remaining / Math.max(0.9, Math.abs(speed / swipe.zoom)))));
        const frames = [{ translate: `${from}px 0` }, { translate: `${to}px 0` }];
        const options = { duration, easing, fill: 'both' };
        const art = animate(track, frames, options, () => {
            if (swipe?.settle?.art !== art) return;
            art.cancel();
            surface.cancel();
            clearSwipe();
        });
        const surface = animate(backgroundTrack, frames, options);
        swipe.settle = { art, surface, from, to, step };
    }

    function endSwipe(committed) {
        if (!committed && swipe && !swipe.settle) settleSwipe(0);
    }

    function changePage(step, slide = false, speed = 0) {
        if (!navigateAllowed()) return;
        const moving = slide && !reducedMotion.matches && beginDrag();
        if (!moving) cancelAnimations();
        page = nextPage(step);
        presentPage();
        if (moving) settleSwipe(step, speed);
        else if (!reducedMotion.matches) {
            for (const ink of drawerInk(page)) animate(ink, [{ opacity: 0 }, { opacity: 1 }],
                { duration: 260, easing: 'ease-in-out' });
        }
    }
    function renderDrawerColors(drawer, editable) {
        const group = document.createElement('div');
        group.className = 'drawer-color-options';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', getText('drawer_color').replace('{name}', drawerTitle(drawer)));
        for (const color of SIMULATION_DRAWER_COLORS) {
            const swatch = document.createElement('button');
            const text = getThemeColorLabel(color);
            swatch.type = 'button';
            swatch.dataset.drawerColor = color;
            swatch.setAttribute('aria-label', text);
            swatch.title = text;
            swatch.setAttribute('aria-pressed', String(getDrawerColor(drawer) === color));
            swatch.disabled = !editable;
            swatch.addEventListener('click', () => {
                if (!canEdit()) return;
                setDrawerColor(drawer, color);
                if (drawer === page) controls.dataset.drawerColor = color;
                invalidateLayers();
                for (const option of group.children) option.setAttribute('aria-pressed', String(option === swatch));
            });
            group.append(swatch);
        }
        return group;
    }
    function renderDrawerHeading(heading, drawer, editable) {
        const title=drawerTitle(drawer);
        heading.dir='auto';
        if (pageLabel(drawer) && !customDrawerName(drawer)) heading.lang='en';
        if (!editable) {
            heading.textContent=title;
            return;
        }
        const nameButton=document.createElement('button');
        nameButton.type='button';
        nameButton.dataset.renameDrawer=String(drawer);
        nameButton.textContent=title;
        nameButton.title=getText('drawer_edit_name');
        nameButton.addEventListener('click', ()=>{
            if (!canEdit()) return;
            cancelNameEdit?.();
            const editor=document.createElement('span');
            editor.className='drawer-name-editor map-drawer-name-editor';
            editor.dir=dialog.dir;
            const input=document.createElement('input');
            input.type='text';
            input.dir='auto';
            input.maxLength=MAX_DRAWER_NAME_LENGTH;
            input.autocomplete='off';
            input.value=pageLabel(drawer);
            input.placeholder=title;
            input.setAttribute('aria-label',getText('drawer_edit_name')+' · '+title);
            const save=document.createElement('button');
            save.type='button';
            save.textContent=getText('technician_drawer_name_save');
            const closeEditor=()=>{
                cancelNameEdit=undefined;
                heading.replaceChildren(nameButton);
            };
            const commit=()=>{
                if (!canEdit()) return;
                const name=normalizeCustomDrawerName(input.value);
                if (input.value.trim() && !name) return;
                closeEditor();
                if (name!==pageLabel(drawer)) setDrawerName(drawer,name,{custom:!DRAWER_NAME_OPTIONS[drawer].includes(name)});
                dialog.querySelector(`[data-rename-drawer="${drawer}"]`)?.focus({preventScroll:true});
            };
            input.addEventListener('input',()=>{save.disabled=Boolean(input.value.trim()&&!normalizeCustomDrawerName(input.value));});
            editor.addEventListener('keydown',event=>{
                if (event.isComposing) return;
                if (event.key==='Enter'){
                    event.preventDefault();
                    commit();
                } else if (event.key==='Escape'){
                    event.preventDefault();
                    event.stopPropagation();
                    closeEditor();
                    nameButton.focus({preventScroll:true});
                }
            });
            save.addEventListener('click',commit);
            editor.append(input,save);
            cancelNameEdit=closeEditor;
            heading.replaceChildren(editor);
            input.focus();
            input.select();
        });
        heading.append(nameButton);
    }
    function render(){
        cancelNameEdit=undefined;
        const editable=canEdit();
        dialog.toggleAttribute('data-view-only',!editable);
        dialog.dir=['he','ar'].includes(getLang())?'rtl':'ltr';
        dialog.querySelector('h2').textContent=getText('drawer_title');
        dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
        dialog.querySelector('[data-reset]').textContent=getText('evolution_reset_default');
        const reset=dialog.querySelector('[data-reset-cycles]');
        reset.textContent=getText('drawer_reset');
        reset.setAttribute('aria-label',getText('drawer_reset_modes'));
        reset.title=getText('drawer_reset_modes_hint');
        reset.disabled=!editable||!navigateAllowed()||typeof onResetCycles!=='function';
        dialog.querySelector('[data-cancel]').textContent=getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent=getText('gs_modal_save_close');
        const pages=dialog.querySelector('.drawer-pages');pages.replaceChildren();
        dialog.toggleAttribute('data-patterns',showPatterns());
        if(!draft)return;
        const order=evolutionSlotOrder(draft,showPatterns());
        const savedIndex=index=>index<EVOLUTION_DRAWER_SLOT_COUNT?order[index]:index;
        dialog.querySelector('.drawer-selection').textContent=selected===null?'':getText('drawer_destination').replace('{name}',label(draft[savedIndex(selected)]));
        const colors=tilePalette.originalColors??tilePalette.colors;
        for(let drawer=0;drawer<=pageCount();drawer++){
            const stockpile=drawer===pageCount();
            const section=document.createElement('section'),heading=document.createElement('h3'),grid=document.createElement('div');
            heading.id=stockpile?'drawerStockpileTitle':`drawerPageTitle${drawer}`;
            if(stockpile){
                section.className='drawer-stockpile';
                heading.textContent=getText('drawer_stockpile');
            } else renderDrawerHeading(heading,drawer,editable);
            section.append(heading);
            grid.className='drawer-slots';grid.setAttribute('role','group');grid.setAttribute('aria-labelledby',heading.id);
            const start=stockpile?EVOLUTION_DRAWER_SLOT_COUNT:drawer*EVOLUTION_PAGE_SIZE;
            const end=stockpile?draft.length+1:start+EVOLUTION_PAGE_SIZE;
            for(let index=start;index<end;index++){
                const id=draft[savedIndex(index)]??null;
                if (stockpile && combinePatterns() && COMBINED_PATTERN_MEMBERS.includes(id)) continue;
                const button=document.createElement('button');
                button.type='button';
                button.dataset.mapSlot=String(index);
                if(stockpile)button.dataset.stockpileSlot=String(index-start);
                else button.dataset.drawerSlot=String(index);
                if(INTERNAL_NAV_SLOTS.includes(index)){
                    button.className='drawer-reserved-slot';button.disabled=true;button.dataset.page=String(drawer);
                    button.toggleAttribute('data-named-drawer',showPatterns());
                    button.toggleAttribute('data-blank-drawer', !pageLabel(drawer));
                    const preview=mapSymbol.cloneNode(true);
                    preview.querySelector('.drawer-page-full-name').textContent=pageLabel(drawer);
                    button.append(preview);button.setAttribute('aria-label',getText('drawer_navigation_slot'));grid.append(button);continue;
                }
                if(!stockpile&&id&&!isVisible(id)){
                    button.className='drawer-feature-hidden';button.disabled=true;button.setAttribute('aria-hidden','true');grid.append(button);continue;
                }
                button.setAttribute('aria-pressed',String(index===selected));
                button.disabled=!editable;
                button.setAttribute('aria-label',`${stockpile?heading.textContent:drawerTitle(drawer)}, ${getText('drawer_slot').replace('{n}',index-start+1)}: ${id?label(id):getText('drawer_empty')}`);
                button.title=button.getAttribute('aria-label');
                if(id){
                    button.dataset.drawerEvolution=id;
                    const color=colors[Math.round(EVOLUTION_CATALOG.findIndex(e=>e.id===id)*(colors.length-1)/(EVOLUTION_CATALOG.length-1))],light=luminance(color);
                    const ink=(light+.05)/(darkLuminance+.05)>=(lightLuminance+.05)/(light+.05)?darkInk:lightInk;
                    button.style.backgroundColor=color;button.style.color=ink;button.style.borderColor=ink+'55';button.append(icon(id));
                }else{
                    button.className='drawer-empty';button.innerHTML='<span aria-hidden="true">+</span>';
                }
                button.addEventListener('click',()=>{
                    let focusIndex=index;
                    if(selected===null){if(id===null)return;selected=index;}
                    else if(selected===index)selected=null;
                    else{
                        draft=moveEvolutionSlot(draft,savedIndex(selected),savedIndex(index));
                        if(stockpile)focusIndex=Math.min(index,draft.length-1);
                        selected=null;
                    }
                    render();(dialog.querySelector(`[data-map-slot="${focusIndex}"]`) ?? dialog.querySelector('.drawer-stockpile .drawer-empty'))?.focus();
                });
                grid.append(button);
            }
            section.append(grid);
            if(!stockpile)section.append(renderDrawerColors(drawer,editable));
            pages.append(section);
        }
    }
    function open(){
        if(dialog.open||!canOpenMap())return;
        setDraft(slotsNow(),getTessellationHomes());selected=null;dialog.querySelector('[data-reset-cycles-status]').textContent='';render();dialog.showModal();focusSettingsHeading(dialog);
    }
    function resetCycles(){
        if(!navigateAllowed()||typeof onResetCycles!=='function'||onResetCycles()===false)return;
        refresh();
        if(dialog.open){render();dialog.querySelector('[data-reset-cycles-status]').textContent=getText('drawer_modes_reset_done');}
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)pager.animate([
            {boxShadow:'0 0 10px #ffd70088'}, {boxShadow:getComputedStyle(pager).boxShadow}
        ],{duration:400,easing:'ease-out'});
    }
    // Swipe and selector activation share one availability rule. Modal DOM
    // markers can outlive their visible UI and must not disable drawer gestures.
    const canSwipePage = navigateAllowed;
    function shouldCommitHorizontalDrag(distance, velocity) {
        const width = preparedLayers ? preparedLayers.width * preparedLayers.zoom : backdrop.getBoundingClientRect().width;
        const minimum = width * 0.18;
        return Math.abs(distance) >= minimum ||
            (Math.abs(distance) >= 20 && Math.sign(distance) * velocity >= 0.45);
    }
    const swipePage = (direction, velocity) => {
        if (canSwipePage()) changePage(-direction, true, velocity);
        else endSwipe(false);
    };
    bindPickerGestures(trigger,{onTap:()=>changePage(1),onOpen:open,onHold:resetCycles,canInteract:navigateAllowed,canOpen:canOpenMap,
        upwardSwipeDistance:()=>showPatterns()?14:undefined,onSwipeSideFallback:swipePage,
        onHorizontalDrag:previewSwipe,shouldCommitHorizontalDrag,onEnd:endSwipe});

    function isOverDrawer({clientX, clientY}) {
        const {left, right, top, bottom} = backdrop.getBoundingClientRect();
        const lowerEdge = drawerLayout !== 'compact' ? Math.max(bottom, footer.getBoundingClientRect().bottom) : bottom;
        return clientX >= left && clientX < right && clientY >= top && clientY < lowerEdge;
    }

    // Empty slots and gutters may hit the backdrop or the grid itself.
    bindPickerGestures(controls, {
        canInteract: canSwipePage,
        canStart: event => (event.target === controls || event.target === backdrop) && isOverDrawer(event),
        onSwipeSideFallback: swipePage, onHorizontalDrag: previewSwipe, shouldCommitHorizontalDrag, onEnd: endSwipe
    });
    const wheelQuietPeriod = 150, wheelPixelThreshold = 24;
    let lastWheelTime = -Infinity, wheelDistance = 0, wheelCommitted = false;
    controls.addEventListener('wheel', event => {
        const mode = event.deltaMode, {deltaX, deltaY} = event;
        if (!desktopPointer.matches || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
            Math.abs(deltaY) <= Math.abs(deltaX) || (swipe && !swipe.settle) || !canSwipePage() || !isOverDrawer(event)) return;

        event.preventDefault();
        // A burst of pixel deltas, including inertia, advances at most one drawer.
        if (event.timeStamp - lastWheelTime >= wheelQuietPeriod) {
            wheelDistance = 0;
            wheelCommitted = false;
        }
        lastWheelTime = event.timeStamp;
        if (wheelCommitted) return;
        wheelDistance += deltaY;
        if (mode === WheelEvent.DOM_DELTA_PIXEL && Math.abs(wheelDistance) < wheelPixelThreshold) return;
        wheelCommitted = true;
        swipePage(-Math.sign(wheelDistance));
    }, { passive: false });
    window.addEventListener('resize', () => {
        cancelAnimations();
        preparedLayers = null;
        refresh();
        invalidateLayers();
    });
    for (const button of layoutButtons) {
        button.addEventListener('click', () => {
            if (drawerLayout === button.value) return;
            drawerLayout = button.value;
            try { localStorage.setItem(layoutKey, drawerLayout); } catch {}
            updatePresentation();
            cancelAnimations();
            refresh();
            onPresentationChange?.();
            preparedLayers = null;
            invalidateLayers();
        });
    }
    reducedMotion.addEventListener('change', () => { cancelAnimations(); invalidateLayers(); });
    dialog.querySelector('[data-reset-cycles]').addEventListener('click',resetCycles);
    trigger.addEventListener('keydown',event=>{
        if(event.altKey&&event.key==='ArrowUp'&&canOpenMap()){event.preventDefault();open();}
    });
    for(const selector of ['[data-close]','[data-cancel]'])dialog.querySelector(selector).addEventListener('click',()=>dialog.close());
    dialog.querySelector('[data-reset]').addEventListener('click',()=>{
        if (!canEdit()) return;
        setDraft([...getDefaultSlots()]);
        selected = null;
        resetDrawerColors();
        controls.dataset.drawerColor = getDrawerColor(page);
        invalidateLayers();
        render();
    });
    dialog.querySelector('form').addEventListener('submit',event=>{
        event.preventDefault();if(!canEdit())return;
        if(onSave(validateEvolutionSlots(draft),draftHomes)!==false)dialog.close();
    });
    dialog.addEventListener('close',()=>{
        if(dialog.open)return;
        draft=null;
        draftHomes={};
        selected=null;
        trigger.focus({preventScroll:true});
    });
    dialog.addEventListener('click',event=>{const r=dialog.getBoundingClientRect();if(event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))dialog.close();});
    const observer = new MutationObserver(records => {
        if (records.some(({attributeName}) => attributeName === 'class' || attributeName === 'data-simulation-running')) {
            refresh();
        }
        if (records.some(({target, type, attributeName}) => {
            if (target === document.documentElement || target === controls.parentElement) return true;
            if (target === controls) return attributeName === 'class';
            const button = target.closest?.('[data-evolution-slot]');
            return button && (target !== button || type === 'childList' || attributeName !== 'style');
        })) invalidateLayers();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: [
        'data-simulation-running', 'data-keep-playing-drawer-grid', 'data-keep-paused-drawer-grid', 'data-simulation-theme'
    ] });
    observer.observe(controls.parentElement, { attributes: true, attributeFilter: ['data-ui-zoom', 'style'] });
    observer.observe(controls, { attributes: true, subtree: true, childList: true, attributeFilter: [
        'class', 'data-mode', 'data-cymatics-map', 'data-nudge-mode', 'data-cracks-area', 'style'
    ] });
    onLanguageChange(()=>{refresh();if(dialog.open)render();});
    updatePresentation();
    applyLayout();return {applyLayout,followMacro,refresh,open,dialog,trigger,swipePage,previewSwipe,shouldCommitHorizontalDrag,endSwipe,getDrawerName:pageLabel,getCustomDrawerName:customDrawerName,setDrawerName};
}
