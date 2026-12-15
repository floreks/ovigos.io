(() => {
  'use strict';
  document.documentElement.classList.add('js');
  document.querySelector('#numbers').open = false;
  const q = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)],
    root = document.documentElement;
  const motion = q('#motion'),
    pref = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = pref.matches,
    frame = 0;
  function applyMotion() {
    root.classList.toggle('still', paused);
    root.classList.toggle('enabled', !paused);
    const label = paused ? 'Enable motion' : 'Pause motion';
    motion.title = label;
    motion.setAttribute('aria-label', label);
    motion.querySelector('path').setAttribute('d', paused ? 'M7 5L15 10L7 15Z' : 'M7 5v10M13 5v10');
    if (paused && frame) finish();
  }
  motion.onclick = () => {
    paused = !paused;
    applyMotion();
  };
  pref.addEventListener('change', (e) => {
    paused = e.matches;
    applyMotion();
  });
  applyMotion();
  const model = q('#model'),
    assembly = q('#assembly'),
    machine = q('.machine');
  const parts = [
    q('#partcopy').textContent,
    'The harness speaks the Agent Client Protocol. I also built a gRPC service that lets agents query logs, metrics and traces across five observability platforms.',
    'I added sidecars so the agent can use MCP tools and a browser inside its pod.',
  ];
  // The buttons and the diagram share one selection.
  let packed = false,
    chosen = -1,
    drag = null;
  const updatePart = (index, highlight) => {
    chosen = highlight ? index : -1;
    all('[data-pick]').forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)));
    all('[data-part]').forEach((el) => el.classList.toggle('selected', +el.dataset.part === chosen));
    model.classList.toggle('inspecting', chosen >= 0);
    q('#partcopy').textContent = parts[index];
    let caption = q('.partHint');
    if (!caption) {
      caption = document.createElement('p');
      caption.className = 'partHint';
      q('#model').append(caption);
    }
    caption.hidden = !highlight;
    caption.textContent = [
      'Each run gets an isolated Kubernetes pod.',
      'The harness communicates over the Agent Client Protocol.',
      'Browser and MCP tools run alongside the coding agent.',
    ][index];
    q('figcaption .micro').textContent = highlight
      ? ['Pod · isolated run', 'Agent · ACP harness', 'Sidecars · MCP + browser'][index]
      : 'Fig. 01  /  Agent runtime';
    const source = q('.insbody a');
    source.textContent = ['Agent harness · #4072 ↗', 'ToolQuery service · #3230 ↗', 'MCP sidecar · #3586 ↗'][
      index
    ];
    source.href = 'https://github.com/pluralsh/console/pull/' + [4072, 3230, 3586][index];
  };
  function assemble(next) {
    packed = next;
    model.classList.toggle('packed', packed);
    q('#assembly span').textContent = packed ? 'Open cutaway' : 'Assemble pod';
  }
  function inspect(index) {
    if (packed) assemble(false);
    updatePart(index, true);
  }
  assembly.onclick = () => {
    updatePart(0, false);
    assemble(!packed);
  };
  all('[data-pick]').forEach((b) => (b.onclick = () => inspect(+b.dataset.pick)));
  all('[data-part]').forEach(
    (g) =>
      (g.onclick = () => {
        if (didDrag) return;
        if (packed) {
          assemble(false);
          return;
        }
        inspect(+g.dataset.part);
      }),
  );
  const lid = q('.lid'),
    base = q('.base');
  const hint = document.createElementNS('http://www.w3.org/2000/svg', 'title');
  hint.textContent = 'Drag the lid up or down, or select a part';
  lid.prepend(hint);
  let didDrag = false;
  lid.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || e.pointerType === 'touch') return;
    didDrag = false;
    drag = { start: e.clientY, ratio: packed ? 1 : 0, id: e.pointerId };
    lid.setPointerCapture(e.pointerId);
  });
  lid.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dy = e.clientY - drag.start;
    if (!didDrag && Math.abs(dy) < 4) return;
    didDrag = true;
    if (chosen >= 0) updatePart(0, false);
    model.classList.add('dragging');
    drag.ratio = Math.min(
      1,
      Math.max(0, (packed ? 1 : 0) + dy / (machine.getBoundingClientRect().width * 0.1964)),
    );
    lid.style.transform = 'translateY(' + 110 * drag.ratio + 'px)';
    base.style.transform = 'translateY(' + -68 * drag.ratio + 'px)';
  });
  function endDrag(e) {
    if (!drag || drag.id !== e.pointerId) return;
    if (didDrag) {
      model.classList.remove('dragging');
      assemble(e.type === 'pointercancel' ? packed : drag.ratio > 0.5);
      lid.style.removeProperty('transform');
      base.style.removeProperty('transform');
      setTimeout(() => (didDrag = false), 0);
    }
    drag = null;
  }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => lid.addEventListener(ev, endDrag));
  // Replay the published durations in real time.
  const defaultText = q('.heading p').textContent;
  const metrics = [
    {
      title: 'Average reconcile time',
      times: [2.49, 1.24],
      values: ['2.49 s', '1.24 s'],
      max: 2.5,
      cut: 50,
      saving: '1.25 s saved per reconcile',
    },
    {
      title: 'Apply time',
      times: [1.9, 0.637],
      values: ['1.9 s', '637 ms'],
      max: 2,
      cut: 66,
      saving: 'About 1.3 s saved per apply',
    },
    {
      title: 'Console service reconcile',
      times: [6.14, 2.24],
      values: ['6.14 s', '2.24 s'],
      max: 6.5,
      cut: 63,
      saving: '3.90 s saved per Console reconcile',
    },
  ];
  let metric = metrics[0];
  const bars = all('.bar'),
    track = q('.track'),
    replay = q('#replay'),
    label = q('#playlabel');
  function fit() {
    bars.forEach((b) => b.classList.toggle('tiny', b.clientWidth < 123));
  }
  function finish() {
    cancelAnimationFrame(frame);
    frame = 0;
    label.textContent = 'Replay';
    replay.setAttribute('aria-label', 'Replay measured times');
    track.classList.remove('racing');
    bars.forEach((b, i) => {
      b.querySelector('strong').textContent = metric.values[i];
      b.style.setProperty('--progress', 1);
      b.classList.remove('finished');
    });
    q('#saving').textContent = metric.saving;
  }
  function setMetric(id) {
    metric = metrics[id];
    finish();
    q('.heading p').textContent = [
      defaultText,
      'Applying changes took 637 ms, down from 1.9 seconds. This measures the apply step within a reconcile.',
      'For the Console service, the operator took 2.24 seconds to reconcile. The previous time was 6.14 seconds.',
    ][id];
    const title = q('.heading h2'),
      end = document.createElement('i');
    end.textContent = ['wait.', 'applies.', 'reconcile.'][id];
    title.replaceChildren(['Half the ', 'Faster ', 'Console service '][id], end);
    all('[data-metric]').forEach((b, i) => b.setAttribute('aria-pressed', String(i === id)));
    q('#what').textContent = metric.title;
    q('#percent').textContent = '−' + metric.cut + '%';
    bars.forEach((b, i) => (b.style.width = (metric.times[i] / metric.max) * 100 + '%'));
    track.setAttribute(
      'aria-label',
      metric.title + ' fell from ' + metric.values[0] + ' to ' + metric.values[1],
    );
    q('#labels').replaceChildren();
    for (let i = 0; i < 6; i++) {
      const tick = document.createElement('span');
      tick.textContent = +((metric.max * i) / 5).toFixed(1) + 's';
      q('#labels').append(tick);
    }
    fit();
  }
  all('[data-metric]').forEach((b) => (b.onclick = () => setMetric(+b.dataset.metric)));
  setMetric(0);
  new ResizeObserver(fit).observe(track);
  replay.onclick = () => {
    if (frame) {
      finish();
      return;
    }
    if (paused) {
      q('#saving').textContent = metric.saving + ' · Enable motion to replay.';
      return;
    }
    const start = performance.now();
    label.textContent = 'Skip';
    replay.setAttribute('aria-label', 'Skip to final times');
    track.classList.add('racing');
    q('#saving').textContent = 'Replaying at actual speed';
    function draw(now) {
      const elapsed = Math.max(0, (now - start) / 1000);
      bars.forEach((b, i) => {
        const done = elapsed >= metric.times[i];
        b.style.setProperty('--progress', Math.min(1, elapsed / metric.times[i]));
        b.classList.toggle('finished', done);
        b.querySelector('strong').textContent = done ? metric.values[i] : elapsed.toFixed(2) + ' s';
      });
      if (elapsed >= metric.times[0]) finish();
      else frame = requestAnimationFrame(draw);
    }
    draw(start);
  };
  // Each dot keeps its position in both layouts so it can animate between them.
  const counts = [11, 119, 104, 34, 44, 84, 32, 23, 12, 47, 12, 1],
    commits = q('#commits'),
    years = q('#byyear');
  const svgEl = (tag, attrs, text = '') => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([name, val]) => el.setAttribute(name, val));
    el.textContent = text;
    return el;
  };
  const dots = [],
    yearNumbers = [];
  counts.forEach((total, y) => {
    const col = 15 + 30 * y;
    for (let j = 0; j < total; j++) {
      const n = dots.length;
      const last = y === counts.length - 1 && j === total - 1;
      const xcenter = (Math.min(3, total) - 1) / 2;
      const dot = svgEl('circle', { r: last ? 3.5 : 3.05 });
      const field = last ? [7, 224] : [7 + (n % 29) * 12.36, 8 + Math.floor(n / 29) * 11.65];
      const chart = [col + ((j % 3) - xcenter) * 5.7, 210 - Math.floor(j / 3) * 4.62];
      q('#dots').append(dot);
      dots.push({ dot, field, chart });
    }
    const x = { x: col, 'text-anchor': 'middle' };
    q('#yearlabels').append(
      svgEl('text', { ...x, y: 234 }, '’' + (15 + y)),
      svgEl('text', { ...x, y: Math.round(198 - Math.floor((total - 1) / 3) * 4.62) }, total),
    );
    yearNumbers.push(2015 + y + ': ' + total);
  });
  const matrixDescription = commits.getAttribute('aria-label');
  function groupDots(perYear) {
    commits.setAttribute('class', perYear ? 'years' : 'matrix');
    commits.setAttribute(
      'aria-label',
      perYear ? 'Commits by year. ' + yearNumbers.join(', ') : matrixDescription,
    );
    years.firstChild.textContent = perYear ? 'All dots ' : 'By year ';
    dots.forEach(({ dot, field, chart }, i) => {
      const [x, y] = perYear ? chart : field;
      dot.style.transitionDelay = (i % 29) * 4 + 'ms';
      dot.style.transform =
        'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + (perYear ? 0.64 : 1) + ')';
    });
    q('#commitcaption').textContent = perYear
      ? '2015 to 2026. My final commit was the archive notice.'
      : 'One dot for each of my commits to Dashboard.';
  }
  commits.classList.add('ready');
  groupDots(false);
  commits.getBoundingClientRect();
  commits.classList.remove('ready');
  years.onclick = () => groupDots(!commits.classList.contains('years'));
  // Show the full project notes in print without changing the reader’s selections.
  let closedForPrint = [];
  addEventListener('beforeprint', () => {
    closedForPrint = all('details:not([open])');
    closedForPrint.forEach((note) => (note.open = true));
  });
  addEventListener('afterprint', () => {
    closedForPrint.forEach((note) => (note.open = false));
    closedForPrint = [];
  });

  const feedback = q('#feedback');
  q('#copy').onclick = async () => {
    const email = q('.contact a').href.slice('mailto:'.length);
    try {
      await navigator.clipboard.writeText(email);
      feedback.textContent = 'Email address copied.';
    } catch {
      const range = document.createRange(),
        selection = window.getSelection();
      const node = q('.contact a').firstChild;
      const start = node.textContent.indexOf(email);
      range.setStart(node, start);
      range.setEnd(node, start + email.length);
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = 'Address selected. Use your device’s Copy command.';
    }
  };
  // Commands only display predefined answers.
  const terminal = q('#term'),
    toggle = q('.termOpen'),
    entry = q('#command'),
    answer = q('#output');
  function termOpen(open) {
    terminal.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.firstChild.textContent = open ? 'Close terminal ' : 'Open terminal ';
    (open ? entry : toggle).focus();
  }
  toggle.onclick = () => termOpen(terminal.hidden);
  const localCommands = {
    whoami: 'Sebastian Florek · Senior Platform Engineer at Plural · Former SIG UI co-lead.',
    'git log':
      '2022  Plural\n2018  Kubermatic\n2015  Fujitsu Technology Solutions\n2013  Transition Technologies',
    'inspect pod': 'Agent Client Protocol · MCP sidecar · browser sidecar. See the cutaway at the top.',
    benchmark: 'GitOps reconcile  2.49 s → 1.24 s\nApply  1.9 s → 637 ms\nConsole  6.14 s → 2.24 s',
    help: 'whoami · git log · inspect pod · benchmark · contact · clear · exit',
    contact: q('.contact a').href.slice('mailto:'.length),
    clear: '',
  };
  const history = [];
  let cursor = 0;
  let draft = '';
  function command(value) {
    const key = value.toLowerCase().trim();
    if (key && key !== history.at(-1)) history.push(key);
    cursor = history.length;
    draft = '';
    entry.value = '';
    if (key === 'exit') {
      termOpen(false);
      return;
    }
    answer.textContent = Object.hasOwn(localCommands, key)
      ? localCommands[key]
      : 'Unknown command. Try help.';
    entry.focus();
  }
  all('#term button').forEach((button) => (button.onclick = () => command(button.textContent)));
  entry.onkeydown = (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (cursor === history.length) draft = entry.value;
      cursor = Math.max(0, Math.min(history.length, cursor + (e.key === 'ArrowUp' ? -1 : 1)));
      entry.value = history[cursor] ?? draft;
    }
    if (e.key === 'Tab' && !e.shiftKey && entry.value) {
      const prefix = entry.value.toLowerCase();
      const matches = Object.keys(localCommands).filter((key) => key.startsWith(prefix));
      if (matches.length === 1 && matches[0] !== entry.value) {
        e.preventDefault();
        entry.value = matches[0];
      }
    }
    if (e.key === 'Enter') command(entry.value);
    if (e.key === 'Escape') termOpen(false);
  };
  function goToNote() {
    const item = document.getElementById(location.hash.slice(1));
    if (item?.matches('details')) {
      item.open = true;
      item.scrollIntoView({ block: 'start' });
    }
  }
  addEventListener('hashchange', goToNote);
  goToNote();

  all('a[href^="https:"]').forEach((a) => {
    a.rel = 'noopener noreferrer';
    a.target = '_blank';
  });
})();
