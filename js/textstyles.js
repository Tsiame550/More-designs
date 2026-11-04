/**
 * textstyles.js — Reusable typography styles and inline text formatting.
 */

const TextStyles = (/** Initialize the textstyles module in its private scope. */ () => {

  const STYLE_DEFAULTS = {
    fontFamily: 'Inter, system-ui', fontSize: 16, fontWeight: 400,
    lineHeight: 1.5, letterSpacing: 0, textColor: '#111827',
    textAlign: 'left', italic: false, underline: false,
    strikethrough: false, textTransform: 'none', tags: [],
  };

  const BUILT_IN_STYLES = [
    { id: 'ts-h1',      name: 'H1',          fontSize: 32, fontWeight: 700, lineHeight: 1.2, tags: ['heading'] },
    { id: 'ts-h2',      name: 'H2',          fontSize: 24, fontWeight: 600, lineHeight: 1.3, tags: ['heading'] },
    { id: 'ts-h3',      name: 'H3',          fontSize: 18, fontWeight: 600, lineHeight: 1.4, tags: ['heading'] },
    { id: 'ts-body',    name: 'Body',         fontSize: 14, fontWeight: 400, lineHeight: 1.6, tags: ['body'] },
    { id: 'ts-body-sm', name: 'Body Small',   fontSize: 12, fontWeight: 400, lineHeight: 1.6, tags: ['body'] },
    { id: 'ts-label',   name: 'Label',        fontSize: 12, fontWeight: 500, lineHeight: 1.4, textTransform: 'uppercase', tags: ['label'] },
    { id: 'ts-caption', name: 'Caption',      fontSize: 11, fontWeight: 400, lineHeight: 1.4, textColor: '#6B7280', tags: ['caption'] },
    { id: 'ts-code',    name: 'Code',         fontSize: 13, fontWeight: 400, lineHeight: 1.6, fontFamily: 'DM Mono, monospace', tags: ['code'] },
  ];

  /** Read styles. */
  function _getStyles() { return State.get('textStyles') || []; }
  /** Resolve s. Returns a merged object. */
  function _resolve(s)  { return Object.assign({}, STYLE_DEFAULTS, s); }
  /** Generate id. */
  function _genId()     { return 'ts-' + Date.now().toString(36) + Math.random().toString(36).slice(2,5); }
  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function _esc(s)      { return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  /** Compute weight label. */
  function _weightLabel(w) {
    return ({100:'Thin',200:'ExLight',300:'Light',400:'Regular',500:'Medium',600:'SemiBold',700:'Bold',800:'ExBold',900:'Black'})[w] || w;
  }

  const STYLE_KEYS=['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','textColor','textAlign','italic','underline','strikethrough','textTransform'];
  /** Compute rows. Returns result. */
  function _rows() {
    const result=[];const walk=/** Walk nodes and input. Returns the result of nodes.forEach. */ (nodes,locked=false)=>nodes.forEach(/** Apply walk to this entry. */ node=>{const blocked=locked||node.locked;result.push({node,locked:blocked});walk(node.children||[],blocked);});walk(Object.values(State.peekElements()));return result;
  }
  /** Commit change and input. Records undo history and marks the document as changed. */
  function _commit(change,definitions=false) {
    State.pushHistory(definitions?{includeTextStyles:true}:undefined);
    State.runWithoutHistory(change);State.set('textStylesTs',(State.get('textStylesTs')||0)+1);State.notifyElements();State.markDirty();
    if(typeof Canvas!=='undefined')Canvas.renderAll();
  }
  /** Compute style props. Returns the result of Object.fromEntries. */
  function _styleProps(input) {
    return Object.fromEntries(Object.entries(input||{}).filter(/** Exclude matching value and undefined and check membership in. */ ([key,value])=>value!==undefined&&[...STYLE_KEYS,'name','tags'].includes(key)));
  }

  /** Create style. Returns id from style. */
  function createStyle(partial) {
    const style={...STYLE_DEFAULTS,..._styleProps(partial),id:_genId(),name:partial?.name||'Style '+(_getStyles().length+1)};
    _commit(/** Complete _commit; set the supplied value. */ ()=>State.set('textStyles',_getStyles().concat([style])),true);return style.id;
  }
  /** Update style. */
  function updateStyle(id,props) {
    const original=getStyle(id);if(!original)return;
    const patch=_styleProps(props),prior=_resolve(original),changed=STYLE_KEYS.filter(/** Complete STYLE_KEYS.filter. */ key=>key in patch&&patch[key]!==prior[key]);
    _commit(/** Complete _commit; run _getStyles and getUsages. */ ()=>{
      State.set('textStyles',_getStyles().map(/** Build a result with or reuse style. */ style=>style.id===id?{...style,...patch}:style));
      for(const node of getUsages(id))for(const key of changed){
        // A differing local value is a manual override, so retain it.
        if(node[key]===undefined||node[key]===prior[key]){node[key]=patch[key];if(key==='textColor')node.preserveTextColor=true;}
      }
    },true);
  }
  /** Delete style. */
  function deleteStyle(id) {
    if(!getStyle(id))return;
    _commit(/** Complete _commit; run _getStyles and getUsages. */ ()=>{State.set('textStyles',_getStyles().filter(/** Exclude matching style.id and id. */ style=>style.id!==id));getUsages(id).forEach(/** Update node.textStyleId from getUsages. */ node=>node.textStyleId=null);},true);
  }
  /** Duplicate style. Returns the result of createStyle. */
  function duplicateStyle(id) {
    const source=getStyle(id);if(!source)return;
    return createStyle({...source,name:source.name+' Copy'});
  }
  /** Read style. */
  function getStyle(id) {return _getStyles().find(/** Match style.id to id. */ style=>style.id===id)||null;}
  /** Read usages. Returns a derived array. */
  function getUsages(id) {return _rows().map(/** Select row.node. */ row=>row.node).filter(/** Match node.text style id to id. */ node=>node.textStyleId===id);}
  /** Compute targets. Returns a derived array. */
  function _targets(elementIds) {
    const ids=new Set(Array.isArray(elementIds)?elementIds:[elementIds]);
    return _rows().filter(/** Check membership in ids and exclude row.locked and check row.node.type against text or trim the supplied value. */ row=>ids.has(row.node.id)&&!row.locked&&(row.node.type==='text'||row.node.text?.trim())).map(/** Select row.node. */ row=>row.node);
  }
  /** Apply style. */
  function applyStyle(elementIds,styleId) {
    const style=getStyle(styleId);if(!style)return;
    const targets=_targets(elementIds).filter(/** Exclude matching node.text style id and style id. */ node=>node.textStyleId!==styleId);if(!targets.length)return;
    const values=_resolve(style);
    _commit(/** Complete _commit; compute for each. */ ()=>targets.forEach(/** Update node.textStyleId, node.preserveTextColor from targets. */ node=>{node.textStyleId=styleId;STYLE_KEYS.forEach(/** Update node.key from STYLE_KEYS. */ key=>node[key]=values[key]);node.preserveTextColor=true;}));
  }
  /** Detach style. */
  function detachStyle(elementIds) {
    const targets=_targets(elementIds).filter(/** Select node.text style id. */ node=>node.textStyleId);if(!targets.length)return;
    _commit(/** Complete _commit; compute for each. */ ()=>targets.forEach(/** Update node.textStyleId from targets. */ node=>node.textStyleId=null));
  }

  /** Push overrides to style. */
  function pushOverridesToStyle(elementId) {
    var el = State.getElement(elementId); if (!el||!el.textStyleId) return;
    updateStyle(el.textStyleId, {
      fontFamily:el.fontFamily, fontSize:el.fontSize, fontWeight:el.fontWeight,
      lineHeight:el.lineHeight, letterSpacing:el.letterSpacing, textColor:el.textColor,
      textAlign:el.textAlign, italic:el.italic, underline:el.underline,
      strikethrough:el.strikethrough, textTransform:el.textTransform,
    });
  }

  /** Build segments. Returns a derived array. */
  function buildSegments(el) {
    var text = el.text||'', spans = (el.textSpans||[]).filter(/** Complete filter. */ function(s){return s.start<text.length;});
    if (!spans.length) return [{text:text,props:{}}];
    var pts = new Set([0,text.length]);
    spans.forEach(/** Apply pts.add to this entry. */ function(s){pts.add(s.start);pts.add(Math.min(s.end,text.length));});
    var sorted = Array.from(pts).sort(/** Compare a with b. */ function(a,b){return a-b;});
    return sorted.slice(0,-1).map(/** Build a result with text, props. */ function(pt,i){
      var end=sorted[i+1], props={};
      spans.forEach(/** Visit each entry while preparing build segments. */ function(s){if(s.start<=pt&&s.end>=end)Object.assign(props,s);});
      return {text:text.slice(pt,end),props:props};
    }).filter(/** Check seg.text.length against 0. */ function(seg){return seg.text.length>0;});
  }

  /** Read spans. */
  function getSpans(elementId) { var el=State.getElement(elementId); return (el&&el.textSpans)||[]; }
  /** Set spans. */
  function setSpans(elementId, spans) { State.updateElement(elementId,{textSpans:spans.filter(/** Complete spans.filter. */ function(s){return s.end>s.start;}).sort(/** Compare a.start with b.start. */ function(a,b){return a.start-b.start;})}); }
  /** Add span. */
  function addSpan(elementId, sp) {
    var existing = getSpans(elementId);
    // Collect all style props from any overlapping spans, then overlay new props on top
    var inheritedProps = {};
    var styleKeys = ['bold','italic','underline','strike','code','color','fontSize'];
    existing.forEach(/** Visit each entry while preparing add span. */ function(s) {
      if (s.start < sp.end && s.end > sp.start) {
        styleKeys.forEach(/** Update inheritedProps.k from styleKeys. */ function(k){ if (s[k] !== undefined) inheritedProps[k] = s[k]; });
      }
    });
    // Merged span = inherited props + new props (new wins), clipping out old spans first
    var merged = Object.assign({id:_genId()}, inheritedProps, sp);
    setSpans(elementId, _clipSpans(existing, sp.start, sp.end).concat([merged]));
  }
  /** Clear spans. */
  function clearSpans(elementId, s, e) { setSpans(elementId, _clipSpans(getSpans(elementId),s,e)); }
  /** Notify text selection. */
  function notifyTextSelection(elementId, start, end) { _spanSel = {elementId:elementId,start:start,end:end}; }

  /** Compute clip spans. Returns out. */
  function _clipSpans(spans, s, e) {
    var out=[];
    spans.forEach(/** Collect this entry in out. */ function(sp){
      if(sp.end<=s||sp.start>=e){out.push(sp);}
      else{if(sp.start<s)out.push(Object.assign({},sp,{end:s}));if(sp.end>e)out.push(Object.assign({},sp,{start:e}));}
    });
    return out;
  }

  /** Export as css. Returns the result of _getStyles.map.join. */
  function exportAsCSS() {
    return _getStyles().map(/** Complete _getStyles.map; run _resolve and s.name.toLowerCase. */ function(s){
      var r=_resolve(s), cls='.'+s.name.toLowerCase().replace(/\s+/g,'-');
      return cls+' {\n  font-size: '+r.fontSize+'px;\n  font-weight: '+r.fontWeight+';\n  line-height: '+r.lineHeight+';\n  font-family: '+r.fontFamily+';\n}';
    }).join('\n\n');
  }

  /** Export as tailwind config. */
  function exportAsTailwindConfig() { return '// Tailwind config export\nmodule.exports = {};'; }
  /** Read styles for tag. Returns a derived array. */
  function getStylesForTag(tag) { return _getStyles().filter(/** Check membership in. */ function(s){return (s.tags||[]).includes(tag);}); }

  // ── Panel ─────────────────────────────────────────────────────────────────

  var _search   = '';
  var _editing  = null;
  var _activeTab = 'styles';
  var _spanSel  = null;

  /** Render the supplied value. */
  function render() {
    var panel = document.getElementById('panel-textstyles');
    if (!panel) { console.warn('[TextStyles] panel-textstyles not found'); return; }


    var styles = _getStyles();
    if(_editing&&!styles.some(/** Match style.id to editing. */ style=>style.id===_editing))_editing=null;
    var selId  = State.get('selectedElementId');
    var el     = selId ? State.getElement(selId) : null;

    try {
      panel.innerHTML = _buildHTML(styles, el);
      _bindEvents(panel, el);
    } catch(err) {
      console.error('[TextStyles] render error:', err);
      panel.innerHTML = '<div style="padding:16px;color:#B91C1C;font-size:12px;">TextStyles render error: ' + _esc(err.message) + '</div>';
    }
  }

  /** Build html. */
  function _buildHTML(styles, el) {
    var q = _search.toLowerCase().trim();
    var filtered = styles;
    if (q) {
      filtered = q[0]==='#'
        ? styles.filter(/** Compute some. */ function(s){return (s.tags||[]).some(/** Check membership in t. */ function(t){return t.includes(q.slice(1));});})
        : styles.filter(/** Check membership in s.name.to lower case. */ function(s){return s.name.toLowerCase().includes(q);});
    }

    // ── header ──
    var isText = !!(el && (el.type==='text' || (el.text&&el.text.trim())));
    var tabStyles = /** Compute tab styles. Returns the value selected by the condition. */ function(tab) {
      return _activeTab===tab
        ? 'flex:1;padding:5px 8px;font-size:11px;font-weight:600;border-radius:5px;border:1px solid var(--border);background:var(--surface-2);color:var(--text-primary);cursor:pointer;'
        : 'flex:1;padding:5px 8px;font-size:11px;font-weight:400;border-radius:5px;border:1px solid var(--border);background:transparent;color:var(--text-secondary);cursor:pointer;';
    };

    var html = '';

    // Tab switcher + search
    html += '<div style="padding:10px 12px 0;flex-shrink:0;">';
    html += '<div style="display:flex;gap:4px;margin-bottom:8px;">';
    html += '<button class="ts-tab" data-tab="styles" style="'+tabStyles('styles')+'">Styles</button>';
    html += '<button class="ts-tab" data-tab="spans" style="'+tabStyles('spans')+'"'+(isText?'':' disabled title="Select a text element"')+'>Inline Spans</button>';
    html += '</div>';
    if (_activeTab==='styles') {
      html += '<div style="display:flex;gap:6px;margin-bottom:8px;">';
      html += '<input id="ts-search" type="text" placeholder="Search or #tag\u2026" value="'+_esc(_search)+'"';
      html += ' style="flex:1;padding:4px 7px;font-size:12px;border:1px solid var(--border);border-radius:4px;background:var(--surface-2);color:var(--text-primary);outline:none;" />';
      html += '<button id="ts-add" style="padding:4px 10px;font-size:15px;border:1px solid var(--border);border-radius:4px;background:transparent;color:var(--text-primary);cursor:pointer;">+</button>';
      html += '</div>';
    }
    html += '</div>';

    // ── body ──
    html += '<div style="flex:1;overflow-y:auto;padding:0 12px 12px;">';

    if (_activeTab==='spans') {
      html += _buildSpansTab(el);
    } else {
      if (!filtered.length) {
        html += '<div style="padding:24px 0;text-align:center;color:var(--text-tertiary);font-size:12px;line-height:1.6;">';
        html += styles.length ? 'No matches.' : 'No text styles yet.<br><strong>Click + to create one</strong>';
        html += '</div>';
      } else {
        // Group by first tag
        var groups = {}, order = [];
        filtered.forEach(/** Update groups.t from filtered. */ function(s){
          var t = (s.tags&&s.tags[0])||'other';
          if (!groups[t]) { groups[t]=[]; order.push(t); }
          groups[t].push(s);
        });
        order.forEach(/** Update html from order. */ function(tag){
          html += '<div style="font-size:10px;font-weight:600;letter-spacing:0.07em;text-transform:uppercase;color:var(--text-tertiary);margin:12px 0 5px;">'+_esc(tag)+'</div>';
          groups[tag].forEach(/** Update html from groups.tag. */ function(s){ html += _buildCard(s, el); });
        });
      }

      // Export footer
      html += '<div style="margin-top:14px;padding-top:10px;border-top:1px solid var(--border);display:flex;gap:6px;">';
      html += '<button id="ts-export-css" style="flex:1;padding:5px;font-size:11px;border:1px solid var(--border);border-radius:4px;background:transparent;color:var(--text-secondary);cursor:pointer;">Export CSS</button>';
      html += '<button id="ts-export-tw"  style="flex:1;padding:5px;font-size:11px;border:1px solid var(--border);border-radius:4px;background:transparent;color:var(--text-secondary);cursor:pointer;">Export Tailwind</button>';
      html += '</div>';
    }

    html += '</div>'; // end body

    return '<div style="display:flex;flex-direction:column;height:100%;overflow:hidden;">' + html + '</div>';
  }

  /** Build card. Returns html. */
  function _buildCard(s, el) {
    var r      = _resolve(s);
    var linked = !!(el && el.textStyleId===s.id);
    var hasOv  = linked && _hasOverrides(el, r);
    var editing = _editing===s.id;
    var usages  = getUsages(s.id).length;

    if (editing) return _buildEditForm(s);

    var borderCol = linked ? 'var(--accent)' : 'var(--border)';
    var bgCol     = linked ? 'var(--accent-dim)' : 'transparent';

    var previewStyle = [
      'font-family:'+r.fontFamily,
      'font-size:'+Math.min(r.fontSize,18)+'px',
      'font-weight:'+r.fontWeight,
      'color:'+r.textColor,
      r.italic?'font-style:italic':'',
    ].filter(Boolean).join(';');

    var html = '<div class="ts-card" data-id="'+s.id+'" style="border:1px solid '+borderCol+';border-radius:6px;padding:8px 10px;margin-bottom:6px;background:'+bgCol+';">';

    // Top row: name + badges + buttons
    html += '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">';
    html += '<div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;min-width:0;">';
    html += '<span style="font-size:11px;font-weight:500;color:var(--text-secondary);">'+_esc(s.name)+'</span>';
    if (linked) html += '<span style="font-size:9px;padding:1px 4px;border-radius:8px;background:var(--accent-dim);color:var(--accent-text);">linked</span>';
    if (hasOv)  html += '<span style="font-size:9px;padding:1px 4px;border-radius:8px;background:var(--danger-dim);color:var(--danger-text);">modified</span>';
    if (usages) html += '<span style="font-size:9px;color:var(--text-tertiary);">'+usages+' use'+(usages>1?'s':'')+'</span>';
    html += '</div>';

    // Action buttons
    html += '<div style="display:flex;gap:3px;flex-shrink:0;">';
    var btnStyle = 'font-size:10px;padding:2px 6px;border:1px solid var(--border);border-radius:3px;background:transparent;cursor:pointer;';
    if (el) html += '<button class="ts-apply" data-id="'+s.id+'" style="'+btnStyle+'color:var(--text-secondary);">'+(linked?'Detach':'Apply')+'</button>';
    if (hasOv) html += '<button class="ts-push" data-id="'+s.id+'" style="'+btnStyle+'color:var(--danger-text);">Push</button>';
    html += '<button class="ts-edit" data-id="'+s.id+'" style="'+btnStyle+'color:var(--text-secondary);">Edit</button>';
    html += '<button class="ts-dupe" data-id="'+s.id+'" style="'+btnStyle+'color:var(--text-secondary);">Dupe</button>';
    html += '<button class="ts-del"  data-id="'+s.id+'" style="'+btnStyle+'color:var(--danger);">\u00d7</button>';
    html += '</div></div>';

    // Preview text
    html += '<div style="'+previewStyle+';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:3px;">'+_esc(s.name)+'</div>';

    // Meta line
    html += '<div style="font-size:10px;color:var(--text-tertiary);">';
    html += r.fontSize+'px \u00b7 '+_weightLabel(r.fontWeight)+' \u00b7 '+r.lineHeight+'lh';
    if (r.letterSpacing) html += ' \u00b7 '+r.letterSpacing+'ls';
    html += '</div>';

    html += '</div>';
    return html;
  }

  /** Build edit form. Returns html. */
  function _buildEditForm(s) {
    var r = _resolve(s);
    var inp = /** Compute inp. */ function(id,type,val,extra){
      return '<input id="'+id+'" type="'+type+'" value="'+_esc(String(val))+'" '+(extra||'')+
        ' style="width:100%;padding:4px 6px;font-size:12px;border:1px solid var(--border);border-radius:4px;background:var(--surface-2);color:var(--text-primary);box-sizing:border-box;outline:none;" />';
    };
    var sel = /** Compute sel. */ function(id,opts,cur){
      return '<select id="'+id+'" style="width:100%;padding:4px 6px;font-size:12px;border:1px solid var(--border);border-radius:4px;background:var(--surface-2);color:var(--text-primary);box-sizing:border-box;">'+
        opts.map(/** Complete opts.map; run _esc and String. */ function(o){return '<option value="'+_esc(o[0])+'"'+(String(cur)===String(o[0])?' selected':'')+'>'+_esc(o[1])+'</option>';}).join('')+'</select>';
    };
    var field = /** Compute field. */ function(label, ctrl){
      return '<div style="margin-bottom:6px;"><div style="font-size:10px;color:var(--text-tertiary);margin-bottom:3px;">'+label+'</div>'+ctrl+'</div>';
    };

    var html = '<div style="border:1px solid var(--accent);border-radius:6px;padding:10px;margin-bottom:6px;">';
    html += field('Name', inp('ts-e-name','text',s.name));
    html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">';
    html += field('Size (px)', inp('ts-e-size','number',r.fontSize,'min="6" max="320"'));
    html += field('Weight', sel('ts-e-weight',[[100,'100'],[200,'200'],[300,'300'],[400,'400'],[500,'500'],[600,'600'],[700,'700'],[800,'800'],[900,'900']],r.fontWeight));
    html += field('Line height', inp('ts-e-lh','number',r.lineHeight,'step="0.05"'));
    html += field('Tracking', inp('ts-e-ls','number',r.letterSpacing,'step="0.1"'));
    html += '</div>';
    html += field('Font', sel('ts-e-font',[['Inter, system-ui','Inter'],['Geist, sans-serif','Geist'],['DM Sans, sans-serif','DM Sans'],['Fraunces, serif','Fraunces'],['DM Mono, monospace','DM Mono']],r.fontFamily));
    html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">';
    html += field('Color', '<input id="ts-e-color" type="color" value="'+_esc(r.textColor)+'" style="width:100%;height:28px;border:1px solid var(--border);border-radius:4px;padding:1px 2px;background:var(--surface-2);cursor:pointer;" />');
    html += field('Transform', sel('ts-e-transform',[['none','none'],['uppercase','UPPER'],['lowercase','lower'],['capitalize','Capitalize']],r.textTransform));
    html += '</div>';
    html += '<div style="display:flex;gap:10px;margin-bottom:8px;">';
    html += '<label style="display:flex;align-items:center;gap:3px;font-size:11px;color:var(--text-secondary);cursor:pointer;"><input id="ts-e-italic" type="checkbox" '+(r.italic?'checked':'')+' /> Italic</label>';
    html += '<label style="display:flex;align-items:center;gap:3px;font-size:11px;color:var(--text-secondary);cursor:pointer;"><input id="ts-e-underline" type="checkbox" '+(r.underline?'checked':'')+' /> Underline</label>';
    html += '<label style="display:flex;align-items:center;gap:3px;font-size:11px;color:var(--text-secondary);cursor:pointer;"><input id="ts-e-strike" type="checkbox" '+(r.strikethrough?'checked':'')+' /> Strike</label>';
    html += '</div>';
    html += field('Tags (comma-separated)', inp('ts-e-tags','text',(s.tags||[]).join(', ')));
    html += '<div style="display:flex;gap:6px;">';
    html += '<button id="ts-e-save" data-id="'+s.id+'" style="flex:1;padding:6px;font-size:12px;font-weight:500;border:none;border-radius:4px;background:var(--accent);color:#fff;cursor:pointer;">Save</button>';
    html += '<button id="ts-e-cancel" style="flex:1;padding:6px;font-size:12px;border:1px solid var(--border);border-radius:4px;background:transparent;color:var(--text-secondary);cursor:pointer;">Cancel</button>';
    html += '</div>';
    html += '</div>';
    return html;
  }

  /** Build spans tab. Returns html. */
  function _buildSpansTab(el) {
    if (!el || (!el.text && el.type!=='text')) {
      return '<div style="padding:24px 0;text-align:center;color:var(--text-tertiary);font-size:12px;">Select a text element to use inline spans.</div>';
    }
    var spans = el.textSpans||[];
    var html = '<div style="font-size:11px;color:var(--text-secondary);margin-bottom:10px;padding:8px;background:var(--surface-2);border-radius:5px;line-height:1.5;">Double-click a text element on the canvas to place your cursor, then use the controls below to style selected text.</div>';

    var btnS = 'padding:3px 8px;font-size:12px;border:1px solid var(--border);border-radius:3px;background:transparent;cursor:pointer;color:var(--text-primary);';
    html += '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;">';
    html += '<button class="ts-span-tool" data-prop="bold"      style="'+btnS+'font-weight:700;">B</button>';
    html += '<button class="ts-span-tool" data-prop="italic"    style="'+btnS+'font-style:italic;">I</button>';
    html += '<button class="ts-span-tool" data-prop="underline" style="'+btnS+'text-decoration:underline;">U</button>';
    html += '<button class="ts-span-tool" data-prop="strike"    style="'+btnS+'text-decoration:line-through;">S</button>';
    html += '<button class="ts-span-tool" data-prop="code"      style="'+btnS+'font-family:monospace;font-size:11px;">&lt;&gt;</button>';
    html += '</div>';
    html += '<div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;">';
    html += '<span style="font-size:10px;color:var(--text-tertiary);">Color</span>';
    html += '<input id="ts-span-color" type="color" value="#111827" data-dirty="false" style="width:28px;height:22px;padding:1px;border:1px solid var(--border);border-radius:3px;cursor:pointer;" />';
    html += '<input id="ts-span-size" type="number" placeholder="px" min="8" max="200" style="width:46px;padding:3px 5px;font-size:11px;border:1px solid var(--border);border-radius:3px;background:var(--surface-2);color:var(--text-primary);" />';
    html += '</div>';
    html += '<div style="display:flex;gap:5px;margin-bottom:10px;">';
    html += '<button id="ts-span-apply" style="flex:1;padding:4px;font-size:11px;border:1px solid var(--border);border-radius:3px;background:var(--surface-2);color:var(--text-primary);cursor:pointer;">Apply to selection</button>';
    html += '<button id="ts-span-clear" style="flex:1;padding:4px;font-size:11px;border:1px solid var(--border);border-radius:3px;background:transparent;color:var(--text-secondary);cursor:pointer;">Clear selection</button>';
    html += '</div>';

    if (spans.length) {
      html += '<div style="font-size:10px;font-weight:600;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:5px;">Active spans</div>';
      var text = el.text||'';
      spans.forEach(/** Update html from spans. */ function(sp){
        html += '<div style="display:flex;align-items:center;gap:5px;padding:3px 0;border-bottom:1px solid var(--border);">';
        html += '<span style="font-size:10px;color:var(--text-secondary);font-family:monospace;">['+sp.start+'\u2013'+sp.end+']</span>';
        html += '<span style="flex:1;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">'+_esc(text.slice(sp.start,sp.end))+'</span>';
        html += '<button class="ts-span-del" data-id="'+sp.id+'" style="font-size:10px;padding:1px 5px;border:1px solid var(--border);border-radius:3px;background:transparent;color:var(--danger);cursor:pointer;">\u00d7</button>';
        html += '</div>';
      });
      html += '<button id="ts-spans-clear-all" style="margin-top:6px;width:100%;padding:4px;font-size:11px;border:1px solid var(--border);border-radius:3px;background:transparent;color:var(--text-secondary);cursor:pointer;">Clear all spans</button>';
    } else {
      html += '<div style="font-size:12px;color:var(--text-tertiary);">No inline spans yet.</div>';
    }
    return html;
  }

  // ── Events ────────────────────────────────────────────────────────────────

  /** Bind events. */
  function _bindEvents(panel, el) {
    // Tab switch
    panel.querySelectorAll('.ts-tab').forEach(/** Apply btn.addEventListener to this entry. */ function(btn){
      btn.addEventListener('click', /** Handle click for btn; run render. */ function(){ _activeTab=btn.dataset.tab; render(); });
    });

    if (_activeTab==='styles') {
      var searchEl = panel.querySelector('#ts-search');
      if (searchEl) searchEl.addEventListener('input', /** Handle input for searchEl; run render. */ function(){ _search=searchEl.value; render(); });

      var addBtn = panel.querySelector('#ts-add');
      if (addBtn) addBtn.addEventListener('click', /** Handle click for addBtn; run createStyle and _styleProps. */ function(){ _editing=createStyle(el&&(el.type==='text'||el.text?.trim())?_styleProps(el):undefined); render(); });

      panel.querySelectorAll('.ts-apply').forEach(/** Apply btn.addEventListener to this entry. */ function(btn){
        btn.addEventListener('click', /** Handle click for btn; run e.stopPropagation and detachStyle. */ function(e){
          e.stopPropagation();
          var id=btn.dataset.id;
          if (el&&el.textStyleId===id) detachStyle(State.getSelectedIds().filter(/** Match state.get element.text style id to id. */ elementId=>State.getElement(elementId)?.textStyleId===id)); else if(el) applyStyle(State.getSelectedIds(),id);
          render();
          if (window.Canvas) Canvas.renderAll();
          if (window.Panel && el) Panel.populateProperties(State.getElement(el.id));
        });
      });
      panel.querySelectorAll('.ts-push').forEach(/** Apply btn.addEventListener to this entry. */ function(btn){
        btn.addEventListener('click', /** Handle click for btn; run e.stopPropagation and pushOverridesToStyle. */ function(e){ e.stopPropagation(); if(el){pushOverridesToStyle(el.id);render();} });
      });
      panel.querySelectorAll('.ts-edit').forEach(/** Apply btn.addEventListener to this entry. */ function(btn){
        btn.addEventListener('click', /** Handle click for btn; run e.stopPropagation and render. */ function(e){ e.stopPropagation(); _editing=btn.dataset.id; render(); });
      });
      panel.querySelectorAll('.ts-dupe').forEach(/** Apply btn.addEventListener to this entry. */ function(btn){
        btn.addEventListener('click', /** Handle click for btn; run e.stopPropagation and duplicateStyle. */ function(e){ e.stopPropagation(); duplicateStyle(btn.dataset.id); render(); });
      });
      panel.querySelectorAll('.ts-del').forEach(/** Apply btn.addEventListener to this entry. */ function(btn){
        btn.addEventListener('click', /** Handle click for btn; run e.stopPropagation and deleteStyle. */ function(e){ e.stopPropagation(); deleteStyle(btn.dataset.id); render(); });
      });

      var saveBtn = panel.querySelector('#ts-e-save');
      if (saveBtn) saveBtn.addEventListener('click', /** Handle click for saveBtn; run updateStyle and trim. */ function(){
        var id=saveBtn.dataset.id;
        updateStyle(id, {
          name:     (panel.querySelector('#ts-e-name').value||'Style').trim(),
          fontSize: parseFloat(panel.querySelector('#ts-e-size').value)||14,
          fontWeight: parseInt(panel.querySelector('#ts-e-weight').value,10),
          lineHeight: parseFloat(panel.querySelector('#ts-e-lh').value)||1.5,
          letterSpacing: parseFloat(panel.querySelector('#ts-e-ls').value)||0,
          fontFamily: panel.querySelector('#ts-e-font').value,
          textColor: panel.querySelector('#ts-e-color').value,
          textTransform: panel.querySelector('#ts-e-transform').value,
          italic: panel.querySelector('#ts-e-italic').checked,
          underline: panel.querySelector('#ts-e-underline').checked,
          strikethrough: panel.querySelector('#ts-e-strike').checked,
          tags: (panel.querySelector('#ts-e-tags').value||'').split(',').map(/** Trim the supplied value. */ function(t){return t.trim();}).filter(Boolean),
        });
        _editing=null; render();
        if (window.Canvas) Canvas.renderAll();
        if (window.Panel && el) Panel.populateProperties(State.getElement(el.id));
      });

      var cancelBtn = panel.querySelector('#ts-e-cancel');
      if (cancelBtn) cancelBtn.addEventListener('click', /** Handle click for cancelBtn; run render. */ function(){ _editing=null; render(); });

      var cssBtn = panel.querySelector('#ts-export-css');
      if (cssBtn) cssBtn.addEventListener('click', /** Handle click for cssBtn; run navigator.clipboard.writeText.then and navigator.clipboard.writeText. */ function(){
        navigator.clipboard.writeText(exportAsCSS()).then(/** Continue the bind events workflow after completion. */ function(){ if(window.UI) UI.showToast('CSS copied!'); });
      });
      var twBtn = panel.querySelector('#ts-export-tw');
      if (twBtn) twBtn.addEventListener('click', /** Handle click for twBtn; run navigator.clipboard.writeText.then and navigator.clipboard.writeText. */ function(){
        navigator.clipboard.writeText(exportAsTailwindConfig()).then(/** Continue the bind events workflow after completion. */ function(){ if(window.UI) UI.showToast('Tailwind config copied!'); });
      });
    }

    if (_activeTab==='spans' && el) {
      panel.querySelectorAll('.ts-span-tool').forEach(/** Apply btn.addEventListener to this entry. */ function(btn){
        btn.addEventListener('click', /** Handle click for btn; run _applySpan. */ function(){
          var prop={};prop[btn.dataset.prop]=true;
          _applySpan(el.id, prop, panel);
        });
      });
      var applyBtn = panel.querySelector('#ts-span-apply');
      var colorInputEl = panel.querySelector('#ts-span-color');
      if (colorInputEl) colorInputEl.addEventListener('change', /** Handle change for colorInputEl; run colorInputEl.setAttribute. */ function(){ colorInputEl.setAttribute('data-dirty', 'true'); });
      if (applyBtn) applyBtn.addEventListener('click', /** Handle click for applyBtn; run _applySpan. */ function(){ _applySpan(el.id, null, panel); });
      var clearBtn = panel.querySelector('#ts-span-clear');
      if (clearBtn) clearBtn.addEventListener('click', /** Handle click for clearBtn; run _getTextSel and clearSpans. */ function(){
        var sel=_getTextSel(el.id);
        if (sel) clearSpans(el.id, sel.start, sel.end);
        render(); if(window.Canvas) Canvas.renderAll();
      });
      panel.querySelectorAll('.ts-span-del').forEach(/** Apply btn.addEventListener to this entry. */ function(btn){
        btn.addEventListener('click', /** Handle click for btn; run State.updateElement and getSpans. */ function(){
          State.updateElement(el.id, {textSpans: getSpans(el.id).filter(/** Exclude matching s.id and btn.dataset.id. */ function(s){return s.id!==btn.dataset.id;})});
          render(); if(window.Canvas) Canvas.renderAll();
        });
      });
      var clearAllBtn = panel.querySelector('#ts-spans-clear-all');
      if (clearAllBtn) clearAllBtn.addEventListener('click', /** Handle click for clearAllBtn; run State.updateElement and render. */ function(){
        State.updateElement(el.id, {textSpans:[]}); render(); if(window.Canvas) Canvas.renderAll();
      });
    }
  }

  /** Apply span. */
  function _applySpan(elementId, forceProp, panel) {
    var sel = _getTextSel(elementId);
    if (!sel || sel.start===sel.end) { if(window.UI) UI.showToast('Select text on canvas first'); return; }
    var colorInput    = panel.querySelector('#ts-span-color');
    var sizeInput     = panel.querySelector('#ts-span-size');
    // Only include color if user deliberately changed it (data-dirty flag)
    var colorDirty = colorInput && colorInput.getAttribute('data-dirty') === 'true';
    var color    = colorDirty ? colorInput.value : null;
    var fontSize = sizeInput  ? (parseFloat(sizeInput.value)||null) : null;
    var props = {start:sel.start, end:sel.end};
    // forceProp is a string key (e.g. 'bold', 'italic') — set it to true on props
    if (forceProp && typeof forceProp === 'string') props[forceProp] = true;
    else if (forceProp && typeof forceProp === 'object') Object.assign(props, forceProp);
    if (color) props.color = color;
    if (fontSize) props.fontSize = fontSize;
    if (Object.keys(props).length > 2) addSpan(elementId, props);
    render(); if(window.Canvas) Canvas.renderAll();
  }

  /** Read text sel. Returns an object containing start, end. */
  function _getTextSel(elementId) {
    if (_spanSel&&_spanSel.elementId===elementId) return _spanSel;
    var sel = window.getSelection&&window.getSelection();
    if (!sel||!sel.rangeCount) return null;
    var range = sel.getRangeAt(0);
    var dom = document.querySelector('[data-id="'+elementId+'"]');
    if (!dom||!dom.contains(range.startContainer)) return null;
    var full = dom.textContent||'';
    var before = range.startContainer.textContent.slice(0,range.startOffset);
    var start = full.indexOf(before);
    if (start===-1) return null;
    return {start:start, end:start+range.toString().length};
  }

  /** Check whether overrides. Returns the result of some. */
  function _hasOverrides(el, r) {
    return ['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','textColor','textAlign','italic','underline','strikethrough','textTransform']
      .some(/** Exclude matching el.k and undefined and exclude matching el.k and r.k. */ function(k){ return el[k]!==undefined&&el[k]!==r[k]; });
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  /** Initialize the supplied value. */
  function init() {

    if (!State.get('textStyles') || State.get('textStyles').length===0) {
      State.set('textStyles', BUILT_IN_STYLES.map(/** Compute assign. */ function(s){ return Object.assign({},STYLE_DEFAULTS,s); }));
    } else {
      console.log('[TextStyles] loaded', State.get('textStyles').length, 'existing styles');
    }

    State.on('selectedElementId', /** Handle selectedElementId for State; run render and _syncHint. */ function(){
      if (State.get('panelTab')==='textstyles') render();
      _syncHint();
    });
    State.on('textStylesTs', /** Handle textStylesTs for State; run render. */ function(){
      if (State.get('panelTab')==='textstyles') render();
    });
    State.on('panelTab', /** Handle panelTab for State; run render. */ function(tab){
      if (tab==='textstyles') render();
    });
  }

  /** Synchronize hint. */
  function _syncHint() {
    var el   = State.getSelectedElement ? State.getSelectedElement() : null;
    var hint = document.getElementById('ts-current-style-hint');
    if (!hint) return;
    if (!el||!el.textStyleId) { hint.textContent=''; return; }
    var s = getStyle(el.textStyleId);
    hint.textContent = s ? '\u21b3 '+s.name : '';
  }

  return {
    init:init, render:render,
    createStyle:createStyle, updateStyle:updateStyle, deleteStyle:deleteStyle,
    duplicateStyle:duplicateStyle, getStyle:getStyle, getStylesForTag:getStylesForTag,
    applyStyle:applyStyle, detachStyle:detachStyle,
    pushOverridesToStyle:pushOverridesToStyle, getUsages:getUsages,
    buildSegments:buildSegments, getSpans:getSpans, setSpans:setSpans,
    addSpan:addSpan, clearSpans:clearSpans, notifyTextSelection:notifyTextSelection,
    exportAsCSS:exportAsCSS, exportAsTailwindConfig:exportAsTailwindConfig,
  };

})();

// Expose to globalThis for cross-module access in Vite bundle
globalThis.TextStyles = TextStyles;