/**
 * Crayon reveal: "Diagonal zig-zag, extra wide"
 * Little Story Lab, TV screen "1. What if"
 *
 * Reveals an image as if a crayon colours it in with wide diagonal back-and-forth strokes.
 * No dependencies. Works in any framework (vanilla, React, Vue...) because it only needs a container element.
 *
 * Usage:
 *   const reveal = createCrayonReveal(containerEl, { imageUrl: url });
 *   await reveal.ready;        // image decoded
 *   reveal.play();             // returns a Promise that resolves when the reveal is finished
 *   reveal.seek(1200);         // jump to 1.2 s (pauses)
 *   reveal.showFinal();        // final state, no motion (use for prefers-reduced-motion)
 *   reveal.destroy();
 *
 * The container should be sized to the drawing area (on the 1920×1080 TV screen: 1287×724 px at x 345.6, y 242.9).
 */
export function createCrayonReveal(container, opts = {}) {
  const o = {
    imageUrl: '',
    width: 1287,            // design units of the drawing area (viewBox); the SVG scales to the container
    height: 724,
    angle: -50,             // stroke direction in degrees (negative = strokes lean up-right)
    rowSpacing: 170,        // distance between neighbouring passes
    bandWidth: 360,         // width of the revealed band (stroke width of the mask)
    margin: 70,             // how far strokes run past the edges before turning
    drawDuration: 2400,     // ms for the crayon to finish the whole zig-zag
    fillStart: 2350,        // ms: start fading in anything the strokes missed
    fillEnd: 2850,          // ms: image is fully shown
    toolFadeIn: 150,        // ms
    toolFadeOutStart: 2250, // ms
    toolFadeOutEnd: 2450,   // ms
    roughness: 26,          // px of waxy edge displacement
    roughFrequency: 0.045,
    crayonColor: '#F08A24',
    crayonScale: 1,
    duration: 0,            // optional: keep running (and calling onUpdate) until this many ms, e.g. 3200 to finish the caption
    onUpdate: null,         // (t) => void, called every frame
    ...opts,
  };
  const W = o.width, H = o.height, NS = 'http://www.w3.org/2000/svg';
  const uid = 'cr' + Math.random().toString(36).slice(2, 8);
  const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);
  const seg = (t, a, b) => clamp01((t - a) / (b - a));
  const sineInOut = x => -(Math.cos(Math.PI * x) - 1) / 2;

  // 1) Build the zig-zag path: parallel diagonal lines, cut to the drawing area (+margin), joined end to end.
  function diagonalRows(deg, step, m) {
    const r = (deg * Math.PI) / 180, dx = Math.cos(r), dy = Math.sin(r);
    const px = -dy, py = dx, cx = W / 2, cy = H / 2; // px,py = direction the passes advance in
    const vs = [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => (x - cx) * px + (y - cy) * py);
    const v0 = Math.min(...vs) - step / 2, v1 = Math.max(...vs) + step / 2, rows = [];
    for (let v = v0; v <= v1; v += step) {
      const ox = cx + v * px, oy = cy + v * py;
      let lo = -1e9, hi = 1e9;
      for (const [orig, d, a, b] of [[ox, dx, -m, W + m], [oy, dy, -m, H + m]]) {
        if (Math.abs(d) < 1e-6) { if (orig < a || orig > b) { lo = 1; hi = 0; } continue; }
        const s1 = (a - orig) / d, s2 = (b - orig) / d;
        lo = Math.max(lo, Math.min(s1, s2)); hi = Math.min(hi, Math.max(s1, s2));
      }
      if (hi > lo) rows.push([[ox + dx * lo, oy + dy * lo], [ox + dx * hi, oy + dy * hi]]);
    }
    return rows;
  }
  const rows = diagonalRows(o.angle, o.rowSpacing, o.margin);
  const pts = rows.flatMap((s, i) => (i % 2 ? [s[1], s[0]] : s)); // alternate direction = zig-zag
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  const pointAt = s => {
    let i = 1;
    while (i < cum.length - 1 && cum[i] < s) i++;
    const k = clamp01((s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1));
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
  };
  const d = 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');

  // 2) SVG: image under a mask. The mask = one thick white stroke (drawn with dash offset) + a full rect for the final fill.
  const R = `x="-400" y="-400" width="${W + 800}" height="${H + 800}"`;
  container.innerHTML = `
  <svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="none" style="display:block;overflow:visible" aria-hidden="true">
    <defs>
      <filter id="${uid}-rough" filterUnits="userSpaceOnUse" ${R}>
        <feTurbulence type="fractalNoise" baseFrequency="${o.roughFrequency}" numOctaves="3" seed="9" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="${o.roughness}" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <mask id="${uid}-mask" maskUnits="userSpaceOnUse" ${R}>
        <g filter="url(#${uid}-rough)">
          <path class="stroke" d="${d}" fill="none" stroke="#fff" stroke-width="${o.bandWidth}"
            stroke-linecap="round" stroke-linejoin="round"
            stroke-dasharray="${total} ${total + 400}" stroke-dashoffset="${total}" style="opacity:0"/>
        </g>
        <rect class="fill" x="-50" y="-50" width="${W + 100}" height="${H + 100}" fill="#fff" opacity="0"/>
      </mask>
    </defs>
    <image width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" mask="url(#${uid}-mask)"/>
    <g class="crayon" opacity="0">
      <g transform="scale(${o.crayonScale}) rotate(28)">
        <rect x="-17" y="-175" width="34" height="145" rx="7" fill="${o.crayonColor}"/>
        <rect x="-17" y="-120" width="34" height="26" fill="rgba(0,0,0,.16)"/>
        <path d="M-17 -32H17L3 6H-3Z" fill="${o.crayonColor}"/>
        <path d="M-17 -32H17L14 -24H-14Z" fill="rgba(0,0,0,.14)"/>
      </g>
    </g>
  </svg>`;
  const svg = container.querySelector('svg');
  svg.querySelector('image').setAttribute('href',o.imageUrl);
  svg.querySelector('image').setAttribute('preserveAspectRatio','xMidYMid meet');
  const stroke = svg.querySelector('.stroke');
  const fill = svg.querySelector('.fill');
  const crayon = svg.querySelector('.crayon');
  const duration = Math.max(o.fillEnd, o.toolFadeOutEnd, o.duration);

  // 3) Render one moment in time (t in ms since the reveal started).
  function render(t) {
    const p = sineInOut(seg(t, 0, o.drawDuration));
    stroke.setAttribute('stroke-dashoffset', total * (1 - p));
    stroke.style.opacity = p > 0 ? 1 : 0;            // hides the round-cap dot before the start
    fill.setAttribute('opacity', seg(t, o.fillStart, o.fillEnd));
    const [x, y] = pointAt(total * p);
    const cx = clamp01(x / W) * W, cy = Math.min(H - 10, Math.max(10, y)); // keep the crayon on the page
    crayon.setAttribute('transform', `translate(${cx} ${cy}) rotate(${Math.sin(t / 70) * 6})`);
    crayon.setAttribute('opacity', seg(t, 0, o.toolFadeIn) * (1 - seg(t, o.toolFadeOutStart, o.toolFadeOutEnd)));
    o.onUpdate && o.onUpdate(t);
  }

  let raf = 0, t0 = 0, resolveDone = null, destroyed = false;
  const ready = new Promise((res,reject) => {
    const img = new Image();
    img.onload = async () => {try{if(img.decode)await img.decode();res();}catch{reject(Error('Story image could not decode.'));}};
    img.onerror = () => reject(Error('Story image could not load.'));
    img.src = o.imageUrl;
  });
  function stop() { cancelAnimationFrame(raf); raf = 0; if(resolveDone){const done=resolveDone;resolveDone=null;done(false);} }
  function play(from = 0) {
    stop();
    if(destroyed)return Promise.resolve(false);
    return new Promise(res => {
      resolveDone = res;
      t0 = performance.now() - from;
      const step = now => {
        const t = now - t0;
        render(Math.min(t, duration));
        if (t < duration) raf = requestAnimationFrame(step);
        else { raf = 0; const done=resolveDone;resolveDone=null;done?.(true); }
      };
      raf = requestAnimationFrame(step);
    });
  }
  render(0);
  return {
    ready, play, duration,
    seek(t) { stop(); render(t); },
    showFinal() { stop(); render(duration); },
    reset() { stop(); render(0); },
    destroy() { destroyed=true;stop(); container.innerHTML = ''; },
  };
}
