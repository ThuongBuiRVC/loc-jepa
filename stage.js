"use strict";
/* Feature grids and five of the compared photos in the drawing of the method. Data: method.js, built by drive.method_page. */
{
  const D = METHOD_DATA, SIDE = 12, CELL = 9;
  for (const [id, cells] of [["grid-map", D.map], ["grid-live", D.live]])
    $(id).innerHTML = cells.map((c, k) => `<rect x="${(k % SIDE) * CELL}" y="${Math.floor(k / SIDE) * CELL}" width="${CELL + .3}" height="${CELL + .3}" fill="${c}"/>`).join("");
  const best = D.cost.indexOf(Math.min(...D.cost)), WIDE = 118;                    // a bar as long as WIDE would be a difference of 1
  $("rows").innerHTML = D.cost.map((c, k) => {
    const y = 202 + k * 55, on = k === best;
    return `<svg x="706" y="${y}" width="80" height="48" viewBox="0 0 480 288"><image href="media/method/route${k}.webp" width="480" height="288"/></svg>${on ? `<rect class="ring" x="706" y="${y}" width="80" height="48"/>` : ""}<rect class="${on ? "best" : "rest"}" x="798" y="${y + 13}" width="${(c * WIDE).toFixed(1)}" height="22"/>`;
  }).join("");
}
