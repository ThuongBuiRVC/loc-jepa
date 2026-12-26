"use strict";
/* The stored photo and the camera photo from one film, and both cars from above. Data: lane.js, built by drive.lane_page. */
{
  const film = $("lane-film"), go = $("lane-go"), says = $("lane-says"), box = $("lane-top"), g = box.getContext("2d");
  const halves = [$("lane-then"), $("lane-now")], LONG = 4.8, WIDE = 1.9, SHOWN = 4.6;            // car length and width, metres shown from left to right
  const last = LANE.right.length - 1;
  const at = (row, t) => { const i = Math.min(last - 1, Math.floor(t)); return row[i] + (row[i + 1] - row[i]) * Math.min(1, t - i); };

  function car(x, turn, fill, line) {
    g.save(); g.translate(x, 0); g.rotate(turn); g.beginPath(); g.roundRect(-WIDE / 2, -LONG / 2, WIDE, LONG, .5);
    if (line) { g.setLineDash([.22, .14]); g.lineWidth = .07; g.strokeStyle = line; g.stroke(); }
    else {
      g.fillStyle = fill; g.fill(); g.fillStyle = "rgba(255,255,255,.75)";
      g.beginPath(); g.roundRect(-.72, .35, 1.44, .75, .2); g.roundRect(-.68, -1.85, 1.36, .5, .18); g.fill();
    }
    g.restore();
  }

  function draw() {
    if (film.readyState > 1) halves.forEach((c, k) => c.getContext("2d").drawImage(film, k * film.videoWidth / 2, 0, film.videoWidth / 2, film.videoHeight, 0, 0, c.width, c.height));
    const w = box.clientWidth, h = box.clientHeight, r = devicePixelRatio || 1;
    if (!w) return;
    if (box.width !== Math.round(w * r) || box.height !== Math.round(h * r)) { box.width = Math.round(w * r); box.height = Math.round(h * r); }
    const t = Math.min(last, film.currentTime * LANE.fps), right = at(LANE.right, t), k = Math.min(w / SHOWN, h / 6.4) * r, tall = box.height / k;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, box.width, box.height);
    g.translate(box.width / 2, box.height / 2); g.scale(k, -k);
    g.fillStyle = "#c3d0dd"; g.fillRect(-2.1, -tall / 2, .08, tall); g.fillRect(2.02, -tall / 2, .08, tall);
    g.fillStyle = "#fff";                                                         // strokes on the road pass by as the car drives
    for (let y = -tall / 2 - 2 - at(LANE.along, t) % 2; y < tall / 2; y += 2) g.fillRect(-.06, y, .12, 1);
    car(right, at(LANE.turn, t), "#0f5bff"); car(0, 0, null, "#00182c");
  }

  function tell() {                                                                // the sentence changes twice a second, so it can be read
    const right = at(LANE.right, Math.min(last, Math.floor(film.currentTime * 2) / 2 * LANE.fps)), cm = Math.round(Math.abs(right) * 10) * 10;
    says.textContent = cm ? `The car is ${cm} cm further ${right > 0 ? "right" : "left"}` : "The car is on the same line";
  }

  const tick = () => { draw(); tell(); if (!film.paused) requestAnimationFrame(tick); };
  film.onplay = () => { go.textContent = "Pause"; tick(); };
  film.onpause = () => { go.textContent = "Play"; };
  film.onseeked = film.onloadeddata = () => { draw(); tell(); };
  let held = matchMedia("(prefers-reduced-motion:reduce)").matches;                  // paused by the reader, or no motion wanted
  const start = () => { if (!film.src) film.src = "media/lane.mp4"; film.play().catch(() => {}); };
  go.onclick = () => { held = !film.paused; if (held) film.pause(); else start(); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !held) start(); else if (!e.isIntersecting) film.pause(); }, { threshold: .35 }).observe(box);
  new ResizeObserver(draw).observe(box); tell();
}
