import type { Widget, WidgetCall, WidgetStateChange } from "@altnovatrail/spec/canvas";
import { afterEach, expect, inject, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { moduleManifest } from "../core/tasks.fixture.js";
import { READY_WITHIN } from "../core/widget.js";
import { axeOf, contrast } from "./axe.fixture.js";
import type { NovatrailCanvas } from "./index.js";
import { devtools, GRIP_MS, input, paperCrop, pin, placed, settle } from "./pointer.fixture.js";
import { probe } from "./probe.js";
import { protocolLanguage } from "./widget.js";

// The widget host in the three engines: a module's widget in one panel of the tracing paper of a
// task of a module, loaded from the widgets' domain of the tests, an origin of its own
// (scripts/widgets.ts). The page names that origin alone in frame-src, as app's must. The host's
// conformance cases of spec run on spec's own documents; the tests' own widget, `probe`, speaks
// every message the host takes, and tells back what it was told.

const WIDGETS = inject("widgets");
const policy = document.createElement("meta");
policy.httpEquiv = "Content-Security-Policy";
policy.content = `frame-src ${WIDGETS}`;
document.head.append(policy);

const made: HTMLElement[] = [];
afterEach(() => {
  vi.useRealTimers();
  for (const element of made.splice(0)) element.remove();
});

/** A bundle's file as a module package pins it: the host reads its kind and protocol. */
function bundle(kind: string, protocol = "1.3") {
  return {
    kind,
    kind_version: "1.0",
    protocol,
    digest: `sha256:${"0".repeat(64)}`,
    script: `'sha256-${"A".repeat(43)}='`,
    style: `'sha256-${"A".repeat(43)}='`,
  };
}

/** A widget of a document of the domain, a task's scene unless another is given. */
function widgetOf(path: string, kind: string, more: Partial<Widget> = {}): Widget {
  return {
    src: `${WIDGETS}${path}`,
    bundle: bundle(kind),
    scene: { cells: 3 },
    seed: "42",
    ...more,
  };
}

/** Real time, in rAF steps, till a condition holds: the fake clock of a test runs no poll. */
async function until(holds: () => boolean, ms = 5_000): Promise<boolean> {
  const end = performance.now() + ms;
  while (!holds() && performance.now() < end) {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  }
  return holds();
}

/**
 * A task of a module on an element 500 CSS px wide, its paper laid where the tests pin it, and the
 * panel's parts: what the widget's events tell, and each load of its iframe as it comes.
 */
async function paper(firstLoad?: () => void) {
  const { element, root, canvas, view } = await placed(made, 500);
  element.paper = { statement: await paperCrop(), source: "module" };
  pin(element);
  const grip = root.querySelector<HTMLElement>(".grip");
  const panel = root.querySelector<HTMLElement>(".widget-panel");
  const phrase = root.querySelector<HTMLElement>(".widget-phrase");
  const layer = root.querySelector<HTMLElement>(".widget");
  if (!grip || !panel || !phrase || !layer) throw new Error("the element has no widget panel");
  await expect.poll(() => grip.hidden, { timeout: GRIP_MS }).toBe(false);
  await settle();
  const states: WidgetStateChange[] = [];
  const fails: string[] = [];
  element.addEventListener("widgetstate", (event) => states.push(event.detail));
  element.addEventListener("widgetfail", (event) => fails.push(event.detail.code));
  const loads: HTMLIFrameElement[] = [];
  let loaded = 0;
  // An iframe's load is heard from the moment it goes into the page: a load of this machine's
  // server can come before the next frame.
  new MutationObserver(() => {
    const frame = panel.querySelector("iframe");
    if (frame !== null && !loads.includes(frame)) {
      loads.push(frame);
      frame.addEventListener("load", () => {
        loaded += 1;
        if (loaded === 1) firstLoad?.();
      });
    }
  }).observe(panel, { childList: true });
  const frame = () => panel.querySelector("iframe");
  return {
    element,
    root,
    canvas,
    view,
    panel,
    phrase,
    layer,
    states,
    fails,
    frame,
    loads,
    loaded: () => loaded,
  };
}

/** The tests' own widget on a paper, ready. */
async function ready(more: Partial<Widget> = {}) {
  const hosted = await paper();
  hosted.element.widget = widgetOf("/probe.html", "probe", more);
  await expect.poll(() => hosted.element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  await settle();
  return hosted;
}

/** What the probe was told, by its handle `echo`. */
async function told(element: NovatrailCanvas) {
  const [echo] = await element.callWidget([{ handle: "echo", arguments: {} }]);
  if (echo?.outcome !== "done") throw new Error(`echo came to ${echo?.outcome}`);
  return echo.value as {
    told: Record<string, unknown>;
    batch: number;
    version: number;
  };
}

test("a paper scrolled down at the start's place stays under the eyes as its widget comes under it", async () => {
  const { element, root, viewport } = await placed(made, 390, 700);
  element.style.setProperty("--novatrail-canvas-paper-letters", "22.08");
  element.paper = { statement: await paperCrop(797, 3600), source: "module" };
  const grip = root.querySelector<HTMLElement>(".grip");
  const image = root.querySelector<SVGImageElement>(".tracing image");
  if (!grip || !image) throw new Error("the element has no tracing paper");
  await expect.poll(() => grip.hidden, { timeout: GRIP_MS }).toBe(false);
  await settle();
  viewport.scrollTop = 200;
  await settle();
  const { top, width } = image.getBoundingClientRect();
  element.widget = widgetOf("/probe.html", "probe");
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  await settle();
  const now = image.getBoundingClientRect();
  expect(Math.abs(now.top - top)).toBeLessThan(1);
  expect(Math.abs(now.width - width)).toBeLessThan(1);
});

test("lays a widget in a panel under the paper's picture, a skeleton till it is ready", async () => {
  const { element, root, panel, phrase, layer, frame } = await paper();
  const edge = root.querySelector<SVGRectElement>(".tracing .edge");
  const image = root.querySelector<SVGImageElement>(".tracing image");
  if (!edge || !image) throw new Error("the element has no tracing paper");
  const before = edge.getBoundingClientRect();
  expect(layer.getAttribute("aria-hidden")).toBe("true");
  element.widget = widgetOf("/probe.html", "probe");
  expect(element.widgetStatus).toBe("loading");
  // The skeleton from before the iframe is in the page, said to a screen reader alone.
  expect(layer.hasAttribute("aria-hidden")).toBe(false);
  expect(phrase.hidden).toBe(false);
  expect(phrase.getAttribute("aria-busy")).toBe("true");
  expect(phrase.getAttribute("role")).toBe("img");
  expect(phrase.getAttribute("aria-label")).toBe("The widget is loading");
  await settle();
  const iframe = frame();
  expect(iframe?.getAttribute("sandbox")).toBe("allow-scripts");
  expect(iframe?.src).toBe(`${WIDGETS}/probe.html`);
  expect(iframe?.title).toBe("The task's widget");
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  await settle();
  expect(phrase.hidden).toBe(true);
  // As wide as the paper, under its picture, as high as the widget's ratio of 2 asks; the paper
  // grew by it.
  const picture = image.getBoundingClientRect();
  const box = panel.getBoundingClientRect();
  expect(box.left).toBeCloseTo(picture.left, 0);
  expect(box.top).toBeCloseTo(picture.bottom, 0);
  expect(box.width).toBeCloseTo(picture.width, 0);
  expect(box.height).toBeCloseTo(picture.width / 2, 0);
  expect(edge.getBoundingClientRect().height).toBeCloseTo(before.height + box.height, 0);
  // Its part in the paper's frame: the paper is 800 units wide, the panel 200 CSS px at its own
  // size, under the picture's 200 units.
  const unit = 800 / Math.round(picture.width);
  expect(probe(element).widgetParts).toEqual([
    {
      id: "a",
      label: "Cell A",
      box: { x: 10 * unit, y: 200 + 20 * unit, width: 30 * unit, height: 40 * unit },
      changed: 0,
    },
  ]);
});

test("lays no widget before the sheet has a height, by which alone its paper has a place and a size", async () => {
  const statement = await paperCrop(1124, 984);
  // Its picture is read before the sheet's first size comes, or after it.
  const [late, whole] = await Promise.all(
    [0, 844].map(async (height) => {
      const { element, root } = await placed(made, 390, height);
      const told: unknown[] = [];
      element.addEventListener("tracingchange", (event) => told.push(event.detail));
      element.paper = { statement, source: "lesson", words: [] };
      element.widget = widgetOf("/probe.html", "probe");
      const image = root.querySelector(".tracing image");
      await expect.poll(() => image?.getAttribute("href"), { timeout: GRIP_MS }).toBeTruthy();
      await settle();
      await settle();
      return { element, told, frame: () => root.querySelector<HTMLElement>(".widget-frame") };
    }),
  );
  if (late === undefined || whole === undefined) throw new Error("two sheets");
  await expect.poll(() => whole.frame()?.offsetWidth, { timeout: GRIP_MS }).toBeGreaterThan(0);
  // Read before the other sheet grows: that pushes this one out of the window, where a size its
  // widget tells later would lay its paper by no room.
  const width = whole.frame()?.offsetWidth;
  const scale = whole.element.tracing?.scale;
  expect(late.told).toEqual([]);
  expect(late.frame()).toBeNull();
  late.element.style.height = "844px";
  await expect.poll(() => late.frame()?.offsetWidth, { timeout: GRIP_MS }).toBeGreaterThan(0);
  expect(late.frame()?.offsetWidth).toBe(width);
  expect(late.element.tracing?.scale).toBe(scale);
});

test("paper-hidden leaves the sheet's grid alone in sight, the widget running under it, and takes no press", async () => {
  const hosted = await paper();
  const { element, root, panel, canvas } = hosted;
  // The paper chosen, its corners out.
  const grip = root.querySelector<HTMLElement>(".grip");
  const { left: x = 0, top: y = 0 } = grip?.getBoundingClientRect() ?? {};
  for (const kind of ["pointerdown", "pointerup"]) {
    const at = { clientX: x + 10, clientY: y + 10, button: 0, buttons: kind.endsWith("n") ? 1 : 0 };
    const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, bubbles: true };
    grip?.dispatchEvent(new PointerEvent(kind, { ...mouse, ...at }));
  }
  await settle();
  element.toggleAttribute("paper-hidden", true);
  element.widget = widgetOf("/probe.html", "probe");
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  await settle();
  const seen = (part: Element | null) =>
    part?.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const parts = [panel, root.querySelector(".tracing-cover"), root.querySelector(".grip"), canvas];
  expect(parts.map(seen)).toEqual(parts.map(() => false));
  expect(seen(root.querySelector(".template"))).toBe(true);
  expect(seen(root.querySelector(".tools"))).toBe(true);
  // Nor where the step gives the widget every press over its panel, or the paper is chosen.
  const hits = () =>
    [panel, ...root.querySelectorAll(".tracing-frame .corner")].map((part) => {
      const { left, top, width, height } = part.getBoundingClientRect();
      const under = root.elementFromPoint(left + width / 2, top + height / 2);
      return under?.closest("canvas, .stage > *")?.className;
    });
  for (const active of [false, true]) {
    element.widgetActive = active;
    await settle();
    expect(new Set(hits())).toEqual(new Set([undefined]));
  }
  // Laid already: it comes into sight where it stands.
  const box = JSON.stringify(panel.getBoundingClientRect());
  element.removeAttribute("paper-hidden");
  expect(parts.map(seen)).toEqual(parts.map(() => true));
  await settle();
  // The right corners lie out of the window.
  expect(hits()).toEqual(expect.arrayContaining(["widget", "tracing-frame"]));
  expect(JSON.stringify(panel.getBoundingClientRect())).toBe(box);
});

test("scales the panel with the paper, laid out once at the width it came at", async () => {
  const { element, root, panel, frame } = await ready();
  const width = frame()?.offsetWidth;
  element.tracing = { at: [180, 60], hidden: false, scale: 1.5 };
  await settle();
  await settle();
  const image = root.querySelector<SVGImageElement>(".tracing image");
  const picture = image?.getBoundingClientRect();
  expect(frame()?.offsetWidth).toBe(width);
  expect(panel.getBoundingClientRect().width).toBeCloseTo(picture?.width ?? 0, 0);
  const parts = probe(element).widgetParts;
  expect(parts[0]?.box.x).toBeCloseTo((10 * 800) / (width ?? 1), 6);
  // Hidden with the paper.
  element.tracing = { at: [180, 60], hidden: true };
  await settle();
  expect(panel.hidden).toBe(true);
});

test("sends init the scene, the seed, the mode, the language and the motion, and tells it of a change", async () => {
  const { element } = await ready();
  const first = await told(element);
  expect(first.told).toMatchObject({
    protocol: "1.3",
    scene: { cells: 3 },
    seed: "42",
    mode: "child",
    language: "en",
    theme: "light",
    reduced_motion: matchMedia("(prefers-reduced-motion: reduce)").matches,
  });
  element.widgetMode = "grown_up";
  element.setAttribute("lang", "pt-br");
  const second = await told(element);
  expect(second.told).toMatchObject({ mode: "grown_up", language: "pt-BR" });
  // A batch's number is never given twice.
  expect(second.batch).toBeGreaterThan(first.batch);
  expect(() => {
    element.widgetMode = "teacher" as "child";
  }).toThrow(TypeError);
});

test("sends a batch of calls in order, stopping at the first not done", async () => {
  const { element, states } = await ready();
  const outcomes = await element.callWidget([
    { handle: "move", arguments: { cell: 2 } },
    { handle: "refuse", arguments: {} },
    { handle: "echo", arguments: {} },
  ]);
  expect(outcomes).toEqual([
    { outcome: "done", version: 1 },
    { outcome: "refused", version: 1, reason: "no-part" },
    { outcome: "unsent" },
  ]);
  expect(Object.isFrozen(outcomes)).toBe(true);
  expect(states).toEqual([
    { version: 1, state: { moves: 1, view: null }, event: { by: "tutor", move: { cell: 2 } } },
  ]);
  expect(Object.isFrozen(states[0])).toBe(true);
  // A handle the widget has not is refused by its error's code, and the widget goes on.
  expect(await element.callWidget([{ handle: "fly", arguments: {} }])).toEqual([
    { outcome: "refused", version: 1, reason: "rpc:-32601" },
  ]);
  expect(element.widgetStatus).toBe("ready");
  // What the consumer gives wrong is its own TypeError, before anything is sent.
  expect(() => element.callWidget([{ handle: "Fly", arguments: {} }])).toThrow(TypeError);
  expect(() => element.callWidget([{ handle: "fly" } as unknown as WidgetCall])).toThrow(TypeError);
});

test("follows the widget's size and its parts as they move", async () => {
  const { element, panel } = await ready();
  const width = panel.getBoundingClientRect().width;
  expect(await element.callWidget([{ handle: "grow", arguments: {} }])).toEqual([
    { outcome: "done", version: 0 },
  ]);
  await settle();
  await settle();
  expect(panel.getBoundingClientRect().height).toBeCloseTo(width, 0);
  const parts = probe(element).widgetParts;
  expect(parts.map((part) => part.id)).toEqual(["b"]);
  expect(parts[0]?.outline?.[0]?.length).toBe(3);
});

test("lays a segment's step by its view, and none without a segment", async () => {
  const segment = {
    scenes: { start: { cells: 3 } },
    steps: [
      { scene: "start", moves: [] },
      { scene: "start", moves: [1] },
    ],
  };
  const { element, states } = await ready({ scene: undefined, segment });
  element.widgetView = { step: 1 };
  await expect.poll(() => states.length).toBe(1);
  expect(states[0]?.event).toEqual({ by: "walkthrough", step: 1 });
  expect(element.widgetView).toEqual({ step: 1 });
  expect(() => {
    element.widgetView = { step: 1000 };
  }).toThrow(TypeError);
  const other = await ready();
  expect(() => {
    other.element.widgetView = { step: 0 };
  }).toThrow(TypeError);
});

test("gives the pointers over the panel to the widget alone while its step waits on it", async () => {
  const { element, root, panel, states } = await ready();
  const box = panel.getBoundingClientRect();
  const over = { x: box.width / 2, y: box.height / 2 };
  // A step of marks: the sheet takes the press, the widget hears nothing.
  await userEvent.click(panel, { position: over, force: true });
  await settle();
  expect(states).toEqual([]);
  expect(probe(element).strokes.length).toBe(1);
  // A step of the widget: the press over the panel is the widget's, and the sheet takes none.
  element.widgetActive = true;
  await userEvent.click(panel, { position: over, force: true });
  await expect.poll(() => states.length).toBe(1);
  expect(states[0]?.event).toMatchObject({ by: "learner", move: { type: "mouse" } });
  expect(probe(element).strokes.length).toBe(1);
  if (devtools) {
    // The pen too, which a step of the widget never keeps for the sheet.
    const client = { clientX: box.left + over.x, clientY: box.top + over.y };
    await input("mousePressed", client, { pointerType: "pen", force: 0.5 });
    await input("mouseReleased", client, { pointerType: "pen" });
    await expect.poll(() => states.length).toBe(2);
    expect(states[1]?.event).toMatchObject({ by: "learner", move: { type: "pen" } });
    expect(probe(element).strokes.length).toBe(1);
  }
  // Off the panel the sheet takes the pointer as on any step: the pen writes beside the widget.
  const sheet = root.querySelector(".sheet")?.getBoundingClientRect();
  if (sheet === undefined) throw new Error("the element has no sheet");
  const under = box.bottom + 24;
  expect(under).toBeLessThan(Math.min(sheet.bottom, innerHeight));
  const told = states.length;
  const at = element.getBoundingClientRect();
  await userEvent.click(element, {
    position: { x: box.left + over.x - at.left, y: under - at.top },
  });
  await settle();
  expect(probe(element).strokes.length).toBe(2);
  if (devtools) {
    const client = { clientX: box.left + over.x, clientY: under };
    await input("mousePressed", client, { pointerType: "pen", force: 0.5 });
    await input("mouseReleased", client, { pointerType: "pen" });
    await settle();
    expect(probe(element).strokes.length).toBe(3);
  }
  expect(states.length).toBe(told);
  // The panel is hit through the drawing surface's hole, and no layer over the paper moved under it.
  const hit = root.elementFromPoint(box.left + over.x, box.top + over.y);
  expect(hit === panel || panel.contains(hit)).toBe(true);
  expect(root.elementFromPoint(box.left + over.x, under)?.tagName).toBe("CANVAS");
  expect(getComputedStyle(panel.parentElement ?? panel).zIndex).toBe("auto");
  expect(() => {
    element.widgetActive = 1 as unknown as boolean;
  }).toThrow(TypeError);
});

test("tells a widget of 1.4 whether the pointers over its panel are its own, and one before 1.4 nothing", async () => {
  const { element } = await paper();
  // Set before the widget, it goes in init.
  element.widgetActive = true;
  element.widget = { ...widgetOf("/probe.html", "probe"), bundle: bundle("probe", "1.4") };
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  expect((await told(element)).told).toMatchObject({ protocol: "1.4", learner_moves: true });
  element.widgetActive = false;
  expect((await told(element)).told.learner_moves).toBe(false);
  element.widgetActive = true;
  expect((await told(element)).told.learner_moves).toBe(true);
  // A bundle of 1.3 has no such member, and is told nothing of it.
  element.widget = widgetOf("/probe.html", "probe");
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  expect((await told(element)).told).not.toHaveProperty("learner_moves");
  element.widgetActive = false;
  expect((await told(element)).told).not.toHaveProperty("learner_moves");
});

test("tells a widget of 1.5 the text language, the manifest's explanation language, and one before 1.5 nothing", async () => {
  const { element } = await paper();
  element.setAttribute("lang", "en");
  element.manifest = moduleManifest({ explanation: "ru" });
  element.widget = { ...widgetOf("/probe.html", "probe"), bundle: bundle("probe", "1.5") };
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  expect((await told(element)).told).toMatchObject({
    protocol: "1.5",
    language: "en",
    text_language: "ru",
  });
  // A manifest in another language tells it; one taken away tells nothing, the language kept.
  element.manifest = moduleManifest({ explanation: "en" });
  expect((await told(element)).told.text_language).toBe("en");
  element.manifest = undefined;
  expect((await told(element)).told.text_language).toBe("en");
  // Loaded again as the element comes back to the page, it is told the same.
  element.remove();
  document.body.append(element);
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  expect((await told(element)).told.text_language).toBe("en");
  // A bundle of 1.4 has no such member, and is told nothing of it.
  element.manifest = moduleManifest({ explanation: "ru" });
  element.widget = { ...widgetOf("/probe.html", "probe"), bundle: bundle("probe", "1.4") };
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  expect((await told(element)).told).not.toHaveProperty("text_language");
  element.manifest = moduleManifest({ explanation: "en" });
  expect((await told(element)).told).not.toHaveProperty("text_language");
});

test("takes a widget on the paper of a module alone, checked before anything is sent", async () => {
  const { element } = await placed(made, 500);
  expect(() => {
    element.widget = widgetOf("/probe.html", "probe");
  }).toThrow(TypeError);
  element.paper = { statement: await paperCrop(), source: "module" };
  for (const wrong of [
    { ...widgetOf("/probe.html", "probe"), src: "/probe.html" },
    { ...widgetOf("/probe.html", "probe"), src: "javascript:alert(1)" },
    { ...widgetOf("/probe.html", "probe"), bundle: bundle("probe", "1.7") },
    { ...widgetOf("/probe.html", "probe"), bundle: bundle("probe", "2.0") },
    { ...widgetOf("/probe.html", "probe"), bundle: { ...bundle("probe"), kind_version: "1" } },
    { ...widgetOf("/probe.html", "probe"), bundle: { ...bundle("probe"), kind: "Probe" } },
    { ...widgetOf("/probe.html", "probe"), segment: { scenes: { a: 1 }, steps: [{ scene: "a" }] } },
    { ...widgetOf("/probe.html", "probe"), scene: undefined },
    {
      ...widgetOf("/probe.html", "probe"),
      bundle: bundle("probe", "1.2"),
      scene: undefined,
      segment: { scenes: { a: 1 }, steps: [{ scene: "a", moves: [], hidden: ["A"] }] },
    },
    { ...widgetOf("/probe.html", "probe"), seed: 42 },
    { ...widgetOf("/probe.html", "probe"), seed: "042" },
    { ...widgetOf("/probe.html", "probe"), resume: { state: 1, version: -1 } },
    { ...widgetOf("/probe.html", "probe"), bundle: null },
    null,
  ]) {
    expect(() => {
      element.widget = wrong as Widget;
    }, JSON.stringify(wrong)).toThrow(TypeError);
  }
  expect(element.widget).toBeUndefined();
  expect(element.widgetStatus).toBeUndefined();
  // A bundle of 1.0 speaks its own version.
  element.widget = { ...widgetOf("/probe.html", "probe"), bundle: bundle("probe", "1.0") };
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  expect((await told(element)).told.protocol).toBe("1.0");
  // A bundle of 1.3 gets a step that hides parts as the segment gives it.
  const hiding = { scenes: { a: { cells: 3 } }, steps: [{ scene: "a", moves: [], hidden: ["A"] }] };
  element.widget = { ...widgetOf("/probe.html", "probe"), scene: undefined, segment: hiding };
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  expect((await told(element)).told).toMatchObject({ protocol: "1.3", segment: hiding });
});

test("takes the widget away with its paper, or with a paper of a photo", async () => {
  const { element, root, panel, frame } = await ready();
  const statement = await paperCrop(100, 50);
  element.paper = { statement, source: "module" };
  await settle();
  expect(element.widgetStatus).toBe("ready");
  expect(frame()).not.toBeNull();
  element.paper = { statement, source: "photo" };
  expect(element.widget).toBeUndefined();
  expect(frame()).toBeNull();
  expect(panel.hidden).toBe(true);
  expect(root.querySelector(".widget")?.getAttribute("aria-hidden")).toBe("true");
  element.paper = { statement: await paperCrop(), source: "module" };
  element.widget = widgetOf("/probe.html", "probe");
  element.widget = undefined;
  expect(element.widgetStatus).toBeUndefined();
  element.widget = widgetOf("/probe.html", "probe");
  element.paper = undefined;
  expect(element.widget).toBeUndefined();
});

test("loads the widget again from its last state where the element comes back to the page", async () => {
  const { element, states, fails } = await ready();
  await element.callWidget([{ handle: "move", arguments: { cell: 1 } }]);
  element.remove();
  expect(element.widgetStatus).toBe("loading");
  document.body.append(element);
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  const echo = await told(element);
  expect(echo.told.resume).toEqual({ state: { moves: 1, view: null }, version: 1 });
  expect(echo.version).toBe(1);
  expect(states.length).toBe(1);
  expect(fails).toEqual([]);
});

// spec's conformance cases of the host, each on its own document of the widgets' domain.

test("silent: fails a widget that took the port and never answered, in the host's time", async () => {
  const { element, phrase, frame, fails, loaded } = await paper();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  element.widget = widgetOf("/conformance/silent.html", "silent");
  await settle();
  expect(phrase.getAttribute("aria-busy")).toBe("true");
  expect(await until(() => loaded() >= 1)).toBe(true);
  // Time for the document's script to take the port.
  await until(() => false, 300);
  vi.advanceTimersByTime(READY_WITHIN - 1);
  expect(element.widgetStatus).toBe("loading");
  vi.advanceTimersByTime(1);
  expect(element.widgetStatus).toBe("failed");
  expect(fails).toEqual(["silent"]);
  expect(frame()).toBeNull();
  expect(phrase.hidden).toBe(false);
  expect(phrase.textContent).toBe("The widget could not be shown");
  expect(phrase.getAttribute("role")).toBe("status");
});

test("late: waits for ready at least five seconds, and shows the widget once it comes", async () => {
  const { element, phrase, fails, loaded } = await paper();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  element.widget = widgetOf("/conformance/late.html", "late");
  expect(await until(() => loaded() >= 1)).toBe(true);
  // Five seconds and more of the host's clock before the widget answers, two of real time later.
  vi.advanceTimersByTime(READY_WITHIN - 100);
  expect(element.widgetStatus).toBe("loading");
  expect(phrase.getAttribute("aria-busy")).toBe("true");
  expect(await until(() => element.widgetStatus !== "loading")).toBe(true);
  expect(element.widgetStatus).toBe("ready");
  expect(fails).toEqual([]);
  await settle();
  expect(phrase.hidden).toBe(true);
});

test("malformed: fails a widget whose ready the schema refuses", async () => {
  const { element, frame, fails, phrase } = await paper();
  element.widget = widgetOf("/conformance/malformed.html", "malformed");
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("failed");
  expect(fails).toEqual(["refused"]);
  expect(frame()).toBeNull();
  expect(phrase.textContent).toBe("The widget could not be shown");
});

test("inside: takes a widget that navigates within the widgets' domain for gone", async () => {
  const { element, frame, fails, phrase } = await paper();
  element.widget = widgetOf("/conformance/inside.html", "inside");
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("failed");
  expect(fails).toEqual(["navigated"]);
  expect(frame()).toBeNull();
  expect(phrase.textContent).toBe("The widget could not be shown");
});

test("outside: fails a widget that navigates outside the widgets' domain", async () => {
  const { element, fails, frame, loaded } = await paper();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  element.widget = widgetOf("/conformance/outside.html", "outside");
  expect(await until(() => loaded() >= 1)).toBe(true);
  // An engine that loads an error document in its place fails it at that load; one that fires no
  // load, once its time for ready has passed.
  if (!(await until(() => element.widgetStatus === "failed", 2_000))) {
    vi.advanceTimersByTime(READY_WITHIN);
  }
  expect(element.widgetStatus).toBe("failed");
  expect(["navigated", "silent"]).toContain(fails[0]);
  expect(fails.length).toBe(1);
  expect(frame()).toBeNull();
});

test("chatter: closes a widget at once, and takes nothing it posts after", async () => {
  // Closed as its document loads: the host's connect has gone, the widget is about to post.
  let close = (): void => undefined;
  const { element, frame, fails, phrase } = await paper(() => close());
  close = () => element.closeWidget();
  element.widget = widgetOf("/conformance/chatter.html", "chatter");
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("closed");
  expect(frame()).toBeNull();
  await until(() => false, 300);
  expect(element.widgetStatus).toBe("closed");
  expect(fails).toEqual([]);
  expect(phrase.textContent).toBe("This widget is no longer available");
  expect(phrase.getAttribute("role")).toBe("status");
  // A call to a closed widget is sent nothing.
  expect(await element.callWidget([{ handle: "echo", arguments: {} }])).toEqual([
    { outcome: "unsent" },
  ]);
  element.closeWidget();
  expect(element.widgetStatus).toBe("closed");
});

test("closes a ready widget at once, a call it had not answered unsent, its phrase in the element's language", async () => {
  const { element, phrase, frame } = await ready();
  element.setAttribute("lang", "ru");
  const waiting = element.callWidget([{ handle: "echo", arguments: {} }]);
  element.closeWidget();
  expect(await waiting).toEqual([{ outcome: "unsent" }]);
  expect(frame()).toBeNull();
  expect(phrase.textContent).toBe("Этот виджет больше недоступен");
});

// The panel lies under the sheet's canvas, which axe takes for an image: it cannot tell the
// background of a phrase, whose contrast is this test's own.
test("its panel has no violation axe finds, loading, ready, failed or closed", async () => {
  const { element, phrase } = await paper();
  const readable = () => {
    const style = getComputedStyle(phrase);
    expect(contrast(style.color, style.backgroundColor)).toBeGreaterThanOrEqual(4.5);
  };
  // The skeleton has no words in sight.
  element.widget = widgetOf("/probe.html", "probe");
  await settle();
  await axeOf(element);
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  await axeOf(element);
  element.closeWidget();
  await settle();
  await axeOf(element, ["color-contrast"]);
  readable();
  element.widget = widgetOf("/conformance/malformed.html", "malformed");
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("failed");
  await settle();
  await axeOf(element, ["color-contrast"]);
  readable();
});

test("tells the widget the element's language as the protocol writes a tag", () => {
  expect(protocolLanguage(null)).toBe("en");
  expect(protocolLanguage("RU")).toBe("ru");
  expect(protocolLanguage("zh-hant-tw")).toBe("zh-Hant-TW");
  expect(protocolLanguage("es-419")).toBe("es-419");
  expect(protocolLanguage("de-DE-1996")).toBe("de");
  expect(protocolLanguage("x-private")).toBe("en");
  expect(protocolLanguage("")).toBe("en");
});

test("keeps a widget running that the consumer gives again in a new object, its state to go on from too", async () => {
  const { element, frame, states } = await ready();
  const iframe = frame();
  await element.callWidget([{ handle: "move", arguments: { cell: 1 } }]);
  const again = widgetOf("/probe.html", "probe", {
    resume: { state: states[0]?.state, version: 1 },
  });
  element.widget = again;
  expect(element.widget).toBe(again);
  expect(element.widgetStatus).toBe("ready");
  expect(frame()).toBe(iframe);
  // Another scene is another widget.
  element.widget = widgetOf("/probe.html", "probe", { scene: { cells: 4 } });
  expect(element.widgetStatus).toBe("loading");
});

test("brings a segment's widget back on the step its state stands on, and lays the same step once", async () => {
  const segment = {
    scenes: { start: { cells: 3 } },
    steps: [
      { scene: "start", moves: [] },
      { scene: "start", moves: [1] },
    ],
  };
  const { element, states, fails } = await ready({ scene: undefined, segment });
  // On the first step, which init lays, with no view set.
  await element.callWidget([{ handle: "move", arguments: { cell: 1 } }]);
  element.remove();
  document.body.append(element);
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  expect((await told(element)).told.resume).toEqual({
    state: { moves: 1, view: null },
    version: 1,
    view: { step: 0 },
  });
  // A step laid, a move on it, and the element back on the page: no view laid again.
  element.widgetView = { step: 1 };
  await expect.poll(() => states.length).toBe(2);
  element.widgetView = { step: 1 };
  await element.callWidget([{ handle: "move", arguments: { cell: 2 } }]);
  expect(states.length).toBe(3);
  element.remove();
  document.body.append(element);
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  const echo = await told(element);
  expect(echo.told.resume).toMatchObject({ version: 3, view: { step: 1 } });
  expect(echo.told.view).toBeUndefined();
  expect(states.length).toBe(3);
  expect(fails).toEqual([]);
});
