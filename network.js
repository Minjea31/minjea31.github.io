// A finite mesh stores the strongest pass over each node for this page visit.
(() => {
  const canvas = document.querySelector('#network');
  const ctx = canvas.getContext('2d');
  const pulseCanvas = document.createElement('canvas');
  pulseCanvas.setAttribute('aria-hidden', 'true');
  pulseCanvas.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:-1';
  canvas.insertAdjacentElement('afterend', pulseCanvas);
  const pulseCtx = pulseCanvas.getContext('2d');
  const main = document.querySelector('main');
  const header = document.querySelector('header');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const noise = n => Math.sin(n * 78.233) * .5;
  const MAX_PULSES = 4, MAX_DIST = 300, TRAIL_LEN = 90, NODE_FADE_MS = 260;
  let width, height, frame, pulseFrame, reducedTimer, previous;
  let nodes = [], edges = [], pulses = [];

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function clearPulses() {
    if (pulseFrame) { cancelAnimationFrame(pulseFrame); pulseFrame = 0; }
    if (reducedTimer) { clearTimeout(reducedTimer); reducedTimer = 0; }
    pulses.length = 0;
    if (width && height) pulseCtx.clearRect(0, 0, width, height);
  }

  function resize() {
    const w = main.clientWidth, h = main.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    if (w === width && h === height && canvas.width === Math.round(w * ratio)) return;
    const old = nodes, oldWidth = width, oldHeight = height;
    previous = null;
    clearPulses();
    width = w;
    height = h;
    canvas.width = pulseCanvas.width = Math.round(w * ratio);
    canvas.height = pulseCanvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    pulseCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    nodes = [];
    edges = [];
    const grid = new Map();
    for (let col = -1; col <= Math.ceil(w/43); col++) {
      for (let row = -1; row <= Math.ceil(h/39); row++) {
        const id = col * 59 + row;
        const node = {
          x: col*43 + 31*noise(id), y: row*39 + 26*noise(id+38),
          hot: noise(id+2) > .37, weight: 0
        };
        for (let i = col-2; i <= col; i++) {
          for (let j = row-2; j <= row+2; j++) {
            const other = grid.get(i+','+j);
            if (!other) continue;
            const d = Math.hypot(node.x-other.x, node.y-other.y);
            if (d < 76) edges.push({a: node, b: other, strength: 1-d/85});
          }
        }
        grid.set(col+','+row, node);
        nodes.push(node);
      }
    }
    for (const n of old) {
      if (!n.weight) continue;
      const col = Math.round(n.x*w/oldWidth/43), row = Math.round(n.y*h/oldHeight/39);
      const next = grid.get(col+','+row);
      if (next) next.weight = Math.max(n.weight, next.weight);
    }
    schedule();
  }

  function draw() {
    frame = 0;
    ctx.clearRect(0, 0, width, height);
    const dark = document.documentElement.classList.contains('dark');
    const ink = dark ? '#e9eff6' : '#303945';
    const accent = dark ? '#ff7945' : '#ea5018';
    for (const {a,b,strength} of edges) {
      if (!a.weight || !b.weight) continue;
      ctx.strokeStyle = a.hot || b.hot ? accent : ink;
      ctx.globalAlpha = Math.min(a.weight,b.weight)*strength;
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);
      ctx.stroke();
    }
    for (const n of nodes) {
      if (!n.weight) continue;
      ctx.globalAlpha = n.weight;
      ctx.fillStyle = n.hot ? accent : ink;
      ctx.beginPath();
      ctx.arc(n.x,n.y,(n.hot ? 2.7 : 2)*Math.sqrt(n.weight),0,Math.PI*2);
      ctx.fill();
    }
  }

  // Distance to the last pointer segment keeps rapid strokes continuous.
  function trace(e) {
    const rect = main.getBoundingClientRect();
    if (e.clientY < Math.max(rect.top, header.getBoundingClientRect().bottom) || e.clientY >= rect.bottom) return endStroke();
    const end = {x:e.clientX-rect.left, y:e.clientY-rect.top};
    const start = previous || end;
    const dx = end.x-start.x, dy = end.y-start.y;
    const length2 = dx*dx+dy*dy || 1;
    const radius = Math.min(142,width*.25);
    let changed = false;
    for (const n of nodes) {
      const x = n.x-start.x, y = n.y-start.y;
      const t = Math.max(0, Math.min(1, (x*dx+y*dy)/length2));
      const weight = 1-((x-t*dx)**2+(y-t*dy)**2)/(radius*radius);
      if (weight > n.weight) {
        n.weight = weight;
        changed = true;
      }
    }
    previous = end;
    if (changed) schedule();
  }

  function buildPulseTree(ox, oy) {
    let start = null, best = Infinity;
    for (const n of nodes) {
      if (n.weight <= 0) continue;
      const d = Math.hypot(n.x - ox, n.y - oy);
      if (d < best) { best = d; start = n; }
    }
    if (!start) return null;

    const adj = new Map();
    for (const {a, b} of edges) {
      if (a.weight <= 0 || b.weight <= 0) continue;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      let la = adj.get(a); if (!la) adj.set(a, la = []);
      let lb = adj.get(b); if (!lb) adj.set(b, lb = []);
      la.push({node: b, len});
      lb.push({node: a, len});
    }

    const dist = new Map([[start, 0]]);
    const parent = new Map();
    const queue = [start];
    const settled = new Set();
    while (queue.length) {
      let minIdx = 0, minD = dist.get(queue[0]);
      for (let i = 1; i < queue.length; i++) {
        const d = dist.get(queue[i]);
        if (d < minD) { minD = d; minIdx = i; }
      }
      const u = queue[minIdx];
      queue[minIdx] = queue[queue.length - 1];
      queue.pop();
      if (settled.has(u)) continue;
      settled.add(u);
      const neighbors = adj.get(u);
      if (!neighbors) continue;
      for (const {node: v, len} of neighbors) {
        if (settled.has(v)) continue;
        const nd = minD + len;
        if (nd > MAX_DIST) continue;
        const prev = dist.get(v);
        if (prev === undefined || nd < prev) {
          dist.set(v, nd);
          parent.set(v, {from: u, len});
          if (prev === undefined) queue.push(v);
        }
      }
    }

    const segments = [];
    if (best > 0.5) {
      segments.push({ax: ox, ay: oy, bx: start.x, by: start.y, startDist: 0, endDist: best, len: best});
    }
    for (const [v, {from: u, len}] of parent) {
      if (len <= 0.5) continue;
      const sd = best + dist.get(u);
      segments.push({ax: u.x, ay: u.y, bx: v.x, by: v.y, startDist: sd, endDist: sd + len, len});
    }
    const litNodes = [];
    let maxDist = best;
    for (const [v, d] of dist) {
      const nd = best + d;
      litNodes.push({x: v.x, y: v.y, dist: nd, hot: v.hot});
      if (nd > maxDist) maxDist = nd;
    }
    return {segments, litNodes, maxDist};
  }

  function drawHead(x, y) {
    const g = pulseCtx.createRadialGradient(x, y, 0, x, y, 8.5);
    g.addColorStop(0, 'rgba(255,235,205,.98)');
    g.addColorStop(.4, 'rgba(255,112,42,.72)');
    g.addColorStop(1, 'rgba(255,112,42,0)');
    pulseCtx.fillStyle = g;
    pulseCtx.beginPath();
    pulseCtx.arc(x, y, 8.5, 0, Math.PI * 2);
    pulseCtx.fill();

    pulseCtx.fillStyle = '#fff0dc';
    pulseCtx.beginPath();
    pulseCtx.arc(x, y, 1.8, 0, Math.PI * 2);
    pulseCtx.fill();
  }

  function drawPulses(now) {
    pulseFrame = 0;
    pulseCtx.clearRect(0, 0, width, height);
    const active = [];
    for (const p of pulses) {
      const elapsed = Math.max(0, now - p.startTime);
      if (elapsed >= p.totalMs) continue;
      active.push(p);
      const headDist = elapsed * p.speed;

      for (const s of p.segments) {
        if (headDist <= s.startDist) continue;
        const tipDist = Math.min(s.endDist, headDist);
        const tailDist = Math.max(s.startDist, headDist - TRAIL_LEN);
        if (tipDist > tailDist) {
          const t0 = (tailDist - s.startDist) / s.len;
          const t1 = (tipDist - s.startDist) / s.len;
          const x0 = s.ax + (s.bx - s.ax) * t0, y0 = s.ay + (s.by - s.ay) * t0;
          const x1 = s.ax + (s.bx - s.ax) * t1, y1 = s.ay + (s.by - s.ay) * t1;
          const a0 = Math.max(0, 1 - (headDist - tailDist) / TRAIL_LEN);
          const a1 = Math.max(0, 1 - (headDist - tipDist) / TRAIL_LEN);
          const nx = -(s.by - s.ay) / s.len, ny = (s.bx - s.ax) / s.len;
          const w0 = .35 + .75 * a0, w1 = .45 + 1.9 * a1;
          const g = pulseCtx.createLinearGradient(x0, y0, x1, y1);
          g.addColorStop(0, `rgba(255,104,36,${(a0 * .72).toFixed(3)})`);
          g.addColorStop(1, `rgba(255,142,70,${(a1 * .96).toFixed(3)})`);
          pulseCtx.fillStyle = g;
          pulseCtx.beginPath();
          pulseCtx.moveTo(x0 + nx * w0, y0 + ny * w0);
          pulseCtx.lineTo(x1 + nx * w1, y1 + ny * w1);
          pulseCtx.lineTo(x1 - nx * w1, y1 - ny * w1);
          pulseCtx.lineTo(x0 - nx * w0, y0 - ny * w0);
          pulseCtx.closePath();
          pulseCtx.fill();
        }
        if (headDist < s.endDist) {
          const t = (headDist - s.startDist) / s.len;
          drawHead(s.ax + (s.bx - s.ax) * t, s.ay + (s.by - s.ay) * t);
        }
      }

      for (const n of p.litNodes) {
        const age = elapsed - n.dist / p.speed;
        if (age < 0 || age >= NODE_FADE_MS) continue;
        const k = 1 - age / NODE_FADE_MS;
        const alpha = k * k;
        pulseCtx.fillStyle = `rgba(255,112,42,${(alpha * .4).toFixed(3)})`;
        pulseCtx.beginPath();
        pulseCtx.arc(n.x, n.y, 6.5, 0, Math.PI * 2);
        pulseCtx.fill();

        pulseCtx.fillStyle = `rgba(255,175,105,${(alpha * .95).toFixed(3)})`;
        pulseCtx.beginPath();
        pulseCtx.arc(n.x, n.y, n.hot ? 2.9 : 2.2, 0, Math.PI * 2);
        pulseCtx.fill();
      }
    }
    pulses = active;
    if (pulses.length) pulseFrame = requestAnimationFrame(drawPulses);
  }

  function spawnPulse(ox, oy) {
    const tree = buildPulseTree(ox, oy);
    if (!tree) return;
    if (reduceMotion.matches) {
      clearPulses();
      pulseCtx.strokeStyle = 'rgba(255,112,42,.45)';
      pulseCtx.lineWidth = 1.4;
      for (const s of tree.segments) {
        pulseCtx.beginPath();
        pulseCtx.moveTo(s.ax, s.ay);
        pulseCtx.lineTo(s.bx, s.by);
        pulseCtx.stroke();
      }
      pulseCtx.fillStyle = 'rgba(255,138,70,.9)';
      for (const n of tree.litNodes) {
        pulseCtx.beginPath();
        pulseCtx.arc(n.x, n.y, n.hot ? 2.9 : 2.2, 0, Math.PI * 2);
        pulseCtx.fill();
      }
      reducedTimer = setTimeout(() => {
        reducedTimer = 0;
        pulseCtx.clearRect(0, 0, width, height);
      }, 320);
      return;
    }

    const travelMs = Math.min(740, Math.max(240, tree.maxDist * 2.2));
    const speed = (tree.maxDist || 1) / travelMs;
    const totalMs = travelMs + Math.max(TRAIL_LEN / speed, NODE_FADE_MS);
    if (pulses.length >= MAX_PULSES) pulses.shift();
    pulses.push({startTime: performance.now(), speed, totalMs, segments: tree.segments, litNodes: tree.litNodes});
    if (!pulseFrame) pulseFrame = requestAnimationFrame(drawPulses);
  }

  function onPointerDown(e) {
    trace(e);
    if (!e.isPrimary || e.button !== 0) return;
    const target = e.target instanceof Element ? e.target : e.target?.parentElement;
    if (target?.closest('a,button,input,label,.controls,header')) return;
    const rect = main.getBoundingClientRect();
    if (e.clientY < Math.max(rect.top, header.getBoundingClientRect().bottom) || e.clientY >= rect.bottom) return;
    spawnPulse(e.clientX - rect.left, e.clientY - rect.top);
  }

  const endStroke = () => { previous = null; };
  main.addEventListener('pointermove', trace, {passive:true});
  main.addEventListener('pointerdown', onPointerDown, {passive:true});
  for (const event of ['pointerleave','pointercancel','pointerup']) main.addEventListener(event, endStroke);
  window.addEventListener('blur',endStroke);
  window.addEventListener('resize',resize);
  new ResizeObserver(resize).observe(main);
  new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  resize();
})();
