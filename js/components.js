/**
 * components.js — more Design Tool
 *
 * ─────────────────────────────────────────────────────────────────
 * ARCHITECTURE
 * ─────────────────────────────────────────────────────────────────
 *
 * MAIN COMPONENT
 *   Any element with _isMain:true is the single source of truth.
 *   It holds:
 *     children  [] — ordered array of child elements (same schema as top-level elements)
 *     slots     {} — map of slotKey → child id, marking which children are "slots"
 *                    (text/image children that instances can override independently)
 *     variants  [] — [{id, name, props:{}, childOverrides:{childId:{prop:val}}}]
 *
 * INSTANCE
 *   An element with mainId pointing to a main component.
 *   At creation it is a deep-copy of the main, but stays in sync.
 *   It holds:
 *     overrides     {} — top-level prop overrides (fill, opacity …)
 *     slotValues    {} — slotKey → {text, src, fill …} for per-instance slot content
 *     _activeVariant id | null
 *
 * PROPAGATION RULES
 *   When a main prop changes:
 *     → propagate to all instances UNLESS the instance has that key in overrides
 *   When a main child changes:
 *     → propagate to all instances UNLESS the instance has that childId in slotValues
 *   Adding/removing a child on the main:
 *     → always reflected on all instances (structural sync)
 *
 * VARIANT PROPS SHAPE
 *   variant.props        — top-level props (fill, opacity …)
 *   variant.childOverrides — {childId: {fill, text …}}
 *
 * OVERRIDABLE TOP-LEVEL PROPS
 *   fill, fillType, gradient, text, textColor, src, opacity,
 *   borderColor, borderWidth, borderRadius, shadow, shadows,
 *   fontFamily, fontSize, fontWeight, lineHeight, letterSpacing, textAlign
 *
 * SLOT OVERRIDABLE PROPS (per-instance child overrides)
 *   text, src, fill, textColor, opacity, visible
 * ─────────────────────────────────────────────────────────────────
 */

const Components = (/** Initialize the components module in its private scope. */ function () {

  // ─── Constants ──────────────────────────────────────────────────
  const OVERRIDABLE = new Set([
    'fill','fillType','gradient','text','textColor','src','opacity',
    'borderColor','borderWidth','borderRadius','shadow','shadows',
    'fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','textAlign',
  ]);

  const SLOT_OVERRIDABLE = new Set(['text','src','fill','textColor','opacity','visible']);

  // ─── Utilities ──────────────────────────────────────────────────
  /** Compute deep clone. Returns the value selected by the condition. */
  function _deepClone(obj) { return obj === undefined ? undefined : JSON.parse(JSON.stringify(obj)); }

  /** Generate id. */
  function _genId() {
    return 'comp-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 0xFFFF).toString(16);
  }

  // ─── Core: resolve an instance's effective state ────────────────
  /**
   * Returns the "resolved" element for rendering.
   * For a main component or plain element: returns it as-is.
   * For an instance: merges main props → variant → instance overrides → slot values.
   * This is the single place that implements the override cascade.
   */
  function resolve(el) {
    if (!el || !el.mainId) return el;
    const main = State.getElement(el.mainId);
    if (!main) return el; // main deleted — show stale instance as-is

    // 1. Start from main's base props
    const resolved = _deepClone(main);
    resolved.id    = el.id;
    resolved.label = el.label;
    resolved.x     = el.x;
    resolved.y     = el.y;
    resolved.rotation = el.rotation;resolved.visible=el.visible;resolved.locked=el.locked;
    resolved.mainId     = el.mainId;
    resolved._isMain    = false;
    resolved.overrides  = el.overrides  || {};
    resolved.slotValues = el.slotValues || {};
    resolved._activeVariant = el._activeVariant || null;

    // 2. Apply active variant on top of main
    if (el._activeVariant && main.variants) {
      const variant = main.variants.find(/** Match v.id to el. active variant. */ v => v.id === el._activeVariant);
      if (variant) {
        Object.assign(resolved, variant.props || {});
        // variant child overrides — merged into children later
        if (variant.childOverrides) {
          resolved._variantChildOverrides = variant.childOverrides;
        }
      }
    }

    // 3. Apply instance top-level overrides
    Object.keys(el.overrides || {}).forEach(/** Update resolved.k from Object.keys. */ k => {
      resolved[k] = el[k];
    });

    // 4. Resolve children: main children + instance slot values + variant child overrides
    if (main.children && main.children.length) {
      resolved.children = main.children.map(/** Reuse resolved child. */ child => {
        const resolvedChild = _deepClone(child);
        // Apply variant child overrides first
        const vco = (resolved._variantChildOverrides || {})[child.id];
        if (vco) Object.assign(resolvedChild, vco);
        // Apply instance slot values on top
        const slotKey = (main.slots || {})[child.id];
        if (slotKey) {
          const sv = (el.slotValues || {})[slotKey];
          if (sv) {
            SLOT_OVERRIDABLE.forEach(/** Update resolvedChild.k from SLOT_OVERRIDABLE. */ k => {
              if (k in sv) resolvedChild[k] = sv[k];
            });
          }
        }
        return resolvedChild;
      });
    }

    return resolved;
  }

  // ─── makeComponent ──────────────────────────────────────────────
  /**
   * Promote an element to a main component.
   * If it's a group, its children become component children.
   * Returns the updated main element.
   */
  function makeComponent(id) {
    const el = State.getElement(id);
    if (!el) return null;

    State.pushHistory();
    el._isMain   = true;
    el.mainId    = null;
    el.type      = 'component';
    el.overrides = {};
    el.slots     = el.slots || {};
    el.variants  = el.variants || [];

    // If converting from a group, keep children
    if (!el.children) el.children = [];

    // Auto-detect text/image children as slots
    _autoDetectSlots(el);

    State.set('elements', State.get('elements')); // trigger notify
    State.markDirty();
    if (typeof Canvas !== 'undefined') Canvas.renderAll();
    if (typeof UI !== 'undefined') UI.showToast(`"${el.label}" is now a main component`);
    return el;
  }

  /**
   * Scan a component's children and auto-register text/image children as slots.
   * Text children → slot key is their label (lowercased, spaces→dashes).
   * Image children → slot key is "image-{label}".
   */
  function _autoDetectSlots(main) {
    (main.children || []).forEach(/** Update main.slots from the current entry. */ child => {
      if (child.type === 'text' || child.text) {
        const key = _slugify(child.label || 'text');
        main.slots[child.id] = key;
      } else if (child.type === 'image' || child.src) {
        const key = 'image-' + _slugify(child.label || 'image');
        main.slots[child.id] = key;
      }
    });
  }

  /** Compute slugify. Returns the transformed text. */
  function _slugify(s) {
    return String(s).toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }

  // ─── createInstance ─────────────────────────────────────────────
  /**
   * Create an instance of a main component.
   * The instance is placed 24px offset from the main.
   */
  function createInstance(mainId, opts = {}) {
    const main = State.getElement(mainId);
    if (!main || !main._isMain) return null;

    State.pushHistory();
    const id   = _genId();
    const inst = {
      ..._deepClone(main),
      id,
      label:          main.label,
      x:              opts.x ?? (main.x + 32),
      y:              opts.y ?? (main.y + 32),
      _isMain:        false,
      mainId,
      overrides:      {},
      slotValues:     {},
      _activeVariant: null,
      type:           'component',
    };

    const elements   = State.get('elements');
    const layerOrder = State.get('layerOrder');
    elements[id]     = inst;
    layerOrder.push(id);

    State.set('elements', elements);
    State.set('layerOrder', layerOrder);
    State.selectElement(id);
    State.markDirty();

    if (typeof Canvas !== 'undefined') Canvas.renderAll();
    if (typeof UI !== 'undefined') UI.showToast(`Instance of "${main.label}" created`);
    return inst;
  }

  // ─── updateMain ─────────────────────────────────────────────────
  /**
   * Update props on a main component. Propagates to all instances
   * unless the instance has that prop in its overrides.
   */
  function updateMain(mainId, props) {
    const main = State.getElement(mainId);
    if (!main || !main._isMain || main.locked) return;

    State.pushHistory();
    Object.assign(main, props);

    // Propagate to instances
    _forEachInstance(mainId, /** Complete _forEachInstance. */ inst => {
      const toApply = {};
      Object.keys(props).forEach(/** Update toApply.k from Object.keys. */ k => {
        if (!['id','x','y','rotation','visible','locked','label','mainId','_isMain','overrides','slotValues','slots','variants','_activeVariant'].includes(k) && !(k in (inst.overrides || {}))) {
          toApply[k] = _deepClone(props[k]);
        }
      });
      if (Object.keys(toApply).length) Object.assign(inst, toApply);
    });

    State.set('elements', State.get('elements'));
    State.markDirty();
  }

  // ─── addChildToMain ─────────────────────────────────────────────
  /**
   * Add a child element to a main component.
   * Propagates the new child to all instances.
   */
  function addChildToMain(mainId, childProps) {
    const main = State.getElement(mainId);
    if (!main || !main._isMain) return null;

    State.pushHistory();
    const childId = _genId();
    const child = {
      id:           childId,
      type:         childProps.type         || 'rect',
      label:        childProps.label        || 'Child',
      x:            childProps.x            ?? 0,
      y:            childProps.y            ?? 0,
      width:        childProps.width        ?? 80,
      height:       childProps.height       ?? 40,
      borderRadius: childProps.borderRadius ?? 0,
      padding:      childProps.padding      ?? 0,
      opacity:      childProps.opacity      ?? 100,
      fill:         childProps.fill         || '#E5E7EB',
      fillType:     childProps.fillType     || 'solid',
      borderColor:  childProps.borderColor  || 'transparent',
      borderWidth:  childProps.borderWidth  ?? 0,
      text:         childProps.text         || '',
      textColor:    childProps.textColor    || '#111827',
      fontFamily:   childProps.fontFamily   || 'Inter, system-ui',
      fontSize:     childProps.fontSize     ?? 14,
      fontWeight:   childProps.fontWeight   ?? 400,
      textAlign:    childProps.textAlign    || 'left',
      src:          childProps.src          || null,
      visible:      childProps.visible      ?? true,
      shadow:       childProps.shadow       || { x:0, y:0, blur:0, spread:0, color:'rgba(0,0,0,0)' },
      rotation:     childProps.rotation     ?? 0,
    };

    if (!main.children) main.children = [];
    main.children.push(child);

    // Auto-register as slot if text/image
    if (!main.slots) main.slots = {};
    if (child.type === 'text' || child.text) {
      main.slots[childId] = _slugify(child.label);
    } else if (child.type === 'image' || child.src) {
      main.slots[childId] = 'image-' + _slugify(child.label);
    }

    // Add child to all instances (they start with no slot value = inherits main)
    _forEachInstance(mainId, /** Complete _forEachInstance; run _deepClone. */ inst => {
      if (!inst.children) inst.children = [];
      inst.children.push(_deepClone(child));
    });

    State.set('elements', State.get('elements'));
    State.markDirty();
    return child;
  }

  // ─── updateChildOnMain ──────────────────────────────────────────
  /**
   * Update a child element on a main component.
   * Propagates to all instances unless they have a slot override for this child.
   */
  function updateChildOnMain(mainId, childId, props) {
    const main = State.getElement(mainId);
    if (!main || !main._isMain) return;

    State.pushHistory();
    const child = (main.children || []).find(/** Match c.id to child id. */ c => c.id === childId);
    if (!child) return;
    Object.assign(child, props);

    const slotKey = (main.slots || {})[childId];

    _forEachInstance(mainId, /** Complete _forEachInstance; run find. */ inst => {
      const instChild = (inst.children || []).find(/** Match c.id to child id. */ c => c.id === childId);
      if (!instChild) return;
      // For each prop, only propagate if the instance doesn't have a slot override
      const slotVal = slotKey ? (inst.slotValues || {})[slotKey] : null;
      Object.keys(props).forEach(/** Update instChild.k from Object.keys. */ k => {
        const hasSlotOverride = slotVal && (k in slotVal);
        if (!hasSlotOverride) {
          instChild[k] = _deepClone(props[k]);
        }
      });
    });

    State.set('elements', State.get('elements'));
    State.markDirty();
  }

  // ─── removeChildFromMain ────────────────────────────────────────
  /** Remove child from main. Records undo history and marks the document as changed. */
  function removeChildFromMain(mainId, childId) {
    const main = State.getElement(mainId);
    if (!main || !main._isMain) return;

    State.pushHistory();
    main.children = (main.children || []).filter(/** Exclude matching c.id and child id. */ c => c.id !== childId);
    delete (main.slots || {})[childId];

    // Remove from instances and clear any slot values
    _forEachInstance(mainId, /** Complete _forEachInstance; run filter. */ inst => {
      inst.children = (inst.children || []).filter(/** Exclude matching c.id and child id. */ c => c.id !== childId);
      const slotKey = (main.slots || {})[childId];
      if (slotKey && inst.slotValues) delete inst.slotValues[slotKey];
    });

    State.set('elements', State.get('elements'));
    State.markDirty();
  }

  // ─── setInstanceOverride ────────────────────────────────────────
  /**
   * Set a top-level prop override on an instance.
   * Passing value=undefined removes the override (re-syncs to main).
   */
  function setInstanceOverride(instanceId, propKey, value) {
    const inst = State.getElement(instanceId);
    if (!inst || !inst.mainId) return;

    State.pushHistory();
    if (value === undefined) {
      delete (inst.overrides || {})[propKey];
      // Re-sync from main (through active variant if any)
      const resolved = resolve(inst);
      inst[propKey] = _deepClone(resolved[propKey]);
    } else {
      if (!inst.overrides) inst.overrides = {};
      inst.overrides[propKey] = true;
      inst[propKey] = value;
    }

    State.set('elements', State.get('elements'));
    State.markDirty();
  }

  // ─── setSlotValue ───────────────────────────────────────────────
  /**
   * Override a slot value on an instance.
   * slotKey: the slot key (e.g. "label", "image-icon")
   * props: { text, src, fill, textColor, opacity, visible }
   * Passing props=null clears the slot override.
   */
  function setSlotValue(instanceId, slotKey, props) {
    const inst = State.getElement(instanceId);
    if (!inst || !inst.mainId) return;

    State.pushHistory();
    if (!inst.slotValues) inst.slotValues = {};

    if (props === null) {
      delete inst.slotValues[slotKey];
      // Re-sync child from main
      const main = State.getElement(inst.mainId);
      if (main) {
        const slotChildId = Object.keys(main.slots || {}).find(/** Match main.slots.k to slot key. */ k => main.slots[k] === slotKey);
        if (slotChildId) {
          const mainChild = (main.children || []).find(/** Match c.id to slot child id. */ c => c.id === slotChildId);
          const instChild = (inst.children || []).find(/** Match c.id to slot child id. */ c => c.id === slotChildId);
          if (mainChild && instChild) Object.assign(instChild, _deepClone(mainChild));
        }
      }
    } else {
      inst.slotValues[slotKey] = { ...(inst.slotValues[slotKey] || {}), ...props };
    }

    State.set('elements', State.get('elements'));
    State.markDirty();
  }

  // ─── resetInstanceOverrides ─────────────────────────────────────
  /** Reset instance overrides. Records undo history and marks the document as changed. */
  function resetInstanceOverrides(instanceId) {
    const inst = State.getElement(instanceId);
    if (!inst || !inst.mainId) return;

    State.pushHistory();
    inst.overrides  = {};
    inst.slotValues = {};

    // Full re-sync from main
    const main = State.getElement(inst.mainId);
    if (main) {
      OVERRIDABLE.forEach(/** Update inst.k from OVERRIDABLE. */ k => { inst[k] = _deepClone(main[k]); });
      inst.children = _deepClone(main.children || []);
    }

    State.set('elements', State.get('elements'));
    State.markDirty();
    if (typeof Canvas !== 'undefined') Canvas.renderAll();
    if (typeof UI !== 'undefined') UI.showToast('Instance reset to main');
  }

  // ─── detachInstance ─────────────────────────────────────────────
  /** Detach instance. Records undo history and marks the document as changed. */
  function detachInstance(instanceId) {
    const inst = State.getElement(instanceId);
    if (!inst || !inst.mainId) return;

    State.pushHistory();
    // Resolve to get the actual current visual state
    const resolved = resolve(inst);
    Object.assign(inst, {
      ...resolved,
      mainId:         null,
      _isMain:        false,
      overrides:      {},
      slotValues:     {},
      _activeVariant: null,
      type:           resolved.type === 'component' ? (resolved.children?.length ? 'frame' : 'rect') : resolved.type,
      label:          inst.label + ' (detached)',
    });

    State.set('elements', State.get('elements'));
    State.markDirty();
    if (typeof Canvas !== 'undefined') Canvas.renderAll();
    if (typeof UI !== 'undefined') UI.showToast('Instance detached');
  }

  // ─── Variant operations ─────────────────────────────────────────
  /**
   * Add a new variant to a main component.
   * Starts empty — user captures styles into it.
   */
  function addVariant(mainId, name) {
    const main = State.getElement(mainId);
    if (!main || !main._isMain) return null;

    State.pushHistory();
    if (!main.variants) main.variants = [];
    const id = _genId();
    const variant = {
      id,
      name: name || `Variant ${main.variants.length + 1}`,
      props: {},
      childOverrides: {},
    };
    main.variants.push(variant);
    State.set('elements', State.get('elements'));
    State.markDirty();
    return variant;
  }

  /**
   * Capture the current visual state of the main component into a variant.
   * Saves all OVERRIDABLE props plus per-child SLOT_OVERRIDABLE props.
   */
  function captureIntoVariant(mainId, variantId) {
    const main = State.getElement(mainId);
    if (!main || !main._isMain || !main.variants) return;

    const variant = main.variants.find(/** Match v.id to variant id. */ v => v.id === variantId);
    if (!variant) return;

    State.pushHistory();
    // Capture top-level props
    const props = {};
    OVERRIDABLE.forEach(/** Update props.k from OVERRIDABLE. */ k => { if (main[k] !== undefined) props[k] = _deepClone(main[k]); });
    variant.props = props;

    // Capture children
    variant.childOverrides = {};
    (main.children || []).forEach(/** Update variant.childOverrides from the current entry. */ child => {
      const co = {};
      SLOT_OVERRIDABLE.forEach(/** Update co.k from SLOT_OVERRIDABLE. */ k => { if (child[k] !== undefined) co[k] = _deepClone(child[k]); });
      if (Object.keys(co).length) variant.childOverrides[child.id] = co;
    });

    State.set('elements', State.get('elements'));
    State.markDirty();
    if (typeof UI !== 'undefined') UI.showToast(`Style captured into "${variant.name}"`);
  }

  /**
   * Apply a variant to an instance.
   * variantId=null reverts to base (main) state.
   */
  function applyVariant(instanceId, variantId) {
    const inst = State.getElement(instanceId);
    if (!inst || !inst.mainId) return;
    const main = State.getElement(inst.mainId);
    if (!main) return;

    State.pushHistory();
    inst._activeVariant = variantId || null;

    // Re-resolve the instance from scratch to apply the cascade correctly
    const resolved = resolve(inst);
    OVERRIDABLE.forEach(/** Update inst.k from OVERRIDABLE. */ k => {
      if (!(k in (inst.overrides || {}))) {
        inst[k] = _deepClone(resolved[k]);
      }
    });

    // Re-sync children from resolved
    if (resolved.children) {
      inst.children = _deepClone(resolved.children);
      // Re-apply slot values on top
      if (inst.slotValues) {
        Object.keys(inst.slotValues).forEach(/** Apply inst.children.find to this entry. */ slotKey => {
          const childId = Object.keys(main.slots || {}).find(/** Match main.slots.k to slot key. */ k => main.slots[k] === slotKey);
          const child   = childId && inst.children.find(/** Match c.id to child id. */ c => c.id === childId);
          if (child) {
            SLOT_OVERRIDABLE.forEach(/** Update child.k from SLOT_OVERRIDABLE. */ k => {
              if (k in (inst.slotValues[slotKey] || {})) child[k] = inst.slotValues[slotKey][k];
            });
          }
        });
      }
    }

    State.set('elements', State.get('elements'));
    State.markDirty();
    if (typeof Canvas !== 'undefined') Canvas.renderAll();
  }

  /** Compute rename variant. Records undo history and marks the document as changed. */
  function renameVariant(mainId, variantId, name) {
    const main = State.getElement(mainId);
    if (!main || !main._isMain) return;
    const variant = (main.variants || []).find(/** Match v.id to variant id. */ v => v.id === variantId);
    if (!variant) return;
    State.pushHistory();
    variant.name = name;
    State.set('elements', State.get('elements'));
    State.markDirty();
  }

  /** Delete variant. Records undo history and marks the document as changed. */
  function deleteVariant(mainId, variantId) {
    const main = State.getElement(mainId);
    if (!main || !main._isMain) return;
    State.pushHistory();
    main.variants = (main.variants || []).filter(/** Exclude matching v.id and variant id. */ v => v.id !== variantId);
    // Revert instances that were on this variant
    _forEachInstance(mainId, /** Complete _forEachInstance; run applyVariant. */ inst => {
      if (inst._activeVariant === variantId) {
        inst._activeVariant = null;
        applyVariant(inst.id, null);
      }
    });
    State.set('elements', State.get('elements'));
    State.markDirty();
  }

  // ─── Helpers ────────────────────────────────────────────────────
  /** Compute for each instance. */
  function _forEachInstance(mainId, fn) {
    const elements = State.get('elements');
    Object.values(elements).forEach(/** Apply fn to this entry. */ el => {
      if (el.mainId === mainId) fn(el);
    });
  }

  /** Read main components. Returns a derived array. */
  function getMainComponents() {
    return Object.values(State.get('elements')).filter(/** Select el. is main. */ el => el._isMain);
  }

  /** Read instances. Returns a derived array. */
  function getInstances(mainId) {
    return Object.values(State.get('elements')).filter(/** Match el.main id to main id. */ el => el.mainId === mainId);
  }

  // ─── renderComponentsSidebar ────────────────────────────────────
  /**
   * Renders the "Your Components" section in the left sidebar.
   * Shows all main components as draggable cards with thumbnail previews.
   * Replaces the static preset-only view.
   */
  function renderComponentsSidebar() {
    const container = document.getElementById('panel-components');
    if (!container) return;

    const mains = getMainComponents();

    // Preserve search input
    const existingSearch = container.querySelector('#components-search-input');
    const searchVal = existingSearch ? existingSearch.value : '';

    container.innerHTML = `
      <div style="padding:8px 10px 6px;">
        <input id="components-search-input" type="text" placeholder="Search components…"
          value="${searchVal.replace(/"/g,'&quot;')}"
          style="width:100%;box-sizing:border-box;padding:5px 9px;font-size:11px;
                 border:1px solid var(--border-md);border-radius:var(--radius-sm);
                 background:var(--surface);color:var(--text-primary);outline:none;" />
      </div>
    `;

    // ── User components section ──────────────────────────────────
    if (mains.length === 0) {
      container.innerHTML += `
        <div style="padding:20px 16px;text-align:center;color:var(--text-tertiary);font-size:11px;line-height:1.6;">
          <div style="font-size:22px;margin-bottom:8px;">◻</div>
          No components yet.<br>
          Select an element and press <kbd style="background:var(--surface-2);padding:1px 5px;border-radius:3px;font-size:10px;">K</kbd>
          to make it a component.
        </div>`;
    } else {
      const section = document.createElement('div');
      section.className = 'comp-section';
      section.innerHTML = `<div style="font-size:10px;font-weight:500;letter-spacing:0.6px;text-transform:uppercase;
        color:var(--text-tertiary);padding:4px 12px 6px;">Your components</div>`;

      mains.forEach(/** Update card.className, card.dataset.mainId, card.style.cssText from mains. */ main => {
        const instCount = getInstances(main.id).length;
        const varCount  = (main.variants || []).length;
        const card = document.createElement('div');
        card.className = 'comp-card user-comp-card';
        card.dataset.mainId = main.id;
        card.style.cssText = `
          display:flex;align-items:center;gap:8px;
          padding:7px 10px;cursor:pointer;border-radius:6px;
          margin:0 6px 2px;transition:background 80ms;
        `;
        card.innerHTML = `
          <div style="width:36px;height:36px;border-radius:6px;border:1px solid var(--border-md);
               flex-shrink:0;overflow:hidden;background:${main.fill||'#F3F4F6'};
               display:flex;align-items:center;justify-content:center;font-size:9px;
               color:var(--text-tertiary);">
            ${_buildThumbnailSVG(main)}
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:12px;font-weight:500;color:var(--text-primary);
                 white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${_esc(main.label)}</div>
            <div style="font-size:10px;color:var(--text-tertiary);margin-top:1px;">
              ${instCount} instance${instCount!==1?'s':''}
              ${varCount ? ` · ${varCount} variant${varCount!==1?'s':''}` : ''}
            </div>
          </div>
          <button class="comp-ctx-btn" data-main-id="${main.id}" title="Options"
            style="opacity:0;width:20px;height:20px;border:none;background:none;
                   cursor:pointer;color:var(--text-tertiary);border-radius:4px;
                   display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor">
              <circle cx="8" cy="3" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="8" cy="13" r="1.5"/>
            </svg>
          </button>
        `;
        // Hover reveal ctx button
        card.addEventListener('mouseenter', /** Handle mouseenter for card; run card.querySelector. */ () => card.querySelector('.comp-ctx-btn').style.opacity = '1');
        card.addEventListener('mouseleave', /** Handle mouseleave for card; run card.querySelector. */ () => card.querySelector('.comp-ctx-btn').style.opacity = '0');
        // Click card → place instance on canvas
        card.addEventListener('click', /** Handle click for card; run e.target.closest and _placeInstance. */ e => {
          if (e.target.closest('.comp-ctx-btn')) return;
          _placeInstance(main.id);
        });
        // Ctx button → component options menu
        card.querySelector('.comp-ctx-btn').addEventListener('click', /** Handle click for card.querySelector; run e.stopPropagation and _showComponentContextMenu. */ e => {
          e.stopPropagation();
          _showComponentContextMenu(e, main.id);
        });
        section.appendChild(card);
      });

      container.appendChild(section);
    }

    // ── Preset library section ───────────────────────────────────
    const presets = _buildPresetsSection();
    container.appendChild(presets);
    if (window.NativeLibrary) NativeLibrary.mount(container, true);

    if (typeof Forms !== 'undefined' && Forms.PRESETS) {
      container.appendChild(_buildFormElementsSection());
    }

    // Re-bind search
    const searchInput = container.querySelector('#components-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', /** Handle input for searchInput; run this.value.toLowerCase and container.querySelectorAll. */ function () {
        const q = this.value.toLowerCase();
        container.querySelectorAll('.comp-card').forEach(/** Update card.style.display from container.querySelectorAll. */ card => {
          const label = (card.querySelector('span, div') || card).textContent.toLowerCase();
          card.style.display = (!q || label.includes(q)) ? '' : 'none';
        });
        container.querySelectorAll('.comp-section').forEach(/** Update s.style.display from container.querySelectorAll. */ s => {
          const any = [...s.querySelectorAll('.comp-card')].some(/** Exclude c.style.display against none. */ c => c.style.display !== 'none');
          s.style.display = any ? '' : 'none';
        });
      });
      if (searchVal) searchInput.dispatchEvent(new Event('input'));
    }

    if (window.Icons) Icons.refresh();
  }

  /** Compute place instance. */
  function _placeInstance(mainId) {
    const surfaceEl = document.getElementById('canvas-surface');
    const zoom      = State.get('zoom') / 100;
    const main      = State.getElement(mainId);
    if (!main) return;
    const vp = surfaceEl ? surfaceEl.getBoundingClientRect() : { width: 800, height: 600 };
    const cx  = Math.round(vp.width  / zoom / 2);
    const cy  = Math.round(vp.height / zoom / 2);
    const inst = createInstance(mainId, {
      x: cx - Math.round(main.width / 2),
      y: cy - Math.round(main.height / 2),
    });
    if (inst && typeof Canvas !== 'undefined') {
      Canvas.renderAll();
      Canvas.selectElement(inst.id);
    }
  }

  /** Show component context menu. */
  function _showComponentContextMenu(e, mainId) {
    const existing = document.getElementById('comp-ctx-menu');
    if (existing) existing.remove();

    const menu = document.createElement('div');
    menu.id = 'comp-ctx-menu';
    menu.style.cssText = `
      position:fixed;z-index:9999;background:var(--surface);
      border:1px solid var(--border-md);border-radius:8px;
      box-shadow:var(--shadow-lg);min-width:160px;padding:4px 0;font-size:12px;
    `;
    const items = [
      { label: 'Place instance', action: /** Compute action. Returns the result of _placeInstance. */ () => _placeInstance(mainId) },
      { label: 'Go to main component', action: /** Compute action. */ () => {
        if (typeof Canvas !== 'undefined') Canvas.selectElement(mainId);
        if (typeof Panel !== 'undefined') Panel.refresh(mainId);
      }},
      { label: '—' },
      { label: 'Duplicate component', action: /** Compute action. Returns the result of _duplicateMain. */ () => _duplicateMain(mainId) },
      { label: 'Delete component', action: /** Compute action. Returns the result of _deleteMain. */ () => _deleteMain(mainId), danger: true },
    ];
    items.forEach(/** Update sep.style.cssText, btn.textContent, btn.style.cssText from items. */ item => {
      if (item.label === '—') {
        const sep = document.createElement('div');
        sep.style.cssText = 'height:1px;background:var(--border-md);margin:3px 0;';
        menu.appendChild(sep);
        return;
      }
      const btn = document.createElement('button');
      btn.textContent = item.label;
      btn.style.cssText = `
        display:block;width:100%;text-align:left;padding:6px 12px;border:none;
        background:none;cursor:pointer;color:${item.danger?'var(--danger)':'var(--text-primary)'};
      `;
      btn.addEventListener('mouseenter', /** Handle mouseenter for btn; update btn.style.background. */ () => btn.style.background = 'var(--surface-hover)');
      btn.addEventListener('mouseleave', /** Handle mouseleave for btn; update btn.style.background. */ () => btn.style.background = 'none');
      btn.addEventListener('click', /** Handle click for btn; run menu.remove and item.action. */ async () => { menu.remove(); item.action(); });
      menu.appendChild(btn);
    });
    document.body.appendChild(menu);
    const rect = e.target.getBoundingClientRect();
    menu.style.left = Math.min(rect.left, window.innerWidth - 170) + 'px';
    menu.style.top  = rect.bottom + 4 + 'px';

    const close = /** Close ev. */ (ev) => { if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('mousedown', close); } };
    setTimeout(/** Defer document.addEventListener until this scheduled callback. */ () => document.addEventListener('mousedown', close), 0);
  }

  /** Duplicate main. Records undo history and marks the document as changed. */
  function _duplicateMain(mainId) {
    const main = State.getElement(mainId);
    if (!main) return;
    State.pushHistory();
    const newId  = _genId();
    const copy   = _deepClone(main);
    copy.id      = newId;
    copy.label   = main.label + ' Copy';
    copy.x       = main.x + 40;
    copy.y       = main.y + 40;
    // Re-key child ids to avoid sharing ids with original
    const idMap = {};
    (copy.children || []).forEach(/** Update idMap, child.id from the current entry. */ child => {
      const newChildId = _genId();
      idMap[child.id] = newChildId;
      child.id = newChildId;
    });
    // Re-key slots
    const newSlots = {};
    Object.keys(copy.slots || {}).forEach(/** Update newSlots from Object.keys. */ oldId => {
      if (idMap[oldId]) newSlots[idMap[oldId]] = copy.slots[oldId];
    });
    copy.slots = newSlots;
    const elements   = State.get('elements');
    const layerOrder = State.get('layerOrder');
    elements[newId]  = copy;
    layerOrder.push(newId);
    State.set('elements', elements);
    State.set('layerOrder', layerOrder);
    State.selectElement(newId);
    State.markDirty();
    renderComponentsSidebar();
    if (typeof Canvas !== 'undefined') Canvas.renderAll();
  }

  /** Delete main. */
  async function _deleteMain(mainId) {
    const main = State.getElement(mainId);
    if (!main) return;
    const instCount = getInstances(mainId).length;
    if (instCount > 0) {
      const ok = await MoreDialog.confirm(`"${main.label}" has ${instCount} instance${instCount!==1?'s':''}. Delete all?`);
      if (!ok) return;
      getInstances(mainId).forEach(/** Apply State.deleteElement to this entry. */ inst => State.deleteElement(inst.id));
    }
    State.deleteElement(mainId);
    renderComponentsSidebar();
    if (typeof Canvas !== 'undefined') Canvas.renderAll();
  }

  // ─── _buildThumbnailSVG ─────────────────────────────────────────
  /** Build thumbnail svg. Returns svg. */
  function _buildThumbnailSVG(main) {
    const W = 36, H = 36;
    const scaleX = W / (main.width  || 100);
    const scaleY = H / (main.height || 60);
    const sc     = Math.min(scaleX, scaleY, 1);
    const ox     = (W - main.width  * sc) / 2;
    const oy     = (H - main.height * sc) / 2;
    const r      = Math.min(main.borderRadius || 0, 8) * sc;
    const fill   = main.fill || '#E5E7EB';
    let svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<rect x="${ox.toFixed(1)}" y="${oy.toFixed(1)}"
              width="${(main.width*sc).toFixed(1)}" height="${(main.height*sc).toFixed(1)}"
              rx="${r.toFixed(1)}" fill="${_escFill(fill)}" opacity="0.9"/>`;
    // Render children as micro-rects
    (main.children || []).slice(0, 8).forEach(/** Update svg from slice. */ child => {
      const cx = ox + child.x * sc;
      const cy = oy + child.y * sc;
      const cw = child.width  * sc;
      const ch = child.height * sc;
      if (cw < 1 || ch < 1) return;
      const cr = Math.min(child.borderRadius || 0, 4) * sc;
      svg += `<rect x="${cx.toFixed(1)}" y="${cy.toFixed(1)}"
                width="${cw.toFixed(1)}" height="${ch.toFixed(1)}"
                rx="${cr.toFixed(1)}" fill="${_escFill(child.fill||'#D1D5DB')}" opacity="0.85"/>`;
    });
    svg += `</svg>`;
    return svg;
  }

  /** Compute esc fill. */
  function _escFill(fill) {
    // Only allow safe color values in SVG attributes
    if (!fill || fill === 'transparent') return 'none';
    if (/^#[0-9a-fA-F]{3,8}$/.test(fill)) return fill;
    if (/^rgb/.test(fill)) return fill;
    return '#E5E7EB';
  }

  // ─── Preset library builder ─────────────────────────────────────
  /** Build presets section. Returns section. */
  function _buildPresetsSection() {
    const section = document.createElement('div');
    section.className = 'comp-section';
    section.innerHTML = `<div style="font-size:10px;font-weight:500;letter-spacing:0.6px;text-transform:uppercase;
      color:var(--text-tertiary);padding:8px 12px 6px;border-top:1px solid var(--border);margin-top:4px;">
      Presets</div>`;

    const presets = [
      { comp:'Visual button', icon:'■', w:140, h:44,  def:{ type:'rect', label:'Button', fill:'#1A56DB', borderRadius:8, text:'Button', textColor:'#fff', fontWeight:600, textAlign:'center' }},
      { comp:'Card',     icon:'▢', w:320, h:200, def:{ type:'rect', label:'Card', fill:'#fff', borderRadius:12, borderWidth:1, borderColor:'#E5E7EB', shadow:{ x:0, y:4, blur:16, spread:0, color:'rgba(0,0,0,0.06)' }}},
      { comp:'Badge',    icon:'●', w:80,  h:28,  def:{ type:'rect', label:'Badge', fill:'#DCFCE7', borderRadius:9999, text:'Badge', textColor:'#15803D', fontWeight:500, textAlign:'center', fontSize:12 }},
      { comp:'Avatar',   icon:'◉', w:48,  h:48,  def:{ type:'ellipse', label:'Avatar', fill:'#1A56DB' }},
      { comp:'Navbar',   icon:'═', w:800, h:64,  def:{ type:'rect', label:'Navbar', fill:'#fff', borderWidth:1, borderColor:'#E5E7EB' }},
      { comp:'Toggle',   icon:'⬭', w:48,  h:28,  def:{ type:'rect', label:'Toggle', fill:'#22C55E', borderRadius:9999 }},
      { comp:'Table',    icon:'⊞', w:480, h:200, def:{ type:'rect', label:'Table', fill:'#fff', borderRadius:8, borderWidth:1, borderColor:'#E5E7EB' }},
    ];

    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:0 6px 8px;';

    presets.forEach(/** Update card.className, card.dataset.comp, card.title from presets. */ ({ comp, icon, w, h, def }) => {
      const card = document.createElement('div');
      card.className = 'comp-card';
      card.dataset.comp = comp;
      card.title = comp === 'Visual button'
        ? 'Decorative shape only — use Form elements (Submit / Reset / Link) for real actions'
        : ('Add ' + comp + ' to canvas');
      card.style.cssText = `
        display:flex;flex-direction:column;align-items:center;justify-content:center;
        gap:4px;padding:8px 4px;cursor:pointer;border-radius:6px;border:1px solid var(--border);
        background:var(--surface);transition:background 80ms;text-align:center;
      `;
      card.innerHTML = `
        <span style="font-size:16px;line-height:1;">${icon}</span>
        <span style="font-size:11px;color:var(--text-secondary);">${comp}</span>
      `;
      card.addEventListener('mouseenter', /** Handle mouseenter for card; update card.style.background. */ () => card.style.background = 'var(--surface-hover)');
      card.addEventListener('mouseleave', /** Handle mouseleave for card; update card.style.background. */ () => card.style.background = 'var(--surface)');
      card.addEventListener('click', /** Handle click for card; run _addPreset. */ () => _addPreset(comp, def, w, h));
      grid.appendChild(card);
    });
    section.appendChild(grid);
    return section;
  }

  /** Build form elements section. Returns section. */
  function _buildFormElementsSection() {
    const section = document.createElement('div');
    section.className = 'comp-section';
    section.innerHTML = `<div style="font-size:10px;font-weight:500;letter-spacing:0.6px;text-transform:uppercase;
      color:var(--text-tertiary);padding:8px 12px 6px;border-top:1px solid var(--border);margin-top:4px;">
      Form elements</div>`;

    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:0 6px 8px;';

    Forms.PRESETS.forEach(/** Update card.className, card.dataset.comp, card.title from Forms.PRESETS. */ function ({ comp, icon, w, h, def }) {
      const card = document.createElement('div');
      card.className = 'comp-card';
      card.dataset.comp = comp;
      card.title = comp === 'Submit' ? 'Real submit — auto-links to nearest Form'
        : comp === 'Reset' ? 'Clears linked form fields'
        : comp === 'Link' ? 'Opens URL — set Link URL in properties'
        : ('Add ' + comp + ' to canvas');
      card.style.cssText = `
        display:flex;flex-direction:column;align-items:center;justify-content:center;
        gap:4px;padding:8px 4px;cursor:pointer;border-radius:6px;border:1px solid var(--border);
        background:var(--surface);transition:background 80ms;text-align:center;
      `;
      card.innerHTML = `
        <span style="font-size:16px;line-height:1;">${icon}</span>
        <span style="font-size:11px;color:var(--text-secondary);">${comp}</span>
      `;
      card.addEventListener('mouseenter', /** Handle mouseenter for card; update card.style.background. */ () => card.style.background = 'var(--surface-hover)');
      card.addEventListener('mouseleave', /** Handle mouseleave for card; update card.style.background. */ () => card.style.background = 'var(--surface)');
      card.addEventListener('click', /** Handle click for card; run _addPreset. */ () => _addPreset(comp, def, w, h));
      grid.appendChild(card);
    });
    section.appendChild(grid);
    return section;
  }

  /** Add preset. */
  function _addPreset(name, def, w, h) {
    const surfaceEl = document.getElementById('canvas-surface');
    const zoom      = State.get('zoom') / 100;
    const vp        = surfaceEl ? surfaceEl.getBoundingClientRect() : { width: 800, height: 600 };
    const isForm    = typeof Forms !== 'undefined' && Forms.isFormType(def.type);
    const sameType  = isForm
      ? Object.values(State.get('elements') || {}).filter(/** Match e.type to def.type. */ e => e.type === def.type).length
      : 0;
    let label = def.label || name;
    if (sameType > 0 && isForm) label = `${label} ${sameType + 1}`;
    const stackY  = sameType * (h + 12);
    const x = Math.round(vp.width  / zoom / 2 - w / 2);
    const y = Math.round(vp.height / zoom / 2 - h / 2) + stackY;
    const elements = State.get('elements') || {};
    const props = {
      ...def,
      label,
      width: w,
      height: h,
      x,
      y,
    };
    if (isForm && typeof Forms !== 'undefined') {
      if (def.type === 'form-container' && Forms.uniqueFormName) {
        const existingNames = Object.values(elements).filter(/** Check e.type against form-container. */ e => e.type === 'form-container').length;
        if (!def.formName || def.formName === 'my-form' && existingNames > 0) {
          props.formName = Forms.uniqueFormName(elements);
        }
      } else if (Forms.needsFormRef && Forms.needsFormRef(def.type) && Forms.inferFormRef && !def.formRef) {
        props.formRef = Forms.inferFormRef(props, elements);
      }
    }
    const el = State.addElement(props);
    if (typeof Canvas !== 'undefined') Canvas.selectElement(el.id);
    if (typeof UI !== 'undefined') UI.showToast(`${name} added`);
  }

  // ─── renderInstancePanel ────────────────────────────────────────
  /**
   * Render the right-panel component section for the selected element.
   * Handles: main component, instance, plain component type.
   * Injects into #prop-section-component via innerHTML replacement of the body.
   */
  function renderComponentPanel(el) {
    if (!el) return;
    const section = document.getElementById('prop-section-component');
    if (!section) return;

    // Build the new inner HTML
    let html = '';

    if (el._isMain) {
      html = _buildMainPanel(el);
    } else if (el.mainId) {
      html = _buildInstancePanel(el);
    } else {
      // Plain component type — offer to make main
      html = `
        <div style="padding:10px 12px;">
          <p style="font-size:11px;color:var(--text-secondary);margin:0 0 8px;">
            This element has type "component" but isn't a main component or instance.
          </p>
          <button id="comp-make-main-btn"
            style="width:100%;padding:6px;font-size:11px;border-radius:5px;
                   border:1px solid var(--accent);background:var(--accent-dim);
                   color:var(--accent-text);cursor:pointer;">
            Make Main Component
          </button>
        </div>`;
    }

    // Inject into the section body
    let body = section.querySelector('.prop-section-body');
    if (!body) {
      body = document.createElement('div');
      body.className = 'prop-section-body';
      section.appendChild(body);
    }
    body.innerHTML = html;
    _bindComponentPanelEvents(el, body);
  }

  /** Build main panel. */
  function _buildMainPanel(el) {
    const instCount = getInstances(el.id).length;
    const variants  = el.variants || [];
    const children  = el.children || [];
    const slots     = el.slots    || {};

    const variantsHtml = variants.map(/** Build the formatted text. */ v => {
      const propCount = Object.keys(v.props || {}).length;
      return `
        <div class="variant-row" data-variant-id="${_esc(v.id)}"
          style="display:flex;align-items:center;gap:4px;padding:4px 0;">
          <input class="variant-name-input" type="text" value="${_esc(v.name)}"
            data-variant-id="${_esc(v.id)}"
            style="flex:1;padding:3px 6px;font-size:11px;border:1px solid var(--border-md);
                   border-radius:4px;background:var(--surface);color:var(--text-primary);outline:none;" />
          <span style="font-size:10px;color:var(--text-tertiary);white-space:nowrap;min-width:44px;">
            ${propCount} prop${propCount!==1?'s':''}
          </span>
          <button class="variant-capture-btn" data-variant-id="${_esc(v.id)}" title="Capture current style"
            style="padding:2px 6px;font-size:10px;border:1px solid var(--border-md);border-radius:4px;
                   background:none;color:var(--text-secondary);cursor:pointer;">↓</button>
          <button class="variant-del-btn" data-variant-id="${_esc(v.id)}" title="Delete"
            style="width:18px;height:18px;border:none;background:none;color:var(--text-tertiary);
                   cursor:pointer;border-radius:3px;display:flex;align-items:center;justify-content:center;">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>`;
    }).join('');

    const childrenHtml = children.map(/** Build the formatted text. */ child => {
      const isSlot = child.id in slots;
      const slotKey = slots[child.id] || '';
      return `
        <div class="comp-child-row" data-child-id="${_esc(child.id)}"
          style="display:flex;align-items:center;gap:4px;padding:3px 0;font-size:11px;">
          <span style="color:var(--text-secondary);flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${_esc(child.label || child.type)}
          </span>
          ${isSlot
            ? `<span style="font-size:9px;padding:1px 5px;border-radius:3px;background:var(--accent-dim);
                           color:var(--accent-text);white-space:nowrap;">slot: ${_esc(slotKey)}</span>`
            : `<button class="make-slot-btn" data-child-id="${_esc(child.id)}" title="Make slot"
                style="font-size:9px;padding:1px 5px;border-radius:3px;border:1px dashed var(--border-md);
                       background:none;color:var(--text-tertiary);cursor:pointer;">+ slot</button>`
          }
          <button class="remove-child-btn" data-child-id="${_esc(child.id)}" title="Remove child"
            style="width:16px;height:16px;border:none;background:none;color:var(--text-tertiary);
                   cursor:pointer;border-radius:3px;display:flex;align-items:center;justify-content:center;">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>`;
    }).join('');

    return `
      <div style="padding:0 12px 12px;">
        <!-- Main component banner -->
        <div style="padding:8px 10px;border-radius:7px;background:#7C3AED;color:#fff;font-size:11px;
                    font-weight:500;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;">
          <span>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
              style="vertical-align:-1px;margin-right:5px;">
              <rect x="2" y="7" width="9" height="9" rx="1"/><rect x="13" y="7" width="9" height="9" rx="1"/>
              <rect x="7" y="2" width="10" height="5" rx="1"/>
            </svg>
            Main component
          </span>
          <span style="opacity:0.8;font-weight:400;">
            ${instCount} instance${instCount!==1?'s':''}
          </span>
        </div>

        <!-- Create instance -->
        <button id="comp-create-inst-btn"
          style="width:100%;padding:6px;font-size:11px;border-radius:5px;margin-bottom:10px;
                 border:1px solid var(--border-md);background:var(--surface);
                 color:var(--text-primary);cursor:pointer;">
          + Create Instance
        </button>

        <!-- Variants -->
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <span style="font-size:10px;font-weight:500;letter-spacing:0.5px;text-transform:uppercase;
                       color:var(--text-tertiary);">Variants</span>
          <button id="comp-add-variant-btn"
            style="font-size:10px;padding:2px 7px;border-radius:4px;border:1px solid var(--border-md);
                   background:none;color:var(--text-secondary);cursor:pointer;">+ Add</button>
        </div>
        ${variants.length === 0
          ? `<p style="font-size:11px;color:var(--text-tertiary);margin:0 0 10px;">
               No variants — add one, then style the component and click ↓ to capture.</p>`
          : `<div id="variant-list" style="margin-bottom:10px;">${variantsHtml}</div>`
        }

        <!-- Children / Slots -->
        ${children.length > 0 ? `
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
            <span style="font-size:10px;font-weight:500;letter-spacing:0.5px;text-transform:uppercase;
                         color:var(--text-tertiary);">Children & Slots</span>
          </div>
          <div id="comp-children-list">${childrenHtml}</div>
        ` : ''}
      </div>`;
  }

  /** Build instance panel. */
  function _buildInstancePanel(el) {
    const main       = State.getElement(el.mainId);
    const overKeys   = Object.keys(el.overrides || {});
    const slotKeys   = Object.keys(el.slotValues || {});
    const variants   = (main && main.variants) || [];

    const variantBtns = [`
      <button class="inst-variant-btn" data-variant-id="" style="
        padding:3px 9px;font-size:11px;border-radius:4px;cursor:pointer;
        border:1px solid var(--border-md);
        background:${!el._activeVariant ? 'var(--accent-dim)' : 'var(--surface)'};
        color:${!el._activeVariant ? 'var(--accent-text)' : 'var(--text-primary)'};
        font-weight:${!el._activeVariant ? '500' : '400'};">Base</button>`];

    variants.forEach(/** Apply _esc to this entry. */ v => {
      const isActive = el._activeVariant === v.id;
      variantBtns.push(`
        <button class="inst-variant-btn" data-variant-id="${_esc(v.id)}" style="
          padding:3px 9px;font-size:11px;border-radius:4px;cursor:pointer;
          border:1px solid var(--border-md);
          background:${isActive ? 'var(--accent-dim)' : 'var(--surface)'};
          color:${isActive ? 'var(--accent-text)' : 'var(--text-primary)'};
          font-weight:${isActive ? '500' : '400'};">${_esc(v.name)}</button>`);
    });

    // Slot value editors for slots that can be text-overridden
    const slots = (main && main.slots) || {};
    const slotEditors = Object.keys(slots).map(/** Build the formatted text. */ childId => {
      const slotKey  = slots[childId];
      const mainChild = ((main && main.children) || []).find(/** Match c.id to child id. */ c => c.id === childId);
      if (!mainChild || !mainChild.text) return ''; // only show text slots for now
      const currentVal = (el.slotValues || {})[slotKey];
      const displayVal = currentVal ? currentVal.text : (mainChild.text || '');
      const isOverridden = !!currentVal;
      return `
        <div style="margin-bottom:6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:3px;">
            <label style="font-size:10px;color:var(--text-tertiary);">${_esc(slotKey)}</label>
            ${isOverridden ? `<button class="slot-reset-btn" data-slot-key="${_esc(slotKey)}"
              style="font-size:9px;padding:1px 5px;border-radius:3px;border:none;
                     background:var(--danger-dim);color:var(--danger-text);cursor:pointer;">reset</button>` : ''}
          </div>
          <input type="text" class="slot-text-input" data-slot-key="${_esc(slotKey)}"
            value="${_esc(displayVal)}"
            style="width:100%;box-sizing:border-box;padding:4px 8px;font-size:11px;
                   border:1px solid ${isOverridden ? 'var(--accent)' : 'var(--border-md)'};
                   border-radius:4px;background:var(--surface);color:var(--text-primary);outline:none;" />
        </div>`;
    }).filter(Boolean).join('');

    return `
      <div style="padding:0 12px 12px;">
        <!-- Instance banner -->
        <div style="padding:8px 10px;border-radius:7px;background:#5B21B6;color:#fff;font-size:11px;
                    font-weight:500;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;">
          <span>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              style="vertical-align:-1px;margin-right:5px;">
              <rect x="8" y="8" width="13" height="13" rx="2"/>
              <path d="M3 16V5a2 2 0 0 1 2-2h11"/>
            </svg>
            ${_esc(main ? main.label : '(deleted)')}
          </span>
          <button id="comp-goto-main-btn"
            style="background:rgba(255,255,255,0.15);border:none;color:#fff;font-size:10px;
                   padding:2px 6px;border-radius:3px;cursor:pointer;">Go to main →</button>
        </div>

        ${variants.length > 0 ? `
          <div style="margin-bottom:10px;">
            <div style="font-size:10px;font-weight:500;letter-spacing:0.5px;text-transform:uppercase;
                         color:var(--text-tertiary);margin-bottom:5px;">Variant</div>
            <div style="display:flex;flex-wrap:wrap;gap:4px;">${variantBtns.join('')}</div>
          </div>` : ''}

        ${slotEditors ? `
          <div style="margin-bottom:10px;">
            <div style="font-size:10px;font-weight:500;letter-spacing:0.5px;text-transform:uppercase;
                         color:var(--text-tertiary);margin-bottom:5px;">Slot content</div>
            ${slotEditors}
          </div>` : ''}

        <!-- Overrides -->
        <div style="margin-bottom:8px;">
          <div style="font-size:10px;font-weight:500;letter-spacing:0.5px;text-transform:uppercase;
                       color:var(--text-tertiary);margin-bottom:5px;">Overrides</div>
          ${overKeys.length === 0 && slotKeys.length === 0
            ? `<span style="font-size:11px;color:var(--text-tertiary);">Synced to main</span>`
            : `<div style="font-size:11px;color:var(--text-secondary);">
                 ${[...overKeys, ...slotKeys.map(/** Complete slotKeys.map. */ k=>'slot:'+k)].join(', ')}
               </div>`}
        </div>

        <!-- Actions -->
        <div style="display:flex;flex-direction:column;gap:4px;">
          <button id="comp-reset-overrides-btn"
            style="padding:5px;font-size:11px;border-radius:5px;border:1px solid var(--border-md);
                   background:var(--surface);color:var(--text-primary);cursor:pointer;">
            Reset all overrides
          </button>
          <button id="comp-detach-btn"
            style="padding:5px;font-size:11px;border-radius:5px;border:1px solid var(--border-md);
                   background:var(--surface);color:var(--danger);cursor:pointer;">
            Detach instance
          </button>
        </div>
      </div>`;
  }

  // ─── Event binding for the component panel ──────────────────────
  /** Bind component panel events. */
  function _bindComponentPanelEvents(el, body) {
    const id = el.id;

    // Main component: create instance
    const ciBtn = body.querySelector('#comp-create-inst-btn');
    if (ciBtn) {
      ciBtn.addEventListener('click', /** Handle click for ciBtn; run createInstance and renderComponentsSidebar. */ () => {
        createInstance(id);
        renderComponentsSidebar();
        // Re-render panel so instance count updates
        const fresh = State.getElement(id);
        if (fresh) renderComponentPanel(fresh);
      });
    }

    // Main component: add variant
    const avBtn = body.querySelector('#comp-add-variant-btn');
    if (avBtn) {
      avBtn.addEventListener('click', /** Handle click for avBtn; run State.getElement and map. */ () => {
        const fresh = State.getElement(id);
        if (!fresh) return;
        const names = (fresh.variants || []).map(/** Select v.name. */ v => v.name);
        const suggestions = ['Hover','Active','Disabled','Focus','Dark','Small','Large','Loading'];
        let name = 'Hover';
        for (const s of suggestions) { if (!names.includes(s)) { name = s; break; } }
        addVariant(id, name);
        renderComponentPanel(State.getElement(id));
      });
    }

    // Variant name rename
    body.querySelectorAll('.variant-name-input').forEach(/** Apply input.addEventListener to this entry. */ input => {
      input.addEventListener('blur', /** Handle blur for input; run State.getElement and find. */ () => {
        const vid = input.dataset.variantId;
        const fresh = State.getElement(id);
        if (!fresh) return;
        const variant = (fresh.variants||[]).find(/** Match v.id to vid. */ v=>v.id===vid);
        if (variant && input.value.trim() && input.value !== variant.name) {
          renameVariant(id, vid, input.value.trim());
        }
      });
      input.addEventListener('keydown', /** Handle keydown for input; run input.blur. */ e => { if (e.key==='Enter') input.blur(); });
    });

    // Variant capture
    body.querySelectorAll('.variant-capture-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run captureIntoVariant and renderComponentPanel. */ () => {
        captureIntoVariant(id, btn.dataset.variantId);
        renderComponentPanel(State.getElement(id));
      });
    });

    // Variant delete
    body.querySelectorAll('.variant-del-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run deleteVariant and renderComponentPanel. */ () => {
        deleteVariant(id, btn.dataset.variantId);
        renderComponentPanel(State.getElement(id));
      });
    });

    // Remove child from main
    body.querySelectorAll('.remove-child-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run removeChildFromMain and Canvas.renderAll. */ () => {
        removeChildFromMain(id, btn.dataset.childId);
        if (typeof Canvas !== 'undefined') Canvas.renderAll();
        renderComponentPanel(State.getElement(id));
      });
    });

    // Make child a slot
    body.querySelectorAll('.make-slot-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run State.getElement and find. Records undo history and marks the document as changed. */ () => {
        const el = State.getElement(id);
        if (!el || !el.slots) return;
        const child = (el.children||[]).find(/** Match c.id to btn.dataset.child id. */ c=>c.id===btn.dataset.childId);
        if (!child) return;
        State.pushHistory();
        el.slots[child.id] = _slugify(child.label||'slot');
        State.set('elements', State.get('elements'));
        State.markDirty();
        renderComponentPanel(State.getElement(id));
      });
    });

    // Instance: go to main
    const gotoBtn = body.querySelector('#comp-goto-main-btn');
    if (gotoBtn && el.mainId) {
      gotoBtn.addEventListener('click', /** Handle click for gotoBtn; run Canvas.selectElement. */ () => {
        if (typeof Canvas !== 'undefined') Canvas.selectElement(el.mainId);
      });
    }

    // Instance: variant switcher
    body.querySelectorAll('.inst-variant-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run applyVariant and renderComponentPanel. */ () => {
        const vid = btn.dataset.variantId || null;
        applyVariant(id, vid);
        renderComponentPanel(State.getElement(id));
      });
    });

    // Instance: slot text inputs
    body.querySelectorAll('.slot-text-input').forEach(/** Apply input.addEventListener to this entry. */ input => {
      input.addEventListener('input', /** Handle input for input; run setSlotValue and Canvas.renderAll. */ () => {
        setSlotValue(id, input.dataset.slotKey, { text: input.value });
        if (typeof Canvas !== 'undefined') Canvas.renderAll();
      });
    });

    // Instance: slot reset
    body.querySelectorAll('.slot-reset-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run setSlotValue and Canvas.renderAll. */ () => {
        setSlotValue(id, btn.dataset.slotKey, null);
        if (typeof Canvas !== 'undefined') Canvas.renderAll();
        renderComponentPanel(State.getElement(id));
      });
    });

    // Instance: reset all overrides
    const resetBtn = body.querySelector('#comp-reset-overrides-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', /** Handle click for resetBtn; run resetInstanceOverrides and renderComponentPanel. */ () => {
        resetInstanceOverrides(id);
        renderComponentPanel(State.getElement(id));
      });
    }

    // Instance: detach
    const detachBtn = body.querySelector('#comp-detach-btn');
    if (detachBtn) {
      detachBtn.addEventListener('click', /** Handle click for detachBtn; run detachInstance and Panel.refresh. */ () => {
        detachInstance(id);
        if (typeof Panel !== 'undefined') Panel.refresh(id);
      });
    }

    // Offer to make main
    const makeMainBtn = body.querySelector('#comp-make-main-btn');
    if (makeMainBtn) {
      makeMainBtn.addEventListener('click', /** Handle click for makeMainBtn; run makeComponent and renderComponentsSidebar. */ () => {
        makeComponent(id);
        renderComponentsSidebar();
        renderComponentPanel(State.getElement(id));
      });
    }
  }

  // ─── Keyboard shortcut: K = make component ──────────────────────
  /** Bind keyboard shortcuts. */
  function _bindKeyboardShortcuts() {
    document.addEventListener('keydown', /** Handle keydown for document; run State.getElement and createInstance. */ e => {
      if ((e.key === 'k' || e.key === 'K') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.defaultPrevented) {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
        const selId = State.get('selectedElementId');
        if (!selId) return;
        const el = State.getElement(selId);
        if (!el) return;
        if (el._isMain) {
          createInstance(selId);
          renderComponentsSidebar();
        } else if (!el.mainId) {
          makeComponent(selId);
          renderComponentsSidebar();
          renderComponentPanel(State.getElement(selId));
        }
      }
    });
  }

  // ─── Subscribe to State changes to keep sidebar live ────────────
  /** Subscribe to to state. */
  function _subscribeToState() {
    State.on('elements', /** Handle elements for State; run clearTimeout and setTimeout. */ () => {
      // Debounce the sidebar re-render
      clearTimeout(_sidebarTimer);
      _sidebarTimer = setTimeout(/** Defer renderComponentsSidebar until this scheduled callback. */ () => {
        if (State.get('sidebarTab') === 'components') {
          renderComponentsSidebar();
        }
      }, 150);
    });
  }
  let _sidebarTimer = null;

  // ─── Helpers ────────────────────────────────────────────────────
  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function _esc(str) {
    return String(str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // ─── init ───────────────────────────────────────────────────────
  /** Initialize the supplied value. */
  function init() {
    _bindKeyboardShortcuts();
    _subscribeToState();
    renderComponentsSidebar();
  }

  // ─── Public API ─────────────────────────────────────────────────
  return {
    init,
    resolve,
    makeComponent,
    createInstance,
    updateMain,
    addChildToMain,
    updateChildOnMain,
    removeChildFromMain,
    setInstanceOverride,
    setSlotValue,
    resetInstanceOverrides,
    detachInstance,
    addVariant,
    captureIntoVariant,
    applyVariant,
    renameVariant,
    deleteVariant,
    getMainComponents,
    getInstances,
    renderComponentsSidebar,
    renderComponentPanel,
  };

})();

globalThis.Components = Components;