// Keep the network local to the pointer and out of the foreground artwork.
(() => {
  const canvas = document.querySelector('#network');
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const obstacles = [...document.querySelectorAll('header, .intro, .lab')];
  const w = 420, h = 320;
  let x, y, frame, lastMove, boxes;

  function clear() {
    canvas.classList.remove('present');
    cancelAnimationFrame(frame);
    frame = 0;
    ctx.clearRect(0, 0, w, h);
  }
  function resize() {
    clear();
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    boxes = obstacles.map(el => el.getBoundingClientRect());
  }

  // A repeatable jittered lattice holds the graph in place as the cursor moves.
  const noise = n => Math.sin(n * 78.233) * .5;
  function draw(now) {
    frame = 0;
    const life = Math.min(1, Math.max(0, 1 - (now - lastMove - 650) / 720));
    if (!life) return clear();
    const left = Math.round(x - w/2), top = Math.round(y - h/2);
    canvas.style.transform = 'translate('+left+'px,'+top+'px)';
    ctx.clearRect(0, 0, w, h);
    const dark = document.documentElement.classList.contains('dark');
    const ink = dark ? '#e9eff6' : '#303945';
    const accent = dark ? '#ff7945' : '#ea5018';
    const nodes = [{x:w/2, y:h/2, weight:1, hot:true}];
    for (let i = Math.floor(x/43)-5; i <= Math.floor(x/43)+5; i++) {
      for (let j = Math.floor(y/39)-4; j <= Math.floor(y/39)+4; j++) {
        const id = i*59 + j;
        const dx = i*43 + 31*noise(id) - x;
        const dy = j*39 + 26*noise(id+38) - y;
        const d = Math.hypot(dx/202,dy/155);
        if (d >= 1 || d < .09) continue;
        const pull = .14 * (1-d);
        nodes.push({x:w/2+dx*(1-pull),y:h/2+dy*(1-pull),weight:1-d*d,hot:noise(id+2)>.37});
      }
    }
    ctx.lineWidth = 1;
    nodes.forEach((a,i) => {
      for (let j=0; j<i; j++) {
        const b = nodes[j], distance = Math.hypot(b.x-a.x,b.y-a.y);
        if (distance>76) continue;
        ctx.strokeStyle = b.hot || a.hot ? accent : ink;
        ctx.globalAlpha = life * Math.min(a.weight,b.weight) * (1-distance/80) * .85;
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      }
    });
    for (const node of nodes) {
      ctx.fillStyle = node.hot ? accent : ink;
      ctx.globalAlpha = life * node.weight * .9;
      ctx.beginPath();ctx.arc(node.x,node.y,(node.hot?3.3:2.4)*node.weight,0,Math.PI*2);ctx.fill();
    }
    for (const b of boxes) ctx.clearRect(b.left-left-6,b.top-top-6,b.width+12,b.height+12);
    frame = requestAnimationFrame(draw);
  }
  window.addEventListener('pointermove', e => {
    if (reduce.matches || e.pointerType==='touch' || e.buttons ||
        e.target.closest('header,.intro,.lab,button,a,input')) return clear();
    x=e.clientX; y=e.clientY; lastMove=performance.now();
    canvas.classList.add('present');
    if (!frame) frame=requestAnimationFrame(draw);
  }, {passive:true});
  new ResizeObserver(resize).observe(document.querySelector('#home'));
  window.addEventListener('resize',resize);
  window.addEventListener('scroll',resize,{passive:true});
  window.addEventListener('blur',clear);
  document.documentElement.addEventListener('pointerleave',clear);
  reduce.addEventListener('change',clear);
  resize();
})();
