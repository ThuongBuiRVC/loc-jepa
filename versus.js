"use strict";
/* Place recognition methods on the same photos, then the size of their maps. Data: compare.js, built by drive.compare_page. */
{
  const METHOD = ["Localization JEPA", "NetVLAD", "CosPlace", "EigenPlaces", "SALAD", "BoQ", "MegaLoc"], SECONDS = 2.2;
  const PLACE = [7200, 16384, 8192, 8192, 33792, 49152, 33792], PLACES = 3086, DRIVES = COMPARE.drives;           // bytes of one place, places in the Boreas map
  const TEXT = {
    germany: ["Country road in Germany", "On 4Seasons Localization JEPA is the most accurate of the seven", "4Seasons", 1],
    toronto: ["Winter in Toronto", "On Boreas Localization JEPA is the most accurate of the seven", "Boreas", 0],
    oxford: ["Night in Oxford", "On Oxford SALAD is the most accurate of the seven", "Oxford", 2],
    brisbane: ["Night in Brisbane", "On Brisbane BoQ is the most accurate of the seven", "Brisbane", 3],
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
    $("versus-over").textContent = `Right place within ${now.near}\u00a0m on the ${TEXT[now.name][2]} benchmark`;
    $("versus-bars").innerHTML = METHOD.map((name, m) => [name, m, COMPARE.scores[m][TEXT[now.name][3]]]).map(([name, m, v]) => `<span class="${m ? "" : "us"}">${name}</span><i style="--k:${v / 100}"><b>${v.toFixed(1)}%</b></i>`).join("");
    $("versus-says").textContent = TEXT[now.name][1];
    if (timer) run(true);
  });
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !seen) { seen = true; show(); }
    if (!held) run(e.isIntersecting);
  }, { threshold: .15 }).observe(box);

  const most = Math.max(...PLACE), order = METHOD.map((_, m) => m).sort((a, b) => PLACE[a] - PLACE[b]);
  $("duel").innerHTML = order.map((m) => `<span class="${m ? "" : "us"}">${METHOD[m]}</span><p class="${m ? "" : "us"}"><i style="--k:${PLACE[m] / most}"></i>${Math.round(PLACE[m] * PLACES / 1e6)} MB <small>${COMPARE.scores[m][0].toFixed(1)}% right</small></p>`).join("");
}
