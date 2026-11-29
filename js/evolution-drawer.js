import { SIMULATION_DRAWER_COLORS, getDrawerColor, getThemeColorLabel, resetDrawerColors, setDrawerColor } from './simulation-theme.js';
import { focusSettingsHeading } from './dialog-focus.js';
import { bindPickerGestures } from './picker-gestures.js';
import { PALETTES } from './data/palettes.js';
import { EVOLUTION_CATALOG, DEFAULT_EVOLUTION_LAYOUT, INTERNAL_NAV_SLOTS, EVOLUTION_PAGE_SIZE, validateEvolutionSlots, moveEvolutionSlot, evolutionControlId, evolutionSlotOrder, DRAWER_NAME_OPTIONS, loadDrawerNames, persistDrawerNames } from './evolution-drawer-settings.js';

export function createEvolutionDrawer({controls,getSlots,getActive,isRunning,canNavigate,canFollowMacro,canEdit,isVisible=()=>true,showPatterns=()=>false,onSave,onResetCycles,onPresentationChange,getText,getLang,onLanguageChange}) {
    const trigger=document.createElement('button');
    trigger.id='btnEvolutionDrawerInternal';trigger.type='button';trigger.className='evolution-drawer-internal';
    trigger.setAttribute('aria-controls','evolutionDrawerDialog');
    trigger.setAttribute('aria-keyshortcuts','Alt+ArrowUp');
    const mapSymbol = document.createElement('span');
    mapSymbol.className = 'drawer-internal-symbol';
    mapSymbol.setAttribute('aria-hidden', 'true');
    mapSymbol.innerHTML = '<span class="drawer-page-dot"></span><span class="drawer-page-name drawer-page-full-name"></span>';
    const compactSymbol = document.createElement('span');
    compactSymbol.className = 'drawer-compact-symbol';
    compactSymbol.setAttribute('aria-hidden', 'true');
    compactSymbol.lang = 'en';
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
    const easing = 'cubic-bezier(.22,.75,.25,1)';
    const slideTime = 220;
    let dragOffset = 0, swipe = null, dragFrame = 0;
    const pageAnimations = new Set();
    const pager = document.createElement('div');
    pager.className = 'drawer-pagination';
    pager.innerHTML = '<span></span><span></span><span></span>';
    const footer = document.createElement('div');
    footer.className = 'drawer-footer';
    footer.setAttribute('aria-hidden', 'true');
    const currentName = document.createElement('span');
    currentName.className = 'drawer-footer-name';
    currentName.lang = 'en';
    footer.append(pager, currentName);
    backdrop.append(footer);
    controls.append(trigger);
    const dialog=document.createElement('dialog');
    dialog.id='evolutionDrawerDialog';
    dialog.className='erosion-settings-dialog evolution-drawer-dialog';
    dialog.setAttribute('aria-labelledby','evolutionDrawerTitle');
    dialog.setAttribute('aria-describedby','drawerInstructions');
    dialog.innerHTML=`<form><header class="drawer-header"><div class="drawer-title"><span class="drawer-mark" aria-hidden="true"><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h20M4 14h20M4 20h20"/><circle cx="9" cy="8" r="2" fill="currentColor"/><circle cx="19" cy="14" r="2" fill="currentColor"/><circle cx="12" cy="20" r="2" fill="currentColor"/></svg></span><h2 id="evolutionDrawerTitle"></h2></div><div class="drawer-header-actions"><button type="button" data-reset-cycles></button><button type="button" data-close>×</button></div></header><p data-reset-cycles-status role="status" aria-live="polite"></p><p id="drawerInstructions"></p><div class="drawer-pages"></div><p class="drawer-selection" role="status" aria-live="polite"></p><footer class="drawer-actions"><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer></form>`;
    document.body.append(dialog);
    const tilePalette=PALETTES.find(p=>p.originalName==='Autumn into Winter 264');
    const luminance=hex=>{const channels=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];};
    const darkInk='#141914',lightInk='#FFF9ED',darkLuminance=luminance(darkInk),lightLuminance=luminance(lightInk);
    let draft=null,selected=null,page=0;
    const slotsNow=()=>validateEvolutionSlots(getSlots());
    const pageCount=()=>showPatterns()?3:2;
    const displaySlots=()=>{const slots=slotsNow();return evolutionSlotOrder(slots,showPatterns()).map(i=>slots[i]);};
    const entry=id=>EVOLUTION_CATALOG.find(e=>e.id===evolutionControlId(id));
    const label=id=>getText(entry(id).key).split('\n')[0];
    const drawerNames=loadDrawerNames();
    const pageLabel=index=>drawerNames[index];
    const drawerTitle = index => pageLabel(index) || getText('drawer_number').replace('{n}', index + 1);
    function setDrawerName(index,name){
        if(!DRAWER_NAME_OPTIONS[index]?.includes(name)||pageLabel(index)===name)return;
        drawerNames[index]=name;
        persistDrawerNames(drawerNames);
        refresh();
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
    function applyLayout(keepMotion = false){
        if (!keepMotion) cancelAnimations();
        if(page>=pageCount())page=0;
        const slots=displaySlots();
        for(const e of EVOLUTION_CATALOG){
            const button=document.getElementById(e.button),at=slots.indexOf(e.id),local=at%EVOLUTION_PAGE_SIZE;
            button.dataset.evolutionId=e.id;
            button.toggleAttribute('data-evolution-feature-hidden',!isVisible(e.id));
            button.dataset.evolutionSlot=String(at);
            button.dataset.evolutionPage=String(Math.floor(at/EVOLUTION_PAGE_SIZE));
            button.toggleAttribute('data-evolution-page-hidden',Math.floor(at/EVOLUTION_PAGE_SIZE)!==page);
            button.style.setProperty('--evolution-row',2+Math.floor(local/5));
            button.style.setProperty('--evolution-column',3+local%5);
        }
        controls.dataset.evolutionPage=String(page);
        controls.dataset.drawerColor=getDrawerColor(page);
        refresh();
    }
    function refresh(){
        const active=getActive(),slots=displaySlots();
        const at=active?slots.indexOf(evolutionControlId(active)):-1;
        const otherPage=at>=0&&isVisible(evolutionControlId(active))&&Math.floor(at/EVOLUTION_PAGE_SIZE)!==page;
        const name = pageLabel(page);
        const text=getText(name ? 'drawer_navigation' : 'drawer_navigation_unnamed')
            .replace('{name}',name).replace('{n}',page+1).replace('{total}',pageCount());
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
        return name === 'Geometry' &&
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
        };
        animation.oncancel = () => pageAnimations.delete(animation);
    }

    function clearSwipe() {
        cancelAnimationFrame(dragFrame);
        dragFrame = 0;
        dragOffset = 0;
        swipe?.viewport.remove();
        swipe?.background.remove();
        swipe = null;
        controls.removeAttribute('data-drawer-moving');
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
        for (const ink of drawerInk(index)) layer.append(copyInk(ink, frame, zoom));
        if (usesInFrameName() && pageLabel(index)) {
            const name = copyInk(compactSymbol, frame, zoom);
            name.hidden = false;
            name.style.removeProperty('display');
            name.textContent = drawerCompactName(index);
            layer.append(name);
        }
        return layer;
    }

    // Prepare both visual layers as soon as this is a drawer drag. The real
    // controls keep their targets and listeners, including while their ink is hidden.
    function prepareSwipe(step) {
        const target = nextPage(step);
        if (swipe?.target === target) return;
        if (swipe) clearSwipe();
        const frame = backdrop.getBoundingClientRect();
        const zoom = frame.width / backdrop.offsetWidth || 1;
        const viewport = document.createElement('div');
        viewport.className = 'drawer-motion';
        viewport.setAttribute('aria-hidden', 'true');
        viewport.inert = true;
        const current = captureLayer(page, frame, zoom);
        controls.setAttribute('data-drawer-measuring', '');
        let incoming;
        try {
            incoming = captureLayer(target, frame, zoom);
        } finally {
            controls.removeAttribute('data-drawer-measuring');
        }
        incoming.hidden = true;
        viewport.append(current, incoming);
        const background = document.createElement('div');
        background.className = 'drawer-outgoing-background';
        background.hidden = true;
        background.setAttribute('aria-hidden', 'true');
        background.style.background = getComputedStyle(backdrop).background;
        const texture = document.createElement('div');
        const style = getComputedStyle(backdrop, '::before');
        Object.assign(texture.style, { background: style.background, mask: style.mask, opacity: style.opacity });
        background.append(texture);
        backdrop.prepend(background);
        controls.append(viewport);
        controls.setAttribute('data-drawer-moving', '');
        swipe = { viewport, current, incoming, background, target };
    }

    function previewSwipe(distance) {
        if (reducedMotion.matches || !canSwipePage()) return;
        if (!distance) {
            endSwipe(false);
            return;
        }
        if (!dragOffset) cancelAnimations();
        const step = distance < 0 ? 1 : -1;
        prepareSwipe(step);
        dragOffset = Math.max(-36, Math.min(36, distance * .65));
        if (dragFrame) return;
        dragFrame = requestAnimationFrame(() => {
            dragFrame = 0;
            swipe.current.style.translate = `${dragOffset}px 0`;
        });
    }

    function endSwipe(committed) {
        if (committed || !swipe || !dragOffset) return;
        cancelAnimationFrame(dragFrame);
        dragFrame = 0;
        const from = parseFloat(swipe.current.style.translate) || 0;
        dragOffset = 0;
        animate(swipe.current, [{ translate: `${from}px 0` }, { translate: '0px 0' }],
            { duration: 160, easing, fill: 'both' }, clearSwipe);
    }

    function changePage(step, slide = false) {
        if (!navigateAllowed()) return;
        const target = nextPage(step);
        const moving = slide && !reducedMotion.matches && swipe?.target === target;
        if (!moving) cancelAnimations();
        page = target;
        applyLayout(moving);
        if (reducedMotion.matches) return;
        if (!moving) {
            for (const ink of drawerInk(page)) animate(ink, [{ opacity: 0 }, { opacity: 1 }],
                { duration: 260, easing: 'ease-in-out' });
            return;
        }

        cancelAnimationFrame(dragFrame);
        dragFrame = 0;
        const { current, incoming, background } = swipe;
        const from = parseFloat(swipe.current.style.translate) || 0;
        dragOffset = 0;
        incoming.hidden = background.hidden = false;
        const options = { duration: slideTime, easing, fill: 'both' };
        animate(current, [{ opacity: 1, translate: `${from}px 0` },
            { opacity: 0, translate: `${from - step * 24}px 0` }], options);
        animate(background, [{ opacity: 1 }, { opacity: 0 }], options);
        animate(incoming, [{ opacity: 0, translate: `${step * 28}px 0` },
            { opacity: 1, translate: '0px 0' }], options, clearSwipe);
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
                for (const option of group.children) option.setAttribute('aria-pressed', String(option === swatch));
            });
            group.append(swatch);
        }
        return group;
    }
    function render(){
        const editable=canEdit();
        dialog.toggleAttribute('data-view-only',!editable);
        dialog.dir=['he','ar'].includes(getLang())?'rtl':'ltr';
        dialog.querySelector('h2').textContent=getText('drawer_title');
        dialog.querySelector('#drawerInstructions').textContent=getText(editable?'drawer_instructions':'drawer_pause_to_edit');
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
        dialog.querySelector('.drawer-selection').textContent=selected===null?'':getText('drawer_destination').replace('{name}',label(draft[order[selected]]));
        const colors=tilePalette.originalColors??tilePalette.colors;
        for(let drawer=0;drawer<pageCount();drawer++){
            const section=document.createElement('section'),heading=document.createElement('h3'),grid=document.createElement('div');
            heading.id=`drawerPageTitle${drawer}`;
            if (pageLabel(drawer)) heading.lang='en';
            heading.textContent=drawerTitle(drawer);
            section.append(heading);
            grid.className='drawer-slots';grid.setAttribute('role','group');grid.setAttribute('aria-labelledby',heading.id);
            for(let local=0;local<EVOLUTION_PAGE_SIZE;local++){
                const index=drawer*EVOLUTION_PAGE_SIZE+local,id=draft[order[index]],button=document.createElement('button');
                button.type='button';button.dataset.drawerSlot=String(index);
                if(INTERNAL_NAV_SLOTS.includes(index)){
                    button.className='drawer-reserved-slot';button.disabled=true;button.dataset.page=String(drawer);
                    button.toggleAttribute('data-named-drawer',showPatterns());
                    button.toggleAttribute('data-blank-drawer', !pageLabel(drawer));
                    const preview=mapSymbol.cloneNode(true);
                    preview.querySelector('.drawer-page-full-name').textContent=pageLabel(drawer);
                    button.append(preview);button.setAttribute('aria-label',getText('drawer_navigation_slot'));grid.append(button);continue;
                }
                if(id&&!isVisible(id)){
                    button.className='drawer-feature-hidden';button.disabled=true;button.setAttribute('aria-hidden','true');grid.append(button);continue;
                }
                button.setAttribute('aria-pressed',String(index===selected));
                button.disabled=!editable;
                button.setAttribute('aria-label',`${drawerTitle(drawer)}, ${getText('drawer_slot').replace('{n}',local+1)}: ${id?label(id):getText('drawer_empty')}`);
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
                    if(selected===null){if(id===null)return;selected=index;}
                    else if(selected===index)selected=null;
                    else{draft=moveEvolutionSlot(draft,order[selected],order[index]);selected=null;}
                    render();dialog.querySelector(`[data-drawer-slot="${index}"]`).focus();
                });
                grid.append(button);
            }
            section.append(grid,renderDrawerColors(drawer,editable));pages.append(section);
        }
    }
    function open(){
        if(dialog.open||!canOpenMap())return;
        draft=slotsNow();selected=null;dialog.querySelector('[data-reset-cycles-status]').textContent='';render();dialog.showModal();focusSettingsHeading(dialog);
    }
    function resetCycles(){
        if(!navigateAllowed()||typeof onResetCycles!=='function'||onResetCycles()===false)return;
        refresh();
        if(dialog.open){render();dialog.querySelector('[data-reset-cycles-status]').textContent=getText('drawer_modes_reset_done');}
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)pager.animate([
            {boxShadow:'0 0 10px #ffd70088'}, {boxShadow:getComputedStyle(pager).boxShadow}
        ],{duration:400,easing:'ease-out'});
    }
    const canSwipePage = () => navigateAllowed() && !document.querySelector(
        'dialog[open], .modal-visible, .evolution-explanation.is-visible'
    );
    const swipePage = direction => {
        if (canSwipePage()) changePage(-direction, true);
        else endSwipe(false);
    };
    bindPickerGestures(trigger,{onTap:()=>changePage(1),onOpen:open,onHold:resetCycles,canInteract:navigateAllowed,canOpen:canOpenMap,
        upwardSwipeDistance:()=>showPatterns()?14:undefined,onSwipeSideFallback:swipePage,
        onHorizontalDrag:previewSwipe,onEnd:endSwipe});

    // Empty slots and gutters may hit the backdrop or the grid itself.
    bindPickerGestures(controls, {
        canInteract: canSwipePage,
        canStart: event => {
            if (event.target !== controls && event.target !== backdrop) return false;
            const {left, right, top, bottom} = backdrop.getBoundingClientRect();
            const lowerEdge = drawerLayout === 'below-frame' ? Math.max(bottom, footer.getBoundingClientRect().bottom) : bottom;
            return event.clientX >= left && event.clientX < right &&
                event.clientY >= top && event.clientY < lowerEdge;
        },
        onSwipeSideFallback: swipePage, onHorizontalDrag: previewSwipe, onEnd: endSwipe
    });
    window.addEventListener('resize', () => {
        cancelAnimations();
        refresh();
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
        });
    }
    reducedMotion.addEventListener('change', cancelAnimations);
    dialog.querySelector('[data-reset-cycles]').addEventListener('click',resetCycles);
    trigger.addEventListener('keydown',event=>{
        if(event.altKey&&event.key==='ArrowUp'&&canOpenMap()){event.preventDefault();open();}
    });
    for(const selector of ['[data-close]','[data-cancel]'])dialog.querySelector(selector).addEventListener('click',()=>dialog.close());
    dialog.querySelector('[data-reset]').addEventListener('click',()=>{
        if (!canEdit()) return;
        draft = [...DEFAULT_EVOLUTION_LAYOUT];
        selected = null;
        resetDrawerColors();
        controls.dataset.drawerColor = getDrawerColor(page);
        render();
    });
    dialog.querySelector('form').addEventListener('submit',event=>{
        event.preventDefault();if(!canEdit())return;
        if(onSave(validateEvolutionSlots(draft))!==false)dialog.close();
    });
    dialog.addEventListener('close',()=>{draft=null;selected=null;trigger.focus({preventScroll:true});});
    dialog.addEventListener('click',event=>{const r=dialog.getBoundingClientRect();if(event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))dialog.close();});
    const observer=new MutationObserver(refresh);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-simulation-running']});
    observer.observe(controls,{attributes:true,subtree:true,attributeFilter:['class']});
    onLanguageChange(()=>{refresh();if(dialog.open)render();});
    updatePresentation();
    applyLayout();return {applyLayout,followMacro,refresh,open,dialog,trigger,swipePage,previewSwipe,endSwipe,getDrawerName:pageLabel,setDrawerName};
}
