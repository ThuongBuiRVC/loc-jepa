"use strict";
/* Four methods on the same photos. Data: compare.js, built by drive.compare_page. */
{
  const METHOD = ["Localization JEPA", "BoQ", "MegaLoc", "MegaLoc + LightGlue"], SECONDS = 2.2;
  const TEXT = {
    germany: ["Country road in Germany", "On this road Localization JEPA is right for 93 of 100 photos, while the next best method is right for 83"],
    toronto: ["Winter in Toronto", "Localization JEPA is as accurate as MegaLoc + LightGlue here, and its map needs 79 times less storage"],
    brisbane: ["Night in Brisbane", "On this night drive BoQ is clearly better, and dark roads remain the weak point of Localization JEPA"],
  };
  const at = $("versus-at"), go = $("versus-go"), box = $("versus");
  const cells = METHOD.map((name, m) => {
    const f = document.createElement("figure"), i = new Image(), c = document.createElement("figcaption"), d = document.createElement("span");
    c.append(name, d); f.append(i, c); box.append(f); return { f, i, d, kind: m ? "" : "ours" };
  });
  const file = (d, kind, n) => `media/compare/${d.name}/${kind}${String(n).padStart(3, "0")}.webp`;
  let now = COMPARE[0], timer = 0, seen = false, held = matchMedia("(prefers-reduced-motion:reduce)").matches;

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
  choose($("versus-tabs"), COMPARE.map((d) => TEXT[d.name][0]), (n) => {
    now = COMPARE[n];
    at.value = now.live.findIndex((_, k) => new Set(now.off.map((r) => r[k] < now.near)).size > 1);          // the first photo on which the methods disagree
    if (seen) show();
    $("versus-over").textContent = `Answers within ${now.near} m of the car, over all ${now.photos.toLocaleString("en")} photos of this drive`;
    $("versus-bars").innerHTML = METHOD.map((name, m) => `<span class="${m ? "" : "us"}">${name}</span><i style="--k:${now.right[m]}">${Math.round(now.right[m])}%</i>`).join("");
    $("versus-says").textContent = TEXT[now.name][1];
    if (timer) run(true);
  });
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !seen) { seen = true; show(); }
    if (!held) run(e.isIntersecting);
  }, { threshold: .15 }).observe(box);
}
