"use strict";
const $ = (id) => document.getElementById(id);

/* A row of buttons of which one is active. With a single item there is nothing to choose, so nothing is shown. */
function choose(box, names, pick) {
  const buttons = names.map((name, k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.append(...[name].flat());
    b.onclick = () => select(k);
    return b;
  });
  const select = (k) => { buttons.forEach((b, n) => b.setAttribute("aria-pressed", n === k)); pick(k); };
  if (names.length > 1) box.replaceChildren(...buttons);
  select(0);
}

/* Commands: 0 straight, 1 left, 2 right in the city demo, 0 follow the lane, 3 straight at a junction in the simulator. */
const ARROW = ["M24 38V11M15 20l9-9 9 9", "M31 38V24Q31 18 25 18H13M20 10l-8 8 8 8", "M17 38V24Q17 18 23 18H35M28 10l8 8-8 8", "M24 38V11M15 20l9-9 9 9"];
function sign(box, arrow, word, color) {
  box.style.setProperty("--c", color);
  box.querySelector("path").setAttribute("d", arrow);
  box.querySelector("b").textContent = word;
}

/* 1. A new image against the map image that was found for it. `pair` is the position in DATA.pairs. */
{
  const SCENES = [
    { name: "City at dusk", live: "New photo after sunset", map: "Map photo in daylight", place: "Phù Đổng Roundabout, Ho Chi Minh City" },
    { pair: 0, name: "Snow", live: "New photo in January", map: "Map photo in April", place: "Toronto, Boreas dataset" },
    { pair: 7, name: "Night street", live: "New photo at night", map: "Map photo in daylight", place: "Oxford, RobotCar dataset" },
    { pair: 9, name: "Dark road", live: "New photo at night", map: "Map photo in daylight", place: "Brisbane, Australia" },
    { pair: 5, name: "Countryside", live: "New photo with snow", map: "Map photo without snow", place: "Germany, 4Seasons dataset" },
  ];
  const box = $("wipe"), at = $("wipe-at"), facts = $("wipe-facts").querySelectorAll("dd");
  const pair = (s) => (s.pair === undefined ? CITY.cover : DATA.pairs[s.pair]);
  const move = () => box.style.setProperty("--at", at.value + "%");
  at.oninput = move;
  choose($("wipe-tabs"), SCENES.map((s) => {
    const thumb = document.createElement("span"), name = document.createElement("b");
    thumb.className = "half";
    thumb.append(...["live", "map"].map((k) => { const i = new Image(); i.src = pair(s)[k]; i.alt = ""; return i; }));
    name.textContent = s.name;
    return [thumb, name];
  }), (k) => {
    const s = SCENES[k], p = pair(s);
    const [live, map] = box.querySelectorAll("img"), [l, r] = box.querySelectorAll(".tag");
    live.src = p.live; live.alt = `${s.place}, ${s.live}`;
    map.src = p.map; map.alt = `${s.place}, ${s.map}`;
    l.textContent = s.live; r.textContent = s.map;
    facts[0].textContent = s.place;
    facts[2].textContent = `${p.error} m compared with ${s.pair === undefined ? "phone GPS" : "the true position"}`;
    at.value = 50; move();
  });
}

/* 2. City demo: choose a route, record it, drive it again. Everything shown was computed by drive.city_route. */
{
  const NAME = ["Go straight", "Turn left", "Turn right"], COLOR = ["#2f9e44", "#1f8fe0", "#e2482d"];
  const KB = 7.2, PACE = [60, 260];                         // kB per place; milliseconds per photo while recording and driving
  const go = $("city-go"), at = $("city-at"), steps = [...document.querySelectorAll("#steps button")], stages = document.querySelectorAll("[data-step]");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const map = L.map("map", { scrollWheelZoom: false, zoomSnap: 0.25 });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }).addTo(map);
  map.attributionControl.setPrefix("Leaflet");
  const drawn = L.layerGroup().addTo(map), dots = L.layerGroup().addTo(map);
  const pin = (color, size) => L.marker([0, 0], { interactive: false, icon: L.divIcon({ className: "", iconSize: [size, size], html: `<div class="pin" style="width:${size}px;height:${size}px;background:${color}"></div>` }) });
  const here = pin("#0f5bff", 22), gps = pin("#0b2f4a", 13);
  let r = CITY.routes[0], step = 0, timer = 0;

  const point = (s) => { const [x, y] = r.line[Math.max(0, Math.min(r.line.length - 1, s))]; return [y, x]; };
  const photo = (kind, n) => `media/city/${r.name}/${kind}${String(n).padStart(3, "0")}.webp`;
  const ready = (kind, n, size) => { for (let k = n; k < Math.min(n + 8, size); k++) new Image().src = photo(kind, k); };
  const count = () => (step === 1 ? r.places.length : r.true.length);

  function stop() { clearInterval(timer); timer = 0; label(); }
  function label() { go.textContent = step === 0 ? "Record this route" : timer ? "Pause" : +at.value >= count() - 1 ? (step === 1 ? "Drive it again" : "Replay") : step === 1 ? "Record" : "Drive"; }
  function play() {
    if (+at.value >= count() - 1) show(0);
    timer = setInterval(() => { show(+at.value + 1); if (+at.value >= count() - 1) stop(); }, PACE[step - 1]);
    label();
  }

  function streets() {                                      // all routes, the chosen one in the colours of its commands
    drawn.clearLayers();
    CITY.routes.forEach((v, k) => {
      const line = v.line.map(([x, y]) => [y, x]);
      if (v !== r) { if (step === 0) L.polyline(line, { color: "#5b83a6", weight: 6, opacity: 0.7 }).on("click", () => choice(k)).bindTooltip(v.title).addTo(drawn); return; }
      L.polyline(line, { color: "#fff", weight: 13 }).addTo(drawn);
      for (let a = 0, b; a < line.length; a = b) {
        for (b = a + 1; b < line.length && v.command[b] === v.command[a];) b++;
        L.polyline(line.slice(a, b + 1), { color: COLOR[v.command[a]], weight: step === 1 ? 3 : 7, opacity: step === 1 ? 0.45 : 1 }).addTo(drawn);
      }
    });
    const all = step === 0 ? CITY.routes.flatMap((v) => v.line) : r.line;
    map.fitBounds(L.latLngBounds(all.map(([x, y]) => [y, x])), { padding: [22, 22], animate: false });
  }

  function show(n) {
    at.value = n;
    if (step === 1) {
      const s = r.places[n], c = r.command[s];
      ready("m", n + 1, r.places.length);
      $("teach-photo").src = photo("m", n);
      sign($("teach-sign"), ARROW[c], NAME[c], COLOR[c]);
      $("teach-n").textContent = `${n + 1} of ${r.places.length}`;
      $("teach-kb").textContent = `${Math.round((n + 1) * KB)} kB`;
      $("teach-m").textContent = `${s} m`;
      while (dots.getLayers().length > n + 1) dots.removeLayer(dots.getLayers().at(-1));
      for (let k = dots.getLayers().length; k <= n; k++) L.circleMarker(point(r.places[k]), { radius: 5, weight: 1.5, color: "#fff", fillOpacity: 1, fillColor: COLOR[r.command[r.places[k]]], interactive: false }).addTo(dots);
    }
    if (step === 2) {
      const f = r.found[n], c = r.given[n], right = c === r.wanted[n], off = Math.abs(r.places[f] - r.true[n]);
      ready("q", n + 1, r.true.length); ready("m", f + 1, r.places.length);
      $("live-photo").src = photo("q", n);
      $("found-photo").src = photo("m", f);
      sign($("live-sign"), ARROW[c], NAME[c], COLOR[c]);
      $("verdict").className = right ? "verdict" : "verdict no";
      const b = document.createElement("b");
      b.textContent = right ? "Right command" : `Should be: ${NAME[r.wanted[n]].toLowerCase()}`;
      $("verdict").replaceChildren(b, `${off} m from GPS`);
      here.setLatLng(point(r.places[f])).addTo(map); gps.setLatLng(point(r.true[n])).addTo(map);
    }
    label();
  }

  function enter(k) {
    clearInterval(timer); timer = 0; step = k;
    steps.forEach((b, n) => (n === k ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
    stages.forEach((e) => (e.hidden = +e.dataset.step !== k));
    at.hidden = k === 0; $("map").parentElement.classList.toggle("live", k === 2); dots.clearLayers(); here.remove(); gps.remove();
    $("live-cap").textContent = `Second pass, ${r.light}`;
    streets();
    if (k) { at.max = count() - 1; show(0); if (!still) play(); } else label();
  }
  const buttons = CITY.routes.map((v, k) => {
    const b = document.createElement("button"), i = new Image(), t = document.createElement("span"), n = document.createElement("b"), m = document.createElement("em");
    b.type = "button"; i.src = `media/city/${v.name}/q${String(Math.round(v.true.length * 0.45)).padStart(3, "0")}.webp`; i.alt = "";
    n.textContent = v.title; m.textContent = `${v.line.length} m`;
    t.append(n, [...new Set(v.streets)].slice(0, 3).join(", "), document.createElement("br"), `Second pass ${v.light}`);
    b.append(i, t, m); b.onclick = () => choice(k); return b;
  });
  function choice(k) { r = CITY.routes[k]; buttons.forEach((b, n) => b.setAttribute("aria-pressed", n === k)); streets(); }

  $("routes").replaceChildren(...buttons);
  steps.forEach((b, k) => (b.onclick = () => enter(k)));
  go.onclick = () => { if (step === 0) enter(1); else if (timer) stop(); else if (step === 1 && +at.value >= count() - 1) enter(2); else play(); };
  at.oninput = () => { if (timer) stop(); show(+at.value); };
  choice(0); enter(0);
  new ResizeObserver(() => map.invalidateSize()).observe($("map"));

  $("city-table").replaceChildren(...CITY.routes.map((v) => {
    const row = document.createElement("tr"), q = v.result;
    [v.title, v.light, v.line.length, `${v.places.length} / ${v.true.length}`, q.within_25.toFixed(1), q.command_right.toFixed(1), `${q.turns_right} / ${q.turns}`].forEach((x, k) => {
      const e = document.createElement(k ? "td" : "th"); if (k === 1) e.className = "l"; e.textContent = x; row.append(e);
    });
    return row;
  }));
}

/* 3. Replay of the closed-loop drives. Add a drive with drive.page_data and a title here. */
{
  const TITLE = { route0_cloudy_locjepa: "Route 1, heavy cloud" };
  const NAME = ["Follow the lane", "Turn left", "Turn right", "Go straight"];
  const COLOR = ["#aab4b9", "#28aaff", "#ff5a3c", "#50dc50"];
  const LANE = "M24 38V29M24 24V20M24 38M17 18l7-8 7 8";
  const DEEP = ["", "#1f8fe0", "#e2482d", "#2f9e44"];
  const RATE = 20;                                          // frames per second of the videos made by drive.show
  const film = $("film"), seek = $("seek"), play = $("play"), plan = $("plan");
  const cam = $("cam").getContext("2d"), ref = $("ref").getContext("2d");
  let d, dots;

  const node = (tag, set) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in set) e.setAttribute(k, set[k]); return e; };
  const at = (s) => d.line[Math.max(0, Math.min(d.line.length - 1, Math.round(s / d.step)))];
  const path = (a, b) => "M" + d.line.slice(a, b).join("L");
  const frame = () => Math.min(d.true.length - 1, Math.round(film.currentTime * RATE));
  const go = (k) => { film.currentTime = (k + 0.5) / RATE; show(k); };

  function picture() {                                      // the video holds camera, map image and plan side by side
    if (film.readyState < 2) return;
    const u = film.videoWidth / 1440, bar = 40, strip = 28;
    cam.drawImage(film, 0, bar * u, 960 * u, 500 * u, 0, 0, 853, 444);
    ref.drawImage(film, 960 * u, strip * u, 480 * u, (270 - strip) * u, 0, 0, 427, 215);
  }
  function show(k) {
    const c = d.command[k], error = Math.abs(d.estimate[k] - d.true[k]);
    sign($("sign"), c ? ARROW[c] : LANE, NAME[c], c ? DEEP[c] : "#5d7486");
    [d.estimate[k], d.true[k]].forEach((s, n) => { const [x, y] = at(s); dots[n].setAttribute("cx", x); dots[n].setAttribute("cy", y); });
    $("read").textContent = `${Math.round(d.true[k])} m, error ${error.toFixed(1)} m`;
    seek.value = k;
    seek.setAttribute("aria-valuetext", `${Math.round(d.true[k])} metres, ${NAME[c]}`);
  }
  function loop() { show(frame()); picture(); if (!film.paused && !film.ended) requestAnimationFrame(loop); }

  function load(n) {
    d = DATA.drives[n];
    const last = d.true.length - 1, r = d.result;
    film.poster = "";
    film.src = `media/drives/${d.name}.mp4`;
    seek.max = last;

    const xs = d.line.map((p) => p[0]), ys = d.line.map((p) => p[1]), pad = 24;
    const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad;
    plan.setAttribute("viewBox", [x, y, Math.max(...xs) + pad - x, Math.max(...ys) + pad - y].join(" "));
    dots = [node("circle", { r: 8, fill: "#ffd23c" }), node("circle", { r: 13, fill: "none", stroke: "#fff", "stroke-width": 4 })];
    plan.replaceChildren(node("path", { class: "r", d: path(0) }),
      ...d.junctions.map((j) => node("path", { class: "j", stroke: COLOR[j.command], d: path(Math.floor(j.entry / d.step), Math.ceil(j.leave / d.step) + 1) })), ...dots);

    const blocks = [];
    for (let a = 0, b; a <= last; a = b) {
      for (b = a + 1; b <= last && d.command[b] === d.command[a];) b++;
      const i = document.createElement("i");
      i.style.cssText = `left:${100 * a / (last + 1)}%;width:${100 * (b - a) / (last + 1)}%;background:${COLOR[d.command[a]]}`;
      blocks.push(i);
    }
    $("track").replaceChildren(...blocks);

    const failed = new Set(r.failures.map((f) => f.junction));
    $("jump").replaceChildren(...d.junctions.map((j, k) => {
      const b = document.createElement("button"), icon = node("svg", { viewBox: "0 0 48 48", "aria-hidden": "true" }), bad = failed.has(k);
      b.type = "button";
      b.className = bad ? "bad" : "";
      b.style.setProperty("--c", bad ? "#a51b0b" : COLOR[j.command]);
      icon.append(node("path", { d: ARROW[j.command] }));
      b.append(icon, bad ? `${k + 1} left the route` : `${k + 1}`);
      b.setAttribute("aria-label", `Junction ${k + 1}, ${NAME[j.command]}${bad ? ", the car left the route" : ""}`);
      b.onclick = () => go(d.true.findIndex((s) => s >= j.entry - 15));
      return b;
    }));

    const stats = [["Junctions passed", `${r.passed} of ${r.junctions}`], ["Time with the right command", `${r.command_right.toFixed(1)}%`],
      ["Median position error", `${r.error_median.toFixed(1)} m`], ["Collisions", r.collisions]];
    $("stats").replaceChildren(...stats.map(([k, v]) => {
      const box = document.createElement("div"), a = document.createElement("dt"), b = document.createElement("dd");
      a.textContent = k; b.textContent = v; box.append(a, b); return box;
    }));
    go(d.true.findIndex((s) => s >= d.junctions[0].entry - 12));     // open at the first turn, not on an empty road
  }

  film.onloadeddata = film.onseeked = () => { picture(); show(frame()); };
  film.onplay = () => { play.textContent = "Pause"; loop(); };
  film.onpause = film.onended = () => { play.textContent = "Play"; };
  play.onclick = () => (film.paused ? film.play() : film.pause());
  seek.oninput = () => go(+seek.value);
  choose($("drive-tabs"), DATA.drives.map((v) => TITLE[v.name] ?? v.name), load);
}

/* 4. Night strips: single image against sequence. */
{
  const NEAR = 25, off = (e) => (e >= 1000 ? `${(e / 1000).toFixed(1)} km off` : `${Math.round(e)} m off`);
  const cell = (src, text, kind, alt) => {
    const f = document.createElement("figure"), i = new Image(), s = document.createElement("span");
    i.src = src; i.alt = alt; i.loading = "lazy"; s.textContent = text; f.className = kind; f.append(i, s); return f;
  };
  const head = (text) => Object.assign(document.createElement("b"), { textContent: text });
  choose($("night-tabs"), DATA.nights.map((n) => n.dataset), (k) => {
    const n = DATA.nights[k];
    const row = (title, items) => [head(title), ...items.map((v) => cell(v.image, off(v.error), v.error < NEAR ? "ok" : "no", `Map image, ${off(v.error)}`))];
    $("strip").replaceChildren(head("Live image"), ...n.live.map((src, i) => cell(src, `${Math.round(n.time[i])} s`, "", `Live image at ${Math.round(n.time[i])} s`)),
      ...row("Best match for one image", n.single), ...row("With the sequence", n.seq));
  });
}

/* 5. Map memory. The side of a square is the root of its size, so its area is to scale. */
{
  const SIZE = [["Localization JEPA", 7.2, 92.28, 88.71], ["MegaLoc", 33.79, 86.16, 78.03], ["BoQ", 49.15, 88.44, 84.27], ["MegaLoc + LightGlue", 566.28, 93.11, 89.11]];
  $("squares").innerHTML = SIZE.map(([name, kb, boreas, four], k) =>
    `<div class="${k === 0 ? "us" : k === 3 ? "big" : ""}"><i style="--k:${Math.sqrt(kb).toFixed(2)}"></i><b>${kb.toFixed(1)} kB</b><p><strong>${name}</strong>Boreas ${boreas.toFixed(1)}%<br>4Seasons ${four.toFixed(1)}%</p></div>`).join("");
}

/* 6. Videos. Add a clip by adding a line and media/NAME.mp4 with media/NAME.jpg. */
{
  const CLIPS = [
    ["boreas", "Toronto in winter", "Boreas dataset", "Snow lies at the roadside and water covers the lens, while the map was recorded in April"],
    ["brisbane", "Brisbane at dusk", "Brisbane dataset", "The car drives at dusk with a daytime map, and this clip adds a motion filter that the scores below do not use"],
    ["hcmc_1", "Ton Duc Thang", "Ho Chi Minh City", "Without any tuning on this city, 97% of the phone images are placed within 5 m; this demonstration compares two drives of the same day and phone against a 3D reconstruction from the same images, so it is not a benchmark"],
    ["hcmc_2", "Le Thi Rieng", "Ho Chi Minh City", "On this harder street 81% of the images are placed within 5 m and some places are wrong; this demonstration compares two drives of the same day and phone against a 3D reconstruction from the same images, so it is not a benchmark"],
    ["hugsim", "Rebuilt scenes", "HUGSIM", "A virtual camera weaves up to 1.5 m to either side through 29 real drives rebuilt as 3D scenes, and all 4,291 images were placed within 5 m in this easy test, where map and test share the same light and parked cars"],
  ];
  const video = $("clip");
  let first = true;
  choose($("clip-list"), CLIPS.map(([file, title, place]) => {
    const i = new Image(), s = document.createElement("span"), p = document.createElement("small");
    i.src = `media/${file}.jpg`; i.alt = ""; i.loading = "lazy"; p.textContent = place; s.append(title, p);
    return [i, s];
  }), (k) => {
    const [file, title, place, text] = CLIPS[k];
    video.poster = `media/${file}.jpg`; video.src = `media/${file}.mp4`;
    $("clip-text").replaceChildren(Object.assign(document.createElement("b"), { textContent: `${title}, ${place}` }), text);
    if (!first) video.play().catch(() => {});
    first = false;
  });
}
