/**
 * panel-layers.js — Layers sidebar (virtual scroll + keyed DOM diff)
 * Extracted from panel.js for maintainability.
 */
const PanelLayers = (/** Initialize the panel layers module in its private scope. */ function () {

  let _updateEl = /** Update el. Returns the result of State.updateElement. */ (id, props) => State.updateElement(id, props);

  /** Escape html. Returns the transformed text. */
  function _escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ── Virtual scroll state ─────────────────────────────────────────────────
  const _LAYER_ROW_H   = 28;   // must match .layer-item { height: 28px } in CSS
  const _LAYER_OVERSCAN = 10;  // extra rows to render above/below viewport
  let _dragLayerIds = [];
  let _vsDesired       = [];   // full ordered id list (source of truth)
  let _vsScrollBound   = false;
  let _lastLayerOrderStr = '';
  let _lastLayerSelIds   = [];

  /** Bind virtual scroll. */
  function _bindVirtualScroll(list) {
    if (_vsScrollBound) return;
    _vsScrollBound = true;
    const clearDrop=/** Find the DOM elements matching the supplied selector. Returns the result of list.querySelectorAll.forEach. */ ()=>list.querySelectorAll('[data-drop-container]').forEach(/** Update row.style.outline from list.querySelectorAll. */ row=>{delete row.dataset.dropContainer;row.style.outline='';});
    list.addEventListener('dragstart',/** Handle dragstart for list; run event.target.closest and State.getElement. */ event=>{const row=event.target.closest('[data-layer-id]'),el=row&&State.getElement(row.dataset.layerId);if(!el||el.locked){event.preventDefault();return;}const selected=State.getSelectedIds();_dragLayerIds=selected.includes(el.id)?selected:[el.id];event.dataTransfer.setData('application/x-more-layers',JSON.stringify(_dragLayerIds));event.dataTransfer.effectAllowed='move';});
    list.addEventListener('dragover',/** Handle dragover for list; run event.target.closest and State.getElement. */ event=>{const row=event.target.closest('[data-layer-id]'),el=row&&State.getElement(row.dataset.layerId);if(!_dragLayerIds.length||!el||el.locked||el.buttonType||!['frame','group','component'].includes(el.type))return;event.preventDefault();event.dataTransfer.dropEffect='move';clearDrop();row.dataset.dropContainer='1';row.style.outline='2px solid var(--color-primary,#7253c9)';});
    list.addEventListener('drop',/** Handle drop for list; run event.target.closest and event.preventDefault. */ event=>{const row=event.target.closest('[data-layer-id]');if(!row||!_dragLayerIds.length)return;event.preventDefault();const result=AutoLayout.reparent(_dragLayerIds,row.dataset.layerId);clearDrop();_dragLayerIds=[];UI.showToast(result.ok?'Moved into container':result.error);});
    list.addEventListener('dragend',/** Handle dragend for list; run clearDrop. */ ()=>{clearDrop();_dragLayerIds=[];});
    list.addEventListener('scroll', /** Handle scroll for list; run _flushVirtualRows. */ () => {
      _flushVirtualRows(list);
    }, { passive: true });
  }

  /** Flush virtual rows. */
  function _flushVirtualRows(list) {
    if (!_vsDesired.length) return;
    const elements  = State.peekElements();
    const selIds    = State.getSelectedIds();
    const total     = _vsDesired.length;
    const totalH    = total * _LAYER_ROW_H;

    // Ensure spacer div exists (holds full scroll height)
    let spacer = list.querySelector('.vs-spacer');
    if (!spacer) {
      spacer = document.createElement('div');
      spacer.className = 'vs-spacer';
      spacer.style.cssText = 'pointer-events:none;';
      list.insertBefore(spacer, list.firstChild);
    }
    spacer.style.height = totalH + 'px';

    const scrollTop  = list.scrollTop;
    const viewH      = list.clientHeight || 600;
    const firstIdx   = Math.max(0, Math.floor(scrollTop / _LAYER_ROW_H) - _LAYER_OVERSCAN);
    const lastIdx    = Math.min(total - 1, Math.ceil((scrollTop + viewH) / _LAYER_ROW_H) + _LAYER_OVERSCAN);

    // Index existing rendered rows by id
    const rendered = new Map();
    list.querySelectorAll('.layer-item[data-layer-id]').forEach(/** Collect this entry in rendered. */ li => {
      rendered.set(li.dataset.layerId, li);
    });

    const iconMap = {
      rect: 'square', ellipse: 'circle', text: 'type',
      frame: 'layout-template', image: 'image',
      pen: 'pen-tool', pencil: 'pencil', component: 'component', group: 'layers-2',
    };

    const toKeep = new Set();
    const newNodes = [];

    for (let i = firstIdx; i <= lastIdx; i++) {
      const id = _vsDesired[i];
      const el = elements[id];
      if (!el) continue;
      toKeep.add(id);

      const isHidden   = el.visible === false;
      const isLocked   = !!el.locked;
      const isSelected = selIds.includes(id);
      const icon       = iconMap[el.type] || 'square';
      const top        = i * _LAYER_ROW_H;

      let li = rendered.get(id);
      if (!li) {
        li = document.createElement('li');
        li.className = 'layer-item layer-child';
        li.dataset.layerId = id;
        li.setAttribute('role', 'treeitem');
        li.innerHTML = `
          <span class="layer-toggle-spacer"></span>
          <i data-lucide="${icon}" class="layer-type-icon${isHidden ? ' layer-hidden' : ''}"></i>
          <span class="layer-label${isHidden ? ' layer-label-dim' : ''}">${_escapeHtml(el.label)}</span>
          <div class="layer-actions">
            ${el.type==='frame' && el.children?.length ? '<button class="layer-action" data-layer-action="edit-contents" title="Edit frame contents">↳</button>' : ''}
            <button class="layer-action${isHidden ? ' active' : ''}" data-layer-action="visibility"
              title="${isHidden ? 'Show' : 'Hide'}">
              <i data-lucide="${isHidden ? 'eye-off' : 'eye'}"></i>
            </button>
            <button class="layer-action${isLocked ? ' active' : ''}" data-layer-action="lock"
              title="${isLocked ? 'Unlock' : 'Lock'}">
              <i data-lucide="${isLocked ? 'lock' : 'lock-open'}"></i>
            </button>
            <button class="layer-action" data-reorder="up" title="Move up">
              <i data-lucide="chevron-up"></i>
            </button>
            <button class="layer-action" data-reorder="down" title="Move down">
              <i data-lucide="chevron-down"></i>
            </button>
            <button class="layer-action danger" data-layer-action="delete" title="Delete element">
              <i data-lucide="trash-2"></i>
            </button>
          </div>`;
        // Absolute position within the list — no reflows needed
        li.style.cssText = `position:absolute;top:${top}px;left:0;right:0;`;
        li.addEventListener('click', (/** Initialize the local _flushVirtualRows subtask immediately. */ function(eid) {
          return /** Run e.target.closest and State.getElement for flush virtual rows. */ function(e) {
            const actionBtn  = e.target.closest('.layer-action');
            const reorderDir = actionBtn && actionBtn.dataset.reorder;
            const layerAct   = actionBtn && actionBtn.dataset.layerAction;
            const curEl      = State.getElement(eid);
            if (!curEl) return;
            if (reorderDir) { State.reorderLayer(eid, reorderDir); return; }
            if (layerAct === 'edit-contents') { Canvas.editFrameContents(eid); return; }
            if (layerAct === 'delete') { State.deleteElement(eid); UI.showToast(`${curEl.label} deleted`); return; }
            if (layerAct === 'visibility') { State.updateElementSilent(eid, { visible: curEl.visible === false }); State.notifyElements(); return; }
            if (layerAct === 'lock') { State.updateElementSilent(eid, { locked: !curEl.locked }); State.notifyElements(); return; }
            if (e.shiftKey) { State.toggleSelectElement(eid); }
            else { Canvas.selectElement(eid); }
          };
        })(id));
        list.appendChild(li);
        newNodes.push(li);
      } else {
        // Update position (may have shifted due to adds/removes)
        li.style.top = top + 'px';
        // Update label if changed
        const labelSpan = li.querySelector('.layer-label');
        if (labelSpan && labelSpan.textContent !== el.label) labelSpan.textContent = el.label;
      }

      li.draggable = !isLocked;
      li.title = 'Drag onto a container layer to move inside';
      li.classList.toggle('selected', isSelected);
    }

    // Remove rows that scrolled out of view
    rendered.forEach(/** Apply li.remove to this entry. */ (li, id) => {
      if (!toKeep.has(id)) li.remove();
    });

    // Scope Lucide icon init to new nodes only
    if (newNodes.length && typeof lucide !== 'undefined' && lucide.createIcons) {
      const iconEls = newNodes.flatMap(/** Complete newNodes.flatMap; convert from the supplied value. */ n => Array.from(n.querySelectorAll('i[data-lucide]')));
      if (iconEls.length) lucide.createIcons({ nameAttr: 'data-lucide', attrs: {}, nodes: iconEls });
    }
  }

  /** Compute rebuild layers. */
  function rebuildLayers() {
    const list = document.getElementById('layers-list');
    if (!list) return;
    // Make the list position:relative so absolute-positioned rows work
    if (list.style.position !== 'relative') list.style.position = 'relative';
    _bindVirtualScroll(list);

    const elements   = State.peekElements();
    const layerOrder = State.getLayerOrder();

    // ── Fast path: only selection changed, nothing structural ─────────────────
    // If the layer order and element count haven't changed, we only need to
    // toggle .selected on the two affected <li> nodes — no full list walk needed.
    const orderStr  = layerOrder.join(',');
    const selIds    = State.getSelectedIds();
    const selStr    = selIds.slice().sort().join(',');
    const prevSelStr = _lastLayerSelIds.slice().sort().join(',');

    if (orderStr === _lastLayerOrderStr && selStr !== prevSelStr) {
      // Deselect previously selected nodes
      _lastLayerSelIds.forEach(/** Apply list.querySelector and li.classList.remove to this entry. */ id => {
        const li = list.querySelector(`[data-layer-id="${id}"]`);
        if (li) li.classList.remove('selected');
      });
      // Select newly selected nodes
      selIds.forEach(/** Apply list.querySelector and li.classList.add to this entry. */ id => {
        const li = list.querySelector(`[data-layer-id="${id}"]`);
        if (li) {
          li.classList.add('selected');
          // Scroll into view if not visible
          if (li.scrollIntoViewIfNeeded) li.scrollIntoViewIfNeeded(false);
          else if (li.getBoundingClientRect().bottom > list.getBoundingClientRect().bottom)
            li.scrollIntoView(false);
        }
      });
      _lastLayerSelIds = selIds;
      return; // done — no DOM rebuild needed
    }

    // Full rebuild (structure changed or first run)
    // Hands off to virtual scroll — only renders visible rows, not all 2000+
    _lastLayerOrderStr = orderStr;
    _lastLayerSelIds   = selIds;

    const searchInput = document.getElementById('layers-search-input');
    const searchQuery = searchInput ? searchInput.value.toLowerCase() : '';

    const activeGroupId = (typeof State.getActiveGroupId === 'function') ? State.getActiveGroupId() : null;
    const desired = [...layerOrder].reverse().filter(/** Exclude el. group child. */ id => {
      const el = elements[id];
      if (!el) return false;
      if (activeGroupId) {
        return id === activeGroupId || (el._groupChild && el._groupId === activeGroupId);
      }
      return !el._groupChild;
    });

    // Apply search filter to the desired list
    _vsDesired = searchQuery
      ? desired.filter(/** Reuse el and select el.label and check membership in el.label.to lower case. */ id => {
          const el = elements[id];
          return el && el.label && el.label.toLowerCase().includes(searchQuery);
        })
      : desired;

    // Index existing <li> nodes by their data-layer-id
    const existing = new Map();
    list.querySelectorAll('.layer-item[data-layer-id]').forEach(/** Collect this entry in existing. */ li => {
      existing.set(li.dataset.layerId, li);
    });

    const iconMap = {
      rect: 'square', ellipse: 'circle', text: 'type',
      frame: 'layout-template', image: 'image',
      pen: 'pen-tool', pencil: 'pencil', component: 'component', group: 'layers-2',
    };

    const toRemove = new Set(existing.keys());

    desired.forEach(/** Update li, li.className, li.dataset.layerId from desired. */ (id, idx) => {
      const el = elements[id];
      if (!el) return;
      toRemove.delete(id); // mark as still needed

      const isHidden = el.visible === false;
      const isLocked = !!el.locked;
      const isSelected = selIds.includes(id);
      const icon = iconMap[el.type] || 'square';

      let li = existing.get(id);

      if (!li) {
        // ── Create new node ──
        li = document.createElement('li');
        li.className = 'layer-item layer-child';
        li.dataset.layerId = id;
        li.setAttribute('role', 'treeitem');
        li.innerHTML = `
          <span class="layer-toggle-spacer"></span>
          <i data-lucide="${icon}" class="layer-type-icon${isHidden ? ' layer-hidden' : ''}"></i>
          <span class="layer-label${isHidden ? ' layer-label-dim' : ''}">${_escapeHtml(el.label)}</span>
          <div class="layer-actions">
            ${el.type==='frame' && el.children?.length ? '<button class="layer-action" data-layer-action="edit-contents" title="Edit frame contents">↳</button>' : ''}
            <button class="layer-action${isHidden ? ' active' : ''}" data-layer-action="visibility"
              title="${isHidden ? 'Show' : 'Hide'}">
              <i data-lucide="${isHidden ? 'eye-off' : 'eye'}"></i>
            </button>
            <button class="layer-action${isLocked ? ' active' : ''}" data-layer-action="lock"
              title="${isLocked ? 'Unlock' : 'Lock'}">
              <i data-lucide="${isLocked ? 'lock' : 'lock-open'}"></i>
            </button>
            <button class="layer-action" data-reorder="up" title="Move up">
              <i data-lucide="chevron-up"></i>
            </button>
            <button class="layer-action" data-reorder="down" title="Move down">
              <i data-lucide="chevron-down"></i>
            </button>
            <button class="layer-action danger" data-layer-action="delete" title="Delete element">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        `;
        li.addEventListener('click', /** Handle click for li; run e.target.closest and State.reorderLayer. */ function (e) {
          const actionBtn  = e.target.closest('.layer-action');
          const reorderDir = actionBtn && actionBtn.dataset.reorder;
          const layerAct   = actionBtn && actionBtn.dataset.layerAction;
          if (reorderDir) { State.reorderLayer(id, reorderDir); return; }
          if (layerAct === 'edit-contents') { Canvas.editFrameContents(id); return; }
          if (layerAct === 'delete') { State.deleteElement(id); UI.showToast(`${el.label} deleted`); return; }
          if (layerAct === 'visibility') { _updateEl(id, { visible: el.visible === false ? true : false }); return; }
          if (layerAct === 'lock') { _updateEl(id, { locked: !el.locked }); UI.showToast(el.locked ? `${el.label} unlocked` : `${el.label} locked`); return; }
          if (e.shiftKey) {
            State.toggleSelectElement(id);
          } else {
            Canvas.selectElement(id);
          }
        });
      } else {
        // ── Update existing node in-place ──
        const labelSpan = li.querySelector('.layer-label');
        if (labelSpan) {
          const newLabel = _escapeHtml(el.label);
          if (labelSpan.textContent !== el.label) labelSpan.textContent = el.label; // safe assignment
          labelSpan.classList.toggle('layer-label-dim', isHidden);
        }
        // Helper: Lucide converts <i data-lucide="x"> → <svg data-lucide="x"> in-place.
        // To update or re-render an icon we must replace the svg back to a fresh <i>
        // so the next Icons.refresh() / lucide.createIcons() picks it up again.
        /** Compute swap icon. */
        function _swapIcon(container, wantedIcon, extraClass) {
          const el = container.querySelector('[data-lucide]'); // matches both <i> and <svg>
          if (!el) return;
          if (el.getAttribute('data-lucide') === wantedIcon && el.tagName.toLowerCase() === 'i') return;
          const fresh = document.createElement('i');
          fresh.setAttribute('data-lucide', wantedIcon);
          fresh.className = (extraClass !== undefined) ? extraClass : el.className;
          el.parentNode.replaceChild(fresh, el);
        }

        // Type icon (may already be an <svg> after first Lucide pass)
        const typeIconEl = li.querySelector('[data-lucide].layer-type-icon') ||
                           li.querySelector('.layer-type-icon');
        if (typeIconEl) {
          const needsSwap = typeIconEl.getAttribute('data-lucide') !== icon ||
                            typeIconEl.tagName.toLowerCase() !== 'i';
          if (needsSwap) {
            const fresh = document.createElement('i');
            fresh.setAttribute('data-lucide', icon);
            fresh.className = 'layer-type-icon' + (isHidden ? ' layer-hidden' : '');
            typeIconEl.parentNode.replaceChild(fresh, typeIconEl);
          } else {
            typeIconEl.classList.toggle('layer-hidden', isHidden);
          }
        }

        // Visibility button
        const visBtn = li.querySelector('[data-layer-action="visibility"]');
        if (visBtn) {
          visBtn.classList.toggle('active', isHidden);
          visBtn.title = isHidden ? 'Show' : 'Hide';
          _swapIcon(visBtn, isHidden ? 'eye-off' : 'eye');
        }
        // Lock button
        const lockBtn = li.querySelector('[data-layer-action="lock"]');
        if (lockBtn) {
          lockBtn.classList.toggle('active', isLocked);
          lockBtn.title = isLocked ? 'Unlock' : 'Lock';
          _swapIcon(lockBtn, isLocked ? 'lock' : 'lock-open');
        }
      }

      li.classList.toggle('selected', isSelected);
      // Dim the group wrapper when in group-edit mode
      if (el._editing) {
        li.style.opacity = '0.45';
        li.style.pointerEvents = 'none';
      } else {
        li.style.opacity = '';
        li.style.pointerEvents = '';
      }

      // Ensure correct DOM order
      const current = list.children[idx];
      if (current !== li) list.insertBefore(li, current || null);
    });

    // Remove stale nodes (elements that were deleted from State)
    toRemove.forEach(/** Apply stale.remove to this entry. */ id => {
      const stale = existing.get(id);
      if (stale) stale.remove();
    });

    // Re-apply search filter so it survives the rebuild
    if (searchQuery) {
      list.querySelectorAll('.layer-item').forEach(/** Update li.style.display from list.querySelectorAll. */ li => {
        const lbl = li.querySelector('.layer-label');
        li.style.display = (!searchQuery || (lbl && lbl.textContent.toLowerCase().includes(searchQuery))) ? '' : 'none';
      });
    }

    // Flush virtual rows for current scroll position
    _flushVirtualRows(list);
  }

  /** Initialize deps. */
  function init(deps) {
    if (deps?.updateEl) _updateEl = deps.updateEl;
  }

  return { init, rebuildLayers };
})();

globalThis.PanelLayers = PanelLayers;
