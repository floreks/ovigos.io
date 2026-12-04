/* Minimal template runtime for this page. No dependencies.
   Renders the <template id="tpl"> markup against Component.renderVals()
   and patches only the bindings that changed. */
(function () {
  'use strict';

  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  var BOOL = { disabled: 1, checked: 1, hidden: 1, readonly: 1, selected: 1 };

  function lookup(scope, path) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v == null) return undefined;
      v = v[parts[i]];
    }
    return v;
  }

  function text(v) { return v == null || v === false || v === true ? '' : String(v); }

  function interpolate(src, scope) {
    return src.replace(HOLE, function (_, p) { return text(lookup(scope, p)); });
  }

  function buildChildren(tpl, parent, scope) {
    var out = [];
    for (var n = tpl.firstChild; n; n = n.nextSibling) {
      var inst = build(n, parent, scope);
      if (inst) out.push(inst);
    }
    return out;
  }

  function updateAll(list, scope) { for (var i = 0; i < list.length; i++) list[i].update(scope); }
  function removeAll(list) { for (var i = 0; i < list.length; i++) list[i].remove(); }

  function build(tpl, parent, scope, before) {
    if (tpl.nodeType === 3) return buildText(tpl, parent, scope, before);
    if (tpl.nodeType !== 1) return null;
    var tag = tpl.localName;
    if (tag === 'helmet') return null;
    if (tag === 'sc-if') return buildIf(tpl, parent, scope, before);
    if (tag === 'sc-for') return buildFor(tpl, parent, scope, before);
    return buildElement(tpl, parent, scope, before);
  }

  function buildText(tpl, parent, scope, before) {
    var src = tpl.data;
    var dynamic = src.indexOf('{{') >= 0;
    var last = dynamic ? interpolate(src, scope) : src;
    var node = document.createTextNode(last);
    parent.insertBefore(node, before || null);
    return {
      update: function (s) {
        if (!dynamic) return;
        var v = interpolate(src, s);
        if (v !== last) { node.data = v; last = v; }
      },
      remove: function () { if (node.parentNode) node.parentNode.removeChild(node); }
    };
  }

  function buildElement(tpl, parent, scope, before) {
    var el = tpl.cloneNode(false);
    var binds = [], handlers = {};
    var attrs = Array.prototype.slice.call(tpl.attributes);
    attrs.forEach(function (a) {
      var name = a.name, val = a.value;
      if (name.indexOf('hint-') === 0) { el.removeAttribute(name); return; }
      if (val.indexOf('{{') < 0) return;
      el.removeAttribute(name);
      var whole = WHOLE.exec(val);
      if (name.indexOf('dc-on') === 0 && whole) {
        var evt = name.slice(5).toLowerCase();
        if (evt === 'change' && (el.localName === 'input' || el.localName === 'textarea')) evt = 'input';
        var path = whole[1];
        handlers[path] = lookup(scope, path);
        el.addEventListener(evt, function (e) {
          var h = handlers[path];
          if (typeof h === 'function') h(e);
        });
        binds.push(function (s) { handlers[path] = lookup(s, path); });
        return;
      }
      var lastV;
      var apply = function (s) {
        var v = whole ? lookup(s, whole[1]) : interpolate(val, s);
        if (name === 'value' && 'value' in el) {
          v = text(v);
          if (el.value !== v) el.value = v;
          return;
        }
        if (v === lastV) return;
        lastV = v;
        if (BOOL[name]) {
          if (v) el.setAttribute(name, ''); else el.removeAttribute(name);
        } else if (v == null || v === false) {
          el.removeAttribute(name);
        } else {
          el.setAttribute(name, String(v));
        }
      };
      apply(scope);
      binds.push(apply);
    });
    var kids = buildChildren(tpl, el, scope);
    parent.insertBefore(el, before || null);
    return {
      update: function (s) {
        for (var i = 0; i < binds.length; i++) binds[i](s);
        updateAll(kids, s);
      },
      remove: function () { if (el.parentNode) el.parentNode.removeChild(el); }
    };
  }

  function buildIf(tpl, parent, scope, before) {
    var anchor = document.createComment('');
    parent.insertBefore(anchor, before || null);
    var path = (WHOLE.exec(tpl.getAttribute('value') || '') || [])[1];
    var kids = null;
    function sync(s) {
      var on = !!(path && lookup(s, path));
      if (on && !kids) {
        kids = [];
        for (var n = tpl.firstChild; n; n = n.nextSibling) {
          var inst = build(n, anchor.parentNode, s, anchor);
          if (inst) kids.push(inst);
        }
      } else if (on) {
        updateAll(kids, s);
      } else if (kids) {
        removeAll(kids); kids = null;
      }
    }
    sync(scope);
    return {
      update: sync,
      remove: function () { if (kids) removeAll(kids); if (anchor.parentNode) anchor.parentNode.removeChild(anchor); }
    };
  }

  function buildFor(tpl, parent, scope, before) {
    var anchor = document.createComment('');
    parent.insertBefore(anchor, before || null);
    var path = (WHOLE.exec(tpl.getAttribute('list') || '') || [])[1];
    var as = tpl.getAttribute('as') || 'item';
    var items = [];
    function child(s, item, i) {
      var c = Object.create(s);
      c[as] = item; c.$index = i;
      return c;
    }
    function sync(s) {
      var list = (path && lookup(s, path)) || [];
      var i;
      for (i = 0; i < list.length; i++) {
        var cs = child(s, list[i], i);
        if (items[i]) { updateAll(items[i], cs); continue; }
        var group = [];
        for (var n = tpl.firstChild; n; n = n.nextSibling) {
          var inst = build(n, anchor.parentNode, cs, anchor);
          if (inst) group.push(inst);
        }
        items[i] = group;
      }
      while (items.length > list.length) removeAll(items.pop());
    }
    sync(scope);
    return {
      update: sync,
      remove: function () { items.forEach(removeAll); items = []; if (anchor.parentNode) anchor.parentNode.removeChild(anchor); }
    };
  }

  function DCLogic(props) {
    this.props = props || {};
    this.state = {};
    this.__tree = null;
    this.__queued = false;
  }
  DCLogic.prototype.setState = function (patch, cb) {
    if (typeof patch === 'function') patch = patch(this.state, this.props);
    if (patch) this.state = Object.assign({}, this.state, patch);
    this.__schedule(cb);
  };
  DCLogic.prototype.forceUpdate = function (cb) { this.__schedule(cb); };
  DCLogic.prototype.__schedule = function (cb) {
    var self = this;
    if (cb) (this.__cbs = this.__cbs || []).push(cb);
    if (this.__queued || !this.__tree) return;
    this.__queued = true;
    Promise.resolve().then(function () {
      self.__queued = false;
      updateAll(self.__tree, self.renderVals());
      if (typeof self.componentDidUpdate === 'function') self.componentDidUpdate();
      var cbs = self.__cbs || []; self.__cbs = [];
      cbs.forEach(function (f) { f.call(self); });
    });
  };

  window.DCLogic = DCLogic;
  window.DC = {
    mount: function (Component, tplEl, target, props) {
      var c = new Component(props || {});
      target.textContent = ''; // replaces the pre-rendered markup
      c.__tree = buildChildren(tplEl.content, target, c.renderVals());
      if (typeof c.componentDidMount === 'function') c.componentDidMount();
      return c;
    }
  };
})();
