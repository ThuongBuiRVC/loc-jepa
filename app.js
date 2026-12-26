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

/* 1. A new image against the map image that was found for it. The number of a dataset scene is its position in DATA.pairs. */
{
  const all = [...DATA.pairs, ...BENCH.scenes];
  const of = (k, name, when, map) => ({ ...all[k], name, when, map_when: map });
  const city = CITY.scenes.map((s) => ({ ...s, ...(s.light === "daytime" ? { when: "in different traffic", map_when: "on another drive" } : { when: s.light, map_when: "in daylight" }) }));
  const DAY = "in daylight", APRIL = "in April", DRY = "without snow", OTHER = "on another day";
  const GROUPS = [
    { title: "Ho Chi Minh City", small: "Real streets", place: "Ho Chi Minh City", scenes: city },
    { title: "Oxford", small: "RobotCar benchmark", place: "Oxford, England", scenes: [of(7, "Walled street", "at night", DAY), of(12, "Roundabout", "at night", DAY), of(8, "Parked cars", "at night", DAY),
      of(13, "Side street", "at night", DAY), of(14, "Traffic", "at night", DAY), of(6, "Old town", "at night", DAY)] },
    { title: "Toronto", small: "Boreas benchmark", place: "Toronto, Canada", scenes: [of(0, "Suburb", "under snow", APRIL), of(15, "Rain", "in the rain", APRIL), of(2, "Snowfall", "in falling snow", APRIL),
      of(16, "Rain on the lens", "through raindrops", APRIL), of(1, "Wet lens", "through a wet lens", APRIL), of(17, "Dark clouds", "under dark clouds", APRIL)] },
    { title: "Germany", small: "4Seasons benchmark", place: "Germany", scenes: [of(5, "Countryside", "with snow on the fields", DRY), of(3, "City street", "with snow at the roadside", DRY), of(4, "Icy street", "with snow on the ground", DRY),
      of(18, "Office park", "after the snow", "in the snow"), of(19, "Village", OTHER, "earlier"), of(20, "Bridge", OTHER, "earlier")] },
    { title: "Brisbane", small: "Brisbane benchmark", place: "Brisbane, Australia", scenes: [of(21, "Sunset", "at sunset", DAY), of(9, "Street lights", "at night", DAY), of(22, "Low sun", "against the low sun", DAY),
      of(10, "Headlights", "at night", DAY), of(23, "Sunrise", "at sunrise", DAY), of(11, "Almost black", "in the dark", DAY)] },
  ];
  const box = $("wipe"), at = $("wipe-at"), [place, title, text] = $("wipe-told").children;
  const move = () => box.style.setProperty("--at", at.value + "%");
  at.oninput = move;
  const show = (s, where) => {
    const [live, map] = box.querySelectorAll("img");
    live.src = s.live; live.alt = `${where}, ${s.when}`;
    map.src = s.map; map.alt = `${where}, map photo`;
    place.textContent = where;
    title.textContent = `The car recognizes this place ${s.when}`;
    text.textContent = `It took the photo on the left and found the same place in a map recorded ${s.map_when}, ${s.title ? `about ${s.error} m from its phone GPS position` : `${s.error} m from its true position`}`;
    at.value = 50; move();
  };
  const button = (s) => {
    const thumb = document.createElement("span"), name = document.createElement("b");
    thumb.className = "half";
    thumb.append(...["live", "map"].map((k) => { const i = new Image(); i.src = s[k].replace(".jpg", "_s.jpg"); i.alt = ""; return i; }));
    name.textContent = s.name;
    return [thumb, name];
  };
  choose($("wipe-groups"), GROUPS.map(({ title, small }) => {
    const n = document.createElement("small");
    n.textContent = small;
    return [title, n];
  }), (g) => {
    const { scenes, place } = GROUPS[g];
    choose($("wipe-tabs"), scenes.map(button), (k) => show(scenes[k], place));
    $("wipe-tabs").scrollLeft = 0;
  });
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
