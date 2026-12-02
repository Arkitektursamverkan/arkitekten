import { describe, expect, it } from "vitest";
import {
  flyttaISkiss,
  läggTillKoppling,
  läggTillObjekt,
  nySkiss,
  ändraObjekt,
  type Systemskiss,
} from "@/core/systemskiss";
import { rakFlytt } from "./rata";
import { skissGeometri } from "./skiss-svg";

/** Två rutor bredvid varandra, kopplade – den högra är högre, som när texten har fått rutan att växa. */
function par(): { skiss: Systemskiss; a: string; b: string } {
  let skiss = nySkiss("Prov");
  const a = läggTillObjekt(skiss, "tjanst", 100, 100);
  const b = läggTillObjekt(a.skiss, "tjanst", 500, 100);
  skiss = läggTillKoppling(b.skiss, a.id, b.id).skiss;
  // 94 mot 64: mitten ligger 15 lägre, mitt emellan två av rutnätets lägen.
  skiss = ändraObjekt(skiss, b.id, { h: 94 });
  return { skiss, a: a.id, b: b.id };
}

const ändar = (s: Systemskiss) => {
  const p = skissGeometri(s).kopplingar[0].punkter;
  return { start: p[0], slut: p[p.length - 1], punkter: p };
};

describe("Skift + drag rätar upp kopplingen", () => {
  it("REGRESSION: på rutnätet går kopplingen mellan två olika höga rutor inte att få rak", () => {
    // Den högra rutans mitt hamnar mellan rutnätets lägen – hur man än drar
    // den vanliga vägen blir det en knäck kvar.
    const { skiss, b } = par();
    const sneda = [-30, -20, -10, 0, 10].map((dy) => {
      const { start, slut } = ändar(flyttaISkiss(skiss, new Set([b]), 0, dy));
      return Math.abs(start.y - slut.y);
    });
    expect(Math.min(...sneda)).toBeGreaterThan(0.5);
  });

  it("med Skift fäster rutan där kopplingen blir rak", () => {
    const { skiss, b } = par();
    const ids = new Set([b]);
    const rak = rakFlytt(skiss, ids, 3, 4);
    const { start, slut, punkter } = ändar(flyttaISkiss(skiss, ids, rak.dx, rak.dy, true));
    expect(Math.abs(start.y - slut.y)).toBeLessThanOrEqual(0.5);
    expect(punkter).toHaveLength(2);
  });

  it("det är den rörliga rutan som flyttar – också när den är kopplingens början", () => {
    const { skiss, a } = par();
    const ids = new Set([a]);
    const rak = rakFlytt(skiss, ids, 0, 6);
    const flyttad = flyttaISkiss(skiss, ids, rak.dx, rak.dy, true);
    const { start, slut } = ändar(flyttad);
    expect(Math.abs(start.y - slut.y)).toBeLessThanOrEqual(0.5);
  });

  it("långt från det raka läget följer rutan draget och rutnätet", () => {
    const { skiss, b } = par();
    const rak = rakFlytt(skiss, new Set([b]), 0, 200);
    expect(rak).toEqual({ dx: 0, dy: 200 });
  });

  it("en lodrät koppling rätas i sidled", () => {
    let skiss = nySkiss("Prov");
    const a = läggTillObjekt(skiss, "tjanst", 100, 100);
    const b = läggTillObjekt(a.skiss, "tjanst", 100, 500);
    skiss = läggTillKoppling(b.skiss, a.id, b.id).skiss;
    skiss = ändraObjekt(skiss, b.id, { b: 215 });
    const ids = new Set([b.id]);
    const rak = rakFlytt(skiss, ids, 4, 0);
    const { start, slut } = ändar(flyttaISkiss(skiss, ids, rak.dx, rak.dy, true));
    expect(Math.abs(start.x - slut.x)).toBeLessThanOrEqual(0.5);
  });
});
