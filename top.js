"use strict";
/* The stored photo and the camera photo from one film, and the car on the real road from above. Data: lane.js, built by drive.lane_page. */
{
  const film = $("lane-film"), go = $("lane-go"), box = $("lane-top"), g = box.getContext("2d"), road = new Image();
  const halves = [$("lane-then"), $("lane-now")], LONG = 4.8, WIDE = 1.9, AHEAD = 1.4;              // car length and width, metres from the camera to the middle of the car
  const last = LANE.right.length - 1, FONT = "Inter, sans-serif";
  const at = (row, t) => { const i = Math.min(last - 1, Math.floor(t)); return row[i] + (row[i + 1] - row[i]) * Math.min(1, t - i); };

  function car(x, y, turn, k) {
    g.save(); g.translate(x, y); g.rotate(-turn); g.scale(k, k);
    g.shadowColor = "rgba(0,20,45,.5)"; g.shadowBlur = .25 * k; g.shadowOffsetY = .06 * k;
    g.fillStyle = "#0f5bff"; g.beginPath(); g.roundRect(-WIDE / 2, -LONG / 2, WIDE, LONG, .5); g.fill();
    g.shadowColor = "transparent"; g.fillStyle = "#0a2c66"; g.beginPath(); g.roundRect(-.74, -1.15, 1.48, .85, .22); g.roundRect(-.68, 1.35, 1.36, .5, .18); g.fill();
    g.fillStyle = "#3d7bff"; g.beginPath(); g.roundRect(-.7, -.2, 1.4, 1.45, .15); g.fill();
    g.restore();
  }
  function pill(text, x, y, size, back, fore) {
    g.font = `800 ${size}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
    const w = g.measureText(text).width + size * 1.1, h = size * 1.75, left = Math.min(Math.max(x - w / 2, 8), box.width - w - 8);
    g.fillStyle = back; g.beginPath(); g.roundRect(left, y - h / 2, w, h, h / 2); g.fill(); g.fillStyle = fore; g.fillText(text, left + w / 2, y + size * .05);
  }

  function draw() {
    if (film.readyState > 1) halves.forEach((c, k) => c.getContext("2d").drawImage(film, k * film.videoWidth / 2, 0, film.videoWidth / 2, film.videoHeight, 0, 0, c.width, c.height));
    const w = box.clientWidth, h = box.clientHeight, r = devicePixelRatio || 1;
    if (!w || !road.naturalWidth) return;
    if (box.width !== Math.round(w * r) || box.height !== Math.round(h * r)) { box.width = Math.round(w * r); box.height = Math.round(h * r); }
    const W = box.width, H = box.height, shown = road.naturalWidth / LANE.pixels, k = W / shown, u = LANE.pixels;     // metres shown from left to right, screen pixels per metre
    const t = Math.min(last, film.currentTime * LANE.fps), right = at(LANE.right, t), y0 = H * .56;
    const top = road.naturalHeight - (at(LANE.along, t) - LANE.from) * u - y0 / k * u;                // row of the road picture at the upper edge
    g.fillStyle = "#d6dee9"; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = "high";
    g.drawImage(road, road.naturalWidth / 2 - shown / 2 * u, top, shown * u, H / k * u, 0, 0, W, H);
    const mid = W / 2, x = mid + right * k, middle = y0 + AHEAD * k, nose = middle - (LONG / 2 + .45) * k, size = 15 * r;
    g.strokeStyle = "#ffd21f"; g.lineWidth = 5 * r; g.setLineDash([18 * r, 12 * r]); g.lineDashOffset = -(at(LANE.along, t) * k) % (30 * r); g.beginPath(); g.moveTo(mid, H); g.lineTo(mid, 0); g.stroke(); g.setLineDash([]);
    car(x, middle, at(LANE.turn, t), k);
    const cm = Math.round(Math.abs(right) * 10) * 10, tip = 9 * r, dir = Math.sign(right);
    g.strokeStyle = g.fillStyle = "#00294a"; g.lineWidth = 4 * r;
    g.beginPath(); g.moveTo(x, nose - 12 * r); g.lineTo(x, middle - LONG / 2 * k); g.stroke();
    if (Math.abs(right) * k > tip * 1.5) {                                          // from the line of the first drive to the middle of the car
      g.beginPath(); g.moveTo(mid, nose); g.lineTo(x - dir * tip, nose); g.stroke();
      g.beginPath(); g.moveTo(x, nose); g.lineTo(x - dir * tip * 1.3, nose - tip * .8); g.lineTo(x - dir * tip * 1.3, nose + tip * .8); g.fill();
    }
    pill(cm ? `${cm} cm ${right > 0 ? "right" : "left"}` : "On the same line", (mid + x) / 2, nose - 40 * r, 23 * r, "#00294a", "#fff");
    pill("First drive", mid, 28 * r, size, "#ffd21f", "#00294a");
  }

  const tick = () => { draw(); if (!film.paused) requestAnimationFrame(tick); };
  film.onplay = () => { go.textContent = "Pause"; tick(); };
  film.onpause = () => { go.textContent = "Play"; };
  film.onseeked = film.onloadeddata = road.onload = draw;
  let held = matchMedia("(prefers-reduced-motion:reduce)").matches;                  // paused by the reader, or no motion wanted
  const start = () => { if (!film.src) film.src = "media/lane.mp4"; film.play().catch(() => {}); };
  go.onclick = () => { held = !film.paused; if (held) film.pause(); else start(); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !road.src) road.src = "media/road.webp"; if (e.isIntersecting && !held) start(); else if (!e.isIntersecting) film.pause(); }, { threshold: .25 }).observe(box);
  new ResizeObserver(draw).observe(box);
}
