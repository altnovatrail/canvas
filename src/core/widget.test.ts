import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { TapVector } from "@altnovatrail/spec/formatv0";
import toHost from "@altnovatrail/spec/widget-protocol/schemas/to-host.schema.json" with {
  type: "json",
};
import toWidget from "@altnovatrail/spec/widget-protocol/schemas/to-widget.schema.json" with {
  type: "json",
};
import { describe, expect, test } from "vitest";
import {
  callable,
  crossOn,
  fitsVersion,
  HOST_PROTOCOL,
  hopOver,
  type InitParams,
  innermost,
  joinedRuns,
  landTap,
  onAnyPart,
  type PaperPart,
  panelHeight,
  partsOnPaper,
  partTapped,
  READY_WITHIN,
  sendable,
  speaks,
  TAP_TARGET,
  takesLearnerMoves,
  takesTextLanguage,
  tapTarget,
  viewable,
  type WidgetPart,
  WidgetSession,
} from "./widget.js";

const BUNDLE = { protocol: "1.3", kind: "cards", kind_version: "1.0" };
const PARAMS: InitParams = {
  segment: { scenes: { key: {} }, steps: [{ scene: "key", moves: [] }] },
  mode: "child",
  seed: "7",
  language: "en",
  theme: "light",
  reduced_motion: false,
};
const PART: WidgetPart = {
  id: "A",
  label: "Card A",
  box: { x: 10, y: 20, width: 100, height: 140 },
  changed: 0,
};

function ready(session: WidgetSession, version = 0, parts: readonly WidgetPart[] = [PART]) {
  const id = (session.init as { id: number }).id;
  return session.receive({
    jsonrpc: "2.0",
    id,
    result: {
      protocol: "1.3",
      kind: "cards",
      kind_version: "1.0",
      version,
      parts,
      size: { ratio: 2 },
    },
  });
}

const state = (version: number) => ({
  jsonrpc: "2.0",
  method: "state",
  params: { version, state: { chosen: "A" }, event: { by: "learner", move: { choose: "A" } } },
});

describe("the host's session", () => {
  test("speaks the version of the protocol's schemas it reads", () => {
    const version = `${HOST_PROTOCOL.major}.${HOST_PROTOCOL.minor}`;
    for (const schema of [toWidget, toHost]) {
      expect(schema.$id).toContain(`/widget-protocol/${version}/`);
    }
  });

  test("speaks 1.0 to 1.6, and no other version", () => {
    for (const v of ["1.0", "1.1", "1.2", "1.3", "1.4", "1.5", "1.6"]) expect(speaks(v)).toBe(true);
    for (const v of ["1.7", "2.0", "0.9", "1", "01.0", 1.5, undefined])
      expect(speaks(v)).toBe(false);
    expect(() => new WidgetSession({ ...BUNDLE, protocol: "1.7" }, PARAMS)).toThrow();
    expect(READY_WITHIN).toBeGreaterThanOrEqual(5000);
  });

  test("sends init in the bundle's version, with every param", () => {
    const session = new WidgetSession({ ...BUNDLE, protocol: "1.0" }, PARAMS);
    expect(session.init).toEqual({
      jsonrpc: "2.0",
      id: 1,
      method: "init",
      params: { protocol: "1.0", ...PARAMS },
    });
    expect(session.status).toBe("loading");
    expect(session.version).toBe(0);
  });

  test("sends a step that hides parts to a bundle of 1.3 alone, as it is given", () => {
    const hiding: InitParams = {
      ...PARAMS,
      segment: {
        scenes: { key: {} },
        steps: [
          { scene: "key", moves: [] },
          { scene: "key", moves: [], hidden: ["B"] },
        ],
      },
    };
    const session = new WidgetSession(BUNDLE, hiding);
    expect(session.init).toEqual({
      jsonrpc: "2.0",
      id: 1,
      method: "init",
      params: { protocol: "1.3", ...hiding },
    });
    expect(sendable(session.init)).toBe(true);
    for (const v of ["1.0", "1.1", "1.2"]) {
      expect(fitsVersion(v, hiding)).toBe(false);
      expect(fitsVersion(v, PARAMS)).toBe(true);
      expect(() => new WidgetSession({ ...BUNDLE, protocol: v }, hiding)).toThrow();
    }
    expect(fitsVersion("1.2", { ...PARAMS, segment: undefined, scene: {} })).toBe(true);
    // The schema of 1.3 still bounds what a step hides.
    const empty = {
      ...PARAMS,
      segment: { scenes: { key: {} }, steps: [{ scene: "key", moves: [], hidden: [] }] },
    };
    expect(sendable(new WidgetSession(BUNDLE, empty).init)).toBe(false);
  });

  test("tells whether the learner makes moves to a bundle of 1.4 alone", () => {
    const moves: InitParams = { ...PARAMS, learner_moves: false };
    const session = new WidgetSession({ ...BUNDLE, protocol: "1.4" }, moves);
    expect(session.init).toEqual({
      jsonrpc: "2.0",
      id: 1,
      method: "init",
      params: { protocol: "1.4", ...moves },
    });
    expect(sendable(session.init)).toBe(true);
    expect(takesLearnerMoves("1.4")).toBe(true);
    expect(fitsVersion("1.4", moves)).toBe(true);
    for (const v of ["1.0", "1.2", "1.3"]) {
      expect(takesLearnerMoves(v)).toBe(false);
      expect(fitsVersion(v, moves)).toBe(false);
      expect(() => new WidgetSession({ ...BUNDLE, protocol: v }, moves)).toThrow();
    }
  });

  test("tells the text language to a bundle of 1.5 alone", () => {
    const text: InitParams = { ...PARAMS, text_language: "ru" };
    const session = new WidgetSession({ ...BUNDLE, protocol: "1.5" }, text);
    expect(session.init).toEqual({
      jsonrpc: "2.0",
      id: 1,
      method: "init",
      params: { protocol: "1.5", ...text },
    });
    expect(sendable(session.init)).toBe(true);
    expect(takesTextLanguage("1.5")).toBe(true);
    expect(fitsVersion("1.5", text)).toBe(true);
    for (const v of ["1.0", "1.3", "1.4"]) {
      expect(takesTextLanguage(v)).toBe(false);
      expect(fitsVersion(v, text)).toBe(false);
      expect(() => new WidgetSession({ ...BUNDLE, protocol: v }, text)).toThrow();
    }
  });

  test("is ready at a ready that matches the bundle and the version, its parts and size given", () => {
    const session = new WidgetSession(BUNDLE, PARAMS);
    expect(ready(session)).toEqual([{ kind: "ready", parts: [PART], size: { ratio: 2 } }]);
    expect(session.status).toBe("ready");
  });

  test("goes on from a resumed version, and fails a ready of another", () => {
    const resume = { state: {}, version: 4 };
    const session = new WidgetSession(BUNDLE, { ...PARAMS, resume });
    expect(session.version).toBe(4);
    expect(ready(session, 4)[0]?.kind).toBe("ready");
    const other = new WidgetSession(BUNDLE, { ...PARAMS, resume });
    expect(ready(other, 0)).toEqual([{ kind: "fail", code: "refused" }]);
  });

  test("fails a ready of another kind or protocol, or with a part changed after it", () => {
    for (const result of [
      { protocol: "1.1", kind: "cards", kind_version: "1.0" },
      { protocol: "1.3", kind: "cells", kind_version: "1.0" },
      { protocol: "1.3", kind: "cards", kind_version: "2.0" },
    ]) {
      const session = new WidgetSession(BUNDLE, PARAMS);
      const effects = session.receive({
        jsonrpc: "2.0",
        id: 1,
        result: { ...result, version: 0, parts: [], size: { ratio: 1 } },
      });
      expect(effects).toEqual([{ kind: "fail", code: "refused" }]);
    }
    const late = new WidgetSession(BUNDLE, PARAMS);
    expect(ready(late, 0, [{ ...PART, changed: 1 }])[0]?.kind).toBe("fail");
    const twice = new WidgetSession(BUNDLE, PARAMS);
    expect(ready(twice, 0, [PART, PART])[0]?.kind).toBe("fail");
  });

  test("fails a message the schemas refuse, one before ready, and an answer to nothing", () => {
    for (const message of [
      "{}",
      { jsonrpc: "2.0" },
      { jsonrpc: "2.0", id: 1, result: { protocol: "1.2" } },
      { jsonrpc: "2.0", method: "connect" },
    ]) {
      const session = new WidgetSession(BUNDLE, PARAMS);
      expect(session.receive(message)).toEqual([{ kind: "fail", code: "refused" }]);
      expect(session.status).toBe("failed");
      // Nothing more is taken.
      expect(ready(session)).toEqual([]);
    }
    const early = new WidgetSession(BUNDLE, PARAMS);
    expect(early.receive(state(1))).toEqual([{ kind: "fail", code: "refused" }]);
    const stray = new WidgetSession(BUNDLE, PARAMS);
    expect(
      stray.receive({ jsonrpc: "2.0", id: 99, result: { outcome: "stale", version: 0 } }),
    ).toEqual([{ kind: "fail", code: "refused" }]);
    const nulled = new WidgetSession(BUNDLE, PARAMS);
    expect(
      nulled.receive({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "x" } })[0],
    ).toEqual({
      kind: "fail",
      code: "refused",
    });
  });

  test("fails at an error answering init, and at the widget's own failed, ready or not", () => {
    const session = new WidgetSession(BUNDLE, PARAMS);
    expect(
      session.receive({
        jsonrpc: "2.0",
        id: 1,
        error: { code: -32001, message: "v", data: { protocol: "1.0" } },
      }),
    ).toEqual([{ kind: "fail", code: "rpc:-32001" }]);
    const early = new WidgetSession(BUNDLE, PARAMS);
    const failed = { jsonrpc: "2.0", method: "failed", params: { version: 0, code: "kind-error" } };
    expect(early.receive(failed)).toEqual([{ kind: "fail", code: "kind-error" }]);
    const later = new WidgetSession(BUNDLE, PARAMS);
    ready(later);
    expect(later.receive(failed)).toEqual([{ kind: "fail", code: "kind-error" }]);
  });

  test("takes each state at the next version alone, and parts and size at the version now", () => {
    const session = new WidgetSession(BUNDLE, PARAMS);
    ready(session);
    expect(session.receive(state(1))).toEqual([
      {
        kind: "state",
        version: 1,
        state: { chosen: "A" },
        event: { by: "learner", move: { choose: "A" } },
      },
    ]);
    expect(session.version).toBe(1);
    const parts = {
      jsonrpc: "2.0",
      method: "parts",
      params: { version: 1, parts: [{ ...PART, changed: 1 }] },
    };
    expect(session.receive(parts)).toEqual([{ kind: "parts", parts: [{ ...PART, changed: 1 }] }]);
    expect(
      session.receive({ jsonrpc: "2.0", method: "parts", params: { version: 1, moving: true } }),
    ).toEqual([{ kind: "moving" }]);
    const size = {
      jsonrpc: "2.0",
      method: "size",
      params: { version: 1, size: { width: 300, height: 100 } },
    };
    expect(session.receive(size)).toEqual([{ kind: "size", size: { width: 300, height: 100 } }]);
    for (const wrong of [
      state(1),
      state(3),
      { ...size, params: { ...size.params, version: 0 } },
      { ...parts, params: { ...parts.params, version: 2 } },
      { jsonrpc: "2.0", method: "parts", params: { version: 1, parts: [{ ...PART, changed: 2 }] } },
    ]) {
      const again = new WidgetSession(BUNDLE, PARAMS);
      ready(again);
      again.receive(state(1));
      expect(again.receive(wrong), JSON.stringify(wrong)).toEqual([
        { kind: "fail", code: "refused" },
      ]);
    }
  });

  test("fails parts whose outline leaves its box or has no area", () => {
    const outlined = (outline: { x: number; y: number }[][]) => ({
      jsonrpc: "2.0",
      method: "parts",
      params: { version: 0, parts: [{ ...PART, outline }] },
    });
    const fine = new WidgetSession(BUNDLE, PARAMS);
    ready(fine);
    expect(
      fine.receive(
        outlined([
          [
            { x: 10, y: 20 },
            { x: 110, y: 20 },
            { x: 60, y: 160 },
          ],
        ]),
      )[0]?.kind,
    ).toBe("parts");
    for (const outline of [
      [
        [
          { x: 10, y: 20 },
          { x: 111, y: 20 },
          { x: 60, y: 160 },
        ],
      ],
      [
        [
          { x: 10, y: 20 },
          { x: 60, y: 90 },
          { x: 110, y: 160 },
        ],
      ],
    ]) {
      const session = new WidgetSession(BUNDLE, PARAMS);
      ready(session);
      expect(session.receive(outlined(outline))[0]).toEqual({ kind: "fail", code: "refused" });
    }
  });

  test("takes polygons of an outline that share a side, and fails those that overlap", () => {
    const outlined = (outline: { x: number; y: number }[][]) => ({
      jsonrpc: "2.0",
      method: "parts",
      params: { version: 0, parts: [{ ...PART, outline }] },
    });
    const square = (x: number, y: number, side = 40) => [
      { x, y },
      { x: x + side, y },
      { x: x + side, y: y + side },
      { x, y: y + side },
    ];
    // An L, one corner of it reflex, and the square in its bend: they share two sides.
    const bend = [
      { x: 10, y: 20 },
      { x: 90, y: 20 },
      { x: 90, y: 60 },
      { x: 50, y: 60 },
      { x: 50, y: 100 },
      { x: 10, y: 100 },
    ];
    for (const outline of [
      [square(10, 20), square(50, 20), square(10, 60)],
      [bend, square(50, 60)],
    ]) {
      const session = new WidgetSession(BUNDLE, PARAMS);
      ready(session);
      expect(session.receive(outlined(outline))[0]?.kind, JSON.stringify(outline)).toBe("parts");
    }
    for (const outline of [
      [square(10, 20), square(30, 40)],
      [square(10, 20), square(10, 20)],
      [square(10, 20, 80), square(30, 40)],
      [square(10, 20), square(10, 40)],
      [bend, square(30, 40)],
    ]) {
      const session = new WidgetSession(BUNDLE, PARAMS);
      ready(session);
      expect(session.receive(outlined(outline))[0], JSON.stringify(outline)).toEqual({
        kind: "fail",
        code: "refused",
      });
    }
  });

  test("sends calls with their batch and the reply's version once ready, and reads their answers", () => {
    const session = new WidgetSession(BUNDLE, PARAMS);
    expect(session.call("highlight", { parts: ["A"] }, 0, 0)).toBeUndefined();
    ready(session);
    const batch = session.batch();
    expect(session.batch()).toBe(batch + 1);
    const call = session.call("highlight", { parts: ["A"] }, 0, batch);
    expect(call?.message).toEqual({
      jsonrpc: "2.0",
      id: call?.id,
      method: "call",
      params: { handle: "highlight", arguments: { parts: ["A"] }, version: 0, batch },
    });
    const id = call?.id as number;
    expect(
      session.receive({ jsonrpc: "2.0", id, result: { outcome: "done", version: 0, value: 1 } }),
    ).toEqual([{ kind: "answer", id, outcome: { outcome: "done", version: 0, value: 1 } }]);
    // The same answer twice answers no request.
    expect(
      session.receive({ jsonrpc: "2.0", id, result: { outcome: "done", version: 0 } })[0]?.kind,
    ).toBe("fail");
  });

  test("takes a call's change before its answer, and an error answering it as refused", () => {
    const session = new WidgetSession(BUNDLE, PARAMS);
    ready(session);
    const first = session.call("choose", { part: "A" }, 0, 0)?.id as number;
    session.receive({
      ...state(1),
      params: { ...state(1).params, event: { by: "tutor", move: { choose: "A" } } },
    });
    expect(
      session.receive({ jsonrpc: "2.0", id: first, result: { outcome: "done", version: 1 } })[0],
    ).toEqual({
      kind: "answer",
      id: first,
      outcome: { outcome: "done", version: 1 },
    });
    const second = session.call("nothing", {}, 1, 1)?.id as number;
    expect(
      session.receive({ jsonrpc: "2.0", id: second, error: { code: -32602, message: "no" } })[0],
    ).toEqual({
      kind: "answer",
      id: second,
      outcome: { outcome: "refused", version: 1, reason: "rpc:-32602" },
    });
    const third = session.call("highlight", { parts: ["Z"] }, 1, 2)?.id as number;
    expect(
      session.receive({ jsonrpc: "2.0", id: third, result: { outcome: "done", version: 0 } })[0]
        ?.kind,
    ).toBe("fail");
  });

  test("notifies a ready widget alone, and fails by its own word once", () => {
    const session = new WidgetSession(BUNDLE, PARAMS);
    expect(session.notify("mode", { mode: "grown_up" })).toBeUndefined();
    ready(session);
    expect(session.notify("view", { step: 1 })).toEqual({
      jsonrpc: "2.0",
      method: "view",
      params: { step: 1 },
    });
    // A widget ready is not silent.
    expect(session.fail("silent")).toBeUndefined();
    expect(session.fail("navigated")).toEqual({ kind: "fail", code: "navigated" });
    expect(session.fail("navigated")).toBeUndefined();
    expect(session.notify("mode", { mode: "child" })).toBeUndefined();
    const silent = new WidgetSession(BUNDLE, PARAMS);
    expect(silent.fail("silent")).toEqual({ kind: "fail", code: "silent" });
  });

  test("closes at once: nothing is sent or taken after, and a failed widget stays failed", () => {
    const session = new WidgetSession(BUNDLE, PARAMS);
    ready(session);
    session.close();
    expect(session.status).toBe("closed");
    expect(session.receive(state(1))).toEqual([]);
    expect(session.call("highlight", {}, 0, 0)).toBeUndefined();
    expect(session.fail("navigated")).toBeUndefined();
    const failed = new WidgetSession(BUNDLE, PARAMS);
    failed.receive("x");
    failed.close();
    expect(failed.status).toBe("failed");
  });
});

describe("the panel on the paper", () => {
  test("is as high as the widget asks, at the paper's width", () => {
    expect(panelHeight({ ratio: 2 }, 600)).toBe(300);
    expect(panelHeight({ width: 300, height: 200 }, 600)).toBe(400);
    expect(panelHeight({ width: 600, height: 200 }, 600)).toBe(200);
  });

  test("lays the widget's parts into the paper's frame, outlines too", () => {
    const parts = partsOnPaper(
      [
        PART,
        {
          ...PART,
          id: "B",
          outline: [
            [
              { x: 10, y: 20 },
              { x: 110, y: 20 },
              { x: 60, y: 160 },
            ],
          ],
        },
      ],
      { left: 0, top: 300, unit: 0.5 },
    );
    expect(parts[0]).toEqual({
      id: "A",
      label: "Card A",
      box: { x: 5, y: 310, width: 50, height: 70 },
      changed: 0,
    });
    expect(parts[1]?.outline).toEqual([
      [
        { x: 5, y: 310 },
        { x: 55, y: 310 },
        { x: 30, y: 380 },
      ],
    ]);
    expect(Object.isFrozen(parts[1]?.outline?.[0]?.[0])).toBe(true);
  });
});

test("checks what the host would send against the protocol's schema of the messages to a widget", () => {
  expect(callable("move", { cell: 2 })).toBe(true);
  expect(callable("Move", {})).toBe(false);
  expect(callable("move", [])).toBe(false);
  expect(callable("move", undefined)).toBe(false);
  expect(viewable({ step: 0 })).toBe(true);
  expect(viewable({ step: 2, option: 63 })).toBe(true);
  expect(viewable({ step: 1000 })).toBe(false);
  expect(viewable({ option: 1 })).toBe(false);
  expect(sendable({ jsonrpc: "2.0", method: "mode", params: { mode: "grown_up" } })).toBe(true);
  expect(sendable({ jsonrpc: "2.0", method: "mode", params: { mode: "teacher" } })).toBe(false);
});

describe("a tap on the parts", () => {
  const part = (id: string, x: number, y: number, width: number, height: number) => ({
    id,
    label: id,
    box: { x, y, width, height },
    changed: 0,
  });
  // Two cards in a group round them, and a ring whose outline leaves its middle out.
  const group = part("cards", 0, 0, 220, 100);
  const a = part("A", 10, 10, 90, 80);
  const b = part("B", 120, 10, 90, 80);
  const ring = {
    ...part("ring", 300, 0, 100, 100),
    outline: [
      [
        { x: 300, y: 0 },
        { x: 400, y: 0 },
        { x: 400, y: 20 },
        { x: 300, y: 20 },
      ],
    ],
  };

  test("lands on the card under it, never on the group that holds the cards' middles", () => {
    const parts = [group, a, b, ring];
    expect(partTapped(parts, { x: 50, y: 50 })?.id).toBe("A");
    expect(partTapped(parts, { x: 150, y: 20 })?.id).toBe("B");
    // Between the cards: the group alone holds the point, and takes no tap.
    expect(partTapped(parts, { x: 110, y: 50 })).toBeUndefined();
    // A part with an outline is tapped within it, not within the rest of its box.
    expect(partTapped(parts, { x: 350, y: 10 })?.id).toBe("ring");
    // Left of the outline, level with its corners: the ray through a corner counts once.
    expect(partTapped(parts, { x: 290, y: 0 })).toBeUndefined();
    expect(partTapped(parts, { x: 290, y: 20 })).toBeUndefined();
    expect(partTapped(parts, { x: 350, y: 60 })).toBeUndefined();
    expect(partTapped(parts, { x: 500, y: 50 })).toBeUndefined();
  });

  test("of overlapping parts that hold no other's middle, lands on the least", () => {
    const big = part("big", 0, 0, 100, 100);
    const small = part("small", 70, 70, 80, 80);
    expect(partTapped([big, small], { x: 80, y: 80 })?.id).toBe("small");
    // Two parts of one box hold each other's middle and are no containers: the later takes it.
    const twin = part("twin", 0, 0, 100, 100);
    expect(partTapped([big, twin], { x: 50, y: 50 })?.id).toBe("twin");
    expect(partTapped([twin, big], { x: 50, y: 50 })?.id).toBe("big");
  });

  test("lands only on a part tap_on names, a card inside a group only where the step names it", () => {
    const clue = part("clue", 300, 0, 100, 100);
    const parts = [group, a, b, ring, clue];
    // The step names the cards: a tap on a card lands on it, one between them on none.
    expect(landTap(parts, ["A", "B"], { x: 50, y: 50 }, TAP_TARGET)?.id).toBe("A");
    expect(landTap(parts, ["A", "B"], { x: 110, y: 50 }, TAP_TARGET)).toBeUndefined();
    // The step names the group alone: a tap on a card lands on the group.
    expect(landTap(parts, ["cards"], { x: 50, y: 50 }, TAP_TARGET)?.id).toBe("cards");
    // A part shown as a clue, not named, takes none; nor does a part named that the widget lacks.
    expect(landTap(parts, ["A"], { x: 350, y: 50 }, TAP_TARGET)).toBeUndefined();
    expect(landTap(parts, ["gone"], { x: 50, y: 50 }, TAP_TARGET)).toBeUndefined();
    // A point over the widget that lands on none is still over a part: a tap of nothing.
    expect(onAnyPart(parts, { x: 110, y: 50 })).toBe(true);
    expect(onAnyPart(parts, { x: 500, y: 50 })).toBe(false);
  });

  test("a part smaller than a fingertip takes a tap within 24 by 24 about its middle", () => {
    const dot = part("dot", 100, 100, 6, 6);
    expect(TAP_TARGET).toBe(24);
    expect([0.4, 0.5, 1, 2].map(tapTarget)).toEqual([60, 48, 24, 24]);
    expect(landTap([dot], ["dot"], { x: 103 + 11.9, y: 103 }, TAP_TARGET)?.id).toBe("dot");
    expect(landTap([dot], ["dot"], { x: 103 + 12.1, y: 103 }, TAP_TARGET)).toBeUndefined();
    // Of two parts whose targets hold the point, the nearer middle; as near, the first named.
    const left = part("left", 0, 0, 10, 10);
    const right = part("right", 20, 0, 10, 10);
    expect(landTap([left, right], ["left", "right"], { x: 14, y: 5 }, TAP_TARGET)?.id).toBe("left");
    expect(landTap([left, right], ["left", "right"], { x: 15, y: 5 }, TAP_TARGET)?.id).toBe("left");
    expect(landTap([left, right], ["right", "left"], { x: 15, y: 5 }, TAP_TARGET)?.id).toBe(
      "right",
    );
    // On a paper at half its size the target is 48 units, 24 px of the screen.
    expect(landTap([dot], ["dot"], { x: 103 + 23.9, y: 103 }, tapTarget(0.5))?.id).toBe("dot");
    expect(landTap([dot], ["dot"], { x: 103 + 24.1, y: 103 }, tapTarget(0.5))).toBeUndefined();
  });
});

type Point = { readonly x: number; readonly y: number };

/** Corners [x, y] as an outline's polygon. */
const polygon = (...corners: readonly (readonly [number, number])[]) =>
  corners.map(([x, y]) => ({ x, y }));

/**
 * Cubes of `solids` as its panel 298 wide reports them, whole numbers: of the scene
 * `solids-cubes-key`, `back-1-2`, its top and front in sight, its right side under `back-2-2`;
 * `back-2-2`, a cube whole; `back-1-1`, its front alone, its corner cut by the cube in front; and
 * of `solids-cubes-riddle`, `back-2-1`, a sliver 13 wide of its right side.
 */
const CUBES = {
  "back-1-2": {
    id: "back-1-2",
    label: "back-1-2",
    box: { x: 62, y: 8, width: 39, height: 39 },
    outline: [polygon([62, 47], [62, 21], [75, 8], [101, 8], [88, 21], [88, 47])],
    changed: 0,
  },
  "back-2-2": {
    id: "back-2-2",
    label: "back-2-2",
    box: { x: 88, y: 8, width: 39, height: 39 },
    outline: [polygon([88, 47], [88, 21], [101, 8], [127, 8], [127, 34], [114, 47])],
    changed: 0,
  },
  "back-1-1": {
    id: "back-1-1",
    label: "back-1-1",
    box: { x: 62, y: 47, width: 26, height: 26 },
    outline: [polygon([62, 47], [88, 47], [75, 60], [75, 73], [62, 73])],
    changed: 0,
  },
  "back-2-1": {
    id: "back-2-1",
    label: "back-2-1",
    box: { x: 175, y: 34, width: 13, height: 39 },
    outline: [polygon([188, 34], [188, 60], [175, 73], [175, 47])],
    changed: 0,
  },
} satisfies Record<string, PaperPart>;

describe("a mark on a part's outline", () => {
  /** How far a point lies from the nearest side of an outline's one polygon, by brute force. */
  const clear = (p: { x: number; y: number }, corners: readonly { x: number; y: number }[]) =>
    Math.min(
      ...corners.map((a, i) => {
        const b = corners[(i + 1) % corners.length] as { x: number; y: number };
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const t = Math.min(
          1,
          Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)),
        );
        return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
      }),
    );

  test("stands within the outline, at the point farthest from its edges", () => {
    for (const cube of Object.values(CUBES)) {
      const inner = innermost(cube);
      const corners = cube.outline[0] ?? [];
      // Within the outline: a tap there lands on the cube.
      expect(partTapped([cube], inner)?.id, cube.id).toBe(cube.id);
      expect(inner.clear).toBeCloseTo(clear(inner, corners), 6);
      // No point of a fine grid over the box lies farther from the edges, within the outline.
      for (let i = 0; i <= 40; i++) {
        for (let j = 0; j <= 40; j++) {
          const p = {
            x: cube.box.x + (cube.box.width * i) / 40,
            y: cube.box.y + (cube.box.height * j) / 40,
          };
          if (partTapped([cube], p) === undefined) continue;
          expect(clear(p, corners), `${cube.id} at ${p.x}, ${p.y}`).toBeLessThan(
            inner.clear + 0.25,
          );
        }
      }
    }
    // The front of back-1-1: its box's middle is a corner of the outline, on its edge.
    const front = innermost(CUBES["back-1-1"]);
    expect(clear({ x: 75, y: 60 }, CUBES["back-1-1"].outline[0] ?? [])).toBe(0);
    expect(front.clear).toBeGreaterThan(5);
  });

  test("its cross stands there, its four ends within the outline", () => {
    for (const cube of Object.values(CUBES)) {
      const { x, y, half } = crossOn(cube);
      const inner = innermost(cube);
      expect([x, y]).toEqual([inner.x, inner.y]);
      expect(half).toBeGreaterThan(0);
      expect(half).toBeLessThanOrEqual(Math.min(0.26 * cube.box.width, 0.75 * inner.clear));
      for (const [dx, dy] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        expect(partTapped([cube], { x: x + dx * half, y: y + dy * half })?.id, cube.id).toBe(
          cube.id,
        );
      }
    }
  });

  test("within a sliver the grid misses, from a point of an ear of its polygon", () => {
    // A band about 1 thick from corner to corner of a box 40 by 40, between y = x + 1 and
    // y = x + 2.4: no point of a 12 by 12 grid over the box lies within it.
    const sliver = {
      id: "s",
      label: "s",
      box: { x: 0, y: 0, width: 40, height: 40 },
      outline: [polygon([0, 1], [39, 40], [37.6, 40], [0, 2.4])],
      changed: 0,
    };
    const inner = innermost(sliver);
    expect(partTapped([sliver], inner)?.id).toBe("s");
    expect(inner.clear).toBeGreaterThan(0.45);
  });

  test("of a part with no outline, the middle of its box and half its shorter side", () => {
    expect(innermost({ box: { x: 10, y: 20, width: 30, height: 40 } })).toEqual({
      x: 25,
      y: 40,
      clear: 15,
    });
  });

  test("a cube takes a tap within its outline, a sliver within 24 by 24 about its middle", () => {
    const parts = Object.values(CUBES);
    const ids = parts.map(({ id }) => id);
    // Within back-2-2's box, on the top of back-1-2: back-1-2 takes it.
    expect(landTap(parts, ids, { x: 92, y: 12 }, TAP_TARGET)?.id).toBe("back-1-2");
    expect(landTap(parts, ids, { x: 110, y: 30 }, TAP_TARGET)?.id).toBe("back-2-2");
    // The sliver back-2-1, 13 wide: a press 5 units left of it still lands on it.
    expect(landTap(parts, ids, { x: 170, y: 54 }, TAP_TARGET)?.id).toBe("back-2-1");
    expect(landTap(parts, ids, { x: 162, y: 54 }, TAP_TARGET)).toBeUndefined();
  });
});

/**
 * Gaps of `cycle` turned round the ring, as its panel 298 wide reports them, to two places: of
 * `cycle-lesson-key`, clock A's gap from 9 to 10; of `cycle-wheel-key`, the gaps from Monday and
 * from Wednesday. The widgets' turned frame orders the corners: outer at the first place, outer at
 * the next, inner at the next, inner at the first.
 */
const TURNED_GAPS = {
  "A-9-10": polygon([32.2, 111.73], [41.71, 76.23], [85.18, 87.87], [75.66, 123.37]),
  "mon-tue": polygon([186.01, 37.61], [202.32, 45.47], [185.04, 81.35], [168.73, 73.5]),
  "wed-thu": polygon([236.02, 193.14], [224.74, 207.3], [193.6, 182.46], [204.89, 168.31]),
};

/** The box round a polygon. */
const boxRound = (corners: readonly { x: number; y: number }[]) => {
  const xs = corners.map(({ x }) => x);
  const ys = corners.map(({ y }) => y);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
};

/** The top of a hop: the middle of its arc, by its circle's centre on the side away from its bow. */
function topOf(arc: ReturnType<typeof hopOver>) {
  const { from, to, radius, sweep, large } = arc;
  const m = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const chord = Math.hypot(to.x - from.x, to.y - from.y);
  // The bow lies left of the way from start to end, on the screen, where the arc turns clockwise.
  const side = sweep === 1 ? 1 : -1;
  const n = { x: (side * (to.y - from.y)) / chord, y: (side * -(to.x - from.x)) / chord };
  const rest = Math.sqrt(radius * radius - (chord * chord) / 4);
  const bow = large === 1 ? radius + rest : radius - rest;
  return { x: m.x + n.x * bow, y: m.y + n.y * bow };
}

describe("a hop over a gap", () => {
  test("over a gap's box: half a circle from its left edge to its right", () => {
    expect(hopOver({ box: { x: 40, y: 20, width: 6, height: 30 } })).toEqual({
      from: { x: 40, y: 20 },
      to: { x: 46, y: 20 },
      radius: 3,
      sweep: 1,
      large: 0,
    });
    // An outline that is no frame of four corners keeps the box.
    const box = { x: 0, y: 0, width: 10, height: 10 };
    const triangle = [polygon([0, 0], [10, 0], [0, 10])];
    expect(hopOver({ box, outline: triangle }).radius).toBe(5);
    const two = [
      polygon([0, 0], [5, 0], [5, 5], [0, 5]),
      polygon([5, 5], [10, 5], [10, 10], [5, 10]),
    ];
    expect(hopOver({ box, outline: two }).radius).toBe(5);
  });

  test("along a frame deep for its width: more than half a circle, its top still an eighth of its depth out", () => {
    // A frame 20 along and 100 deep: its bow, 12.5, more than half its chord.
    const deep = polygon([0, 0], [20, 0], [20, 100], [0, 100]);
    const arc = hopOver({ box: { x: 0, y: 0, width: 20, height: 100 }, outline: [deep] });
    expect(arc.large).toBe(1);
    const top = topOf(arc);
    expect(top.x).toBeCloseTo(10, 6);
    expect(top.y).toBeCloseTo(50 - 12.5, 6);
  });

  test("along a turned frame: from its last side's middle to its second's, bowed out by an eighth of its depth", () => {
    for (const [id, frame] of Object.entries(TURNED_GAPS)) {
      const [a, b, c, d] = frame as [Point, Point, Point, Point];
      const half = (p: Point, q: Point) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
      const gap = { id, label: id, box: boxRound(frame), outline: [frame], changed: 0 };
      const arc = hopOver(gap);
      expect(arc.from).toEqual(half(d, a));
      expect(arc.to).toEqual(half(b, c));
      const outer = half(a, b);
      const inner = half(c, d);
      const depth = Math.hypot(outer.x - inner.x, outer.y - inner.y);
      const top = topOf(arc);
      const middle = half(arc.from, arc.to);
      // An eighth of the depth beyond the line between the two middles, towards the outer side.
      expect(Math.hypot(top.x - middle.x, top.y - middle.y), id).toBeCloseTo(depth / 8, 6);
      expect(Math.hypot(top.x - outer.x, top.y - outer.y), id).toBeLessThan(
        Math.hypot(middle.x - outer.x, middle.y - outer.y),
      );
      // Within the frame.
      expect(partTapped([gap], top)?.id, id).toBe(id);
    }
  });
});

const require = createRequire(import.meta.url);
/** The folder of the vectors of taps in the package. */
const TAPS = join(
  dirname(require.resolve("@altnovatrail/spec/format/areas.json")),
  "vectors",
  "taps",
);

/** A vector's parts as the paper lays them: corners [x, y] as points. */
const partsOf = (vector: TapVector): PaperPart[] =>
  vector.parts.map(({ id, box, outline }) => ({
    id,
    label: id,
    box,
    changed: 0,
    ...(outline === undefined
      ? {}
      : {
          outline: outline.map((polygon) =>
            polygon.map((corner) => ({ x: corner[0] as number, y: corner[1] as number })),
          ),
        }),
  }));

describe("spec's vectors of taps", () => {
  const names = readdirSync(TAPS).filter((name) => name.endsWith(".json"));
  test("the package carries them", () => {
    expect(names.length).toBeGreaterThanOrEqual(7);
  });
  test.each(names)("%s, and the same with a target 1 percent larger or smaller", (name) => {
    const vector = JSON.parse(readFileSync(join(TAPS, name), "utf8")) as TapVector;
    const parts = partsOf(vector);
    const side = tapTarget(vector.scale ?? 1);
    for (const target of [side, side * 1.01, side * 0.99]) {
      for (const { at, lands } of vector.taps) {
        const point = { x: at[0] as number, y: at[1] as number };
        expect(landTap(parts, vector.tap_on, point, target)?.id, `${at} at ${target}`).toBe(lands);
      }
    }
  });
});

describe("rings joined round neighbours", () => {
  // Seven guests in a row over four cupcakes, column by column from the left, as two rows pair.
  const boxes = new Map<string, { x: number; y: number; width: number; height: number }>();
  for (let n = 1; n <= 7; n++) boxes.set(`guests-${n}`, { x: n * 30, y: 0, width: 24, height: 24 });
  for (let n = 1; n <= 4; n++)
    boxes.set(`cupcakes-${n}`, { x: n * 30, y: 60, width: 24, height: 24 });
  const on = [...boxes.keys()];
  const runs = (ringed: readonly string[], boxOf = (id: string) => boxes.get(id)) =>
    joinedRuns(on, (id) => ringed.includes(id), boxOf);

  test("neighbours in tapOn on one row are one run, the next row's first apart", () => {
    expect(runs(["guests-5", "guests-6", "guests-7"])).toEqual([
      ["guests-5", "guests-6", "guests-7"],
    ]);
    expect(runs(["guests-5", "guests-6", "guests-7", "cupcakes-1"])).toEqual([
      ["guests-5", "guests-6", "guests-7"],
    ]);
    expect(runs(["guests-6", "guests-7", "cupcakes-1", "cupcakes-2"])).toEqual([
      ["guests-6", "guests-7"],
      ["cupcakes-1", "cupcakes-2"],
    ]);
    // A part named twice stands in its run once; one not ringed breaks it.
    expect(
      joinedRuns(
        ["guests-1", "guests-2", "guests-2", "guests-3"],
        () => true,
        (id) => boxes.get(id),
      ),
    ).toEqual([["guests-1", "guests-2", "guests-3"]]);
    expect(runs(["guests-1", "guests-3"])).toEqual([]);
  });

  test("a column joins as a row does, a run keeps to its line, and a part not reported joins none", () => {
    const column = ["guests-1", "cupcakes-1", "cupcakes-2", "cupcakes-3"];
    expect(
      joinedRuns(
        column,
        () => true,
        (id) => boxes.get(id),
      ),
    ).toEqual([
      ["guests-1", "cupcakes-1"],
      ["cupcakes-2", "cupcakes-3"],
    ]);
    // Boxes that only touch lie on no line together.
    const touching = (id: string) =>
      id === "a" ? { x: 0, y: 0, width: 10, height: 10 } : { x: 10, y: 10, width: 10, height: 10 };
    expect(joinedRuns(["a", "b"], () => true, touching)).toEqual([]);
    // A part the widget does not report lies on no line: the parts round it join it to no run.
    expect(runs(["guests-7", "cupcakes-1"], () => undefined)).toEqual([]);
    const unreported = (id: string) => (id === "guests-6" ? undefined : boxes.get(id));
    expect(runs(["guests-4", "guests-5", "guests-6", "guests-7"], unreported)).toEqual([
      ["guests-4", "guests-5"],
    ]);
    // A run that turns a corner: the corner stays with the run before it.
    const corner = ["guests-1", "guests-2", "cupcakes-2"];
    expect(
      joinedRuns(
        corner,
        () => true,
        (id) => boxes.get(id),
      ),
    ).toEqual([["guests-1", "guests-2"]]);
  });
});
