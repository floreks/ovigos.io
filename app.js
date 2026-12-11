var SECTIONS = [
  { id: 'top', label: 'hero', c: 'var(--blue)' },
  { id: 'about', label: 'about', c: 'var(--cyan)', nav: 1 },
  { id: 'timeline', label: 'experience', c: 'var(--amber)', nav: 1 },
  { id: 'plural', label: 'plural', c: 'var(--violet)', nav: 1 },
  { id: 'dashboard', label: 'dashboard', c: 'var(--rose)', nav: 1 },
  { id: 'stack', label: 'range', c: 'var(--blue)' },
  { id: 'talks', label: 'talks', c: 'var(--cyan)', nav: 1 },
  { id: 'contact', label: 'contact', c: 'var(--green)', nav: 1 }
];
var YEARS = [[2015, 11], [2016, 119], [2017, 104], [2018, 34], [2019, 44], [2020, 84], [2021, 32], [2022, 23], [2023, 12], [2024, 47], [2025, 12], [2026, 1]];
var HI = { 2016: 'pagination and detail pages', 2017: 'auth system', 2020: 'CI/CD overhaul', 2024: 'v7 re-architecture' };
var COMPLETIONS = ['help', 'whoami', 'ls -a', 'cat about.txt', 'cat contact.yaml', 'cat talks.md', 'cat .secrets', 'git log', 'git blame', 'history', 'man floreks', 'kubectl get pods', 'kubectl get nodes',  'kubectl rollout restart', 'kubectl delete pod', 'helm ls', 'curl /healthz', 'open github', 'open linkedin', 'clear'];
var NPODS = 7;

class Component extends DCLogic {
  constructor(props) {
    super(props);
    var pods = [];
    for (var i = 0; i < NPODS; i++) pods.push({ id: i, status: 'running', restarts: 0, fx: 0, fy: 0 });
    this.timers = [];
    this.kills = [];
    this.hist = [];
    this.hi = -1;
    this.logoClicks = [];
    this.lastMove = Date.now();
    this.reduce = false;
    this.state = {
      pods: pods, crash: false, idle: false, intro: true,
      active: 'top', seen: { about: '', chart: '', plural: '', timeline: '' }, cnt: 1,
      archive: false,
      race: 0, raceBusy: false, raceT0: '', raceT1: '',
      lines: [
        { t: 'Last login: ' + new Date().toDateString() + ' on ttys001', k: 'dim' },
        { t: 'whoami', k: 'cmd' },
        { t: 'sebastian florek. senior platform engineer at plural. kubernetes dashboard maintainer 2015-26, sig-ui co-lead emeritus. builds infrastructure platforms, from control planes to agent runtimes. central poland.', k: 'ok' },
        { t: 'type `help` to look around. up and down for history, tab to complete.', k: 'dim' }
      ],
      cmd: '', toast: '',
      debug: false, fps: 60, pulseAll: false
    };
  }

  componentDidMount() {
    var self = this;
    try { this.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
    this.rootEl = document.querySelector('.root');
    // scroll speed feeds the heading fringe
    var lastY = window.scrollY, lastT = performance.now(), ticking = false;
    var secs = Array.prototype.slice.call(document.querySelectorAll('[data-sec]'));
    this.onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        // the section under the middle of the screen drives the nav and the rail
        var mid = window.innerHeight / 2, cur = self.state.active;
        for (var i = 0; i < secs.length; i++) {
          var rc = secs[i].getBoundingClientRect();
          if (rc.top <= mid && rc.bottom > mid) { cur = secs[i].getAttribute('data-sec'); break; }
        }
        if (cur !== self.state.active) self.setState({ active: cur });
        if (self.reduce) return;
        var now = performance.now(), y = window.scrollY;
        var v = Math.min(1, Math.abs(y - lastY) / Math.max(8, now - lastT) / 5);
        lastY = y; lastT = now;
        if (self.rootEl) self.rootEl.style.setProperty('--vel', v < 0.25 ? '0' : v.toFixed(2));
        clearTimeout(self.velT);
        self.velT = setTimeout(function () { if (self.rootEl) self.rootEl.style.setProperty('--vel', '0'); }, 140);
      });
    };
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', this.onScroll, { passive: true });
    this.onScroll();
    // what has been on screen at least once
    if ('IntersectionObserver' in window) {
      this.ioSeen = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var key = en.target.getAttribute('data-see');
          self.ioSeen.unobserve(en.target);
          self.markSeen(key);
        });
      }, { threshold: 0.2 });
      document.querySelectorAll('[data-see]').forEach(function (el) { self.ioSeen.observe(el); });
    } else {
      this.setState({ seen: { about: 'seen', chart: 'seen', plural: 'seen', timeline: 'seen' }, cnt: 1 });
    }
    // idle watcher: after a minute of stillness the pods form a wheel
    this.idleI = setInterval(function () {
      if (!self.reduce && !self.state.idle && !self.state.crash && Date.now() - self.lastMove > 60000) {
        self.setState({ idle: true });
      }
    }, 5000);
    try {
      console.log('%c sf/ %c hello, devtools person.', 'background:#EDEEF2;color:#000;font-weight:700;border-radius:4px', 'color:#8ab4ff');
    } catch (e) { }
  }

  componentWillUnmount() {
    this.timers.forEach(function (t) { clearTimeout(t); });
    clearInterval(this.idleI);
    clearTimeout(this.velT);
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this.fpsRaf) cancelAnimationFrame(this.fpsRaf);
    if (this.cntRaf) cancelAnimationFrame(this.cntRaf);
    if (this.onScroll) { window.removeEventListener('scroll', this.onScroll); window.removeEventListener('resize', this.onScroll); }
    if (this.ioSeen) this.ioSeen.disconnect();
  }

  later(fn, ms) { this.timers.push(setTimeout(fn, ms)); }

  markSeen(key) {
    var seen = Object.assign({}, this.state.seen);
    seen[key] = 'seen';
    this.setState({ seen: seen });
    if (key === 'about') this.countUp();
  }

  countUp() {
    var self = this;
    if (this.reduce) { this.setState({ cnt: 1 }); return; }
    var t0 = performance.now(), last = 0;
    var tick = function (now) {
      var p = Math.min(1, (now - t0) / 1400);
      if (p === 1 || now - last > 50) { last = now; self.setState({ cnt: 1 - Math.pow(1 - p, 3) }); }
      if (p < 1) self.cntRaf = requestAnimationFrame(tick);
    };
    this.cntRaf = requestAnimationFrame(tick);
  }

  // cursor light, panel highlights, card tilt and magnetic buttons: all CSS variables, no re-render
  paint() {
    var root = this.rootEl, t = this.tgt, x = this.px, y = this.py;
    if (!root || !t || !t.closest) return;
    root.style.setProperty('--mx', x + 'px');
    root.style.setProperty('--my', y + 'px');
    var g = t.closest('.glass');
    if (g) {
      var r = g.getBoundingClientRect();
      g.style.setProperty('--px', (x - r.left) + 'px');
      g.style.setProperty('--py', (y - r.top) + 'px');
    }
    if (this.reduce) return;
    var tl = t.closest('.tiltable');
    if (tl !== this.tiltEl) {
      if (this.tiltEl) { this.tiltEl.style.setProperty('--rx', '0deg'); this.tiltEl.style.setProperty('--ry', '0deg'); }
      this.tiltEl = tl;
    }
    if (tl) {
      var b = tl.getBoundingClientRect();
      tl.style.setProperty('--ry', (((x - b.left) / b.width - 0.5) * 7).toFixed(2) + 'deg');
      tl.style.setProperty('--rx', (-((y - b.top) / b.height - 0.5) * 7).toFixed(2) + 'deg');
    }
    var m = t.closest('.magnetic');
    if (m !== this.magEl) {
      if (this.magEl) { this.magEl.style.setProperty('--tx', '0px'); this.magEl.style.setProperty('--ty', '0px'); }
      this.magEl = m;
    }
    if (m) {
      var c = m.getBoundingClientRect();
      m.style.setProperty('--tx', ((x - c.left - c.width / 2) * 0.28).toFixed(1) + 'px');
      m.style.setProperty('--ty', ((y - c.top - c.height / 2) * 0.4).toFixed(1) + 'px');
    }
  }

  say(text) {
    var self = this;
    this.setState({ toast: text });
    clearTimeout(this.toastT);
    this.toastT = setTimeout(function () { self.setState({ toast: '' }); }, 3800);
    this.timers.push(this.toastT);
  }

  setPod(i, patch) {
    this.setState({ pods: this.state.pods.map(function (p) { return p.id === i ? Object.assign({}, p, patch) : p; }) });
  }

  reschedule(i, delay) {
    var self = this;
    this.later(function () { self.setPod(i, { status: 'pending', fx: 0, fy: 0 }); }, delay);
    this.later(function () { self.setPod(i, { status: 'running', restarts: self.state.pods[i].restarts + 1 }); }, delay + 1200);
  }

  kill(i) {
    var self = this;
    if (this.skipClick || this.state.crash) return;
    if (this.state.pods[i].status !== 'running') return;
    this.setPod(i, { status: 'terminating' });
    this.reschedule(i, 800);
    var now = Date.now();
    this.kills = this.kills.filter(function (t) { return now - t < 4000; });
    this.kills.push(now);
    if (this.kills.length >= 3) {
      this.kills = [];
      this.setState({ crash: true });
      this.later(function () { self.setState({ crash: false }); self.say('backoff expired. the scheduler forgives you.'); }, 4600);
    }
  }

  podDown(i, e) {
    this.drag = { i: i, x: e.clientX, y: e.clientY };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { }
  }

  podUp(i, e) {
    var d = this.drag, self = this;
    this.drag = null;
    if (!d || d.i !== i || this.state.crash) return;
    var dx = e.clientX - d.x, dy = e.clientY - d.y, dist = Math.hypot(dx, dy);
    if (dist < 36 || this.state.pods[i].status !== 'running') return;
    this.skipClick = true;
    setTimeout(function () { self.skipClick = false; }, 80);
    var th = 0;
    try {
      var m = getComputedStyle(e.currentTarget.closest('.carousel')).transform.match(/matrix\(([^)]+)\)/);
      if (m) { var p = m[1].split(',').map(Number); th = Math.atan2(p[1], p[0]); }
    } catch (err) { }
    var c = Math.cos(-th), s = Math.sin(-th);
    this.setPod(i, { status: 'evicted', fx: Math.round((dx * c - dy * s) / dist * 300), fy: Math.round((dx * s + dy * c) / dist * 300) });
    this.reschedule(i, 1000);
  }

  holdBar(last) {
    var self = this;
    if (!last) return;
    clearTimeout(this.holdT);
    this.holdT = setTimeout(function () { self.showArchive(); }, 550);
    this.timers.push(this.holdT);
  }

  showArchive() {
    this.setState({ archive: true });
  }

  runRace() {
    var self = this;
    if (this.state.raceBusy) return;
    this.setState({ race: 0, raceBusy: true, raceT0: '', raceT1: '' });
    this.later(function () { self.setState({ race: 1 }); }, 40);
    if (this.reduce) { this.later(function () { self.setState({ raceBusy: false, raceT0: '2.49 s', raceT1: '1.24 s' }); }, 60); return; }
    this.later(function () { self.setState({ raceT1: '1.24 s' }); }, 1280);
    this.later(function () { self.setState({ raceT0: '2.49 s', raceBusy: false }); }, 2530);
  }

  logoClick() {
    var self = this, now = Date.now();
    this.logoClicks = this.logoClicks.filter(function (t) { return now - t < 3000; });
    this.logoClicks.push(now);
    if (this.logoClicks.length < 5 || this.state.debug) return;
    this.logoClicks = [];
    this.setState({ debug: true, fps: 60 });
    var frames = 0, t0 = performance.now();
    var loop = function (t) {
      frames++;
      if (t - t0 >= 500) { self.setState({ fps: Math.round(frames * 1000 / (t - t0)) }); frames = 0; t0 = t; }
      if (self.state.debug) self.fpsRaf = requestAnimationFrame(loop);
    };
    this.fpsRaf = requestAnimationFrame(loop);
    this.later(function () { self.setState({ debug: false }); }, 10000);
  }

  rollout() {
    var self = this;
    try { window.scrollTo({ top: 0, behavior: this.reduce ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    this.later(function () { self.setState({ intro: false }); }, 500);
    this.later(function () { self.setState({ intro: true }); }, 580);
  }

  healthz() {
    var self = this;
    this.setState({ pulseAll: true });
    this.later(function () { self.setState({ pulseAll: false }); }, 1200);
  }

  emit(cmd, out) {
    var self = this;
    var base = this.state.lines.concat(cmd ? [{ t: cmd, k: 'cmd' }] : []).slice(-13);
    this.setState({ lines: base, cmd: '' });
    out.forEach(function (l, i) {
      self.later(function () { self.setState({ lines: self.state.lines.concat([l]).slice(-13) }); }, self.reduce ? 0 : 45 * (i + 1));
    });
  }

  exec(raw) {
    var cmd = raw.trim(), out = [], self = this;
    var o = function (t, k) { t.split('\n').forEach(function (l) { out.push({ t: l, k: k || 'out' }); }); };
    var lower = cmd.toLowerCase();
    if (cmd) { this.hist.push(cmd); this.hi = -1; }
    if (!cmd) { }
    else if (lower === 'clear') { this.setState({ lines: [], cmd: '' }); return; }
    else if (lower === 'help') {
      o('whoami · ls [-a] · cat <file> · git log · history · man floreks');
      o('kubectl get pods|nodes · helm ls');
      o('kubectl rollout restart · kubectl delete pod');
      o('open github|linkedin · clear');
      o('psst, not every command is listed. tab completes.', 'dim');
    }
    else if (lower === 'whoami') o('sebastian florek. senior platform engineer at plural. kubernetes dashboard maintainer 2015-26, sig-ui co-lead emeritus. builds infrastructure platforms, from control planes to agent runtimes. central poland.', 'ok');
    else if (lower === 'ls') o('about.txt   contact.yaml   talks.md');
    else if (lower === 'ls -a' || lower === 'ls -la' || lower === 'ls -al') o('.   ..   .secrets   about.txt   contact.yaml   talks.md');
    else if (lower === 'cat about.txt') o('Senior platform engineer based in central Poland.\nCore maintainer of Kubernetes Dashboard, 2015 to 2026. SIG-UI co-lead until 2026.\nGo, TypeScript, React, Kubernetes, Helm, Terraform. AWS, GCP, Azure.\nAt Plural since 2022: GitOps engine, IaC runner, model gateway, agent runtime.');
    else if (lower === 'cat contact.yaml') o('apiVersion: v1\nkind: Contact\nspec:\n  email: sebastian.florek@ovigos.io\n  github: https://github.com/floreks\n  linkedin: https://www.linkedin.com/in/floreks');
    else if (lower === 'cat talks.md') o('2019  KubeCon EU Barcelona   Deep Dive: Kubernetes UI SIG\n2021  kubernetes.io          The Evolution of Kubernetes Dashboard\n2022  KubeCon EU Valencia    SIG UI: Introduction and Updates\n2025  plural.sh              Scaling GitOps');
    else if (lower === 'cat .secrets') { o('apiVersion: v1\nkind: Secret\ndata:\n  answer: NDI=   # base64, obviously', 'warn'); }
    else if (lower.indexOf('git log') === 0) o('2013  Transition Technologies   java, windchill\n2015  Fujitsu                   kubernetes dashboard, sig-ui\n2018  Kubermatic                kkp dashboard, angular, go\n2022  Plural                    go, react, gitops, stacks, agent runtime, devboxes');
    else if (lower.indexOf('git blame') === 0) o('floreks  (all lines)  it was me. it is usually me.', 'dim');
    else if (lower === 'history') { this.hist.slice(-8).forEach(function (h, i) { o('  ' + (i + 1) + '  ' + h); }); }
    else if (lower === 'man floreks') o('FLOREKS(1)\n\nNAME\n    floreks - builds kubernetes tooling and what coding agents run on\n\nSYNOPSIS\n    floreks [--frontend] [--backend] [--release] problem');
    else if (lower.indexOf('kubectl get pod') === 0) {
      o('NAME            READY   STATUS             RESTARTS');
      this.state.pods.forEach(function (p) {
        var st = self.state.crash ? 'CrashLoopBackOff' : p.status === 'running' ? 'Running' : p.status === 'terminating' ? 'Terminating' : 'Pending';
        o(('portfolio-' + (p.id + 1)).padEnd(16, ' ') + (st === 'Running' ? '1/1' : '0/1') + '     ' + st.padEnd(19, ' ') + p.restarts);
      });
    }
    else if (lower.indexOf('kubectl get node') === 0) o('NAME      STATUS   ROLES           VERSION\npl-1      Ready    control-plane   v1.34.0');
    else if (lower.indexOf('kubectl rollout restart') === 0) { o('deployment.apps/portfolio restarted', 'ok'); this.later(function () { self.rollout(); }, 500); }
    else if (lower.indexOf('kubectl delete') === 0) { o('pod deleted. it will be back, that is the whole point.', 'warn'); var alive = this.state.pods.filter(function (p) { return p.status === 'running'; })[0]; if (alive) this.later(function () { self.kill(alive.id); }, 50); }
    else if (lower === 'helm ls' || lower === 'helm list') o('NAME        REVISION   STATUS     CHART\nportfolio   4          deployed   portfolio-4.0.0');
    else if (lower.indexOf('healthz') >= 0) { o('ok', 'ok'); this.healthz(); }
    else if (lower === 'open github') o('→ https://github.com/floreks', 'ok');
    else if (lower === 'open linkedin') o('→ https://www.linkedin.com/in/floreks', 'ok');
    else if (lower.indexOf('sudo') === 0) { o('floreks is not in the sudoers file. This incident will be reported.', 'err'); }
    else if (lower.indexOf('terraform') === 0) o('terraform runs as a kubernetes job here. see "IaC runner" under plural.', 'dim');
    else if (lower === 'hello' || lower === 'hi') o('hey. try `whoami`.', 'ok');
    else o(cmd.split(' ')[0] + ': command not found. try `help`.', 'err');
    this.emit(cmd, out);
  }

  termKey(e) {
    var k = e.key;
    if (k === 'Enter') { e.preventDefault(); this.exec(this.state.cmd); }
    else if (k === 'ArrowUp' || k === 'ArrowDown') {
      if (!this.hist.length) return;
      e.preventDefault();
      this.hi = Math.max(-1, Math.min(this.hist.length - 1, this.hi + (k === 'ArrowUp' ? 1 : -1)));
      this.setState({ cmd: this.hi < 0 ? '' : this.hist[this.hist.length - 1 - this.hi] });
    }
    else if (k === 'Tab' && this.state.cmd) {
      var cur = this.state.cmd.toLowerCase();
      var hit = COMPLETIONS.filter(function (c) { return c.indexOf(cur) === 0 && c !== cur; })[0];
      if (hit) { e.preventDefault(); this.setState({ cmd: hit }); }
    }
  }

  renderVals() {
    var self = this, s = this.state;
    var n = s.pods.length;
    var readyCount = s.crash ? 0 : s.pods.filter(function (p) { return p.status === 'running'; }).length;
    var restarts = s.pods.reduce(function (a, p) { return a + p.restarts; }, 0);
    var act = SECTIONS.filter(function (x) { return x.id === s.active; })[0] || SECTIONS[0];
    var rise = s.intro ? 'rise' : '';
    return {
      spotlight: this.props.spotlight ?? true,
      grain: this.props.grain ?? false,
      rootCls: (s.debug ? 'debug ' : '') + (s.pulseAll ? 'pulse-all' : ''),
      onMove: function (e) {
        self.lastMove = Date.now();
        if (self.state.idle) self.setState({ idle: false });
        self.px = e.clientX; self.py = e.clientY; self.tgt = e.target;
        if (!self.rootEl) self.rootEl = e.currentTarget;
        if (self.raf) return;
        self.raf = requestAnimationFrame(function () { self.raf = null; self.paint(); });
      },
      onLeave: function () {
        if (self.tiltEl) { self.tiltEl.style.setProperty('--rx', '0deg'); self.tiltEl.style.setProperty('--ry', '0deg'); self.tiltEl = null; }
        if (self.magEl) { self.magEl.style.setProperty('--tx', '0px'); self.magEl.style.setProperty('--ty', '0px'); self.magEl = null; }
      },

      navCls: s.active === 'top' ? '' : 'nav--compact',
      navAcc: act.c,
      navs: SECTIONS.filter(function (x) { return x.nav; }).map(function (x) { return { href: '#' + x.id, label: x.label, cls: x.id === s.active ? 'on' : '' }; }),
      rail: SECTIONS.map(function (x) { return { href: '#' + x.id, label: x.label, c: x.c, cls: x.id === s.active ? 'on' : '' }; }),
      logoClick: function () { self.logoClick(); },

      rise: rise,
      orbitCls: (s.idle ? 'orbit--wheel ' : '') + (s.crash ? 'orbit--crash' : ''),
      orbitK: s.idle ? '0.56' : '1',
      coreCls: s.crash ? 'core--crash' : '',
      pods: s.pods.map(function (p, i) {
        var a = (360 / n) * i;
        var st = s.crash ? 'crash' : p.status;
        var label = st === 'running' ? 'Pod portfolio-' + (i + 1) + ' running. Click to delete, drag to evict.' : 'Pod portfolio-' + (i + 1) + ' ' + st;
        return { angle: a, neg: -a, status: st, fx: p.fx, fy: p.fy, label: label, title: 'portfolio-' + (i + 1) + ' · ' + st + ' · restarts ' + p.restarts,
          kill: function () { self.kill(i); }, down: function (e) { self.podDown(i, e); }, up: function (e) { self.podUp(i, e); } };
      }),
      ready: readyCount + '/' + n,
      coreNote: s.crash ? 'CrashLoopBackOff' : 'restarts ' + restarts,

      seen: s.seen,
      n2: Math.round(140 * s.cnt) + '+',
      n4: Math.round(13 * s.cnt) + ' yrs',

      years: YEARS.map(function (y, i) {
        var last = y[0] === 2026;
        return { y: String(y[0]).slice(2), v: y[1], h: Math.max(3, Math.round(y[1] / 119 * 150)), d: i * 70 + (HI[y[0]] ? 260 : 0), cls: HI[y[0]] ? 'bar--hi' : '',
          title: y[0] + ': ' + y[1] + (y[1] === 1 ? ' commit' : ' commits') + (HI[y[0]] ? ' · ' + HI[y[0]] : '') + (last ? ' · press and hold' : ''),
          down: function () { self.holdBar(last); }, up: function () { clearTimeout(self.holdT); },
          click: function (e) { if (last && e.detail === 0) self.showArchive(); } };
      }),
      archive: s.archive,

      raceCls: s.race ? 'race--run' : '',
      raceBusy: s.raceBusy,
      raceLabel: s.raceBusy ? 'Reconciling…' : s.raceT0 ? 'Run it again' : 'Run a reconcile',
      raceT0: s.raceT0 || '·', raceT1: s.raceT1 || '·',
      runRace: function () { self.runRace(); },

      lines: s.lines,
      cmd: s.cmd,
      onCmd: function (e) { self.setState({ cmd: e.target.value }); },
      onKey: function (e) { self.termKey(e); },
      toast: s.toast,
      hasToast: !!s.toast,
      debug: s.debug, fps: s.fps,
      debugNote: 'outlines on · ends in 10 s',
    };
  }
}

DC.mount(Component, document.getElementById('tpl'), document.getElementById('app'), {});
