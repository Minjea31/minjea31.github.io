// A finite mesh stores the strongest pass over each node for this page visit.
(() => {
  const canvas = document.querySelector('#network');
  const ctx = canvas.getContext('2d');
  const main = document.querySelector('main');
  const header = document.querySelector('header');
  const noise = n => Math.sin(n * 78.233) * .5;
  let width, height, frame, previous;
  let nodes = [], edges = [];

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const w = main.clientWidth, h = main.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    if (w === width && h === height && canvas.width === Math.round(w * ratio)) return;
    const old = nodes, oldWidth = width, oldHeight = height;
    previous = null;
    width = w;
    height = h;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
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

  const endStroke = () => { previous = null; };
  main.addEventListener('pointermove', trace, {passive:true});
  main.addEventListener('pointerdown', trace, {passive:true});
  for (const event of ['pointerleave','pointercancel','pointerup']) main.addEventListener(event, endStroke);
  window.addEventListener('blur',endStroke);
  window.addEventListener('resize',resize);
  new ResizeObserver(resize).observe(main);
  new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  resize();
})();
