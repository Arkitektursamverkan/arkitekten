/**
 * RÄTA UPP MEDAN MAN DRAR (Skift + drag).
 *
 * Rutnätet (`SKISS_RUTNÄT`) står i vägen för raka kopplingar: porten sitter en
 * andel in på rutans sida, och rutans ritade höjd växer med texten, så två
 * rutor på samma rutnätsrad får sällan sina portar mitt för varandra. Med
 * Skift nedtryckt släpper draget rutnätet och fäster i stället där en koppling
 * till något som står STILL blir rak – den som ligger närmast det läge man
 * drar till, i höjdled och sidled var för sig.
 *
 * Geometrin är ritarens (`skissGeometri`) och sidorna edge-routerns
 * (`pickEdgeSides`) – ingen egen regel för var en port sitter (invariant 1).
 */

import { flyttaISkiss, type Systemskiss } from "@/core/systemskiss";
import { pickEdgeSides } from "@/tools/flowchart/layout/edge-router";
import { skissGeometri } from "./skiss-svg";

/** Så långt från det raka läget draget får vara för att fästa (skissens enheter). */
export const RÄTA_FÅNG = 30;

const VÅGRÄT = new Set(["left", "right"]);

/**
 * Hur långt det flyttade ska justeras för att närmaste koppling ska bli rak:
 * `dy` för en vågrät koppling, `dx` för en lodrät. 0 = inget inom fånget.
 * Räknas på det som VISAS – portarna fördelas efter kopplingarna i bilden.
 */
export function rakJustering(visad: Systemskiss, ids: ReadonlySet<string>): { dx: number; dy: number } {
  const g = skissGeometri(visad);
  let dx = 0;
  let dy = 0;
  let bästX = RÄTA_FÅNG + 1;
  let bästY = RÄTA_FÅNG + 1;
  for (const l of g.kopplingar) {
    const { från, till } = l.koppling;
    if (ids.has(från) === ids.has(till)) continue; // båda rör sig, eller ingen
    const a = g.objekt.get(från)?.ruta;
    const b = g.objekt.get(till)?.ruta;
    if (!a || !b || l.punkter.length < 2) continue;
    const [sa, sb] = pickEdgeSides(a, b);
    if (sa === sb || VÅGRÄT.has(sa) !== VÅGRÄT.has(sb)) continue; // ett L ska förbli ett L
    const start = l.punkter[0];
    const slut = l.punkter[l.punkter.length - 1];
    // Från den rörliga änden till den som står still.
    const tecken = ids.has(från) ? 1 : -1;
    if (VÅGRÄT.has(sa)) {
      const d = tecken * (slut.y - start.y);
      if (Math.abs(d) < bästY) {
        bästY = Math.abs(d);
        dy = d;
      }
    } else {
      const d = tecken * (slut.x - start.x);
      if (Math.abs(d) < bästX) {
        bästX = Math.abs(d);
        dx = d;
      }
    }
  }
  return { dx, dy };
}

/**
 * Flytten (dx, dy) med Skift: utan rutnät, och fäst där närmaste koppling
 * blir rak. En axel utan koppling inom fånget behåller rutnätet. `visad` är
 * den filtrerade skissen NÄR DRAGET BÖRJADE; svaret är flytten att göra i
 * hela skissen med `flyttaISkiss(…, fritt = true)`.
 */
export function rakFlytt(visad: Systemskiss, ids: ReadonlySet<string>, dx: number, dy: number): { dx: number; dy: number } {
  const fäst = flyttaISkiss(visad, ids, dx, dy);
  const någon = [...visad.objekt, ...visad.zoner].find((v) => ids.has(v.id));
  const efter = [...fäst.objekt, ...fäst.zoner].find((v) => ids.has(v.id));
  if (!någon || !efter) return { dx, dy };
  // Utgå från rutnätets läge, så att en axel utan rak koppling står kvar där.
  let x = efter.x - någon.x;
  let y = efter.y - någon.y;
  // Portarna kan byta plats när rutan flyttas; ett par varv räcker.
  for (let varv = 0; varv < 3; varv++) {
    const j = rakJustering(flyttaISkiss(visad, ids, x, y, true), ids);
    if (Math.abs(j.dx) < 0.5 && Math.abs(j.dy) < 0.5) break;
    x += j.dx;
    y += j.dy;
  }
  return { dx: x, dy: y };
}
