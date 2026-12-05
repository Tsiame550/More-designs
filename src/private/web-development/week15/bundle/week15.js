var Qr = { exports: {} }, vn = {};
var Hh;
function bg() {
  if (Hh) return vn;
  Hh = 1;
  var f = /* @__PURE__ */ Symbol.for("react.transitional.element"), o = /* @__PURE__ */ Symbol.for("react.fragment");
  function s(c, m, y) {
    var T = null;
    if (y !== void 0 && (T = "" + y), m.key !== void 0 && (T = "" + m.key), "key" in m) {
      y = {};
      for (var N in m)
        N !== "key" && (y[N] = m[N]);
    } else y = m;
    return m = y.ref, {
      $$typeof: f,
      type: c,
      key: T,
      ref: m !== void 0 ? m : null,
      props: y
    };
  }
  return vn.Fragment = o, vn.jsx = s, vn.jsxs = s, vn;
}
var Bh;
function Tg() {
  return Bh || (Bh = 1, Qr.exports = bg()), Qr.exports;
}
var G = Tg(), Vr = { exports: {} }, yn = {}, Zr = { exports: {} }, wr = {};
var jh;
function pg() {
  return jh || (jh = 1, (function(f) {
    function o(j, $) {
      var F = j.length;
      j.push($);
      t: for (; 0 < F; ) {
        var pt = F - 1 >>> 1, yt = j[pt];
        if (0 < m(yt, $))
          j[pt] = $, j[F] = yt, F = pt;
        else break t;
      }
    }
    function s(j) {
      return j.length === 0 ? null : j[0];
    }
    function c(j) {
      if (j.length === 0) return null;
      var $ = j[0], F = j.pop();
      if (F !== $) {
        j[0] = F;
        t: for (var pt = 0, yt = j.length, qe = yt >>> 1; pt < qe; ) {
          var cl = 2 * (pt + 1) - 1, ea = j[cl], g = cl + 1, H = j[g];
          if (0 > m(ea, F))
            g < yt && 0 > m(H, ea) ? (j[pt] = H, j[g] = F, pt = g) : (j[pt] = ea, j[cl] = F, pt = cl);
          else if (g < yt && 0 > m(H, F))
            j[pt] = H, j[g] = F, pt = g;
          else break t;
        }
      }
      return $;
    }
    function m(j, $) {
      var F = j.sortIndex - $.sortIndex;
      return F !== 0 ? F : j.id - $.id;
    }
    if (f.unstable_now = void 0, typeof performance == "object" && typeof performance.now == "function") {
      var y = performance;
      f.unstable_now = function() {
        return y.now();
      };
    } else {
      var T = Date, N = T.now();
      f.unstable_now = function() {
        return T.now() - N;
      };
    }
    var A = [], U = [], _ = 1, h = null, M = 3, x = !1, L = !1, X = !1, B = !1, et = typeof setTimeout == "function" ? setTimeout : null, at = typeof clearTimeout == "function" ? clearTimeout : null, rt = typeof setImmediate < "u" ? setImmediate : null;
    function jt(j) {
      for (var $ = s(U); $ !== null; ) {
        if ($.callback === null) c(U);
        else if ($.startTime <= j)
          c(U), $.sortIndex = $.expirationTime, o(A, $);
        else break;
        $ = s(U);
      }
    }
    function Nt(j) {
      if (X = !1, jt(j), !L)
        if (s(A) !== null)
          L = !0, Dt || (Dt = !0, ae());
        else {
          var $ = s(U);
          $ !== null && Ht(Nt, $.startTime - j);
        }
    }
    var Dt = !1, W = -1, ut = 5, te = -1;
    function ee() {
      return B ? !0 : !(f.unstable_now() - te < ut);
    }
    function ce() {
      if (B = !1, Dt) {
        var j = f.unstable_now();
        te = j;
        var $ = !0;
        try {
          t: {
            L = !1, X && (X = !1, at(W), W = -1), x = !0;
            var F = M;
            try {
              e: {
                for (jt(j), h = s(A); h !== null && !(h.expirationTime > j && ee()); ) {
                  var pt = h.callback;
                  if (typeof pt == "function") {
                    h.callback = null, M = h.priorityLevel;
                    var yt = pt(
                      h.expirationTime <= j
                    );
                    if (j = f.unstable_now(), typeof yt == "function") {
                      h.callback = yt, jt(j), $ = !0;
                      break e;
                    }
                    h === s(A) && c(A), jt(j);
                  } else c(A);
                  h = s(A);
                }
                if (h !== null) $ = !0;
                else {
                  var qe = s(U);
                  qe !== null && Ht(
                    Nt,
                    qe.startTime - j
                  ), $ = !1;
                }
              }
              break t;
            } finally {
              h = null, M = F, x = !1;
            }
            $ = void 0;
          }
        } finally {
          $ ? ae() : Dt = !1;
        }
      }
    }
    var ae;
    if (typeof rt == "function")
      ae = function() {
        rt(ce);
      };
    else if (typeof MessageChannel < "u") {
      var je = new MessageChannel(), Ke = je.port2;
      je.port1.onmessage = ce, ae = function() {
        Ke.postMessage(null);
      };
    } else
      ae = function() {
        et(ce, 0);
      };
    function Ht(j, $) {
      W = et(function() {
        j(f.unstable_now());
      }, $);
    }
    f.unstable_IdlePriority = 5, f.unstable_ImmediatePriority = 1, f.unstable_LowPriority = 4, f.unstable_NormalPriority = 3, f.unstable_Profiling = null, f.unstable_UserBlockingPriority = 2, f.unstable_cancelCallback = function(j) {
      j.callback = null;
    }, f.unstable_forceFrameRate = function(j) {
      0 > j || 125 < j ? console.error(
        "forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"
      ) : ut = 0 < j ? Math.floor(1e3 / j) : 5;
    }, f.unstable_getCurrentPriorityLevel = function() {
      return M;
    }, f.unstable_next = function(j) {
      switch (M) {
        case 1:
        case 2:
        case 3:
          var $ = 3;
          break;
        default:
          $ = M;
      }
      var F = M;
      M = $;
      try {
        return j();
      } finally {
        M = F;
      }
    }, f.unstable_requestPaint = function() {
      B = !0;
    }, f.unstable_runWithPriority = function(j, $) {
      switch (j) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
          break;
        default:
          j = 3;
      }
      var F = M;
      M = j;
      try {
        return $();
      } finally {
        M = F;
      }
    }, f.unstable_scheduleCallback = function(j, $, F) {
      var pt = f.unstable_now();
      switch (typeof F == "object" && F !== null ? (F = F.delay, F = typeof F == "number" && 0 < F ? pt + F : pt) : F = pt, j) {
        case 1:
          var yt = -1;
          break;
        case 2:
          yt = 250;
          break;
        case 5:
          yt = 1073741823;
          break;
        case 4:
          yt = 1e4;
          break;
        default:
          yt = 5e3;
      }
      return yt = F + yt, j = {
        id: _++,
        callback: $,
        priorityLevel: j,
        startTime: F,
        expirationTime: yt,
        sortIndex: -1
      }, F > pt ? (j.sortIndex = F, o(U, j), s(A) === null && j === s(U) && (X ? (at(W), W = -1) : X = !0, Ht(Nt, F - pt))) : (j.sortIndex = yt, o(A, j), L || x || (L = !0, Dt || (Dt = !0, ae()))), j;
    }, f.unstable_shouldYield = ee, f.unstable_wrapCallback = function(j) {
      var $ = M;
      return function() {
        var F = M;
        M = $;
        try {
          return j.apply(this, arguments);
        } finally {
          M = F;
        }
      };
    };
  })(wr)), wr;
}
var qh;
function zg() {
  return qh || (qh = 1, Zr.exports = pg()), Zr.exports;
}
var Kr = { exports: {} }, I = {};
var Yh;
function _g() {
  if (Yh) return I;
  Yh = 1;
  var f = /* @__PURE__ */ Symbol.for("react.transitional.element"), o = /* @__PURE__ */ Symbol.for("react.portal"), s = /* @__PURE__ */ Symbol.for("react.fragment"), c = /* @__PURE__ */ Symbol.for("react.strict_mode"), m = /* @__PURE__ */ Symbol.for("react.profiler"), y = /* @__PURE__ */ Symbol.for("react.consumer"), T = /* @__PURE__ */ Symbol.for("react.context"), N = /* @__PURE__ */ Symbol.for("react.forward_ref"), A = /* @__PURE__ */ Symbol.for("react.suspense"), U = /* @__PURE__ */ Symbol.for("react.memo"), _ = /* @__PURE__ */ Symbol.for("react.lazy"), h = /* @__PURE__ */ Symbol.for("react.activity"), M = /* @__PURE__ */ Symbol.for("react.view_transition"), x = Symbol.iterator;
  function L(g) {
    return g === null || typeof g != "object" ? null : (g = x && g[x] || g["@@iterator"], typeof g == "function" ? g : null);
  }
  var X = {
    isMounted: function() {
      return !1;
    },
    enqueueForceUpdate: function() {
    },
    enqueueReplaceState: function() {
    },
    enqueueSetState: function() {
    }
  }, B = Object.assign, et = {};
  function at(g, H, w) {
    this.props = g, this.context = H, this.refs = et, this.updater = w || X;
  }
  at.prototype.isReactComponent = {}, at.prototype.setState = function(g, H) {
    if (typeof g != "object" && typeof g != "function" && g != null)
      throw Error(
        "takes an object of state variables to update or a function which returns an object of state variables."
      );
    this.updater.enqueueSetState(this, g, H, "setState");
  }, at.prototype.forceUpdate = function(g) {
    this.updater.enqueueForceUpdate(this, g, "forceUpdate");
  };
  function rt() {
  }
  rt.prototype = at.prototype;
  function jt(g, H, w) {
    this.props = g, this.context = H, this.refs = et, this.updater = w || X;
  }
  var Nt = jt.prototype = new rt();
  Nt.constructor = jt, B(Nt, at.prototype), Nt.isPureReactComponent = !0;
  var Dt = Array.isArray;
  function W() {
  }
  var ut = { H: null, A: null, T: null, S: null }, te = Object.prototype.hasOwnProperty;
  function ee(g, H, w) {
    var K = w.ref;
    return {
      $$typeof: f,
      type: g,
      key: H,
      ref: K !== void 0 ? K : null,
      props: w
    };
  }
  function ce(g, H) {
    return ee(g.type, H, g.props);
  }
  function ae(g) {
    return typeof g == "object" && g !== null && g.$$typeof === f;
  }
  function je(g) {
    var H = { "=": "=0", ":": "=2" };
    return "$" + g.replace(/[=:]/g, function(w) {
      return H[w];
    });
  }
  var Ke = /\/+/g;
  function Ht(g, H) {
    return typeof g == "object" && g !== null && g.key != null ? je("" + g.key) : H.toString(36);
  }
  function j(g) {
    switch (g.status) {
      case "fulfilled":
        return g.value;
      case "rejected":
        throw g.reason;
      default:
        switch (typeof g.status == "string" ? g.then(W, W) : (g.status = "pending", g.then(
          function(H) {
            g.status === "pending" && (g.status = "fulfilled", g.value = H);
          },
          function(H) {
            g.status === "pending" && (g.status = "rejected", g.reason = H);
          }
        )), g.status) {
          case "fulfilled":
            return g.value;
          case "rejected":
            throw g.reason;
        }
    }
    throw g;
  }
  function $(g, H, w, K, st) {
    var dt = typeof g;
    (dt === "undefined" || dt === "boolean") && (g = null);
    var ht = !1;
    if (g === null) ht = !0;
    else
      switch (dt) {
        case "bigint":
        case "string":
        case "number":
          ht = !0;
          break;
        case "object":
          switch (g.$$typeof) {
            case f:
            case o:
              ht = !0;
              break;
            case _:
              return ht = g._init, $(
                ht(g._payload),
                H,
                w,
                K,
                st
              );
          }
      }
    if (ht)
      return st = st(g), ht = K === "" ? "." + Ht(g, 0) : K, Dt(st) ? (w = "", ht != null && (w = ht.replace(Ke, "$&/") + "/"), $(st, H, w, "", function(rl) {
        return rl;
      })) : st != null && (ae(st) && (st = ce(
        st,
        w + (st.key == null || g && g.key === st.key ? "" : ("" + st.key).replace(
          Ke,
          "$&/"
        ) + "/") + ht
      )), H.push(st)), 1;
    ht = 0;
    var V = K === "" ? "." : K + ":";
    if (Dt(g))
      for (var k = 0; k < g.length; k++)
        K = g[k], dt = V + Ht(K, k), ht += $(
          K,
          H,
          w,
          dt,
          st
        );
    else if (k = L(g), typeof k == "function")
      for (g = k.call(g), k = 0; !(K = g.next()).done; )
        K = K.value, dt = V + Ht(K, k++), ht += $(
          K,
          H,
          w,
          dt,
          st
        );
    else if (dt === "object") {
      if (typeof g.then == "function")
        return $(
          j(g),
          H,
          w,
          K,
          st
        );
      throw H = String(g), Error(
        "Objects are not valid as a React child (found: " + (H === "[object Object]" ? "object with keys {" + Object.keys(g).join(", ") + "}" : H) + "). If you meant to render a collection of children, use an array instead."
      );
    }
    return ht;
  }
  function F(g, H, w) {
    if (g == null) return g;
    var K = [], st = 0;
    return $(g, K, "", "", function(dt) {
      return H.call(w, dt, st++);
    }), K;
  }
  function pt(g) {
    if (g._status === -1) {
      var H = g._result, w = H();
      w.then(
        function(K) {
          (g._status === 0 || g._status === -1) && (g._status = 1, g._result = K, w.status === void 0 && (w.status = "fulfilled", w.value = K));
        },
        function(K) {
          (g._status === 0 || g._status === -1) && (g._status = 2, g._result = K, w.status === void 0 && (w.status = "rejected", w.reason = K));
        }
      ), g._status === -1 && (g._status = 0, g._result = w);
    }
    if (g._status === 1) return g._result.default;
    throw g._result;
  }
  var yt = typeof reportError == "function" ? reportError : function(g) {
    if (typeof window == "object" && typeof window.ErrorEvent == "function") {
      var H = new window.ErrorEvent("error", {
        bubbles: !0,
        cancelable: !0,
        message: typeof g == "object" && g !== null && typeof g.message == "string" ? String(g.message) : String(g),
        error: g
      });
      if (!window.dispatchEvent(H)) return;
    } else if (typeof process == "object" && typeof process.emit == "function") {
      process.emit("uncaughtException", g);
      return;
    }
    console.error(g);
  };
  function qe(g) {
    var H = ut.T, w = {};
    w.types = H !== null ? H.types : null, ut.T = w;
    try {
      var K = g(), st = ut.S;
      st !== null && st(w, K), typeof K == "object" && K !== null && typeof K.then == "function" && K.then(W, yt);
    } catch (dt) {
      yt(dt);
    } finally {
      H !== null && w.types !== null && (H.types = w.types), ut.T = H;
    }
  }
  function cl(g) {
    var H = ut.T;
    if (H !== null) {
      var w = H.types;
      w === null ? H.types = [g] : w.indexOf(g) === -1 && w.push(g);
    } else qe(cl.bind(null, g));
  }
  var ea = {
    map: F,
    forEach: function(g, H, w) {
      F(
        g,
        function() {
          H.apply(this, arguments);
        },
        w
      );
    },
    count: function(g) {
      var H = 0;
      return F(g, function() {
        H++;
      }), H;
    },
    toArray: function(g) {
      return F(g, function(H) {
        return H;
      }) || [];
    },
    only: function(g) {
      if (!ae(g))
        throw Error(
          "React.Children.only expected to receive a single React element child."
        );
      return g;
    }
  };
  return I.Activity = h, I.Children = ea, I.Component = at, I.Fragment = s, I.Profiler = m, I.PureComponent = jt, I.StrictMode = c, I.Suspense = A, I.ViewTransition = M, I.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = ut, I.__COMPILER_RUNTIME = {
    __proto__: null,
    c: function(g) {
      return ut.H.useMemoCache(g);
    }
  }, I.addTransitionType = cl, I.cache = function(g) {
    return function() {
      return g.apply(null, arguments);
    };
  }, I.cacheSignal = function() {
    return null;
  }, I.cloneElement = function(g, H, w) {
    if (g == null)
      throw Error(
        "The argument must be a React element, but you passed " + g + "."
      );
    var K = B({}, g.props), st = g.key;
    if (H != null)
      for (dt in H.key !== void 0 && (st = "" + H.key), H)
        !te.call(H, dt) || dt === "key" || dt === "__self" || dt === "__source" || dt === "ref" && H.ref === void 0 || (K[dt] = H[dt]);
    var dt = arguments.length - 2;
    if (dt === 1) K.children = w;
    else if (1 < dt) {
      for (var ht = Array(dt), V = 0; V < dt; V++)
        ht[V] = arguments[V + 2];
      K.children = ht;
    }
    return ee(g.type, st, K);
  }, I.createContext = function(g) {
    return g = {
      $$typeof: T,
      _currentValue: g,
      _currentValue2: g,
      _threadCount: 0,
      Provider: null,
      Consumer: null
    }, g.Provider = g, g.Consumer = {
      $$typeof: y,
      _context: g
    }, g;
  }, I.createElement = function(g, H, w) {
    var K, st = {}, dt = null;
    if (H != null)
      for (K in H.key !== void 0 && (dt = "" + H.key), H)
        te.call(H, K) && K !== "key" && K !== "__self" && K !== "__source" && (st[K] = H[K]);
    var ht = arguments.length - 2;
    if (ht === 1) st.children = w;
    else if (1 < ht) {
      for (var V = Array(ht), k = 0; k < ht; k++)
        V[k] = arguments[k + 2];
      st.children = V;
    }
    if (g && g.defaultProps)
      for (K in ht = g.defaultProps, ht)
        st[K] === void 0 && (st[K] = ht[K]);
    return ee(g, dt, st);
  }, I.createRef = function() {
    return { current: null };
  }, I.forwardRef = function(g) {
    return { $$typeof: N, render: g };
  }, I.isValidElement = ae, I.lazy = function(g) {
    return {
      $$typeof: _,
      _payload: { _status: -1, _result: g },
      _init: pt
    };
  }, I.memo = function(g, H) {
    return {
      $$typeof: U,
      type: g,
      compare: H === void 0 ? null : H
    };
  }, I.startTransition = qe, I.unstable_useCacheRefresh = function() {
    return ut.H.useCacheRefresh();
  }, I.use = function(g) {
    return ut.H.use(g);
  }, I.useActionState = function(g, H, w) {
    return ut.H.useActionState(g, H, w);
  }, I.useCallback = function(g, H) {
    return ut.H.useCallback(g, H);
  }, I.useContext = function(g) {
    return ut.H.useContext(g);
  }, I.useDebugValue = function() {
  }, I.useDeferredValue = function(g, H) {
    return ut.H.useDeferredValue(g, H);
  }, I.useEffect = function(g, H) {
    return ut.H.useEffect(g, H);
  }, I.useEffectEvent = function(g) {
    return ut.H.useEffectEvent(g);
  }, I.useId = function() {
    return ut.H.useId();
  }, I.useImperativeHandle = function(g, H, w) {
    return ut.H.useImperativeHandle(g, H, w);
  }, I.useInsertionEffect = function(g, H) {
    return ut.H.useInsertionEffect(g, H);
  }, I.useLayoutEffect = function(g, H) {
    return ut.H.useLayoutEffect(g, H);
  }, I.useMemo = function(g, H) {
    return ut.H.useMemo(g, H);
  }, I.useOptimistic = function(g, H) {
    return ut.H.useOptimistic(g, H);
  }, I.useReducer = function(g, H, w) {
    return ut.H.useReducer(g, H, w);
  }, I.useRef = function(g) {
    return ut.H.useRef(g);
  }, I.useState = function(g) {
    return ut.H.useState(g);
  }, I.useSyncExternalStore = function(g, H, w) {
    return ut.H.useSyncExternalStore(
      g,
      H,
      w
    );
  }, I.useTransition = function() {
    return ut.H.useTransition();
  }, I.version = "19.3.1", I;
}
var Lh;
function to() {
  return Lh || (Lh = 1, Kr.exports = _g()), Kr.exports;
}
var Jr = { exports: {} }, Pt = {};
var Gh;
function Rg() {
  if (Gh) return Pt;
  Gh = 1;
  var f = to();
  function o(_) {
    var h = "https://react.dev/errors/" + _;
    if (1 < arguments.length) {
      h += "?args[]=" + encodeURIComponent(arguments[1]);
      for (var M = 2; M < arguments.length; M++)
        h += "&args[]=" + encodeURIComponent(arguments[M]);
    }
    return "Minified React error #" + _ + "; visit " + h + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  function s() {
  }
  var c = {
    d: {
      f: s,
      r: function() {
        throw Error(o(522));
      },
      D: s,
      C: s,
      L: s,
      m: s,
      X: s,
      S: s,
      M: s
    },
    p: 0,
    findDOMNode: null
  }, m = /* @__PURE__ */ Symbol.for("react.portal"), y = /* @__PURE__ */ Symbol.for("react.recoverable"), T = /* @__PURE__ */ Symbol.for("react.optimistic_key");
  function N(_, h, M) {
    var x = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
    return {
      $$typeof: m,
      key: x == null ? null : x === T ? T : "" + x,
      children: _,
      containerInfo: h,
      implementation: M
    };
  }
  var A = f.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  function U(_, h) {
    if (_ === "font") return "";
    if (typeof h == "string")
      return h === "use-credentials" ? h : "";
  }
  return Pt.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = c, Pt.browser = function(_) {
    return { $$typeof: y, _reason: _ };
  }, Pt.createPortal = function(_, h) {
    var M = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
    if (!h || h.nodeType !== 1 && h.nodeType !== 9 && h.nodeType !== 11)
      throw Error(o(299));
    return N(_, h, null, M);
  }, Pt.flushSync = function(_) {
    var h = A.T, M = c.p;
    try {
      if (A.T = null, c.p = 2, _) return _();
    } finally {
      A.T = h, c.p = M, c.d.f();
    }
  }, Pt.preconnect = function(_, h) {
    typeof _ == "string" && (h ? (h = h.crossOrigin, h = typeof h == "string" ? h === "use-credentials" ? h : "" : void 0) : h = null, c.d.C(_, h));
  }, Pt.prefetchDNS = function(_) {
    typeof _ == "string" && c.d.D(_);
  }, Pt.preinit = function(_, h) {
    if (typeof _ == "string" && h && typeof h.as == "string") {
      var M = h.as, x = U(M, h.crossOrigin), L = typeof h.integrity == "string" ? h.integrity : void 0, X = typeof h.fetchPriority == "string" ? h.fetchPriority : void 0;
      M === "style" ? c.d.S(
        _,
        typeof h.precedence == "string" ? h.precedence : void 0,
        {
          crossOrigin: x,
          integrity: L,
          fetchPriority: X
        }
      ) : M === "script" && c.d.X(_, {
        crossOrigin: x,
        integrity: L,
        fetchPriority: X,
        nonce: typeof h.nonce == "string" ? h.nonce : void 0
      });
    }
  }, Pt.preinitModule = function(_, h) {
    if (typeof _ == "string")
      if (typeof h == "object" && h !== null) {
        if (h.as == null || h.as === "script") {
          var M = U(
            h.as,
            h.crossOrigin
          );
          c.d.M(_, {
            crossOrigin: M,
            integrity: typeof h.integrity == "string" ? h.integrity : void 0,
            nonce: typeof h.nonce == "string" ? h.nonce : void 0,
            fetchPriority: typeof h.fetchPriority == "string" ? h.fetchPriority : void 0
          });
        }
      } else h == null && c.d.M(_);
  }, Pt.preload = function(_, h) {
    if (typeof _ == "string" && typeof h == "object" && h !== null && typeof h.as == "string") {
      var M = h.as, x = U(M, h.crossOrigin);
      c.d.L(_, M, {
        crossOrigin: x,
        integrity: typeof h.integrity == "string" ? h.integrity : void 0,
        nonce: typeof h.nonce == "string" ? h.nonce : void 0,
        type: typeof h.type == "string" ? h.type : void 0,
        fetchPriority: typeof h.fetchPriority == "string" ? h.fetchPriority : void 0,
        referrerPolicy: typeof h.referrerPolicy == "string" ? h.referrerPolicy : void 0,
        imageSrcSet: typeof h.imageSrcSet == "string" ? h.imageSrcSet : void 0,
        imageSizes: typeof h.imageSizes == "string" ? h.imageSizes : void 0,
        media: typeof h.media == "string" ? h.media : void 0
      });
    }
  }, Pt.preloadModule = function(_, h) {
    if (typeof _ == "string")
      if (h) {
        var M = U(h.as, h.crossOrigin);
        c.d.m(_, {
          as: typeof h.as == "string" && h.as !== "script" ? h.as : void 0,
          crossOrigin: M,
          integrity: typeof h.integrity == "string" ? h.integrity : void 0,
          nonce: typeof h.nonce == "string" ? h.nonce : void 0,
          fetchPriority: typeof h.fetchPriority == "string" ? h.fetchPriority : void 0
        });
      } else c.d.m(_);
  }, Pt.requestFormReset = function(_) {
    c.d.r(_);
  }, Pt.unstable_batchedUpdates = function(_, h) {
    return _(h);
  }, Pt.useFormState = function(_, h, M) {
    return A.H.useFormState(_, h, M);
  }, Pt.useFormStatus = function() {
    return A.H.useHostTransitionStatus();
  }, Pt.version = "19.3.1", Pt;
}
var Xh;
function Og() {
  if (Xh) return Jr.exports;
  Xh = 1;
  function f() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(f);
      } catch (o) {
        console.error(o);
      }
  }
  return f(), Jr.exports = Rg(), Jr.exports;
}
var Qh;
function Ag() {
  if (Qh) return yn;
  Qh = 1;
  var f = zg(), o = to(), s = Og();
  function c(t) {
    var e = "https://react.dev/errors/" + t;
    if (1 < arguments.length) {
      e += "?args[]=" + encodeURIComponent(arguments[1]);
      for (var l = 2; l < arguments.length; l++)
        e += "&args[]=" + encodeURIComponent(arguments[l]);
    }
    return "Minified React error #" + t + "; visit " + e + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  function m(t) {
    return !(!t || t.nodeType !== 1 && t.nodeType !== 9 && t.nodeType !== 11);
  }
  function y(t) {
    for (var e = t, l = e; l && !l.alternate; )
      e = l, (e.flags & 4098) !== 0 && (t = e.return), l = e.return;
    for (; e.return; ) e = e.return;
    return e.tag === 3 ? t : null;
  }
  function T(t) {
    if (t.tag === 13) {
      var e = t.memoizedState;
      if (e === null && (t = t.alternate, t !== null && (e = t.memoizedState)), e !== null) return e.dehydrated;
    }
    return null;
  }
  function N(t) {
    if (t.tag === 31) {
      var e = t.memoizedState;
      if (e === null && (t = t.alternate, t !== null && (e = t.memoizedState)), e !== null) return e.dehydrated;
    }
    return null;
  }
  function A(t) {
    if (y(t) !== t)
      throw Error(c(188));
  }
  function U(t) {
    var e = t.alternate;
    if (!e) {
      if (e = y(t), e === null) throw Error(c(188));
      return e !== t ? null : t;
    }
    for (var l = t, a = e; ; ) {
      var u = l.return;
      if (u === null) break;
      var n = u.alternate;
      if (n === null) {
        if (a = u.return, a !== null) {
          l = a;
          continue;
        }
        break;
      }
      if (u.child === n.child) {
        for (n = u.child; n; ) {
          if (n === l) return A(u), t;
          if (n === a) return A(u), e;
          n = n.sibling;
        }
        throw Error(c(188));
      }
      if (l.return !== a.return) l = u, a = n;
      else {
        for (var i = !1, r = u.child; r; ) {
          if (r === l) {
            i = !0, l = u, a = n;
            break;
          }
          if (r === a) {
            i = !0, a = u, l = n;
            break;
          }
          r = r.sibling;
        }
        if (!i) {
          for (r = n.child; r; ) {
            if (r === l) {
              i = !0, l = n, a = u;
              break;
            }
            if (r === a) {
              i = !0, a = n, l = u;
              break;
            }
            r = r.sibling;
          }
          if (!i) throw Error(c(189));
        }
      }
      if (l.alternate !== a) throw Error(c(190));
    }
    if (l.tag !== 3) throw Error(c(188));
    return l.stateNode.current === l ? t : e;
  }
  function _(t) {
    var e = t.tag;
    if (e === 5 || e === 26 || e === 27 || e === 6) return t;
    for (t = t.child; t !== null; ) {
      if (e = _(t), e !== null) return e;
      t = t.sibling;
    }
    return null;
  }
  function h(t, e, l, a, u, n) {
    for (; t !== null; ) {
      if ((t.tag === 5 || t.tag === 27 || t.tag === 6) && l(t, a, u, n) || (t.tag !== 22 || t.memoizedState === null) && (e || t.tag !== 5 && t.tag !== 27) && h(
        t.child,
        e,
        l,
        a,
        u,
        n
      ))
        return !0;
      t = t.sibling;
    }
    return !1;
  }
  function M(t) {
    for (t = t.return; t !== null; ) {
      if (t.tag === 3 || t.tag === 5 || t.tag === 27) return t;
      t = t.return;
    }
    return null;
  }
  function x(t) {
    var e = !1;
    for (t = t.return; t !== null && (t.tag === 4 && (e = !0), !(t.tag === 3 || t.tag === 5 || t.tag === 27)); )
      t = t.return;
    return e;
  }
  function L(t) {
    var e = [null, null], l = M(t);
    return l === null || X(
      e,
      t,
      l.child,
      { foundSelf: !1 }
    ), e;
  }
  function X(t, e, l, a) {
    for (; l !== null; ) {
      if (l === e) a.foundSelf = !0;
      else if (l.tag === 5 || l.tag === 27 || l.tag === 6) {
        if (a.foundSelf) return t[1] = l, !0;
        t[0] = l;
      } else if ((l.tag !== 22 || l.memoizedState === null) && X(
        t,
        e,
        l.child,
        a
      ))
        return !0;
      l = l.sibling;
    }
    return !1;
  }
  function B(t) {
    switch (t.tag) {
      case 5:
      case 27:
      case 6:
        return t.stateNode;
      case 3:
        return t.stateNode.containerInfo;
      default:
        throw Error(c(559));
    }
  }
  var et = null, at = null;
  function rt(t, e, l) {
    return t === l ? !0 : t === e ? (et = t, !0) : !1;
  }
  function jt(t, e, l) {
    return t === l ? (at = t, !1) : t === e ? (at !== null && (et = t), !0) : !1;
  }
  function Nt(t) {
    if (t === null) return null;
    do
      t = t === null ? null : t.return;
    while (t && t.tag !== 5 && t.tag !== 27 && t.tag !== 3);
    return t || null;
  }
  function Dt(t, e, l) {
    for (var a = 0, u = t; u; u = l(u)) a++;
    u = 0;
    for (var n = e; n; n = l(n)) u++;
    for (; 0 < a - u; ) t = l(t), a--;
    for (; 0 < u - a; ) e = l(e), u--;
    for (; a--; ) {
      if (t === e || e !== null && t === e.alternate)
        return t;
      t = l(t), e = l(e);
    }
    return null;
  }
  var W = Object.assign, ut = /* @__PURE__ */ Symbol.for("react.element"), te = /* @__PURE__ */ Symbol.for("react.transitional.element"), ee = /* @__PURE__ */ Symbol.for("react.portal"), ce = /* @__PURE__ */ Symbol.for("react.fragment"), ae = /* @__PURE__ */ Symbol.for("react.strict_mode"), je = /* @__PURE__ */ Symbol.for("react.profiler"), Ke = /* @__PURE__ */ Symbol.for("react.consumer"), Ht = /* @__PURE__ */ Symbol.for("react.context"), j = /* @__PURE__ */ Symbol.for("react.forward_ref"), $ = /* @__PURE__ */ Symbol.for("react.suspense"), F = /* @__PURE__ */ Symbol.for("react.suspense_list"), pt = /* @__PURE__ */ Symbol.for("react.memo"), yt = /* @__PURE__ */ Symbol.for("react.lazy"), qe = /* @__PURE__ */ Symbol.for("react.activity"), cl = /* @__PURE__ */ Symbol.for("react.legacy_hidden"), ea = /* @__PURE__ */ Symbol.for("react.memo_cache_sentinel"), g = /* @__PURE__ */ Symbol.for("react.view_transition"), H = /* @__PURE__ */ Symbol.for("react.recoverable"), w = Symbol.iterator;
  function K(t) {
    return t === null || typeof t != "object" ? null : (t = w && t[w] || t["@@iterator"], typeof t == "function" ? t : null);
  }
  var st = /* @__PURE__ */ Symbol.for("react.client.reference");
  function dt(t) {
    if (t == null) return null;
    if (typeof t == "function")
      return t.$$typeof === st ? null : t.displayName || t.name || null;
    if (typeof t == "string") return t;
    switch (t) {
      case ce:
        return "Fragment";
      case je:
        return "Profiler";
      case ae:
        return "StrictMode";
      case $:
        return "Suspense";
      case F:
        return "SuspenseList";
      case qe:
        return "Activity";
      case g:
        return "ViewTransition";
    }
    if (typeof t == "object")
      switch (t.$$typeof) {
        case ee:
          return "Portal";
        case Ht:
          return t.displayName || "Context";
        case Ke:
          return (t._context.displayName || "Context") + ".Consumer";
        case j:
          var e = t.render;
          return t = t.displayName, t || (t = e.displayName || e.name || "", t = t !== "" ? "ForwardRef(" + t + ")" : "ForwardRef"), t;
        case pt:
          return e = t.displayName || null, e !== null ? e : dt(t.type) || "Memo";
        case yt:
          e = t._payload, t = t._init;
          try {
            return dt(t(e));
          } catch {
          }
      }
    return null;
  }
  var ht = Array.isArray, V = o.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, k = s.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, rl = {
    pending: !1,
    data: null,
    method: null,
    action: null
  }, ff = [], Oa = -1;
  function Je(t) {
    return { current: t };
  }
  function Kt(t) {
    0 > Oa || (t.current = ff[Oa], ff[Oa] = null, Oa--);
  }
  function _t(t, e) {
    Oa++, ff[Oa] = t.current, t.current = e;
  }
  var $e = Je(null), bu = Je(null), Ol = Je(null), pn = Je(null);
  function zn(t, e) {
    switch (_t(Ol, e), _t(bu, t), _t($e, null), e.nodeType) {
      case 9:
      case 11:
        t = (t = e.documentElement) && (t = t.namespaceURI) ? Vm(t) : 0;
        break;
      default:
        if (t = e.tagName, e = e.namespaceURI)
          e = Vm(e), t = Zm(e, t);
        else
          switch (t) {
            case "svg":
              t = 1;
              break;
            case "math":
              t = 2;
              break;
            default:
              t = 0;
          }
    }
    Kt($e), _t($e, t);
  }
  function Aa() {
    Kt($e), Kt(bu), Kt(Ol);
  }
  function cf(t) {
    var e = t.memoizedState;
    e !== null && (hu._currentValue = e.memoizedState, _t(pn, t)), e = $e.current;
    var l = Zm(e, t.type);
    e !== l && (_t(bu, t), _t($e, l));
  }
  function _n(t) {
    bu.current === t && (Kt($e), Kt(bu)), pn.current === t && (Kt(pn), hu._currentValue = rl);
  }
  var rf, ro;
  function Al(t) {
    if (rf === void 0)
      try {
        throw Error();
      } catch (l) {
        var e = l.stack.trim().match(/\n( *(at )?)/);
        rf = e && e[1] || "", ro = -1 < l.stack.indexOf(`
    at`) ? " (<anonymous>)" : -1 < l.stack.indexOf("@") ? "@unknown:0:0" : "";
      }
    return `
` + rf + t + ro;
  }
  var of = !1;
  function sf(t, e) {
    if (!t || of) return "";
    of = !0;
    var l = Error.prepareStackTrace;
    Error.prepareStackTrace = void 0;
    try {
      var a = {
        DetermineComponentFrameRoot: function() {
          try {
            if (e) {
              var D = function() {
                throw Error();
              };
              if (Object.defineProperty(D.prototype, "props", {
                set: function() {
                  throw Error();
                }
              }), typeof Reflect == "object" && Reflect.construct) {
                try {
                  Reflect.construct(D, []);
                } catch (q) {
                  var S = q;
                }
                Reflect.construct(t, [], D);
              } else {
                try {
                  D.call();
                } catch (q) {
                  S = q;
                }
                D = !1;
                try {
                  var z = Object.getOwnPropertyDescriptor(
                    t.prototype,
                    "props"
                  );
                  Object.defineProperty(t.prototype, "props", {
                    configurable: !0,
                    set: function() {
                      throw Error();
                    }
                  }), D = !0, new t();
                } finally {
                  D && (z !== void 0 ? Object.defineProperty(t.prototype, "props", z) : delete t.prototype.props);
                }
              }
            } else {
              try {
                throw Error();
              } catch (q) {
                S = q;
              }
              (D = t()) && typeof D.catch == "function" && D.catch(function() {
              });
            }
          } catch (q) {
            if (q && S && typeof q.stack == "string")
              return [q.stack, S.stack];
          }
          return [null, null];
        }
      };
      a.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
      var u = Object.getOwnPropertyDescriptor(
        a.DetermineComponentFrameRoot,
        "name"
      );
      u && u.configurable && Object.defineProperty(
        a.DetermineComponentFrameRoot,
        "name",
        { value: "DetermineComponentFrameRoot" }
      );
      var n = a.DetermineComponentFrameRoot(), i = n[0], r = n[1];
      if (i && r) {
        var d = i.split(`
`), b = r.split(`
`);
        for (u = a = 0; a < d.length && !d[a].includes("DetermineComponentFrameRoot"); )
          a++;
        for (; u < b.length && !b[u].includes(
          "DetermineComponentFrameRoot"
        ); )
          u++;
        if (a === d.length || u === b.length)
          for (a = d.length - 1, u = b.length - 1; 1 <= a && 0 <= u && d[a] !== b[u]; )
            u--;
        for (; 1 <= a && 0 <= u; a--, u--)
          if (d[a] !== b[u]) {
            if (a !== 1 || u !== 1)
              do
                if (a--, u--, 0 > u || d[a] !== b[u]) {
                  var R = `
` + d[a].replace(" at new ", " at ");
                  return t.displayName && R.includes("<anonymous>") && (R = R.replace("<anonymous>", t.displayName)), R;
                }
              while (1 <= a && 0 <= u);
            break;
          }
      }
    } finally {
      of = !1, Error.prepareStackTrace = l;
    }
    return (l = t ? t.displayName || t.name : "") ? Al(l) : "";
  }
  function _v(t, e) {
    switch (t.tag) {
      case 26:
      case 27:
      case 5:
        return Al(t.type);
      case 16:
        return Al("Lazy");
      case 13:
        return t.child !== e && e !== null ? Al("Suspense Fallback") : Al("Suspense");
      case 19:
        return Al("SuspenseList");
      case 0:
      case 15:
        return sf(t.type, !1);
      case 11:
        return sf(t.type.render, !1);
      case 1:
        return sf(t.type, !0);
      case 31:
        return Al("Activity");
      case 30:
        return Al("ViewTransition");
      default:
        return "";
    }
  }
  function oo(t) {
    try {
      var e = "", l = null;
      do
        e += _v(t, l), l = t, t = t.return;
      while (t);
      return e;
    } catch (a) {
      return `
Error generating stack: ` + a.message + `
` + a.stack;
    }
  }
  var df = Object.prototype.hasOwnProperty, mf = f.unstable_scheduleCallback, hf = f.unstable_cancelCallback, Rv = f.unstable_shouldYield, Ov = f.unstable_requestPaint, ve = f.unstable_now, Av = f.unstable_getCurrentPriorityLevel, so = f.unstable_ImmediatePriority, mo = f.unstable_UserBlockingPriority, Rn = f.unstable_NormalPriority, Nv = f.unstable_LowPriority, ho = f.unstable_IdlePriority, Cv = f.log, Dv = f.unstable_setDisableYieldValue, Tu = null, ye = null;
  function Nl(t) {
    if (typeof Cv == "function" && Dv(t), ye && typeof ye.setStrictMode == "function")
      try {
        ye.setStrictMode(Tu, t);
      } catch {
      }
  }
  var ge = Math.clz32 ? Math.clz32 : xv, Mv = Math.log, Uv = Math.LN2;
  function xv(t) {
    return t >>>= 0, t === 0 ? 32 : 31 - (Mv(t) / Uv | 0) | 0;
  }
  var On = 256, An = 262144, Nn = 4194304;
  function la(t) {
    var e = t & 42;
    if (e !== 0) return e;
    switch (t & -t) {
      case 1:
        return 1;
      case 2:
        return 2;
      case 4:
        return 4;
      case 8:
        return 8;
      case 16:
        return 16;
      case 32:
        return 32;
      case 64:
        return 64;
      case 128:
        return 128;
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
        return t & -t;
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return t & 3932160;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        return t & 62914560;
      case 67108864:
        return 67108864;
      case 134217728:
        return 134217728;
      case 268435456:
        return 268435456;
      case 536870912:
        return 536870912;
      case 1073741824:
        return 0;
      default:
        return t;
    }
  }
  function Cn(t, e, l) {
    var a = t.pendingLanes;
    if (a === 0) return 0;
    var u = 0, n = t.suspendedLanes, i = t.pingedLanes;
    t = t.warmLanes;
    var r = a & 134217727;
    return r !== 0 ? (a = r & ~n, a !== 0 ? u = la(a) : (i &= r, i !== 0 ? u = la(i) : l || (l = r & ~t, l !== 0 && (u = la(l))))) : (r = a & ~n, r !== 0 ? u = la(r) : i !== 0 ? u = la(i) : l || (l = a & ~t, l !== 0 && (u = la(l)))), u === 0 ? 0 : e !== 0 && e !== u && (e & n) === 0 && (n = u & -u, l = e & -e, n >= l || n === 32 && (l & 4194048) !== 0) ? e : u;
  }
  function pu(t, e) {
    return (t.pendingLanes & ~(t.suspendedLanes & ~t.pingedLanes) & e) === 0;
  }
  function vo(t, e) {
    (e & 8) !== 0 && (e |= e & 32);
    var l = t.entangledLanes;
    if (l !== 0)
      for (t = t.entanglements, l &= e; 0 < l; ) {
        var a = 31 - ge(l), u = 1 << a;
        e |= t[a], l &= ~u;
      }
    return e;
  }
  function Hv(t, e) {
    switch (t) {
      case 1:
      case 2:
      case 4:
      case 8:
      case 64:
        return e + 250;
      case 16:
      case 32:
      case 128:
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return e + 5e3;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        return -1;
      case 67108864:
      case 134217728:
      case 268435456:
      case 536870912:
      case 1073741824:
        return -1;
      default:
        return -1;
    }
  }
  function yo() {
    var t = Nn;
    return Nn <<= 1, (Nn & 62914560) === 0 && (Nn = 4194304), t;
  }
  function vf(t) {
    for (var e = [], l = 0; 31 > l; l++) e.push(t);
    return e;
  }
  function zu(t, e) {
    t.pendingLanes |= e, e !== 268435456 && (t.suspendedLanes = 0, t.pingedLanes = 0, t.warmLanes = 0);
  }
  function Bv(t, e, l, a, u, n) {
    var i = t.pendingLanes;
    t.pendingLanes = l, t.suspendedLanes = 0, t.pingedLanes = 0, t.warmLanes = 0, t.expiredLanes &= l, t.entangledLanes &= l, t.errorRecoveryDisabledLanes &= l, t.shellSuspendCounter = 0;
    var r = t.entanglements, d = t.expirationTimes, b = t.hiddenUpdates;
    for (l = i & ~l; 0 < l; ) {
      var R = 31 - ge(l), D = 1 << R;
      r[R] = 0, d[R] = -1;
      var S = b[R];
      if (S !== null)
        for (b[R] = null, R = 0; R < S.length; R++) {
          var z = S[R];
          z !== null && (z.lane &= -536870913);
        }
      l &= ~D;
    }
    a !== 0 && go(t, a, 0), n !== 0 && u === 0 && t.tag !== 0 && (t.suspendedLanes |= n & ~(i & ~e));
  }
  function go(t, e, l) {
    t.pendingLanes |= e, t.suspendedLanes &= ~e;
    var a = 31 - ge(e);
    t.entangledLanes |= e, t.entanglements[a] = t.entanglements[a] | 1073741824 | l & 261930;
  }
  function So(t, e) {
    var l = t.entangledLanes |= e;
    for (t = t.entanglements; l; ) {
      var a = 31 - ge(l), u = 1 << a;
      u & e | t[a] & e && (t[a] |= e), l &= ~u;
    }
  }
  function Eo(t, e) {
    var l = e & -e;
    return l = (l & 42) !== 0 ? 1 : yf(l), (l & (t.suspendedLanes | e)) !== 0 ? 0 : l;
  }
  function yf(t) {
    switch (t) {
      case 2:
        t = 1;
        break;
      case 8:
        t = 4;
        break;
      case 32:
        t = 16;
        break;
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        t = 128;
        break;
      case 268435456:
        t = 134217728;
        break;
      default:
        t = 0;
    }
    return t;
  }
  function gf(t) {
    return t &= -t, 2 < t ? 8 < t ? (t & 134217727) !== 0 ? 32 : 268435456 : 8 : 2;
  }
  function bo() {
    var t = k.p;
    return t !== 0 ? t : (t = window.event, t === void 0 ? 32 : Ah(t.type));
  }
  function To(t, e) {
    var l = k.p;
    try {
      return k.p = t, e();
    } finally {
      k.p = l;
    }
  }
  var ol = Math.random().toString(36).slice(2), Jt = "__reactFiber$" + ol, re = "__reactProps$" + ol, Na = "__reactContainer$" + ol, po = "__reactEvents$" + ol, jv = "__reactListeners$" + ol, qv = "__reactHandles$" + ol, zo = "__reactResources$" + ol, _u = "__reactMarker$" + ol, Dn = "__reactLoad$" + ol;
  function Mn(t) {
    delete t[Jt], delete t[re], delete t[jv], delete t[qv];
  }
  function aa(t) {
    var e;
    if (e = t[Jt]) return e;
    for (var l = t.parentNode; l; ) {
      if (e = l[Na] || l[Jt]) {
        if (l = e.alternate, e.child !== null || l !== null && l.child !== null)
          for (t = fh(t); t !== null; ) {
            if (l = t[Jt]) return l;
            t = fh(t);
          }
        return e;
      }
      t = l, l = t.parentNode;
    }
    return null;
  }
  function Ca(t) {
    if (t = t[Jt] || t[Na]) {
      var e = t.tag;
      if (e === 5 || e === 6 || e === 13 || e === 31 || e === 26 || e === 27 || e === 3)
        return t;
    }
    return null;
  }
  function Ru(t) {
    var e = t.tag;
    if (e === 5 || e === 26 || e === 27 || e === 6) return t.stateNode;
    throw Error(c(33));
  }
  function Da(t) {
    var e = t[zo];
    return e || (e = t[zo] = { hoistableStyles: /* @__PURE__ */ new Map(), hoistableScripts: /* @__PURE__ */ new Map() }), e;
  }
  function Qt(t) {
    t[_u] = !0;
  }
  function _o(t) {
    t[Dn] = void 0;
  }
  var Ro = /* @__PURE__ */ new Set(), Oo = {};
  function ua(t, e) {
    Ma(t, e), Ma(t + "Capture", e);
  }
  function Ma(t, e) {
    for (Oo[t] = e, t = 0; t < e.length; t++)
      Ro.add(e[t]);
  }
  var Yv = RegExp(
    "^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"
  ), Ao = {}, No = {};
  function Lv(t) {
    return df.call(No, t) ? !0 : df.call(Ao, t) ? !1 : Yv.test(t) ? No[t] = !0 : (Ao[t] = !0, !1);
  }
  var mt = !1;
  function Co() {
    var t = mt;
    return mt = !1, t;
  }
  function Un(t, e, l) {
    if (Lv(e))
      if (l === null) t.removeAttribute(e);
      else {
        switch (typeof l) {
          case "undefined":
          case "function":
          case "symbol":
            t.removeAttribute(e);
            return;
          case "boolean":
            var a = e.toLowerCase().slice(0, 5);
            if (a !== "data-" && a !== "aria-") {
              t.removeAttribute(e);
              return;
            }
        }
        t.setAttribute(e, l);
      }
  }
  function xn(t, e, l) {
    if (l === null) t.removeAttribute(e);
    else {
      switch (typeof l) {
        case "undefined":
        case "function":
        case "symbol":
        case "boolean":
          t.removeAttribute(e);
          return;
      }
      t.setAttribute(e, l);
    }
  }
  function sl(t, e, l, a) {
    if (a === null) t.removeAttribute(l);
    else {
      switch (typeof a) {
        case "undefined":
        case "function":
        case "symbol":
        case "boolean":
          t.removeAttribute(l);
          return;
      }
      t.setAttributeNS(e, l, a);
    }
  }
  function Se(t) {
    switch (typeof t) {
      case "bigint":
      case "boolean":
      case "number":
      case "string":
      case "undefined":
        return t;
      case "object":
        return t;
      default:
        return "";
    }
  }
  function Do(t) {
    var e = t.type;
    return (t = t.nodeName) && t.toLowerCase() === "input" && (e === "checkbox" || e === "radio");
  }
  function Gv(t, e, l) {
    var a = Object.getOwnPropertyDescriptor(
      t.constructor.prototype,
      e
    );
    if (!t.hasOwnProperty(e) && typeof a < "u" && typeof a.get == "function" && typeof a.set == "function") {
      var u = a.get, n = a.set;
      return Object.defineProperty(t, e, {
        configurable: !0,
        get: function() {
          return u.call(this);
        },
        set: function(i) {
          l = "" + i, n.call(this, i);
        }
      }), Object.defineProperty(t, e, {
        enumerable: a.enumerable
      }), {
        getValue: function() {
          return l;
        },
        setValue: function(i) {
          l = "" + i;
        },
        stopTracking: function() {
          t._valueTracker = null, delete t[e];
        }
      };
    }
  }
  function Sf(t) {
    if (!t._valueTracker) {
      var e = Do(t) ? "checked" : "value";
      t._valueTracker = Gv(
        t,
        e,
        "" + t[e]
      );
    }
  }
  function Mo(t) {
    if (!t) return !1;
    var e = t._valueTracker;
    if (!e) return !0;
    var l = e.getValue(), a = "";
    return t && (a = Do(t) ? t.checked ? "true" : "false" : t.value), t = a, t !== l ? (e.setValue(t), !0) : !1;
  }
  var Xv = /[\n"\\]/g;
  function Oe(t) {
    return t.replace(
      Xv,
      function(e) {
        return "\\" + e.charCodeAt(0).toString(16) + " ";
      }
    );
  }
  function Ef(t, e, l, a, u, n, i, r) {
    t.name = "", i != null && typeof i != "function" && typeof i != "symbol" && typeof i != "boolean" ? t.type = i : t.removeAttribute("type"), e != null ? i === "number" ? (e === 0 && t.value === "" || t.value != e) && (t.value = "" + Se(e)) : t.value !== "" + Se(e) && (t.value = "" + Se(e)) : i !== "submit" && i !== "reset" || t.removeAttribute("value"), e != null ? i === "number" && t.value == e ? bf(t, Se(t.value)) : bf(t, Se(e)) : l != null ? bf(t, Se(l)) : a != null && t.removeAttribute("value"), u == null && n != null && (t.defaultChecked = !!n), u != null && (t.checked = u && typeof u != "function" && typeof u != "symbol"), r != null && typeof r != "function" && typeof r != "symbol" && typeof r != "boolean" ? t.name = "" + Se(r) : t.removeAttribute("name");
  }
  function Uo(t, e, l, a, u, n, i, r) {
    if (n != null && typeof n != "function" && typeof n != "symbol" && typeof n != "boolean" && (t.type = n), e != null || l != null) {
      if (!(n !== "submit" && n !== "reset" || e != null)) {
        Sf(t);
        return;
      }
      l = l != null ? "" + Se(l) : "", e = e != null ? "" + Se(e) : l, r || e === t.value || (t.value = e), t.defaultValue = e;
    }
    a = a ?? u, a = typeof a != "function" && typeof a != "symbol" && !!a, t.checked = r ? t.checked : !!a, t.defaultChecked = !!a, i != null && typeof i != "function" && typeof i != "symbol" && typeof i != "boolean" && (t.name = i), Sf(t);
  }
  function bf(t, e) {
    t.defaultValue !== "" + e && (t.defaultValue = "" + e);
  }
  function Ua(t, e, l, a) {
    if (t = t.options, e) {
      e = {};
      for (var u = 0; u < l.length; u++)
        e["$" + l[u]] = !0;
      for (l = 0; l < t.length; l++)
        u = e.hasOwnProperty("$" + t[l].value), t[l].selected !== u && (t[l].selected = u), u && a && (t[l].defaultSelected = !0);
    } else {
      for (l = "" + Se(l), e = null, u = 0; u < t.length; u++) {
        if (t[u].value === l) {
          t[u].selected = !0, a && (t[u].defaultSelected = !0);
          return;
        }
        e !== null || t[u].disabled || (e = t[u]);
      }
      e !== null && (e.selected = !0);
    }
  }
  function xo(t, e, l) {
    if (e != null && (e = "" + Se(e), e !== t.value && (t.value = e), l == null)) {
      t.defaultValue !== e && (t.defaultValue = e);
      return;
    }
    t.defaultValue = l != null ? "" + Se(l) : "";
  }
  function Ho(t, e, l, a) {
    if (e == null) {
      if (a != null) {
        if (l != null) throw Error(c(92));
        if (ht(a)) {
          if (1 < a.length) throw Error(c(93));
          a = a[0];
        }
        l = a;
      }
      l == null && (l = ""), e = l;
    }
    l = Se(e), t.defaultValue = l, a = t.textContent, a === l && a !== "" && a !== null && (t.value = a), Sf(t);
  }
  function xa(t, e) {
    if (e) {
      var l = t.firstChild;
      if (l && l === t.lastChild && l.nodeType === 3) {
        l.nodeValue = e;
        return;
      }
    }
    t.textContent = e;
  }
  var Qv = new Set(
    "animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(
      " "
    )
  );
  function Bo(t, e, l) {
    var a = e.indexOf("--") === 0;
    l == null || typeof l == "boolean" || l === "" ? a ? t.setProperty(e, "") : e === "float" ? t.cssFloat = "" : t[e] = "" : a ? t.setProperty(e, l) : typeof l != "number" || l === 0 || Qv.has(e) ? e === "float" ? t.cssFloat = l : t[e] = ("" + l).trim() : t[e] = l + "px";
  }
  function jo(t, e, l) {
    if (e != null && typeof e != "object")
      throw Error(c(62));
    if (t = t.style, l != null) {
      for (var a in l)
        !l.hasOwnProperty(a) || e != null && e.hasOwnProperty(a) || (a.indexOf("--") === 0 ? t.setProperty(a, "") : a === "float" ? t.cssFloat = "" : t[a] = "", mt = !0);
      for (var u in e)
        a = e[u], e.hasOwnProperty(u) && l[u] !== a && (Bo(t, u, a), mt = !0);
    } else
      for (var n in e)
        e.hasOwnProperty(n) && Bo(t, n, e[n]);
  }
  function Tf(t) {
    if (t.indexOf("-") === -1) return !1;
    switch (t) {
      case "annotation-xml":
      case "color-profile":
      case "font-face":
      case "font-face-src":
      case "font-face-uri":
      case "font-face-format":
      case "font-face-name":
      case "missing-glyph":
        return !1;
      default:
        return !0;
    }
  }
  var Vv = /* @__PURE__ */ new Map([
    ["acceptCharset", "accept-charset"],
    ["htmlFor", "for"],
    ["httpEquiv", "http-equiv"],
    ["crossOrigin", "crossorigin"],
    ["accentHeight", "accent-height"],
    ["alignmentBaseline", "alignment-baseline"],
    ["arabicForm", "arabic-form"],
    ["baselineShift", "baseline-shift"],
    ["capHeight", "cap-height"],
    ["clipPath", "clip-path"],
    ["clipRule", "clip-rule"],
    ["colorInterpolation", "color-interpolation"],
    ["colorInterpolationFilters", "color-interpolation-filters"],
    ["colorProfile", "color-profile"],
    ["colorRendering", "color-rendering"],
    ["dominantBaseline", "dominant-baseline"],
    ["enableBackground", "enable-background"],
    ["fillOpacity", "fill-opacity"],
    ["fillRule", "fill-rule"],
    ["floodColor", "flood-color"],
    ["floodOpacity", "flood-opacity"],
    ["fontFamily", "font-family"],
    ["fontSize", "font-size"],
    ["fontSizeAdjust", "font-size-adjust"],
    ["fontStretch", "font-stretch"],
    ["fontStyle", "font-style"],
    ["fontVariant", "font-variant"],
    ["fontWeight", "font-weight"],
    ["glyphName", "glyph-name"],
    ["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
    ["glyphOrientationVertical", "glyph-orientation-vertical"],
    ["horizAdvX", "horiz-adv-x"],
    ["horizOriginX", "horiz-origin-x"],
    ["imageRendering", "image-rendering"],
    ["letterSpacing", "letter-spacing"],
    ["lightingColor", "lighting-color"],
    ["markerEnd", "marker-end"],
    ["markerMid", "marker-mid"],
    ["markerStart", "marker-start"],
    ["maskType", "mask-type"],
    ["overlinePosition", "overline-position"],
    ["overlineThickness", "overline-thickness"],
    ["paintOrder", "paint-order"],
    ["panose-1", "panose-1"],
    ["pointerEvents", "pointer-events"],
    ["renderingIntent", "rendering-intent"],
    ["shapeRendering", "shape-rendering"],
    ["stopColor", "stop-color"],
    ["stopOpacity", "stop-opacity"],
    ["strikethroughPosition", "strikethrough-position"],
    ["strikethroughThickness", "strikethrough-thickness"],
    ["strokeDasharray", "stroke-dasharray"],
    ["strokeDashoffset", "stroke-dashoffset"],
    ["strokeLinecap", "stroke-linecap"],
    ["strokeLinejoin", "stroke-linejoin"],
    ["strokeMiterlimit", "stroke-miterlimit"],
    ["strokeOpacity", "stroke-opacity"],
    ["strokeWidth", "stroke-width"],
    ["textAnchor", "text-anchor"],
    ["textDecoration", "text-decoration"],
    ["textRendering", "text-rendering"],
    ["transformOrigin", "transform-origin"],
    ["underlinePosition", "underline-position"],
    ["underlineThickness", "underline-thickness"],
    ["unicodeBidi", "unicode-bidi"],
    ["unicodeRange", "unicode-range"],
    ["unitsPerEm", "units-per-em"],
    ["vAlphabetic", "v-alphabetic"],
    ["vHanging", "v-hanging"],
    ["vIdeographic", "v-ideographic"],
    ["vMathematical", "v-mathematical"],
    ["vectorEffect", "vector-effect"],
    ["vertAdvY", "vert-adv-y"],
    ["vertOriginX", "vert-origin-x"],
    ["vertOriginY", "vert-origin-y"],
    ["wordSpacing", "word-spacing"],
    ["writingMode", "writing-mode"],
    ["xmlnsXlink", "xmlns:xlink"],
    ["xHeight", "x-height"]
  ]), Zv = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
  function Hn(t) {
    return Zv.test("" + t) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : t;
  }
  function Fe() {
  }
  var pf = null;
  function zf(t) {
    return t = t.target || t.srcElement || window, t.correspondingUseElement && (t = t.correspondingUseElement), t.nodeType === 3 ? t.parentNode : t;
  }
  var Ha = null, Ba = null;
  function qo(t) {
    var e = Ca(t);
    if (e && (t = e.stateNode)) {
      var l = t[re] || null;
      t: switch (t = e.stateNode, e.type) {
        case "input":
          if (Ef(
            t,
            l.value,
            l.defaultValue,
            l.defaultValue,
            l.checked,
            l.defaultChecked,
            l.type,
            l.name
          ), e = l.name, l.type === "radio" && e != null) {
            for (l = t; l.parentNode; ) l = l.parentNode;
            for (l = l.querySelectorAll(
              'input[name="' + Oe(
                "" + e
              ) + '"][type="radio"]'
            ), e = 0; e < l.length; e++) {
              var a = l[e];
              if (a !== t && a.form === t.form) {
                var u = a[re] || null;
                if (!u) throw Error(c(90));
                Ef(
                  a,
                  u.value,
                  u.defaultValue,
                  u.defaultValue,
                  u.checked,
                  u.defaultChecked,
                  u.type,
                  u.name
                );
              }
            }
            for (e = 0; e < l.length; e++)
              a = l[e], a.form === t.form && Mo(a);
          }
          break t;
        case "textarea":
          xo(t, l.value, l.defaultValue);
          break t;
        case "select":
          e = l.value, e != null && Ua(t, !!l.multiple, e, !1);
      }
    }
  }
  var _f = !1;
  function Yo(t, e, l) {
    if (_f) return t(e, l);
    _f = !0;
    try {
      var a = t(e);
      return a;
    } finally {
      if (_f = !1, (Ha !== null || Ba !== null) && (Hi(), Ha && (e = Ha, t = Ba, Ba = Ha = null, qo(e), t)))
        for (e = 0; e < t.length; e++) qo(t[e]);
    }
  }
  function Ou(t, e) {
    var l = t.stateNode;
    if (l === null) return null;
    var a = l[re] || null;
    if (a === null) return null;
    l = a[e];
    t: switch (e) {
      case "onClick":
      case "onClickCapture":
      case "onDoubleClick":
      case "onDoubleClickCapture":
      case "onMouseDown":
      case "onMouseDownCapture":
      case "onMouseMove":
      case "onMouseMoveCapture":
      case "onMouseUp":
      case "onMouseUpCapture":
      case "onMouseEnter":
        (a = !a.disabled) || (t = t.type, a = !(t === "button" || t === "input" || t === "select" || t === "textarea")), t = !a;
        break t;
      default:
        t = !1;
    }
    if (t) return null;
    if (l && typeof l != "function")
      throw Error(
        c(231, e, typeof l)
      );
    return l;
  }
  var dl = !(typeof window > "u" || typeof window.document > "u" || typeof window.document.createElement > "u"), Rf = !1;
  if (dl)
    try {
      var Au = {};
      Object.defineProperty(Au, "passive", {
        get: function() {
          Rf = !0;
        }
      }), window.addEventListener("test", Au, Au), window.removeEventListener("test", Au, Au);
    } catch {
      Rf = !1;
    }
  var Cl = null, Of = null, Bn = null;
  function Lo() {
    if (Bn) return Bn;
    var t, e = Of, l = e.length, a, u = "value" in Cl ? Cl.value : Cl.textContent, n = u.length;
    for (t = 0; t < l && e[t] === u[t]; t++) ;
    var i = l - t;
    for (a = 1; a <= i && e[l - a] === u[n - a]; a++) ;
    return Bn = u.slice(t, 1 < a ? 1 - a : void 0);
  }
  function jn(t) {
    var e = t.keyCode;
    return "charCode" in t ? (t = t.charCode, t === 0 && e === 13 && (t = 13)) : t = e, t === 10 && (t = 13), 32 <= t || t === 13 ? t : 0;
  }
  function qn() {
    return !0;
  }
  function Go() {
    return !1;
  }
  function ue(t) {
    function e(l, a, u, n, i) {
      this._reactName = l, this._targetInst = u, this.type = a, this.nativeEvent = n, this.target = i, this.currentTarget = null;
      for (var r in t)
        t.hasOwnProperty(r) && (l = t[r], this[r] = l ? l(n) : n[r]);
      return this.isDefaultPrevented = (n.defaultPrevented != null ? n.defaultPrevented : n.returnValue === !1) ? qn : Go, this.isPropagationStopped = Go, this;
    }
    return W(e.prototype, {
      preventDefault: function() {
        this.defaultPrevented = !0;
        var l = this.nativeEvent;
        l && (l.preventDefault ? l.preventDefault() : typeof l.returnValue != "unknown" && (l.returnValue = !1), this.isDefaultPrevented = qn);
      },
      stopPropagation: function() {
        var l = this.nativeEvent;
        l && (l.stopPropagation ? l.stopPropagation() : typeof l.cancelBubble != "unknown" && (l.cancelBubble = !0), this.isPropagationStopped = qn);
      },
      persist: function() {
      },
      isPersistent: qn
    }), e;
  }
  var Dl = {
    eventPhase: 0,
    bubbles: 0,
    cancelable: 0,
    timeStamp: function(t) {
      return t.timeStamp || Date.now();
    },
    defaultPrevented: 0,
    isTrusted: 0
  }, Yn = ue(Dl), Nu = W({}, Dl, { view: 0, detail: 0 }), wv = ue(Nu), Af, Nf, Cu, Ln = W({}, Nu, {
    screenX: 0,
    screenY: 0,
    clientX: 0,
    clientY: 0,
    pageX: 0,
    pageY: 0,
    ctrlKey: 0,
    shiftKey: 0,
    altKey: 0,
    metaKey: 0,
    getModifierState: Df,
    button: 0,
    buttons: 0,
    relatedTarget: function(t) {
      return t.relatedTarget === void 0 ? t.fromElement === t.srcElement ? t.toElement : t.fromElement : t.relatedTarget;
    },
    movementX: function(t) {
      return "movementX" in t ? t.movementX : (t !== Cu && (Cu && t.type === "mousemove" ? (Af = t.screenX - Cu.screenX, Nf = t.screenY - Cu.screenY) : Nf = Af = 0, Cu = t), Af);
    },
    movementY: function(t) {
      return "movementY" in t ? t.movementY : Nf;
    }
  }), Xo = ue(Ln), Kv = W({}, Ln, { dataTransfer: 0 }), Jv = ue(Kv), $v = W({}, Nu, { relatedTarget: 0 }), Cf = ue($v), Fv = W({}, Dl, {
    animationName: 0,
    elapsedTime: 0,
    pseudoElement: 0
  }), Wv = ue(Fv), kv = W({}, Dl, {
    clipboardData: function(t) {
      return "clipboardData" in t ? t.clipboardData : window.clipboardData;
    }
  }), Iv = ue(kv), Pv = W({}, Dl, { data: 0 }), Qo = ue(Pv), t0 = {
    Esc: "Escape",
    Spacebar: " ",
    Left: "ArrowLeft",
    Up: "ArrowUp",
    Right: "ArrowRight",
    Down: "ArrowDown",
    Del: "Delete",
    Win: "OS",
    Menu: "ContextMenu",
    Apps: "ContextMenu",
    Scroll: "ScrollLock",
    MozPrintableKey: "Unidentified"
  }, e0 = {
    8: "Backspace",
    9: "Tab",
    12: "Clear",
    13: "Enter",
    16: "Shift",
    17: "Control",
    18: "Alt",
    19: "Pause",
    20: "CapsLock",
    27: "Escape",
    32: " ",
    33: "PageUp",
    34: "PageDown",
    35: "End",
    36: "Home",
    37: "ArrowLeft",
    38: "ArrowUp",
    39: "ArrowRight",
    40: "ArrowDown",
    45: "Insert",
    46: "Delete",
    112: "F1",
    113: "F2",
    114: "F3",
    115: "F4",
    116: "F5",
    117: "F6",
    118: "F7",
    119: "F8",
    120: "F9",
    121: "F10",
    122: "F11",
    123: "F12",
    144: "NumLock",
    145: "ScrollLock",
    224: "Meta"
  }, l0 = {
    Alt: "altKey",
    Control: "ctrlKey",
    Meta: "metaKey",
    Shift: "shiftKey"
  };
  function a0(t) {
    var e = this.nativeEvent;
    return e.getModifierState ? e.getModifierState(t) : (t = l0[t]) ? !!e[t] : !1;
  }
  function Df() {
    return a0;
  }
  var u0 = W({}, Nu, {
    key: function(t) {
      if (t.key) {
        var e = t0[t.key] || t.key;
        if (e !== "Unidentified") return e;
      }
      return t.type === "keypress" ? (t = jn(t), t === 13 ? "Enter" : String.fromCharCode(t)) : t.type === "keydown" || t.type === "keyup" ? e0[t.keyCode] || "Unidentified" : "";
    },
    code: 0,
    location: 0,
    ctrlKey: 0,
    shiftKey: 0,
    altKey: 0,
    metaKey: 0,
    repeat: 0,
    locale: 0,
    getModifierState: Df,
    charCode: function(t) {
      return t.type === "keypress" ? jn(t) : 0;
    },
    keyCode: function(t) {
      return t.type === "keydown" || t.type === "keyup" ? t.keyCode : 0;
    },
    which: function(t) {
      return t.type === "keypress" ? jn(t) : t.type === "keydown" || t.type === "keyup" ? t.keyCode : 0;
    }
  }), n0 = ue(u0), i0 = W({}, Ln, {
    pointerId: 0,
    width: 0,
    height: 0,
    pressure: 0,
    tangentialPressure: 0,
    tiltX: 0,
    tiltY: 0,
    twist: 0,
    pointerType: 0,
    isPrimary: 0
  }), Vo = ue(i0), f0 = W({}, Dl, { submitter: 0 }), c0 = ue(f0), r0 = W({}, Nu, {
    touches: 0,
    targetTouches: 0,
    changedTouches: 0,
    altKey: 0,
    metaKey: 0,
    ctrlKey: 0,
    shiftKey: 0,
    getModifierState: Df
  }), o0 = ue(r0), s0 = W({}, Dl, {
    propertyName: 0,
    elapsedTime: 0,
    pseudoElement: 0
  }), d0 = ue(s0), m0 = W({}, Ln, {
    deltaX: function(t) {
      return "deltaX" in t ? t.deltaX : "wheelDeltaX" in t ? -t.wheelDeltaX : 0;
    },
    deltaY: function(t) {
      return "deltaY" in t ? t.deltaY : "wheelDeltaY" in t ? -t.wheelDeltaY : "wheelDelta" in t ? -t.wheelDelta : 0;
    },
    deltaZ: 0,
    deltaMode: 0
  }), h0 = ue(m0), v0 = W({}, Dl, {
    newState: 0,
    oldState: 0,
    source: 0
  }), y0 = ue(v0), g0 = [9, 13, 27, 32], Mf = dl && "CompositionEvent" in window, Du = null;
  dl && "documentMode" in document && (Du = document.documentMode);
  var S0 = dl && "TextEvent" in window && !Du, Zo = dl && (!Mf || Du && 8 < Du && 11 >= Du), wo = " ", Ko = !1;
  function Jo(t, e) {
    switch (t) {
      case "keyup":
        return g0.indexOf(e.keyCode) !== -1;
      case "keydown":
        return e.keyCode !== 229;
      case "keypress":
      case "mousedown":
      case "focusout":
        return !0;
      default:
        return !1;
    }
  }
  function $o(t) {
    return t = t.detail, typeof t == "object" && "data" in t ? t.data : null;
  }
  var ja = !1;
  function E0(t, e) {
    switch (t) {
      case "compositionend":
        return $o(e);
      case "keypress":
        return e.which !== 32 ? null : (Ko = !0, wo);
      case "textInput":
        return t = e.data, t === wo && Ko ? null : t;
      default:
        return null;
    }
  }
  function b0(t, e) {
    if (ja)
      return t === "compositionend" || !Mf && Jo(t, e) ? (t = Lo(), Bn = Of = Cl = null, ja = !1, t) : null;
    switch (t) {
      case "paste":
        return null;
      case "keypress":
        if (!(e.ctrlKey || e.altKey || e.metaKey) || e.ctrlKey && e.altKey) {
          if (e.char && 1 < e.char.length)
            return e.char;
          if (e.which) return String.fromCharCode(e.which);
        }
        return null;
      case "compositionend":
        return Zo && e.locale !== "ko" ? null : e.data;
      default:
        return null;
    }
  }
  var T0 = {
    color: !0,
    date: !0,
    datetime: !0,
    "datetime-local": !0,
    email: !0,
    month: !0,
    number: !0,
    password: !0,
    range: !0,
    search: !0,
    tel: !0,
    text: !0,
    time: !0,
    url: !0,
    week: !0
  };
  function Fo(t) {
    var e = t && t.nodeName && t.nodeName.toLowerCase();
    return e === "input" ? !!T0[t.type] : e === "textarea";
  }
  function Wo(t, e, l, a) {
    Ha ? Ba ? Ba.push(a) : Ba = [a] : Ha = a, e = Gi(e, "onChange"), 0 < e.length && (l = new Yn(
      "onChange",
      "change",
      null,
      l,
      a
    ), t.push({ event: l, listeners: e }));
  }
  var Mu = null, Uu = null;
  function p0(t) {
    qm(t, 0);
  }
  function Gn(t) {
    var e = Ru(t);
    if (Mo(e)) return t;
  }
  function ko(t, e) {
    if (t === "change") return e;
  }
  var Io = !1;
  if (dl) {
    var Uf;
    if (dl) {
      var xf = "oninput" in document;
      if (!xf) {
        var Po = document.createElement("div");
        Po.setAttribute("oninput", "return;"), xf = typeof Po.oninput == "function";
      }
      Uf = xf;
    } else Uf = !1;
    Io = Uf && (!document.documentMode || 9 < document.documentMode);
  }
  function ts() {
    Mu && (Mu.detachEvent("onpropertychange", es), Uu = Mu = null);
  }
  function es(t) {
    if (t.propertyName === "value" && Gn(Uu)) {
      var e = [];
      Wo(
        e,
        Uu,
        t,
        zf(t)
      ), Yo(p0, e);
    }
  }
  function z0(t, e, l) {
    t === "focusin" ? (ts(), Mu = e, Uu = l, Mu.attachEvent("onpropertychange", es)) : t === "focusout" && ts();
  }
  function _0(t) {
    if (t === "selectionchange" || t === "keyup" || t === "keydown")
      return Gn(Uu);
  }
  function R0(t, e) {
    if (t === "click") return Gn(e);
  }
  function O0(t, e) {
    if (t === "input" || t === "change")
      return Gn(e);
  }
  function A0(t, e) {
    return t === e && (t !== 0 || 1 / t === 1 / e) || t !== t && e !== e;
  }
  var Ee = typeof Object.is == "function" ? Object.is : A0;
  function xu(t, e) {
    if (Ee(t, e)) return !0;
    if (typeof t != "object" || t === null || typeof e != "object" || e === null)
      return !1;
    var l = Object.keys(t), a = Object.keys(e);
    if (l.length !== a.length) return !1;
    for (a = 0; a < l.length; a++) {
      var u = l[a];
      if (!df.call(e, u) || !Ee(t[u], e[u]))
        return !1;
    }
    return !0;
  }
  function Hf(t) {
    if (t = t || (typeof document < "u" ? document : void 0), typeof t > "u") return null;
    try {
      return t.activeElement || t.body;
    } catch {
      return t.body;
    }
  }
  function ls(t) {
    for (; t && t.firstChild; ) t = t.firstChild;
    return t;
  }
  function as(t, e) {
    var l = ls(t);
    t = 0;
    for (var a; l; ) {
      if (l.nodeType === 3) {
        if (a = t + l.textContent.length, t <= e && a >= e)
          return { node: l, offset: e - t };
        t = a;
      }
      t: {
        for (; l; ) {
          if (l.nextSibling) {
            l = l.nextSibling;
            break t;
          }
          l = l.parentNode;
        }
        l = void 0;
      }
      l = ls(l);
    }
  }
  function us(t, e) {
    return t && e ? t === e ? !0 : t && t.nodeType === 3 ? !1 : e && e.nodeType === 3 ? us(t, e.parentNode) : "contains" in t ? t.contains(e) : t.compareDocumentPosition ? !!(t.compareDocumentPosition(e) & 16) : !1 : !1;
  }
  function ns(t) {
    t = t != null && t.ownerDocument != null && t.ownerDocument.defaultView != null ? t.ownerDocument.defaultView : window;
    for (var e = Hf(t.document); e instanceof t.HTMLIFrameElement; ) {
      try {
        var l = typeof e.contentWindow.location.href == "string";
      } catch {
        l = !1;
      }
      if (l) t = e.contentWindow;
      else break;
      e = Hf(t.document);
    }
    return e;
  }
  function Bf(t) {
    var e = t && t.nodeName && t.nodeName.toLowerCase();
    return e && (e === "input" && (t.type === "text" || t.type === "search" || t.type === "tel" || t.type === "url" || t.type === "password") || e === "textarea" || t.contentEditable === "true");
  }
  var N0 = dl && "documentMode" in document && 11 >= document.documentMode, qa = null, jf = null, Hu = null, qf = !1;
  function is(t, e, l) {
    var a = l.window === l ? l.document : l.nodeType === 9 ? l : l.ownerDocument;
    qf || qa == null || qa !== Hf(a) || (a = qa, "selectionStart" in a && Bf(a) ? a = { start: a.selectionStart, end: a.selectionEnd } : (a = (a.ownerDocument && a.ownerDocument.defaultView || window).getSelection(), a = {
      anchorNode: a.anchorNode,
      anchorOffset: a.anchorOffset,
      focusNode: a.focusNode,
      focusOffset: a.focusOffset
    }), Hu && xu(Hu, a) || (Hu = a, a = Gi(jf, "onSelect"), 0 < a.length && (e = new Yn(
      "onSelect",
      "select",
      null,
      e,
      l
    ), t.push({ event: e, listeners: a }), e.target = qa)));
  }
  function na(t, e) {
    var l = {};
    return l[t.toLowerCase()] = e.toLowerCase(), l["Webkit" + t] = "webkit" + e, l["Moz" + t] = "moz" + e, l;
  }
  var Ya = {
    animationend: na("Animation", "AnimationEnd"),
    animationiteration: na("Animation", "AnimationIteration"),
    animationstart: na("Animation", "AnimationStart"),
    transitionrun: na("Transition", "TransitionRun"),
    transitionstart: na("Transition", "TransitionStart"),
    transitioncancel: na("Transition", "TransitionCancel"),
    transitionend: na("Transition", "TransitionEnd")
  }, Yf = {}, fs = {};
  dl && (fs = document.createElement("div").style, "AnimationEvent" in window || (delete Ya.animationend.animation, delete Ya.animationiteration.animation, delete Ya.animationstart.animation), "TransitionEvent" in window || delete Ya.transitionend.transition);
  function ia(t) {
    if (Yf[t]) return Yf[t];
    if (!Ya[t]) return t;
    var e = Ya[t], l;
    for (l in e)
      if (e.hasOwnProperty(l) && l in fs)
        return Yf[t] = e[l];
    return t;
  }
  var cs = ia("animationend"), rs = ia("animationiteration"), os = ia("animationstart"), C0 = ia("transitionrun"), D0 = ia("transitionstart"), M0 = ia("transitioncancel"), ss = ia("transitionend"), ds = /* @__PURE__ */ new Map(), Lf = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(
    " "
  );
  Lf.push("scrollEnd");
  function Ye(t, e) {
    ds.set(t, e), ua(e, [t]);
  }
  var U0 = 0;
  function ml(t, e) {
    if (t.name != null && t.name !== "auto") return t.name;
    if (e.autoName !== null) return e.autoName;
    t = Qe.identifierPrefix;
    var l = U0++;
    return t = "_" + t + "t_" + l.toString(32) + "_", e.autoName = t;
  }
  function ms(t) {
    if (t == null || typeof t == "string")
      return t;
    var e = null, l = uu;
    if (l !== null)
      for (var a = 0; a < l.length; a++) {
        var u = t[l[a]];
        if (u != null) {
          if (u === "none") return "none";
          e = e == null ? u : e + (" " + u);
        }
      }
    return e ?? t.default;
  }
  function hl(t, e) {
    return t = ms(t), e = ms(e), e == null ? t === "auto" ? null : t : e === "auto" ? null : e;
  }
  var Xn = typeof reportError == "function" ? reportError : function(t) {
    if (typeof window == "object" && typeof window.ErrorEvent == "function") {
      var e = new window.ErrorEvent("error", {
        bubbles: !0,
        cancelable: !0,
        message: typeof t == "object" && t !== null && typeof t.message == "string" ? String(t.message) : String(t),
        error: t
      });
      if (!window.dispatchEvent(e)) return;
    } else if (typeof process == "object" && typeof process.emit == "function") {
      process.emit("uncaughtException", t);
      return;
    }
    console.error(t);
  }, Ae = [], La = 0, Gf = 0;
  function Qn() {
    for (var t = La, e = Gf = La = 0; e < t; ) {
      var l = Ae[e];
      Ae[e++] = null;
      var a = Ae[e];
      Ae[e++] = null;
      var u = Ae[e];
      Ae[e++] = null;
      var n = Ae[e];
      if (Ae[e++] = null, a !== null && u !== null) {
        var i = a.pending;
        i === null ? u.next = u : (u.next = i.next, i.next = u), a.pending = u;
      }
      n !== 0 && hs(l, u, n);
    }
  }
  function Vn(t, e, l, a) {
    Ae[La++] = t, Ae[La++] = e, Ae[La++] = l, Ae[La++] = a, Gf |= a, t.lanes |= a, t = t.alternate, t !== null && (t.lanes |= a);
  }
  function Xf(t, e, l, a) {
    return Vn(t, e, l, a), Zn(t);
  }
  function fa(t, e) {
    return Vn(t, null, null, e), Zn(t);
  }
  function hs(t, e, l) {
    t.lanes |= l;
    var a = t.alternate;
    a !== null && (a.lanes |= l);
    for (var u = !1, n = t.return; n !== null; )
      n.childLanes |= l, a = n.alternate, a !== null && (a.childLanes |= l), n.tag === 22 && (t = n.stateNode, t === null || t._visibility & 1 || (u = !0)), t = n, n = n.return;
    return t.tag === 3 ? (n = t.stateNode, u && e !== null && (u = 31 - ge(l), t = n.hiddenUpdates, a = t[u], a === null ? t[u] = [e] : a.push(e), e.lane = l | 536870912), n) : null;
  }
  function Zn(t) {
    if (50 < ln)
      throw ln = 0, xi = null, Error(c(185));
    for (var e = t.return; e !== null; )
      t = e, e = t.return;
    return t.tag === 3 ? t.stateNode : null;
  }
  var Ga = {};
  function x0(t, e, l, a) {
    this.tag = t, this.key = l, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.refCleanup = this.ref = null, this.pendingProps = e, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = a, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
  }
  function oe(t, e, l, a) {
    return new x0(t, e, l, a);
  }
  function Qf(t) {
    return t = t.prototype, !(!t || !t.isReactComponent);
  }
  function vl(t, e) {
    var l = t.alternate;
    return l === null ? (l = oe(
      t.tag,
      e,
      t.key,
      t.mode
    ), l.elementType = t.elementType, l.type = t.type, l.stateNode = t.stateNode, l.alternate = t, t.alternate = l) : (l.pendingProps = e, l.type = t.type, l.flags = 0, l.subtreeFlags = 0, l.deletions = null), l.flags = t.flags & 1206910976, l.childLanes = t.childLanes, l.lanes = t.lanes, l.child = t.child, l.memoizedProps = t.memoizedProps, l.memoizedState = t.memoizedState, l.updateQueue = t.updateQueue, e = t.dependencies, l.dependencies = e === null ? null : { lanes: e.lanes, firstContext: e.firstContext }, l.sibling = t.sibling, l.index = t.index, l.ref = t.ref, l.refCleanup = t.refCleanup, l;
  }
  function vs(t, e) {
    t.flags &= 1206910978;
    var l = t.alternate;
    return l === null ? (t.childLanes = 0, t.lanes = e, t.child = null, t.subtreeFlags = 0, t.memoizedProps = null, t.memoizedState = null, t.updateQueue = null, t.dependencies = null, t.stateNode = null) : (t.childLanes = l.childLanes, t.lanes = l.lanes, t.child = l.child, t.subtreeFlags = 0, t.deletions = null, t.memoizedProps = l.memoizedProps, t.memoizedState = l.memoizedState, t.updateQueue = l.updateQueue, t.type = l.type, e = l.dependencies, t.dependencies = e === null ? null : {
      lanes: e.lanes,
      firstContext: e.firstContext
    }), t;
  }
  function wn(t, e, l, a, u, n) {
    var i = 0;
    if (a = t, typeof a == "function") Qf(a) && (i = 1);
    else if (typeof a == "string")
      i = fg(
        t,
        l,
        $e.current
      ) ? 26 : t === "html" || t === "head" || t === "body" ? 27 : 5;
    else
      t: switch (a) {
        case qe:
          return t = oe(31, l, e, u), t.elementType = qe, t.lanes = n, t;
        case ce:
          return ca(l.children, u, n, e);
        case ae:
          i = 8, u |= 24;
          break;
        case je:
          return t = oe(12, l, e, u | 2), t.elementType = je, t.lanes = n, t;
        case $:
          return t = oe(13, l, e, u), t.elementType = $, t.lanes = n, t;
        case F:
          return t = oe(19, l, e, u), t.elementType = F, t.lanes = n, t;
        case cl:
        case g:
          return t = u | 32, t = oe(30, l, e, t), t.elementType = g, t.lanes = n, t.stateNode = {
            autoName: null,
            paired: null,
            clones: null,
            ref: null
          }, t;
        default:
          if (typeof a == "object" && a !== null)
            switch (a.$$typeof) {
              case Ht:
                i = 10;
                break t;
              case Ke:
                i = 9;
                break t;
              case j:
                i = 11;
                break t;
              case pt:
                i = 14;
                break t;
              case yt:
                i = 16, a = null;
                break t;
            }
          i = 29, l = Error(
            c(130, t === null ? "null" : typeof t, "")
          ), a = null;
      }
    return e = oe(i, l, e, u), e.elementType = t, e.type = a, e.lanes = n, e;
  }
  function ca(t, e, l, a) {
    return t = oe(7, t, a, e), t.lanes = l, t;
  }
  function Vf(t, e, l) {
    return t = oe(6, t, null, e), t.lanes = l, t;
  }
  function ys(t) {
    var e = oe(18, null, null, 0);
    return e.stateNode = t, e;
  }
  function Zf(t, e, l) {
    return e = oe(
      4,
      t.children !== null ? t.children : [],
      t.key,
      e
    ), e.lanes = l, e.stateNode = {
      containerInfo: t.containerInfo,
      pendingChildren: null,
      implementation: t.implementation
    }, e;
  }
  var gs = /* @__PURE__ */ new WeakMap();
  function Ne(t, e) {
    if (typeof t == "object" && t !== null) {
      var l = gs.get(t);
      return l !== void 0 ? l : (e = {
        value: t,
        source: e,
        stack: oo(e)
      }, gs.set(t, e), e);
    }
    return {
      value: t,
      source: e,
      stack: oo(e)
    };
  }
  var Xa = [], Qa = 0, Kn = null, Bu = 0, Ce = [], De = 0, Ml = null, We = 1, ke = "";
  function yl(t, e) {
    Xa[Qa++] = Bu, Xa[Qa++] = Kn, Kn = t, Bu = e;
  }
  function Ss(t, e, l) {
    Ce[De++] = We, Ce[De++] = ke, Ce[De++] = Ml, Ml = t;
    var a = We;
    t = ke;
    var u = 32 - ge(a) - 1;
    a &= ~(1 << u), l += 1;
    var n = 32 - ge(e) + u;
    if (30 < n) {
      var i = u - u % 5;
      n = (a & (1 << i) - 1).toString(32), a >>= i, u -= i, We = 1 << 32 - ge(e) + u | l << u | a, ke = n + t;
    } else
      We = 1 << n | l << u | a, ke = t;
  }
  function Jn(t) {
    t.return !== null && (yl(t, 1), Ss(t, 1, 0));
  }
  function wf(t) {
    for (; t === Kn; )
      Kn = Xa[--Qa], Xa[Qa] = null, Bu = Xa[--Qa], Xa[Qa] = null;
    for (; t === Ml; )
      Ml = Ce[--De], Ce[De] = null, ke = Ce[--De], Ce[De] = null, We = Ce[--De], Ce[De] = null;
  }
  function Es(t, e) {
    Ce[De++] = We, Ce[De++] = ke, Ce[De++] = Ml, We = e.id, ke = e.overflow, Ml = t;
  }
  var Vt = null, Rt = null, lt = !1, Ul = null, Me = !1, Kf = Error(c(519));
  function xl(t) {
    var e = Error(
      c(
        418,
        1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? "text" : "HTML",
        ""
      )
    );
    throw ju(Ne(e, t)), Kf;
  }
  function bs(t) {
    var e = t.stateNode, l = t.type, a = t.memoizedProps;
    switch (e[Jt] = t, e[re] = a, l) {
      case "dialog":
        it("cancel", e), it("close", e);
        break;
      case "iframe":
      case "object":
      case "embed":
        it("load", e);
        break;
      case "video":
      case "audio":
        for (l = 0; l < un.length; l++)
          it(un[l], e);
        break;
      case "source":
        it("error", e);
        break;
      case "img":
      case "image":
      case "link":
        it("error", e), it("load", e);
        break;
      case "details":
        it("toggle", e);
        break;
      case "input":
        it("invalid", e), Uo(
          e,
          a.value,
          a.defaultValue,
          a.checked,
          a.defaultChecked,
          a.type,
          a.name,
          !0
        );
        break;
      case "select":
        it("invalid", e);
        break;
      case "textarea":
        it("invalid", e), Ho(e, a.value, a.defaultValue, a.children);
    }
    l = a.children, typeof l != "string" && typeof l != "number" && typeof l != "bigint" || e.textContent === "" + l || a.suppressHydrationWarning === !0 || Xm(e.textContent, l) ? (a.popover != null && (it("beforetoggle", e), it("toggle", e)), a.onScroll != null && it("scroll", e), a.onScrollEnd != null && it("scrollend", e), a.onClick != null && (e.onclick = Fe), e = !0) : e = !1, e || xl(t, !0);
  }
  function $n(t) {
    for (Vt = t.return; Vt; )
      switch (Vt.tag) {
        case 5:
        case 31:
        case 13:
          Me = !1;
          return;
        case 27:
        case 3:
          Me = !0;
          return;
        default:
          Vt = Vt.return;
      }
  }
  function Va(t) {
    if (t !== Vt) return !1;
    if (!lt) return $n(t), lt = !0, !1;
    var e = t.tag, l;
    if ((l = e !== 3 && e !== 27) && ((l = e === 5) && (l = t.type, l = !(l !== "form" && l !== "button") || pr(t.type, t.memoizedProps)), l = !l), l && Rt && xl(t), $n(t), e === 13) {
      if (t = t.memoizedState, t = t !== null ? t.dehydrated : null, !t) throw Error(c(317));
      Rt = ih(t);
    } else if (e === 31) {
      if (t = t.memoizedState, t = t !== null ? t.dehydrated : null, !t) throw Error(c(317));
      Rt = ih(t);
    } else
      e === 27 ? (e = Rt, Fl(t.type) ? (t = Mr, Mr = null, Rt = t) : Rt = e) : Rt = Vt ? xe(t.stateNode.nextSibling) : null;
    return !0;
  }
  function ra() {
    Rt = Vt = null, lt = !1;
  }
  function Jf() {
    var t = Ul;
    return t !== null && (me === null ? me = t : me.push.apply(
      me,
      t
    ), Ul = null), t;
  }
  function ju(t) {
    Ul === null ? Ul = [t] : Ul.push(t);
  }
  var $f = Je(null), oa = null, gl = null;
  function Hl(t, e, l) {
    _t($f, e._currentValue), e._currentValue = l;
  }
  function Sl(t) {
    t._currentValue = $f.current, Kt($f);
  }
  function Fn(t, e, l) {
    for (; t !== null; ) {
      var a = t.alternate;
      if ((t.childLanes & e) !== e ? (t.childLanes |= e, a !== null && (a.childLanes |= e)) : a !== null && (a.childLanes & e) !== e && (a.childLanes |= e), t === l) break;
      t = t.return;
    }
  }
  function Ff(t, e, l, a) {
    var u = t.child;
    for (u !== null && (u.return = t); u !== null; ) {
      var n = u.dependencies;
      if (n !== null) {
        var i = u.child;
        n = n.firstContext;
        t: for (; n !== null; ) {
          var r = n;
          n = u;
          for (var d = 0; d < e.length; d++)
            if (r.context === e[d]) {
              n.lanes |= l, r = n.alternate, r !== null && (r.lanes |= l), Fn(
                n.return,
                l,
                t
              ), a || (i = null);
              break t;
            }
          n = r.next;
        }
      } else if (u.tag === 18) {
        if (i = u.return, i === null) throw Error(c(341));
        i.lanes |= l, n = i.alternate, n !== null && (n.lanes |= l), Fn(i, l, t), i = null;
      } else
        u.tag === 13 && u.memoizedState !== null && u.memoizedState.dehydrated === null ? (u.lanes |= l, i = u.alternate, i !== null && (i.lanes |= l), Fn(
          u.return,
          l,
          t
        ), i = u.child, i = i !== null ? i.sibling : null) : i = u.child;
      if (i !== null) i.return = u;
      else
        for (i = u; i !== null; ) {
          if (i === t) {
            i = null;
            break;
          }
          if (u = i.sibling, u !== null) {
            u.return = i.return, i = u;
            break;
          }
          i = i.return;
        }
      u = i;
    }
  }
  function sa(t, e, l, a) {
    t = null;
    for (var u = e, n = !1; u !== null; ) {
      if (!n) {
        if ((u.flags & 524288) !== 0) n = !0;
        else if ((u.flags & 262144) !== 0) break;
      }
      if (u.tag === 10) {
        var i = u.alternate;
        if (i === null) throw Error(c(387));
        if (i = i.memoizedProps, i !== null) {
          var r = u.type;
          Ee(u.pendingProps.value, i.value) || (t !== null ? t.push(r) : t = [r]);
        }
      } else if (u === pn.current) {
        if (i = u.alternate, i === null) throw Error(c(387));
        i.memoizedState.memoizedState !== u.memoizedState.memoizedState && (t !== null ? t.push(hu) : t = [hu]);
      }
      u = u.return;
    }
    return t !== null && Ff(
      e,
      t,
      l,
      a
    ), e.flags |= 262144, t !== null;
  }
  function Wn(t) {
    for (t = t.firstContext; t !== null; ) {
      if (!Ee(
        t.context._currentValue,
        t.memoizedValue
      ))
        return !0;
      t = t.next;
    }
    return !1;
  }
  function da(t) {
    oa = t, gl = null, t = t.dependencies, t !== null && (t.firstContext = null);
  }
  function $t(t) {
    return Ts(oa, t);
  }
  function kn(t, e) {
    return oa === null && da(t), Ts(t, e);
  }
  function Ts(t, e) {
    var l = e._currentValue;
    if (e = { context: e, memoizedValue: l, next: null }, gl === null) {
      if (t === null) throw Error(c(308));
      gl = e, t.dependencies = { lanes: 0, firstContext: e }, t.flags |= 524288;
    } else gl = gl.next = e;
    return l;
  }
  var H0 = typeof AbortController < "u" ? AbortController : function() {
    var t = [], e = this.signal = {
      aborted: !1,
      addEventListener: function(l, a) {
        t.push(a);
      }
    };
    this.abort = function() {
      e.aborted = !0, t.forEach(function(l) {
        return l();
      });
    };
  }, B0 = f.unstable_scheduleCallback, j0 = f.unstable_NormalPriority, qt = {
    $$typeof: Ht,
    Consumer: null,
    Provider: null,
    _currentValue: null,
    _currentValue2: null,
    _threadCount: 0
  };
  function Wf() {
    return {
      controller: new H0(),
      data: /* @__PURE__ */ new Map(),
      refCount: 0
    };
  }
  function qu(t) {
    t.refCount--, t.refCount === 0 && B0(j0, function() {
      t.controller.abort();
    });
  }
  function ps(t, e) {
    if ((t.pendingLanes & 4194048) !== 0) {
      var l = t.transitionTypes;
      for (l === null && (l = t.transitionTypes = []), t = 0; t < e.length; t++) {
        var a = e[t];
        l.indexOf(a) === -1 && l.push(a);
      }
    }
  }
  var Yu = null;
  function q0(t) {
    var e = t.transitionTypes;
    return t.transitionTypes = null, e;
  }
  var Lu = null, kf = 0, ma = 0, Za = null;
  function Y0(t, e) {
    if (Lu === null) {
      var l = Lu = [];
      kf = 0, ma = mr(), Za = {
        status: "pending",
        value: void 0,
        then: function(a) {
          l.push(a);
        }
      };
    }
    return kf++, e.then(zs, zs), e;
  }
  function zs() {
    if (--kf === 0 && (Yu = null, Lu !== null)) {
      Za !== null && (Za.status = "fulfilled");
      var t = Lu;
      Lu = null, ma = 0, Za = null;
      for (var e = 0; e < t.length; e++) (0, t[e])();
    }
  }
  function L0(t, e) {
    var l = [], a = {
      status: "pending",
      value: null,
      reason: null,
      then: function(u) {
        l.push(u);
      }
    };
    return t.then(
      function() {
        a.status = "fulfilled", a.value = e;
        for (var u = 0; u < l.length; u++) (0, l[u])(e);
      },
      function(u) {
        for (a.status = "rejected", a.reason = u, u = 0; u < l.length; u++)
          (0, l[u])(void 0);
      }
    ), a;
  }
  var _s = V.S;
  V.S = function(t, e) {
    if (ym = ve(), typeof e == "object" && e !== null && typeof e.then == "function" && Y0(t, e), Yu !== null)
      for (var l = cu; l !== null; )
        ps(l, Yu), l = l.next;
    if (l = t.types, l !== null) {
      for (var a = cu; a !== null; )
        ps(a, l), a = a.next;
      if (ma !== 0) {
        a = Yu, a === null && (a = Yu = []);
        for (var u = 0; u < l.length; u++) {
          var n = l[u];
          a.indexOf(n) === -1 && a.push(n);
        }
      }
    }
    _s !== null && _s(t, e);
  };
  var ha = Je(null);
  function If() {
    var t = ha.current;
    return t !== null ? t : zt.pooledCache;
  }
  function In(t, e) {
    e === null ? _t(ha, ha.current) : _t(ha, e.pool);
  }
  function Rs() {
    var t = If();
    return t === null ? null : { parent: qt._currentValue, pool: t };
  }
  var wa = Error(c(460)), Pf = Error(c(474)), Pn = Error(c(542)), ti = { then: function() {
  } };
  function Os(t) {
    return t = t.status, t === "fulfilled" || t === "rejected";
  }
  function As(t, e, l) {
    switch (l = t[l], l === void 0 ? t.push(e) : l !== e && (e.then(Fe, Fe), e = l), e.status) {
      case "fulfilled":
        return e.value;
      case "rejected":
        throw t = e.reason, Cs(t), t === void 0 && !("reason" in e) ? Error(c(600)) : t;
      default:
        if (typeof e.status == "string") e.then(Fe, Fe);
        else {
          if (t = zt, t !== null && 100 < t.shellSuspendCounter)
            throw Error(c(482));
          t = e, t.status = "pending", t.then(
            function(a) {
              if (e.status === "pending") {
                var u = e;
                u.status = "fulfilled", u.value = a;
              }
            },
            function(a) {
              if (e.status === "pending") {
                var u = e;
                u.status = "rejected", u.reason = a;
              }
            }
          );
        }
        switch (e.status) {
          case "fulfilled":
            return e.value;
          case "rejected":
            throw t = e.reason, Cs(t), t;
        }
        throw ya = e, wa;
    }
  }
  function va(t) {
    try {
      var e = t._init;
      return e(t._payload);
    } catch (l) {
      throw l !== null && typeof l == "object" && typeof l.then == "function" ? (ya = l, wa) : l;
    }
  }
  var ya = null;
  function Ns() {
    if (ya === null) throw Error(c(459));
    var t = ya;
    return ya = null, t;
  }
  function Cs(t) {
    if (t === wa || t === Pn)
      throw Error(c(483));
  }
  var Ka = null, Gu = 0;
  function ei(t) {
    var e = Gu;
    return Gu += 1, Ka === null && (Ka = []), As(Ka, t, e);
  }
  function Bl(t, e) {
    e = e.props.ref, t.ref = e !== void 0 ? e : null;
  }
  function li(t, e) {
    throw e.$$typeof === ut ? Error(c(525)) : (t = Object.prototype.toString.call(e), Error(
      c(
        31,
        t === "[object Object]" ? "object with keys {" + Object.keys(e).join(", ") + "}" : t
      )
    ));
  }
  function Ds(t) {
    function e(E, v) {
      if (t) {
        var p = E.deletions;
        p === null ? (E.deletions = [v], E.flags |= 16) : p.push(v);
      }
    }
    function l(E, v) {
      if (!t) return null;
      for (; v !== null; )
        e(E, v), v = v.sibling;
      return null;
    }
    function a(E) {
      for (var v = /* @__PURE__ */ new Map(); E !== null; )
        E.key === null ? v.set(E.index, E) : v.set(E.key, E), E = E.sibling;
      return v;
    }
    function u(E, v) {
      return E = vl(E, v), E.index = 0, E.sibling = null, E;
    }
    function n(E, v, p) {
      return E.index = p, t ? (p = E.alternate, p !== null ? (p = p.index, p < v ? (E.flags |= 2, v) : p) : (E.flags |= 134217730, v)) : (E.flags |= 1048576, v);
    }
    function i(E) {
      return t && E.alternate === null && (E.flags |= 134217730), E;
    }
    function r(E, v, p, C) {
      return v === null || v.tag !== 6 ? (v = Vf(p, E.mode, C), v.return = E, v) : (v = u(v, p), v.return = E, v);
    }
    function d(E, v, p, C) {
      var Y = p.type;
      return Y === ce ? (E = R(
        E,
        v,
        p.props.children,
        C,
        p.key
      ), Bl(E, p), E) : v !== null && (v.elementType === Y || typeof Y == "object" && Y !== null && Y.$$typeof === yt && va(Y) === v.type) ? (v = u(v, p.props), Bl(v, p), v.return = E, v) : (v = wn(
        p.type,
        p.key,
        p.props,
        null,
        E.mode,
        C
      ), Bl(v, p), v.return = E, v);
    }
    function b(E, v, p, C) {
      return v === null || v.tag !== 4 || v.stateNode.containerInfo !== p.containerInfo || v.stateNode.implementation !== p.implementation ? (v = Zf(p, E.mode, C), v.return = E, v) : (v = u(v, p.children || []), v.return = E, v);
    }
    function R(E, v, p, C, Y) {
      return v === null || v.tag !== 7 ? (v = ca(
        p,
        E.mode,
        C,
        Y
      ), v.return = E, v) : (v = u(v, p), v.return = E, v);
    }
    function D(E, v, p) {
      if (typeof v == "string" && v !== "" || typeof v == "number" || typeof v == "bigint")
        return v = Vf(
          "" + v,
          E.mode,
          p
        ), v.return = E, v;
      if (typeof v == "object" && v !== null) {
        switch (v.$$typeof) {
          case te:
            return p = wn(
              v.type,
              v.key,
              v.props,
              null,
              E.mode,
              p
            ), Bl(p, v), p.return = E, p;
          case ee:
            return v = Zf(
              v,
              E.mode,
              p
            ), v.return = E, v;
          case yt:
            return v = va(v), D(E, v, p);
        }
        if (ht(v) || K(v))
          return v = ca(
            v,
            E.mode,
            p,
            null
          ), v.return = E, v;
        if (typeof v.then == "function")
          return D(E, ei(v), p);
        if (v.$$typeof === Ht)
          return D(
            E,
            kn(E, v),
            p
          );
        li(E, v);
      }
      return null;
    }
    function S(E, v, p, C) {
      var Y = v !== null ? v.key : null;
      if (typeof p == "string" && p !== "" || typeof p == "number" || typeof p == "bigint")
        return Y !== null ? null : r(E, v, "" + p, C);
      if (typeof p == "object" && p !== null) {
        switch (p.$$typeof) {
          case te:
            return p.key === Y ? d(E, v, p, C) : null;
          case ee:
            return p.key === Y ? b(E, v, p, C) : null;
          case yt:
            return p = va(p), S(E, v, p, C);
        }
        if (ht(p) || K(p))
          return Y !== null ? null : R(E, v, p, C, null);
        if (typeof p.then == "function")
          return S(
            E,
            v,
            ei(p),
            C
          );
        if (p.$$typeof === Ht)
          return S(
            E,
            v,
            kn(E, p),
            C
          );
        li(E, p);
      }
      return null;
    }
    function z(E, v, p, C, Y) {
      if (typeof C == "string" && C !== "" || typeof C == "number" || typeof C == "bigint")
        return E = E.get(p) || null, r(v, E, "" + C, Y);
      if (typeof C == "object" && C !== null) {
        switch (C.$$typeof) {
          case te:
            return E = E.get(
              C.key === null ? p : C.key
            ) || null, d(v, E, C, Y);
          case ee:
            return E = E.get(
              C.key === null ? p : C.key
            ) || null, b(v, E, C, Y);
          case yt:
            return C = va(C), z(
              E,
              v,
              p,
              C,
              Y
            );
        }
        if (ht(C) || K(C))
          return E = E.get(p) || null, R(v, E, C, Y, null);
        if (typeof C.then == "function")
          return z(
            E,
            v,
            p,
            ei(C),
            Y
          );
        if (C.$$typeof === Ht)
          return z(
            E,
            v,
            p,
            kn(v, C),
            Y
          );
        li(v, C);
      }
      return null;
    }
    function q(E, v, p, C) {
      for (var Y = null, ct = null, Z = v, J = v = 0, Gt = null; Z !== null && J < p.length; J++) {
        Z.index > J ? (Gt = Z, Z = null) : Gt = Z.sibling;
        var ot = S(
          E,
          Z,
          p[J],
          C
        );
        if (ot === null) {
          Z === null && (Z = Gt);
          break;
        }
        t && Z && ot.alternate === null && e(E, Z), v = n(ot, v, J), ct === null ? Y = ot : ct.sibling = ot, ct = ot, Z = Gt;
      }
      if (J === p.length)
        return l(E, Z), lt && yl(E, J), Y;
      if (Z === null) {
        for (; J < p.length; J++)
          Z = D(E, p[J], C), Z !== null && (v = n(
            Z,
            v,
            J
          ), ct === null ? Y = Z : ct.sibling = Z, ct = Z);
        return lt && yl(E, J), Y;
      }
      for (Z = a(Z); J < p.length; J++)
        Gt = z(
          Z,
          E,
          J,
          p[J],
          C
        ), Gt !== null && (t && (ot = Gt.alternate, ot !== null && Z.delete(ot.key === null ? J : ot.key)), v = n(
          Gt,
          v,
          J
        ), ct === null ? Y = Gt : ct.sibling = Gt, ct = Gt);
      return t && Z.forEach(function(ta) {
        return e(E, ta);
      }), lt && yl(E, J), Y;
    }
    function Q(E, v, p, C) {
      if (p == null) throw Error(c(151));
      for (var Y = null, ct = null, Z = v, J = v = 0, Gt = null, ot = p.next(); Z !== null && !ot.done; J++, ot = p.next()) {
        Z.index > J ? (Gt = Z, Z = null) : Gt = Z.sibling;
        var ta = S(E, Z, ot.value, C);
        if (ta === null) {
          Z === null && (Z = Gt);
          break;
        }
        t && Z && ta.alternate === null && e(E, Z), v = n(ta, v, J), ct === null ? Y = ta : ct.sibling = ta, ct = ta, Z = Gt;
      }
      if (ot.done)
        return l(E, Z), lt && yl(E, J), Y;
      if (Z === null) {
        for (; !ot.done; J++, ot = p.next())
          ot = D(E, ot.value, C), ot !== null && (v = n(ot, v, J), ct === null ? Y = ot : ct.sibling = ot, ct = ot);
        return lt && yl(E, J), Y;
      }
      for (Z = a(Z); !ot.done; J++, ot = p.next())
        ot = z(Z, E, J, ot.value, C), ot !== null && (t && (Gt = ot.alternate, Gt !== null && Z.delete(
          Gt.key === null ? J : Gt.key
        )), v = n(ot, v, J), ct === null ? Y = ot : ct.sibling = ot, ct = ot);
      return t && Z.forEach(function(Eg) {
        return e(E, Eg);
      }), lt && yl(E, J), Y;
    }
    function tt(E, v, p, C) {
      if (typeof p == "object" && p !== null && p.type === ce && p.key === null && p.props.ref === void 0 && (p = p.props.children), typeof p == "object" && p !== null) {
        switch (p.$$typeof) {
          case te:
            t: {
              for (var Y = p.key; v !== null; ) {
                if (v.key === Y) {
                  if (Y = p.type, Y === ce) {
                    if (v.tag === 7) {
                      l(
                        E,
                        v.sibling
                      ), C = u(
                        v,
                        p.props.children
                      ), Bl(C, p), C.return = E, E = C;
                      break t;
                    }
                  } else if (v.elementType === Y || typeof Y == "object" && Y !== null && Y.$$typeof === yt && va(Y) === v.type) {
                    l(
                      E,
                      v.sibling
                    ), C = u(v, p.props), Bl(C, p), C.return = E, E = C;
                    break t;
                  }
                  l(E, v);
                  break;
                } else e(E, v);
                v = v.sibling;
              }
              p.type === ce ? (C = ca(
                p.props.children,
                E.mode,
                C,
                p.key
              ), Bl(C, p), C.return = E, E = C) : (C = wn(
                p.type,
                p.key,
                p.props,
                null,
                E.mode,
                C
              ), Bl(C, p), C.return = E, E = C);
            }
            return i(E);
          case ee:
            t: {
              for (Y = p.key; v !== null; ) {
                if (v.key === Y)
                  if (v.tag === 4 && v.stateNode.containerInfo === p.containerInfo && v.stateNode.implementation === p.implementation) {
                    l(
                      E,
                      v.sibling
                    ), C = u(v, p.children || []), C.return = E, E = C;
                    break t;
                  } else {
                    l(E, v);
                    break;
                  }
                else e(E, v);
                v = v.sibling;
              }
              C = Zf(p, E.mode, C), C.return = E, E = C;
            }
            return i(E);
          case yt:
            return p = va(p), tt(
              E,
              v,
              p,
              C
            );
        }
        if (ht(p))
          return q(
            E,
            v,
            p,
            C
          );
        if (K(p)) {
          if (Y = K(p), typeof Y != "function") throw Error(c(150));
          return p = Y.call(p), Q(
            E,
            v,
            p,
            C
          );
        }
        if (typeof p.then == "function")
          return tt(
            E,
            v,
            ei(p),
            C
          );
        if (p.$$typeof === Ht)
          return tt(
            E,
            v,
            kn(E, p),
            C
          );
        li(E, p);
      }
      return typeof p == "string" && p !== "" || typeof p == "number" || typeof p == "bigint" ? (p = "" + p, v !== null && v.tag === 6 ? (l(E, v.sibling), C = u(v, p), C.return = E, E = C) : (l(E, v), C = Vf(p, E.mode, C), C.return = E, E = C), i(E)) : l(E, v);
    }
    return function(E, v, p, C) {
      try {
        Gu = 0;
        var Y = tt(
          E,
          v,
          p,
          C
        );
        return Ka = null, Y;
      } catch (Z) {
        if (Z === wa || Z === Pn) throw Z;
        var ct = oe(29, Z, null, E.mode);
        return ct.lanes = C, ct.return = E, ct;
      }
    };
  }
  var ga = Ds(!0), Ms = Ds(!1), jl = !1;
  function tc(t) {
    t.updateQueue = {
      baseState: t.memoizedState,
      firstBaseUpdate: null,
      lastBaseUpdate: null,
      shared: { pending: null, lanes: 0, hiddenCallbacks: null },
      callbacks: null
    };
  }
  function ec(t, e) {
    t = t.updateQueue, e.updateQueue === t && (e.updateQueue = {
      baseState: t.baseState,
      firstBaseUpdate: t.firstBaseUpdate,
      lastBaseUpdate: t.lastBaseUpdate,
      shared: t.shared,
      callbacks: null
    });
  }
  function ql(t) {
    return { lane: t, tag: 0, payload: null, callback: null, next: null };
  }
  function Yl(t, e, l) {
    var a = t.updateQueue;
    if (a === null) return null;
    if (a = a.shared, (vt & 2) !== 0) {
      var u = a.pending;
      return u === null ? e.next = e : (e.next = u.next, u.next = e), a.pending = e, e = Zn(t), hs(t, null, l), e;
    }
    return Vn(t, a, e, l), Zn(t);
  }
  function Xu(t, e, l) {
    if (e = e.updateQueue, e !== null && (e = e.shared, (l & 4194048) !== 0)) {
      var a = e.lanes;
      a &= t.pendingLanes, l |= a, e.lanes = l, So(t, l);
    }
  }
  function lc(t, e) {
    var l = t.updateQueue, a = t.alternate;
    if (a !== null && (a = a.updateQueue, l === a)) {
      var u = null, n = null;
      if (l = l.firstBaseUpdate, l !== null) {
        do {
          var i = {
            lane: l.lane,
            tag: l.tag,
            payload: l.payload,
            callback: null,
            next: null
          };
          n === null ? u = n = i : n = n.next = i, l = l.next;
        } while (l !== null);
        n === null ? u = n = e : n = n.next = e;
      } else u = n = e;
      l = {
        baseState: a.baseState,
        firstBaseUpdate: u,
        lastBaseUpdate: n,
        shared: a.shared,
        callbacks: a.callbacks
      }, t.updateQueue = l;
      return;
    }
    t = l.lastBaseUpdate, t === null ? l.firstBaseUpdate = e : t.next = e, l.lastBaseUpdate = e;
  }
  var ac = !1;
  function Qu() {
    if (ac) {
      var t = Za;
      if (t !== null) throw t;
    }
  }
  function Vu(t, e, l, a) {
    ac = !1;
    var u = t.updateQueue;
    jl = !1;
    var n = u.firstBaseUpdate, i = u.lastBaseUpdate, r = u.shared.pending;
    if (r !== null) {
      u.shared.pending = null;
      var d = r, b = d.next;
      d.next = null, i === null ? n = b : i.next = b, i = d;
      var R = t.alternate;
      R !== null && (R = R.updateQueue, r = R.lastBaseUpdate, r !== i && (r === null ? R.firstBaseUpdate = b : r.next = b, R.lastBaseUpdate = d));
    }
    if (n !== null) {
      var D = u.baseState;
      i = 0, R = b = d = null, r = n;
      do {
        var S = r.lane & -536870913, z = S !== r.lane;
        if (z ? (ft & S) === S : (a & S) === S) {
          S !== 0 && S === ma && (ac = !0), R !== null && (R = R.next = {
            lane: 0,
            tag: r.tag,
            payload: r.payload,
            callback: null,
            next: null
          });
          t: {
            var q = t, Q = r;
            S = e;
            var tt = l;
            switch (Q.tag) {
              case 1:
                if (q = Q.payload, typeof q == "function") {
                  D = q.call(tt, D, S);
                  break t;
                }
                D = q;
                break t;
              case 3:
                q.flags = q.flags & -65537 | 128;
              case 0:
                if (q = Q.payload, S = typeof q == "function" ? q.call(tt, D, S) : q, S == null) break t;
                D = W({}, D, S);
                break t;
              case 2:
                jl = !0;
            }
          }
          S = r.callback, S !== null && (t.flags |= 64, z && (t.flags |= 8192), z = u.callbacks, z === null ? u.callbacks = [S] : z.push(S));
        } else
          z = {
            lane: S,
            tag: r.tag,
            payload: r.payload,
            callback: r.callback,
            next: null
          }, R === null ? (b = R = z, d = D) : R = R.next = z, i |= S;
        if (r = r.next, r === null) {
          if (r = u.shared.pending, r === null)
            break;
          z = r, r = z.next, z.next = null, u.lastBaseUpdate = z, u.shared.pending = null;
        }
      } while (!0);
      R === null && (d = D), u.baseState = d, u.firstBaseUpdate = b, u.lastBaseUpdate = R, n === null && (u.shared.lanes = 0), wl |= i, t.lanes = i, t.memoizedState = D;
    }
  }
  function Us(t, e) {
    if (typeof t != "function")
      throw Error(c(191, t));
    t.call(e);
  }
  function xs(t, e) {
    var l = t.callbacks;
    if (l !== null)
      for (t.callbacks = null, t = 0; t < l.length; t++)
        Us(l[t], e);
  }
  var Ll = Je(null), ai = Je(0);
  function Hs(t, e) {
    t = zl, _t(ai, t), _t(Ll, e), zl = t | e.baseLanes;
  }
  function uc() {
    _t(ai, zl), _t(Ll, Ll.current);
  }
  function nc() {
    zl = ai.current, Kt(Ll), Kt(ai);
  }
  var Ft = Je(null), le = null;
  function Gl(t) {
    var e = t.alternate;
    _t(Wt, Wt.current & 1), _t(Ft, t), le === null && (e === null || Ll.current !== null || e.memoizedState !== null) && (le = t);
  }
  function ic(t) {
    _t(Wt, Wt.current), _t(Ft, t), le === null && (le = t);
  }
  function Bs(t) {
    t.tag === 22 ? (_t(Wt, Wt.current), _t(Ft, t), le === null && (le = t)) : Xl();
  }
  function Xl() {
    _t(Wt, Wt.current), _t(Ft, Ft.current);
  }
  function be(t) {
    Kt(Ft), le === t && (le = null), Kt(Wt);
  }
  var Wt = Je(0);
  function Zu(t, e) {
    _t(Ft, Ft.current), _t(Wt, e);
  }
  function fc(t) {
    Kt(Wt), Kt(Ft), le === t && (le = null);
  }
  function ui(t) {
    for (var e = t; e !== null; ) {
      if (e.tag === 13) {
        var l = e.memoizedState;
        if (l !== null && (l = l.dehydrated, l === null || Cr(l) || Dr(l)))
          return e;
      } else if (e.tag === 19 && e.memoizedProps.revealOrder !== "independent") {
        if ((e.flags & 128) !== 0) return e;
      } else if (e.child !== null) {
        e.child.return = e, e = e.child;
        continue;
      }
      if (e === t) break;
      for (; e.sibling === null; ) {
        if (e.return === null || e.return === t) return null;
        e = e.return;
      }
      e.sibling.return = e.return, e = e.sibling;
    }
    return null;
  }
  var El = 0, P = null, Tt = null, Yt = null, ni = !1, Ja = !1, Sa = !1, ii = 0, wu = 0, $a = null, G0 = 0;
  function Mt() {
    throw Error(c(321));
  }
  function cc(t, e) {
    if (e === null) return !1;
    for (var l = 0; l < e.length && l < t.length; l++)
      if (!Ee(t[l], e[l])) return !1;
    return !0;
  }
  function rc(t, e, l, a, u, n) {
    return El = n, P = e, e.memoizedState = null, e.updateQueue = null, e.lanes = 0, V.H = t === null || t.memoizedState === null ? Sd : Ed, Sa = !1, n = l(a, u), Sa = !1, Ja && (n = qs(
      e,
      l,
      a,
      u
    )), js(t), n;
  }
  function js(t) {
    V.H = mi;
    var e = Tt !== null && Tt.next !== null;
    if (El = 0, Yt = Tt = P = null, ni = !1, wu = 0, $a = null, e) throw Error(c(300));
    t === null || Lt || (t = t.dependencies, t !== null && Wn(t) && (Lt = !0));
  }
  function qs(t, e, l, a) {
    P = t;
    var u = 0;
    do {
      if (Ja && ($a = null), wu = 0, Ja = !1, 25 <= u) throw Error(c(301));
      if (u += 1, Yt = Tt = null, t.updateQueue != null) {
        var n = t.updateQueue;
        n.lastEffect = null, n.events = null, n.stores = null, n.memoCache != null && (n.memoCache.index = 0);
      }
      V.H = $0, n = e(l, a);
    } while (Ja);
    return n;
  }
  function X0() {
    var t = V.H, e = t.useState()[0];
    return e = typeof e.then == "function" ? Ku(e) : e, t = t.useState()[0], (Tt !== null ? Tt.memoizedState : null) !== t && (P.flags |= 1024), e;
  }
  function oc() {
    var t = ii !== 0;
    return ii = 0, t;
  }
  function sc(t, e, l) {
    e.updateQueue = t.updateQueue, e.flags &= -2053, t.lanes &= ~l;
  }
  function dc(t) {
    if (ni) {
      for (t = t.memoizedState; t !== null; ) {
        var e = t.queue;
        e !== null && (e.pending = null), t = t.next;
      }
      ni = !1;
    }
    El = 0, Yt = Tt = P = null, Ja = !1, wu = ii = 0, $a = null;
  }
  function ne() {
    var t = {
      memoizedState: null,
      baseState: null,
      baseQueue: null,
      queue: null,
      next: null
    };
    return Yt === null ? P.memoizedState = Yt = t : Yt = Yt.next = t, Yt;
  }
  function Bt() {
    if (Tt === null) {
      var t = P.alternate;
      t = t !== null ? t.memoizedState : null;
    } else t = Tt.next;
    var e = Yt === null ? P.memoizedState : Yt.next;
    if (e !== null)
      Yt = e, Tt = t;
    else {
      if (t === null)
        throw P.alternate === null ? Error(c(467)) : Error(c(310));
      Tt = t, t = {
        memoizedState: Tt.memoizedState,
        baseState: Tt.baseState,
        baseQueue: Tt.baseQueue,
        queue: Tt.queue,
        next: null
      }, Yt === null ? P.memoizedState = Yt = t : Yt = Yt.next = t;
    }
    return Yt;
  }
  function fi() {
    return { lastEffect: null, events: null, stores: null, memoCache: null };
  }
  function Ku(t) {
    var e = wu;
    return wu += 1, $a === null && ($a = []), t = As($a, t, e), e = P, (Yt === null ? e.memoizedState : Yt.next) === null && (e = e.alternate, V.H = e === null || e.memoizedState === null ? Sd : Ed), t;
  }
  function ci(t) {
    if (t !== null && typeof t == "object") {
      if (typeof t.then == "function") return Ku(t);
      if (t.$$typeof === H) return;
      if (t.$$typeof === Ht) return $t(t);
    }
    throw Error(c(438, String(t)));
  }
  function mc(t) {
    var e = null, l = P.updateQueue;
    if (l !== null && (e = l.memoCache), e == null) {
      var a = P.alternate;
      a !== null && (a = a.updateQueue, a !== null && (a = a.memoCache, a != null && (e = {
        data: a.data.map(function(u) {
          return u.slice();
        }),
        index: 0
      })));
    }
    if (e == null && (e = { data: [], index: 0 }), l === null && (l = fi(), P.updateQueue = l), l.memoCache = e, l = e.data[e.index], l === void 0)
      for (l = e.data[e.index] = Array(t), a = 0; a < t; a++)
        l[a] = ea;
    return e.index++, l;
  }
  function bl(t, e) {
    return typeof e == "function" ? e(t) : e;
  }
  function ri(t) {
    var e = Bt();
    return hc(e, Tt, t);
  }
  function hc(t, e, l) {
    var a = t.queue;
    if (a === null) throw Error(c(311));
    a.lastRenderedReducer = l;
    var u = t.baseQueue, n = a.pending;
    if (n !== null) {
      if (u !== null) {
        var i = u.next;
        u.next = n.next, n.next = i;
      }
      e.baseQueue = u = n, a.pending = null;
    }
    if (n = t.baseState, u === null) t.memoizedState = n;
    else {
      e = u.next;
      var r = i = null, d = null, b = e, R = !1;
      do {
        var D = b.lane & -536870913;
        if (D !== b.lane ? (ft & D) === D : (El & D) === D) {
          var S = b.revertLane;
          if (S === 0)
            d !== null && (d = d.next = {
              lane: 0,
              revertLane: 0,
              gesture: null,
              action: b.action,
              hasEagerState: b.hasEagerState,
              eagerState: b.eagerState,
              next: null
            }), D === ma && (R = !0);
          else if ((El & S) === S) {
            b = b.next, S === ma && (R = !0);
            continue;
          } else
            D = {
              lane: 0,
              revertLane: b.revertLane,
              gesture: null,
              action: b.action,
              hasEagerState: b.hasEagerState,
              eagerState: b.eagerState,
              next: null
            }, d === null ? (r = d = D, i = n) : d = d.next = D, P.lanes |= S, wl |= S;
          D = b.action, Sa && l(n, D), n = b.hasEagerState ? b.eagerState : l(n, D);
        } else
          S = {
            lane: D,
            revertLane: b.revertLane,
            gesture: b.gesture,
            action: b.action,
            hasEagerState: b.hasEagerState,
            eagerState: b.eagerState,
            next: null
          }, d === null ? (r = d = S, i = n) : d = d.next = S, P.lanes |= D, wl |= D;
        b = b.next;
      } while (b !== null && b !== e);
      if (d === null ? i = n : d.next = r, !Ee(n, t.memoizedState) && (Lt = !0, R && (l = Za, l !== null)))
        throw l;
      t.memoizedState = n, t.baseState = i, t.baseQueue = d, a.lastRenderedState = n;
    }
    return u === null && (a.lanes = 0), [t.memoizedState, a.dispatch];
  }
  function vc(t) {
    var e = Bt(), l = e.queue;
    if (l === null) throw Error(c(311));
    l.lastRenderedReducer = t;
    var a = l.dispatch, u = l.pending, n = e.memoizedState;
    if (u !== null) {
      l.pending = null;
      var i = u = u.next;
      do
        n = t(n, i.action), i = i.next;
      while (i !== u);
      Ee(n, e.memoizedState) || (Lt = !0), e.memoizedState = n, e.baseQueue === null && (e.baseState = n), l.lastRenderedState = n;
    }
    return [n, a];
  }
  function Ys(t, e, l) {
    var a = P, u = Bt(), n = lt;
    if (n) {
      if (l === void 0) throw Error(c(407));
      l = l();
    } else l = e();
    var i = !Ee(
      (Tt || u).memoizedState,
      l
    );
    if (i && (u.memoizedState = l, Lt = !0), u = u.queue, Sc(Xs.bind(null, a, u, t), [
      t
    ]), t = u.getSnapshot !== e || i || Yt !== null && (Yt.memoizedState.tag & 1) !== 0, Fa(
      t ? 9 : 8,
      { destroy: void 0 },
      Gs.bind(null, a, u, l, e),
      null
    ), t) {
      if (a.flags |= 2048, zt === null) throw Error(c(349));
      n || (El & 127) !== 0 || Ls(a, e, l);
    }
    return l;
  }
  function Ls(t, e, l) {
    t.flags |= 16384, t = { getSnapshot: e, value: l }, e = P.updateQueue, e === null ? (e = fi(), P.updateQueue = e, e.stores = [t]) : (l = e.stores, l === null ? e.stores = [t] : l.push(t));
  }
  function Gs(t, e, l, a) {
    e.value = l, e.getSnapshot = a, Qs(e) && Vs(t);
  }
  function Xs(t, e, l) {
    return l(function() {
      Qs(e) && Vs(t);
    });
  }
  function Qs(t) {
    var e = t.getSnapshot;
    t = t.value;
    try {
      var l = e();
      return !Ee(t, l);
    } catch {
      return !0;
    }
  }
  function Vs(t) {
    var e = fa(t, 2);
    e !== null && he(e, t, 2);
  }
  function yc(t) {
    var e = ne();
    if (typeof t == "function") {
      var l = t;
      if (t = l(), Sa) {
        Nl(!0);
        try {
          l();
        } finally {
          Nl(!1);
        }
      }
    }
    return e.memoizedState = e.baseState = t, e.queue = {
      pending: null,
      lanes: 0,
      dispatch: null,
      lastRenderedReducer: bl,
      lastRenderedState: t
    }, e;
  }
  function Zs(t, e, l, a) {
    return t.baseState = l, hc(
      t,
      Tt,
      typeof a == "function" ? a : bl
    );
  }
  function Q0(t, e, l, a, u) {
    if (di(t)) throw Error(c(485));
    if (t = e.action, t !== null) {
      var n = {
        payload: u,
        action: t,
        next: null,
        isTransition: !0,
        status: "pending",
        value: null,
        reason: null,
        listeners: [],
        then: function(i) {
          n.listeners.push(i);
        }
      };
      V.T !== null ? l(!0) : n.isTransition = !1, a(n), l = e.pending, l === null ? (n.next = e.pending = n, ws(e, n)) : (n.next = l.next, e.pending = l.next = n);
    }
  }
  function ws(t, e) {
    var l = e.action, a = e.payload, u = t.state;
    if (e.isTransition) {
      var n = V.T, i = {};
      i.types = n !== null ? n.types : null, V.T = i;
      try {
        var r = l(u, a), d = V.S;
        d !== null && d(i, r), Ks(t, e, r);
      } catch (b) {
        gc(t, e, b);
      } finally {
        n !== null && i.types !== null && (n.types = i.types), V.T = n;
      }
    } else
      try {
        n = l(u, a), Ks(t, e, n);
      } catch (b) {
        gc(t, e, b);
      }
  }
  function Ks(t, e, l) {
    l !== null && typeof l == "object" && typeof l.then == "function" ? l.then(
      function(a) {
        Js(t, e, a);
      },
      function(a) {
        return gc(t, e, a);
      }
    ) : Js(t, e, l);
  }
  function Js(t, e, l) {
    e.status = "fulfilled", e.value = l, $s(e), t.state = l, e = t.pending, e !== null && (l = e.next, l === e ? t.pending = null : (l = l.next, e.next = l, ws(t, l)));
  }
  function gc(t, e, l) {
    var a = t.pending;
    if (t.pending = null, a !== null) {
      a = a.next;
      do
        e.status = "rejected", e.reason = l, $s(e), e = e.next;
      while (e !== a);
    }
    t.action = null;
  }
  function $s(t) {
    t = t.listeners;
    for (var e = 0; e < t.length; e++) (0, t[e])();
  }
  function Fs(t, e) {
    return e;
  }
  function Ws(t, e) {
    if (lt) {
      var l = zt.formState;
      if (l !== null) {
        t: {
          var a = P;
          if (lt) {
            if (Rt) {
              e: {
                for (var u = Rt, n = Me; u.nodeType !== 8; ) {
                  if (!n) {
                    u = null;
                    break e;
                  }
                  if (u = xe(
                    u.nextSibling
                  ), u === null) {
                    u = null;
                    break e;
                  }
                }
                n = u.data, u = n === "F!" || n === "F" ? u : null;
              }
              if (u) {
                Rt = xe(
                  u.nextSibling
                ), a = u.data === "F!";
                break t;
              }
            }
            xl(a);
          }
          a = !1;
        }
        a && (e = l[0]);
      }
    }
    return l = ne(), l.memoizedState = l.baseState = e, a = {
      pending: null,
      lanes: 0,
      dispatch: null,
      lastRenderedReducer: Fs,
      lastRenderedState: e
    }, l.queue = a, l = vd.bind(
      null,
      P,
      a
    ), a.dispatch = l, a = yc(!1), n = zc.bind(
      null,
      P,
      !1,
      a.queue
    ), a = ne(), u = {
      state: e,
      dispatch: null,
      action: t,
      pending: null
    }, a.queue = u, l = Q0.bind(
      null,
      P,
      u,
      n,
      l
    ), u.dispatch = l, a.memoizedState = t, [e, l, !1];
  }
  function ks(t) {
    var e = Bt();
    return Is(e, Tt, t);
  }
  function Is(t, e, l) {
    if (e = hc(
      t,
      e,
      Fs
    )[0], t = ri(bl)[0], typeof e == "object" && e !== null && typeof e.then == "function")
      try {
        var a = Ku(e);
      } catch (i) {
        throw i === wa ? Pn : i;
      }
    else a = e;
    e = Bt();
    var u = e.queue, n = u.dispatch;
    return l !== e.memoizedState && (P.flags |= 2048, Fa(
      9,
      { destroy: void 0 },
      V0.bind(null, u, l),
      null
    )), [a, n, t];
  }
  function V0(t, e) {
    t.action = e;
  }
  function Ps(t) {
    var e = Bt(), l = Tt;
    if (l !== null)
      return Is(e, l, t);
    Bt(), e = e.memoizedState, l = Bt();
    var a = l.queue.dispatch;
    return l.memoizedState = t, [e, a, !1];
  }
  function Fa(t, e, l, a) {
    return t = { tag: t, create: l, deps: a, inst: e, next: null }, e = P.updateQueue, e === null && (e = fi(), P.updateQueue = e), l = e.lastEffect, l === null ? e.lastEffect = t.next = t : (a = l.next, l.next = t, t.next = a, e.lastEffect = t), t;
  }
  function td() {
    return Bt().memoizedState;
  }
  function oi(t, e, l, a) {
    var u = ne();
    P.flags |= t, u.memoizedState = Fa(
      1 | e,
      { destroy: void 0 },
      l,
      a === void 0 ? null : a
    );
  }
  function si(t, e, l, a) {
    var u = Bt();
    a = a === void 0 ? null : a;
    var n = u.memoizedState.inst;
    Tt !== null && a !== null && cc(a, Tt.memoizedState.deps) ? u.memoizedState = Fa(e, n, l, a) : (P.flags |= t, u.memoizedState = Fa(
      1 | e,
      n,
      l,
      a
    ));
  }
  function ed(t, e) {
    oi(8390656, 8, t, e);
  }
  function Sc(t, e) {
    si(2048, 8, t, e);
  }
  function Z0(t) {
    P.flags |= 4;
    var e = P.updateQueue;
    if (e === null)
      e = fi(), P.updateQueue = e, e.events = [t];
    else {
      var l = e.events;
      l === null ? e.events = [t] : l.push(t);
    }
  }
  function ld(t) {
    var e = Bt().memoizedState;
    return Z0({ ref: e, nextImpl: t }), function() {
      if ((vt & 2) !== 0) throw Error(c(440));
      return e.impl.apply(void 0, arguments);
    };
  }
  function ad(t, e) {
    return si(4, 2, t, e);
  }
  function ud(t, e) {
    return si(4, 4, t, e);
  }
  function nd(t, e) {
    if (typeof e == "function") {
      t = t();
      var l = e(t);
      return function() {
        typeof l == "function" ? l() : e(null);
      };
    }
    if (e != null)
      return t = t(), e.current = t, function() {
        e.current = null;
      };
  }
  function id(t, e, l) {
    l = l != null ? l.concat([t]) : null, si(4, 4, nd.bind(null, e, t), l);
  }
  function Ec() {
  }
  function fd(t, e) {
    var l = Bt();
    e = e === void 0 ? null : e;
    var a = l.memoizedState;
    return e !== null && cc(e, a[1]) ? a[0] : (l.memoizedState = [t, e], t);
  }
  function cd(t, e) {
    var l = Bt();
    e = e === void 0 ? null : e;
    var a = l.memoizedState;
    if (e !== null && cc(e, a[1]))
      return a[0];
    if (a = t(), Sa) {
      Nl(!0);
      try {
        t();
      } finally {
        Nl(!1);
      }
    }
    return l.memoizedState = [a, e], a;
  }
  function bc(t, e, l) {
    return l === void 0 || (El & 1073741824) !== 0 && (ft & 261930) === 0 ? t.memoizedState = e : (t.memoizedState = l, t = Sm(), P.lanes |= t, wl |= t, l);
  }
  function rd(t, e, l, a) {
    return Ee(l, e) ? l : Ll.current !== null ? (t = bc(t, l, a), Ee(t, e) || (Lt = !0), t) : (El & 106) === 0 || (El & 1073741824) !== 0 && (ft & 261930) === 0 ? (Lt = !0, t.memoizedState = l) : (t = Sm(), P.lanes |= t, wl |= t, e);
  }
  function od(t, e, l, a, u) {
    var n = k.p;
    k.p = n !== 0 && 8 > n ? n : 8;
    var i = V.T, r = {};
    r.types = i !== null ? i.types : null, V.T = r, zc(t, !1, e, l);
    try {
      var d = u(), b = V.S;
      if (b !== null && b(r, d), d !== null && typeof d == "object" && typeof d.then == "function") {
        var R = L0(
          d,
          a
        );
        Ju(
          t,
          e,
          R,
          _e(t)
        );
      } else
        Ju(
          t,
          e,
          a,
          _e(t)
        );
    } catch (D) {
      Ju(
        t,
        e,
        { then: function() {
        }, status: "rejected", reason: D },
        _e()
      );
    } finally {
      k.p = n, i !== null && r.types !== null && (i.types = r.types), V.T = i;
    }
  }
  function w0() {
  }
  function Tc(t, e, l, a) {
    if (t.tag !== 5) throw Error(c(476));
    var u = sd(t).queue;
    od(
      t,
      u,
      e,
      rl,
      l === null ? w0 : function() {
        return dd(t), l(a);
      }
    );
  }
  function sd(t) {
    var e = t.memoizedState;
    if (e !== null) return e;
    e = {
      memoizedState: rl,
      baseState: rl,
      baseQueue: null,
      queue: {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: bl,
        lastRenderedState: rl
      },
      next: null
    };
    var l = {};
    return e.next = {
      memoizedState: l,
      baseState: l,
      baseQueue: null,
      queue: {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: bl,
        lastRenderedState: l
      },
      next: null
    }, t.memoizedState = e, t = t.alternate, t !== null && (t.memoizedState = e), e;
  }
  function dd(t) {
    var e = sd(t);
    e.next === null && (e = t.alternate.memoizedState), Ju(
      t,
      e.next.queue,
      {},
      _e()
    );
  }
  function pc() {
    return $t(hu);
  }
  function md() {
    return Bt().memoizedState;
  }
  function hd() {
    return Bt().memoizedState;
  }
  function K0(t) {
    for (var e = t.return; e !== null; ) {
      switch (e.tag) {
        case 24:
        case 3:
          var l = _e();
          t = ql(l);
          var a = Yl(e, t, l);
          a !== null && (he(a, e, l), Xu(a, e, l)), e = { cache: Wf() }, t.payload = e;
          return;
      }
      e = e.return;
    }
  }
  function J0(t, e, l) {
    var a = _e();
    l = {
      lane: a,
      revertLane: 0,
      gesture: null,
      action: l,
      hasEagerState: !1,
      eagerState: null,
      next: null
    }, di(t) ? yd(e, l) : (l = Xf(t, e, l, a), l !== null && (he(l, t, a), gd(l, e, a)));
  }
  function vd(t, e, l) {
    var a = _e();
    Ju(t, e, l, a);
  }
  function Ju(t, e, l, a) {
    var u = {
      lane: a,
      revertLane: 0,
      gesture: null,
      action: l,
      hasEagerState: !1,
      eagerState: null,
      next: null
    };
    if (di(t)) yd(e, u);
    else {
      var n = t.alternate;
      if (t.lanes === 0 && (n === null || n.lanes === 0) && (n = e.lastRenderedReducer, n !== null))
        try {
          var i = e.lastRenderedState, r = n(i, l);
          if (u.hasEagerState = !0, u.eagerState = r, Ee(r, i))
            return Vn(t, e, u, 0), zt === null && Qn(), !1;
        } catch {
        }
      if (l = Xf(t, e, u, a), l !== null)
        return he(l, t, a), gd(l, e, a), !0;
    }
    return !1;
  }
  function zc(t, e, l, a) {
    if (a = {
      lane: 2,
      revertLane: mr(),
      gesture: null,
      action: a,
      hasEagerState: !1,
      eagerState: null,
      next: null
    }, di(t)) {
      if (e) throw Error(c(479));
    } else
      e = Xf(
        t,
        l,
        a,
        2
      ), e !== null && he(e, t, 2);
  }
  function di(t) {
    var e = t.alternate;
    return t === P || e !== null && e === P;
  }
  function yd(t, e) {
    Ja = ni = !0;
    var l = t.pending;
    l === null ? e.next = e : (e.next = l.next, l.next = e), t.pending = e;
  }
  function gd(t, e, l) {
    if ((l & 4194048) !== 0) {
      var a = e.lanes;
      a &= t.pendingLanes, l |= a, e.lanes = l, So(t, l);
    }
  }
  var mi = {
    readContext: $t,
    use: ci,
    useCallback: Mt,
    useContext: Mt,
    useEffect: Mt,
    useImperativeHandle: Mt,
    useLayoutEffect: Mt,
    useInsertionEffect: Mt,
    useMemo: Mt,
    useReducer: Mt,
    useRef: Mt,
    useState: Mt,
    useDebugValue: Mt,
    useDeferredValue: Mt,
    useTransition: Mt,
    useSyncExternalStore: Mt,
    useId: Mt,
    useHostTransitionStatus: Mt,
    useFormState: Mt,
    useActionState: Mt,
    useOptimistic: Mt,
    useMemoCache: Mt,
    useCacheRefresh: Mt,
    useEffectEvent: Mt
  }, Sd = {
    readContext: $t,
    use: ci,
    useCallback: function(t, e) {
      return ne().memoizedState = [
        t,
        e === void 0 ? null : e
      ], t;
    },
    useContext: $t,
    useEffect: ed,
    useImperativeHandle: function(t, e, l) {
      l = l != null ? l.concat([t]) : null, oi(
        4194308,
        4,
        nd.bind(null, e, t),
        l
      );
    },
    useLayoutEffect: function(t, e) {
      return oi(4194308, 4, t, e);
    },
    useInsertionEffect: function(t, e) {
      oi(4, 2, t, e);
    },
    useMemo: function(t, e) {
      var l = ne();
      e = e === void 0 ? null : e;
      var a = t();
      if (Sa) {
        Nl(!0);
        try {
          t();
        } finally {
          Nl(!1);
        }
      }
      return l.memoizedState = [a, e], a;
    },
    useReducer: function(t, e, l) {
      var a = ne();
      if (l !== void 0) {
        var u = l(e);
        if (Sa) {
          Nl(!0);
          try {
            l(e);
          } finally {
            Nl(!1);
          }
        }
      } else u = e;
      return a.memoizedState = a.baseState = u, t = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: t,
        lastRenderedState: u
      }, a.queue = t, t = t.dispatch = J0.bind(
        null,
        P,
        t
      ), [a.memoizedState, t];
    },
    useRef: function(t) {
      var e = ne();
      return t = { current: t }, e.memoizedState = t;
    },
    useState: function(t) {
      t = yc(t);
      var e = t.queue, l = vd.bind(null, P, e);
      return e.dispatch = l, [t.memoizedState, l];
    },
    useDebugValue: Ec,
    useDeferredValue: function(t, e) {
      var l = ne();
      return bc(l, t, e);
    },
    useTransition: function() {
      var t = yc(!1);
      return t = od.bind(
        null,
        P,
        t.queue,
        !0,
        !1
      ), ne().memoizedState = t, [!1, t];
    },
    useSyncExternalStore: function(t, e, l) {
      var a = P, u = ne();
      if (lt) {
        if (l === void 0)
          throw Error(c(407));
        l = l();
      } else {
        if (l = e(), zt === null)
          throw Error(c(349));
        (ft & 127) !== 0 || Ls(a, e, l);
      }
      u.memoizedState = l;
      var n = { value: l, getSnapshot: e };
      return u.queue = n, ed(Xs.bind(null, a, n, t), [
        t
      ]), a.flags |= 2048, Fa(
        9,
        { destroy: void 0 },
        Gs.bind(
          null,
          a,
          n,
          l,
          e
        ),
        null
      ), l;
    },
    useId: function() {
      var t = ne(), e = zt.identifierPrefix;
      if (lt) {
        var l = ke, a = We;
        l = (a & ~(1 << 32 - ge(a) - 1)).toString(32) + l, e = "_" + e + "R_" + l, l = ii++, 0 < l && (e += "H" + l.toString(32)), e += "_";
      } else
        l = G0++, e = "_" + e + "r_" + l.toString(32) + "_";
      return t.memoizedState = e;
    },
    useHostTransitionStatus: pc,
    useFormState: Ws,
    useActionState: Ws,
    useOptimistic: function(t) {
      var e = ne();
      e.memoizedState = e.baseState = t;
      var l = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: null,
        lastRenderedState: null
      };
      return e.queue = l, e = zc.bind(
        null,
        P,
        !0,
        l
      ), l.dispatch = e, [t, e];
    },
    useMemoCache: mc,
    useCacheRefresh: function() {
      return ne().memoizedState = K0.bind(
        null,
        P
      );
    },
    useEffectEvent: function(t) {
      var e = ne(), l = { impl: t };
      return e.memoizedState = l, function() {
        if ((vt & 2) !== 0)
          throw Error(c(440));
        return l.impl.apply(void 0, arguments);
      };
    }
  }, Ed = {
    readContext: $t,
    use: ci,
    useCallback: fd,
    useContext: $t,
    useEffect: Sc,
    useImperativeHandle: id,
    useInsertionEffect: ad,
    useLayoutEffect: ud,
    useMemo: cd,
    useReducer: ri,
    useRef: td,
    useState: function() {
      return ri(bl);
    },
    useDebugValue: Ec,
    useDeferredValue: function(t, e) {
      var l = Bt();
      return rd(
        l,
        Tt.memoizedState,
        t,
        e
      );
    },
    useTransition: function() {
      var t = ri(bl)[0], e = Bt().memoizedState;
      return [
        typeof t == "boolean" ? t : Ku(t),
        e
      ];
    },
    useSyncExternalStore: Ys,
    useId: md,
    useHostTransitionStatus: pc,
    useFormState: ks,
    useActionState: ks,
    useOptimistic: function(t, e) {
      var l = Bt();
      return Zs(l, Tt, t, e);
    },
    useMemoCache: mc,
    useCacheRefresh: hd,
    useEffectEvent: ld
  }, $0 = {
    readContext: $t,
    use: ci,
    useCallback: fd,
    useContext: $t,
    useEffect: Sc,
    useImperativeHandle: id,
    useInsertionEffect: ad,
    useLayoutEffect: ud,
    useMemo: cd,
    useReducer: vc,
    useRef: td,
    useState: function() {
      return vc(bl);
    },
    useDebugValue: Ec,
    useDeferredValue: function(t, e) {
      var l = Bt();
      return Tt === null ? bc(l, t, e) : rd(
        l,
        Tt.memoizedState,
        t,
        e
      );
    },
    useTransition: function() {
      var t = vc(bl)[0], e = Bt().memoizedState;
      return [
        typeof t == "boolean" ? t : Ku(t),
        e
      ];
    },
    useSyncExternalStore: Ys,
    useId: md,
    useHostTransitionStatus: pc,
    useFormState: Ps,
    useActionState: Ps,
    useOptimistic: function(t, e) {
      var l = Bt();
      return Tt !== null ? Zs(l, Tt, t, e) : (l.baseState = t, [t, l.queue.dispatch]);
    },
    useMemoCache: mc,
    useCacheRefresh: hd,
    useEffectEvent: ld
  };
  function _c(t, e, l, a) {
    e = t.memoizedState, l = l(a, e), l = l == null ? e : W({}, e, l), t.memoizedState = l, t.lanes === 0 && (t.updateQueue.baseState = l);
  }
  var Rc = {
    enqueueSetState: function(t, e, l) {
      t = t._reactInternals;
      var a = _e(), u = ql(a);
      u.payload = e, l != null && (u.callback = l), e = Yl(t, u, a), e !== null && (he(e, t, a), Xu(e, t, a));
    },
    enqueueReplaceState: function(t, e, l) {
      t = t._reactInternals;
      var a = _e(), u = ql(a);
      u.tag = 1, u.payload = e, l != null && (u.callback = l), e = Yl(t, u, a), e !== null && (he(e, t, a), Xu(e, t, a));
    },
    enqueueForceUpdate: function(t, e) {
      t = t._reactInternals;
      var l = _e(), a = ql(l);
      a.tag = 2, e != null && (a.callback = e), e = Yl(t, a, l), e !== null && (he(e, t, l), Xu(e, t, l));
    }
  };
  function bd(t, e, l, a, u, n, i) {
    return t = t.stateNode, typeof t.shouldComponentUpdate == "function" ? t.shouldComponentUpdate(a, n, i) : e.prototype && e.prototype.isPureReactComponent ? !xu(l, a) || !xu(u, n) : !0;
  }
  function Td(t, e, l, a) {
    t = e.state, typeof e.componentWillReceiveProps == "function" && e.componentWillReceiveProps(l, a), typeof e.UNSAFE_componentWillReceiveProps == "function" && e.UNSAFE_componentWillReceiveProps(l, a), e.state !== t && Rc.enqueueReplaceState(e, e.state, null);
  }
  function Ea(t, e) {
    var l = e;
    if ("ref" in e) {
      l = {};
      for (var a in e)
        a !== "ref" && (l[a] = e[a]);
    }
    if (t = t.defaultProps) {
      l === e && (l = W({}, l));
      for (var u in t)
        l[u] === void 0 && (l[u] = t[u]);
    }
    return l;
  }
  function pd(t) {
    Xn(t);
  }
  function zd(t) {
    console.error(t);
  }
  function _d(t) {
    Xn(t);
  }
  function hi(t, e) {
    try {
      var l = t.onUncaughtError;
      l(e.value, { componentStack: e.stack });
    } catch (a) {
      setTimeout(function() {
        throw a;
      });
    }
  }
  function Rd(t, e, l) {
    try {
      var a = t.onCaughtError;
      a(l.value, {
        componentStack: l.stack,
        errorBoundary: e.tag === 1 ? e.stateNode : null
      });
    } catch (u) {
      setTimeout(function() {
        throw u;
      });
    }
  }
  function Oc(t, e, l) {
    return l = ql(l), l.tag = 3, l.payload = { element: null }, l.callback = function() {
      hi(t, e);
    }, l;
  }
  function Od(t) {
    return t = ql(t), t.tag = 3, t;
  }
  function Ad(t, e, l, a) {
    var u = l.type.getDerivedStateFromError;
    if (typeof u == "function") {
      var n = a.value;
      t.payload = function() {
        return u(n);
      }, t.callback = function() {
        Rd(e, l, a);
      };
    }
    var i = l.stateNode;
    i !== null && typeof i.componentDidCatch == "function" && (t.callback = function() {
      Rd(e, l, a), typeof u != "function" && (Kl === null ? Kl = /* @__PURE__ */ new Set([this]) : Kl.add(this));
      var r = a.stack;
      this.componentDidCatch(a.value, {
        componentStack: r !== null ? r : ""
      });
    });
  }
  function F0(t, e, l, a, u) {
    if (l.flags |= 32768, a !== null && typeof a == "object" && typeof a.then == "function") {
      if (e = l.alternate, e !== null && sa(
        e,
        l,
        u,
        !0
      ), l = Ft.current, l !== null) {
        switch (l.tag) {
          case 31:
          case 13:
          case 19:
            return le === null ? Bi() : l.alternate === null && Ut === 0 && (Ut = 3), l.flags &= -257, l.flags |= 65536, l.lanes = u, a === ti ? l.flags |= 16384 : (e = l.updateQueue, e === null ? l.updateQueue = /* @__PURE__ */ new Set([a]) : e.add(a), or(t, a, u)), !1;
          case 22:
            return l.flags |= 65536, a === ti ? l.flags |= 16384 : (e = l.updateQueue, e === null ? (e = {
              transitions: null,
              markerInstances: null,
              retryQueue: /* @__PURE__ */ new Set([a])
            }, l.updateQueue = e) : (l = e.retryQueue, l === null ? e.retryQueue = /* @__PURE__ */ new Set([a]) : l.add(a)), or(t, a, u)), !1;
        }
        throw Error(c(435, l.tag));
      }
      return or(t, a, u), Bi(), !1;
    }
    if (lt)
      return e = Ft.current, e !== null ? ((e.flags & 65536) === 0 && (e.flags |= 256), e.flags |= 65536, e.lanes = u, a !== Kf && (t = Error(c(422), { cause: a }), ju(Ne(t, l)))) : (a !== Kf && (e = Error(c(423), {
        cause: a
      }), ju(
        Ne(e, l)
      )), t = t.current.alternate, t.flags |= 65536, u &= -u, t.lanes |= u, a = Ne(a, l), u = Oc(
        t.stateNode,
        a,
        u
      ), lc(t, u), Ut !== 4 && (Ut = 2)), !1;
    var n = Error(c(520), { cause: a });
    if (n = Ne(n, l), en === null ? en = [n] : en.push(n), Ut !== 4 && (Ut = 2), e === null) return !0;
    a = Ne(a, l), l = e;
    do {
      switch (l.tag) {
        case 3:
          return l.flags |= 65536, t = u & -u, l.lanes |= t, t = Oc(l.stateNode, a, t), lc(l, t), !1;
        case 1:
          if (e = l.type, n = l.stateNode, (l.flags & 128) === 0 && (typeof e.getDerivedStateFromError == "function" || n !== null && typeof n.componentDidCatch == "function" && (Kl === null || !Kl.has(n))))
            return l.flags |= 65536, u &= -u, l.lanes |= u, u = Od(u), Ad(
              u,
              t,
              l,
              a
            ), lc(l, u), !1;
          break;
        case 22:
          if (l.memoizedState !== null)
            return l.flags |= 65536, !1;
      }
      l = l.return;
    } while (l !== null);
    return !1;
  }
  var Ac = Error(c(461)), Lt = !1;
  function Xt(t, e, l, a) {
    e.child = t === null ? Ms(e, null, l, a) : ga(
      e,
      t.child,
      l,
      a
    );
  }
  function Nd(t, e, l, a, u) {
    l = l.render;
    var n = e.ref;
    if ("ref" in a) {
      var i = {};
      for (var r in a)
        r !== "ref" && (i[r] = a[r]);
    } else i = a;
    return da(e), a = rc(
      t,
      e,
      l,
      i,
      n,
      u
    ), r = oc(), t !== null && !Lt ? (sc(t, e, u), Tl(t, e, u)) : (lt && r && Jn(e), e.flags |= 1, Xt(t, e, a, u), e.child);
  }
  function Cd(t, e, l, a, u) {
    if (t === null) {
      var n = l.type;
      return typeof n == "function" && !Qf(n) && n.defaultProps === void 0 && l.compare === null ? (e.tag = 15, e.type = n, Dd(
        t,
        e,
        n,
        a,
        u
      )) : (t = wn(
        l.type,
        null,
        a,
        e,
        e.mode,
        u
      ), t.ref = e.ref, t.return = e, e.child = t);
    }
    if (n = t.child, !Bc(t, u)) {
      var i = n.memoizedProps;
      if (l = l.compare, l = l !== null ? l : xu, l(i, a) && t.ref === e.ref)
        return Tl(t, e, u);
    }
    return e.flags |= 1, t = vl(n, a), t.ref = e.ref, t.return = e, e.child = t;
  }
  function Dd(t, e, l, a, u) {
    if (t !== null) {
      var n = t.memoizedProps;
      if (xu(n, a) && t.ref === e.ref)
        if (Lt = !1, e.pendingProps = a = n, Bc(t, u))
          (t.flags & 131072) !== 0 && (Lt = !0);
        else
          return e.lanes = t.lanes, Tl(t, e, u);
    }
    return Nc(
      t,
      e,
      l,
      a,
      u
    );
  }
  function Md(t, e, l, a) {
    var u = a.children, n = t !== null ? t.memoizedState : null;
    if (t === null && e.stateNode === null && (e.stateNode = {
      _visibility: 1,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    }), a.mode === "hidden") {
      if ((e.flags & 128) !== 0) {
        if (n = n !== null ? n.baseLanes | l : l, t !== null) {
          for (a = e.child = t.child, u = 0; a !== null; )
            u = u | a.lanes | a.childLanes, a = a.sibling;
          a = u & ~n;
        } else a = 0, e.child = null;
        return Ud(
          t,
          e,
          n,
          l,
          a
        );
      }
      if ((l & 536870912) !== 0)
        e.memoizedState = { baseLanes: 0, cachePool: null }, t !== null && In(
          e,
          n !== null ? n.cachePool : null
        ), n !== null ? Hs(e, n) : uc(), Bs(e);
      else
        return a = e.lanes = 536870912, Ud(
          t,
          e,
          n !== null ? n.baseLanes | l : l,
          l,
          a
        );
    } else
      n !== null ? (In(e, n.cachePool), Hs(e, n), Xl(), e.memoizedState = null) : (t !== null && In(e, null), uc(), Xl());
    return Xt(t, e, u, l), e.child;
  }
  function $u(t, e) {
    return t !== null && t.tag === 22 || e.stateNode !== null || (e.stateNode = {
      _visibility: 1,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    }), e.sibling;
  }
  function Ud(t, e, l, a, u) {
    var n = If();
    return n = n === null ? null : { parent: qt._currentValue, pool: n }, e.memoizedState = {
      baseLanes: l,
      cachePool: n
    }, t !== null && In(e, null), uc(), Bs(e), t !== null && sa(t, e, a, !0), e.childLanes = u, null;
  }
  function vi(t, e) {
    return e = yi(
      { mode: e.mode, children: e.children },
      t.mode
    ), e.ref = t.ref, t.child = e, e.return = t, e;
  }
  function xd(t, e, l) {
    return ga(e, t.child, null, l), t = vi(e, e.pendingProps), t.flags |= 2, be(e), e.memoizedState = null, t;
  }
  function W0(t, e, l) {
    var a = e.pendingProps, u = (e.flags & 128) !== 0;
    if (e.flags &= -129, t === null) {
      if (lt) {
        if (a.mode === "hidden")
          return t = vi(e, a), e.lanes = 536870912, t.memoizedState = { baseLanes: 0, cachePool: null }, $u(null, t);
        if (ic(e), (t = Rt) ? (t = nh(
          t,
          Me
        ), t = t !== null && t.data === "&" ? t : null, t !== null && (e.memoizedState = {
          dehydrated: t,
          treeContext: Ml !== null ? { id: We, overflow: ke } : null,
          retryLane: 536870912,
          hydrationErrors: null
        }, l = ys(t), l.return = e, e.child = l, Vt = e, Rt = null)) : t = null, t === null) throw xl(e);
        return e.lanes = 536870912, null;
      }
      return vi(e, a);
    }
    var n = t.memoizedState;
    if (n !== null) {
      var i = n.dehydrated;
      if (ic(e), u)
        if (e.flags & 256)
          e.flags &= -257, e = xd(
            t,
            e,
            l
          );
        else if (e.memoizedState !== null)
          e.child = t.child, e.flags |= 128, e = null;
        else throw Error(c(558));
      else if (Lt || sa(t, e, l, !1), u = (l & t.childLanes) !== 0, Lt || u) {
        if (Ll.current === null) {
          if (a = zt, a !== null && (i = Eo(a, l), i !== 0 && i !== n.retryLane))
            throw n.retryLane = i, fa(t, i), he(a, t, i), Ac;
          Bi();
        }
        e = xd(
          t,
          e,
          l
        );
      } else
        t = n.treeContext, Rt = xe(i.nextSibling), Vt = e, lt = !0, Ul = null, Me = !1, t !== null && Es(e, t), e = vi(e, a), e.flags |= 134221824;
      return e;
    }
    return t = vl(t.child, {
      mode: a.mode,
      children: a.children
    }), t.ref = e.ref, e.child = t, t.return = e, t;
  }
  function Wa(t, e) {
    var l = e.ref;
    if (l === null)
      t !== null && t.ref !== null && (e.flags |= 4194816);
    else {
      if (typeof l != "function" && typeof l != "object")
        throw Error(c(284));
      (t === null || t.ref !== l) && (e.flags |= 4194816);
    }
  }
  function Nc(t, e, l, a, u) {
    return da(e), l = rc(
      t,
      e,
      l,
      a,
      void 0,
      u
    ), a = oc(), t !== null && !Lt ? (sc(t, e, u), Tl(t, e, u)) : (lt && a && Jn(e), e.flags |= 1, Xt(t, e, l, u), e.child);
  }
  function Hd(t, e, l, a, u, n) {
    return da(e), e.updateQueue = null, l = qs(
      e,
      a,
      l,
      u
    ), js(t), a = oc(), t !== null && !Lt ? (sc(t, e, n), Tl(t, e, n)) : (lt && a && Jn(e), e.flags |= 1, Xt(t, e, l, n), e.child);
  }
  function Bd(t, e, l, a, u) {
    if (da(e), e.stateNode === null) {
      var n = Ga, i = l.contextType;
      typeof i == "object" && i !== null && (n = $t(i)), n = new l(a, n), e.memoizedState = n.state !== null && n.state !== void 0 ? n.state : null, n.updater = Rc, e.stateNode = n, n._reactInternals = e, n = e.stateNode, n.props = a, n.state = e.memoizedState, n.refs = {}, tc(e), i = l.contextType, n.context = typeof i == "object" && i !== null ? $t(i) : Ga, n.state = e.memoizedState, i = l.getDerivedStateFromProps, typeof i == "function" && (_c(
        e,
        l,
        i,
        a
      ), n.state = e.memoizedState), typeof l.getDerivedStateFromProps == "function" || typeof n.getSnapshotBeforeUpdate == "function" || typeof n.UNSAFE_componentWillMount != "function" && typeof n.componentWillMount != "function" || (i = n.state, typeof n.componentWillMount == "function" && n.componentWillMount(), typeof n.UNSAFE_componentWillMount == "function" && n.UNSAFE_componentWillMount(), i !== n.state && Rc.enqueueReplaceState(n, n.state, null), Vu(e, a, n, u), Qu(), n.state = e.memoizedState), typeof n.componentDidMount == "function" && (e.flags |= 4194308), a = !0;
    } else if (t === null) {
      n = e.stateNode;
      var r = e.memoizedProps, d = Ea(l, r);
      n.props = d;
      var b = n.context, R = l.contextType;
      i = Ga, typeof R == "object" && R !== null && (i = $t(R));
      var D = l.getDerivedStateFromProps;
      R = typeof D == "function" || typeof n.getSnapshotBeforeUpdate == "function", r = e.pendingProps !== r, R || typeof n.UNSAFE_componentWillReceiveProps != "function" && typeof n.componentWillReceiveProps != "function" || (r || b !== i) && Td(
        e,
        n,
        a,
        i
      ), jl = !1;
      var S = e.memoizedState;
      n.state = S, Vu(e, a, n, u), Qu(), b = e.memoizedState, r || S !== b || jl ? (typeof D == "function" && (_c(
        e,
        l,
        D,
        a
      ), b = e.memoizedState), (d = jl || bd(
        e,
        l,
        d,
        a,
        S,
        b,
        i
      )) ? (R || typeof n.UNSAFE_componentWillMount != "function" && typeof n.componentWillMount != "function" || (typeof n.componentWillMount == "function" && n.componentWillMount(), typeof n.UNSAFE_componentWillMount == "function" && n.UNSAFE_componentWillMount()), typeof n.componentDidMount == "function" && (e.flags |= 4194308)) : (typeof n.componentDidMount == "function" && (e.flags |= 4194308), e.memoizedProps = a, e.memoizedState = b), n.props = a, n.state = b, n.context = i, a = d) : (typeof n.componentDidMount == "function" && (e.flags |= 4194308), a = !1);
    } else {
      n = e.stateNode, ec(t, e), i = e.memoizedProps, R = Ea(l, i), n.props = R, D = e.pendingProps, S = n.context, b = l.contextType, d = Ga, typeof b == "object" && b !== null && (d = $t(b)), r = l.getDerivedStateFromProps, (b = typeof r == "function" || typeof n.getSnapshotBeforeUpdate == "function") || typeof n.UNSAFE_componentWillReceiveProps != "function" && typeof n.componentWillReceiveProps != "function" || (i !== D || S !== d) && Td(
        e,
        n,
        a,
        d
      ), jl = !1, S = e.memoizedState, n.state = S, Vu(e, a, n, u), Qu();
      var z = e.memoizedState;
      i !== D || S !== z || jl || t !== null && t.dependencies !== null && Wn(t.dependencies) ? (typeof r == "function" && (_c(
        e,
        l,
        r,
        a
      ), z = e.memoizedState), (R = jl || bd(
        e,
        l,
        R,
        a,
        S,
        z,
        d
      ) || t !== null && t.dependencies !== null && Wn(t.dependencies)) ? (b || typeof n.UNSAFE_componentWillUpdate != "function" && typeof n.componentWillUpdate != "function" || (typeof n.componentWillUpdate == "function" && n.componentWillUpdate(a, z, d), typeof n.UNSAFE_componentWillUpdate == "function" && n.UNSAFE_componentWillUpdate(
        a,
        z,
        d
      )), typeof n.componentDidUpdate == "function" && (e.flags |= 4), typeof n.getSnapshotBeforeUpdate == "function" && (e.flags |= 1024)) : (typeof n.componentDidUpdate != "function" || i === t.memoizedProps && S === t.memoizedState || (e.flags |= 4), typeof n.getSnapshotBeforeUpdate != "function" || i === t.memoizedProps && S === t.memoizedState || (e.flags |= 1024), e.memoizedProps = a, e.memoizedState = z), n.props = a, n.state = z, n.context = d, a = R) : (typeof n.componentDidUpdate != "function" || i === t.memoizedProps && S === t.memoizedState || (e.flags |= 4), typeof n.getSnapshotBeforeUpdate != "function" || i === t.memoizedProps && S === t.memoizedState || (e.flags |= 1024), a = !1);
    }
    return n = a, Wa(t, e), a = (e.flags & 128) !== 0, n || a ? (n = e.stateNode, l = a && typeof l.getDerivedStateFromError != "function" ? null : n.render(), e.flags |= 1, t !== null && a ? (e.child = ga(
      e,
      t.child,
      null,
      u
    ), e.child = ga(
      e,
      null,
      l,
      u
    )) : Xt(t, e, l, u), e.memoizedState = n.state, t = e.child) : t = Tl(
      t,
      e,
      u
    ), t;
  }
  function jd(t, e, l, a) {
    return ra(), e.flags |= 256, Xt(t, e, l, a), e.child;
  }
  var Cc = {
    dehydrated: null,
    treeContext: null,
    retryLane: 0,
    hydrationErrors: null
  };
  function Dc(t) {
    return { baseLanes: t, cachePool: Rs() };
  }
  function Mc(t, e, l) {
    return t = t !== null ? t.childLanes & ~l : 0, e && (t |= ze), t;
  }
  function qd(t, e, l) {
    var a = e.pendingProps, u = !1, n = (e.flags & 128) !== 0, i;
    if ((i = n) || (i = t !== null && t.memoizedState === null ? !1 : (Wt.current & 2) !== 0), i && (u = !0, e.flags &= -129), i = (e.flags & 32) !== 0, e.flags &= -33, t === null) {
      if (lt) {
        if (u ? Gl(e) : Xl(), (t = Rt) ? (t = nh(
          t,
          Me
        ), t = t !== null && t.data !== "&" ? t : null, t !== null && (e.memoizedState = {
          dehydrated: t,
          treeContext: Ml !== null ? { id: We, overflow: ke } : null,
          retryLane: 536870912,
          hydrationErrors: null
        }, l = ys(t), l.return = e, e.child = l, Vt = e, Rt = null)) : t = null, t === null) throw xl(e);
        return Dr(t) ? e.lanes = 32 : e.lanes = 536870912, null;
      }
      return n = a.children, a = a.fallback, u ? (Xl(), u = e.mode, n = yi(
        { mode: "hidden", children: n },
        u
      ), a = ca(
        a,
        u,
        l,
        null
      ), n.return = e, a.return = e, n.sibling = a, e.child = n, a = e.child, a.memoizedState = Dc(l), a.childLanes = Mc(
        t,
        i,
        l
      ), e.memoizedState = Cc, $u(null, a)) : (Gl(e), Uc(e, n));
    }
    var r = t.memoizedState;
    if (r !== null) {
      var d = r.dehydrated;
      if (d !== null)
        return k0(
          t,
          e,
          n,
          i,
          a,
          d,
          r,
          l
        );
    }
    return u ? (Xl(), u = a.fallback, n = e.mode, r = t.child, d = r.sibling, a = vl(r, {
      mode: "hidden",
      children: a.children
    }), a.subtreeFlags = r.subtreeFlags & 1206910976, d !== null ? u = vl(d, u) : (u = ca(
      u,
      n,
      l,
      null
    ), u.flags |= 2), u.return = e, a.return = e, a.sibling = u, e.child = a, $u(null, a), a = e.child, u = t.child.memoizedState, u === null ? u = Dc(l) : (n = u.cachePool, n !== null ? (r = qt._currentValue, n = n.parent !== r ? { parent: r, pool: r } : n) : n = Rs(), u = {
      baseLanes: u.baseLanes | l,
      cachePool: n
    }), a.memoizedState = u, a.childLanes = Mc(
      t,
      i,
      l
    ), e.memoizedState = Cc, $u(t.child, a)) : (Gl(e), l = t.child, t = l.sibling, l = vl(l, {
      mode: "visible",
      children: a.children
    }), l.return = e, l.sibling = null, t !== null && (i = e.deletions, i === null ? (e.deletions = [t], e.flags |= 16) : i.push(t)), e.child = l, e.memoizedState = null, l);
  }
  function Uc(t, e) {
    return e = yi(
      { mode: "visible", children: e },
      t.mode
    ), e.return = t, t.child = e;
  }
  function yi(t, e) {
    return t = oe(22, t, null, e), t.lanes = 0, t;
  }
  function gi(t, e, l) {
    return ga(e, t.child, null, l), t = Uc(
      e,
      e.pendingProps.children
    ), t.flags |= 2, e.memoizedState = null, t;
  }
  function k0(t, e, l, a, u, n, i, r) {
    if (l)
      return e.flags & 256 ? (Gl(e), e.flags &= -257, gi(
        t,
        e,
        r
      )) : e.memoizedState !== null ? (Xl(), e.child = t.child, e.flags |= 128, null) : (Xl(), n = u.fallback, i = e.mode, u = yi(
        { mode: "visible", children: u.children },
        i
      ), n = ca(
        n,
        i,
        r,
        null
      ), n.flags |= 2, u.return = e, n.return = e, u.sibling = n, e.child = u, ga(e, t.child, null, r), u = e.child, u.memoizedState = Dc(r), u.childLanes = Mc(
        t,
        a,
        r
      ), e.memoizedState = Cc, $u(null, u));
    if (Gl(e), Dr(n)) {
      if (a = n.nextSibling && n.nextSibling.dataset, a) var d = a.dgst;
      return a = d, a !== "" && (u = Error(c(419)), u.stack = "", u.digest = a, ju({ value: u, source: null, stack: null })), gi(
        t,
        e,
        r
      );
    }
    if (Lt || sa(t, e, r, !1), a = (r & t.childLanes) !== 0, Lt || a) {
      if (Ll.current !== null)
        return gi(
          t,
          e,
          r
        );
      if (a = zt, a !== null && (u = Eo(
        a,
        r
      ), u !== 0 && u !== i.retryLane))
        throw i.retryLane = u, fa(t, u), he(a, t, u), Ac;
      return Cr(n) || Bi(), gi(
        t,
        e,
        r
      );
    }
    return Cr(n) ? (e.flags |= 192, e.child = t.child, null) : (t = i.treeContext, Rt = xe(n.nextSibling), Vt = e, lt = !0, Ul = null, Me = !1, t !== null && Es(e, t), e = Uc(
      e,
      u.children
    ), e.flags |= 134221824, e);
  }
  function Yd(t, e, l) {
    t.lanes |= e;
    var a = t.alternate;
    a !== null && (a.lanes |= e), Fn(t.return, e, l);
  }
  function Ld(t) {
    for (var e = null; t !== null; ) {
      var l = t.alternate;
      l !== null && ui(l) === null && (e = t), t = t.sibling;
    }
    return e;
  }
  function Si(t, e, l, a, u, n) {
    var i = t.memoizedState;
    i === null ? t.memoizedState = {
      isBackwards: e,
      rendering: null,
      renderingStartTime: 0,
      last: a,
      tail: l,
      tailMode: u,
      treeForkCount: n
    } : (i.isBackwards = e, i.rendering = null, i.renderingStartTime = 0, i.last = a, i.tail = l, i.tailMode = u, i.treeForkCount = n);
  }
  function xc(t) {
    var e = t.child;
    for (t.child = null; e !== null; ) {
      var l = e.sibling;
      e.sibling = t.child, t.child = e, e = l;
    }
  }
  function Hc(t, e, l) {
    var a = e.pendingProps, u = a.revealOrder, n = a.tail;
    a = a.children;
    var i = Wt.current;
    if (e.flags & 128)
      return Zu(e, i), null;
    var r = (i & 2) !== 0;
    if (r ? (i = i & 1 | 2, e.flags |= 128) : i &= 1, Zu(e, i), u === "backwards" && t !== null ? (xc(t), Xt(t, e, a, l), xc(t)) : Xt(t, e, a, l), a = lt ? Bu : 0, !r && t !== null && (t.flags & 128) !== 0)
      t: for (t = e.child; t !== null; ) {
        if (t.tag === 13)
          t.memoizedState !== null && Yd(t, l, e);
        else if (t.tag === 19)
          Yd(t, l, e);
        else if (t.child !== null) {
          t.child.return = t, t = t.child;
          continue;
        }
        if (t === e) break t;
        for (; t.sibling === null; ) {
          if (t.return === null || t.return === e)
            break t;
          t = t.return;
        }
        t.sibling.return = t.return, t = t.sibling;
      }
    switch (u) {
      case "backwards":
        l = Ld(e.child), l === null ? (u = e.child, e.child = null) : (u = l.sibling, l.sibling = null, xc(e)), Si(
          e,
          !0,
          u,
          null,
          n,
          a
        );
        break;
      case "unstable_legacy-backwards":
        for (l = null, u = e.child, e.child = null; u !== null; ) {
          if (t = u.alternate, t !== null && ui(t) === null) {
            e.child = u;
            break;
          }
          t = u.sibling, u.sibling = l, l = u, u = t;
        }
        Si(
          e,
          !0,
          l,
          null,
          n,
          a
        );
        break;
      case "together":
        Si(
          e,
          !1,
          null,
          null,
          void 0,
          a
        );
        break;
      case "independent":
        e.memoizedState = null;
        break;
      default:
        l = Ld(e.child), l === null ? (u = e.child, e.child = null) : (u = l.sibling, l.sibling = null), Si(
          e,
          !1,
          u,
          l,
          n,
          a
        );
    }
    return e.child;
  }
  function Gd(t, e, l) {
    var a = e.pendingProps;
    return Hl(e, e.type, a.value), Xt(t, e, a.children, l), e.child;
  }
  function Tl(t, e, l) {
    if (t !== null && (e.dependencies = t.dependencies), wl |= e.lanes, (l & e.childLanes) === 0)
      if (t !== null) {
        if (sa(
          t,
          e,
          l,
          !1
        ), (l & e.childLanes) === 0)
          return null;
      } else return null;
    if (t !== null && e.child !== t.child)
      throw Error(c(153));
    if (e.child !== null) {
      for (t = e.child, l = vl(t, t.pendingProps), e.child = l, l.return = e; t.sibling !== null; )
        t = t.sibling, l = l.sibling = vl(t, t.pendingProps), l.return = e;
      l.sibling = null;
    }
    return e.child;
  }
  function Bc(t, e) {
    return (t.lanes & e) !== 0 ? !0 : (t = t.dependencies, !!(t !== null && Wn(t)));
  }
  function I0(t, e, l) {
    switch (e.tag) {
      case 3:
        zn(e, e.stateNode.containerInfo), Hl(e, qt, t.memoizedState.cache), ra();
        break;
      case 27:
      case 5:
        cf(e);
        break;
      case 4:
        zn(e, e.stateNode.containerInfo);
        break;
      case 10:
        Hl(
          e,
          e.type,
          e.memoizedProps.value
        );
        break;
      case 31:
        if (e.memoizedState !== null)
          return e.flags |= 128, ic(e), null;
        break;
      case 13:
        var a = e.memoizedState;
        if (a !== null) {
          if (a.dehydrated !== null)
            return Gl(e), e.flags |= 128, null;
          a = sa(
            t,
            e,
            l,
            !1
          );
          var u = e.child.childLanes;
          return a || (l & u) !== 0 ? qd(t, e, l) : (Gl(e), t = Tl(
            t,
            e,
            l
          ), t !== null ? t.sibling : null);
        }
        Gl(e);
        break;
      case 19:
        if (e.flags & 128)
          return Hc(
            t,
            e,
            l
          );
        if (u = (t.flags & 128) !== 0, a = (l & e.childLanes) !== 0, a || (sa(
          t,
          e,
          l,
          !1
        ), a = (l & e.childLanes) !== 0), u) {
          if (a)
            return Hc(
              t,
              e,
              l
            );
          e.flags |= 128;
        }
        if (u = e.memoizedState, u !== null && (u.rendering = null, u.tail = null, u.lastEffect = null), Zu(e, Wt.current), a) break;
        return null;
      case 22:
        return e.lanes = 0, Md(
          t,
          e,
          l,
          e.pendingProps
        );
      case 24:
        Hl(e, qt, t.memoizedState.cache);
    }
    return Tl(t, e, l);
  }
  function Xd(t, e, l) {
    if (t !== null)
      if (t.memoizedProps !== e.pendingProps)
        Lt = !0;
      else {
        if (!Bc(t, l) && (e.flags & 128) === 0)
          return Lt = !1, I0(
            t,
            e,
            l
          );
        Lt = (t.flags & 131072) !== 0;
      }
    else
      Lt = !1, lt && (e.flags & 1048576) !== 0 && Ss(e, Bu, e.index);
    switch (e.lanes = 0, e.tag) {
      case 16:
        t: {
          var a = e.pendingProps;
          if (t = va(e.elementType), e.type = t, typeof t == "function")
            Qf(t) ? (a = Ea(t, a), e.tag = 1, e = Bd(
              null,
              e,
              t,
              a,
              l
            )) : (e.tag = 0, e = Nc(
              null,
              e,
              t,
              a,
              l
            ));
          else {
            if (t != null) {
              var u = t.$$typeof;
              if (u === j) {
                e.tag = 11, e = Nd(
                  null,
                  e,
                  t,
                  a,
                  l
                );
                break t;
              } else if (u === pt) {
                e.tag = 14, e = Cd(
                  null,
                  e,
                  t,
                  a,
                  l
                );
                break t;
              } else if (u === Ht) {
                e.tag = 10, e.type = t, e = Gd(
                  null,
                  e,
                  l
                );
                break t;
              }
            }
            throw e = dt(t) || t, Error(c(306, e, ""));
          }
        }
        return e;
      case 0:
        return Nc(
          t,
          e,
          e.type,
          e.pendingProps,
          l
        );
      case 1:
        return a = e.type, u = Ea(
          a,
          e.pendingProps
        ), Bd(
          t,
          e,
          a,
          u,
          l
        );
      case 3:
        t: {
          if (zn(
            e,
            e.stateNode.containerInfo
          ), t === null) throw Error(c(387));
          a = e.pendingProps;
          var n = e.memoizedState;
          u = n.element, ec(t, e), Vu(e, a, null, l);
          var i = e.memoizedState;
          if (a = i.cache, Hl(e, qt, a), a !== n.cache && Ff(
            e,
            [qt],
            l,
            !0
          ), Qu(), a = i.element, n.isDehydrated)
            if (n = {
              element: a,
              isDehydrated: !1,
              cache: i.cache
            }, e.updateQueue.baseState = n, e.memoizedState = n, e.flags & 256) {
              e = jd(
                t,
                e,
                a,
                l
              );
              break t;
            } else if (a !== u) {
              u = Ne(
                Error(c(424)),
                e
              ), ju(u), e = jd(
                t,
                e,
                a,
                l
              );
              break t;
            } else
              for (t = e.stateNode.containerInfo, t.nodeType === 9 ? t = t.body : t = t.nodeName === "HTML" ? t.ownerDocument.body : t, Rt = xe(t.firstChild), Vt = e, lt = !0, Ul = null, Me = !0, l = Ms(
                e,
                null,
                a,
                l
              ), e.child = l; l; )
                l.flags = l.flags & -3 | 134221824, l = l.sibling;
          else {
            if (ra(), a === u) {
              e = Tl(
                t,
                e,
                l
              );
              break t;
            }
            Xt(t, e, a, l);
          }
          e = e.child;
        }
        return e;
      case 26:
        return Wa(t, e), t === null ? (l = dh(
          e.type,
          null,
          e.pendingProps,
          null
        )) ? e.memoizedState = l : lt || (e.stateNode = wm(
          e.type,
          e.pendingProps,
          Ol.current,
          e
        )) : e.memoizedState = dh(
          e.type,
          t.memoizedProps,
          e.pendingProps,
          t.memoizedState
        ), null;
      case 27:
        return cf(e), t === null && lt && (a = e.stateNode = ch(
          e.type,
          e.pendingProps,
          Ol.current
        ), Vt = e, Me = !0, u = Rt, Fl(e.type) ? (Mr = u, Rt = xe(a.firstChild)) : Rt = u), Xt(
          t,
          e,
          e.pendingProps.children,
          l
        ), Wa(t, e), t === null && (e.flags |= 4194304), e.child;
      case 5:
        return t === null && lt && ((u = a = Rt) && (a = Ky(
          a,
          e.type,
          e.pendingProps,
          Me
        ), a !== null ? (e.stateNode = a, Vt = e, Rt = xe(a.firstChild), Me = !1, u = !0) : u = !1), u || xl(e)), cf(e), u = e.type, n = e.pendingProps, i = t !== null ? t.memoizedProps : null, a = n.children, pr(u, n) ? a = null : i !== null && pr(u, i) && (e.flags |= 32), e.memoizedState !== null && (u = rc(
          t,
          e,
          X0,
          null,
          null,
          l
        ), hu._currentValue = u), Wa(t, e), Xt(t, e, a, l), e.child;
      case 6:
        return t === null && lt && ((t = l = Rt) && (l = Jy(
          l,
          e.pendingProps,
          Me
        ), l !== null ? (e.stateNode = l, Vt = e, Rt = null, t = !0) : t = !1), t || xl(e)), null;
      case 13:
        return qd(t, e, l);
      case 4:
        return zn(
          e,
          e.stateNode.containerInfo
        ), a = e.pendingProps, t === null ? e.child = ga(
          e,
          null,
          a,
          l
        ) : Xt(t, e, a, l), e.child;
      case 11:
        return Nd(
          t,
          e,
          e.type,
          e.pendingProps,
          l
        );
      case 7:
        return a = e.pendingProps, Wa(t, e), Xt(t, e, a, l), e.child;
      case 8:
        return Xt(
          t,
          e,
          e.pendingProps.children,
          l
        ), e.child;
      case 12:
        return Xt(
          t,
          e,
          e.pendingProps.children,
          l
        ), e.child;
      case 10:
        return Gd(t, e, l);
      case 9:
        return u = e.type._context, a = e.pendingProps.children, da(e), u = $t(u), a = a(u), e.flags |= 1, Xt(t, e, a, l), e.child;
      case 14:
        return Cd(
          t,
          e,
          e.type,
          e.pendingProps,
          l
        );
      case 15:
        return Dd(
          t,
          e,
          e.type,
          e.pendingProps,
          l
        );
      case 19:
        return Hc(t, e, l);
      case 31:
        return W0(t, e, l);
      case 22:
        return Md(
          t,
          e,
          l,
          e.pendingProps
        );
      case 24:
        return da(e), a = $t(qt), t === null ? (u = If(), u === null && (u = zt, n = Wf(), u.pooledCache = n, n.refCount++, n !== null && (u.pooledCacheLanes |= l), u = n), e.memoizedState = { parent: a, cache: u }, tc(e), Hl(e, qt, u)) : ((t.lanes & l) !== 0 && (ec(t, e), Vu(e, null, null, l), Qu()), u = t.memoizedState, n = e.memoizedState, u.parent !== a ? (u = { parent: a, cache: a }, e.memoizedState = u, e.lanes === 0 && (e.memoizedState = e.updateQueue.baseState = u), Hl(e, qt, a)) : (a = n.cache, Hl(e, qt, a), a !== u.cache && Ff(
          e,
          [qt],
          l,
          !0
        ))), Xt(
          t,
          e,
          e.pendingProps.children,
          l
        ), e.child;
      case 30:
        return e.stateNode === null && (e.stateNode = {
          autoName: null,
          paired: null,
          clones: null,
          ref: null
        }), a = e.pendingProps, a.name != null && a.name !== "auto" ? e.flags |= t === null ? 18882560 : 18874368 : lt && Jn(e), t !== null && t.memoizedProps.name !== a.name ? e.flags |= 4194816 : Wa(t, e), Xt(t, e, a.children, l), e.child;
      case 29:
        throw e.pendingProps;
    }
    throw Error(c(156, e.tag));
  }
  function pl(t) {
    t.flags |= 4;
  }
  function jc(t, e, l, a, u) {
    var n;
    if ((n = (t.mode & 32) !== 0) && (n = l === null ? yh(e, a) : yh(e, a) && (a.src !== l.src || a.srcSet !== l.srcSet)), n) {
      if (t.flags |= 16777216, (u & 335544128) === u)
        if (t.stateNode.complete) t.flags |= 8192;
        else if (pm()) t.flags |= 8192;
        else
          throw ya = ti, Pf;
    } else t.flags &= -16777217;
  }
  function Qd(t, e) {
    if (e.type !== "stylesheet" || (e.state.loading & 4) !== 0)
      t.flags &= -16777217;
    else if (t.flags |= 16777216, !gh(e))
      if (pm()) t.flags |= 8192;
      else
        throw ya = ti, Pf;
  }
  function Ei(t, e) {
    e !== null && (t.flags |= 4), t.flags & 16384 && (e = t.tag !== 22 ? yo() : 536870912, t.lanes |= e, eu |= e);
  }
  function Fu(t, e) {
    if (!lt)
      switch (t.tailMode) {
        case "visible":
          break;
        case "collapsed":
          for (var l = t.tail, a = null; l !== null; )
            l.alternate !== null && (a = l), l = l.sibling;
          a === null ? e || t.tail === null ? t.tail = null : t.tail.sibling = null : a.sibling = null;
          break;
        default:
          for (e = t.tail, l = null; e !== null; )
            e.alternate !== null && (l = e), e = e.sibling;
          l === null ? t.tail = null : l.sibling = null;
      }
  }
  function Ot(t) {
    var e = t.alternate !== null && t.alternate.child === t.child, l = 0, a = 0;
    if (e)
      for (var u = t.child; u !== null; )
        l |= u.lanes | u.childLanes, a |= u.subtreeFlags & 1206910976, a |= u.flags & 1206910976, u.return = t, u = u.sibling;
    else
      for (u = t.child; u !== null; )
        l |= u.lanes | u.childLanes, a |= u.subtreeFlags, a |= u.flags, u.return = t, u = u.sibling;
    return t.subtreeFlags |= a, t.childLanes = l, e;
  }
  function P0(t, e, l) {
    var a = e.pendingProps;
    switch (wf(e), e.tag) {
      case 16:
      case 15:
      case 0:
      case 11:
      case 7:
      case 8:
      case 12:
      case 9:
      case 14:
        return Ot(e), null;
      case 1:
        return Ot(e), null;
      case 3:
        return l = e.stateNode, a = null, t !== null && (a = t.memoizedState.cache), e.memoizedState.cache !== a && (e.flags |= 2048), Sl(qt), Aa(), l.pendingContext && (l.context = l.pendingContext, l.pendingContext = null), (t === null || t.child === null) && (Va(e) ? pl(e) : t === null || t.memoizedState.isDehydrated && (e.flags & 256) === 0 || (e.flags |= 1024, Jf())), Ot(e), null;
      case 26:
        var u = e.type, n = e.memoizedState;
        return t === null ? (pl(e), n !== null ? (Ot(e), Qd(e, n)) : (Ot(e), jc(
          e,
          u,
          null,
          a,
          l
        ))) : n ? n !== t.memoizedState ? (pl(e), Ot(e), Qd(e, n)) : (Ot(e), e.flags &= -16777217) : (t = t.memoizedProps, t !== a && pl(e), Ot(e), jc(
          e,
          u,
          t,
          a,
          l
        )), null;
      case 27:
        if (_n(e), l = Ol.current, u = e.type, t !== null && e.stateNode != null)
          t.memoizedProps !== a && pl(e);
        else {
          if (!a) {
            if (e.stateNode === null)
              throw Error(c(166));
            return Ot(e), e.subtreeFlags &= -33554433, null;
          }
          t = $e.current, Va(e) ? bs(e) : (t = ch(u, a, l), e.stateNode = t, pl(e));
        }
        return Ot(e), e.subtreeFlags &= -33554433, null;
      case 5:
        if (_n(e), u = e.type, t !== null && e.stateNode != null)
          t.memoizedProps !== a && pl(e);
        else {
          if (!a) {
            if (e.stateNode === null)
              throw Error(c(166));
            return Ot(e), e.subtreeFlags &= -33554433, null;
          }
          if (n = $e.current, Va(e))
            bs(e);
          else {
            var i = fn(
              Ol.current
            );
            switch (n) {
              case 1:
                n = i.createElementNS(
                  "http://www.w3.org/2000/svg",
                  u
                );
                break;
              case 2:
                n = i.createElementNS(
                  "http://www.w3.org/1998/Math/MathML",
                  u
                );
                break;
              default:
                switch (u) {
                  case "svg":
                    n = i.createElementNS(
                      "http://www.w3.org/2000/svg",
                      u
                    );
                    break;
                  case "math":
                    n = i.createElementNS(
                      "http://www.w3.org/1998/Math/MathML",
                      u
                    );
                    break;
                  case "script":
                    n = i.createElement("div"), n.innerHTML = "<script><\/script>", n = n.removeChild(
                      n.firstChild
                    );
                    break;
                  case "select":
                    n = typeof a.is == "string" ? i.createElement("select", {
                      is: a.is
                    }) : i.createElement("select"), a.multiple ? n.multiple = !0 : a.size && (n.size = a.size);
                    break;
                  default:
                    n = typeof a.is == "string" ? i.createElement(u, { is: a.is }) : i.createElement(u);
                }
            }
            n[Jt] = e, n[re] = a;
            t: for (i = e.child; i !== null; ) {
              if (i.tag === 5 || i.tag === 6)
                n.appendChild(i.stateNode);
              else if (i.tag !== 4 && i.tag !== 27 && i.child !== null) {
                i.child.return = i, i = i.child;
                continue;
              }
              if (i === e) break t;
              for (; i.sibling === null; ) {
                if (i.return === null || i.return === e)
                  break t;
                i = i.return;
              }
              i.sibling.return = i.return, i = i.sibling;
            }
            e.stateNode = n;
            t: switch (It(n, u, a), u) {
              case "button":
              case "input":
              case "select":
              case "textarea":
                a = !!a.autoFocus;
                break t;
              case "img":
                a = !0;
                break t;
              default:
                a = !1;
            }
            a && pl(e);
          }
        }
        return Ot(e), e.subtreeFlags &= -33554433, jc(
          e,
          e.type,
          t === null ? null : t.memoizedProps,
          e.pendingProps,
          l
        ), null;
      case 6:
        if (t && e.stateNode != null)
          t.memoizedProps !== a && pl(e);
        else {
          if (typeof a != "string" && e.stateNode === null)
            throw Error(c(166));
          if (t = Ol.current, Va(e)) {
            if (t = e.stateNode, l = e.memoizedProps, a = null, u = Vt, u !== null)
              switch (u.tag) {
                case 27:
                case 5:
                  a = u.memoizedProps;
              }
            t[Jt] = e, t = !!(t.nodeValue === l || a !== null && a.suppressHydrationWarning === !0 || Xm(t.nodeValue, l)), t || xl(e, !0);
          } else
            t = fn(t).createTextNode(
              a
            ), t[Jt] = e, e.stateNode = t;
        }
        return Ot(e), null;
      case 31:
        if (l = e.memoizedState, t === null || t.memoizedState !== null) {
          if (a = Va(e), l !== null) {
            if (t === null) {
              if (!a) throw Error(c(318));
              if (t = e.memoizedState, t = t !== null ? t.dehydrated : null, !t) throw Error(c(557));
              t[Jt] = e;
            } else
              ra(), (e.flags & 128) === 0 && (e.memoizedState = null), e.flags |= 4;
            Ot(e), t = !1;
          } else
            l = Jf(), t !== null && t.memoizedState !== null && (t.memoizedState.hydrationErrors = l), t = !0;
          if (!t)
            return e.flags & 256 ? (be(e), e) : (be(e), null);
          if ((e.flags & 128) !== 0)
            throw Error(c(558));
        }
        return Ot(e), null;
      case 13:
        if (a = e.memoizedState, t === null || t.memoizedState !== null && t.memoizedState.dehydrated !== null) {
          if (u = Va(e), a !== null && a.dehydrated !== null) {
            if (t === null) {
              if (!u) throw Error(c(318));
              if (u = e.memoizedState, u = u !== null ? u.dehydrated : null, !u) throw Error(c(317));
              u[Jt] = e;
            } else
              ra(), (e.flags & 128) === 0 && (e.memoizedState = null), e.flags |= 4;
            Ot(e), u = !1;
          } else
            u = Jf(), t !== null && t.memoizedState !== null && (t.memoizedState.hydrationErrors = u), u = !0;
          if (!u)
            return e.flags & 256 ? (be(e), e) : (be(e), null);
        }
        return be(e), (e.flags & 128) !== 0 ? (e.lanes = l, e) : (l = a !== null, t = t !== null && t.memoizedState !== null, l && (a = e.child, u = null, a.alternate !== null && a.alternate.memoizedState !== null && a.alternate.memoizedState.cachePool !== null && (u = a.alternate.memoizedState.cachePool.pool), n = null, a.memoizedState !== null && a.memoizedState.cachePool !== null && (n = a.memoizedState.cachePool.pool), n !== u && (a.flags |= 2048)), l !== t && l && (e.child.flags |= 8192), Ei(e, e.updateQueue), Ot(e), null);
      case 4:
        return Aa(), t === null && gr(e.stateNode.containerInfo), e.flags |= 67108864, Ot(e), null;
      case 10:
        return Sl(e.type), Ot(e), null;
      case 19:
        if (fc(e), a = e.memoizedState, a === null) return Ot(e), null;
        if (u = (e.flags & 128) !== 0, n = a.rendering, n === null)
          if (u) Fu(a, !1);
          else {
            if (Ut !== 0 || t !== null && (t.flags & 128) !== 0)
              for (t = e.child; t !== null; ) {
                if (n = ui(t), n !== null) {
                  for (e.flags |= 128, Fu(a, !1), t = n.updateQueue, e.updateQueue = t, Ei(e, t), e.subtreeFlags = 0, t = l, l = e.child; l !== null; )
                    vs(l, t), l = l.sibling;
                  return Zu(
                    e,
                    Wt.current & 1 | 2
                  ), lt && yl(e, a.treeForkCount), e.child;
                }
                t = t.sibling;
              }
            a.tail !== null && ve() > Mi && (e.flags |= 128, u = !0, Fu(a, !1), e.lanes = 4194304);
          }
        else {
          if (!u)
            if (t = ui(n), t !== null) {
              if (e.flags |= 128, u = !0, t = t.updateQueue, e.updateQueue = t, Ei(e, t), Fu(a, !0), a.tail === null && a.tailMode !== "collapsed" && a.tailMode !== "visible" && !n.alternate && !lt)
                return Ot(e), null;
            } else
              2 * ve() - a.renderingStartTime > Mi && l !== 536870912 && (e.flags |= 128, u = !0, Fu(a, !1), e.lanes = 4194304);
          a.isBackwards ? (n.sibling = e.child, e.child = n) : (t = a.last, t !== null ? t.sibling = n : e.child = n, a.last = n);
        }
        if (a.tail !== null) {
          t = a.tail;
          t: {
            for (l = t; l !== null; ) {
              if (l.alternate !== null) {
                l = !1;
                break t;
              }
              l = l.sibling;
            }
            l = !0;
          }
          return a.rendering = t, a.tail = t.sibling, a.renderingStartTime = ve(), t.sibling = null, n = Wt.current, n = u ? n & 1 | 2 : n & 1, a.tailMode === "visible" || a.tailMode === "collapsed" || !l || lt ? Zu(e, n) : (l = n, _t(Ft, e), _t(Wt, l), le === null && (le = e)), lt && yl(e, a.treeForkCount), t;
        }
        return Ot(e), null;
      case 22:
      case 23:
        return be(e), nc(), a = e.memoizedState !== null, t !== null ? t.memoizedState !== null !== a && (e.flags |= 8192) : a && (e.flags |= 8192), a ? (l & 536870912) !== 0 && (e.flags & 128) === 0 && (Ot(e), e.subtreeFlags & 6 && (e.flags |= 8192)) : Ot(e), l = e.updateQueue, l !== null && Ei(e, l.retryQueue), l = null, t !== null && t.memoizedState !== null && t.memoizedState.cachePool !== null && (l = t.memoizedState.cachePool.pool), a = null, e.memoizedState !== null && e.memoizedState.cachePool !== null && (a = e.memoizedState.cachePool.pool), a !== l && (e.flags |= 2048), t !== null && Kt(ha), null;
      case 24:
        return l = null, t !== null && (l = t.memoizedState.cache), e.memoizedState.cache !== l && (e.flags |= 2048), Sl(qt), Ot(e), null;
      case 25:
        return null;
      case 30:
        return e.flags |= 33554432, Ot(e), null;
    }
    throw Error(c(156, e.tag));
  }
  function ty(t, e) {
    switch (wf(e), e.tag) {
      case 1:
        return t = e.flags, t & 65536 ? (e.flags = t & -65537 | 128, e) : null;
      case 3:
        return Sl(qt), Aa(), t = e.flags, (t & 65536) !== 0 && (t & 128) === 0 ? (e.flags = t & -65537 | 128, e) : null;
      case 26:
      case 27:
      case 5:
        return _n(e), null;
      case 31:
        if (e.memoizedState !== null) {
          if (be(e), e.alternate === null)
            throw Error(c(340));
          ra();
        }
        return t = e.flags, t & 65536 ? (e.flags = t & -65537 | 128, e) : null;
      case 13:
        if (be(e), t = e.memoizedState, t !== null && t.dehydrated !== null) {
          if (e.alternate === null)
            throw Error(c(340));
          ra();
        }
        return t = e.flags, t & 65536 ? (e.flags = t & -65537 | 128, e) : null;
      case 19:
        return fc(e), t = e.flags, t & 65536 ? (e.flags = t & -65537 | 128, t = e.memoizedState, t !== null && (t.rendering = null, t.tail = null), e.flags |= 4, e) : null;
      case 4:
        return Aa(), null;
      case 10:
        return Sl(e.type), null;
      case 22:
      case 23:
        return be(e), nc(), t !== null && Kt(ha), t = e.flags, t & 65536 ? (e.flags = t & -65537 | 128, e) : null;
      case 24:
        return Sl(qt), null;
      case 25:
        return null;
      default:
        return null;
    }
  }
  function Vd(t, e) {
    switch (wf(e), e.tag) {
      case 3:
        Sl(qt), Aa();
        break;
      case 26:
      case 27:
      case 5:
        _n(e);
        break;
      case 4:
        Aa();
        break;
      case 31:
        e.memoizedState !== null && be(e);
        break;
      case 13:
        be(e);
        break;
      case 19:
        fc(e);
        break;
      case 10:
        Sl(e.type);
        break;
      case 22:
      case 23:
        be(e), nc(), t !== null && Kt(ha);
        break;
      case 24:
        Sl(qt);
    }
  }
  function Wu(t, e) {
    try {
      var l = e.updateQueue, a = l !== null ? l.lastEffect : null;
      if (a !== null) {
        var u = a.next;
        l = u;
        do {
          if ((l.tag & t) === t) {
            a = void 0;
            var n = l.create, i = l.inst;
            a = n(), i.destroy = a;
          }
          l = l.next;
        } while (l !== u);
      }
    } catch (r) {
      Et(e, e.return, r);
    }
  }
  function Ql(t, e, l) {
    try {
      var a = e.updateQueue, u = a !== null ? a.lastEffect : null;
      if (u !== null) {
        var n = u.next;
        a = n;
        do {
          if ((a.tag & t) === t) {
            var i = a.inst, r = i.destroy;
            if (r !== void 0) {
              i.destroy = void 0, u = e;
              var d = l, b = r;
              try {
                b();
              } catch (R) {
                Et(
                  u,
                  d,
                  R
                );
              }
            }
          }
          a = a.next;
        } while (a !== n);
      }
    } catch (R) {
      Et(e, e.return, R);
    }
  }
  function Zd(t) {
    var e = t.updateQueue;
    if (e !== null) {
      var l = t.stateNode;
      try {
        xs(e, l);
      } catch (a) {
        Et(t, t.return, a);
      }
    }
  }
  function wd(t, e, l) {
    l.props = Ea(
      t.type,
      t.memoizedProps
    ), l.state = t.memoizedState;
    try {
      l.componentWillUnmount();
    } catch (a) {
      Et(t, e, a);
    }
  }
  function Ie(t, e) {
    try {
      var l = t.ref;
      if (l !== null) {
        switch (t.tag) {
          case 26:
          case 27:
          case 5:
            var a = t.stateNode;
            break;
          case 30:
            var u = t.stateNode, n = ml(t.memoizedProps, u);
            (u.ref === null || u.ref.name !== n) && (u.ref = Im(n)), a = u.ref;
            break;
          case 7:
            if (t.stateNode === null) {
              var i = new Re(t);
              h(
                t.child,
                !1,
                Zy,
                i,
                void 0,
                void 0
              ), t.stateNode = i;
            }
            a = t.stateNode;
            break;
          default:
            a = t.stateNode;
        }
        typeof l == "function" ? t.refCleanup = l(a) : l.current = a;
      }
    } catch (r) {
      Et(t, e, r);
    }
  }
  function kt(t, e) {
    var l = t.ref, a = t.refCleanup;
    if (l !== null)
      if (typeof a == "function")
        try {
          a();
        } catch (u) {
          Et(t, e, u);
        } finally {
          t.refCleanup = null, t = t.alternate, t != null && (t.refCleanup = null);
        }
      else if (typeof l == "function")
        try {
          l(null);
        } catch (u) {
          Et(t, e, u);
        }
      else l.current = null;
  }
  function bi(t, e) {
    if ((t.tag === 5 || t.tag === 27 || t.tag === 6) && t.alternate === null && e !== null)
      for (var l = 0; l < e.length; l++)
        uh(
          t.stateNode,
          e[l]
        );
  }
  function Kd(t) {
    for (var e = t.return; e !== null && (Yc(e) && uh(t.stateNode, e.stateNode), !qc(e)); )
      e = e.return;
  }
  function ku(t) {
    for (var e = t.return; e !== null && (Yc(e) && wy(t.stateNode, e.stateNode), !qc(e)); )
      e = e.return;
  }
  function qc(t) {
    return t.tag === 5 || t.tag === 3 || t.tag === 27;
  }
  function Yc(t) {
    return t && t.tag === 7 && t.stateNode !== null;
  }
  function Lc(t) {
    var e = t.type, l = t.memoizedProps, a = t.stateNode;
    try {
      t: switch (e) {
        case "button":
        case "input":
        case "select":
        case "textarea":
          l.autoFocus && a.focus();
          break t;
        case "img":
          l.src ? a.src = l.src : l.srcSet && (a.srcset = l.srcSet);
      }
    } catch (u) {
      Et(t, t.return, u);
    }
  }
  function Gc(t, e, l) {
    try {
      var a = t.stateNode;
      Oy(a, t.type, l, e), a[re] = e;
    } catch (u) {
      Et(t, t.return, u);
    }
  }
  function Jd(t) {
    return t.tag === 5 || t.tag === 3 || t.tag === 26 || t.tag === 27 && Fl(t.type) || t.tag === 4;
  }
  function Xc(t) {
    t: for (; ; ) {
      for (; t.sibling === null; ) {
        if (t.return === null || Jd(t.return)) return null;
        t = t.return;
      }
      for (t.sibling.return = t.return, t = t.sibling; t.tag !== 5 && t.tag !== 6 && t.tag !== 18; ) {
        if (t.tag === 27 && Fl(t.type) || t.flags & 2 || t.child === null || t.tag === 4) continue t;
        t.child.return = t, t = t.child;
      }
      if (!(t.flags & 2)) return t.stateNode;
    }
  }
  function Qc(t, e, l, a) {
    var u = t.tag;
    if (u === 5 || u === 6)
      u = t.stateNode, e ? (l.nodeType === 9 ? l.body : l.nodeName === "HTML" ? l.ownerDocument.body : l).insertBefore(u, e) : (e = l.nodeType === 9 ? l.body : l.nodeName === "HTML" ? l.ownerDocument.body : l, e.appendChild(u), l = l._reactRootContainer, l != null || e.onclick !== null || (e.onclick = Fe)), bi(t, a), mt = !0;
    else if (u !== 4 && (u === 27 && (bi(t, a), a = null, Fl(t.type) && (l = t.stateNode, e = null)), t = t.child, t !== null))
      for (Qc(
        t,
        e,
        l,
        a
      ), t = t.sibling; t !== null; )
        Qc(
          t,
          e,
          l,
          a
        ), t = t.sibling;
  }
  function Ti(t, e, l, a) {
    var u = t.tag;
    if (u === 5 || u === 6)
      u = t.stateNode, e ? l.insertBefore(u, e) : l.appendChild(u), bi(t, a), mt = !0;
    else if (u !== 4 && (u === 27 && (bi(t, a), a = null, Fl(t.type) && (l = t.stateNode)), t = t.child, t !== null))
      for (Ti(
        t,
        e,
        l,
        a
      ), t = t.sibling; t !== null; )
        Ti(
          t,
          e,
          l,
          a
        ), t = t.sibling;
  }
  function $d(t) {
    var e = t.stateNode, l = t.memoizedProps;
    try {
      for (var a = t.type, u = e.attributes; u.length; )
        e.removeAttributeNode(u[0]);
      It(e, a, l), e[Jt] = t, e[re] = l;
    } catch (n) {
      Et(t, t.return, n);
    }
  }
  var pi = !1, Te = null;
  function Fd(t) {
    (t.tag === 30 || (t.subtreeFlags & 33554432) !== 0) && (pi = !0);
  }
  var Pe = null;
  function Wd() {
    var t = Pe;
    return Pe = null, t;
  }
  var se = 0;
  function ka(t, e, l, a, u) {
    return se = 0, kd(
      t.child,
      e,
      l,
      a,
      u
    );
  }
  function kd(t, e, l, a, u) {
    for (var n = !1; t !== null; ) {
      if (t.tag === 5) {
        var i = t.stateNode;
        if (a !== null) {
          var r = Rr(i);
          a.push(r), r.view && (n = !0);
        } else
          n || Rr(i).view && (n = !0);
        pi = !0, Wm(
          i,
          se === 0 ? e : e + "_" + se,
          l
        ), se++;
      } else (t.tag !== 22 || t.memoizedState === null) && (t.tag === 30 && u || kd(
        t.child,
        e,
        l,
        a,
        u
      ) && (n = !0));
      t = t.sibling;
    }
    return n;
  }
  function tl(t, e) {
    for (; t !== null; )
      t.tag === 5 ? km(t.stateNode, t.memoizedProps) : (t.tag !== 22 || t.memoizedState === null) && (t.tag === 30 && e || tl(
        t.child,
        e
      )), t = t.sibling;
  }
  function zi(t) {
    if ((t.subtreeFlags & 18874368) !== 0)
      for (t = t.child; t !== null; ) {
        if ((t.tag !== 22 || t.memoizedState === null) && (zi(t), t.tag === 30 && (t.flags & 18874368) !== 0 && t.stateNode.paired)) {
          var e = t.memoizedProps;
          if (e.name == null || e.name === "auto")
            throw Error(c(544));
          var l = e.name;
          e = hl(e.default, e.share), e !== "none" && (ka(
            t,
            l,
            e,
            null,
            !1
          ) || tl(t.child, !1));
        }
        t = t.sibling;
      }
  }
  function Vc(t, e) {
    if (t.tag === 30) {
      var l = t.stateNode, a = t.memoizedProps, u = ml(a, l), n = hl(
        a.default,
        l.paired ? a.share : a.enter
      );
      n !== "none" ? ka(t, u, n, null, !1) ? (zi(t), l.paired || e || nu(t, a.onEnter)) : tl(t.child, !1) : zi(t);
    } else if ((t.subtreeFlags & 33554432) !== 0)
      for (t = t.child; t !== null; )
        Vc(t, e), t = t.sibling;
    else zi(t);
  }
  function Zc(t) {
    if (Te !== null && Te.size !== 0) {
      var e = Te;
      if ((t.subtreeFlags & 18874368) !== 0)
        for (t = t.child; t !== null; ) {
          if (t.tag !== 22 || t.memoizedState === null) {
            if (t.tag === 30 && (t.flags & 18874368) !== 0) {
              var l = t.memoizedProps, a = l.name;
              if (a != null && a !== "auto") {
                var u = e.get(a);
                if (u !== void 0) {
                  var n = hl(
                    l.default,
                    l.share
                  );
                  if (n !== "none" && (ka(
                    t,
                    a,
                    n,
                    null,
                    !1
                  ) ? (n = t.stateNode, u.paired = n, n.paired = u, nu(t, l.onShare)) : tl(t.child, !1)), e.delete(a), e.size === 0) break;
                }
              }
            }
            Zc(t);
          }
          t = t.sibling;
        }
    }
  }
  function wc(t) {
    if (t.tag === 30) {
      var e = t.memoizedProps, l = ml(e, t.stateNode), a = Te !== null ? Te.get(l) : void 0, u = hl(
        e.default,
        a !== void 0 ? e.share : e.exit
      );
      u !== "none" && (ka(t, l, u, null, !1) ? a !== void 0 ? (u = t.stateNode, a.paired = u, u.paired = a, Te.delete(l), nu(t, e.onShare)) : nu(t, e.onExit) : tl(t.child, !1)), Te !== null && Zc(t);
    } else if ((t.subtreeFlags & 33554432) !== 0)
      for (t = t.child; t !== null; )
        wc(t), t = t.sibling;
    else
      Te !== null && Zc(t);
  }
  function Id(t) {
    for (t = t.child; t !== null; ) {
      if (t.tag === 30) {
        var e = t.memoizedProps, l = ml(e, t.stateNode);
        e = hl(e.default, e.update), t.flags &= -5, e !== "none" && ka(
          t,
          l,
          e,
          t.memoizedState = [],
          !1
        );
      } else
        (t.subtreeFlags & 33554432) !== 0 && Id(t);
      t = t.sibling;
    }
  }
  function Kc(t) {
    if ((t.subtreeFlags & 18874368) !== 0)
      for (t = t.child; t !== null; ) {
        if (t.tag !== 22 || t.memoizedState === null) {
          if (t.tag === 30 && (t.flags & 18874368) !== 0) {
            var e = t.stateNode;
            e.paired !== null && (e.paired = null, tl(t.child, !1));
          }
          Kc(t);
        }
        t = t.sibling;
      }
  }
  function _i(t) {
    if (t.tag === 30)
      t.stateNode.paired = null, tl(t.child, !1), Kc(t);
    else if ((t.subtreeFlags & 33554432) !== 0)
      for (t = t.child; t !== null; )
        _i(t), t = t.sibling;
    else Kc(t);
  }
  function Pd(t) {
    for (t = t.child; t !== null; )
      t.tag === 30 ? tl(t.child, !1) : (t.subtreeFlags & 33554432) !== 0 && Pd(t), t = t.sibling;
  }
  function Jc(t, e, l, a, u, n, i) {
    for (var r = !1; e !== null; ) {
      if (e.tag === 5) {
        var d = e.stateNode;
        if (n !== null && se < n.length) {
          var b = n[se], R = Rr(d);
          (b.view || R.view) && (r = !0);
          var D;
          if (D = (t.flags & 4) === 0)
            if (R.clip) D = !0;
            else {
              D = b.rect;
              var S = R.rect;
              D = D.y !== S.y || D.x !== S.x || D.height !== S.height || D.width !== S.width;
            }
          D && (t.flags |= 4), R.abs ? R = !b.abs : (b = b.rect, R = R.rect, R = b.height !== R.height || b.width !== R.width), R && (t.flags |= 32);
        } else t.flags |= 32;
        (t.flags & 4) !== 0 && Wm(
          d,
          se === 0 ? l : l + "_" + se,
          u
        ), r && (t.flags & 4) !== 0 || (Pe === null && (Pe = []), Pe.push(
          d,
          se === 0 ? a : a + "_" + se,
          e.memoizedProps
        )), se++;
      } else (e.tag !== 22 || e.memoizedState === null) && (e.tag === 30 && i ? t.flags |= e.flags & 32 : Jc(
        t,
        e.child,
        l,
        a,
        u,
        n,
        i
      ) && (r = !0));
      e = e.sibling;
    }
    return r;
  }
  function tm(t, e) {
    for (t = t.child; t !== null; ) {
      if (t.tag === 30) {
        var l = t.memoizedProps, a = t.stateNode, u = ml(l, a), n = hl(l.default, l.update), i;
        i = t.memoizedState, t.memoizedState = null, a = t;
        var r = t.child;
        se = 0, u = Jc(
          a,
          r,
          u,
          u,
          n,
          i,
          !1
        ), (t.flags & 4) !== 0 && u && nu(t, l.onUpdate);
      } else
        (t.subtreeFlags & 33554432) !== 0 && tm(t);
      t = t.sibling;
    }
  }
  var Zt = !1, gt = !1, el = !1, $c = !1, em = typeof WeakSet == "function" ? WeakSet : Set, wt = null, ll = !1, Iu = !1, Ri = !1, Fc = !1;
  function ey(t, e, l) {
    if (t = t.containerInfo, br = vu, t = ns(t), Bf(t)) {
      if ("selectionStart" in t)
        var a = {
          start: t.selectionStart,
          end: t.selectionEnd
        };
      else
        t: {
          a = (a = t.ownerDocument) && a.defaultView || window;
          var u = a.getSelection && a.getSelection();
          if (u && u.rangeCount !== 0) {
            a = u.anchorNode;
            var n = u.anchorOffset, i = u.focusNode;
            u = u.focusOffset;
            try {
              a.nodeType, i.nodeType;
            } catch {
              a = null;
              break t;
            }
            var r = 0, d = -1, b = -1, R = 0, D = 0, S = t, z = null;
            e: for (; ; ) {
              for (var q; S !== a || n !== 0 && S.nodeType !== 3 || (d = r + n), S !== i || u !== 0 && S.nodeType !== 3 || (b = r + u), S.nodeType === 3 && (r += S.nodeValue.length), (q = S.firstChild) !== null; )
                z = S, S = q;
              for (; ; ) {
                if (S === t) break e;
                if (z === a && ++R === n && (d = r), z === i && ++D === u && (b = r), (q = S.nextSibling) !== null) break;
                S = z, z = S.parentNode;
              }
              S = q;
            }
            a = d === -1 || b === -1 ? null : { start: d, end: b };
          } else a = null;
        }
      a = a || { start: 0, end: 0 };
    } else a = null;
    for (Tr = { focusedElem: t, selectionRange: a }, vu = !1, l = (l & 335544064) === l, wt = e, e = l ? 9270 : 1024; wt !== null; ) {
      if (t = wt, l && (a = t.deletions, a !== null))
        for (n = 0; n < a.length; n++)
          l && wc(a[n]);
      if (t.alternate === null && (t.flags & 2) !== 0)
        l && Fd(t), Oi(l);
      else {
        if (t.tag === 22) {
          if (a = t.alternate, t.memoizedState !== null) {
            a !== null && a.memoizedState === null && l && wc(a), Oi(l);
            continue;
          } else if (a !== null && a.memoizedState !== null) {
            l && Fd(t), Oi(l);
            continue;
          }
        }
        a = t.child, (t.subtreeFlags & e) !== 0 && a !== null ? (a.return = t, wt = a) : (l && Id(t), Oi(l));
      }
    }
    Te = null;
  }
  function Oi(t) {
    for (; wt !== null; ) {
      var e = wt, l = t, a = e.alternate, u = e.flags;
      switch (e.tag) {
        case 0:
        case 11:
        case 15:
          break;
        case 1:
          if ((u & 1024) !== 0 && a !== null) {
            l = void 0, u = a.memoizedProps, a = a.memoizedState;
            var n = e.stateNode;
            try {
              var i = Ea(
                e.type,
                u
              );
              l = n.getSnapshotBeforeUpdate(
                i,
                a
              ), n.__reactInternalSnapshotBeforeUpdate = l;
            } catch (r) {
              Et(e, e.return, r);
            }
          }
          break;
        case 3:
          if ((u & 1024) !== 0) {
            if (a = e.stateNode.containerInfo, l = a.nodeType, l === 9)
              Nr(a);
            else if (l === 1)
              switch (a.nodeName) {
                case "HEAD":
                case "HTML":
                case "BODY":
                  Nr(a);
                  break;
                default:
                  a.textContent = "";
              }
          }
          break;
        case 5:
        case 26:
        case 27:
        case 6:
        case 4:
        case 17:
          break;
        case 30:
          l && a !== null && (l = ml(
            a.memoizedProps,
            a.stateNode
          ), u = e.memoizedProps, u = hl(u.default, u.update), u !== "none" && ka(
            a,
            l,
            u,
            a.memoizedState = [],
            !0
          ));
          break;
        default:
          if ((u & 1024) !== 0) throw Error(c(163));
      }
      if (a = e.sibling, a !== null) {
        a.return = e.return, wt = a;
        break;
      }
      wt = e.return;
    }
  }
  function lm(t, e, l) {
    var a = l.flags;
    switch (l.tag) {
      case 0:
      case 11:
      case 15:
        al(t, l), a & 4 && Wu(5, l);
        break;
      case 1:
        if (al(t, l), a & 4)
          if (t = l.stateNode, e === null)
            try {
              t.componentDidMount();
            } catch (i) {
              Et(l, l.return, i);
            }
          else {
            var u = Ea(
              l.type,
              e.memoizedProps
            );
            e = e.memoizedState;
            try {
              t.componentDidUpdate(
                u,
                e,
                t.__reactInternalSnapshotBeforeUpdate
              );
            } catch (i) {
              Et(
                l,
                l.return,
                i
              );
            }
          }
        a & 64 && Zd(l), a & 512 && Ie(l, l.return);
        break;
      case 3:
        if (al(t, l), a & 64 && (t = l.updateQueue, t !== null)) {
          if (e = null, l.child !== null)
            switch (l.child.tag) {
              case 27:
              case 5:
                e = l.child.stateNode;
                break;
              case 1:
                e = l.child.stateNode;
            }
          try {
            xs(t, e);
          } catch (i) {
            Et(l, l.return, i);
          }
        }
        break;
      case 27:
        e === null && a & 4 && $d(l);
      case 26:
      case 5:
        al(t, l), e === null && a & 4 && Lc(l), a & 512 && Ie(l, l.return);
        break;
      case 12:
        al(t, l);
        break;
      case 31:
        al(t, l), a & 4 && im(t, l);
        break;
      case 13:
        al(t, l), a & 4 && fm(t, l), a & 64 && (t = l.memoizedState, t !== null && (t = t.dehydrated, t !== null && (l = my.bind(
          null,
          l
        ), $y(t, l))));
        break;
      case 22:
        if (a = l.memoizedState !== null || Zt, !a) {
          var n = e !== null && e.memoizedState !== null || gt;
          e = Zt, u = gt, Zt = a, (gt = n) && !u ? (a = 2, (l.subtreeFlags & 8772) !== 0 && (a |= 1), Xe(
            t,
            l,
            a
          )) : al(t, l), Zt = e, gt = u;
        }
        break;
      case 30:
        al(t, l), a & 512 && Ie(l, l.return);
        break;
      case 7:
        a & 512 && Ie(l, l.return);
      default:
        al(t, l);
    }
  }
  function Wc(t, e) {
    for (t = t.child; t !== null; )
      am(t, e), t = t.sibling;
  }
  function am(t, e) {
    switch (t.tag) {
      case 5:
      case 26:
        try {
          var l = t.stateNode;
          if (e) {
            var a = l.style;
            typeof a.setProperty == "function" ? a.setProperty("display", "none", "important") : a.display = "none";
          } else {
            var u = t.stateNode, n = t.memoizedProps.style, i = n != null && n.hasOwnProperty("display") ? n.display : null;
            u.style.display = i == null || typeof i == "boolean" ? "" : ("" + i).trim();
          }
        } catch (d) {
          Et(t, t.return, d);
        }
        kc(t, e);
        break;
      case 6:
        try {
          t.stateNode.nodeValue = e ? "" : t.memoizedProps, mt = !0;
        } catch (d) {
          Et(t, t.return, d);
        }
        break;
      case 18:
        try {
          var r = t.stateNode;
          e ? Fm(r, !0) : Fm(t.stateNode, !1);
        } catch (d) {
          Et(t, t.return, d);
        }
        break;
      case 22:
      case 23:
        t.memoizedState === null && Wc(t, e);
        break;
      default:
        Wc(t, e);
    }
  }
  function kc(t, e) {
    if (t.subtreeFlags & 67108864)
      for (t = t.child; t !== null; ) {
        t: {
          var l = t, a = e;
          switch (l.tag) {
            case 4:
              am(l, a);
              break t;
            case 22:
              l.memoizedState === null && kc(l, a);
              break t;
            default:
              kc(l, a);
          }
        }
        t = t.sibling;
      }
  }
  function um(t) {
    var e = t.alternate;
    e !== null && (t.alternate = null, um(e)), t.child = null, t.deletions = null, t.sibling = null, t.tag === 5 && (e = t.stateNode, e !== null && Mn(e)), t.stateNode = null, t.return = null, t.dependencies = null, t.memoizedProps = null, t.memoizedState = null, t.pendingProps = null, t.stateNode = null, t.updateQueue = null;
  }
  var At = null, de = !1;
  function Le(t, e, l) {
    for (l = l.child; l !== null; )
      nm(t, e, l), l = l.sibling;
  }
  function nm(t, e, l) {
    if (ye && typeof ye.onCommitFiberUnmount == "function")
      try {
        ye.onCommitFiberUnmount(Tu, l);
      } catch {
      }
    switch (l.tag) {
      case 26:
        gt || kt(l, e), Le(
          t,
          e,
          l
        ), l.memoizedState ? l.memoizedState.count-- : l.stateNode && !gt && (l = l.stateNode, l.parentNode.removeChild(l));
        break;
      case 27:
        gt || kt(l, e), ku(l);
        var a = At, u = de;
        Fl(l.type) && (At = l.stateNode, de = !1), Le(
          t,
          e,
          l
        ), rh(
          l.stateNode,
          l.type,
          l.memoizedProps
        ), At = a, de = u;
        break;
      case 5:
        gt || kt(l, e), ku(l);
      case 6:
        if (l.tag === 6 && ku(l), a = At, u = de, At = null, Le(
          t,
          e,
          l
        ), At = a, de = u, At !== null)
          if (de)
            try {
              (At.nodeType === 9 ? At.body : At.nodeName === "HTML" ? At.ownerDocument.body : At).removeChild(l.stateNode), mt = !0;
            } catch (n) {
              Et(
                l,
                e,
                n
              );
            }
          else
            try {
              At.removeChild(l.stateNode), mt = !0;
            } catch (n) {
              Et(
                l,
                e,
                n
              );
            }
        break;
      case 18:
        At !== null && (de ? (t = At, $m(
          t.nodeType === 9 ? t.body : t.nodeName === "HTML" ? t.ownerDocument.body : t,
          l.stateNode
        ), yu(t)) : $m(At, l.stateNode));
        break;
      case 4:
        a = At, u = de, At = l.stateNode.containerInfo, de = !0, Le(
          t,
          e,
          l
        ), At = a, de = u;
        break;
      case 0:
      case 11:
      case 14:
      case 15:
        Ql(2, l, e), gt || Ql(4, l, e), Le(
          t,
          e,
          l
        );
        break;
      case 1:
        gt || (kt(l, e), a = l.stateNode, typeof a.componentWillUnmount == "function" && wd(
          l,
          e,
          a
        )), Le(
          t,
          e,
          l
        );
        break;
      case 21:
        Le(
          t,
          e,
          l
        );
        break;
      case 22:
        gt = (a = gt) || l.memoizedState !== null, Le(
          t,
          e,
          l
        ), gt = a;
        break;
      case 30:
        kt(l, e), Le(
          t,
          e,
          l
        );
        break;
      case 7:
        gt || kt(l, e), Le(
          t,
          e,
          l
        );
        break;
      default:
        Le(
          t,
          e,
          l
        );
    }
  }
  function im(t, e) {
    if (e.memoizedState === null && (t = e.alternate, t !== null && (t = t.memoizedState, t !== null))) {
      t = t.dehydrated;
      try {
        yu(t);
      } catch (l) {
        Et(e, e.return, l);
      }
    }
  }
  function fm(t, e) {
    if (e.memoizedState === null && (t = e.alternate, t !== null && (t = t.memoizedState, t !== null && (t = t.dehydrated, t !== null))))
      try {
        yu(t);
      } catch (l) {
        Et(e, e.return, l);
      }
  }
  function ly(t) {
    switch (t.tag) {
      case 31:
      case 13:
      case 19:
        var e = t.stateNode;
        return e === null && (e = t.stateNode = new em()), e;
      case 22:
        return t = t.stateNode, e = t._retryCache, e === null && (e = t._retryCache = new em()), e;
      default:
        throw Error(c(435, t.tag));
    }
  }
  function Ai(t, e) {
    var l = ly(t);
    e.forEach(function(a) {
      if (!l.has(a)) {
        l.add(a);
        var u = hy.bind(null, t, a);
        a.then(u, u);
      }
    });
  }
  function ie(t, e, l) {
    var a = e.deletions;
    if (a !== null)
      for (var u = 0; u < a.length; u++) {
        var n = a[u], i = t, r = e, d = r;
        t: for (; d !== null; ) {
          switch (d.tag) {
            case 27:
              if (Fl(d.type)) {
                At = d.stateNode, de = !1;
                break t;
              }
              break;
            case 5:
              At = d.stateNode, de = !1;
              break t;
            case 3:
            case 4:
              At = d.stateNode.containerInfo, de = !0;
              break t;
          }
          d = d.return;
        }
        if (At === null) throw Error(c(160));
        nm(i, r, n), At = null, de = !1, i = n.alternate, i !== null && (i.return = null), n.return = null;
      }
    if (e.subtreeFlags & 13886)
      for (e = e.child; e !== null; )
        cm(e, t, l), e = e.sibling;
  }
  var Ge = null;
  function cm(t, e, l) {
    var a = t.alternate, u = t.flags;
    switch (t.tag) {
      case 0:
      case 11:
      case 14:
      case 15:
        if (u & 4 && (a = t.updateQueue, a = a !== null ? a.events : null, a !== null))
          for (var n = 0; n < a.length; n++) {
            var i = a[n];
            i.ref.impl = i.nextImpl;
          }
        ie(e, t, l), fe(t), u & 4 && (Ql(3, t, t.return), Wu(3, t), Ql(5, t, t.return));
        break;
      case 1:
        ie(e, t, l), fe(t), u & 512 && (gt || a === null || kt(a, a.return)), u & 64 && Zt && (t = t.updateQueue, t !== null && (e = t.callbacks, e !== null && (l = t.shared.hiddenCallbacks, t.shared.hiddenCallbacks = l === null ? e : l.concat(e))));
        break;
      case 26:
        if (n = Ge, ie(e, t, l), fe(t), u & 512 && (gt || a === null || kt(a, a.return)), u & 4)
          if (u = a !== null ? a.memoizedState : null, l = t.memoizedState, a === null)
            if (l === null)
              if (t.stateNode === null)
                if (Zt)
                  t.stateNode = wm(
                    t.type,
                    t.memoizedProps,
                    e.containerInfo,
                    t
                  );
                else {
                  t: {
                    e = t.type, l = t.memoizedProps, u = n.ownerDocument || n;
                    e: switch (e) {
                      case "title":
                        a = u.getElementsByTagName("title")[0], (!a || a[_u] || a[Jt] || a.namespaceURI === "http://www.w3.org/2000/svg" || a.hasAttribute("itemprop")) && (a = u.createElement(e), u.head.insertBefore(
                          a,
                          u.querySelector("head > title")
                        )), It(a, e, l), a[Jt] = t, Qt(a), e = a;
                        break t;
                      case "link":
                        if (n = vh(
                          "link",
                          "href",
                          u
                        ).get(e + (l.href || ""))) {
                          for (i = 0; i < n.length; i++)
                            if (a = n[i], a.getAttribute("href") === (l.href == null || l.href === "" ? null : l.href) && a.getAttribute("rel") === (l.rel == null ? null : l.rel) && a.getAttribute("title") === (l.title == null ? null : l.title) && a.getAttribute("crossorigin") === (l.crossOrigin == null ? null : l.crossOrigin)) {
                              n.splice(i, 1);
                              break e;
                            }
                        }
                        a = u.createElement(e), It(a, e, l), u.head.appendChild(a);
                        break;
                      case "meta":
                        if (n = vh(
                          "meta",
                          "content",
                          u
                        ).get(e + (l.content || ""))) {
                          for (i = 0; i < n.length; i++)
                            if (a = n[i], a.getAttribute("content") === (l.content == null ? null : "" + l.content) && a.getAttribute("name") === (l.name == null ? null : l.name) && a.getAttribute("property") === (l.property == null ? null : l.property) && a.getAttribute("http-equiv") === (l.httpEquiv == null ? null : l.httpEquiv) && a.getAttribute("charset") === (l.charSet == null ? null : l.charSet)) {
                              n.splice(i, 1);
                              break e;
                            }
                        }
                        a = u.createElement(e), It(a, e, l), u.head.appendChild(a);
                        break;
                      default:
                        throw Error(c(468, e));
                    }
                    a[Jt] = t, Qt(a), e = a;
                  }
                  t.stateNode = e;
                }
              else
                Zt || Br(n, t.type, t.stateNode);
            else
              t.stateNode = hh(
                n,
                l,
                t.memoizedProps
              );
          else
            u !== l ? (u === null ? (e = a.stateNode, e === null || gt || e.parentNode.removeChild(e)) : u.count--, l === null ? Zt || Br(n, t.type, t.stateNode) : hh(n, l, t.memoizedProps)) : l === null && t.stateNode !== null && Gc(
              t,
              t.memoizedProps,
              a.memoizedProps
            );
        break;
      case 27:
        ie(e, t, l), fe(t), u & 512 && (gt || a === null || kt(a, a.return)), a !== null && u & 4 && Gc(
          t,
          t.memoizedProps,
          a.memoizedProps
        );
        break;
      case 5:
        if (n = el, el = !1, ie(e, t, l), el = n, fe(t), u & 512 && (gt || a === null || kt(a, a.return)), t.flags & 32) {
          e = t.stateNode;
          try {
            xa(e, ""), mt = !0;
          } catch (R) {
            Et(t, t.return, R);
          }
        }
        u & 4 && t.stateNode != null && (e = t.memoizedProps, Gc(
          t,
          e,
          a !== null ? a.memoizedProps : e
        )), u & 1024 && ($c = !0);
        break;
      case 6:
        if (ie(e, t, l), fe(t), u & 4) {
          if (t.stateNode === null)
            throw Error(c(162));
          e = t.memoizedProps, l = t.stateNode;
          try {
            l.nodeValue = e, mt = !0;
          } catch (R) {
            Et(t, t.return, R);
          }
        }
        break;
      case 3:
        if (mt = !1, Qi = null, n = Ge, Ge = cn(e.containerInfo), ie(e, t, l), Ge = n, fe(t), u & 4 && a !== null && a.memoizedState.isDehydrated)
          try {
            yu(e.containerInfo);
          } catch (R) {
            Et(t, t.return, R);
          }
        $c && ($c = !1, rm(t)), mt = !1;
        break;
      case 4:
        u = el, el = Zt, a = Co(), n = Ge, Ge = cn(
          t.stateNode.containerInfo
        ), ie(e, t, l), fe(t), Ge = n, mt && Iu && (Ri = !0), mt = a, el = u;
        break;
      case 12:
        ie(e, t, l), fe(t);
        break;
      case 31:
        ie(e, t, l), fe(t), u & 4 && (e = t.updateQueue, e !== null && (t.updateQueue = null, Ai(t, e)));
        break;
      case 13:
        ie(e, t, l), fe(t), t.child.flags & 8192 && t.memoizedState !== null != (a !== null && a.memoizedState !== null) && (Di = ve()), u & 4 && (e = t.updateQueue, e !== null && (t.updateQueue = null, Ai(t, e)));
        break;
      case 22:
        n = t.memoizedState !== null, i = a !== null && a.memoizedState !== null;
        var r = Zt, d = gt, b = el;
        Zt = r || n, el = b || n, gt = d || i, ie(e, t, l), gt = d, el = b, Zt = r, fe(t), u & 8192 && (e = t.stateNode, e._visibility = n ? e._visibility & -2 : e._visibility | 1, !n || a === null || i || Zt || gt || (e = i || gt, l = Zt, a = gt, Zt = n || Zt, gt = e, Vl(t, 2), Zt = l, gt = a), !n && el || Wc(t, n)), u & 4 && (e = t.updateQueue, e !== null && (l = e.retryQueue, l !== null && (e.retryQueue = null, Ai(t, l))));
        break;
      case 19:
        ie(e, t, l), fe(t), u & 4 && (e = t.updateQueue, e !== null && (t.updateQueue = null, Ai(t, e)));
        break;
      case 30:
        u & 512 && (gt || a === null || kt(a, a.return)), u = Co(), n = Iu, i = (l & 335544064) === l, r = t.memoizedProps, Iu = i && hl(
          r.default,
          r.update
        ) !== "none", ie(e, t, l), fe(t), i && a !== null && mt && (t.flags |= 4), Iu = n, mt = u;
        break;
      case 21:
        break;
      case 7:
        u & 512 && (gt || a === null || kt(a, a.return)), a && a.stateNode !== null && (a.stateNode._fragmentFiber = t);
      default:
        ie(e, t, l), fe(t);
    }
  }
  function fe(t) {
    var e = t.flags;
    if (e & 2) {
      try {
        for (var l, a = t.return; a !== null; ) {
          if (Jd(a)) {
            l = a;
            break;
          }
          a = a.return;
        }
        a = null;
        for (var u = t.return; u !== null; ) {
          if (Yc(u)) {
            var n = u.stateNode;
            a === null ? a = [n] : a.push(n);
          }
          if (qc(u)) break;
          u = u.return;
        }
        var i = a;
        if (l == null) throw Error(c(160));
        switch (l.tag) {
          case 27:
            var r = l.stateNode, d = Xc(t);
            Ti(
              t,
              d,
              r,
              i
            );
            break;
          case 5:
            var b = l.stateNode;
            l.flags & 32 && (xa(b, ""), l.flags &= -33);
            var R = Xc(t);
            Ti(
              t,
              R,
              b,
              i
            );
            break;
          case 3:
          case 4:
            var D = l.stateNode.containerInfo, S = Xc(t);
            Qc(
              t,
              S,
              D,
              i
            );
            break;
          default:
            throw Error(c(161));
        }
      } catch (z) {
        Et(t, t.return, z);
      }
      t.flags &= -3;
    }
    e & 4096 && (t.flags &= -4097);
  }
  function rm(t) {
    if (t.subtreeFlags & 1024)
      for (t = t.child; t !== null; ) {
        var e = t;
        rm(e), e.tag === 5 && e.flags & 1024 && (e = e.stateNode, vu = !0, e.reset(), vu = !1), t = t.sibling;
      }
  }
  function Ia(t, e) {
    if (e.subtreeFlags & 9270)
      for (e = e.child; e !== null; )
        om(e, t), e = e.sibling;
    else tm(e);
  }
  function om(t, e) {
    var l = t.alternate;
    if (l === null) Vc(t, !1);
    else
      switch (t.tag) {
        case 3:
          if (Fc = ll = !1, Wd(), Ia(e, t), !ll && !Ri) {
            if (t = Pe, t !== null)
              for (var a = 0; a < t.length; a += 3) {
                l = t[a];
                var u = t[a + 1];
                km(l, t[a + 2]), l = l.ownerDocument.documentElement, l !== null && l.animate(
                  { opacity: [0, 0], pointerEvents: ["none", "none"] },
                  {
                    duration: 0,
                    fill: "forwards",
                    pseudoElement: "::view-transition-group(" + u + ")"
                  }
                );
              }
            t = e.containerInfo, t = t.nodeType === 9 ? t.documentElement : t.ownerDocument.documentElement, t !== null && t.style.viewTransitionName === "" && (t.style.viewTransitionName = "none", t.animate(
              { opacity: [0, 0], pointerEvents: ["none", "none"] },
              {
                duration: 0,
                fill: "forwards",
                pseudoElement: "::view-transition-group(root)"
              }
            ), t.animate(
              { width: [0, 0], height: [0, 0] },
              {
                duration: 0,
                fill: "forwards",
                pseudoElement: "::view-transition"
              }
            )), Fc = !0;
          }
          Pe = null;
          break;
        case 5:
          Ia(e, t);
          break;
        case 4:
          a = ll, ll = !1, Ia(e, t), ll && (Ri = !0), ll = a;
          break;
        case 22:
          t.memoizedState === null && (l.memoizedState !== null ? Vc(t, !1) : Ia(e, t));
          break;
        case 30:
          a = ll, u = Wd(), ll = !1, Ia(e, t), ll && (t.flags |= 4);
          var n = t.memoizedProps, i = t.stateNode;
          e = ml(n, i), i = ml(l.memoizedProps, i);
          var r = hl(n.default, n.update);
          r === "none" ? e = !1 : (n = l.memoizedState, l.memoizedState = null, l = t.child, se = 0, e = Jc(
            t,
            l,
            e,
            i,
            r,
            n,
            !0
          ), se !== (n === null ? 0 : n.length) && (t.flags |= 32)), (t.flags & 4) !== 0 && e ? (nu(
            t,
            t.memoizedProps.onUpdate
          ), Pe = u) : u !== null && (u.push.apply(u, Pe), Pe = u), ll = (t.flags & 32) !== 0 ? !0 : a;
          break;
        default:
          Ia(e, t);
      }
  }
  function al(t, e) {
    if (e.subtreeFlags & 8772)
      for (e = e.child; e !== null; )
        lm(t, e.alternate, e), e = e.sibling;
  }
  function Vl(t, e) {
    for (t = t.child; t !== null; ) {
      var l = t, a = e;
      switch (l.tag) {
        case 0:
        case 11:
        case 14:
        case 15:
          Ql(4, l, l.return), Vl(
            l,
            a
          );
          break;
        case 1:
          kt(l, l.return);
          var u = l.stateNode;
          typeof u.componentWillUnmount == "function" && wd(
            l,
            l.return,
            u
          ), Vl(
            l,
            a
          );
          break;
        case 27:
          (a & 2) !== 0 && rh(
            l.stateNode,
            l.type,
            l.memoizedProps
          );
        case 5:
          kt(l, l.return), l.tag !== 5 && l.tag !== 27 || ku(l), Vl(
            l,
            a
          );
          break;
        case 6:
          ku(l);
          break;
        case 26:
          kt(l, l.return), u = l.stateNode, l.memoizedState !== null || u === null || gt || u.parentNode.removeChild(u), Vl(
            l,
            a
          );
          break;
        case 22:
          l.memoizedState === null && Vl(
            l,
            a
          );
          break;
        case 30:
          kt(l, l.return), Vl(
            l,
            a
          );
          break;
        case 7:
          kt(l, l.return);
        default:
          Vl(
            l,
            a
          );
      }
      t = t.sibling;
    }
  }
  function Xe(t, e, l) {
    for (l = (e.subtreeFlags & 8772) !== 0 ? l : l & -2, e = e.child; e !== null; ) {
      var a = e.alternate, u = t, n = e, i = n.flags, r = (l & 1) !== 0;
      switch (n.tag) {
        case 0:
        case 11:
        case 15:
          Xe(
            u,
            n,
            l
          ), Wu(4, n);
          break;
        case 1:
          if (Xe(
            u,
            n,
            l
          ), a = n, u = a.stateNode, typeof u.componentDidMount == "function")
            try {
              u.componentDidMount();
            } catch (R) {
              Et(a, a.return, R);
            }
          if (a = n, u = a.updateQueue, u !== null) {
            var d = a.stateNode;
            try {
              var b = u.shared.hiddenCallbacks;
              if (b !== null)
                for (u.shared.hiddenCallbacks = null, u = 0; u < b.length; u++)
                  Us(b[u], d);
            } catch (R) {
              Et(a, a.return, R);
            }
          }
          r && i & 64 && Zd(n), Ie(n, n.return);
          break;
        case 27:
          (l & 2) !== 0 && $d(n);
        case 5:
          n.tag !== 5 && n.tag !== 27 || Kd(n), Xe(
            u,
            n,
            l
          ), r && a === null && i & 4 && Lc(n), Ie(n, n.return);
          break;
        case 6:
          Kd(n);
          break;
        case 26:
          d = n.stateNode, n.memoizedState !== null || d === null || Zt || Br(
            cn(d.ownerDocument),
            n.type,
            d
          ), Xe(
            u,
            n,
            l
          ), r && a === null && i & 4 && Lc(n), Ie(n, n.return);
          break;
        case 12:
          Xe(
            u,
            n,
            l
          );
          break;
        case 31:
          Xe(
            u,
            n,
            l
          ), r && i & 4 && im(u, n);
          break;
        case 13:
          Xe(
            u,
            n,
            l
          ), r && i & 4 && fm(u, n);
          break;
        case 22:
          n.memoizedState === null && Xe(
            u,
            n,
            l
          ), Ie(n, n.return);
          break;
        case 30:
          Xe(
            u,
            n,
            l
          ), Ie(n, n.return);
          break;
        case 7:
          Ie(n, n.return);
        default:
          Xe(
            u,
            n,
            l
          );
      }
      e = e.sibling;
    }
  }
  function Ic(t, e) {
    var l = null;
    t !== null && t.memoizedState !== null && t.memoizedState.cachePool !== null && (l = t.memoizedState.cachePool.pool), t = null, e.memoizedState !== null && e.memoizedState.cachePool !== null && (t = e.memoizedState.cachePool.pool), t !== l && (t != null && t.refCount++, l != null && qu(l));
  }
  function Pc(t, e) {
    t = null, e.alternate !== null && (t = e.alternate.memoizedState.cache), e = e.memoizedState.cache, e !== t && (e.refCount++, t != null && qu(t));
  }
  function Ue(t, e, l, a) {
    var u = (l & 335544064) === l;
    if (e.subtreeFlags & (u ? 10262 : 10256))
      for (e = e.child; e !== null; )
        sm(
          t,
          e,
          l,
          a
        ), e = e.sibling;
    else u && Pd(e);
  }
  function sm(t, e, l, a) {
    var u = (l & 335544064) === l;
    u && e.alternate === null && e.return !== null && e.return.alternate !== null && _i(e);
    var n = e.flags;
    switch (e.tag) {
      case 0:
      case 11:
      case 15:
        Ue(
          t,
          e,
          l,
          a
        ), n & 2048 && Wu(9, e);
        break;
      case 1:
        Ue(
          t,
          e,
          l,
          a
        );
        break;
      case 3:
        Ue(
          t,
          e,
          l,
          a
        ), u && Fc && (t = t.containerInfo, t = t.nodeType === 9 ? t.body : t.nodeName === "HTML" ? t.ownerDocument.body : t, t.style.viewTransitionName === "root" && (t.style.viewTransitionName = ""), t = t.ownerDocument.documentElement, t !== null && t.style.viewTransitionName === "none" && (t.style.viewTransitionName = "")), n & 2048 && (n = null, e.alternate !== null && (n = e.alternate.memoizedState.cache), e = e.memoizedState.cache, e !== n && (e.refCount++, n != null && qu(n)));
        break;
      case 12:
        if (n & 2048) {
          Ue(
            t,
            e,
            l,
            a
          ), n = e.stateNode;
          try {
            var i = e.memoizedProps, r = i.id, d = i.onPostCommit;
            typeof d == "function" && d(
              r,
              e.alternate === null ? "mount" : "update",
              n.passiveEffectDuration,
              -0
            );
          } catch (b) {
            Et(e, e.return, b);
          }
        } else
          Ue(
            t,
            e,
            l,
            a
          );
        break;
      case 31:
        Ue(
          t,
          e,
          l,
          a
        );
        break;
      case 13:
        Ue(
          t,
          e,
          l,
          a
        );
        break;
      case 23:
        break;
      case 22:
        i = e.stateNode, r = e.alternate, e.memoizedState !== null ? (u && r !== null && r.memoizedState === null && _i(r), i._visibility & 2 ? Ue(
          t,
          e,
          l,
          a
        ) : Pu(
          t,
          e
        )) : (u && r !== null && r.memoizedState !== null && _i(e), i._visibility & 2 ? Ue(
          t,
          e,
          l,
          a
        ) : (i._visibility |= 2, Pa(
          t,
          e,
          l,
          a,
          (e.subtreeFlags & 10256) !== 0 || !1
        ))), n & 2048 && Ic(r, e);
        break;
      case 24:
        Ue(
          t,
          e,
          l,
          a
        ), n & 2048 && Pc(e.alternate, e);
        break;
      case 30:
        u && (n = e.alternate, n !== null && (tl(n.child, !0), tl(e.child, !0))), Ue(
          t,
          e,
          l,
          a
        );
        break;
      default:
        Ue(
          t,
          e,
          l,
          a
        );
    }
  }
  function Pa(t, e, l, a, u) {
    for (u = u && ((e.subtreeFlags & 10256) !== 0 || !1), e = e.child; e !== null; ) {
      var n = t, i = e, r = l, d = a, b = i.flags;
      switch (i.tag) {
        case 0:
        case 11:
        case 15:
          Pa(
            n,
            i,
            r,
            d,
            u
          ), Wu(8, i);
          break;
        case 23:
          break;
        case 22:
          var R = i.stateNode;
          i.memoizedState !== null ? R._visibility & 2 ? Pa(
            n,
            i,
            r,
            d,
            u
          ) : Pu(
            n,
            i
          ) : (R._visibility |= 2, Pa(
            n,
            i,
            r,
            d,
            u
          )), u && b & 2048 && Ic(
            i.alternate,
            i
          );
          break;
        case 24:
          Pa(
            n,
            i,
            r,
            d,
            u
          ), u && b & 2048 && Pc(i.alternate, i);
          break;
        default:
          Pa(
            n,
            i,
            r,
            d,
            u
          );
      }
      e = e.sibling;
    }
  }
  function Pu(t, e) {
    if (e.subtreeFlags & 10256)
      for (e = e.child; e !== null; ) {
        var l = t, a = e, u = a.flags;
        switch (a.tag) {
          case 22:
            Pu(l, a), u & 2048 && Ic(
              a.alternate,
              a
            );
            break;
          case 24:
            Pu(l, a), u & 2048 && Pc(a.alternate, a);
            break;
          default:
            Pu(l, a);
        }
        e = e.sibling;
      }
  }
  var ba = 8192;
  function Ta(t, e, l) {
    if (t.subtreeFlags & ba)
      for (t = t.child; t !== null; )
        dm(
          t,
          e,
          l
        ), t = t.sibling;
  }
  function dm(t, e, l) {
    switch (t.tag) {
      case 26:
        Ta(
          t,
          e,
          l
        ), t.flags & ba && (t.memoizedState !== null ? cg(
          l,
          Ge,
          t.memoizedState,
          t.memoizedProps
        ) : (t = t.stateNode, (e & 335544128) === e && Eh(l, t)));
        break;
      case 5:
        Ta(
          t,
          e,
          l
        ), t.flags & ba && (t = t.stateNode, (e & 335544128) === e && Eh(l, t));
        break;
      case 3:
      case 4:
        var a = Ge;
        Ge = cn(t.stateNode.containerInfo), Ta(
          t,
          e,
          l
        ), Ge = a;
        break;
      case 22:
        t.memoizedState === null && (a = t.alternate, a !== null && a.memoizedState !== null ? (a = ba, ba = 16777216, Ta(
          t,
          e,
          l
        ), ba = a) : Ta(
          t,
          e,
          l
        ));
        break;
      case 30:
        if ((t.flags & ba) !== 0 && (a = t.memoizedProps.name, a != null && a !== "auto")) {
          var u = t.stateNode;
          u.paired = null, Te === null && (Te = /* @__PURE__ */ new Map()), Te.set(a, u);
        }
        Ta(
          t,
          e,
          l
        );
        break;
      default:
        Ta(
          t,
          e,
          l
        );
    }
  }
  function mm(t) {
    var e = t.alternate;
    if (e !== null && (t = e.child, t !== null)) {
      e.child = null;
      do
        e = t.sibling, t.sibling = null, t = e;
      while (t !== null);
    }
  }
  function tn(t) {
    var e = t.deletions;
    if ((t.flags & 16) !== 0) {
      if (e !== null)
        for (var l = 0; l < e.length; l++) {
          var a = e[l];
          wt = a, vm(
            a,
            t
          );
        }
      mm(t);
    }
    if (t.subtreeFlags & 10256)
      for (t = t.child; t !== null; )
        hm(t), t = t.sibling;
  }
  function hm(t) {
    switch (t.tag) {
      case 0:
      case 11:
      case 15:
        tn(t), t.flags & 2048 && Ql(9, t, t.return);
        break;
      case 3:
        tn(t);
        break;
      case 12:
        tn(t);
        break;
      case 22:
        var e = t.stateNode;
        t.memoizedState !== null && e._visibility & 2 && (t.return === null || t.return.tag !== 13) ? (e._visibility &= -3, Ni(t)) : tn(t);
        break;
      default:
        tn(t);
    }
  }
  function Ni(t) {
    var e = t.deletions;
    if ((t.flags & 16) !== 0) {
      if (e !== null)
        for (var l = 0; l < e.length; l++) {
          var a = e[l];
          wt = a, vm(
            a,
            t
          );
        }
      mm(t);
    }
    for (t = t.child; t !== null; ) {
      switch (e = t, e.tag) {
        case 0:
        case 11:
        case 15:
          Ql(8, e, e.return), Ni(e);
          break;
        case 22:
          l = e.stateNode, l._visibility & 2 && (l._visibility &= -3, Ni(e));
          break;
        default:
          Ni(e);
      }
      t = t.sibling;
    }
  }
  function vm(t, e) {
    for (; wt !== null; ) {
      var l = wt;
      switch (l.tag) {
        case 0:
        case 11:
        case 15:
          Ql(8, l, e);
          break;
        case 23:
        case 22:
          if (l.memoizedState !== null && l.memoizedState.cachePool !== null) {
            var a = l.memoizedState.cachePool.pool;
            a != null && a.refCount++;
          }
          break;
        case 24:
          qu(l.memoizedState.cache);
      }
      if (a = l.child, a !== null) a.return = l, wt = a;
      else
        t: for (l = t; wt !== null; ) {
          a = wt;
          var u = a.sibling, n = a.return;
          if (um(a), a === l) {
            wt = null;
            break t;
          }
          if (u !== null) {
            u.return = n, wt = u;
            break t;
          }
          wt = n;
        }
    }
  }
  var ay = {
    getCacheForType: function(t) {
      var e = $t(qt), l = e.data.get(t);
      return l === void 0 && (l = t(), e.data.set(t, l)), l;
    },
    cacheSignal: function() {
      return $t(qt).controller.signal;
    }
  }, uy = typeof WeakMap == "function" ? WeakMap : Map, vt = 0, zt = null, nt = null, ft = 0, St = 0, pe = null, Zl = !1, tu = !1, tr = !1, zl = 0, Ut = 0, wl = 0, pa = 0, Ci = 0, ze = 0, eu = 0, en = null, me = null, er = !1, Di = 0, ym = 0, Mi = 1 / 0, Ui = null, Kl = null, Ct = 0, Qe = null, za = null, ul = 0, lr = 0, ar = null, gm = null, lu = null, au = null, uu = null, ln = 0, xi = null;
  function _e() {
    return (vt & 2) !== 0 && ft !== 0 ? ft & -ft : V.T !== null ? mr() : bo();
  }
  function Sm() {
    if (ze === 0)
      if ((ft & 536870912) === 0 || lt) {
        var t = An;
        An <<= 1, (An & 3932160) === 0 && (An = 262144), ze = t;
      } else ze = 536870912;
    return t = Ft.current, t !== null && (t.flags |= 32), ze;
  }
  function nu(t, e) {
    if (e != null) {
      var l = t.stateNode, a = l.ref;
      a === null && (a = l.ref = Im(
        ml(t.memoizedProps, l)
      )), au === null && (au = []), au.push(e.bind(null, a));
    }
  }
  function he(t, e, l) {
    (t === zt && (St === 2 || St === 9) || t.cancelPendingCommit !== null) && (iu(t, 0), Jl(
      t,
      ft,
      ze,
      !1
    )), zu(t, l), ((vt & 2) === 0 || t !== zt) && (t === zt && ((vt & 2) === 0 && (pa |= l), Ut === 4 && Jl(
      t,
      ft,
      ze,
      !1
    )), nl(t));
  }
  function Em(t, e, l) {
    if ((vt & 6) !== 0) throw Error(c(327));
    var a = !l && (e & 127) === 0 && (e & t.expiredLanes) === 0 || pu(t, e), u = a ? fy(t, e) : nr(t, e, !0), n = a;
    do {
      if (u === 0) {
        tu && !a && Jl(t, e, 0, !1);
        break;
      } else {
        if (l = t.current.alternate, n && !ny(l)) {
          u = nr(t, e, !1), n = !1;
          continue;
        }
        if (u === 2) {
          if (n = e, t.errorRecoveryDisabledLanes & n)
            var i = 0;
          else
            i = t.pendingLanes & -536870913, i = i !== 0 ? i : i & 536870912 ? 536870912 : 0;
          if (i !== 0) {
            e = i;
            t: {
              var r = t;
              u = en;
              var d = r.current.memoizedState.isDehydrated;
              if (d && (iu(r, i).flags |= 256), i = nr(
                r,
                i,
                !1
              ), i !== 2 && i !== 6) {
                if (tr && !d) {
                  r.errorRecoveryDisabledLanes |= n, pa |= n, u = 4;
                  break t;
                }
                n = me, me = u, n !== null && (me === null ? me = n : me.push.apply(
                  me,
                  n
                ));
              }
              u = i;
            }
            if (n = !1, u !== 2) continue;
          }
        }
        if (u === 1) {
          iu(t, 0), Jl(t, e, 0, !0);
          break;
        }
        t: {
          switch (a = t, n = u, n) {
            case 0:
            case 1:
              throw Error(c(345));
            case 4:
              if ((e & 4194048) !== e && (e & 62914560) !== e)
                break;
            case 6:
              Jl(
                a,
                e,
                ze,
                !Zl
              );
              break t;
            case 2:
              me = null;
              break;
            case 3:
            case 5:
              break;
            default:
              throw Error(c(329));
          }
          if ((e & 62914560) === e && (u = Di + 300 - ve(), 10 < u)) {
            if (Jl(
              a,
              e,
              ze,
              !Zl
            ), Cn(a, 0, !0) !== 0) break t;
            ul = e, a.timeoutHandle = _r(
              bm.bind(
                null,
                a,
                l,
                me,
                Ui,
                er,
                e,
                ze,
                pa,
                eu,
                Zl,
                n,
                "Throttled",
                -0,
                0
              ),
              u
            );
            break t;
          }
          bm(
            a,
            l,
            me,
            Ui,
            er,
            e,
            ze,
            pa,
            eu,
            Zl,
            n,
            null,
            -0,
            0
          );
        }
      }
      break;
    } while (!0);
    nl(t);
  }
  function bm(t, e, l, a, u, n, i, r, d, b, R, D, S, z) {
    t.timeoutHandle = -1;
    var q = e.subtreeFlags, Q = (n & 335544064) === n;
    if (D = null, (Q || q & 8192 || (q & 16785408) === 16785408) && (D = {
      stylesheets: null,
      count: 0,
      imgCount: 0,
      imgBytes: 0,
      suspenseyImages: [],
      waitingForImages: !0,
      waitingForViewTransition: !1,
      unsuspend: Fe
    }, Te = null, dm(
      e,
      n,
      D
    ), Q && (q = D, Q = t.containerInfo, Q = (Q.nodeType === 9 ? Q : Q.ownerDocument).__reactViewTransition, Q != null && (q.count++, q.waitingForViewTransition = !0, q = sn.bind(q), Q.finished.then(q, q))), q = (n & 62914560) === n ? Di - ve() : (n & 4194048) === n ? ym - ve() : 0, q = rg(
      D,
      q
    ), q !== null)) {
      ul = n, t.cancelPendingCommit = q(
        Nm.bind(
          null,
          t,
          e,
          n,
          l,
          a,
          u,
          i,
          r,
          d,
          b,
          R,
          D,
          null,
          S,
          z
        )
      ), Jl(t, n, i, !b);
      return;
    }
    Nm(
      t,
      e,
      n,
      l,
      a,
      u,
      i,
      r,
      d,
      b,
      R,
      D
    );
  }
  function ny(t) {
    for (var e = t; ; ) {
      var l = e.tag;
      if ((l === 0 || l === 11 || l === 15) && e.flags & 16384 && (l = e.updateQueue, l !== null && (l = l.stores, l !== null)))
        for (var a = 0; a < l.length; a++) {
          var u = l[a], n = u.getSnapshot;
          u = u.value;
          try {
            if (!Ee(n(), u)) return !1;
          } catch {
            return !1;
          }
        }
      if (l = e.child, e.subtreeFlags & 16384 && l !== null)
        l.return = e, e = l;
      else {
        if (e === t) break;
        for (; e.sibling === null; ) {
          if (e.return === null || e.return === t) return !0;
          e = e.return;
        }
        e.sibling.return = e.return, e = e.sibling;
      }
    }
    return !0;
  }
  function Jl(t, e, l, a) {
    e = vo(t, e), e &= ~Ci, e &= ~pa, t.suspendedLanes |= e, t.pingedLanes &= ~e, a && (t.warmLanes |= e), a = t.expirationTimes;
    for (var u = e; 0 < u; ) {
      var n = 31 - ge(u), i = 1 << n;
      a[n] = -1, u &= ~i;
    }
    l !== 0 && go(t, l, e);
  }
  function Hi() {
    return (vt & 6) === 0 ? (an(0), !1) : !0;
  }
  function ur() {
    if (nt !== null) {
      if (St === 0)
        var t = nt.return;
      else
        t = nt, gl = oa = null, dc(t), Ka = null, Gu = 0, t = nt;
      for (; t !== null; )
        Vd(t.alternate, t), t = t.return;
      nt = null;
    }
  }
  function iu(t, e) {
    var l = t.timeoutHandle;
    return l !== -1 && (t.timeoutHandle = -1, Cy(l)), l = t.cancelPendingCommit, l !== null && (t.cancelPendingCommit = null, l()), ul = 0, ur(), zt = t, nt = l = vl(t.current, null), ft = e, St = 0, pe = null, Zl = !1, tu = pu(t, e), tr = !1, eu = ze = Ci = pa = wl = Ut = 0, me = en = null, er = !1, zl = vo(t, e), Qn(), l;
  }
  function Tm(t, e) {
    P = null, V.H = mi, e === wa || e === Pn ? (e = Ns(), St = 3) : e === Pf ? (e = Ns(), St = 4) : St = e === Ac ? 8 : e !== null && typeof e == "object" && typeof e.then == "function" ? 6 : 1, pe = e, nt === null && (Ut = 1, hi(
      t,
      Ne(e, t.current)
    ));
  }
  function pm() {
    var t = Ft.current;
    return t === null ? !0 : (ft & 4194048) === ft ? le === null : (ft & 62914560) === ft || (ft & 536870912) !== 0 ? t === le : !1;
  }
  function zm() {
    var t = V.H;
    return V.H = mi, t === null ? mi : t;
  }
  function _m() {
    var t = V.A;
    return V.A = ay, t;
  }
  function Bi() {
    Ut = 4, Zl || (ft & 4194048) !== ft && Ft.current !== null || (tu = !0), (wl & 134217727) === 0 && (pa & 134217727) === 0 || zt === null || Jl(
      zt,
      ft,
      ze,
      !1
    );
  }
  function nr(t, e, l) {
    var a = vt;
    vt |= 2;
    var u = zm(), n = _m();
    (zt !== t || ft !== e) && (Ui = null, iu(t, e)), e = !1;
    var i = Ut;
    t: do
      try {
        if (St !== 0 && nt !== null) {
          var r = nt, d = pe;
          switch (St) {
            case 8:
              ur(), i = 6;
              break t;
            case 3:
            case 2:
            case 9:
            case 6:
              Ft.current === null && (e = !0);
              var b = St;
              if (St = 0, pe = null, fu(t, r, d, b), l && tu) {
                i = 0;
                break t;
              }
              break;
            default:
              b = St, St = 0, pe = null, fu(t, r, d, b);
          }
        }
        iy(), i = Ut;
        break;
      } catch (R) {
        Tm(t, R);
      }
    while (!0);
    return e && t.shellSuspendCounter++, gl = oa = null, vt = a, V.H = u, V.A = n, nt === null && (zt = null, ft = 0, Qn()), i;
  }
  function iy() {
    for (; nt !== null; ) Rm(nt);
  }
  function fy(t, e) {
    var l = vt;
    vt |= 2;
    var a = zm(), u = _m();
    zt !== t || ft !== e ? (Ui = null, Mi = ve() + 500, iu(t, e)) : tu = pu(
      t,
      e
    );
    t: do
      try {
        if (St !== 0 && nt !== null) {
          e = nt;
          var n = pe;
          e: switch (St) {
            case 1:
              St = 0, pe = null, fu(t, e, n, 1);
              break;
            case 2:
            case 9:
              if (Os(n)) {
                St = 0, pe = null, Om(e);
                break;
              }
              e = function() {
                St !== 2 && St !== 9 || zt !== t || (St = 7), nl(t);
              }, n.then(e, e);
              break t;
            case 3:
              St = 7;
              break t;
            case 4:
              St = 5;
              break t;
            case 7:
              Os(n) ? (St = 0, pe = null, Om(e)) : (St = 0, pe = null, fu(t, e, n, 7));
              break;
            case 5:
              var i = null;
              switch (nt.tag) {
                case 26:
                  i = nt.memoizedState;
                case 5:
                case 27:
                  var r = nt;
                  if (i ? gh(i) : r.stateNode.complete) {
                    St = 0, pe = null;
                    var d = r.sibling;
                    if (d !== null) nt = d;
                    else {
                      var b = r.return;
                      b !== null ? (nt = b, ji(b)) : nt = null;
                    }
                    break e;
                  }
              }
              St = 0, pe = null, fu(t, e, n, 5);
              break;
            case 6:
              St = 0, pe = null, fu(t, e, n, 6);
              break;
            case 8:
              ur(), Ut = 6;
              break t;
            default:
              throw Error(c(462));
          }
        }
        cy();
        break;
      } catch (R) {
        Tm(t, R);
      }
    while (!0);
    return gl = oa = null, V.H = a, V.A = u, vt = l, nt !== null ? 0 : (zt = null, ft = 0, Qn(), Ut);
  }
  function cy() {
    for (; nt !== null && !Rv(); )
      Rm(nt);
  }
  function Rm(t) {
    var e = Xd(t.alternate, t, zl);
    t.memoizedProps = t.pendingProps, e === null ? ji(t) : nt = e;
  }
  function Om(t) {
    var e = t, l = e.alternate;
    switch (e.tag) {
      case 15:
      case 0:
        e = Hd(
          l,
          e,
          e.pendingProps,
          e.type,
          void 0,
          ft
        );
        break;
      case 11:
        e = Hd(
          l,
          e,
          e.pendingProps,
          e.type.render,
          e.ref,
          ft
        );
        break;
      case 5:
        dc(e);
        var a = e;
        a === Vt && (lt ? ($n(a), a.tag === 5 && a.stateNode != null && (Rt = a.stateNode)) : ($n(a), lt = !0));
      default:
        Vd(l, e), e = nt = vs(e, zl), e = Xd(l, e, zl);
    }
    t.memoizedProps = t.pendingProps, e === null ? ji(t) : nt = e;
  }
  function fu(t, e, l, a) {
    gl = oa = null, dc(e), Ka = null, Gu = 0;
    var u = e.return;
    try {
      if (F0(
        t,
        u,
        e,
        l,
        ft
      )) {
        Ut = 1, hi(
          t,
          Ne(l, t.current)
        ), nt = null;
        return;
      }
    } catch (n) {
      if (u !== null) throw nt = u, n;
      Ut = 1, hi(
        t,
        Ne(l, t.current)
      ), nt = null;
      return;
    }
    e.flags & 32768 ? (lt || a === 1 ? t = !0 : tu || (ft & 536870912) !== 0 ? t = !1 : (Zl = t = !0, (a === 2 || a === 9 || a === 3 || a === 6) && (a = Ft.current, a !== null && a.tag === 13 && (a.flags |= 16384))), Am(e, t)) : ji(e);
  }
  function ji(t) {
    var e = t;
    do {
      if ((e.flags & 32768) !== 0) {
        Am(
          e,
          Zl
        );
        return;
      }
      t = e.return;
      var l = P0(
        e.alternate,
        e,
        zl
      );
      if (l !== null) {
        nt = l;
        return;
      }
      if (e = e.sibling, e !== null) {
        nt = e;
        return;
      }
      nt = e = t;
    } while (e !== null);
    Ut === 0 && (Ut = 5);
  }
  function Am(t, e) {
    do {
      var l = ty(t.alternate, t);
      if (l !== null) {
        l.flags &= 32767, nt = l;
        return;
      }
      if (l = t.return, l !== null && (l.flags |= 32768, l.subtreeFlags = 0, l.deletions = null), !e && (t = t.sibling, t !== null)) {
        nt = t;
        return;
      }
      nt = t = l;
    } while (t !== null);
    Ut = 6, nt = null;
  }
  function Nm(t, e, l, a, u, n, i, r, d, b, R, D) {
    t.cancelPendingCommit = null;
    do
      qi();
    while (Ct !== 0);
    if ((vt & 6) !== 0) throw Error(c(327));
    if (e !== null) {
      if (e === t.current) throw Error(c(177));
      t === zt && (nt = zt = null, ft = 0), za = e, Qe = t, ul = l, ar = u, gm = a, ry(
        t,
        e,
        l,
        i,
        r,
        d,
        D
      );
    }
  }
  function ry(t, e, l, a, u, n, i) {
    var r = e.lanes | e.childLanes;
    if (lr = r, r |= Gf, Bv(
      t,
      l,
      r,
      a,
      u,
      n
    ), au = null, (l & 335544064) === l ? (uu = q0(t), a = 10262) : (uu = null, a = 10256), (e.subtreeFlags & a) !== 0 || (e.flags & a) !== 0 ? (t.callbackNode = null, t.callbackPriority = 0, vy(Rn, function() {
      return rr(), null;
    })) : (t.callbackNode = null, t.callbackPriority = 0), pi = !1, a = (e.flags & 13878) !== 0, (e.subtreeFlags & 13878) !== 0 || a) {
      a = V.T, V.T = null, u = k.p, k.p = 2, n = vt, vt |= 4;
      try {
        ey(t, e, l);
      } finally {
        vt = n, k.p = u, V.T = a;
      }
    }
    Ct = 1, pi ? lu = By(
      i,
      t.containerInfo,
      uu,
      ir,
      fr,
      sy,
      cr,
      rr,
      oy
    ) : (ir(), fr(), cr());
  }
  function oy(t) {
    if (Ct !== 0) {
      var e = Qe.onRecoverableError;
      e(t, { componentStack: null });
    }
  }
  function sy() {
    Ct === 3 && (Ct = 0, om(za, Qe), Ct = 4);
  }
  function ir() {
    if (Ct === 1) {
      Ct = 0;
      var t = Qe, e = za, l = ul, a = (e.flags & 13878) !== 0;
      if ((e.subtreeFlags & 13878) !== 0 || a) {
        a = V.T, V.T = null;
        var u = k.p;
        k.p = 2;
        var n = vt;
        vt |= 4;
        try {
          Iu = Ri = !1, cm(e, t, l), l = Tr;
          var i = ns(t.containerInfo), r = l.focusedElem, d = l.selectionRange;
          if (i !== r && r && r.ownerDocument && us(
            r.ownerDocument.documentElement,
            r
          )) {
            if (d !== null && Bf(r)) {
              var b = d.start, R = d.end;
              if (R === void 0 && (R = b), "selectionStart" in r)
                r.selectionStart = b, r.selectionEnd = Math.min(
                  R,
                  r.value.length
                );
              else {
                var D = r.ownerDocument || document, S = D && D.defaultView || window;
                if (S.getSelection) {
                  var z = S.getSelection(), q = r.textContent.length, Q = Math.min(d.start, q), tt = d.end === void 0 ? Q : Math.min(d.end, q);
                  !z.extend && Q > tt && (i = tt, tt = Q, Q = i);
                  var E = as(
                    r,
                    Q
                  ), v = as(
                    r,
                    tt
                  );
                  if (E && v && (z.rangeCount !== 1 || z.anchorNode !== E.node || z.anchorOffset !== E.offset || z.focusNode !== v.node || z.focusOffset !== v.offset)) {
                    var p = D.createRange();
                    p.setStart(E.node, E.offset), z.removeAllRanges(), Q > tt ? (z.addRange(p), z.extend(v.node, v.offset)) : (p.setEnd(v.node, v.offset), z.addRange(p));
                  }
                }
              }
            }
            for (D = [], z = r; z = z.parentNode; )
              z.nodeType === 1 && D.push({
                element: z,
                left: z.scrollLeft,
                top: z.scrollTop
              });
            for (typeof r.focus == "function" && r.focus(), r = 0; r < D.length; r++) {
              var C = D[r];
              C.element.scrollLeft = C.left, C.element.scrollTop = C.top;
            }
          }
          vu = !!br, Tr = br = null;
        } finally {
          vt = n, k.p = u, V.T = a;
        }
      }
      t.current = e, Ct = 2;
    }
  }
  function fr() {
    if (Ct === 2) {
      Ct = 0;
      var t = Qe, e = za, l = (e.flags & 8772) !== 0;
      if ((e.subtreeFlags & 8772) !== 0 || l) {
        l = V.T, V.T = null;
        var a = k.p;
        k.p = 2;
        var u = vt;
        vt |= 4;
        try {
          lm(t, e.alternate, e);
        } finally {
          vt = u, k.p = a, V.T = l;
        }
      }
      Ct = 3;
    }
  }
  function cr() {
    if (Ct === 4 || Ct === 3) {
      Ct = 0;
      var t = lu;
      lu = null, Ov();
      var e = Qe, l = za, a = ul, u = gm, n = (a & 335544064) === a ? 10262 : 10256;
      if ((l.subtreeFlags & n) !== 0 || (l.flags & n) !== 0 ? Ct = 5 : (Ct = 0, za = Qe = null, Cm(e, e.pendingLanes)), n = e.pendingLanes, n === 0 && (Kl = null), gf(a), l = l.stateNode, ye && typeof ye.onCommitFiberRoot == "function")
        try {
          ye.onCommitFiberRoot(
            Tu,
            l,
            void 0,
            (l.current.flags & 128) === 128
          );
        } catch {
        }
      if (u !== null) {
        l = V.T, n = k.p, k.p = 2, V.T = null;
        try {
          for (var i = e.onRecoverableError, r = 0; r < u.length; r++) {
            var d = u[r];
            i(d.value, {
              componentStack: d.stack
            });
          }
        } finally {
          V.T = l, k.p = n;
        }
      }
      if (u = au, i = uu, uu = null, u !== null && (au = null, i === null && (i = []), t !== null))
        for (d = 0; d < u.length; d++)
          l = (0, u[d])(
            i
          ), l !== void 0 && t.finished.finally(l);
      (ul & 3) !== 0 && qi(), nl(e), n = e.pendingLanes, (a & 261930) !== 0 && (n & 42) !== 0 ? e === xi ? ln++ : (ln = 0, xi = e) : (ln = 0, xi = null), an(0);
    }
  }
  function Cm(t, e) {
    (t.pooledCacheLanes &= e) === 0 && (e = t.pooledCache, e != null && (t.pooledCache = null, qu(e)));
  }
  function qi() {
    return lu !== null && (lu.skipTransition(), lu = null), ir(), fr(), cr(), rr();
  }
  function rr() {
    if (Ct !== 5) return !1;
    var t = Qe, e = lr;
    lr = 0;
    var l = gf(ul), a = V.T, u = k.p;
    try {
      k.p = 32 > l ? 32 : l, V.T = null, l = ar, ar = null;
      var n = Qe, i = ul;
      if (Ct = 0, za = Qe = null, ul = 0, (vt & 6) !== 0) throw Error(c(331));
      var r = vt;
      if (vt |= 4, hm(n.current), sm(
        n,
        n.current,
        i,
        l
      ), vt = r, an(0, !1), ye && typeof ye.onPostCommitFiberRoot == "function")
        try {
          ye.onPostCommitFiberRoot(Tu, n);
        } catch {
        }
      return !0;
    } finally {
      k.p = u, V.T = a, Cm(t, e);
    }
  }
  function Dm(t, e, l) {
    e = Ne(l, e), e = Oc(t.stateNode, e, 2), t = Yl(t, e, 2), t !== null && (zu(t, 2), nl(t));
  }
  function Et(t, e, l) {
    if (t.tag === 3)
      Dm(t, t, l);
    else
      for (; e !== null; ) {
        if (e.tag === 3) {
          Dm(
            e,
            t,
            l
          );
          break;
        } else if (e.tag === 1) {
          var a = e.stateNode;
          if (typeof e.type.getDerivedStateFromError == "function" || typeof a.componentDidCatch == "function" && (Kl === null || !Kl.has(a))) {
            t = Ne(l, t), l = Od(2), a = Yl(e, l, 2), a !== null && (Ad(
              l,
              a,
              e,
              t
            ), zu(a, 2), nl(a));
            break;
          }
        }
        e = e.return;
      }
  }
  function or(t, e, l) {
    var a = t.pingCache;
    if (a === null) {
      a = t.pingCache = new uy();
      var u = /* @__PURE__ */ new Set();
      a.set(e, u);
    } else
      u = a.get(e), u === void 0 && (u = /* @__PURE__ */ new Set(), a.set(e, u));
    u.has(l) || (tr = !0, u.add(l), t = dy.bind(null, t, e, l), e.then(t, t));
  }
  function dy(t, e, l) {
    var a = t.pingCache;
    a !== null && a.delete(e), t.pingedLanes |= t.suspendedLanes & l, t.warmLanes &= ~l, zt === t && (ft & l) === l && ((Ut === 4 || Ut === 3 && (ft & 62914560) === ft && 300 > ve() - Di) && (vt & 2) === 0 ? iu(t, 0) : Ci |= l, eu === ft && (eu = 0)), nl(t);
  }
  function Mm(t, e) {
    e === 0 && (e = yo()), t = fa(t, e), t !== null && (zu(t, e), nl(t));
  }
  function my(t) {
    var e = t.memoizedState, l = 0;
    e !== null && (l = e.retryLane), Mm(t, l);
  }
  function hy(t, e) {
    var l = 0;
    switch (t.tag) {
      case 31:
      case 13:
        var a = t.stateNode, u = t.memoizedState;
        u !== null && (l = u.retryLane);
        break;
      case 19:
        a = t.stateNode;
        break;
      case 22:
        a = t.stateNode._retryCache;
        break;
      default:
        throw Error(c(314));
    }
    a !== null && a.delete(e), Mm(t, l);
  }
  function vy(t, e) {
    return mf(t, e);
  }
  var cu = null, ru = null, sr = !1, Yi = !1, dr = !1, $l = 0;
  function nl(t) {
    t !== ru && t.next === null && (ru === null ? cu = ru = t : ru = ru.next = t), Yi = !0, sr || (sr = !0, gy());
  }
  function an(t, e) {
    if (!dr && Yi) {
      dr = !0;
      do
        for (var l = !1, a = cu; a !== null; ) {
          if (t !== 0) {
            var u = a.pendingLanes;
            if (u === 0) var n = 0;
            else {
              var i = a.suspendedLanes, r = a.pingedLanes;
              n = (1 << 31 - ge(42 | t) + 1) - 1, n &= u & ~(i & ~r), n = n & 201326741 ? n & 201326741 | 1 : n ? n | 2 : 0;
            }
            n !== 0 && (l = !0, Bm(a, n));
          } else
            n = ft, n = Cn(
              a,
              a === zt ? n : 0,
              a.cancelPendingCommit !== null || a.timeoutHandle !== -1
            ), (n & 3) === 0 || pu(a, n) || (l = !0, Bm(a, n));
          a = a.next;
        }
      while (l);
      dr = !1;
    }
  }
  function yy() {
    Um();
  }
  function Um() {
    Yi = sr = !1;
    var t = 0;
    $l !== 0 && Ny() && (t = $l);
    for (var e = ve(), l = null, a = cu; a !== null; ) {
      var u = a.next, n = xm(a, e);
      n === 0 ? (a.next = null, l === null ? cu = u : l.next = u, u === null && (ru = l)) : (l = a, (t !== 0 || (n & 3) !== 0) && (Yi = !0)), a = u;
    }
    Ct !== 0 && Ct !== 5 || an(t), $l !== 0 && ($l = 0);
  }
  function xm(t, e) {
    for (var l = t.suspendedLanes, a = t.pingedLanes, u = t.expirationTimes, n = t.pendingLanes & -62914561; 0 < n; ) {
      var i = 31 - ge(n), r = 1 << i, d = u[i];
      d === -1 ? ((r & l) === 0 || (r & a) !== 0) && (u[i] = Hv(r, e)) : d <= e && (t.expiredLanes |= r), n &= ~r;
    }
    if (e = zt, l = ft, l = Cn(
      t,
      t === e ? l : 0,
      t.cancelPendingCommit !== null || t.timeoutHandle !== -1
    ), a = t.callbackNode, l === 0 || t === e && (St === 2 || St === 9) || t.cancelPendingCommit !== null)
      return a !== null && a !== null && hf(a), t.callbackNode = null, t.callbackPriority = 0;
    if ((l & 3) === 0 || pu(t, l)) {
      if (e = l & -l, e === t.callbackPriority) return e;
      switch (a !== null && hf(a), gf(l)) {
        case 2:
        case 8:
          l = mo;
          break;
        case 32:
          l = Rn;
          break;
        case 268435456:
          l = ho;
          break;
        default:
          l = Rn;
      }
      return a = Hm.bind(null, t), l = mf(l, a), t.callbackPriority = e, t.callbackNode = l, e;
    }
    return a !== null && a !== null && hf(a), t.callbackPriority = 2, t.callbackNode = null, 2;
  }
  function Hm(t, e) {
    if (Ct !== 0 && Ct !== 5)
      return t.callbackNode = null, t.callbackPriority = 0, null;
    var l = t.callbackNode;
    if (qi() && t.callbackNode !== l)
      return null;
    var a = ft;
    return a = Cn(
      t,
      t === zt ? a : 0,
      t.cancelPendingCommit !== null || t.timeoutHandle !== -1
    ), a === 0 ? null : (Em(t, a, e), xm(t, ve()), t.callbackNode != null && t.callbackNode === l ? Hm.bind(null, t) : null);
  }
  function Bm(t, e) {
    if (qi()) return null;
    Em(t, e, !0);
  }
  function gy() {
    Dy(function() {
      (vt & 6) !== 0 ? mf(
        so,
        yy
      ) : Um();
    });
  }
  function mr() {
    if ($l === 0) {
      var t = ma;
      t === 0 && (t = On, On <<= 1, (On & 261888) === 0 && (On = 256)), $l = t;
    }
    return $l;
  }
  function jm(t) {
    return t == null || typeof t == "symbol" || typeof t == "boolean" ? null : typeof t == "function" ? t : Hn(t);
  }
  function Sy(t, e, l, a, u) {
    if (e === "submit" && l && l.stateNode === u) {
      var n = jm(
        (u[re] || null).action
      ), i = a.submitter;
      i && (e = (e = i[re] || null) ? jm(e.formAction) : i.getAttribute("formAction"), e !== null && (n = e, i = null));
      var r = new Yn(
        "action",
        "action",
        null,
        a,
        u
      );
      t.push({
        event: r,
        listeners: [
          {
            instance: null,
            listener: function() {
              if (a.defaultPrevented) {
                if ($l !== 0) {
                  var d = new FormData(u, i);
                  Tc(
                    l,
                    {
                      pending: !0,
                      data: d,
                      method: u.method,
                      action: n
                    },
                    null,
                    d
                  );
                }
              } else
                typeof n == "function" && (r.preventDefault(), d = new FormData(u, i), Tc(
                  l,
                  {
                    pending: !0,
                    data: d,
                    method: u.method,
                    action: n
                  },
                  n,
                  d
                ));
            },
            currentTarget: u
          }
        ]
      });
    }
  }
  for (var hr = 0; hr < Lf.length; hr++) {
    var vr = Lf[hr], Ey = vr.toLowerCase(), by = vr[0].toUpperCase() + vr.slice(1);
    Ye(
      Ey,
      "on" + by
    );
  }
  Ye(cs, "onAnimationEnd"), Ye(rs, "onAnimationIteration"), Ye(os, "onAnimationStart"), Ye("dblclick", "onDoubleClick"), Ye("focusin", "onFocus"), Ye("focusout", "onBlur"), Ye(C0, "onTransitionRun"), Ye(D0, "onTransitionStart"), Ye(M0, "onTransitionCancel"), Ye(ss, "onTransitionEnd"), Ma("onMouseEnter", ["mouseout", "mouseover"]), Ma("onMouseLeave", ["mouseout", "mouseover"]), Ma("onPointerEnter", ["pointerout", "pointerover"]), Ma("onPointerLeave", ["pointerout", "pointerover"]), ua(
    "onChange",
    "change click focusin focusout input keydown keyup selectionchange".split(" ")
  ), ua(
    "onSelect",
    "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(
      " "
    )
  ), ua("onBeforeInput", [
    "compositionend",
    "keypress",
    "textInput",
    "paste"
  ]), ua(
    "onCompositionEnd",
    "compositionend focusout keydown keypress keyup mousedown".split(" ")
  ), ua(
    "onCompositionStart",
    "compositionstart focusout keydown keypress keyup mousedown".split(" ")
  ), ua(
    "onCompositionUpdate",
    "compositionupdate focusout keydown keypress keyup mousedown".split(" ")
  );
  var un = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(
    " "
  ), Ty = new Set(
    "beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(un)
  );
  function qm(t, e) {
    e = (e & 4) !== 0;
    for (var l = 0; l < t.length; l++) {
      var a = t[l], u = a.event;
      a = a.listeners;
      t: {
        var n = void 0;
        if (e)
          for (var i = a.length - 1; 0 <= i; i--) {
            var r = a[i], d = r.instance, b = r.currentTarget;
            if (r = r.listener, d !== n && u.isPropagationStopped())
              break t;
            n = r, u.currentTarget = b;
            try {
              n(u);
            } catch (R) {
              Xn(R);
            }
            u.currentTarget = null, n = d;
          }
        else
          for (i = 0; i < a.length; i++) {
            if (r = a[i], d = r.instance, b = r.currentTarget, r = r.listener, d !== n && u.isPropagationStopped())
              break t;
            n = r, u.currentTarget = b;
            try {
              n(u);
            } catch (R) {
              Xn(R);
            }
            u.currentTarget = null, n = d;
          }
      }
    }
  }
  function it(t, e) {
    var l = e[po];
    l === void 0 && (l = e[po] = /* @__PURE__ */ new Set());
    var a = t + "__bubble";
    l.has(a) || (Ym(e, t, 2, !1), l.add(a));
  }
  function yr(t, e, l) {
    var a = 0;
    e && (a |= 4), Ym(
      l,
      t,
      a,
      e
    );
  }
  var Li = "_reactListening" + Math.random().toString(36).slice(2);
  function gr(t) {
    if (!t[Li]) {
      t[Li] = !0, Ro.forEach(function(l) {
        l !== "selectionchange" && (Ty.has(l) || yr(l, !1, t), yr(l, !0, t));
      });
      var e = t.nodeType === 9 ? t : t.ownerDocument;
      e === null || e[Li] || (e[Li] = !0, yr("selectionchange", !1, e));
    }
  }
  function Ym(t, e, l, a) {
    switch (Ah(e)) {
      case 2:
        var u = mg;
        break;
      case 8:
        u = hg;
        break;
      default:
        u = qr;
    }
    l = u.bind(
      null,
      e,
      l,
      t
    ), u = void 0, !Rf || e !== "touchstart" && e !== "touchmove" && e !== "wheel" || (u = !0), a ? u !== void 0 ? t.addEventListener(e, l, {
      capture: !0,
      passive: u
    }) : t.addEventListener(e, l, !0) : u !== void 0 ? t.addEventListener(e, l, {
      passive: u
    }) : t.addEventListener(e, l, !1);
  }
  function Sr(t, e, l, a, u) {
    var n = a;
    if ((e & 1) === 0 && (e & 2) === 0 && a !== null)
      t: for (; ; ) {
        if (a === null) return;
        var i = a.tag;
        if (i === 3 || i === 4) {
          var r = a.stateNode.containerInfo;
          if (r === u) break;
          if (i === 4)
            for (i = a.return; i !== null; ) {
              var d = i.tag;
              if ((d === 3 || d === 4) && i.stateNode.containerInfo === u)
                return;
              i = i.return;
            }
          for (; r !== null; ) {
            if (i = aa(r), i === null) return;
            if (d = i.tag, d === 5 || d === 6 || d === 26 || d === 27) {
              a = n = i;
              continue t;
            }
            r = r.parentNode;
          }
        }
        a = a.return;
      }
    Yo(function() {
      var b = n, R = zf(l), D = [];
      t: {
        var S = ds.get(t);
        if (S !== void 0) {
          var z = Yn, q = t;
          switch (t) {
            case "keypress":
              if (jn(l) === 0) break t;
            case "keydown":
            case "keyup":
              z = n0;
              break;
            case "focusin":
              q = "focus", z = Cf;
              break;
            case "focusout":
              q = "blur", z = Cf;
              break;
            case "beforeblur":
            case "afterblur":
              z = Cf;
              break;
            case "click":
              if (l.button === 2) break t;
            case "auxclick":
            case "dblclick":
            case "mousedown":
            case "mousemove":
            case "mouseup":
            case "mouseout":
            case "mouseover":
            case "contextmenu":
              z = Xo;
              break;
            case "drag":
            case "dragend":
            case "dragenter":
            case "dragexit":
            case "dragleave":
            case "dragover":
            case "dragstart":
            case "drop":
              z = Jv;
              break;
            case "touchcancel":
            case "touchend":
            case "touchmove":
            case "touchstart":
              z = o0;
              break;
            case cs:
            case rs:
            case os:
              z = Wv;
              break;
            case ss:
              z = d0;
              break;
            case "scroll":
            case "scrollend":
              z = wv;
              break;
            case "wheel":
              z = h0;
              break;
            case "copy":
            case "cut":
            case "paste":
              z = Iv;
              break;
            case "gotpointercapture":
            case "lostpointercapture":
            case "pointercancel":
            case "pointerdown":
            case "pointermove":
            case "pointerout":
            case "pointerover":
            case "pointerup":
              z = Vo;
              break;
            case "submit":
              z = c0;
              break;
            case "toggle":
            case "beforetoggle":
              z = y0;
          }
          var Q = (e & 4) !== 0, tt = !Q && (t === "scroll" || t === "scrollend"), E = Q ? S !== null ? S + "Capture" : null : S;
          Q = [];
          for (var v = b, p; v !== null; ) {
            var C = v;
            if (p = C.stateNode, C = C.tag, C !== 5 && C !== 26 && C !== 27 || p === null || E === null || (C = Ou(v, E), C != null && Q.push(
              nn(v, C, p)
            )), tt) break;
            v = v.return;
          }
          0 < Q.length && (S = new z(
            S,
            q,
            null,
            l,
            R
          ), D.push({ event: S, listeners: Q }));
        }
      }
      if ((e & 7) === 0) {
        t: {
          if (z = t === "mouseover" || t === "pointerover", S = t === "mouseout" || t === "pointerout", z && l !== pf && (q = l.relatedTarget || l.fromElement) && (aa(q) || q[Na]))
            break t;
          (S || z) && (q = R.window === R ? R : (z = R.ownerDocument) ? z.defaultView || z.parentWindow : window, S ? (z = l.relatedTarget || l.toElement, S = b, z = z ? aa(z) : null, z !== null && (tt = y(z), Q = z.tag, z !== tt || Q !== 5 && Q !== 27 && Q !== 6) && (z = null)) : (S = null, z = b), S !== z && (Q = Xo, C = "onMouseLeave", E = "onMouseEnter", v = "mouse", (t === "pointerout" || t === "pointerover") && (Q = Vo, C = "onPointerLeave", E = "onPointerEnter", v = "pointer"), tt = S == null ? q : Ru(S), p = z == null ? q : Ru(z), q = new Q(
            C,
            v + "leave",
            S,
            l,
            R
          ), q.target = tt, q.relatedTarget = p, C = null, aa(R) === b && (Q = new Q(
            E,
            v + "enter",
            z,
            l,
            R
          ), Q.target = p, Q.relatedTarget = tt, C = Q), tt = C, Q = S && z ? Dt(
            S,
            z,
            py
          ) : null, S !== null && Lm(
            D,
            q,
            S,
            Q,
            !1
          ), z !== null && tt !== null && Lm(
            D,
            tt,
            z,
            Q,
            !0
          )));
        }
        t: {
          if (S = b ? Ru(b) : window, z = S.nodeName && S.nodeName.toLowerCase(), z === "select" || z === "input" && S.type === "file")
            var Y = ko;
          else if (Fo(S))
            if (Io)
              Y = O0;
            else {
              Y = _0;
              var ct = z0;
            }
          else
            z = S.nodeName, !z || z.toLowerCase() !== "input" || S.type !== "checkbox" && S.type !== "radio" ? b && Tf(b.elementType) && (Y = ko) : Y = R0;
          if (Y && (Y = Y(t, b))) {
            Wo(
              D,
              Y,
              l,
              R
            );
            break t;
          }
          ct && ct(t, S, b);
        }
        switch (ct = b ? Ru(b) : window, t) {
          case "focusin":
            (Fo(ct) || ct.contentEditable === "true") && (qa = ct, jf = b, Hu = null);
            break;
          case "focusout":
            Hu = jf = qa = null;
            break;
          case "mousedown":
            qf = !0;
            break;
          case "contextmenu":
          case "mouseup":
          case "dragend":
            qf = !1, is(D, l, R);
            break;
          case "selectionchange":
            if (N0) break;
          case "keydown":
          case "keyup":
            is(D, l, R);
        }
        var Z;
        if (Mf)
          t: {
            switch (t) {
              case "compositionstart":
                var J = "onCompositionStart";
                break t;
              case "compositionend":
                J = "onCompositionEnd";
                break t;
              case "compositionupdate":
                J = "onCompositionUpdate";
                break t;
            }
            J = void 0;
          }
        else
          ja ? Jo(t, l) && (J = "onCompositionEnd") : t === "keydown" && l.keyCode === 229 && (J = "onCompositionStart");
        J && (Zo && l.locale !== "ko" && (ja || J !== "onCompositionStart" ? J === "onCompositionEnd" && ja && (Z = Lo()) : (Cl = R, Of = "value" in Cl ? Cl.value : Cl.textContent, ja = !0)), ct = Gi(b, J), 0 < ct.length && (J = new Qo(
          J,
          t,
          null,
          l,
          R
        ), D.push({ event: J, listeners: ct }), Z ? J.data = Z : (Z = $o(l), Z !== null && (J.data = Z)))), (Z = S0 ? E0(t, l) : b0(t, l)) && (J = Gi(b, "onBeforeInput"), 0 < J.length && (ct = new Qo(
          "onBeforeInput",
          "beforeinput",
          null,
          l,
          R
        ), D.push({
          event: ct,
          listeners: J
        }), ct.data = Z)), Sy(
          D,
          t,
          b,
          l,
          R
        );
      }
      qm(D, e);
    });
  }
  function nn(t, e, l) {
    return {
      instance: t,
      listener: e,
      currentTarget: l
    };
  }
  function Gi(t, e) {
    for (var l = e + "Capture", a = []; t !== null; ) {
      var u = t, n = u.stateNode;
      if (u = u.tag, u !== 5 && u !== 26 && u !== 27 || n === null || (u = Ou(t, l), u != null && a.unshift(
        nn(t, u, n)
      ), u = Ou(t, e), u != null && a.push(
        nn(t, u, n)
      )), t.tag === 3) return a;
      t = t.return;
    }
    return [];
  }
  function py(t) {
    if (t === null) return null;
    do
      t = t.return;
    while (t && t.tag !== 5 && t.tag !== 27);
    return t || null;
  }
  function Lm(t, e, l, a, u) {
    for (var n = e._reactName, i = []; l !== null && l !== a; ) {
      var r = l, d = r.alternate, b = r.stateNode;
      if (r = r.tag, d !== null && d === a) break;
      r !== 5 && r !== 26 && r !== 27 || b === null || (d = b, u ? (b = Ou(l, n), b != null && i.unshift(
        nn(l, b, d)
      )) : u || (b = Ou(l, n), b != null && i.push(
        nn(l, b, d)
      ))), l = l.return;
    }
    i.length !== 0 && t.push({ event: e, listeners: i });
  }
  var zy = /\r\n?/g, _y = /\u0000|\uFFFD/g;
  function Gm(t) {
    return (typeof t == "string" ? t : "" + t).replace(zy, `
`).replace(_y, "");
  }
  function Xm(t, e) {
    return e = Gm(e), Gm(t) === e;
  }
  function bt(t, e, l, a, u, n) {
    switch (l) {
      case "children":
        if (typeof a == "string")
          e === "body" || e === "textarea" && a === "" || xa(t, a);
        else if (typeof a == "number" || typeof a == "bigint")
          e !== "body" && xa(t, "" + a);
        else return;
        break;
      case "className":
        xn(t, "class", a);
        break;
      case "tabIndex":
        xn(t, "tabindex", a);
        break;
      case "dir":
      case "role":
      case "viewBox":
      case "width":
      case "height":
        xn(t, l, a);
        break;
      case "style":
        jo(t, a, n);
        return;
      case "data":
        if (e !== "object") {
          xn(t, "data", a);
          break;
        }
      case "src":
      case "href":
        if (a === "" && (e !== "a" || l !== "href")) {
          t.removeAttribute(l);
          break;
        }
        if (a == null || typeof a == "function" || typeof a == "symbol" || typeof a == "boolean") {
          t.removeAttribute(l);
          break;
        }
        a = Hn(a), t.setAttribute(l, a);
        break;
      case "action":
      case "formAction":
        if (typeof a == "function") {
          t.setAttribute(
            l,
            "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')"
          );
          break;
        } else
          typeof n == "function" && (l === "formAction" ? (e !== "input" && bt(t, e, "name", u.name, u, null), bt(
            t,
            e,
            "formEncType",
            u.formEncType,
            u,
            null
          ), bt(
            t,
            e,
            "formMethod",
            u.formMethod,
            u,
            null
          ), bt(
            t,
            e,
            "formTarget",
            u.formTarget,
            u,
            null
          )) : (bt(t, e, "encType", u.encType, u, null), bt(t, e, "method", u.method, u, null), bt(t, e, "target", u.target, u, null)));
        if (a == null || typeof a == "symbol" || typeof a == "boolean") {
          t.removeAttribute(l);
          break;
        }
        a = Hn(a), t.setAttribute(l, a);
        break;
      case "onClick":
        a != null && (t.onclick = Fe);
        return;
      case "onScroll":
        a != null && it("scroll", t);
        return;
      case "onScrollEnd":
        a != null && it("scrollend", t);
        return;
      case "dangerouslySetInnerHTML":
        if (a != null) {
          if (typeof a != "object" || !("__html" in a))
            throw Error(c(61));
          if (l = a.__html, l != null) {
            if (u.children != null) throw Error(c(60));
            n?.__html !== l && (t.innerHTML = l);
          }
        }
        break;
      case "multiple":
        t.multiple = a && typeof a != "function" && typeof a != "symbol";
        break;
      case "muted":
        t.muted = a && typeof a != "function" && typeof a != "symbol";
        break;
      case "suppressContentEditableWarning":
      case "suppressHydrationWarning":
      case "defaultValue":
      case "defaultChecked":
      case "innerHTML":
      case "ref":
        break;
      case "autoFocus":
        break;
      case "xlinkHref":
        if (a == null || typeof a == "function" || typeof a == "boolean" || typeof a == "symbol") {
          t.removeAttribute("xlink:href");
          break;
        }
        l = Hn(a), t.setAttributeNS(
          "http://www.w3.org/1999/xlink",
          "xlink:href",
          l
        );
        break;
      case "contentEditable":
      case "spellCheck":
      case "draggable":
      case "value":
      case "autoReverse":
      case "externalResourcesRequired":
      case "focusable":
      case "preserveAlpha":
        a != null && typeof a != "function" && typeof a != "symbol" ? t.setAttribute(l, a) : t.removeAttribute(l);
        break;
      case "inert":
      case "allowFullScreen":
      case "async":
      case "autoPlay":
      case "controls":
      case "credentialless":
      case "default":
      case "defer":
      case "disabled":
      case "disablePictureInPicture":
      case "disableRemotePlayback":
      case "formNoValidate":
      case "hidden":
      case "loop":
      case "noModule":
      case "noValidate":
      case "open":
      case "playsInline":
      case "readOnly":
      case "required":
      case "reversed":
      case "scoped":
      case "seamless":
      case "itemScope":
        a && typeof a != "function" && typeof a != "symbol" ? t.setAttribute(l, "") : t.removeAttribute(l);
        break;
      case "capture":
      case "download":
        a === !0 ? t.setAttribute(l, "") : a !== !1 && a != null && typeof a != "function" && typeof a != "symbol" ? t.setAttribute(l, a) : t.removeAttribute(l);
        break;
      case "cols":
      case "rows":
      case "size":
      case "span":
        a != null && typeof a != "function" && typeof a != "symbol" && !isNaN(a) && 1 <= a ? t.setAttribute(l, a) : t.removeAttribute(l);
        break;
      case "rowSpan":
      case "start":
        a == null || typeof a == "function" || typeof a == "symbol" || isNaN(a) ? t.removeAttribute(l) : t.setAttribute(l, a);
        break;
      case "popover":
        it("beforetoggle", t), it("toggle", t), Un(t, "popover", a);
        break;
      case "xlinkActuate":
        sl(
          t,
          "http://www.w3.org/1999/xlink",
          "xlink:actuate",
          a
        );
        break;
      case "xlinkArcrole":
        sl(
          t,
          "http://www.w3.org/1999/xlink",
          "xlink:arcrole",
          a
        );
        break;
      case "xlinkRole":
        sl(
          t,
          "http://www.w3.org/1999/xlink",
          "xlink:role",
          a
        );
        break;
      case "xlinkShow":
        sl(
          t,
          "http://www.w3.org/1999/xlink",
          "xlink:show",
          a
        );
        break;
      case "xlinkTitle":
        sl(
          t,
          "http://www.w3.org/1999/xlink",
          "xlink:title",
          a
        );
        break;
      case "xlinkType":
        sl(
          t,
          "http://www.w3.org/1999/xlink",
          "xlink:type",
          a
        );
        break;
      case "xmlBase":
        sl(
          t,
          "http://www.w3.org/XML/1998/namespace",
          "xml:base",
          a
        );
        break;
      case "xmlLang":
        sl(
          t,
          "http://www.w3.org/XML/1998/namespace",
          "xml:lang",
          a
        );
        break;
      case "xmlSpace":
        sl(
          t,
          "http://www.w3.org/XML/1998/namespace",
          "xml:space",
          a
        );
        break;
      case "is":
        Un(t, "is", a);
        break;
      case "innerText":
      case "textContent":
        return;
      default:
        if (!(2 < l.length) || l[0] !== "o" && l[0] !== "O" || l[1] !== "n" && l[1] !== "N")
          l = Vv.get(l) || l, Un(t, l, a);
        else return;
    }
    mt = !0;
  }
  function Er(t, e, l, a, u, n) {
    switch (l) {
      case "style":
        jo(t, a, n);
        return;
      case "dangerouslySetInnerHTML":
        if (a != null) {
          if (typeof a != "object" || !("__html" in a))
            throw Error(c(61));
          if (l = a.__html, l != null) {
            if (u.children != null) throw Error(c(60));
            n?.__html !== l && (t.innerHTML = l);
          }
        }
        break;
      case "children":
        if (typeof a == "string") xa(t, a);
        else if (typeof a == "number" || typeof a == "bigint")
          xa(t, "" + a);
        else return;
        break;
      case "onScroll":
        a != null && it("scroll", t);
        return;
      case "onScrollEnd":
        a != null && it("scrollend", t);
        return;
      case "onClick":
        a != null && (t.onclick = Fe);
        return;
      case "suppressContentEditableWarning":
      case "suppressHydrationWarning":
      case "innerHTML":
      case "ref":
        return;
      case "innerText":
      case "textContent":
        return;
      default:
        if (!Oo.hasOwnProperty(l))
          t: {
            if (l[0] === "o" && l[1] === "n" && (u = l.endsWith("Capture"), n = l.slice(2, u ? l.length - 7 : void 0), e = t[re] || null, e = e != null ? e[l] : null, typeof e == "function" && t.removeEventListener(n, e, u), typeof a == "function")) {
              typeof e != "function" && e !== null && (l in t ? t[l] = null : t.hasAttribute(l) && t.removeAttribute(l)), t.addEventListener(n, a, u);
              break t;
            }
            mt = !0, l in t ? t[l] = a : a === !0 ? t.setAttribute(l, "") : Un(t, l, a);
          }
        return;
    }
    mt = !0;
  }
  function It(t, e, l) {
    switch (e) {
      case "div":
      case "span":
      case "svg":
      case "path":
      case "a":
      case "g":
      case "p":
      case "li":
        break;
      case "img":
        it("error", t), it("load", t);
        var a = !1, u = !1, n;
        for (n in l)
          if (l.hasOwnProperty(n)) {
            var i = l[n];
            if (i != null)
              switch (n) {
                case "src":
                  a = !0;
                  break;
                case "srcSet":
                  u = !0;
                  break;
                case "children":
                case "dangerouslySetInnerHTML":
                  throw Error(c(137, e));
                default:
                  bt(t, e, n, i, l, null);
              }
          }
        u && bt(t, e, "srcSet", l.srcSet, l, null), a && bt(t, e, "src", l.src, l, null);
        return;
      case "input":
        it("invalid", t);
        var r = n = i = u = null, d = null, b = null;
        for (a in l)
          if (l.hasOwnProperty(a)) {
            var R = l[a];
            if (R != null)
              switch (a) {
                case "name":
                  u = R;
                  break;
                case "type":
                  i = R;
                  break;
                case "checked":
                  d = R;
                  break;
                case "defaultChecked":
                  b = R;
                  break;
                case "value":
                  n = R;
                  break;
                case "defaultValue":
                  r = R;
                  break;
                case "children":
                case "dangerouslySetInnerHTML":
                  if (R != null)
                    throw Error(c(137, e));
                  break;
                default:
                  bt(t, e, a, R, l, null);
              }
          }
        Uo(
          t,
          n,
          r,
          d,
          b,
          i,
          u,
          !1
        );
        return;
      case "select":
        it("invalid", t), a = i = n = null;
        for (u in l)
          if (l.hasOwnProperty(u) && (r = l[u], r != null))
            switch (u) {
              case "value":
                n = r;
                break;
              case "defaultValue":
                i = r;
                break;
              case "multiple":
                a = r;
              default:
                bt(t, e, u, r, l, null);
            }
        e = n, l = i, t.multiple = !!a, e != null ? Ua(t, !!a, e, !1) : l != null && Ua(t, !!a, l, !0);
        return;
      case "textarea":
        it("invalid", t), n = u = a = null;
        for (i in l)
          if (l.hasOwnProperty(i) && (r = l[i], r != null))
            switch (i) {
              case "value":
                a = r;
                break;
              case "defaultValue":
                u = r;
                break;
              case "children":
                n = r;
                break;
              case "dangerouslySetInnerHTML":
                if (r != null) throw Error(c(91));
                break;
              default:
                bt(t, e, i, r, l, null);
            }
        Ho(t, a, u, n);
        return;
      case "option":
        for (d in l)
          l.hasOwnProperty(d) && (a = l[d], a != null) && (d === "selected" ? t.selected = a && typeof a != "function" && typeof a != "symbol" : bt(t, e, d, a, l, null));
        return;
      case "dialog":
        it("beforetoggle", t), it("toggle", t), it("cancel", t), it("close", t);
        break;
      case "iframe":
      case "object":
        it("load", t);
        break;
      case "video":
      case "audio":
        for (a = 0; a < un.length; a++)
          it(un[a], t);
        break;
      case "image":
        it("error", t), it("load", t);
        break;
      case "details":
        it("toggle", t);
        break;
      case "embed":
      case "source":
      case "link":
        it("error", t), it("load", t);
      case "area":
      case "base":
      case "br":
      case "col":
      case "hr":
      case "keygen":
      case "meta":
      case "param":
      case "track":
      case "wbr":
      case "menuitem":
        for (b in l)
          if (l.hasOwnProperty(b) && (a = l[b], a != null))
            switch (b) {
              case "children":
              case "dangerouslySetInnerHTML":
                throw Error(c(137, e));
              default:
                bt(t, e, b, a, l, null);
            }
        return;
      default:
        if (Tf(e)) {
          for (R in l)
            l.hasOwnProperty(R) && (a = l[R], a !== void 0 && Er(
              t,
              e,
              R,
              a,
              l,
              void 0
            ));
          return;
        }
    }
    for (r in l)
      l.hasOwnProperty(r) && (a = l[r], a != null && bt(t, e, r, a, l, null));
  }
  var Ry = {};
  function Oy(t, e, l, a) {
    switch (e) {
      case "div":
      case "span":
      case "svg":
      case "path":
      case "a":
      case "g":
      case "p":
      case "li":
        break;
      case "input":
        var u = null, n = null, i = null, r = null, d = null, b = null, R = null;
        for (z in l) {
          var D = l[z];
          if (l.hasOwnProperty(z) && D != null)
            switch (z) {
              case "checked":
                break;
              case "value":
                break;
              case "defaultValue":
                d = D;
              default:
                a.hasOwnProperty(z) || bt(t, e, z, null, a, D);
            }
        }
        for (var S in a) {
          var z = a[S];
          if (D = l[S], a.hasOwnProperty(S) && (z != null || D != null))
            switch (S) {
              case "type":
                z !== D && (mt = !0), n = z;
                break;
              case "name":
                z !== D && (mt = !0), u = z;
                break;
              case "checked":
                z !== D && (mt = !0), b = z;
                break;
              case "defaultChecked":
                z !== D && (mt = !0), R = z;
                break;
              case "value":
                z !== D && (mt = !0), i = z;
                break;
              case "defaultValue":
                z !== D && (mt = !0), r = z;
                break;
              case "children":
              case "dangerouslySetInnerHTML":
                if (z != null)
                  throw Error(c(137, e));
                break;
              default:
                z !== D && bt(
                  t,
                  e,
                  S,
                  z,
                  a,
                  D
                );
            }
        }
        Ef(
          t,
          i,
          r,
          d,
          b,
          R,
          n,
          u
        );
        return;
      case "select":
        z = i = r = S = null;
        for (n in l)
          if (d = l[n], l.hasOwnProperty(n) && d != null)
            switch (n) {
              case "value":
                break;
              case "multiple":
                z = d;
              default:
                a.hasOwnProperty(n) || bt(
                  t,
                  e,
                  n,
                  null,
                  a,
                  d
                );
            }
        for (u in a)
          if (n = a[u], d = l[u], a.hasOwnProperty(u) && (n != null || d != null))
            switch (u) {
              case "value":
                n !== d && (mt = !0), S = n;
                break;
              case "defaultValue":
                n !== d && (mt = !0), r = n;
                break;
              case "multiple":
                n !== d && (mt = !0), i = n;
              default:
                n !== d && bt(
                  t,
                  e,
                  u,
                  n,
                  a,
                  d
                );
            }
        e = r, l = i, a = z, S != null ? Ua(t, !!l, S, !1) : !!a != !!l && (e != null ? Ua(t, !!l, e, !0) : Ua(t, !!l, l ? [] : "", !1));
        return;
      case "textarea":
        z = S = null;
        for (r in l)
          if (u = l[r], l.hasOwnProperty(r) && u != null && !a.hasOwnProperty(r))
            switch (r) {
              case "value":
                break;
              case "children":
                break;
              default:
                bt(t, e, r, null, a, u);
            }
        for (i in a)
          if (u = a[i], n = l[i], a.hasOwnProperty(i) && (u != null || n != null))
            switch (i) {
              case "value":
                u !== n && (mt = !0), S = u;
                break;
              case "defaultValue":
                u !== n && (mt = !0), z = u;
                break;
              case "children":
                break;
              case "dangerouslySetInnerHTML":
                if (u != null) throw Error(c(91));
                break;
              default:
                u !== n && bt(t, e, i, u, a, n);
            }
        xo(t, S, z);
        return;
      case "option":
        for (var q in l)
          S = l[q], l.hasOwnProperty(q) && S != null && !a.hasOwnProperty(q) && (q === "selected" ? t.selected = !1 : bt(
            t,
            e,
            q,
            null,
            a,
            S
          ));
        for (d in a)
          S = a[d], z = l[d], a.hasOwnProperty(d) && S !== z && (S != null || z != null) && (d === "selected" ? (S !== z && (mt = !0), t.selected = S && typeof S != "function" && typeof S != "symbol") : bt(
            t,
            e,
            d,
            S,
            a,
            z
          ));
        return;
      case "img":
      case "link":
      case "area":
      case "base":
      case "br":
      case "col":
      case "embed":
      case "hr":
      case "keygen":
      case "meta":
      case "param":
      case "source":
      case "track":
      case "wbr":
      case "menuitem":
        for (var Q in l)
          S = l[Q], l.hasOwnProperty(Q) && S != null && !a.hasOwnProperty(Q) && bt(t, e, Q, null, a, S);
        for (b in a)
          if (S = a[b], z = l[b], a.hasOwnProperty(b) && S !== z && (S != null || z != null))
            switch (b) {
              case "children":
              case "dangerouslySetInnerHTML":
                if (S != null)
                  throw Error(c(137, e));
                break;
              default:
                bt(
                  t,
                  e,
                  b,
                  S,
                  a,
                  z
                );
            }
        return;
      default:
        if (Tf(e)) {
          for (var tt in l)
            S = l[tt], l.hasOwnProperty(tt) && S !== void 0 && !a.hasOwnProperty(tt) && Er(
              t,
              e,
              tt,
              void 0,
              a,
              S
            );
          for (R in a)
            S = a[R], z = l[R], !a.hasOwnProperty(R) || S === z || S === void 0 && z === void 0 || Er(
              t,
              e,
              R,
              S,
              a,
              z
            );
          return;
        }
    }
    for (var E in l)
      S = l[E], l.hasOwnProperty(E) && S != null && !a.hasOwnProperty(E) && bt(t, e, E, null, a, S);
    for (D in a)
      S = a[D], z = l[D], !a.hasOwnProperty(D) || S === z || S == null && z == null || bt(t, e, D, S, a, z);
  }
  function Qm(t) {
    switch (t) {
      case "css":
      case "script":
      case "font":
      case "img":
      case "image":
      case "input":
      case "link":
        return !0;
      default:
        return !1;
    }
  }
  function Ay() {
    if (typeof performance.getEntriesByType == "function") {
      for (var t = 0, e = 0, l = performance.getEntriesByType("resource"), a = 0; a < l.length; a++) {
        var u = l[a], n = u.transferSize, i = u.initiatorType, r = u.duration;
        if (n && r && Qm(i)) {
          for (i = 0, r = u.responseEnd, a += 1; a < l.length; a++) {
            var d = l[a], b = d.startTime;
            if (b > r) break;
            var R = d.transferSize, D = d.initiatorType;
            R && Qm(D) && (d = d.responseEnd, i += R * (d < r ? 1 : (r - b) / (d - b)));
          }
          if (--a, e += 8 * (n + i) / (u.duration / 1e3), t++, 10 < t) break;
        }
      }
      if (0 < t) return e / t / 1e6;
    }
    return navigator.connection && (t = navigator.connection.downlink, typeof t == "number") ? t : 5;
  }
  var br = null, Tr = null;
  function fn(t) {
    return t.nodeType === 9 ? t : t.ownerDocument;
  }
  function Vm(t) {
    switch (t) {
      case "http://www.w3.org/2000/svg":
        return 1;
      case "http://www.w3.org/1998/Math/MathML":
        return 2;
      default:
        return 0;
    }
  }
  function Zm(t, e) {
    if (t === 0)
      switch (e) {
        case "svg":
          return 1;
        case "math":
          return 2;
        default:
          return 0;
      }
    return t === 1 && e === "foreignObject" ? 0 : t;
  }
  function wm(t, e, l, a) {
    return l = fn(
      l
    ).createElement(t), l[Jt] = a, l[re] = e, It(l, t, e), Qt(l), l;
  }
  function pr(t, e) {
    return t === "textarea" || t === "noscript" || typeof e.children == "string" || typeof e.children == "number" || typeof e.children == "bigint" || typeof e.dangerouslySetInnerHTML == "object" && e.dangerouslySetInnerHTML !== null && e.dangerouslySetInnerHTML.__html != null;
  }
  var zr = null;
  function Ny() {
    var t = window.event;
    return t && t.type === "popstate" ? t === zr ? !1 : (zr = t, !0) : (zr = null, !1);
  }
  var _r = typeof setTimeout == "function" ? setTimeout : void 0, Cy = typeof clearTimeout == "function" ? clearTimeout : void 0, Km = typeof Promise == "function" ? Promise : void 0, Jm = typeof requestAnimationFrame == "function" ? requestAnimationFrame : _r, Dy = typeof queueMicrotask == "function" ? queueMicrotask : typeof Km < "u" ? function(t) {
    return Km.resolve(null).then(t).catch(My);
  } : _r;
  function My(t) {
    setTimeout(function() {
      throw t;
    });
  }
  function Fl(t) {
    return t === "head";
  }
  function $m(t, e) {
    var l = e, a = 0;
    do {
      var u = l.nextSibling;
      if (t.removeChild(l), u && u.nodeType === 8)
        if (l = u.data, l === "/$" || l === "/&") {
          if (a === 0) {
            t.removeChild(u), yu(e);
            return;
          }
          a--;
        } else if (l === "$" || l === "$?" || l === "$~" || l === "$!" || l === "&")
          a++;
        else if (l === "html")
          Ur(
            t.ownerDocument.documentElement
          );
        else if (l === "head") {
          l = t.ownerDocument.head, Ur(l);
          for (var n = l.firstChild; n; ) {
            var i = n.nextSibling, r = n.nodeName;
            n[_u] || r === "SCRIPT" || r === "STYLE" || r === "LINK" && n.rel.toLowerCase() === "stylesheet" || l.removeChild(n), n = i;
          }
        } else
          l === "body" && Ur(t.ownerDocument.body);
      l = u;
    } while (l);
    yu(e);
  }
  function Fm(t, e) {
    var l = t;
    t = 0;
    do {
      var a = l.nextSibling;
      if (l.nodeType === 1 ? e ? (l._stashedDisplay = l.style.display, l.style.display = "none") : (l.style.display = l._stashedDisplay || "", l.getAttribute("style") === "" && l.removeAttribute("style")) : l.nodeType === 3 && (e ? (l._stashedText = l.nodeValue, l.nodeValue = "") : l.nodeValue = l._stashedText || ""), a && a.nodeType === 8)
        if (l = a.data, l === "/$") {
          if (t === 0) break;
          t--;
        } else
          l !== "$" && l !== "$?" && l !== "$~" && l !== "$!" || t++;
      l = a;
    } while (l);
  }
  function Wm(t, e, l) {
    if (e = CSS.escape(e) !== e ? "r-" + btoa(e).replace(/=/g, "") : e, t.style.viewTransitionName = e, l != null && (t.style.viewTransitionClass = l), l = getComputedStyle(t), l.display === "inline") {
      if (e = t.getClientRects(), e.length === 1) var a = 1;
      else
        for (var u = a = 0; u < e.length; u++) {
          var n = e[u];
          0 < n.width && 0 < n.height && a++;
        }
      a === 1 && (t = t.style, t.display = e.length === 1 ? "inline-block" : "block", t.marginTop = "-" + l.paddingTop, t.marginBottom = "-" + l.paddingBottom);
    }
  }
  function km(t, e) {
    t = t.style, e = e.style;
    var l = e != null ? e.hasOwnProperty("viewTransitionName") ? e.viewTransitionName : e.hasOwnProperty("view-transition-name") ? e["view-transition-name"] : null : null;
    t.viewTransitionName = l == null || typeof l == "boolean" ? "" : ("" + l).trim(), l = e != null ? e.hasOwnProperty("viewTransitionClass") ? e.viewTransitionClass : e.hasOwnProperty("view-transition-class") ? e["view-transition-class"] : null : null, t.viewTransitionClass = l == null || typeof l == "boolean" ? "" : ("" + l).trim(), t.display === "inline-block" && (e == null ? t.display = t.margin = "" : (l = e.display, t.display = l == null || typeof l == "boolean" ? "" : l, l = e.margin, l != null ? t.margin = l : (l = e.hasOwnProperty("marginTop") ? e.marginTop : e["margin-top"], t.marginTop = l == null || typeof l == "boolean" ? "" : l, e = e.hasOwnProperty("marginBottom") ? e.marginBottom : e["margin-bottom"], t.marginBottom = e == null || typeof e == "boolean" ? "" : e)));
  }
  function Uy(t, e, l) {
    return l = l.ownerDocument.defaultView, {
      rect: t,
      abs: e.position === "absolute" || e.position === "fixed",
      clip: e.clipPath !== "none" || e.overflow !== "visible" || e.filter !== "none" || e.mask !== "none" || e.mask !== "none" || e.borderRadius !== "0px",
      view: 0 <= t.bottom && 0 <= t.right && t.top <= l.innerHeight && t.left <= l.innerWidth
    };
  }
  function Rr(t) {
    var e = t.getBoundingClientRect(), l = getComputedStyle(t);
    return Uy(e, l, t);
  }
  function xy(t) {
    return t.documentElement.clientHeight;
  }
  function Hy(t) {
    this.addEventListener("load", t), this.addEventListener("error", t);
  }
  function By(t, e, l, a, u, n, i, r, d) {
    var b = e.nodeType === 9 ? e : e.ownerDocument;
    try {
      var R = b.startViewTransition({
        update: function() {
          var S = b.defaultView, z = S.navigation && S.navigation.transition, q = b.fonts.status;
          a();
          var Q = [];
          if (q === "loaded" && (xy(b), b.fonts.status === "loading" && Q.push(b.fonts.ready)), q = Q.length, t !== null)
            for (var tt = t.suspenseyImages, E = 0, v = 0; v < tt.length; v++) {
              var p = tt[v];
              if (!p.complete) {
                var C = p.getBoundingClientRect();
                if (0 < C.bottom && 0 < C.right && C.top < S.innerHeight && C.left < S.innerWidth) {
                  if (E += Sh(p), E > Vi) {
                    Q.length = q;
                    break;
                  }
                  p = new Promise(
                    Hy.bind(p)
                  ), Q.push(p);
                }
              }
            }
          if (0 < Q.length)
            return S = Promise.race([
              Promise.all(Q),
              new Promise(function(Y) {
                return setTimeout(Y, 500);
              })
            ]).then(u, u), (z ? Promise.allSettled([z.finished, S]) : S).then(n, n);
          if (u(), z)
            return z.finished.then(
              n,
              n
            );
          n();
        },
        types: l
      });
      b.__reactViewTransition = R;
      var D = [];
      return R.ready.then(
        function() {
          for (var S = b.documentElement.getAnimations({
            subtree: !0
          }), z = 0; z < S.length; z++) {
            var q = S[z], Q = q.effect, tt = Q.pseudoElement;
            if (tt != null && tt.startsWith("::view-transition")) {
              D.push(q), q = Q.getKeyframes();
              for (var E = tt = void 0, v = !0, p = 0; p < q.length; p++) {
                var C = q[p], Y = C.width;
                if (tt === void 0) tt = Y;
                else if (tt !== Y) {
                  v = !1;
                  break;
                }
                if (Y = C.height, E === void 0) E = Y;
                else if (E !== Y) {
                  v = !1;
                  break;
                }
                delete C.width, delete C.height, C.transform === "none" && delete C.transform;
              }
              v && tt !== void 0 && E !== void 0 && (Q.setKeyframes(q), v = getComputedStyle(
                Q.target,
                Q.pseudoElement
              ), v.width !== tt || v.height !== E) && (v = q[0], v.width = tt, v.height = E, v = q[q.length - 1], v.width = tt, v.height = E, Q.setKeyframes(q));
            }
          }
          i();
        },
        function(S) {
          b.__reactViewTransition === R && (b.__reactViewTransition = null);
          try {
            typeof S == "object" && S !== null && S.name === "InvalidStateError" && (S.message === "View transition was skipped because document visibility state is hidden." || S.message === "Skipping view transition because document visibility state has become hidden." || S.message === "Skipping view transition because viewport size changed." || S.message === "Transition was aborted because of invalid state") && (S = null), S !== null && d(S);
          } finally {
            a(), u(), i();
          }
        }
      ), R.finished.finally(function() {
        for (var S = 0; S < D.length; S++)
          D[S].cancel();
        b.__reactViewTransition === R && (b.__reactViewTransition = null), r();
      }), R;
    } catch {
      return a(), u(), i(), null;
    }
  }
  function _a(t, e) {
    this._scope = document.documentElement, this._selector = "::view-transition-" + t + "(" + e + ")";
  }
  _a.prototype.animate = function(t, e) {
    return e = typeof e == "number" ? { duration: e } : W({}, e), e.pseudoElement = this._selector, this._scope.animate(t, e);
  }, _a.prototype.getAnimations = function() {
    for (var t = this._scope, e = this._selector, l = t.getAnimations({ subtree: !0 }), a = [], u = 0; u < l.length; u++) {
      var n = l[u].effect;
      n !== null && n.target === t && n.pseudoElement === e && a.push(l[u]);
    }
    return a;
  }, _a.prototype.getComputedStyle = function() {
    return getComputedStyle(this._scope, this._selector);
  };
  function Im(t) {
    return {
      name: t,
      group: new _a("group", t),
      imagePair: new _a("image-pair", t),
      old: new _a("old", t),
      new: new _a("new", t)
    };
  }
  function Re(t) {
    this._fragmentFiber = t, this._observers = this._eventListeners = null;
  }
  Re.prototype.addEventListener = function(t, e, l) {
    var a = null, u = null;
    if (!(l != null && typeof l != "boolean" && (a = l.signal || null, a !== null && a.aborted))) {
      this._eventListeners === null && (this._eventListeners = []);
      var n = this._eventListeners;
      if (th(n, t, e, l) === -1) {
        var i = this, r = e;
        l != null && typeof l != "boolean" && l.once === !0 && (r = function(d) {
          i.removeEventListener(
            t,
            e,
            l
          ), typeof e == "function" ? e.call(this, d) : e.handleEvent(d);
        }), a !== null && (u = i.removeEventListener.bind(
          i,
          t,
          e,
          l
        ), a.addEventListener("abort", u, { once: !0 }), u = a.removeEventListener.bind(a, "abort", u)), a = ou(l), n.push({
          type: t,
          listener: e,
          optionsOrUseCapture: l,
          attachedListener: r,
          cleanup: u
        }), h(
          this._fragmentFiber.child,
          !1,
          jy,
          t,
          r,
          a
        );
      }
      this._eventListeners = n;
    }
  };
  function jy(t, e, l, a) {
    return B(t).addEventListener(
      e,
      l,
      a
    ), !1;
  }
  Re.prototype.removeEventListener = function(t, e, l) {
    var a = this._eventListeners;
    if (a !== null && (e = th(
      a,
      t,
      e,
      l
    ), e !== -1)) {
      var u = a[e];
      l = u.attachedListener;
      var n = u.cleanup;
      u = ou(u.optionsOrUseCapture), h(
        this._fragmentFiber.child,
        !1,
        qy,
        t,
        l,
        u
      ), a.splice(e, 1), n !== null && n();
    }
  };
  function qy(t, e, l, a) {
    return B(t).removeEventListener(
      e,
      l,
      a
    ), !1;
  }
  function ou(t) {
    return t != null && typeof t != "boolean" && (t.once === !0 || t.signal instanceof AbortSignal) ? { capture: t.capture, passive: t.passive } : t;
  }
  function Pm(t) {
    return t == null ? "c=0" : typeof t == "boolean" ? "c=" + (t ? "1" : "0") : "c=" + (t.capture ? "1" : "0");
  }
  function th(t, e, l, a) {
    if (t.length === 0) return -1;
    a = Pm(a);
    for (var u = 0; u < t.length; u++) {
      var n = t[u];
      if (n.type === e && n.listener === l && Pm(n.optionsOrUseCapture) === a)
        return u;
    }
    return -1;
  }
  Re.prototype.dispatchEvent = function(t) {
    var e = M(
      this._fragmentFiber
    );
    if (e === null) return !0;
    e = B(e);
    var l = this._eventListeners;
    if (l !== null && 0 < l.length || !t.bubbles) {
      var a = e.nodeType === 9 ? e.createComment("") : document.createTextNode("");
      if (l)
        for (var u = 0; u < l.length; u++) {
          var n = l[u];
          a.addEventListener(
            n.type,
            n.attachedListener,
            ou(n.optionsOrUseCapture)
          );
        }
      if (e.appendChild(a), t = a.dispatchEvent(t), l)
        for (u = 0; u < l.length; u++)
          n = l[u], a.removeEventListener(
            n.type,
            n.attachedListener,
            ou(n.optionsOrUseCapture)
          );
      return e.removeChild(a), t;
    }
    return e.dispatchEvent(t);
  }, Re.prototype.focus = function(t) {
    h(
      this._fragmentFiber.child,
      !0,
      eh,
      t,
      void 0,
      void 0
    );
  };
  function eh(t, e) {
    return t.tag === 6 ? !1 : (t = B(t), Fy(t, e));
  }
  Re.prototype.focusLast = function(t) {
    var e = [];
    h(
      this._fragmentFiber.child,
      !0,
      Or,
      e,
      void 0,
      void 0
    );
    for (var l = e.length - 1; 0 <= l && !eh(e[l], t); l--) ;
  };
  function Or(t, e) {
    return e.push(t), !1;
  }
  Re.prototype.blur = function() {
    var t = M(
      this._fragmentFiber
    );
    t !== null && (t = B(t), t = fn(t).activeElement, t !== null && h(
      this._fragmentFiber.child,
      !1,
      Yy,
      t,
      void 0,
      void 0
    ));
  };
  function Yy(t, e) {
    return t.tag === 6 ? !1 : (t = B(t), t === e || t.contains(e) ? (e.blur(), !0) : !1);
  }
  Re.prototype.observeUsing = function(t) {
    this._observers === null && (this._observers = /* @__PURE__ */ new Set()), this._observers.add(t), h(
      this._fragmentFiber.child,
      !1,
      Ly,
      t,
      void 0,
      void 0
    );
  };
  function Ly(t, e) {
    return t.tag === 6 || (t = B(t), e.observe(t)), !1;
  }
  Re.prototype.unobserveUsing = function(t) {
    var e = this._observers;
    if (e !== null && e.has(t)) {
      e.delete(t), h(
        this._fragmentFiber.child,
        !1,
        Gy,
        t,
        void 0,
        void 0
      );
      for (var l = e = 0; l < Ve.length; l++) {
        var a = Ve[l];
        a.fragmentInstance === this && a.observer === t ? t.unobserve(a.instance) : Ve[e++] = a;
      }
      Ve.length = e;
    }
  };
  function Gy(t, e) {
    return t.tag === 6 || (t = B(t), e.unobserve(t)), !1;
  }
  var Ve = [], Ar = !1;
  function Xy(t, e, l) {
    Ve.push({
      fragmentInstance: t,
      observer: e,
      instance: l
    }), Ar || (Ar = !0, Wy(function() {
      Ar = !1;
      var a = Ve;
      Ve = [];
      for (var u = 0; u < a.length; u++) {
        var n = a[u];
        n.observer.unobserve(n.instance);
      }
    }));
  }
  Re.prototype.getClientRects = function() {
    var t = [];
    return h(
      this._fragmentFiber.child,
      !1,
      Qy,
      t,
      void 0,
      void 0
    ), t;
  };
  function Qy(t, e) {
    if (t.tag === 6) {
      t = t.stateNode;
      var l = t.ownerDocument.createRange();
      l.selectNodeContents(t), e.push.apply(e, l.getClientRects());
    } else
      t = B(t), e.push.apply(e, t.getClientRects());
    return !1;
  }
  Re.prototype.getRootNode = function(t) {
    var e = M(
      this._fragmentFiber
    );
    return e === null ? this : B(e).getRootNode(t);
  }, Re.prototype.compareDocumentPosition = function(t) {
    var e = M(
      this._fragmentFiber
    );
    if (e === null) return Node.DOCUMENT_POSITION_DISCONNECTED;
    var l = [];
    h(
      this._fragmentFiber.child,
      !1,
      Or,
      l,
      void 0,
      void 0
    );
    var a = B(e);
    if (l.length === 0) {
      if (l = a, x(this._fragmentFiber)) {
        t: {
          for (e = this._fragmentFiber.return; e !== null; ) {
            if (e.tag === 4) {
              e = e.stateNode.containerInfo;
              break t;
            }
            if (e.tag === 3 || e.tag === 5 || e.tag === 27)
              break;
            e = e.return;
          }
          e = null;
        }
        e != null && (l = e);
      }
      e = this._fragmentFiber;
      var u = a = l.compareDocumentPosition(t);
      return l === t ? u = Node.DOCUMENT_POSITION_CONTAINS : a & Node.DOCUMENT_POSITION_CONTAINED_BY && (l = L(e)[1], l === null ? u = Node.DOCUMENT_POSITION_PRECEDING : (t = B(l).compareDocumentPosition(
        t
      ), u = t === 0 || t & Node.DOCUMENT_POSITION_FOLLOWING ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING)), u |= Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
    }
    e = B(l[0]), u = B(l[l.length - 1]);
    var n = x(this._fragmentFiber) ? e.parentElement : a;
    if (n == null)
      return Node.DOCUMENT_POSITION_DISCONNECTED;
    a = n.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_CONTAINED_BY, n = n.compareDocumentPosition(u) & Node.DOCUMENT_POSITION_CONTAINED_BY;
    var i = e.compareDocumentPosition(t), r = u.compareDocumentPosition(t), d = i & Node.DOCUMENT_POSITION_CONTAINED_BY || r & Node.DOCUMENT_POSITION_CONTAINED_BY;
    return r = a && n && i & Node.DOCUMENT_POSITION_FOLLOWING && r & Node.DOCUMENT_POSITION_PRECEDING, e = a && e === t || n && u === t || d || r ? Node.DOCUMENT_POSITION_CONTAINED_BY : !a && e === t || !n && u === t ? Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC : i, e & Node.DOCUMENT_POSITION_DISCONNECTED || e & Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC || Vy(
      e,
      this._fragmentFiber,
      l[0],
      l[l.length - 1],
      t
    ) ? e : Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
  };
  function Vy(t, e, l, a, u) {
    var n = aa(u);
    if (t & Node.DOCUMENT_POSITION_CONTAINED_BY) {
      if (l = !!n)
        t: {
          for (; n !== null; ) {
            if (n.tag === 7 && (n === e || n.alternate === e)) {
              l = !0;
              break t;
            }
            n = n.return;
          }
          l = !1;
        }
      return l;
    }
    if (t & Node.DOCUMENT_POSITION_CONTAINS) {
      if (n === null)
        return n = u.ownerDocument, u === n || u === n.documentElement || u === n.body;
      t: {
        for (n = e, e = M(e); n !== null; ) {
          if (!(n.tag !== 5 && n.tag !== 3 && n.tag !== 27 || n !== e && n.alternate !== e)) {
            n = !0;
            break t;
          }
          n = n.return;
        }
        n = !1;
      }
      return n;
    }
    return t & Node.DOCUMENT_POSITION_PRECEDING ? ((e = !!n) && !(e = n === l) && (e = Dt(
      l,
      n,
      Nt
    ), e === null ? e = !1 : (h(
      e,
      !0,
      rt,
      n,
      l
    ), n = et, et = null, e = n !== null)), e) : t & Node.DOCUMENT_POSITION_FOLLOWING ? ((e = !!n) && !(e = n === a) && (e = Dt(
      a,
      n,
      Nt
    ), e === null ? e = !1 : (h(
      e,
      !0,
      jt,
      n,
      a
    ), n = et, at = et = null, e = n !== null)), e) : !1;
  }
  function lh(t, e) {
    var l = t.ownerDocument.createRange();
    l.selectNodeContents(t), t = l.getBoundingClientRect(), window.scrollTo(
      window.scrollX + t.left,
      e ? window.scrollY + t.top : window.scrollY + t.bottom - window.innerHeight
    );
  }
  Re.prototype.scrollIntoView = function(t) {
    if (typeof t == "object") throw Error(c(566));
    var e = [];
    h(
      this._fragmentFiber.child,
      !1,
      Or,
      e,
      void 0,
      void 0
    );
    var l = t !== !1;
    if (e.length === 0) {
      var a = L(
        this._fragmentFiber
      );
      if (a = l ? a[1] || a[0] || M(this._fragmentFiber) : a[0] || a[1], a === null) return;
      if (a.tag === 6) {
        t = B(a), lh(t, l);
        return;
      }
      if (a = B(a), a.nodeType !== 9) {
        if (a.nodeType === 11) {
          l = "host" in a ? a.host : null, l !== null && l.scrollIntoView(t);
          return;
        }
        a.scrollIntoView(t);
      }
    }
    for (a = l ? e.length - 1 : 0; a !== (l ? -1 : e.length); ) {
      var u = e[a];
      u.tag === 6 ? (u = B(u), lh(u, l)) : B(u).scrollIntoView(t), a += l ? -1 : 1;
    }
  };
  function Zy(t, e) {
    return t = B(t), ah(t, e), !1;
  }
  function ah(t, e) {
    t.reactFragments == null && (t.reactFragments = /* @__PURE__ */ new Set()), t.reactFragments.add(e);
  }
  function uh(t, e) {
    var l = e._eventListeners;
    if (l !== null)
      for (var a = 0; a < l.length; a++) {
        var u = l[a];
        t.addEventListener(
          u.type,
          u.attachedListener,
          ou(u.optionsOrUseCapture)
        );
      }
    t.nodeType !== 3 && (l = e._observers, l !== null && l.forEach(function(n) {
      for (var i = 0, r = 0; r < Ve.length; r++) {
        var d = Ve[r];
        (d.fragmentInstance !== e || d.observer !== n || d.instance !== t) && (Ve[i++] = d);
      }
      Ve.length = i, n.observe(t);
    }), ah(t, e));
  }
  function wy(t, e) {
    var l = e._eventListeners;
    if (l !== null)
      for (var a = 0; a < l.length; a++) {
        var u = l[a];
        t.removeEventListener(
          u.type,
          u.attachedListener,
          ou(u.optionsOrUseCapture)
        );
      }
    t.nodeType !== 3 && (l = e._observers, l !== null && l.forEach(function(n) {
      typeof n.rootMargin == "string" ? Xy(
        e,
        n,
        t
      ) : n.unobserve(t);
    }), t.reactFragments != null && t.reactFragments.delete(e));
  }
  function Nr(t) {
    var e = t.firstChild;
    for (e && e.nodeType === 10 && (e = e.nextSibling); e; ) {
      var l = e;
      switch (e = e.nextSibling, l.nodeName) {
        case "HTML":
        case "HEAD":
        case "BODY":
          Nr(l), Mn(l);
          continue;
        case "SCRIPT":
        case "STYLE":
          continue;
        case "LINK":
          if (l.rel.toLowerCase() === "stylesheet") continue;
      }
      t.removeChild(l);
    }
  }
  function Ky(t, e, l, a) {
    for (; t.nodeType === 1; ) {
      var u = l;
      if (t.nodeName.toLowerCase() !== e.toLowerCase()) {
        if (!a && (t.nodeName !== "INPUT" || t.type !== "hidden"))
          break;
      } else if (a) {
        if (!t[_u])
          switch (e) {
            case "meta":
              if (!t.hasAttribute("itemprop")) break;
              return t;
            case "link":
              if (n = t.getAttribute("rel"), n === "stylesheet" && t.hasAttribute("data-precedence"))
                break;
              if (n !== u.rel || t.getAttribute("href") !== (u.href == null || u.href === "" ? null : u.href) || t.getAttribute("crossorigin") !== (u.crossOrigin == null ? null : u.crossOrigin) || t.getAttribute("title") !== (u.title == null ? null : u.title))
                break;
              return t;
            case "style":
              if (t.hasAttribute("data-precedence")) break;
              return t;
            case "script":
              if (n = t.getAttribute("src"), (n !== (u.src == null ? null : u.src) || t.getAttribute("type") !== (u.type == null ? null : u.type) || t.getAttribute("crossorigin") !== (u.crossOrigin == null ? null : u.crossOrigin)) && n && t.hasAttribute("async") && !t.hasAttribute("itemprop"))
                break;
              return t;
            default:
              return t;
          }
      } else if (e === "input" && t.type === "hidden") {
        var n = u.name == null ? null : "" + u.name;
        if (u.type === "hidden" && t.getAttribute("name") === n)
          return t;
      } else return t;
      if (t = xe(t.nextSibling), t === null) break;
    }
    return null;
  }
  function Jy(t, e, l) {
    if (e === "") return null;
    for (; t.nodeType !== 3; )
      if ((t.nodeType !== 1 || t.nodeName !== "INPUT" || t.type !== "hidden") && !l || (t = xe(t.nextSibling), t === null)) return null;
    return t;
  }
  function nh(t, e) {
    for (; t.nodeType !== 8; )
      if ((t.nodeType !== 1 || t.nodeName !== "INPUT" || t.type !== "hidden") && !e || (t = xe(t.nextSibling), t === null)) return null;
    return t;
  }
  function Cr(t) {
    return t.data === "$?" || t.data === "$~";
  }
  function Dr(t) {
    return t.data === "$!" || t.data === "$?" && t.ownerDocument.readyState !== "loading";
  }
  function $y(t, e) {
    var l = t.ownerDocument;
    if (t.data === "$~") t._reactRetry = e;
    else if (t.data !== "$?" || l.readyState !== "loading")
      e();
    else {
      var a = function() {
        e(), l.removeEventListener("DOMContentLoaded", a);
      };
      l.addEventListener("DOMContentLoaded", a), t._reactRetry = a;
    }
  }
  function xe(t) {
    for (; t != null; t = t.nextSibling) {
      var e = t.nodeType;
      if (e === 1 || e === 3) break;
      if (e === 8) {
        if (e = t.data, e === "$" || e === "$!" || e === "$?" || e === "$~" || e === "&" || e === "F!" || e === "F")
          break;
        if (e === "/$" || e === "/&") return null;
      }
    }
    return t;
  }
  var Mr = null;
  function ih(t) {
    t = t.nextSibling;
    for (var e = 0; t; ) {
      if (t.nodeType === 8) {
        var l = t.data;
        if (l === "/$" || l === "/&") {
          if (e === 0)
            return xe(t.nextSibling);
          e--;
        } else
          l !== "$" && l !== "$!" && l !== "$?" && l !== "$~" && l !== "&" || e++;
      }
      t = t.nextSibling;
    }
    return null;
  }
  function fh(t) {
    t = t.previousSibling;
    for (var e = 0; t; ) {
      if (t.nodeType === 8) {
        var l = t.data;
        if (l === "$" || l === "$!" || l === "$?" || l === "$~" || l === "&") {
          if (e === 0) return t;
          e--;
        } else l !== "/$" && l !== "/&" || e++;
      }
      t = t.previousSibling;
    }
    return null;
  }
  function Fy(t, e) {
    function l() {
      a = !0;
    }
    if (t.ownerDocument.activeElement === t) return !0;
    var a = !1;
    try {
      t.ownerDocument.addEventListener("focus", l, !0), (t.focus || HTMLElement.prototype.focus).call(t, e);
    } finally {
      t.ownerDocument.removeEventListener("focus", l, !0);
    }
    return a;
  }
  function Wy(t) {
    Jm(function() {
      Jm(function(e) {
        return t(e);
      });
    });
  }
  function ch(t, e, l) {
    switch (e = fn(l), t) {
      case "html":
        if (t = e.documentElement, !t) throw Error(c(452));
        return t;
      case "head":
        if (t = e.head, !t) throw Error(c(453));
        return t;
      case "body":
        if (t = e.body, !t) throw Error(c(454));
        return t;
      default:
        throw Error(c(451));
    }
  }
  function rh(t, e, l) {
    for (var a in l) {
      var u = l[a];
      l.hasOwnProperty(a) && u != null && bt(t, e, a, null, Ry, u);
    }
    l.dangerouslySetInnerHTML != null && (t.textContent = ""), t.onclick === Fe && (t.onclick = null), Mn(t);
  }
  function Ur(t) {
    for (var e = t.attributes; e.length; )
      t.removeAttributeNode(e[0]);
    Mn(t);
  }
  var He = /* @__PURE__ */ new Map(), oh = /* @__PURE__ */ new Set();
  function cn(t) {
    if (typeof t.getRootNode == "function") {
      var e = t.getRootNode();
      if (e.nodeType === 9 || e.nodeType === 11) return e;
    }
    return t.nodeType === 9 ? t : t.ownerDocument;
  }
  var _l = k.d;
  k.d = {
    f: ky,
    r: Iy,
    D: Py,
    C: tg,
    L: eg,
    m: lg,
    X: ug,
    S: ag,
    M: ng
  };
  function ky() {
    var t = _l.f(), e = Hi();
    return t || e;
  }
  function Iy(t) {
    var e = Ca(t);
    e !== null && e.tag === 5 && e.type === "form" ? dd(e) : _l.r(t);
  }
  var su = typeof document > "u" ? null : document;
  function sh(t, e, l) {
    var a = su;
    if (a && typeof e == "string" && e) {
      var u = Oe(e);
      u = 'link[rel="' + t + '"][href="' + u + '"]', typeof l == "string" && (u += '[crossorigin="' + l + '"]'), oh.has(u) || (oh.add(u), t = { rel: t, crossOrigin: l, href: e }, a.querySelector(u) === null && (e = a.createElement("link"), It(e, "link", t), Qt(e), a.head.appendChild(e)));
    }
  }
  function Py(t) {
    _l.D(t), sh("dns-prefetch", t, null);
  }
  function tg(t, e) {
    _l.C(t, e), sh("preconnect", t, e);
  }
  function eg(t, e, l) {
    _l.L(t, e, l);
    var a = su;
    if (a && t && e) {
      var u = 'link[rel="preload"][as="' + Oe(e) + '"]';
      e === "image" && l && l.imageSrcSet ? (u += '[imagesrcset="' + Oe(
        l.imageSrcSet
      ) + '"]', typeof l.imageSizes == "string" && (u += '[imagesizes="' + Oe(
        l.imageSizes
      ) + '"]')) : u += '[href="' + Oe(t) + '"]';
      var n = u;
      switch (e) {
        case "style":
          n = du(t);
          break;
        case "script":
          n = mu(t);
      }
      if (!(He.has(n) || (t = W(
        {
          rel: "preload",
          href: e === "image" && l && l.imageSrcSet ? void 0 : t,
          as: e
        },
        l
      ), He.set(n, t), a.querySelector(u) !== null || e === "style" && a.querySelector(rn(n)) || e === "script" && a.querySelector(on(n))))) {
        var i = a.createElement("link");
        It(i, "link", t), e === "style" && (i[Dn] = !0, i.onload = i.onerror = function() {
          _o(i);
        }), Qt(i), a.head.appendChild(i);
      }
    }
  }
  function lg(t, e) {
    _l.m(t, e);
    var l = su;
    if (l && t) {
      var a = e && typeof e.as == "string" ? e.as : "script", u = 'link[rel="modulepreload"][as="' + Oe(a) + '"][href="' + Oe(t) + '"]', n = u;
      switch (a) {
        case "audioworklet":
        case "paintworklet":
        case "serviceworker":
        case "sharedworker":
        case "worker":
        case "script":
          n = mu(t);
      }
      if (!He.has(n) && (t = W({ rel: "modulepreload", href: t }, e), He.set(n, t), l.querySelector(u) === null)) {
        switch (a) {
          case "audioworklet":
          case "paintworklet":
          case "serviceworker":
          case "sharedworker":
          case "worker":
          case "script":
            if (l.querySelector(on(n)))
              return;
        }
        a = l.createElement("link"), It(a, "link", t), Qt(a), l.head.appendChild(a);
      }
    }
  }
  function ag(t, e, l) {
    _l.S(t, e, l);
    var a = su;
    if (a && t) {
      var u = Da(a).hoistableStyles, n = du(t);
      e = e || "default";
      var i = u.get(n);
      if (!i) {
        var r = { loading: 0, preload: null };
        if (i = a.querySelector(
          rn(n)
        ))
          r.loading = 5;
        else {
          t = W(
            { rel: "stylesheet", href: t, "data-precedence": e },
            l
          ), (l = He.get(n)) && xr(t, l);
          var d = i = a.createElement("link");
          Qt(d), It(d, "link", t), d._p = new Promise(function(b, R) {
            d.onload = b, d.onerror = R;
          }), d.addEventListener("load", function() {
            r.loading |= 1;
          }), d.addEventListener("error", function() {
            r.loading |= 2;
          }), r.loading |= 4, Xi(i, e, a);
        }
        i = {
          type: "stylesheet",
          instance: i,
          count: 1,
          state: r
        }, u.set(n, i);
      }
    }
  }
  function ug(t, e) {
    _l.X(t, e);
    var l = su;
    if (l && t) {
      var a = Da(l).hoistableScripts, u = mu(t), n = a.get(u);
      n || (n = l.querySelector(on(u)), n || (t = W({ src: t, async: !0 }, e), (e = He.get(u)) && Hr(t, e), n = l.createElement("script"), Qt(n), It(n, "link", t), l.head.appendChild(n)), n = {
        type: "script",
        instance: n,
        count: 1,
        state: null
      }, a.set(u, n));
    }
  }
  function ng(t, e) {
    _l.M(t, e);
    var l = su;
    if (l && t) {
      var a = Da(l).hoistableScripts, u = mu(t), n = a.get(u);
      n || (n = l.querySelector(on(u)), n || (t = W({ src: t, async: !0, type: "module" }, e), (e = He.get(u)) && Hr(t, e), n = l.createElement("script"), Qt(n), It(n, "link", t), l.head.appendChild(n)), n = {
        type: "script",
        instance: n,
        count: 1,
        state: null
      }, a.set(u, n));
    }
  }
  function dh(t, e, l, a) {
    var u = (u = Ol.current) ? cn(u) : null;
    if (!u) throw Error(c(446));
    switch (t) {
      case "meta":
      case "title":
        return null;
      case "style":
        return typeof l.precedence == "string" && typeof l.href == "string" ? (l = du(l.href), e = Da(
          u
        ).hoistableStyles, a = e.get(l), a || (a = {
          type: "style",
          instance: null,
          count: 0,
          state: null
        }, e.set(l, a)), a) : { type: "void", instance: null, count: 0, state: null };
      case "link":
        if (l.rel === "stylesheet" && typeof l.href == "string" && typeof l.precedence == "string") {
          t = du(l.href);
          var n = Da(
            u
          ).hoistableStyles, i = n.get(t);
          if (i || (u = u.ownerDocument || u, i = {
            type: "stylesheet",
            instance: null,
            count: 0,
            state: { loading: 0, preload: null }
          }, n.set(t, i), (n = u.querySelector(
            rn(t)
          )) ? n._p || (i.instance = n, i.state.loading = 5) : (n = He.get(t), n || (n = {
            rel: "preload",
            as: "style",
            href: l.href,
            crossOrigin: l.crossOrigin,
            integrity: l.integrity,
            media: l.media,
            hrefLang: l.hrefLang,
            referrerPolicy: l.referrerPolicy
          }, He.set(t, n)), ig(
            u,
            t,
            n,
            i.state
          ))), e && a === null)
            throw Error(c(528, ""));
          return i;
        }
        if (e && a !== null)
          throw Error(c(529, ""));
        return null;
      case "script":
        return e = l.async, l = l.src, typeof l == "string" && e && typeof e != "function" && typeof e != "symbol" ? (l = mu(l), e = Da(
          u
        ).hoistableScripts, a = e.get(l), a || (a = {
          type: "script",
          instance: null,
          count: 0,
          state: null
        }, e.set(l, a)), a) : { type: "void", instance: null, count: 0, state: null };
      default:
        throw Error(c(444, t));
    }
  }
  function du(t) {
    return 'href="' + Oe(t) + '"';
  }
  function rn(t) {
    return 'link[rel="stylesheet"][' + t + "]";
  }
  function mh(t) {
    return W({}, t, {
      "data-precedence": t.precedence,
      precedence: null
    });
  }
  function ig(t, e, l, a) {
    if (e = t.querySelector(
      'link[rel="preload"][as="style"][' + e + "]"
    )) {
      if (e[Dn] !== !0) {
        a.loading = 1;
        return;
      }
    } else
      e = t.createElement("link"), e[Dn] = !0, e.onload = e.onerror = _o.bind(null, e), It(e, "link", l), Qt(e), t.head.appendChild(e);
    a.preload = e, e.addEventListener("load", function() {
      return a.loading |= 1;
    }), e.addEventListener("error", function() {
      return a.loading |= 2;
    });
  }
  function mu(t) {
    return '[src="' + Oe(t) + '"]';
  }
  function on(t) {
    return "script[async]" + t;
  }
  function hh(t, e, l) {
    if (e.count++, e.instance === null)
      switch (e.type) {
        case "style":
          var a = t.querySelector(
            'style[data-href~="' + Oe(l.href) + '"]'
          );
          if (a)
            return e.instance = a, Qt(a), a;
          var u = W({}, l, {
            "data-href": l.href,
            "data-precedence": l.precedence,
            href: null,
            precedence: null
          });
          return a = (t.ownerDocument || t).createElement(
            "style"
          ), Qt(a), It(a, "style", u), Xi(a, l.precedence, t), e.instance = a;
        case "stylesheet":
          u = du(l.href);
          var n = t.querySelector(
            rn(u)
          );
          if (n)
            return e.state.loading |= 4, e.instance = n, Qt(n), n;
          a = mh(l), (u = He.get(u)) && xr(a, u), n = (t.ownerDocument || t).createElement("link"), Qt(n);
          var i = n;
          return i._p = new Promise(function(r, d) {
            i.onload = r, i.onerror = d;
          }), It(n, "link", a), e.state.loading |= 4, Xi(n, l.precedence, t), e.instance = n;
        case "script":
          return n = mu(l.src), (u = t.querySelector(
            on(n)
          )) ? (e.instance = u, Qt(u), u) : (a = l, (u = He.get(n)) && (a = W({}, l), Hr(a, u)), t = t.ownerDocument || t, u = t.createElement("script"), Qt(u), It(u, "link", a), t.head.appendChild(u), e.instance = u);
        case "void":
          return null;
        default:
          throw Error(c(443, e.type));
      }
    else
      e.type === "stylesheet" && (e.state.loading & 4) === 0 && (a = e.instance, e.state.loading |= 4, Xi(a, l.precedence, t));
    return e.instance;
  }
  function Xi(t, e, l) {
    for (var a = l.querySelectorAll(
      'link[rel="stylesheet"][data-precedence],style[data-precedence]'
    ), u = a.length ? a[a.length - 1] : null, n = u, i = 0; i < a.length; i++) {
      var r = a[i];
      if (r.dataset.precedence === e) n = r;
      else if (n !== u) break;
    }
    n ? n.parentNode.insertBefore(t, n.nextSibling) : (e = l.nodeType === 9 ? l.head : l, e.insertBefore(t, e.firstChild));
  }
  function xr(t, e) {
    t.crossOrigin == null && (t.crossOrigin = e.crossOrigin), t.referrerPolicy == null && (t.referrerPolicy = e.referrerPolicy), t.title == null && (t.title = e.title);
  }
  function Hr(t, e) {
    t.crossOrigin == null && (t.crossOrigin = e.crossOrigin), t.referrerPolicy == null && (t.referrerPolicy = e.referrerPolicy), t.integrity == null && (t.integrity = e.integrity);
  }
  var Qi = null;
  function vh(t, e, l) {
    if (Qi === null) {
      var a = /* @__PURE__ */ new Map(), u = Qi = /* @__PURE__ */ new Map();
      u.set(l, a);
    } else
      u = Qi, a = u.get(l), a || (a = /* @__PURE__ */ new Map(), u.set(l, a));
    if (a.has(t)) return a;
    for (a.set(t, null), l = l.getElementsByTagName(t), u = 0; u < l.length; u++) {
      var n = l[u];
      if (!(n[_u] || n[Jt] || t === "link" && n.getAttribute("rel") === "stylesheet") && n.namespaceURI !== "http://www.w3.org/2000/svg") {
        var i = n.getAttribute(e) || "";
        i = t + i;
        var r = a.get(i);
        r ? r.push(n) : a.set(i, [n]);
      }
    }
    return a;
  }
  function Br(t, e, l) {
    t = t.ownerDocument || t, t.head.insertBefore(
      l,
      e === "title" ? t.querySelector("head > title") : null
    );
  }
  function fg(t, e, l) {
    if (l === 1 || e.itemProp != null) return !1;
    switch (t) {
      case "meta":
      case "title":
        return !0;
      case "style":
        if (typeof e.precedence != "string" || typeof e.href != "string" || e.href === "")
          break;
        return !0;
      case "link":
        if (typeof e.rel != "string" || typeof e.href != "string" || e.href === "" || e.onLoad || e.onError)
          break;
        return e.rel === "stylesheet" ? (t = e.disabled, typeof e.precedence == "string" && t == null) : !0;
      case "script":
        if (e.async && typeof e.async != "function" && typeof e.async != "symbol" && !e.onLoad && !e.onError && e.src && typeof e.src == "string")
          return !0;
    }
    return !1;
  }
  function yh(t, e) {
    return t === "img" && e.src != null && e.src !== "" && e.onLoad == null && e.loading !== "lazy";
  }
  function gh(t) {
    return !(t.type === "stylesheet" && (t.state.loading & 3) === 0);
  }
  function Sh(t) {
    return (t.width || 100) * (t.height || 100) * (typeof devicePixelRatio == "number" ? devicePixelRatio : 1) * 0.25;
  }
  function Eh(t, e) {
    typeof e.decode == "function" && (t.imgCount++, e.complete || (t.imgBytes += Sh(e), t.suspenseyImages.push(e)), t = og.bind(t), e.decode().then(t, t));
  }
  function cg(t, e, l, a) {
    if (l.type === "stylesheet" && (typeof a.media != "string" || matchMedia(a.media).matches !== !1) && (l.state.loading & 4) === 0) {
      if (l.instance === null) {
        var u = du(a.href), n = e.querySelector(
          rn(u)
        );
        if (n) {
          e = n._p, e !== null && typeof e == "object" && typeof e.then == "function" && (t.count++, t = sn.bind(t), e.then(t, t)), l.state.loading |= 4, l.instance = n, Qt(n);
          return;
        }
        n = e.ownerDocument || e, a = mh(a), (u = He.get(u)) && xr(a, u), n = n.createElement("link"), Qt(n);
        var i = n;
        i._p = new Promise(function(r, d) {
          i.onload = r, i.onerror = d;
        }), It(n, "link", a), l.instance = n;
      }
      t.stylesheets === null && (t.stylesheets = /* @__PURE__ */ new Map()), t.stylesheets.set(l, e), (e = l.state.preload) && (l.state.loading & 3) === 0 && (t.count++, l = sn.bind(t), e.addEventListener("load", l), e.addEventListener("error", l));
    }
  }
  var Vi = 0;
  function rg(t, e) {
    return t.stylesheets && t.count === 0 && wi(t, t.stylesheets), 0 < t.count || 0 < t.imgCount ? function(l) {
      var a = setTimeout(function() {
        if (t.stylesheets && wi(t, t.stylesheets), t.unsuspend) {
          var n = t.unsuspend;
          t.unsuspend = null, n();
        }
      }, 6e4 + e);
      0 < t.imgBytes && Vi === 0 && (Vi = 62500 * Ay());
      var u = setTimeout(
        function() {
          if (t.waitingForImages = !1, t.count === 0 && (t.stylesheets && wi(t, t.stylesheets), t.unsuspend)) {
            var n = t.unsuspend;
            t.unsuspend = null, n();
          }
        },
        (t.imgBytes > Vi ? 50 : 800) + e
      );
      return t.unsuspend = l, function() {
        t.unsuspend = null, clearTimeout(a), clearTimeout(u);
      };
    } : null;
  }
  function bh(t) {
    if (t.count === 0 && (t.imgCount === 0 || !t.waitingForImages)) {
      if (t.stylesheets) wi(t, t.stylesheets);
      else if (t.unsuspend) {
        var e = t.unsuspend;
        t.unsuspend = null, e();
      }
    }
  }
  function sn() {
    this.count--, bh(this);
  }
  function og() {
    this.imgCount--, bh(this);
  }
  var Zi = null;
  function wi(t, e) {
    t.stylesheets = null, t.unsuspend !== null && (t.count++, Zi = /* @__PURE__ */ new Map(), e.forEach(sg, t), Zi = null, sn.call(t));
  }
  function sg(t, e) {
    if (!(e.state.loading & 4)) {
      var l = Zi.get(t);
      if (l) var a = l.get(null);
      else {
        l = /* @__PURE__ */ new Map(), Zi.set(t, l);
        for (var u = t.querySelectorAll(
          "link[data-precedence],style[data-precedence]"
        ), n = 0; n < u.length; n++) {
          var i = u[n];
          (i.nodeName === "LINK" || i.getAttribute("media") !== "not all") && (l.set(i.dataset.precedence, i), a = i);
        }
        a && l.set(null, a);
      }
      u = e.instance, i = u.getAttribute("data-precedence"), n = l.get(i) || a, n === a && l.set(null, u), l.set(i, u), this.count++, a = sn.bind(this), u.addEventListener("load", a), u.addEventListener("error", a), n ? n.parentNode.insertBefore(u, n.nextSibling) : (t = t.nodeType === 9 ? t.head : t, t.insertBefore(u, t.firstChild)), e.state.loading |= 4;
    }
  }
  var hu = {
    $$typeof: Ht,
    Provider: null,
    Consumer: null,
    _currentValue: rl,
    _currentValue2: rl,
    _threadCount: 0
  };
  function dg(t, e, l, a, u, n, i, r, d) {
    this.tag = 1, this.containerInfo = t, this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null, this.callbackPriority = 0, this.expirationTimes = vf(-1), this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = vf(0), this.hiddenUpdates = vf(null), this.identifierPrefix = a, this.onUncaughtError = u, this.onCaughtError = n, this.onRecoverableError = i, this.pooledCache = null, this.pooledCacheLanes = 0, this.formState = d, this.transitionTypes = null, this.incompleteTransitions = /* @__PURE__ */ new Map();
  }
  function Th(t, e, l, a, u, n, i, r, d, b, R, D) {
    return t = new dg(
      t,
      e,
      l,
      i,
      d,
      b,
      R,
      D,
      r
    ), e = 1, n === !0 && (e |= 24), n = oe(3, null, null, e), t.current = n, n.stateNode = t, e = Wf(), e.refCount++, t.pooledCache = e, e.refCount++, n.memoizedState = {
      element: a,
      isDehydrated: l,
      cache: e
    }, tc(n), t;
  }
  function ph(t) {
    return t ? (t = Ga, t) : Ga;
  }
  function zh(t, e, l, a, u, n) {
    u = ph(u), a.context === null ? a.context = u : a.pendingContext = u, a = ql(e), a.payload = { element: l }, n = n === void 0 ? null : n, n !== null && (a.callback = n), l = Yl(t, a, e), l !== null && (he(l, t, e), Xu(l, t, e));
  }
  function _h(t, e) {
    if (t = t.memoizedState, t !== null && t.dehydrated !== null) {
      var l = t.retryLane;
      t.retryLane = l !== 0 && l < e ? l : e;
    }
  }
  function jr(t, e) {
    _h(t, e), (t = t.alternate) && _h(t, e);
  }
  function Rh(t) {
    if (t.tag === 13 || t.tag === 31) {
      var e = fa(t, 67108864);
      e !== null && he(e, t, 67108864), jr(t, 67108864);
    }
  }
  function Oh(t) {
    if (t.tag === 13 || t.tag === 31) {
      var e = _e();
      e = yf(e);
      var l = fa(t, e);
      l !== null && he(l, t, e), jr(t, e);
    }
  }
  var vu = !0;
  function mg(t, e, l, a) {
    var u = V.T;
    V.T = null;
    var n = k.p;
    try {
      k.p = 2, qr(t, e, l, a);
    } finally {
      k.p = n, V.T = u;
    }
  }
  function hg(t, e, l, a) {
    var u = V.T;
    V.T = null;
    var n = k.p;
    try {
      k.p = 8, qr(t, e, l, a);
    } finally {
      k.p = n, V.T = u;
    }
  }
  function qr(t, e, l, a) {
    if (vu) {
      var u = Yr(a);
      if (u === null)
        Sr(
          t,
          e,
          a,
          Ki,
          l
        ), Nh(t, a);
      else if (yg(
        u,
        t,
        e,
        l,
        a
      ))
        a.stopPropagation();
      else if (Nh(t, a), e & 4 && -1 < vg.indexOf(t)) {
        for (; u !== null; ) {
          var n = Ca(u);
          if (n !== null)
            switch (n.tag) {
              case 3:
                if (n = n.stateNode, n.current.memoizedState.isDehydrated) {
                  var i = la(n.pendingLanes);
                  if (i !== 0) {
                    var r = n;
                    for (r.pendingLanes |= 2, r.entangledLanes |= 2; i; ) {
                      var d = 1 << 31 - ge(i);
                      r.entanglements[1] |= d, i &= ~d;
                    }
                    nl(n), (vt & 6) === 0 && (Mi = ve() + 500, an(0));
                  }
                }
                break;
              case 31:
              case 13:
                r = fa(n, 2), r !== null && he(r, n, 2), Hi(), jr(n, 2);
            }
          if (n = Yr(a), n === null && Sr(
            t,
            e,
            a,
            Ki,
            l
          ), n === u) break;
          u = n;
        }
        u !== null && a.stopPropagation();
      } else
        Sr(
          t,
          e,
          a,
          null,
          l
        );
    }
  }
  function Yr(t) {
    return t = zf(t), Lr(t);
  }
  var Ki = null;
  function Lr(t) {
    if (Ki = null, t = aa(t), t !== null) {
      var e = y(t);
      if (e === null) t = null;
      else {
        var l = e.tag;
        if (l === 13) {
          if (t = T(e), t !== null) return t;
          t = null;
        } else if (l === 31) {
          if (t = N(e), t !== null) return t;
          t = null;
        } else if (l === 3) {
          if (e.stateNode.current.memoizedState.isDehydrated)
            return e.tag === 3 ? e.stateNode.containerInfo : null;
          t = null;
        } else e !== t && (t = null);
      }
    }
    return Ki = t, null;
  }
  function Ah(t) {
    switch (t) {
      case "beforetoggle":
      case "cancel":
      case "click":
      case "close":
      case "contextmenu":
      case "copy":
      case "cut":
      case "auxclick":
      case "dblclick":
      case "dragend":
      case "dragstart":
      case "drop":
      case "focusin":
      case "focusout":
      case "input":
      case "invalid":
      case "keydown":
      case "keypress":
      case "keyup":
      case "mousedown":
      case "mouseup":
      case "paste":
      case "pause":
      case "play":
      case "pointercancel":
      case "pointerdown":
      case "pointerup":
      case "ratechange":
      case "reset":
      case "seeked":
      case "submit":
      case "toggle":
      case "touchcancel":
      case "touchend":
      case "touchstart":
      case "volumechange":
      case "change":
      case "selectionchange":
      case "textInput":
      case "compositionstart":
      case "compositionend":
      case "compositionupdate":
      case "beforeblur":
      case "afterblur":
      case "beforeinput":
      case "blur":
      case "fullscreenchange":
      case "fullscreenerror":
      case "focus":
      case "hashchange":
      case "popstate":
      case "select":
      case "selectstart":
        return 2;
      case "drag":
      case "dragenter":
      case "dragexit":
      case "dragleave":
      case "dragover":
      case "mousemove":
      case "mouseout":
      case "mouseover":
      case "pointermove":
      case "pointerout":
      case "pointerover":
      case "resize":
      case "scroll":
      case "touchmove":
      case "wheel":
      case "mouseenter":
      case "mouseleave":
      case "pointerenter":
      case "pointerleave":
        return 8;
      case "message":
        switch (Av()) {
          case so:
            return 2;
          case mo:
            return 8;
          case Rn:
          case Nv:
            return 32;
          case ho:
            return 268435456;
          default:
            return 32;
        }
      default:
        return 32;
    }
  }
  var Gr = !1, Wl = null, kl = null, Il = null, dn = /* @__PURE__ */ new Map(), mn = /* @__PURE__ */ new Map(), Pl = [], vg = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(
    " "
  );
  function Nh(t, e) {
    switch (t) {
      case "focusin":
      case "focusout":
        Wl = null;
        break;
      case "dragenter":
      case "dragleave":
        kl = null;
        break;
      case "mouseover":
      case "mouseout":
        Il = null;
        break;
      case "pointerover":
      case "pointerout":
        dn.delete(e.pointerId);
        break;
      case "gotpointercapture":
      case "lostpointercapture":
        mn.delete(e.pointerId);
    }
  }
  function hn(t, e, l, a, u, n) {
    return t === null || t.nativeEvent !== n ? (t = {
      blockedOn: e,
      domEventName: l,
      eventSystemFlags: a,
      nativeEvent: n,
      targetContainers: [u]
    }, e !== null && (e = Ca(e), e !== null && Rh(e)), t) : (t.eventSystemFlags |= a, e = t.targetContainers, u !== null && e.indexOf(u) === -1 && e.push(u), t);
  }
  function yg(t, e, l, a, u) {
    switch (e) {
      case "focusin":
        return Wl = hn(
          Wl,
          t,
          e,
          l,
          a,
          u
        ), !0;
      case "dragenter":
        return kl = hn(
          kl,
          t,
          e,
          l,
          a,
          u
        ), !0;
      case "mouseover":
        return Il = hn(
          Il,
          t,
          e,
          l,
          a,
          u
        ), !0;
      case "pointerover":
        var n = u.pointerId;
        return dn.set(
          n,
          hn(
            dn.get(n) || null,
            t,
            e,
            l,
            a,
            u
          )
        ), !0;
      case "gotpointercapture":
        return n = u.pointerId, mn.set(
          n,
          hn(
            mn.get(n) || null,
            t,
            e,
            l,
            a,
            u
          )
        ), !0;
    }
    return !1;
  }
  function Ch(t) {
    var e = aa(t.target);
    if (e !== null) {
      var l = y(e);
      if (l !== null) {
        if (e = l.tag, e === 13) {
          if (e = T(l), e !== null) {
            t.blockedOn = e, To(t.priority, function() {
              Oh(l);
            });
            return;
          }
        } else if (e === 31) {
          if (e = N(l), e !== null) {
            t.blockedOn = e, To(t.priority, function() {
              Oh(l);
            });
            return;
          }
        } else if (e === 3 && l.stateNode.current.memoizedState.isDehydrated) {
          t.blockedOn = l.tag === 3 ? l.stateNode.containerInfo : null;
          return;
        }
      }
    }
    t.blockedOn = null;
  }
  function Ji(t) {
    if (t.blockedOn !== null) return !1;
    for (var e = t.targetContainers; 0 < e.length; ) {
      var l = Yr(t.nativeEvent);
      if (l === null) {
        l = t.nativeEvent;
        var a = new l.constructor(
          l.type,
          l
        );
        pf = a, l.target.dispatchEvent(a), pf = null;
      } else
        return e = Ca(l), e !== null && Rh(e), t.blockedOn = l, !1;
      e.shift();
    }
    return !0;
  }
  function Dh(t, e, l) {
    Ji(t) && l.delete(e);
  }
  function gg() {
    Gr = !1, Wl !== null && Ji(Wl) && (Wl = null), kl !== null && Ji(kl) && (kl = null), Il !== null && Ji(Il) && (Il = null), dn.forEach(Dh), mn.forEach(Dh);
  }
  function $i(t, e) {
    t.blockedOn === e && (t.blockedOn = null, Gr || (Gr = !0, f.unstable_scheduleCallback(
      f.unstable_NormalPriority,
      gg
    )));
  }
  var Fi = null;
  function Mh(t) {
    Fi !== t && (Fi = t, f.unstable_scheduleCallback(
      f.unstable_NormalPriority,
      function() {
        Fi === t && (Fi = null);
        for (var e = 0; e < t.length; e += 3) {
          var l = t[e], a = t[e + 1], u = t[e + 2];
          if (typeof a != "function") {
            if (Lr(a || l) === null)
              continue;
            break;
          }
          var n = Ca(l);
          n !== null && (t.splice(e, 3), e -= 3, Tc(
            n,
            {
              pending: !0,
              data: u,
              method: l.method,
              action: a
            },
            a,
            u
          ));
        }
      }
    ));
  }
  function yu(t) {
    function e(d) {
      return $i(d, t);
    }
    Wl !== null && $i(Wl, t), kl !== null && $i(kl, t), Il !== null && $i(Il, t), dn.forEach(e), mn.forEach(e);
    for (var l = 0; l < Pl.length; l++) {
      var a = Pl[l];
      a.blockedOn === t && (a.blockedOn = null);
    }
    for (; 0 < Pl.length && (l = Pl[0], l.blockedOn === null); )
      Ch(l), l.blockedOn === null && Pl.shift();
    if (l = (t.ownerDocument || t).$$reactFormReplay, l != null)
      for (a = 0; a < l.length; a += 3) {
        var u = l[a], n = l[a + 1], i = u[re] || null;
        if (typeof n == "function")
          i || Mh(l);
        else if (i) {
          var r = null;
          if (n && n.hasAttribute("formAction")) {
            if (u = n, i = n[re] || null)
              r = i.formAction;
            else if (Lr(u) !== null) continue;
          } else r = i.action;
          typeof r == "function" ? l[a + 1] = r : (l.splice(a, 3), a -= 3), Mh(l);
        }
      }
  }
  function Uh() {
    function t(n) {
      n.canIntercept && n.info === "react-transition" && n.intercept({
        handler: function() {
          return new Promise(function(i) {
            return u = i;
          });
        },
        focusReset: "manual",
        scroll: "manual"
      });
    }
    function e() {
      u !== null && (u(), u = null), a || setTimeout(l, 20);
    }
    function l() {
      if (!a && !navigation.transition) {
        var n = navigation.currentEntry;
        n && n.url != null && navigation.navigate(n.url, {
          state: n.getState(),
          info: "react-transition",
          history: "replace"
        });
      }
    }
    if (typeof navigation == "object") {
      var a = !1, u = null;
      return navigation.addEventListener("navigate", t), navigation.addEventListener("navigatesuccess", e), navigation.addEventListener("navigateerror", e), setTimeout(l, 100), function() {
        a = !0, navigation.removeEventListener("navigate", t), navigation.removeEventListener("navigatesuccess", e), navigation.removeEventListener("navigateerror", e), u !== null && (u(), u = null);
      };
    }
  }
  function Xr(t) {
    this._internalRoot = t;
  }
  Wi.prototype.render = Xr.prototype.render = function(t) {
    var e = this._internalRoot;
    if (e === null) throw Error(c(409));
    var l = e.current, a = _e();
    zh(l, a, t, e, null, null);
  }, Wi.prototype.unmount = Xr.prototype.unmount = function() {
    var t = this._internalRoot;
    if (t !== null) {
      this._internalRoot = null;
      var e = t.containerInfo;
      zh(t.current, 2, null, t, null, null), Hi(), e[Na] = null;
    }
  };
  function Wi(t) {
    this._internalRoot = t;
  }
  Wi.prototype.unstable_scheduleHydration = function(t) {
    if (t) {
      var e = bo();
      t = { blockedOn: null, target: t, priority: e };
      for (var l = 0; l < Pl.length && e !== 0 && e < Pl[l].priority; l++) ;
      Pl.splice(l, 0, t), l === 0 && Ch(t);
    }
  };
  var xh = o.version;
  if (xh !== "19.3.1")
    throw Error(
      c(
        527,
        xh,
        "19.3.1"
      )
    );
  k.findDOMNode = function(t) {
    var e = t._reactInternals;
    if (e === void 0)
      throw typeof t.render == "function" ? Error(c(188)) : (t = Object.keys(t).join(","), Error(c(268, t)));
    return t = U(e), t = t !== null ? _(t) : null, t = t === null ? null : t.stateNode, t;
  };
  var Sg = {
    bundleType: 0,
    version: "19.3.1",
    rendererPackageName: "react-dom",
    currentDispatcherRef: V,
    reconcilerVersion: "19.3.1"
  };
  if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
    var ki = __REACT_DEVTOOLS_GLOBAL_HOOK__;
    if (!ki.isDisabled && ki.supportsFiber)
      try {
        Tu = ki.inject(
          Sg
        ), ye = ki;
      } catch {
      }
  }
  return yn.createRoot = function(t, e) {
    if (!m(t)) throw Error(c(299));
    var l = !1, a = "", u = pd, n = zd, i = _d;
    return e != null && (e.unstable_strictMode === !0 && (l = !0), e.identifierPrefix !== void 0 && (a = e.identifierPrefix), e.onUncaughtError !== void 0 && (u = e.onUncaughtError), e.onCaughtError !== void 0 && (n = e.onCaughtError), e.onRecoverableError !== void 0 && (i = e.onRecoverableError)), e = Th(
      t,
      1,
      !1,
      null,
      null,
      l,
      a,
      null,
      u,
      n,
      i,
      Uh
    ), t[Na] = e.current, gr(t), new Xr(e);
  }, yn.hydrateRoot = function(t, e, l) {
    if (!m(t)) throw Error(c(299));
    var a = !1, u = "", n = pd, i = zd, r = _d, d = null;
    return l != null && (l.unstable_strictMode === !0 && (a = !0), l.identifierPrefix !== void 0 && (u = l.identifierPrefix), l.onUncaughtError !== void 0 && (n = l.onUncaughtError), l.onCaughtError !== void 0 && (i = l.onCaughtError), l.onRecoverableError !== void 0 && (r = l.onRecoverableError), l.formState !== void 0 && (d = l.formState)), e = Th(
      t,
      1,
      !0,
      e,
      l ?? null,
      a,
      u,
      d,
      n,
      i,
      r,
      Uh
    ), e.context = ph(null), l = e.current, a = _e(), a = yf(a), u = ql(a), u.callback = null, Yl(l, u, a), l = a, e.current.lanes = l, zu(e, l), nl(e), t[Na] = e.current, gr(t), new Wi(e);
  }, yn.version = "19.3.1", yn;
}
var Vh;
function Ng() {
  if (Vh) return Vr.exports;
  Vh = 1;
  function f() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(f);
      } catch (o) {
        console.error(o);
      }
  }
  return f(), Vr.exports = Ag(), Vr.exports;
}
var Cg = Ng(), O = to();
var lf = /^(?:[a-z][a-z0-9+.-]*:|[\\/]{2})/i, Dg = /^[\\/]{2}/;
function Mg(f, o) {
  return o + f.replace(/\\/g, "/");
}
function Zh(f) {
  return typeof f == "object" && f != null && "pathname" in f && "search" in f && "hash" in f && "state" in f && "key" in f;
}
function Ug(f = {}) {
  let { initialEntries: o = ["/"], initialIndex: s, v5Compat: c = !1 } = f, m;
  m = o.map(
    (x, L) => _(
      x,
      typeof x == "string" ? null : x.state,
      L === 0 ? "default" : void 0,
      typeof x == "string" ? void 0 : x.mask
    )
  );
  let y = A(
    s ?? m.length - 1
  ), T = "POP", N = null;
  function A(x) {
    return Math.min(Math.max(x, 0), m.length - 1);
  }
  function U() {
    return m[y];
  }
  function _(x, L = null, X, B) {
    let et = Hg(
      m ? U().pathname : "/",
      x,
      L,
      X,
      B
    );
    return we(
      et.pathname.charAt(0) === "/",
      `relative pathnames are not supported in memory history: ${JSON.stringify(
        x
      )}`
    ), et;
  }
  function h(x) {
    return typeof x == "string" ? x : Sn(x);
  }
  return {
    get index() {
      return y;
    },
    get action() {
      return T;
    },
    get location() {
      return U();
    },
    createHref: h,
    createURL(x) {
      return new URL(h(x), "http://localhost");
    },
    encodeLocation(x) {
      let L = typeof x == "string" ? Ra(x) : x;
      return {
        pathname: L.pathname || "",
        search: L.search || "",
        hash: L.hash || ""
      };
    },
    push(x, L) {
      T = "PUSH";
      let X = Zh(x) ? x : _(x, L);
      y += 1, m.splice(y, m.length, X), c && N && N({ action: T, location: X, delta: 1 });
    },
    replace(x, L) {
      T = "REPLACE";
      let X = Zh(x) ? x : _(x, L);
      m[y] = X, c && N && N({ action: T, location: X, delta: 0 });
    },
    go(x) {
      T = "POP";
      let L = A(y + x), X = m[L];
      y = L, N && N({ action: T, location: X, delta: x });
    },
    listen(x) {
      return N = x, () => {
        N = null;
      };
    }
  };
}
function xt(f, o) {
  if (f === !1 || f === null || typeof f > "u")
    throw new Error(o);
}
function we(f, o) {
  if (!f) {
    typeof console < "u" && console.warn(o);
    try {
      throw new Error(o);
    } catch {
    }
  }
}
function xg() {
  return Math.random().toString(36).substring(2, 10);
}
function Hg(f, o, s = null, c, m) {
  return {
    pathname: typeof f == "string" ? f : f.pathname,
    search: "",
    hash: "",
    ...typeof o == "string" ? Ra(o) : o,
    state: s,
    // TODO: This could be cleaned up.  push/replace should probably just take
    // full Locations now and avoid the need to run through this flow at all
    // But that's a pretty big refactor to the current test suite so going to
    // keep as is for the time being and just let any incoming keys take precedence
    key: o && o.key || c || xg(),
    mask: m
  };
}
function Sn({
  pathname: f = "/",
  search: o = "",
  hash: s = ""
}) {
  return o && o !== "?" && (f += o.charAt(0) === "?" ? o : "?" + o), s && s !== "#" && (f += s.charAt(0) === "#" ? s : "#" + s), f;
}
function Ra(f) {
  let o = {};
  if (f) {
    let s = f.indexOf("#");
    s >= 0 && (o.hash = f.substring(s), f = f.substring(0, s));
    let c = f.indexOf("?");
    c >= 0 && (o.search = f.substring(c), f = f.substring(0, c)), f && (o.pathname = f);
  }
  return o;
}
var Ir = new URL("http://localhost");
function Ih(f) {
  if (f.createURL)
    return f.createURL("/");
  try {
    return new URL(f.createHref("/"), Ir);
  } catch {
    return Ir;
  }
}
function $r(f, o) {
  return f.origin === o.origin && (f.origin !== "null" || f.protocol === o.protocol && f.host === o.host);
}
function Ph(f, o) {
  if (f.startsWith("//"))
    return !0;
  let s = o.protocol.toLowerCase();
  return f.toLowerCase().startsWith(s) ? o.host === "" || f.slice(s.length).startsWith("//") : !1;
}
function tv(f) {
  let o = f.replace(/[\t\n\r]/g, ""), s = 0;
  for (; o.charCodeAt(s) <= 32; ) s++;
  if (o = o.slice(s), !lf.test(o)) return;
  let c;
  try {
    c = new URL(f, Ir);
  } catch {
    return;
  }
  if (!Ph(f, c))
    throw new Error("External navigation is not allowed");
}
function ev(f, o, s, c) {
  let m = null;
  try {
    m = f == null ? null : new URL(f, s);
  } catch {
  }
  let y = new URL(o, s), T = m != null && !$r(m, s), N = !$r(y, s);
  if (c === "reject") {
    if (T || N)
      throw new Error("External navigation is not allowed");
  } else if (N && (m == null || !Ph(f, m) || !$r(m, y)))
    throw new Error("External navigation is not allowed");
}
function lv(f, o, s = "/") {
  return Bg(f, o, s, !1);
}
function Bg(f, o, s, c, m) {
  let y = typeof o == "string" ? Ra(o) : o, T = Rl(y.pathname || "/", s);
  if (T == null)
    return null;
  let N = jg(f), A = null, U = Jg(T);
  for (let _ = 0; A == null && _ < N.length; ++_)
    A = Kg(
      N[_],
      U,
      c
    );
  return A;
}
function jg(f) {
  let o = av(f);
  return qg(o), o;
}
function av(f, o = [], s = [], c = "", m = !1) {
  let y = (T, N, A = m, U) => {
    let _ = {
      relativePath: U === void 0 ? T.path || "" : U,
      caseSensitive: T.caseSensitive === !0,
      childrenIndex: N,
      route: T
    };
    if (_.relativePath.startsWith("/")) {
      if (!_.relativePath.startsWith(c) && A)
        return;
      xt(
        _.relativePath.startsWith(c),
        `Absolute route path "${_.relativePath}" nested under path "${c}" is not valid. An absolute child route path must start with the combined path of all its parent routes.`
      ), _.relativePath = _.relativePath.slice(c.length);
    }
    let h = Ze([c, _.relativePath]), M = s.concat(_);
    T.children && T.children.length > 0 && (xt(
      // Our types know better, but runtime JS may not!
      // @ts-expect-error
      T.index !== !0,
      `Index routes must not have child routes. Please remove all child routes from route path "${h}".`
    ), av(
      T.children,
      o,
      M,
      h,
      A
    )), !(T.path == null && !T.index) && o.push({
      path: h,
      score: Zg(h, T.index),
      routesMeta: M.map((x, L) => {
        let [X, B] = iv(
          x.relativePath,
          x.caseSensitive,
          L === M.length - 1
        );
        return {
          ...x,
          matcher: X,
          compiledParams: B
        };
      })
    });
  };
  return f.forEach((T, N) => {
    if (T.path === "" || !T.path?.includes("?"))
      y(T, N);
    else
      for (let A of uv(T.path))
        y(T, N, !0, A);
  }), o;
}
function uv(f) {
  let o = f.split("/");
  if (o.length === 0) return [];
  let [s, ...c] = o, m = s.endsWith("?"), y = s.replace(/\?$/, "");
  if (c.length === 0)
    return m ? [y, ""] : [y];
  let T = uv(c.join("/")), N = [];
  return N.push(
    ...T.map(
      (A) => A === "" ? y : [y, A].join("/")
    )
  ), m && N.push(...T), N.map(
    (A) => f.startsWith("/") && A === "" ? "/" : A
  );
}
function qg(f) {
  f.sort(
    (o, s) => o.score !== s.score ? s.score - o.score : wg(
      o.routesMeta.map((c) => c.childrenIndex),
      s.routesMeta.map((c) => c.childrenIndex)
    )
  );
}
var Yg = /^:[\w-]+$/, Lg = 3, Gg = 2, Xg = 1, Qg = 10, Vg = -2, wh = (f) => f === "*";
function Zg(f, o) {
  let s = f.split("/"), c = s.length;
  return s.some(wh) && (c += Vg), o && (c += Gg), s.filter((m) => !wh(m)).reduce(
    (m, y) => m + (Yg.test(y) ? Lg : y === "" ? Xg : Qg),
    c
  );
}
function wg(f, o) {
  return f.length === o.length && f.slice(0, -1).every((c, m) => c === o[m]) ? (
    // If two routes are siblings, we should try to match the earlier sibling
    // first. This allows people to have fine-grained control over the matching
    // behavior by simply putting routes with identical paths in the order they
    // want them tried.
    f[f.length - 1] - o[o.length - 1]
  ) : (
    // Otherwise, it doesn't really make sense to rank non-siblings by index,
    // so they sort equally.
    0
  );
}
function Kg(f, o, s = !1) {
  let { routesMeta: c } = f, m = {}, y = "/", T = [];
  for (let N = 0; N < c.length; ++N) {
    let A = c[N], U = N === c.length - 1, _ = y === "/" ? o : o.slice(y.length) || "/", h = {
      path: A.relativePath,
      caseSensitive: A.caseSensitive,
      end: U
    }, M = (
      // Use precomputed matcher if it exists
      A.matcher && A.compiledParams ? nv(
        h,
        _,
        A.matcher,
        A.compiledParams
      ) : ef(h, _)
    ), x = A.route;
    if (!M && U && s && !c[c.length - 1].route.index && (M = ef(
      {
        path: A.relativePath,
        caseSensitive: A.caseSensitive,
        end: !1
      },
      _
    )), !M)
      return null;
    Object.assign(m, M.params), T.push({
      // TODO: Can this as be avoided?
      params: m,
      pathname: Ze([y, M.pathname]),
      pathnameBase: Wg(
        Ze([y, M.pathnameBase])
      ),
      route: x
    }), M.pathnameBase !== "/" && (y = Ze([y, M.pathnameBase]));
  }
  return T;
}
var Kh = 12;
function ef(f, o) {
  typeof f == "string" && (f = { path: f, caseSensitive: !1, end: !0 });
  let { path: s } = f, c = 0;
  for (let T = s.indexOf("?"); T !== -1; T = s.indexOf("?", T + 1))
    if (++c > Kh)
      throw new Error(
        `Path pattern ${JSON.stringify(s)} exceeds the limit of ${Kh} optional segments.`
      );
  let [m, y] = iv(
    s,
    f.caseSensitive,
    f.end
  );
  return nv(f, o, m, y);
}
function nv(f, o, s, c) {
  let m = o.match(s);
  if (!m) return null;
  let y = m[0], T = Su(y, 1), N = m.slice(1);
  return {
    params: c.reduce(
      (U, { paramName: _, isOptional: h }, M) => {
        if (_ === "*") {
          let L = N[M] || "";
          T = Su(
            y.slice(0, y.length - L.length),
            1
          );
        }
        const x = N[M];
        return h && !x ? U[_] = void 0 : U[_] = (x || "").replace(/%2F/g, "/"), U;
      },
      {}
    ),
    pathname: y,
    pathnameBase: T,
    pattern: f
  };
}
function iv(f, o = !1, s = !0) {
  we(
    f === "*" || !f.endsWith("*") || f.endsWith("/*"),
    `Route path "${f}" will be treated as if it were "${f.replace(/\*$/, "/*")}" because the \`*\` character must always follow a \`/\` in the pattern. To get rid of this warning, please change the route path to "${f.replace(/\*$/, "/*")}".`
  );
  let c = [], m = "^" + f.replace(/\/*\*?$/, "").replace(/^\/*/, "/").replace(/[\\.*+^${}|()[\]]/g, "\\$&").replace(
    /\/:([\w-]+)(\?)?/g,
    (T, N, A, U, _) => {
      if (c.push({ paramName: N, isOptional: A != null }), A) {
        let h = _.charAt(U + T.length);
        return h && h !== "/" ? "/([^\\/]*)" : "(?:/([^\\/]*))?";
      }
      return "/([^\\/]+)";
    }
  ).replace(/\/([\w-]+)\?(\/|$)/g, "(/$1)?$2");
  return f.endsWith("*") ? (c.push({ paramName: "*" }), m += f === "*" || f === "/*" ? "(.*)$" : "(?:\\/(.+)|\\/*)$") : s ? m += "\\/*$" : f !== "" && f !== "/" && (m += "(?:(?=\\/|$))"), [new RegExp(m, o ? void 0 : "i"), c];
}
function Jg(f) {
  try {
    return f.split("/").map((o) => decodeURIComponent(o).replace(/\//g, "%2F")).join("/");
  } catch (o) {
    return we(
      !1,
      `The URL path "${f}" could not be decoded because it is a malformed URL segment. This is probably due to a bad percent encoding (${o}).`
    ), f;
  }
}
function Rl(f, o) {
  if (o === "/") return f;
  if (!f.toLowerCase().startsWith(o.toLowerCase()))
    return null;
  let s = o.endsWith("/") ? o.length - 1 : o.length, c = f.charAt(s);
  return c && c !== "/" ? null : f.slice(s) || "/";
}
function $g(f, o = "/") {
  let {
    pathname: s,
    search: c = "",
    hash: m = ""
  } = typeof f == "string" ? Ra(f) : f, y;
  return s ? (s = cv(s), s.startsWith("/") || s.startsWith("\\") ? y = Jh(s.substring(1), "/") : y = Jh(s, o)) : y = o, {
    pathname: y,
    search: kg(c),
    hash: Ig(m)
  };
}
function Jh(f, o) {
  let s = Su(o).split("/");
  return f.split("/").forEach((m) => {
    m === ".." ? s.length > 1 && s.pop() : m !== "." && s.push(m);
  }), s.length > 1 ? s.join("/") : "/";
}
function Fr(f, o, s, c) {
  return `Cannot include a '${f}' character in a manually specified \`to.${o}\` field [${JSON.stringify(
    c
  )}].  Please separate it out to the \`to.${s}\` field. Alternatively you may provide the full path as a string in <Link to="..."> and the router will parse it for you.`;
}
function Fg(f) {
  return f.filter(
    (o, s) => s === 0 || o.route.path && o.route.path.length > 0
  );
}
function fv(f) {
  let o = Fg(f);
  return o.map(
    (s, c) => c === o.length - 1 ? s.pathname : s.pathnameBase
  );
}
function eo(f, o, s, c = !1) {
  let m;
  typeof f == "string" ? m = Ra(f) : (m = { ...f }, xt(
    !m.pathname || !m.pathname.includes("?"),
    Fr("?", "pathname", "search", m)
  ), xt(
    !m.pathname || !m.pathname.includes("#"),
    Fr("#", "pathname", "hash", m)
  ), xt(
    !m.search || !m.search.includes("#"),
    Fr("#", "search", "hash", m)
  ));
  let y = f === "" || m.pathname === "", T = y ? "/" : m.pathname, N;
  if (T == null)
    N = s;
  else {
    let h = o.length - 1;
    if (!c && T.startsWith("..")) {
      let M = T.split("/");
      for (; M[0] === ".."; )
        M.shift(), h -= 1;
      m.pathname = M.join("/");
    }
    N = h >= 0 ? o[h] : "/";
  }
  let A = $g(m, N), U = T && T !== "/" && T.endsWith("/"), _ = (y || T === ".") && s.endsWith("/");
  return !A.pathname.endsWith("/") && (U || _) && (A.pathname += "/"), A;
}
var cv = (f) => f.replace(/[\\/]{2,}/g, "/"), Ze = (f) => cv(f.join("/"));
function Su(f, o = 0) {
  let s = f.length;
  for (; s > o && f.charCodeAt(s - 1) === 47; )
    s--;
  return s === f.length ? f : f.slice(0, s);
}
var Wg = (f) => Su(f).replace(/^\/*/, "/"), kg = (f) => !f || f === "?" ? "" : f.startsWith("?") ? f : "?" + f, Ig = (f) => !f || f === "#" ? "" : f.startsWith("#") ? f : "#" + f, Pg = class {
  constructor(f, o, s, c = !1) {
    this.status = f, this.statusText = o || "", this.internal = c, s instanceof Error ? (this.data = s.toString(), this.error = s) : this.data = s;
  }
};
function t1(f) {
  return f != null && typeof f.status == "number" && typeof f.statusText == "string" && typeof f.internal == "boolean" && "data" in f;
}
function e1(f) {
  let o = f.map((s) => s.route.path).filter(Boolean);
  return Ze(o) || "/";
}
var rv = typeof window < "u" && typeof window.document < "u" && typeof window.document.createElement < "u";
function ov(f, o) {
  let s = f;
  if (typeof s != "string" || !lf.test(s))
    return {
      absoluteURL: void 0,
      isExternal: !1,
      to: s
    };
  let c = s, m = !1;
  if (rv)
    try {
      let y = new URL(window.location.href), T = Dg.test(s) ? new URL(Mg(s, y.protocol)) : new URL(s), N = Rl(T.pathname, o);
      T.origin === y.origin && N != null ? s = N + T.search + T.hash : m = !0;
    } catch {
      we(
        !1,
        `<Link to="${s}"> contains an invalid URL which will probably break when clicked - please update to a valid URL path.`
      );
    }
  return {
    absoluteURL: c,
    isExternal: m,
    to: s
  };
}
Object.getOwnPropertyNames(Object.prototype).sort().join("\0");
var sv = [
  "POST",
  "PUT",
  "PATCH",
  "DELETE"
];
new Set(
  sv
);
var l1 = [
  "GET",
  ...sv
];
new Set(l1);
var a1 = [
  "about:",
  "blob:",
  "chrome:",
  "chrome-untrusted:",
  "content:",
  "data:",
  "devtools:",
  "file:",
  "filesystem:",
  // eslint-disable-next-line no-script-url
  "javascript:"
];
function u1(f) {
  try {
    return a1.includes(new URL(f).protocol);
  } catch {
    return !1;
  }
}
var Eu = O.createContext(null);
Eu.displayName = "DataRouter";
var af = O.createContext(null);
af.displayName = "DataRouterState";
var dv = O.createContext(!1);
function n1() {
  return O.useContext(dv);
}
var mv = O.createContext({
  isTransitioning: !1
});
mv.displayName = "ViewTransition";
var i1 = O.createContext(
  /* @__PURE__ */ new Map()
);
i1.displayName = "Fetchers";
var f1 = O.createContext(null);
f1.displayName = "Await";
var Be = O.createContext(
  null
);
Be.displayName = "Navigation";
var En = O.createContext(
  null
);
En.displayName = "Location";
var il = O.createContext({
  outlet: null,
  matches: [],
  isDataRoute: !1
});
il.displayName = "Route";
var lo = O.createContext(null);
lo.displayName = "RouteError";
var hv = "REACT_ROUTER_ERROR", c1 = "REDIRECT", r1 = "ROUTE_ERROR_RESPONSE";
function o1(f) {
  if (f.startsWith(`${hv}:${c1}:{`))
    try {
      let o = JSON.parse(f.slice(28));
      if (typeof o == "object" && o && typeof o.status == "number" && typeof o.statusText == "string" && typeof o.location == "string" && typeof o.reloadDocument == "boolean" && typeof o.replace == "boolean")
        return o;
    } catch {
    }
}
function s1(f) {
  if (f.startsWith(
    `${hv}:${r1}:{`
  ))
    try {
      let o = JSON.parse(f.slice(40));
      if (typeof o == "object" && o && typeof o.status == "number" && typeof o.statusText == "string")
        return new Pg(
          o.status,
          o.statusText,
          o.data
        );
    } catch {
    }
}
function d1(f, { relative: o } = {}) {
  xt(
    bn(),
    // TODO: This error is probably because they somehow have 2 versions of the
    // router loaded. We can help them understand how to avoid that.
    "useHref() may be used only in the context of a <Router> component."
  );
  let { basename: s, navigator: c } = O.useContext(Be), { hash: m, pathname: y, search: T } = Tn(f, { relative: o }), N = y;
  return s !== "/" && (N = y === "/" ? s : Ze([s, y])), c.createHref({ pathname: N, search: T, hash: m });
}
function bn() {
  return O.useContext(En) != null;
}
function fl() {
  return xt(
    bn(),
    // TODO: This error is probably because they somehow have 2 versions of the
    // router loaded. We can help them understand how to avoid that.
    "useLocation() may be used only in the context of a <Router> component."
  ), O.useContext(En).location;
}
var vv = "You should call navigate() in a React.useEffect(), not when your component is first rendered.";
function yv(f) {
  O.useContext(Be).static || O.useLayoutEffect(f);
}
function gv() {
  let { isDataRoute: f } = O.useContext(il);
  return f ? O1() : m1();
}
function m1() {
  xt(
    bn(),
    // TODO: This error is probably because they somehow have 2 versions of the
    // router loaded. We can help them understand how to avoid that.
    "useNavigate() may be used only in the context of a <Router> component."
  );
  let f = O.useContext(Eu), { basename: o, navigator: s } = O.useContext(Be), { matches: c } = O.useContext(il), { pathname: m } = fl(), y = JSON.stringify(fv(c)), T = O.useRef(!1);
  return yv(() => {
    T.current = !0;
  }), O.useCallback(
    (A, U = {}) => {
      if (we(T.current, vv), !T.current) return;
      if (typeof A == "number") {
        s.go(A);
        return;
      }
      let _ = eo(
        A,
        JSON.parse(y),
        m,
        U.relative === "path"
      );
      f == null && o !== "/" && (_.pathname = _.pathname === "/" ? o : Ze([o, _.pathname])), ev(
        typeof A == "string" ? A : Sn(A),
        s.createHref(_),
        Ih(s),
        "reject"
      ), (U.replace ? s.replace : s.push)(
        _,
        U.state,
        U
      );
    },
    [
      o,
      s,
      y,
      m,
      f
    ]
  );
}
O.createContext(null);
function h1() {
  let { matches: f } = O.useContext(il);
  return f[f.length - 1]?.params ?? {};
}
function Tn(f, { relative: o } = {}) {
  let { matches: s } = O.useContext(il), { pathname: c } = fl(), m = JSON.stringify(fv(s));
  return O.useMemo(
    () => eo(
      f,
      JSON.parse(m),
      c,
      o === "path"
    ),
    [f, m, c, o]
  );
}
function v1(f, o) {
  return Sv(f, o);
}
function Sv(f, o, s) {
  xt(
    bn(),
    // TODO: This error is probably because they somehow have 2 versions of the
    // router loaded. We can help them understand how to avoid that.
    "useRoutes() may be used only in the context of a <Router> component."
  );
  let { navigator: c } = O.useContext(Be), { matches: m } = O.useContext(il), y = m[m.length - 1], T = y ? y.params : {}, N = y ? y.pathname : "/", A = y ? y.pathnameBase : "/", U = y && y.route;
  {
    let B = U && U.path || "";
    bv(
      N,
      !U || B.endsWith("*") || B.endsWith("*?"),
      `You rendered descendant <Routes> (or called \`useRoutes()\`) at "${N}" (under <Route path="${B}">) but the parent route path has no trailing "*". This means if you navigate deeper, the parent won't match anymore and therefore the child routes will never render.

Please change the parent <Route path="${B}"> to <Route path="${B === "/" ? "*" : `${B}/*`}">.`
    );
  }
  let _ = fl(), h;
  if (o) {
    let B = typeof o == "string" ? Ra(o) : o;
    xt(
      A === "/" || B.pathname?.startsWith(A),
      `When overriding the location using \`<Routes location>\` or \`useRoutes(routes, location)\`, the location pathname must begin with the portion of the URL pathname that was matched by all parent routes. The current pathname base is "${A}" but pathname "${B.pathname}" was given in the \`location\` prop.`
    ), h = B;
  } else
    h = _;
  let M = h.pathname || "/", x = M;
  if (A !== "/") {
    let B = A.replace(/^\//, "").split("/");
    x = "/" + M.replace(/^\//, "").split("/").slice(B.length).join("/");
  }
  let L = s && s.state.matches.length ? (
    // If we're in a data router, use the matches we've already identified but ensure
    // we have the latest route instances from the manifest in case elements have changed
    s.state.matches.map(
      (B) => Object.assign(B, {
        route: s.manifest[B.route.id] || B.route
      })
    )
  ) : lv(f, { pathname: x });
  we(
    U || L != null,
    `No routes matched location "${h.pathname}${h.search}${h.hash}" `
  ), we(
    L == null || L[L.length - 1].route.element !== void 0 || L[L.length - 1].route.Component !== void 0 || L[L.length - 1].route.lazy !== void 0,
    `Matched leaf route at location "${h.pathname}${h.search}${h.hash}" does not have an element or Component. This means it will render an <Outlet /> with a null value by default resulting in an "empty" page.`
  );
  let X = b1(
    L && L.map(
      (B) => Object.assign({}, B, {
        params: Object.assign({}, T, B.params),
        pathname: Ze([
          A,
          // Re-encode pathnames that were decoded inside matchRoutes.
          // Pre-encode `%`, `?` and `#` ahead of `encodeLocation` because it uses
          // `new URL()` internally and we need to prevent it from treating
          // them as separators
          c.encodeLocation ? c.encodeLocation(
            B.pathname.replace(/%/g, "%25").replace(/\?/g, "%3F").replace(/#/g, "%23")
          ).pathname : B.pathname
        ]),
        pathnameBase: B.pathnameBase === "/" ? A : Ze([
          A,
          // Re-encode pathnames that were decoded inside matchRoutes
          // Pre-encode `%`, `?` and `#` ahead of `encodeLocation` because it uses
          // `new URL()` internally and we need to prevent it from treating
          // them as separators
          c.encodeLocation ? c.encodeLocation(
            B.pathnameBase.replace(/%/g, "%25").replace(/\?/g, "%3F").replace(/#/g, "%23")
          ).pathname : B.pathnameBase
        ])
      })
    ),
    m,
    s
  );
  return o && X ? /* @__PURE__ */ O.createElement(
    En.Provider,
    {
      value: {
        location: {
          pathname: "/",
          search: "",
          hash: "",
          state: null,
          key: "default",
          mask: void 0,
          ...h
        },
        navigationType: "POP"
        /* Pop */
      }
    },
    X
  ) : X;
}
function y1() {
  let f = R1(), o = t1(f) ? `${f.status} ${f.statusText}` : f instanceof Error ? f.message : JSON.stringify(f), s = f instanceof Error ? f.stack : null, c = "rgba(200,200,200, 0.5)", m = { padding: "0.5rem", backgroundColor: c }, y = { padding: "2px 4px", backgroundColor: c }, T = null;
  return console.error(
    "Error handled by React Router default ErrorBoundary:",
    f
  ), T = /* @__PURE__ */ O.createElement(O.Fragment, null, /* @__PURE__ */ O.createElement("p", null, "💿 Hey developer 👋"), /* @__PURE__ */ O.createElement("p", null, "You can provide a way better UX than this when your app throws errors by providing your own ", /* @__PURE__ */ O.createElement("code", { style: y }, "ErrorBoundary"), " or", " ", /* @__PURE__ */ O.createElement("code", { style: y }, "errorElement"), " prop on your route.")), /* @__PURE__ */ O.createElement(O.Fragment, null, /* @__PURE__ */ O.createElement("h2", null, "Unexpected Application Error!"), /* @__PURE__ */ O.createElement("h3", { style: { fontStyle: "italic" } }, o), s ? /* @__PURE__ */ O.createElement("pre", { style: m }, s) : null, T);
}
var g1 = /* @__PURE__ */ O.createElement(y1, null), Ev = class extends O.Component {
  constructor(f) {
    super(f), this.state = {
      location: f.location,
      revalidation: f.revalidation,
      error: f.error
    };
  }
  static getDerivedStateFromError(f) {
    return { error: f };
  }
  static getDerivedStateFromProps(f, o) {
    return o.location !== f.location || o.revalidation !== "idle" && f.revalidation === "idle" ? {
      error: f.error,
      location: f.location,
      revalidation: f.revalidation
    } : {
      error: f.error !== void 0 ? f.error : o.error,
      location: o.location,
      revalidation: f.revalidation || o.revalidation
    };
  }
  componentDidCatch(f, o) {
    this.props.onError ? this.props.onError(f, o) : console.error(
      "React Router caught the following error during render",
      f
    );
  }
  render() {
    let f = this.state.error;
    if (this.context && typeof f == "object" && f && "digest" in f && typeof f.digest == "string") {
      const s = s1(f.digest);
      s && (f = s);
    }
    let o = f !== void 0 ? /* @__PURE__ */ O.createElement(il.Provider, { value: this.props.routeContext }, /* @__PURE__ */ O.createElement(
      lo.Provider,
      {
        value: f,
        children: this.props.component
      }
    )) : this.props.children;
    return this.context ? /* @__PURE__ */ O.createElement(S1, { error: f }, o) : o;
  }
};
Ev.contextType = dv;
var Wr = /* @__PURE__ */ new WeakMap();
function S1({
  children: f,
  error: o
}) {
  let { basename: s, navigator: c } = O.useContext(Be);
  if (typeof o == "object" && o && "digest" in o && typeof o.digest == "string") {
    let m = o1(o.digest);
    if (m) {
      let y = Wr.get(o);
      if (y) throw y;
      let T = ov(m.location, s), N = T.absoluteURL || T.to;
      if (ev(
        m.location,
        N,
        Ih(c),
        "allow-explicit"
      ), u1(N))
        throw new Error("Invalid redirect location");
      if (rv && !Wr.get(o))
        if (T.isExternal || m.reloadDocument)
          window.location.href = N;
        else {
          const A = Promise.resolve().then(
            () => window.__reactRouterDataRouter.navigate(T.to, {
              replace: m.replace
            })
          );
          throw Wr.set(o, A), A;
        }
      return /* @__PURE__ */ O.createElement("meta", { httpEquiv: "refresh", content: `0;url=${N}` });
    }
  }
  return f;
}
function E1({ routeContext: f, match: o, children: s }) {
  let c = O.useContext(Eu);
  return c && c.static && c.staticContext && (o.route.errorElement || o.route.ErrorBoundary) && (c.staticContext._deepestRenderedBoundaryId = o.route.id), /* @__PURE__ */ O.createElement(il.Provider, { value: f }, s);
}
function b1(f, o = [], s) {
  let c = s?.state;
  if (f == null) {
    if (!c)
      return null;
    if (c.errors)
      f = c.matches;
    else if (o.length === 0 && !c.initialized && c.matches.length > 0)
      f = c.matches;
    else
      return null;
  }
  let m = f, y = c?.errors;
  if (y != null) {
    let _ = m.findIndex(
      (h) => h.route.id && y?.[h.route.id] !== void 0
    );
    xt(
      _ >= 0,
      `Could not find a matching route for errors on route IDs: ${Object.keys(
        y
      ).join(",")}`
    ), m = m.slice(
      0,
      Math.min(m.length, _ + 1)
    );
  }
  let T = !1, N = -1;
  if (s && c) {
    T = c.renderFallback;
    for (let _ = 0; _ < m.length; _++) {
      let h = m[_];
      if ((h.route.HydrateFallback || h.route.hydrateFallbackElement) && (N = _), h.route.id) {
        let { loaderData: M, errors: x } = c, L = h.route.loader && !M.hasOwnProperty(h.route.id) && (!x || x[h.route.id] === void 0);
        if (h.route.lazy || L) {
          s.isStatic && (T = !0), N >= 0 ? m = m.slice(0, N + 1) : m = [m[0]];
          break;
        }
      }
    }
  }
  let A = s?.onError, U = c && A ? (_, h) => {
    A(_, {
      location: c.location,
      params: c.matches?.[0]?.params ?? {},
      pattern: e1(c.matches),
      errorInfo: h
    });
  } : void 0;
  return m.reduceRight(
    (_, h, M) => {
      let x, L = !1, X = null, B = null;
      c && (x = y && h.route.id ? y[h.route.id] : void 0, X = h.route.errorElement || g1, T && (N < 0 && M === 0 ? (bv(
        "route-fallback",
        !1,
        "No `HydrateFallback` element provided to render during initial hydration"
      ), L = !0, B = null) : N === M && (L = !0, B = h.route.hydrateFallbackElement || null)));
      let et = o.concat(m.slice(0, M + 1)), at = () => {
        let rt;
        return x ? rt = X : L ? rt = B : h.route.Component ? rt = /* @__PURE__ */ O.createElement(h.route.Component, null) : h.route.element ? rt = h.route.element : rt = _, /* @__PURE__ */ O.createElement(
          E1,
          {
            match: h,
            routeContext: {
              outlet: _,
              matches: et,
              isDataRoute: c != null
            },
            children: rt
          }
        );
      };
      return c && (h.route.ErrorBoundary || h.route.errorElement || M === 0) ? /* @__PURE__ */ O.createElement(
        Ev,
        {
          location: c.location,
          revalidation: c.revalidation,
          component: X,
          error: x,
          children: at(),
          routeContext: { outlet: null, matches: et, isDataRoute: !0 },
          onError: U
        }
      ) : at();
    },
    null
  );
}
function ao(f) {
  return `${f} must be used within a data router.  See https://reactrouter.com/en/main/routers/picking-a-router.`;
}
function T1(f) {
  let o = O.useContext(Eu);
  return xt(o, ao(f)), o;
}
function p1(f) {
  let o = O.useContext(af);
  return xt(o, ao(f)), o;
}
function z1(f) {
  let o = O.useContext(il);
  return xt(o, ao(f)), o;
}
function uo(f) {
  let o = z1(f), s = o.matches[o.matches.length - 1];
  return xt(
    s.route.id,
    `${f} can only be used on routes that contain a unique "id"`
  ), s.route.id;
}
function _1() {
  return uo(
    "useRouteId"
    /* UseRouteId */
  );
}
function R1() {
  let f = O.useContext(lo), o = p1(
    "useRouteError"
    /* UseRouteError */
  ), s = uo(
    "useRouteError"
    /* UseRouteError */
  );
  return f !== void 0 ? f : o.errors?.[s];
}
function O1() {
  let { router: f } = T1(
    "useNavigate"
    /* UseNavigateStable */
  ), o = uo(
    "useNavigate"
    /* UseNavigateStable */
  ), s = O.useRef(!1);
  return yv(() => {
    s.current = !0;
  }), O.useCallback(
    async (m, y = {}) => {
      we(s.current, vv), s.current && (typeof m == "number" ? await f.navigate(m) : await f.navigate(m, { fromRouteId: o, ...y }));
    },
    [f, o]
  );
}
var $h = {};
function bv(f, o, s) {
  !o && !$h[f] && ($h[f] = !0, we(!1, s));
}
O.memo(A1);
function A1({
  routes: f,
  manifest: o,
  future: s,
  state: c,
  isStatic: m,
  onError: y
}) {
  return Sv(f, void 0, {
    manifest: o,
    state: c,
    isStatic: m,
    onError: y
  });
}
function N1({
  basename: f,
  children: o,
  initialEntries: s,
  initialIndex: c,
  useTransitions: m
}) {
  let y = O.useRef();
  y.current == null && (y.current = Ug({
    initialEntries: s,
    initialIndex: c,
    v5Compat: !0
  }));
  let T = y.current, [N, A] = O.useState({
    action: T.action,
    location: T.location
  }), U = O.useCallback(
    (_) => {
      m === !1 ? A(_) : O.startTransition(() => A(_));
    },
    [m]
  );
  return O.useLayoutEffect(() => T.listen(U), [T, U]), /* @__PURE__ */ O.createElement(
    C1,
    {
      basename: f,
      children: o,
      location: N.location,
      navigationType: N.action,
      navigator: T,
      useTransitions: m
    }
  );
}
function gu(f) {
  xt(
    !1,
    "A <Route> is only ever to be used as the child of <Routes> element, never rendered directly. Please wrap your <Route> in a <Routes>."
  );
}
function C1({
  basename: f = "/",
  children: o = null,
  location: s,
  navigationType: c = "POP",
  navigator: m,
  static: y = !1,
  useTransitions: T
}) {
  xt(
    !bn(),
    "You cannot render a <Router> inside another <Router>. You should never have more than one in your app."
  );
  let N = f.replace(/^\/*/, "/"), A = O.useMemo(
    () => ({
      basename: N,
      navigator: m,
      static: y,
      useTransitions: T,
      future: {}
    }),
    [N, m, y, T]
  );
  typeof s == "string" && (s = Ra(s));
  let {
    pathname: U = "/",
    search: _ = "",
    hash: h = "",
    state: M = null,
    key: x = "default",
    mask: L
  } = s, X = O.useMemo(() => {
    let B = Rl(U, N);
    return B == null ? null : {
      location: {
        pathname: B,
        search: _,
        hash: h,
        state: M,
        key: x,
        mask: L
      },
      navigationType: c
    };
  }, [N, U, _, h, M, x, c, L]);
  return we(
    X != null,
    `<Router basename="${N}"> is not able to match the URL "${U}${_}${h}" because it does not start with the basename, so the <Router> won't render anything.`
  ), X == null ? null : /* @__PURE__ */ O.createElement(Be.Provider, { value: A }, /* @__PURE__ */ O.createElement(En.Provider, { children: o, value: X }));
}
function D1({
  children: f,
  location: o
}) {
  return v1(Pr(f), o);
}
function Pr(f, o = []) {
  let s = [];
  return O.Children.forEach(f, (c, m) => {
    if (!O.isValidElement(c))
      return;
    let y = [...o, m];
    if (c.type === O.Fragment) {
      s.push.apply(
        s,
        Pr(c.props.children, y)
      );
      return;
    }
    xt(
      c.type === gu,
      `[${typeof c.type == "string" ? c.type : c.type.name}] is not a <Route> component. All component children of <Routes> must be a <Route> or <React.Fragment>`
    ), xt(
      !c.props.index || !c.props.children,
      "An index route cannot have child routes."
    );
    let T = {
      id: c.props.id || y.join("-"),
      caseSensitive: c.props.caseSensitive,
      element: c.props.element,
      Component: c.props.Component,
      index: c.props.index,
      path: c.props.path,
      middleware: c.props.middleware,
      loader: c.props.loader,
      action: c.props.action,
      hydrateFallbackElement: c.props.hydrateFallbackElement,
      HydrateFallback: c.props.HydrateFallback,
      errorElement: c.props.errorElement,
      ErrorBoundary: c.props.ErrorBoundary,
      hasErrorBoundary: c.props.hasErrorBoundary === !0 || c.props.ErrorBoundary != null || c.props.errorElement != null,
      shouldRevalidate: c.props.shouldRevalidate,
      handle: c.props.handle,
      lazy: c.props.lazy
    };
    c.props.children && (T.children = Pr(
      c.props.children,
      y
    )), s.push(T);
  }), s;
}
var Pi = "get", tf = "application/x-www-form-urlencoded";
function uf(f) {
  return typeof HTMLElement < "u" && f instanceof HTMLElement;
}
function M1(f) {
  return uf(f) && f.tagName.toLowerCase() === "button";
}
function U1(f) {
  return uf(f) && f.tagName.toLowerCase() === "form";
}
function x1(f) {
  return uf(f) && f.tagName.toLowerCase() === "input";
}
function H1(f) {
  return !!(f.metaKey || f.altKey || f.ctrlKey || f.shiftKey);
}
function B1(f, o) {
  return f.button === 0 && // Ignore everything but left clicks
  (!o || o === "_self") && // Let browser handle "target=_blank" etc.
  !H1(f);
}
var Ii = null;
function j1() {
  if (Ii === null)
    try {
      new FormData(
        document.createElement("form"),
        // @ts-expect-error if FormData supports the submitter parameter, this will throw
        0
      ), Ii = !1;
    } catch {
      Ii = !0;
    }
  return Ii;
}
var q1 = /* @__PURE__ */ new Set([
  "application/x-www-form-urlencoded",
  "multipart/form-data",
  "text/plain"
]);
function kr(f) {
  return f != null && !q1.has(f) ? (we(
    !1,
    `"${f}" is not a valid \`encType\` for \`<Form>\`/\`<fetcher.Form>\` and will default to "${tf}"`
  ), null) : f;
}
function Y1(f, o) {
  let s, c, m, y, T;
  if (U1(f)) {
    let N = f.getAttribute("action");
    c = N ? Rl(N, o) : null, s = f.getAttribute("method") || Pi, m = kr(f.getAttribute("enctype")) || tf, y = new FormData(f);
  } else if (M1(f) || x1(f) && (f.type === "submit" || f.type === "image")) {
    let N = f.form;
    if (N == null)
      throw new Error(
        'Cannot submit a <button> or <input type="submit"> without a <form>'
      );
    let A = f.getAttribute("formaction") || N.getAttribute("action");
    if (c = A ? Rl(A, o) : null, s = f.getAttribute("formmethod") || N.getAttribute("method") || Pi, m = kr(f.getAttribute("formenctype")) || kr(N.getAttribute("enctype")) || tf, y = new FormData(N, f), !j1()) {
      let { name: U, type: _, value: h } = f;
      if (_ === "image") {
        let M = U ? `${U}.` : "";
        y.append(`${M}x`, "0"), y.append(`${M}y`, "0");
      } else U && y.append(U, h);
    }
  } else {
    if (uf(f))
      throw new Error(
        'Cannot submit element that is not <form>, <button>, or <input type="submit|image">'
      );
    s = Pi, c = null, m = tf, T = f;
  }
  return y && m === "text/plain" && (T = y, y = void 0), { action: c, method: s.toLowerCase(), encType: m, formData: y, body: T };
}
Object.getOwnPropertyNames(Object.prototype).sort().join("\0");
function no(f, o) {
  if (f === !1 || f === null || typeof f > "u")
    throw new Error(o);
}
function Tv(f, o, s, c) {
  let m = typeof f == "string" ? new URL(
    f,
    // This can be called during the SSR flow via PrefetchPageLinksImpl so
    // don't assume window is available
    typeof window > "u" ? "server://singlefetch/" : window.location.origin
  ) : f;
  return s ? m.pathname.endsWith("/") ? m.pathname = `${m.pathname}_.${c}` : m.pathname = `${m.pathname}.${c}` : m.pathname === "/" ? m.pathname = `_root.${c}` : o && Rl(m.pathname, o) === "/" ? m.pathname = `${Su(o)}/_root.${c}` : m.pathname = `${Su(m.pathname)}.${c}`, m;
}
async function L1(f, o) {
  if (f.id in o)
    return o[f.id];
  try {
    let s = await import(
      /* @vite-ignore */
      /* webpackIgnore: true */
      f.module
    );
    return o[f.id] = s, s;
  } catch (s) {
    return console.error(
      `Error loading route module \`${f.module}\`, reloading page...`
    ), console.error(s), window.__reactRouterContext && window.__reactRouterContext.isSpaMode, window.location.reload(), new Promise(() => {
    });
  }
}
function G1(f) {
  return f == null ? !1 : f.href == null ? f.rel === "preload" && typeof f.imageSrcSet == "string" && typeof f.imageSizes == "string" : typeof f.rel == "string" && typeof f.href == "string";
}
async function X1(f, o, s) {
  let c = await Promise.all(
    f.map(async (m) => {
      let y = o.routes[m.route.id];
      if (y) {
        let T = await L1(y, s);
        return T.links ? T.links() : [];
      }
      return [];
    })
  );
  return w1(
    c.flat(1).filter(G1).filter((m) => m.rel === "stylesheet" || m.rel === "preload").map(
      (m) => m.rel === "stylesheet" ? { ...m, rel: "prefetch", as: "style" } : { ...m, rel: "prefetch" }
    )
  );
}
function Fh(f, o, s, c, m, y) {
  let T = (A, U) => s[U] ? A.route.id !== s[U].route.id : !0, N = (A, U) => (
    // param change, /users/123 -> /users/456
    s[U].pathname !== A.pathname || // splat param changed, which is not present in match.path
    // e.g. /files/images/avatar.jpg -> files/finances.xls
    s[U].route.path?.endsWith("*") && s[U].params["*"] !== A.params["*"]
  );
  return y === "assets" ? o.filter(
    (A, U) => T(A, U) || N(A, U)
  ) : y === "data" ? o.filter((A, U) => {
    let _ = c.routes[A.route.id];
    if (!_ || !_.hasLoader)
      return !1;
    if (T(A, U) || N(A, U))
      return !0;
    if (A.route.shouldRevalidate) {
      let h = A.route.shouldRevalidate({
        currentUrl: new URL(
          m.pathname + m.search + m.hash,
          window.origin
        ),
        currentParams: s[0]?.params || {},
        nextUrl: new URL(f, window.origin),
        nextParams: A.params,
        defaultShouldRevalidate: !0
      });
      if (typeof h == "boolean")
        return h;
    }
    return !0;
  }) : [];
}
function Q1(f, o, { includeHydrateFallback: s } = {}) {
  return V1(
    f.map((c) => {
      let m = o.routes[c.route.id];
      if (!m) return [];
      let y = [m.module];
      return m.clientActionModule && (y = y.concat(m.clientActionModule)), m.clientLoaderModule && (y = y.concat(m.clientLoaderModule)), s && m.hydrateFallbackModule && (y = y.concat(m.hydrateFallbackModule)), m.imports && (y = y.concat(m.imports)), y;
    }).flat(1)
  );
}
function V1(f) {
  return [...new Set(f)];
}
function Z1(f) {
  let o = {}, s = Object.keys(f).sort();
  for (let c of s)
    o[c] = f[c];
  return o;
}
function w1(f, o) {
  let s = /* @__PURE__ */ new Set();
  return new Set(o), f.reduce((c, m) => {
    let y = JSON.stringify(Z1(m));
    return s.has(y) || (s.add(y), c.push({ key: y, link: m })), c;
  }, []);
}
function io() {
  let f = O.useContext(Eu);
  return no(
    f,
    "You must render this element inside a <DataRouterContext.Provider> element"
  ), f;
}
function K1() {
  let f = O.useContext(af);
  return no(
    f,
    "You must render this element inside a <DataRouterStateContext.Provider> element"
  ), f;
}
var fo = O.createContext(void 0);
fo.displayName = "FrameworkContext";
function nf() {
  let f = O.useContext(fo);
  return no(
    f,
    "You must render this element inside a <HydratedRouter> element"
  ), f;
}
function J1(f, o) {
  let s = O.useContext(fo), [c, m] = O.useState(!1), [y, T] = O.useState(!1), { onFocus: N, onBlur: A, onMouseEnter: U, onMouseLeave: _, onTouchStart: h } = o, M = O.useRef(null);
  O.useEffect(() => {
    if (f === "render" && T(!0), f === "viewport") {
      let X = (et) => {
        et.forEach((at) => {
          T(at.isIntersecting);
        });
      }, B = new IntersectionObserver(X, { threshold: 0.5 });
      return M.current && B.observe(M.current), () => {
        B.disconnect();
      };
    }
  }, [f]), O.useEffect(() => {
    if (c) {
      let X = setTimeout(() => {
        T(!0);
      }, 100);
      return () => {
        clearTimeout(X);
      };
    }
  }, [c]);
  let x = () => {
    m(!0);
  }, L = () => {
    m(!1), T(!1);
  };
  return s ? f !== "intent" ? [y, M, {}] : [
    y,
    M,
    {
      onFocus: gn(N, x),
      onBlur: gn(A, L),
      onMouseEnter: gn(U, x),
      onMouseLeave: gn(_, L),
      onTouchStart: gn(h, x)
    }
  ] : [!1, M, {}];
}
function gn(f, o) {
  return (s) => {
    f && f(s), s.defaultPrevented || o(s);
  };
}
function $1({ page: f, ...o }) {
  let s = n1(), { nonce: c } = nf(), { router: m } = io(), y = O.useMemo(
    () => lv(m.routes, f, m.basename),
    [m.routes, f, m.basename]
  );
  return y ? (o.nonce == null && c && (o = { ...o, nonce: c }), s ? /* @__PURE__ */ O.createElement(W1, { page: f, matches: y, ...o }) : /* @__PURE__ */ O.createElement(k1, { page: f, matches: y, ...o })) : null;
}
function F1(f) {
  let { manifest: o, routeModules: s } = nf(), [c, m] = O.useState([]);
  return O.useEffect(() => {
    let y = !1;
    return X1(f, o, s).then(
      (T) => {
        y || m(T);
      }
    ), () => {
      y = !0;
    };
  }, [f, o, s]), c;
}
function W1({
  page: f,
  matches: o,
  ...s
}) {
  let c = fl(), { future: m } = nf(), { basename: y } = io(), T = O.useMemo(() => {
    if (f === c.pathname + c.search + c.hash)
      return [];
    let N = Tv(
      f,
      y,
      m.v8_trailingSlashAwareDataRequests,
      "rsc"
    ), A = !1, U = [];
    for (let _ of o)
      typeof _.route.shouldRevalidate == "function" ? A = !0 : U.push(_.route.id);
    return A && U.length > 0 && N.searchParams.set("_routes", U.join(",")), [N.pathname + N.search];
  }, [
    y,
    m.v8_trailingSlashAwareDataRequests,
    f,
    c,
    o
  ]);
  return /* @__PURE__ */ O.createElement(O.Fragment, null, T.map((N) => /* @__PURE__ */ O.createElement("link", { key: N, rel: "prefetch", as: "fetch", href: N, ...s })));
}
function k1({
  page: f,
  matches: o,
  ...s
}) {
  let c = fl(), { future: m, manifest: y, routeModules: T } = nf(), { basename: N } = io(), { loaderData: A, matches: U } = K1(), _ = O.useMemo(
    () => Fh(
      f,
      o,
      U,
      y,
      c,
      "data"
    ),
    [f, o, U, y, c]
  ), h = O.useMemo(
    () => Fh(
      f,
      o,
      U,
      y,
      c,
      "assets"
    ),
    [f, o, U, y, c]
  ), M = O.useMemo(() => {
    if (f === c.pathname + c.search + c.hash)
      return [];
    let X = /* @__PURE__ */ new Set(), B = !1;
    if (o.forEach((at) => {
      let rt = y.routes[at.route.id];
      !rt || !rt.hasLoader || (!_.some((jt) => jt.route.id === at.route.id) && at.route.id in A && T[at.route.id]?.shouldRevalidate || rt.hasClientLoader ? B = !0 : X.add(at.route.id));
    }), X.size === 0)
      return [];
    let et = Tv(
      f,
      N,
      m.v8_trailingSlashAwareDataRequests,
      "data"
    );
    return B && X.size > 0 && et.searchParams.set(
      "_routes",
      o.filter((at) => X.has(at.route.id)).map((at) => at.route.id).join(",")
    ), [et.pathname + et.search];
  }, [
    N,
    m.v8_trailingSlashAwareDataRequests,
    A,
    c,
    y,
    _,
    o,
    f,
    T
  ]), x = O.useMemo(
    () => Q1(h, y),
    [h, y]
  ), L = F1(h);
  return /* @__PURE__ */ O.createElement(O.Fragment, null, M.map((X) => /* @__PURE__ */ O.createElement("link", { key: X, rel: "prefetch", as: "fetch", href: X, ...s })), x.map((X) => /* @__PURE__ */ O.createElement("link", { key: X, rel: "modulepreload", href: X, ...s })), L.map(({ key: X, link: B }) => (
    // these don't spread `linkProps` because they are full link descriptors
    // already with their own props
    /* @__PURE__ */ O.createElement(
      "link",
      {
        key: X,
        nonce: s.nonce,
        ...B,
        crossOrigin: B.crossOrigin ?? s.crossOrigin
      }
    )
  )));
}
function I1(...f) {
  return (o) => {
    f.forEach((s) => {
      typeof s == "function" ? s(o) : s != null && (s.current = o);
    });
  };
}
var P1 = typeof window < "u" && typeof window.document < "u" && typeof window.document.createElement < "u";
try {
  P1 && (window.__reactRouterVersion = // @ts-expect-error
  "7.18.7");
} catch {
}
var co = O.forwardRef(
  function({
    onClick: o,
    discover: s = "render",
    prefetch: c = "none",
    relative: m,
    reloadDocument: y,
    replace: T,
    mask: N,
    state: A,
    target: U,
    to: _,
    preventScrollReset: h,
    viewTransition: M,
    defaultShouldRevalidate: x,
    ...L
  }, X) {
    let { basename: B, navigator: et, useTransitions: at } = O.useContext(Be), rt = typeof _ == "string" && lf.test(_), jt = ov(_, B);
    _ = jt.to;
    let Nt = d1(_, { relative: m }), Dt = fl(), W = null;
    if (N) {
      let j = eo(
        N,
        [],
        Dt.mask ? Dt.mask.pathname : "/",
        !0
      );
      B !== "/" && (j.pathname = j.pathname === "/" ? B : Ze([B, j.pathname])), W = et.createHref(j);
    }
    let [ut, te, ee] = J1(
      c,
      L
    ), ce = aS(_, {
      replace: T,
      mask: N,
      state: A,
      target: U,
      preventScrollReset: h,
      relative: m,
      viewTransition: M,
      defaultShouldRevalidate: x,
      useTransitions: at
    });
    function ae(j) {
      o && o(j), j.defaultPrevented || ce(j);
    }
    let je = !(jt.isExternal || y), Ke = (je ? W : void 0) || jt.absoluteURL || Nt;
    tv(Ke);
    let Ht = (
      // eslint-disable-next-line jsx-a11y/anchor-has-content
      /* @__PURE__ */ O.createElement(
        "a",
        {
          ...L,
          ...ee,
          href: Ke,
          onClick: je ? ae : o,
          ref: I1(X, te),
          target: U,
          "data-discover": !rt && s === "render" ? "true" : void 0
        }
      )
    );
    return ut && !rt ? /* @__PURE__ */ O.createElement(O.Fragment, null, Ht, /* @__PURE__ */ O.createElement($1, { page: Nt })) : Ht;
  }
);
co.displayName = "Link";
var tS = O.forwardRef(
  function({
    "aria-current": o = "page",
    caseSensitive: s = !1,
    className: c = "",
    end: m = !1,
    style: y,
    to: T,
    viewTransition: N,
    children: A,
    ...U
  }, _) {
    let h = Tn(T, { relative: U.relative }), M = fl(), x = O.useContext(af), { navigator: L, basename: X } = O.useContext(Be), B = x != null && // Conditional usage is OK here because the usage of a data router is static
    // eslint-disable-next-line react-hooks/rules-of-hooks
    cS(h) && N === !0, et = L.encodeLocation ? L.encodeLocation(h).pathname : h.pathname, at = M.pathname, rt = x && x.navigation && x.navigation.location ? x.navigation.location.pathname : null;
    s || (at = at.toLowerCase(), rt = rt ? rt.toLowerCase() : null, et = et.toLowerCase()), rt && X && (rt = Rl(rt, X) || rt);
    const jt = et !== "/" && et.endsWith("/") ? et.length - 1 : et.length;
    let Nt = at === et || !m && at.startsWith(et) && at.charAt(jt) === "/", Dt = rt != null && (rt === et || !m && rt.startsWith(et) && rt.charAt(et.length) === "/"), W = {
      isActive: Nt,
      isPending: Dt,
      isTransitioning: B
    }, ut = Nt ? o : void 0, te;
    typeof c == "function" ? te = c(W) : te = [
      c,
      Nt ? "active" : null,
      Dt ? "pending" : null,
      B ? "transitioning" : null
    ].filter(Boolean).join(" ");
    let ee = typeof y == "function" ? y(W) : y;
    return /* @__PURE__ */ O.createElement(
      co,
      {
        ...U,
        "aria-current": ut,
        className: te,
        ref: _,
        style: ee,
        to: T,
        viewTransition: N
      },
      typeof A == "function" ? A(W) : A
    );
  }
);
tS.displayName = "NavLink";
var eS = O.forwardRef(
  ({
    discover: f = "render",
    fetcherKey: o,
    navigate: s,
    reloadDocument: c,
    replace: m,
    state: y,
    method: T = Pi,
    action: N,
    onSubmit: A,
    relative: U,
    preventScrollReset: _,
    viewTransition: h,
    defaultShouldRevalidate: M,
    ...x
  }, L) => {
    let { useTransitions: X } = O.useContext(Be), B = iS(), et = fS(N, { relative: U }), at = T.toLowerCase() === "get" ? "get" : "post", rt = typeof N == "string" && lf.test(N), jt = (Nt) => {
      if (A && A(Nt), Nt.defaultPrevented) return;
      Nt.preventDefault();
      let Dt = Nt.nativeEvent.submitter, W = Dt?.getAttribute("formmethod") || T, ut = () => B(Dt || Nt.currentTarget, {
        fetcherKey: o,
        method: W,
        navigate: s,
        replace: m,
        state: y,
        relative: U,
        preventScrollReset: _,
        viewTransition: h,
        defaultShouldRevalidate: M
      });
      X && s !== !1 ? O.startTransition(() => ut()) : ut();
    };
    return /* @__PURE__ */ O.createElement(
      "form",
      {
        ref: L,
        method: at,
        action: et,
        onSubmit: c ? A : jt,
        ...x,
        "data-discover": !rt && f === "render" ? "true" : void 0
      }
    );
  }
);
eS.displayName = "Form";
function lS(f) {
  return `${f} must be used within a data router.  See https://reactrouter.com/en/main/routers/picking-a-router.`;
}
function pv(f) {
  let o = O.useContext(Eu);
  return xt(o, lS(f)), o;
}
function aS(f, {
  target: o,
  replace: s,
  mask: c,
  state: m,
  preventScrollReset: y,
  relative: T,
  viewTransition: N,
  defaultShouldRevalidate: A,
  useTransitions: U
} = {}) {
  let _ = gv(), h = fl(), M = Tn(f, { relative: T });
  return O.useCallback(
    (x) => {
      if (B1(x, o)) {
        x.preventDefault();
        let L = s !== void 0 ? s : Sn(h) === Sn(M), X = () => _(f, {
          replace: L,
          mask: c,
          state: m,
          preventScrollReset: y,
          relative: T,
          viewTransition: N,
          defaultShouldRevalidate: A
        });
        U ? O.startTransition(() => X()) : X();
      }
    },
    [
      h,
      _,
      M,
      s,
      c,
      m,
      o,
      f,
      y,
      T,
      N,
      A,
      U
    ]
  );
}
var uS = 0, nS = () => `__${String(++uS)}__`;
function iS() {
  let { router: f } = pv(
    "useSubmit"
    /* UseSubmit */
  ), { basename: o } = O.useContext(Be), s = _1(), c = f.fetch, m = f.navigate;
  return O.useCallback(
    async (y, T = {}) => {
      let { action: N, method: A, encType: U, formData: _, body: h } = Y1(
        y,
        o
      );
      if (T.navigate === !1) {
        let M = T.fetcherKey || nS();
        await c(M, s, T.action || N, {
          defaultShouldRevalidate: T.defaultShouldRevalidate,
          preventScrollReset: T.preventScrollReset,
          formData: _,
          body: h,
          formMethod: T.method || A,
          formEncType: T.encType || U,
          flushSync: T.flushSync
        });
      } else
        await m(T.action || N, {
          defaultShouldRevalidate: T.defaultShouldRevalidate,
          preventScrollReset: T.preventScrollReset,
          formData: _,
          body: h,
          formMethod: T.method || A,
          formEncType: T.encType || U,
          replace: T.replace,
          state: T.state,
          fromRouteId: s,
          flushSync: T.flushSync,
          viewTransition: T.viewTransition
        });
    },
    [c, m, o, s]
  );
}
function fS(f, { relative: o } = {}) {
  let { basename: s } = O.useContext(Be), c = O.useContext(il);
  xt(c, "useFormAction must be used inside a RouteContext");
  let [m] = c.matches.slice(-1), y = { ...Tn(f || ".", { relative: o }) }, T = fl();
  if (f == null) {
    y.search = T.search;
    let A = new URLSearchParams(y.search), U = A.getAll("index");
    if (U.some((h) => h === "")) {
      A.delete("index"), U.filter((M) => M).forEach((M) => A.append("index", M));
      let h = A.toString();
      y.search = h ? `?${h}` : "";
    }
  }
  (!f || f === ".") && m.route.index && (y.search = y.search ? y.search.replace(/^\?/, "?index&") : "?index"), s !== "/" && (y.pathname = y.pathname === "/" ? s : Ze([s, y.pathname]));
  let N = Sn(y);
  return tv(N), N;
}
function cS(f, { relative: o } = {}) {
  let s = O.useContext(mv);
  xt(
    s != null,
    "`useViewTransitionState` must be used within `react-router-dom`'s `RouterProvider`.  Did you accidentally import `RouterProvider` from `react-router`?"
  );
  let { basename: c } = pv(
    "useViewTransitionState"
    /* useViewTransitionState */
  ), m = Tn(f, { relative: o });
  if (!s.isTransitioning)
    return !1;
  let y = Rl(s.currentLocation.pathname, c) || s.currentLocation.pathname, T = Rl(s.nextLocation.pathname, c) || s.nextLocation.pathname;
  return ef(m.pathname, T) != null || ef(m.pathname, y) != null;
}
function Wh(f, o) {
  const s = f.trim();
  if (!s || s.length > 80) return { ok: !1, error: "Enter a title of 1–80 characters." };
  const c = Number(o);
  return !o.trim() || !Number.isInteger(c) || c < 0 || c > 1440 ? { ok: !1, error: "Enter whole minutes from 0 to 1440." } : { ok: !0, value: { title: s, minutes: c } };
}
function rS(f) {
  if (!f || !/^\d+$/.test(f)) return;
  const o = Number(f);
  return Number.isSafeInteger(o) && o > 0 ? o : void 0;
}
function oS() {
  const f = /* @__PURE__ */ new Map();
  let o = 1;
  return { subscribe(s, c) {
    if (f.size >= 20) throw new Error("Fixture subscription limit");
    const m = o++;
    return f.set(m, { room: s, callback: c }), () => {
      f.delete(m);
    };
  }, pulse(s) {
    for (const c of [...f.values()]) c.room === s && c.callback();
  }, count() {
    return f.size;
  }, clear() {
    f.clear();
  } };
}
function sS({ initial: f, onState: o }) {
  const [s, c] = O.useState(Number.isSafeInteger(f.count) && f.count >= 0 && f.count <= 999 ? f.count : 0), [m, y] = O.useState("");
  return O.useEffect(() => {
    o({ count: s });
  }, [s, o]), /* @__PURE__ */ G.jsxs(G.Fragment, { children: [
    /* @__PURE__ */ G.jsx("h3", { children: "State update trace" }),
    /* @__PURE__ */ G.jsxs("p", { children: [
      "Committed count: ",
      /* @__PURE__ */ G.jsx("output", { children: s })
    ] }),
    /* @__PURE__ */ G.jsx("button", { onClick: () => {
      s > 996 || (c(s + 1), c(s + 1), c(s + 1), y(`Handler snapshot: ${s}; requested ${s + 1} three times.`));
    }, children: "Three replacements" }),
    " ",
    /* @__PURE__ */ G.jsx("button", { onClick: () => {
      s > 996 || (c((T) => T + 1), c((T) => T + 1), c((T) => T + 1), y(`Handler snapshot: ${s}; queued three increment functions.`));
    }, children: "Three functional updates" }),
    " ",
    /* @__PURE__ */ G.jsx("button", { onClick: () => {
      c(5), y("Starting value requested: 5.");
    }, children: "Start at 5" }),
    /* @__PURE__ */ G.jsx("p", { role: "status", children: m })
  ] });
}
function dS({ initial: f, onState: o }) {
  const [s, c] = O.useState(typeof f.title == "string" ? f.title.slice(0, 100) : "Read lesson"), [m, y] = O.useState(typeof f.minutes == "string" ? f.minutes.slice(0, 20) : "15"), [T, N] = O.useState(() => {
    const M = f.saved;
    if (!M || typeof M.title != "string" || typeof M.minutes != "number") return null;
    const x = Wh(M.title, String(M.minutes));
    return x.ok ? x.value : null;
  }), [A, U] = O.useState(""), _ = O.useId();
  O.useEffect(() => {
    o({ title: s, minutes: m, ...T ? { saved: T } : {} });
  }, [s, m, T, o]);
  function h(M) {
    M.preventDefault();
    const x = Wh(s, m);
    if (!x.ok) {
      U(x.error);
      return;
    }
    N(x.value), U("Saved locally.");
  }
  return /* @__PURE__ */ G.jsxs(G.Fragment, { children: [
    /* @__PURE__ */ G.jsx("h3", { children: "Form state laboratory" }),
    /* @__PURE__ */ G.jsxs("form", { noValidate: !0, onSubmit: h, children: [
      /* @__PURE__ */ G.jsx("label", { htmlFor: _ + "title", children: "Fictional title" }),
      /* @__PURE__ */ G.jsx("input", { id: _ + "title", value: s, maxLength: 100, onChange: (M) => c(M.target.value), "aria-describedby": _ + "message" }),
      /* @__PURE__ */ G.jsx("label", { htmlFor: _ + "minutes", children: "Minutes" }),
      /* @__PURE__ */ G.jsx("input", { id: _ + "minutes", value: m, maxLength: 20, inputMode: "numeric", onChange: (M) => y(M.target.value), "aria-describedby": _ + "message" }),
      /* @__PURE__ */ G.jsx("button", { type: "submit", children: "Save draft" }),
      /* @__PURE__ */ G.jsx("p", { id: _ + "message", role: "status", children: A })
    ] }),
    /* @__PURE__ */ G.jsxs("p", { children: [
      "Draft: ",
      JSON.stringify({ title: s, minutes: m })
    ] }),
    /* @__PURE__ */ G.jsxs("p", { children: [
      "Saved: ",
      T ? JSON.stringify(T) : "None"
    ] })
  ] });
}
function mS({ source: f, room: o, broken: s, append: c }) {
  return O.useEffect(() => {
    c(`Setup ${o}`);
    const m = f.subscribe(o, () => c(`Pulse received by ${o}`));
    return () => {
      s ? c(`Cleanup omitted for ${o}`) : (m(), c(`Cleanup ${o}`));
    };
  }, [f, o, s, c]), /* @__PURE__ */ G.jsxs("p", { children: [
    "Mounted subscriber: ",
    o
  ] });
}
function hS() {
  const [f] = O.useState(oS), [o, s] = O.useState("A"), [c, m] = O.useState(!1), [y, T] = O.useState(!1), [N, A] = O.useState([]), U = O.useRef((_) => A((h) => [...h.slice(-29), _])).current;
  return O.useEffect(() => () => f.clear(), [f]), /* @__PURE__ */ G.jsxs(G.Fragment, { children: [
    /* @__PURE__ */ G.jsx("h3", { children: "Effect lifecycle explorer" }),
    /* @__PURE__ */ G.jsxs("label", { children: [
      /* @__PURE__ */ G.jsx("input", { type: "checkbox", checked: y, disabled: c || f.count() > 0, onChange: (_) => T(_.target.checked) }),
      " Demonstrate missing cleanup"
    ] }),
    /* @__PURE__ */ G.jsx("button", { disabled: !c && f.count() >= 18, onClick: () => m((_) => !_), children: c ? "Unmount" : "Mount" }),
    " ",
    /* @__PURE__ */ G.jsxs("button", { disabled: f.count() >= 18, onClick: () => s((_) => _ === "A" ? "B" : "A"), children: [
      "Switch room (",
      o,
      ")"
    ] }),
    " ",
    /* @__PURE__ */ G.jsx("button", { onClick: () => {
      f.pulse("A"), f.pulse("B"), U("Pulse sent to A and B");
    }, children: "Send pulse" }),
    c && /* @__PURE__ */ G.jsx(mS, { source: f, room: o, broken: y, append: U }),
    /* @__PURE__ */ G.jsxs("p", { children: [
      "Active fixture subscriptions: ",
      f.count()
    ] }),
    /* @__PURE__ */ G.jsx("ol", { "aria-label": "Lifecycle log", children: N.map((_, h) => /* @__PURE__ */ G.jsx("li", { children: _ }, h)) }),
    /* @__PURE__ */ G.jsx("p", { children: "Reset releases all fixture resources. No network requests." })
  ] });
}
const zv = ["/", "/tasks", "/tasks/2", "/tasks/2/edit", "/tasks/999", "/unknown", "/tasks/abc"];
function kh({ edit: f = !1 }) {
  const { id: o } = h1();
  return rS(o) === 2 ? /* @__PURE__ */ G.jsxs("p", { children: [
    f ? "Edit view" : "Detail view",
    " · ID ",
    o,
    " (string parameter)"
  ] }) : /* @__PURE__ */ G.jsx("p", { children: "Matched route; task not found." });
}
function vS({ onState: f }) {
  const o = fl(), s = gv();
  return O.useEffect(() => {
    f({ route: o.pathname });
  }, [o.pathname, f]), /* @__PURE__ */ G.jsxs(G.Fragment, { children: [
    /* @__PURE__ */ G.jsx("h3", { children: "Route matcher" }),
    /* @__PURE__ */ G.jsxs("p", { children: [
      "Memory history path: ",
      /* @__PURE__ */ G.jsx("output", { children: o.pathname })
    ] }),
    /* @__PURE__ */ G.jsx("nav", { "aria-label": "Fixture routes", children: zv.map((c) => /* @__PURE__ */ G.jsx(co, { to: c, children: c }, c)) }),
    /* @__PURE__ */ G.jsx("button", { onClick: () => s(-1), children: "Back" }),
    " ",
    /* @__PURE__ */ G.jsx("button", { onClick: () => s(1), children: "Forward" }),
    /* @__PURE__ */ G.jsxs(D1, { children: [
      /* @__PURE__ */ G.jsx(gu, { path: "/", element: /* @__PURE__ */ G.jsx("p", { children: "Overview view" }) }),
      /* @__PURE__ */ G.jsx(gu, { path: "/tasks", element: /* @__PURE__ */ G.jsx("p", { children: "List view" }) }),
      /* @__PURE__ */ G.jsx(gu, { path: "/tasks/:id", element: /* @__PURE__ */ G.jsx(kh, {}) }),
      /* @__PURE__ */ G.jsx(gu, { path: "/tasks/:id/edit", element: /* @__PURE__ */ G.jsx(kh, { edit: !0 }) }),
      /* @__PURE__ */ G.jsx(gu, { path: "*", element: /* @__PURE__ */ G.jsx("p", { children: "Unmatched route" }) })
    ] })
  ] });
}
function yS({ initial: f, onState: o }) {
  return /* @__PURE__ */ G.jsx(N1, { initialEntries: [zv.includes(f.route ?? "") ? f.route : "/"], children: /* @__PURE__ */ G.jsx(vS, { onState: o }) });
}
function gS({ activity: f, initial: o, onState: s }) {
  switch (f) {
    case "I01":
      return /* @__PURE__ */ G.jsx(sS, { initial: o, onState: s });
    case "I02":
      return /* @__PURE__ */ G.jsx(dS, { initial: o, onState: s });
    case "I03":
      return /* @__PURE__ */ G.jsx(hS, {});
    case "I04":
      return /* @__PURE__ */ G.jsx(yS, { initial: o, onState: s });
    default:
      throw new Error("Unknown Week 15 activity");
  }
}
function SS(f, o, s = {}) {
  if (!["I01", "I02", "I03", "I04"].includes(o)) throw new Error("Unknown activity");
  const c = document.createElement("section");
  c.className = "w15-lab", f.append(c);
  const m = Cg.createRoot(c);
  let y = s.initialState ?? {}, T = 0, N = !1;
  const A = (h) => {
    N || (y = structuredClone(h), s.onState?.(structuredClone(y)));
  }, U = (h) => m.render(/* @__PURE__ */ G.jsxs(G.Fragment, { children: [
    /* @__PURE__ */ G.jsx(gS, { activity: o, initial: h, onState: A }, T),
    /* @__PURE__ */ G.jsx("button", { type: "button", onClick: _, children: "Reset experiment" })
  ] }));
  function _() {
    N || (y = {}, T++, U({}), s.onState?.({}));
  }
  return U(y), { getState: () => structuredClone(y), reset: _, destroy() {
    N || (N = !0, m.unmount(), c.remove());
  } };
}
Object.assign(globalThis, { WebWeek15: { mount: SS } });
