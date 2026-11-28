import { SIMULATION_DRAWER_COLORS, getDrawerColor, getThemeColorLabel, resetDrawerColors, setDrawerColor } from './simulation-theme.js';
import { focusSettingsHeading } from './dialog-focus.js';
import { bindPickerGestures } from './picker-gestures.js';
import { PALETTES } from './data/palettes.js';
import { EVOLUTION_CATALOG, DEFAULT_EVOLUTION_LAYOUT, INTERNAL_NAV_SLOTS, EVOLUTION_PAGE_SIZE, validateEvolutionSlots, moveEvolutionSlot, evolutionControlId, evolutionSlotOrder, DRAWER_NAME_OPTIONS, loadDrawerNames, persistDrawerNames } from './evolution-drawer-settings.js';

export function createEvolutionDrawer({controls,getSlots,getActive,isRunning,canNavigate,canEdit,isVisible=()=>true,showPatterns=()=>false,onSave,onResetCycles,getText,getLang,onLanguageChange}) {
    const trigger=document.createElement('button');
    trigger.id='btnEvolutionDrawerInternal';trigger.type='button';trigger.className='evolution-drawer-internal';
    trigger.setAttribute('aria-controls','evolutionDrawerDialog');
    trigger.setAttribute('aria-keyshortcuts','Alt+ArrowUp');
    trigger.innerHTML='<span class="drawer-internal-symbol" aria-hidden="true"><span class="drawer-page-dot"></span><span class="drawer-page-name" lang="en"><span class="drawer-page-full-name"></span><span class="drawer-page-short-name">Geo</span></span><span class="drawer-active-mark"></span></span>';
    const backdrop = controls.querySelector('#simModeBackground');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const easing = 'cubic-bezier(.22,.75,.25,1)';
    const slideTime = 220;
    let dragOffset = 0;
    const pageAnimations = new Set();
    const clippedButtons = new Set();
    const symbol=trigger.firstElementChild;
    const currentName=symbol.querySelector('.drawer-page-full-name');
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
    function applyLayout(){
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
        const text=getText('drawer_navigation').replace('{name}',pageLabel(page)).replace('{n}',page+1).replace('{total}',pageCount());
        const activeText=otherPage?getText(isRunning()?'drawer_running_elsewhere':'drawer_selected_elsewhere').replace('{name}',label(active)).replace('{n}',Math.floor(at/EVOLUTION_PAGE_SIZE)+1):'';
        trigger.disabled=!navigateAllowed();trigger.dataset.parkedActive=String(otherPage);trigger.dataset.page=String(page);
        trigger.toggleAttribute('data-named-drawer',showPatterns());
        currentName.textContent=pageLabel(page);
        trigger.toggleAttribute('data-shorten-geometry',pageLabel(page)==='Geometry');
        trigger.title=getText('drawer_switch_tooltip');
        trigger.setAttribute('aria-label',[text,activeText,getText('drawer_open_hint'),getText('drawer_reset_modes_hold')].filter(Boolean).join(' — '));
        if(dialog.open){
            if(!canOpenMap())dialog.close();
            else if(dialog.hasAttribute('data-view-only')===canEdit())render();
        }
    }
    const visibleInk = () => [...controls.querySelectorAll(
        '[data-evolution-slot]:not([data-evolution-page-hidden],[data-evolution-feature-hidden]) > :not([hidden])'
    )].filter(element => {
        const style = getComputedStyle(element);
        return style.display !== 'none' && style.visibility !== 'hidden';
    });

    function clearSwipeClips() {
        for (const button of clippedButtons) button.style.removeProperty('--drawer-swipe-clip');
        clippedButtons.clear();
    }

    // Clip in the button's stationary coordinates, so the moving ink can cross
    // neighboring slots but stays inside the drawer.
    function clipMovingButtons() {
        clearSwipeClips();
        const frame = backdrop.getBoundingClientRect();
        const buttons = new Set(visibleInk().map(ink => ink.parentElement));
        for (const button of buttons) {
            const box = button.getBoundingClientRect();
            const scaleX = box.width / button.offsetWidth;
            const scaleY = box.height / button.offsetHeight;
            if (!scaleX || !scaleY) continue;
            const top = (frame.top - box.top) / scaleY;
            const right = (box.right - frame.right) / scaleX;
            const bottom = (box.bottom - frame.bottom) / scaleY;
            const left = (frame.left - box.left) / scaleX;
            button.style.setProperty('--drawer-swipe-clip',
                `inset(${top}px ${right}px ${bottom}px ${left}px)`);
            clippedButtons.add(button);
        }
    }

    function animate(element, frames, options, removeOnEnd) {
        const animation = element.animate(frames, options);
        pageAnimations.add(animation);
        const clear = () => {
            pageAnimations.delete(animation);
            removeOnEnd?.remove();
            if (!pageAnimations.size && !dragOffset) clearSwipeClips();
        };
        animation.onfinish = animation.oncancel = clear;
    }

    function cancelAnimations() {
        pageAnimations.forEach(animation => animation.cancel());
        pageAnimations.clear();
        clearSwipeClips();
        controls.querySelectorAll('.drawer-outgoing-icons, .drawer-outgoing-background').forEach(element => element.remove());
    }

    // Keep the departing art in an inert layer while the real buttons switch pages.
    function captureOutgoingDrawer() {
        const icons = document.createElement('div');
        icons.className = 'drawer-outgoing-icons';
        icons.setAttribute('aria-hidden', 'true');
        icons.inert = true;
        const art = document.createElement('div');
        icons.append(art);
        const frame = backdrop.getBoundingClientRect();
        const zoom = frame.width / backdrop.offsetWidth || 1;
        const paint = ['display', 'opacity', 'color', 'fill', 'fill-opacity', 'stroke', 'stroke-opacity',
            'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'filter', 'font', 'text-shadow'];
        for (const ink of visibleInk()) {
            const box = ink.getBoundingClientRect();
            if (!box.width || !box.height) continue;
            const copy = ink.cloneNode(true);
            const originals = [ink, ...ink.querySelectorAll('*')];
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
            art.append(copy);
        }
        const background = document.createElement('div');
        background.className = 'drawer-outgoing-background';
        background.setAttribute('aria-hidden', 'true');
        background.style.background = getComputedStyle(backdrop).background;
        const texture = document.createElement('div');
        const style = getComputedStyle(backdrop, '::before');
        Object.assign(texture.style, { background: style.background, mask: style.mask, opacity: style.opacity });
        background.append(texture);
        backdrop.append(background);
        controls.append(icons);
        return { icons, background };
    }

    function setDragOffset(offset) {
        dragOffset = offset;
        if (offset) controls.style.setProperty('--drawer-drag-offset', `${offset}px`);
        else controls.style.removeProperty('--drawer-drag-offset');
    }

    function previewSwipe(distance) {
        if (reducedMotion.matches || !canSwipePage()) return;
        if (!distance) {
            endSwipe(false);
            return;
        }
        if (!dragOffset) {
            cancelAnimations();
            clipMovingButtons();
        }
        setDragOffset(Math.max(-36, Math.min(36, distance * .65)));
    }

    function endSwipe(committed) {
        if (committed || !dragOffset) return;
        const from = dragOffset;
        setDragOffset(0);
        if (reducedMotion.matches) return;
        for (const ink of visibleInk()) {
            animate(ink, [{ translate: `${from}px 0` }, { translate: '0px 0' }], { duration: 160, easing });
        }
    }

    function changePage(step, slide = false) {
        if (!navigateAllowed()) return;
        cancelAnimations();
        const outgoing = slide && !reducedMotion.matches ? captureOutgoingDrawer() : null;
        setDragOffset(0);
        const count = pageCount();
        page = (page + step + count) % count;
        applyLayout();
        if (reducedMotion.matches) return;
        const options = { duration: slide ? slideTime : 260, easing: slide ? easing : 'ease-in-out' };
        if (outgoing) {
            clipMovingButtons();
            animate(outgoing.icons.firstElementChild, [{ opacity: 1, translate: '0px 0' },
                { opacity: 0, translate: `${-step * 24}px 0` }], options, outgoing.icons);
            animate(outgoing.background, [{ opacity: 1 }, { opacity: 0 }], options, outgoing.background);
        }
        const keyframes = slide
            ? [{ opacity: 0, translate: `${step * 28}px 0` }, { opacity: 1, translate: '0px 0' }]
            : [{ opacity: 0 }, { opacity: 1 }];
        for (const ink of visibleInk()) animate(ink, keyframes, options);
    }
    function renderDrawerColors(drawer, editable) {
        const group = document.createElement('div');
        group.className = 'drawer-color-options';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', getText('drawer_color').replace('{name}', pageLabel(drawer)));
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
            heading.id=`drawerPageTitle${drawer}`;heading.lang='en';heading.textContent=pageLabel(drawer);section.append(heading);
            grid.className='drawer-slots';grid.setAttribute('role','group');grid.setAttribute('aria-labelledby',heading.id);
            for(let local=0;local<EVOLUTION_PAGE_SIZE;local++){
                const index=drawer*EVOLUTION_PAGE_SIZE+local,id=draft[order[index]],button=document.createElement('button');
                button.type='button';button.dataset.drawerSlot=String(index);
                if(INTERNAL_NAV_SLOTS.includes(index)){
                    button.className='drawer-reserved-slot';button.disabled=true;button.dataset.page=String(drawer);
                    button.toggleAttribute('data-named-drawer',showPatterns());
                    const preview=symbol.cloneNode(true);
                    preview.querySelector('.drawer-page-full-name').textContent=pageLabel(drawer);
                    button.append(preview);button.setAttribute('aria-label',getText('drawer_navigation_slot'));grid.append(button);continue;
                }
                if(id&&!isVisible(id)){
                    button.className='drawer-feature-hidden';button.disabled=true;button.setAttribute('aria-hidden','true');grid.append(button);continue;
                }
                button.setAttribute('aria-pressed',String(index===selected));
                button.disabled=!editable;
                button.setAttribute('aria-label',`${pageLabel(drawer)}, ${getText('drawer_slot').replace('{n}',local+1)}: ${id?label(id):getText('drawer_empty')}`);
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
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)symbol.animate([
            {boxShadow:'0 0 10px #ffd70088'}, {boxShadow:getComputedStyle(symbol).boxShadow}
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
            return event.clientX >= left && event.clientX < right &&
                event.clientY >= top && event.clientY < bottom;
        },
        onSwipeSideFallback: swipePage, onHorizontalDrag: previewSwipe, onEnd: endSwipe
    });
    window.addEventListener('resize', () => {
        if (clippedButtons.size) clipMovingButtons();
    });
    reducedMotion.addEventListener('change', () => {
        cancelAnimations();
        setDragOffset(0);
    });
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
    applyLayout();return {applyLayout,refresh,open,dialog,trigger,swipePage,previewSwipe,endSwipe,getDrawerName:pageLabel,setDrawerName};
}
