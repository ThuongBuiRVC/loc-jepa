"use strict";
/* Feature grids and matching cost in the drawing of the method. Data: method.js, built by drive.method_page. */
{
  const D = METHOD_DATA, SIDE = 12, CELL = 9;
  for (const [id, cells] of [["grid-map", D.map], ["grid-live", D.live]])
    $(id).innerHTML = cells.map((c, k) => `<rect x="${(k % SIDE) * CELL}" y="${Math.floor(k / SIDE) * CELL}" width="${CELL + .3}" height="${CELL + .3}" fill="${c}"/>`).join("");
  const X = [747, 923], Y = [254, 352], lo = Math.min(...D.cost), hi = Math.max(...D.cost), span = D.at[D.at.length - 1] - D.at[0];
  const x = (s) => X[0] + (s - D.at[0]) / span * (X[1] - X[0]), y = (c) => Y[1] - (c - lo) / (hi - lo) * (Y[1] - Y[0]), low = D.cost.indexOf(lo);
  $("cost").innerHTML = `<path d="M${D.at.map((s, k) => `${x(s).toFixed(1)} ${y(D.cost[k]).toFixed(1)}`).join("L")}"/><circle cx="${x(D.at[low])}" cy="${y(lo)}" r="6"/><text class="left" x="${x(D.at[low]) + 12}" y="${y(lo) + 4}"><tspan>best match</tspan></text>`;
}
