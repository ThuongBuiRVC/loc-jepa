"use strict";
/* The car from above, in step with the film. Data: lane.js, built by drive.lane_page. Metres in LANE, driving direction up. */
{
  const film = $("lane-film"), go = $("lane-go"), box = $("lane-top"), g = box.getContext("2d");
  const LONG = 4.8, WIDE = 1.9, SHOWN = 15;                                       // car length and width, metres shown from top to bottom
  const last = LANE.true.length - 1;
  const mix = (rows, t) => { const i = Math.min(last - 1, Math.floor(t)), f = Math.min(1, t - i); return rows[i].map((v, n) => v + (rows[i + 1][n] - v) * f); };

  function car([x, y, a], fill, line) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.roundRect(-LONG / 2, -WIDE / 2, LONG, WIDE, .55);
    if (fill) {
      g.fillStyle = fill; g.fill(); g.fillStyle = "rgba(255,255,255,.75)";
      g.beginPath(); g.roundRect(.35, -.72, .75, 1.44, .2); g.roundRect(-1.85, -.68, .5, 1.36, .18); g.fill();
    } else { g.strokeStyle = line; g.lineWidth = .1; g.stroke(); }
    g.restore();
  }

  function draw() {
    const w = box.clientWidth, h = box.clientHeight, r = devicePixelRatio || 1;
    if (!w) return;
    if (box.width !== Math.round(w * r) || box.height !== Math.round(h * r)) { box.width = Math.round(w * r); box.height = Math.round(h * r); }
    const t = Math.min(last, film.currentTime * LANE.fps), real = mix(LANE.true, t), k = h / SHOWN * r;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, box.width, box.height);
    g.translate(box.width / 2, box.height * .62); g.scale(k, -k); g.rotate(Math.PI / 2 - real[2]); g.translate(-real[0], -real[1]);
    g.strokeStyle = "#c9d7e6"; g.lineWidth = .05; g.beginPath();                      // a fixed grid, one line every 2.5 m, shows the motion
    for (let n = -8; n <= 8; n++) {
      const x = (Math.round(real[0] / 2.5) + n) * 2.5, y = (Math.round(real[1] / 2.5) + n) * 2.5;
      g.moveTo(x, real[1] - 22); g.lineTo(x, real[1] + 22); g.moveTo(real[0] - 22, y); g.lineTo(real[0] + 22, y);
    }
    g.stroke();
    g.strokeStyle = "#ffa52c"; g.lineWidth = 1.7; g.lineJoin = "round"; g.beginPath();
    for (const [x, y] of LANE.route) g.lineTo(x, y);
    g.stroke();
    car(mix(LANE.est, t), "#0f5bff"); car(real, null, "#00182c");
  }

  const tick = () => { draw(); if (!film.paused) requestAnimationFrame(tick); };
  film.onplay = () => { go.textContent = "Pause"; tick(); };
  film.onpause = () => { go.textContent = "Play"; };
  film.onseeked = draw;
  let held = matchMedia("(prefers-reduced-motion:reduce)").matches;                  // paused by the reader, or no motion wanted
  const start = () => { if (!film.src) film.src = "media/lane.mp4"; film.play().catch(() => {}); };
  go.onclick = () => { held = !film.paused; if (held) film.pause(); else start(); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !held) start(); else if (!e.isIntersecting) film.pause(); }, { threshold: .35 }).observe(film);
  new ResizeObserver(draw).observe(box);
}
