"use strict";
/* Place recognition methods on the same photos, then accuracy against map size. Data: compare.js, built by drive.compare_page. */
{
  const METHOD = ["Localization JEPA", "NetVLAD", "CosPlace", "EigenPlaces", "SALAD", "BoQ", "MegaLoc"], SECONDS = 2.2;
  const MAP = [7.2, 16.38, 8.19, 8.19, 33.79, 49.15, 33.79], DRIVES = COMPARE.drives;                          // MB for 1,000 places
  const TEXT = {
    germany: ["Country road in Germany", "On this road Localization JEPA is right for 93 of 100 photos, while the next best method is right for 76"],
    toronto: ["Winter in Toronto", "In falling snow Localization JEPA is right for 93 of 100 photos, while the next best method is right for 85"],
    brisbane: ["Night in Brisbane", "This drive is at night with few street lights, and here BoQ, SALAD and MegaLoc do better, while on the other four drives of the same road Localization JEPA is right for 98 of 100 photos"],
  };
  const at = $("versus-at"), go = $("versus-go"), box = $("versus");
  const cells = METHOD.map((name, m) => {
    const f = document.createElement("figure"), i = new Image(), c = document.createElement("figcaption"), d = document.createElement("span");
    c.append(name, d); f.append(i, c); box.append(f); return { f, i, d, kind: m ? "" : "ours" };
  });
  const file = (d, kind, n) => `media/compare/${d.name}/${kind}${String(n).padStart(3, "0")}.webp`;
  let now = DRIVES[0], timer = 0, seen = false, held = matchMedia("(prefers-reduced-motion:reduce)").matches;

  function show() {
    const k = +at.value;
    $("versus-live").src = file(now, "q", now.live[k]);
    cells.forEach(({ f, i, d, kind }, m) => {
      const off = now.off[m][k], right = off < now.near;
      i.src = file(now, "m", now.maps[m][k]);
      f.className = right ? kind : `${kind} no`;
      d.textContent = off < 10 ? `${off.toFixed(1)} m away` : off < 1000 ? `${Math.round(off)} m away` : `${(off / 1000).toFixed(1)} km away`;
      i.alt = `Map photo chosen by ${METHOD[m]}, ${d.textContent}`;
    });
    if (k < now.live.length - 1) for (const src of [file(now, "q", now.live[k + 1]), ...now.maps.map((r) => file(now, "m", r[k + 1]))]) new Image().src = src;
  }
  const run = (on) => {
    clearInterval(timer); timer = 0;
    if (on) timer = setInterval(() => { at.value = (+at.value + 1) % now.live.length; show(); }, SECONDS * 1000);
    go.textContent = on ? "Pause" : "Play";
  };
  go.onclick = () => { held = !!timer; run(!held); };
  at.oninput = () => { held = true; run(false); show(); };
  choose($("versus-tabs"), DRIVES.map((d) => TEXT[d.name][0]), (n) => {
    now = DRIVES[n];
    at.value = now.live.findIndex((_, k) => new Set(now.off.map((r) => r[k] < now.near)).size > 1);          // the first photo on which the methods disagree
    if (seen) show();
    $("versus-over").textContent = `Photos answered within ${now.near} m of the car on this drive`;
    $("versus-bars").innerHTML = METHOD.map((name, m) => `<span class="${m ? "" : "us"}">${name}</span><i style="--k:${now.right[m] / 100}"><b>${now.right[m] < 1 ? now.right[m].toFixed(1) : Math.round(now.right[m])}%</b></i>`).join("");
    $("versus-says").textContent = TEXT[now.name][1];
    if (timer) run(true);
  });
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !seen) { seen = true; show(); }
    if (!held) run(e.isIntersecting);
  }, { threshold: .15 }).observe(box);

  const right = COMPARE.scores.map(([toronto, germany]) => (toronto + germany) / 2), order = METHOD.map((_, m) => m).sort((a, b) => (a && b ? right[b] - right[a] : a - b));
  const bar = (k, text, m) => `<p class="${m ? "" : "us"}"><i style="--k:${k}"></i>${text}</p>`;
  $("duel").innerHTML = "<span></span><h3>Right place found</h3><h3>Map for a 100 km route <small>smaller is better</small></h3>" + order.map((m) =>
    `<span class="${m ? "" : "us"}">${METHOD[m]}</span>${bar(right[m] / 100, `${right[m].toFixed(1)}%`, m)}${bar(MAP[m] / Math.max(...MAP), `${MAP[m].toFixed(1)} MB`, m)}`).join("");
}
