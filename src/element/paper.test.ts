import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { gridPath, thinned } from "../core/grid.js";
import type { View } from "../core/screen.js";
import { sheetTask, workedExample } from "../core/tasks.fixture.js";
import { axeOf } from "./axe.fixture.js";
import { type ExportedPaper, NovatrailCanvas, type TracingState } from "./index.js";
import {
  at,
  buttonOf,
  dotTiles,
  dotTilesOf,
  GRIP_MS,
  paperCrop,
  pin,
  screenshot,
  settle,
  upgraded,
} from "./pointer.fixture.js";
import { probe } from "./probe.js";

// A task from paper in a browser: the crop as tracing paper over a sheet of the learner's
// grid, dots as it comes, its grip and its button atop the tools, a stroke on it from its
// corner, and the work for checking with the task's crop beside it. The grid's button is
// tools.test.ts's.

const made: HTMLElement[] = [];
afterEach(() => {
  for (const element of made.splice(0)) element.remove();
});

async function paper(width = 500) {
  const element = document.createElement("novatrail-canvas");
  element.style.width = `${width}px`;
  document.body.append(element);
  made.push(element);
  const statement = await paperCrop();
  element.paper = { statement };
  pin(element);
  await settle();
  const root = element.shadowRoot;
  const canvas = root?.querySelector("canvas");
  const grip = root?.querySelector<HTMLButtonElement>("button.grip");
  if (!root || !canvas || !grip) throw new Error("the element has no tracing paper");
  // The paper shows, and takes strokes, once its picture is read.
  await expect.poll(() => grip.hidden).toBe(false);
  return { element, root, canvas, grip, statement, view: () => viewOf(element) };
}

function viewOf(element: HTMLElement): View {
  const { view } = probe(element);
  if (view === undefined) throw new Error("the element is not laid out");
  return view;
}

const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, bubbles: true };

/** A mouse's pointer event on the canvas at a point of the sheet, by a script. */
function sendOn(
  canvas: HTMLCanvasElement,
  view: () => View,
  type: string,
  [x, y]: [number, number],
  init: PointerEventInit,
) {
  canvas.dispatchEvent(new PointerEvent(type, { ...mouse, ...at(canvas, view(), x, y), ...init }));
}

/** A mouse's stroke on the canvas through the points of the sheet given, by a script. */
function write(canvas: HTMLCanvasElement, view: () => View, ...points: [number, number][]) {
  const send = (type: string, point: [number, number], init: PointerEventInit) =>
    sendOn(canvas, view, type, point, init);
  const [first, ...rest] = points;
  if (first === undefined) return;
  send("pointerdown", first, { button: 0, buttons: 1, pressure: 0.5 });
  for (const point of rest) send("pointermove", point, { buttons: 1, pressure: 0.5 });
  send("pointerup", rest.at(-1) ?? first, { button: 0, buttons: 0 });
}

test("shows a dotted sheet, the tracing paper, and its grip and button", async () => {
  const { element, root, grip } = await paper();
  expect(root.querySelector(".grid")?.classList.contains("dots")).toBe(true);
  expect(grip.getAttribute("aria-label")).toBe("Move the task");
  expect(grip.hidden).toBe(false);
  expect(buttonOf(element, "Hide the task").hidden).toBe(false);
  expect(root.querySelector(".tools")?.getAttribute("aria-label")).toBe("Task from paper buttons");
  // The tracing paper's layer shows the sheet by the view the others do.
  const matrix = (layer: string) => {
    const ctm = root.querySelector<SVGSVGElement>(`.stage > .${layer}`)?.getScreenCTM();
    return ctm && [ctm.a, ctm.d, ctm.e, ctm.f];
  };
  expect(matrix("tracing")).toEqual(matrix("template"));
  // The container is a region, by the kind's name, once it scrolls in a height of its own.
  element.style.height = "300px";
  await expect
    .poll(() => root.querySelector(".viewport")?.getAttribute("aria-label"))
    .toBe("Task from paper");
});

/**
 * A new task from paper on an element `width` × `height` CSS px, or as tall as its sheet, that
 * the consumer styles by `style`: the paper read, and where the element laid it on the screen.
 */
async function started(
  width: number,
  height: number | undefined,
  crop: Blob,
  { style = {}, task = {} }: { style?: Record<string, string>; task?: object } = {},
) {
  const element = document.createElement("novatrail-canvas");
  element.style.width = `${width}px`;
  if (height !== undefined) element.style.height = `${height}px`;
  for (const [name, value] of Object.entries(style)) element.style.setProperty(name, value);
  document.body.append(element);
  made.push(element);
  const changes: TracingState[] = [];
  element.addEventListener("tracingchange", (event) => changes.push(event.detail));
  element.paper = { statement: crop, ...task };
  const root = element.shadowRoot;
  const grip = root?.querySelector<HTMLButtonElement>("button.grip");
  const edge = root?.querySelector<SVGRectElement>(".tracing .edge");
  const bar = root?.querySelector<HTMLElement>(".tools:not(.row)");
  if (!root || !grip || !edge || !bar) throw new Error("the element has no tracing paper");
  await expect.poll(() => grip.hidden, { timeout: GRIP_MS }).toBe(false);
  await settle();
  await settle();
  const page = document.documentElement;
  const box = element.getBoundingClientRect();
  // Where the paper may lie: the element and the window, clear of the bar and the bands.
  const room = {
    left: Math.max(box.left, bar.getBoundingClientRect().right) + 16,
    right: Math.min(box.right, page.clientWidth) - 16,
    bottom: Math.min(box.bottom, page.clientHeight),
  };
  return { element, root, edge, changes, room, box };
}

/** A paper's edge on the screen within a pixel: Firefox's box of an SVG rect takes half its stroke. */
function nearEdge(edge: number, expected: number) {
  expect(Math.abs(edge - expected)).toBeLessThan(1);
}

/** A paper's size on the screen within its stroke, which Firefox's box takes on both sides. */
function nearSize(size: number, expected: number) {
  expect(Math.abs(size - expected)).toBeLessThan(1.5);
}

/** The right edge of the room `started` gives a paper on an element, as it is laid out now. */
function rightOf(element: HTMLElement): number {
  return Math.min(element.getBoundingClientRect().right, document.documentElement.clientWidth) - 16;
}

test("lays a new task's paper at the top right of the sheet in sight, at its own size on the screen, and tells of it", async () => {
  // A paper of 175 × 700 units on a sheet shown at 0.4 of its units: at 2.5, a CSS pixel a unit.
  const { element, edge, changes, room, box } = await started(400, 900, await paperCrop(50, 200));
  const paper = edge.getBoundingClientRect();
  expect(element.tracing?.scale).toBe(2.5);
  nearSize(paper.width, 175);
  nearSize(paper.height, 700);
  nearEdge(paper.right, room.right);
  // Its grip and its sign stand above it, within the element.
  nearEdge(paper.top, Math.max(box.top, 0) + 34);
  expect(paper.left).toBeGreaterThanOrEqual(room.left - 1);
  expect(changes.at(-1)).toBe(element.tracing);
  expect(changes.at(-1)?.at).not.toEqual([180, 60]);
});

test("lays a paper at scale 1 at most where the sheet is shown at its own size", async () => {
  const { element, edge } = await started(1000, 900, await paperCrop(50, 200));
  expect(element.tracing?.scale).toBe(1);
  nearSize(edge.getBoundingClientRect().height, 700);
});

test("lays a task's paper on a phone as wide as the room right of the bar, larger than its scale 1 there", async () => {
  // A module's picture as a consumer draws it for a phone, on a sheet shown at 0.39 of its units.
  const { element, edge, room } = await started(390, 844, await paperCrop(798, 1150));
  const paper = edge.getBoundingClientRect();
  const scale = element.tracing?.scale ?? 1;
  expect(scale).toBeGreaterThan(1);
  nearEdge(paper.right, room.right);
  expect(paper.left).toBeGreaterThanOrEqual(room.left - 1);
  // As large as fits: a hundredth more would cross the bar's room.
  expect((paper.width / scale) * (scale + 0.01)).toBeGreaterThan(room.right - room.left);
});

test("keeps the bar's room beside a paper laid while tools-hidden has the bar out of sight", async () => {
  const element = document.createElement("novatrail-canvas");
  element.style.width = "390px";
  element.style.height = "844px";
  element.toggleAttribute("tools-hidden", true);
  document.body.append(element);
  made.push(element);
  element.paper = { statement: await paperCrop(798, 1150) };
  const root = element.shadowRoot;
  const grip = root?.querySelector<HTMLButtonElement>("button.grip");
  await expect.poll(() => grip?.hidden, { timeout: GRIP_MS }).toBe(false);
  await settle();
  await settle();
  const edge = () => root?.querySelector(".tracing .edge")?.getBoundingClientRect().left ?? 0;
  const laid = edge();
  expect(root?.querySelector<HTMLElement>(".rail")?.hidden).toBe(true);
  element.removeAttribute("tools-hidden");
  await settle();
  await settle();
  const bar = root?.querySelector(".tools:not(.row)")?.getBoundingClientRect().right ?? 0;
  expect(bar).toBeGreaterThan(40);
  expect(edge()).toBe(laid);
  expect(laid).toBeGreaterThanOrEqual(bar + 15);
});

test("lays a paper too wide for the sheet in sight smaller, between the bar and the right edge", async () => {
  const { element, edge, room } = await started(400, 600, await paperCrop());
  const paper = edge.getBoundingClientRect();
  expect(element.tracing?.scale).toBeLessThan(1);
  expect(element.tracing?.scale).toBeGreaterThanOrEqual(0.4);
  expect(paper.left).toBeGreaterThanOrEqual(room.left - 1);
  nearEdge(paper.right, room.right);
  // As large as fits: a hundredth more would cross the bar's room.
  const scale = element.tracing?.scale ?? 1;
  expect((paper.width / scale) * (scale + 0.01)).toBeGreaterThan(room.right - room.left);
});

test("lays a paper too tall smaller, below the consumer's band and above its bars at the bottom", async () => {
  const style = { "--novatrail-canvas-top": "40px", "--novatrail-canvas-pad-bottom": "30px" };
  const { element, edge, room, box } = await started(600, 300, await paperCrop(50, 200), { style });
  const paper = edge.getBoundingClientRect();
  expect(element.tracing?.scale).toBeLessThan(1);
  nearEdge(paper.top, Math.max(box.top, 0) + 40 + 34);
  expect(paper.bottom).toBeLessThanOrEqual(Math.min(room.bottom, box.bottom - 30) + 1);
  nearEdge(paper.right, room.right);
});

test("lays a paper too tall above the room the consumer keeps over its bars for its cards, read as it lays it, the rail by the bars alone", async () => {
  const pad = { "--novatrail-canvas-pad-bottom": "80px" };
  const crop = await paperCrop(50, 200);
  const rail = (root: ShadowRoot) => root.querySelector(".rail")?.getBoundingClientRect().height;
  // Without the room, as low as the bars.
  const bare = await started(600, 440, crop, { style: pad });
  const floor = Math.min(bare.room.bottom, bare.box.bottom - 80);
  expect(bare.edge.getBoundingClientRect().bottom).toBeGreaterThan(floor - 120);
  const height = rail(bare.root);
  bare.element.remove();
  // A length of any unit: 7.5rem is 120 CSS px.
  const style = { ...pad, "--novatrail-canvas-card-room": "7.5rem" };
  const { element, root, edge, changes, room, box } = await started(600, 440, crop, { style });
  const below = Math.min(room.bottom, box.bottom - 80) - 120;
  expect(element.tracing?.scale).toBeLessThan(1);
  expect(element.tracing?.scale).toBeGreaterThan(0.4);
  expect(edge.getBoundingClientRect().bottom).toBeLessThanOrEqual(below + 1);
  // As large as fits: a hundredth more would reach into the room.
  const scale = element.tracing?.scale ?? 1;
  const { top, height: tall } = edge.getBoundingClientRect();
  expect(top + (tall / scale) * (scale + 0.01)).toBeGreaterThan(below);
  expect(rail(root)).toBe(height);
  // A room changed after the paper is laid moves nothing.
  const told = changes.length;
  const laid = element.tracing;
  element.style.setProperty("--novatrail-canvas-card-room", "0px");
  await settle();
  await settle();
  expect(element.tracing).toBe(laid);
  expect(changes.length).toBe(told);
  // The next laying, by a new size, reads it anew: the paper reaches down to the bars.
  element.style.width = "580px";
  await expect.poll(() => edge.getBoundingClientRect().bottom).toBeGreaterThan(below + 1);
  expect(changes.length).toBeGreaterThan(told);
});

test("lays the paper anew as the element's size changes, till the learner writes", async () => {
  const { element, root, edge, changes } = await started(380, 500, await paperCrop());
  element.style.width = "300px";
  await expect
    .poll(() => Math.abs(edge.getBoundingClientRect().right - rightOf(element)))
    .toBeLessThan(1);
  const told = changes.length;
  expect(changes.at(-1)).toBe(element.tracing);
  const canvas = root.querySelector("canvas");
  if (!canvas) throw new Error("the element has no canvas");
  const view = () => viewOf(element);
  write(canvas, view, [20, 900], [40, 920]);
  expect(element.history).toHaveLength(1);
  const kept = element.tracing;
  element.style.width = "380px";
  await settle();
  await settle();
  expect(element.tracing).toBe(kept);
  expect(changes.length).toBe(told);
});

test("lays the chosen paper's bar of scale above the consumer's bars at the bottom, over the paper when it reaches them", async () => {
  const style = { "--novatrail-canvas-pad-bottom": "60px" };
  const { element, root, edge, box } = await started(600, 420, await paperCrop(50, 200), { style });
  const grip = root.querySelector<HTMLButtonElement>("button.grip");
  const bar = root.querySelector<HTMLElement>(".tracing-scale");
  if (!grip || !bar) throw new Error("no grip or bar");
  const { left, top } = grip.getBoundingClientRect();
  const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, bubbles: true };
  const where = { clientX: left + 10, clientY: top + 10 };
  grip.dispatchEvent(
    new PointerEvent("pointerdown", { ...mouse, ...where, button: 0, buttons: 1 }),
  );
  grip.dispatchEvent(new PointerEvent("pointerup", { ...mouse, ...where, button: 0, buttons: 0 }));
  await settle();
  expect(bar.hidden).toBe(false);
  const shown = bar.getBoundingClientRect();
  const paper = edge.getBoundingClientRect();
  expect(shown.bottom).toBeLessThanOrEqual(
    Math.min(box.bottom, document.documentElement.clientHeight) - 60,
  );
  expect(shown.top).toBeGreaterThan(paper.top);
  // Smaller, with room under it: the bar under the paper.
  const at = element.tracing?.at ?? [180, 60];
  element.tracing = { at, hidden: false, scale: 0.4 };
  await settle();
  expect(bar.getBoundingClientRect().top).toBeGreaterThan(edge.getBoundingClientRect().bottom);
});

test("keeps a place the consumer gives, and tells nothing of it", async () => {
  const element = document.createElement("novatrail-canvas");
  element.style.width = "400px";
  document.body.append(element);
  made.push(element);
  const changes: TracingState[] = [];
  element.addEventListener("tracingchange", (event) => changes.push(event.detail));
  element.paper = { statement: await paperCrop() };
  element.tracing = { at: [100, 100], hidden: false, scale: 1.5 };
  const grip = element.shadowRoot?.querySelector<HTMLButtonElement>("button.grip");
  await expect.poll(() => grip?.hidden, { timeout: GRIP_MS }).toBe(false);
  await settle();
  expect(element.tracing).toEqual({ at: [100, 100], hidden: false, scale: 1.5 });
  expect(changes).toEqual([]);
});

test("lays a module's paper whole with its options' button, the place it told given back", async () => {
  const element = document.createElement("novatrail-canvas");
  element.style.width = "600px";
  element.style.height = "260px";
  document.body.append(element);
  made.push(element);
  // As a consumer that keeps the place told and renders it back.
  element.addEventListener("tracingchange", (event) => {
    element.tracing = event.detail;
  });
  element.paper = { statement: await paperCrop(), source: "module", options: ["7", "8"] };
  const root = element.shadowRoot;
  const grip = root?.querySelector<HTMLButtonElement>("button.grip");
  const edge = root?.querySelector<SVGRectElement>(".tracing .edge");
  const reveal = root?.querySelector<HTMLElement>(".tracing-choices .reveal");
  if (!grip || !edge || !reveal) throw new Error("the element has no tracing paper");
  await expect.poll(() => grip.hidden, { timeout: GRIP_MS }).toBe(false);
  const bottom = Math.min(
    element.getBoundingClientRect().bottom,
    document.documentElement.clientHeight,
  );
  await expect.poll(() => edge.getBoundingClientRect().bottom).toBeLessThanOrEqual(bottom + 1);
  await settle();
  // The options' button lies on the paper: the paper took its room.
  expect(reveal.getBoundingClientRect().bottom).toBeLessThanOrEqual(
    edge.getBoundingClientRect().bottom + 1,
  );
});

/** The options' button of a module's paper pressed, and the paper as it then lies: as it did. */
async function opened(root: ShadowRoot, edge: SVGRectElement) {
  const reveal = root.querySelector<HTMLButtonElement>(".tracing-choices .reveal");
  if (!reveal) throw new Error("no options' button");
  reveal.click();
  await settle();
  await settle();
  await settle();
  return edge.getBoundingClientRect();
}

const FIVE = ["December", "January", "February", "September", "November"];

/** The options' chips of a module's paper on the screen. */
function chipsOf(root: ShadowRoot): DOMRect[] {
  const chips = root.querySelectorAll(".tracing-choices .options button");
  return [...chips].map((chip) => chip.getBoundingClientRect());
}

/** Whether each of `count` chips is as large as a finger takes on the screen, 44 × 44 CSS px. */
function fingerSized(chips: readonly DOMRect[], count: number): boolean {
  return (
    chips.length === count && chips.every((chip) => chip.width > 43.999 && chip.height > 43.999)
  );
}

test("opens a module's options on a phone no smaller than a finger takes, in the consumer's letters, a chip of one letter too, and scales them with the paper after", async () => {
  const style = { "--novatrail-canvas-paper-letters": "22.06" };
  const task = { source: "module", options: ["A", "B", "C", "D", "E"] };
  const { element, root, edge, room } = await started(390, 844, await paperCrop(798, 1150), {
    style,
    task,
  });
  const scale = element.tracing?.scale ?? 1;
  const paper = await opened(root, edge);
  expect(element.tracing?.scale).toBe(scale);
  expect(fingerSized(chipsOf(root), 5)).toBe(true);
  for (const chip of chipsOf(root)) expect(chip.bottom).toBeLessThan(paper.bottom);
  expect(paper.bottom).toBeLessThanOrEqual(room.bottom);
  // The learner's own scale makes them smaller, as the paper.
  const first = chipsOf(root)[0];
  root.querySelector<HTMLElement>(".tracing-scale button")?.click();
  await settle();
  const by = (element.tracing?.scale ?? 1) / scale;
  expect(by).toBeLessThan(0.9);
  const less = chipsOf(root)[0];
  if (first === undefined || less === undefined) throw new Error("no chips");
  expect(Math.abs(less.height - first.height * by)).toBeLessThan(0.5);
  // A paper the consumer lays at a scale comes at it: they are a finger's size on it.
  element.tracing = { ...(element.tracing ?? { at: [0, 0], hidden: false }), scale: scale / 2 };
  await settle();
  expect(fingerSized(chipsOf(root), 5)).toBe(true);
});

test("keeps a module's chips within a paper narrower than a finger's size of them", async () => {
  const task = { source: "module", options: ["A", "B"] };
  const { root, edge } = await started(600, 900, await paperCrop(10, 200), { task });
  const paper = await opened(root, edge);
  const chips = chipsOf(root);
  expect(chips).toHaveLength(2);
  for (const chip of chips) {
    expect(chip.left).toBeGreaterThanOrEqual(paper.left - 1);
    expect(chip.right).toBeLessThanOrEqual(paper.right + 1);
  }
  const span = root.querySelector(".tracing-choices .options button > span");
  expect(span?.getBoundingClientRect().right).toBeLessThanOrEqual(paper.right + 1);
});

test("opens a module's chips as large in the paper's units on a sheet the learner zoomed out", async () => {
  const task = { source: "module", options: ["A", "B"] };
  const units = async (zoomed: boolean) => {
    const { element, root, edge } = await started(390, 844, await paperCrop(798, 1150), { task });
    if (zoomed) {
      buttonOf(element, "Zoom out").click();
      await settle();
      await settle();
    }
    await opened(root, edge);
    const chip = root.querySelector<HTMLElement>(".tracing-choices .options button");
    if (chip === null) throw new Error("no chips");
    const size = [chip.offsetHeight, chip.getBoundingClientRect().height] as const;
    // The zoom is the page's: the next test starts at its own.
    if (zoomed) buttonOf(element, "Zoom in").click();
    await settle();
    element.remove();
    return size;
  };
  const [plain, shown] = await units(false);
  const [zoomed, smaller] = await units(true);
  expect(plain).toBeGreaterThan(0);
  expect(zoomed).toBe(plain);
  expect(smaller).toBeLessThan(shown);
});

test("lays a module's paper whole with the room of its options over the bars at the bottom, each a finger's size, and keeps it and the sheet as they are as they open", async () => {
  const style = { "--novatrail-canvas-pad-bottom": "30px" };
  const task = { source: "module", options: FIVE };
  const { element, root, edge, changes, room, box } = await started(
    600,
    320,
    await paperCrop(100, 40),
    { style, task },
  );
  const shut = edge.getBoundingClientRect();
  const lies = element.tracing;
  expect(shut.bottom).toBeLessThanOrEqual(Math.min(room.bottom, box.bottom - 30) + 1);
  // Smaller than the paper alone would lie, whose options take what their size asks for.
  expect(lies?.scale).toBeLessThan(1);
  expect(lies?.scale).toBeGreaterThan(0.4);
  const told = changes.length;
  const paper = await opened(root, edge);
  expect(element.tracing).toBe(lies);
  expect(changes.length).toBe(told);
  expect(paper).toEqual(shut);
  expect(fingerSized(chipsOf(root), FIVE.length)).toBe(true);
  for (const chip of chipsOf(root)) expect(chip.bottom).toBeLessThan(paper.bottom);
});

test("what the learner wrote on the sheet right under a module's paper lies clear of its options as they open", async () => {
  const task = { source: "module", options: [...FIVE, "October", "August"] };
  const { element, root, edge } = await started(600, 800, await paperCrop(200, 50), { task });
  const canvas = root.querySelector("canvas") as HTMLCanvasElement;
  const { bottom, left } = edge.getBoundingClientRect();
  const { view } = probe(element);
  if (view === undefined) throw new Error("the element is not laid out");
  const host = canvas.getBoundingClientRect();
  const y = (bottom + 6 - host.top) / view.k + view.vy;
  const x = (left + 60 - host.left) / view.k + view.vx;
  write(canvas, () => viewOf(element), [x, y], [x + 80, y]);
  expect(element.history).toHaveLength(1);
  await settle();
  await opened(root, edge);
  const choices = root.querySelector(".tracing-choices")?.getBoundingClientRect();
  expect(chipsOf(root)).toHaveLength(7);
  expect(choices?.bottom).toBeLessThan(bottom + 6);
  expect(edge.getBoundingClientRect().bottom).toBeLessThan(bottom + 6);
  expect(root.elementFromPoint(left + 80, bottom + 6)).toBe(canvas);
});

/** A tablet's window, in which a paper lies at its own size. */
async function tablet() {
  await page.viewport(1200, 900);
  onTestFinished(() => page.viewport(414, 896));
}
/** A line the learner writes on the sheet right under the paper: where it lies, sheet units. */
function underline(element: NovatrailCanvas, root: ShadowRoot, edge: SVGRectElement) {
  const canvas = root.querySelector("canvas") as HTMLCanvasElement;
  const { bottom, left } = edge.getBoundingClientRect();
  const { view } = probe(element);
  if (view === undefined) throw new Error("the element is not laid out");
  const host = canvas.getBoundingClientRect();
  const y = (bottom + 6 - host.top) / view.k + view.vy;
  const x = (left + 60 - host.left) / view.k + view.vx;
  write(canvas, () => viewOf(element), [x, y], [x + 80, y]);
  return y;
}
/** How far down the sheet the paper reaches with the room of its options, sheet units. */
function footOf(element: NovatrailCanvas, root: ShadowRoot, edge: SVGRectElement): number {
  const { view } = probe(element);
  if (view === undefined) throw new Error("the element is not laid out");
  const host = (root.querySelector("canvas") as HTMLCanvasElement).getBoundingClientRect();
  const choices = root.querySelector(".tracing-choices")?.getBoundingClientRect();
  const { bottom } = edge.getBoundingClientRect();
  expect(Math.abs((choices?.bottom ?? 0) - bottom)).toBeLessThan(1);
  return (bottom - host.top) / view.k + view.vy;
}

test("a window made narrower makes a module's options no larger than leaves what the learner wrote right under them in sight", async () => {
  await tablet();
  const task = { source: "module", options: [...FIVE, "October", "August"] };
  const { element, root, edge } = await started(1000, 800, await paperCrop(200, 50), { task });
  const wrote = underline(element, root, edge);
  expect(element.history).toHaveLength(1);
  const lies = element.tracing;
  element.style.width = "390px";
  // As app does for a paper beside work: it stays where it lies.
  const hold = (event: Event) => event.stopImmediatePropagation();
  window.addEventListener("tracingchange", hold, true);
  await settle();
  await settle();
  if (lies !== undefined) element.tracing = { ...lies };
  await settle();
  await settle();
  window.removeEventListener("tracingchange", hold, true);
  expect(footOf(element, root, edge)).toBeLessThan(wrote);
  await opened(root, edge);
  expect(footOf(element, root, edge)).toBeLessThan(wrote);
});

test("a task opened again with its paper made smaller has its options clear of what was written under them, its history given after its place", async () => {
  await tablet();
  const task = { source: "module", options: [...FIVE, "October", "August"] };
  // Letters so small that the chips are as large as a finger alone asks.
  const style = { "--novatrail-canvas-paper-letters": "6" };
  const crop = await paperCrop(200, 50);
  const first = await started(1000, 800, crop, { task, style });
  const smaller = first.root.querySelector<HTMLElement>(".tracing-scale button");
  for (let n = 0; n < 4; n += 1) smaller?.click();
  await settle();
  const wrote = underline(first.element, first.root, first.edge);
  const { tracing, history } = first.element;
  expect(tracing?.scale).toBeLessThan(0.8);
  first.element.remove();
  const { element, root, edge } = await started(1000, 800, crop, { task, style });
  element.tracing = tracing === undefined ? undefined : { ...tracing };
  element.history = history;
  await settle();
  await settle();
  expect(footOf(element, root, edge)).toBeLessThan(wrote);
});

test("options that come after their paper is laid lay it anew, with their room over the bars", async () => {
  await tablet();
  const style = { "--novatrail-canvas-pad-bottom": "100px" };
  const crop = await paperCrop(100, 70);
  const { element, root, edge } = await started(1000, 620, crop, {
    style,
    task: { source: "module" },
  });
  element.paper = { statement: crop, source: "module", options: [...FIVE, "October", "August"] };
  await settle();
  await settle();
  const floor = element.getBoundingClientRect().bottom - 100;
  expect(edge.getBoundingClientRect().bottom).toBeLessThanOrEqual(floor + 1);
  expect(fingerSized(chipsOf(root), 7)).toBe(true);
});

test("a stroke begun on a module's paper ends at the room of its options, which would hide it", async () => {
  await tablet();
  const task = { source: "module", options: ["A", "B", "C"] };
  const { element, root, edge } = await started(1000, 800, await paperCrop(200, 50), { task });
  const canvas = root.querySelector("canvas") as HTMLCanvasElement;
  const band = root.querySelector(".tracing-choices")?.getBoundingClientRect();
  const { view } = probe(element);
  if (view === undefined || band === undefined) throw new Error("the element is not laid out");
  const host = canvas.getBoundingClientRect();
  const on = (x: number, y: number): [number, number] => [
    (x - host.left) / view.k + view.vx,
    (y - host.top) / view.k + view.vy,
  ];
  write(
    canvas,
    () => viewOf(element),
    on(band.left + 50, band.top - 30),
    on(band.left + 60, band.bottom - 5),
  );
  const [event] = element.history;
  if (event?.kind !== "write" || element.tracing === undefined) throw new Error("no stroke");
  const scale = element.tracing.scale ?? 1;
  const head = (on(0, band.top)[1] - element.tracing.at[1]) / scale;
  expect(event.on).toBe("tracing");
  const ends = Math.max(...event.stroke.points.map(({ y }) => y));
  expect(Math.abs(ends - head)).toBeLessThan(1);
  expect(edge.getBoundingClientRect().bottom).toBeGreaterThan(band.top);
});

test("a copy of the place the learner scaled the paper to redraws its edge with its options", async () => {
  await tablet();
  const task = { source: "module", options: [...FIVE, "October", "August"] };
  const { element, root, edge } = await started(1000, 800, await paperCrop(200, 50), {
    task,
    style: { "--novatrail-canvas-paper-letters": "6" },
  });
  root.querySelector<HTMLElement>(".tracing-scale button")?.click();
  await settle();
  const lies = element.tracing;
  const { height } = edge.getBoundingClientRect();
  if (lies !== undefined) element.tracing = { ...lies };
  await settle();
  expect(element.tracing).toBe(lies);
  expect(edge.getBoundingClientRect().height).toBeGreaterThan(height);
  footOf(element, root, edge);
});

test("gives the tutor the room of a module's options as a part of the paper, grey in the crop and not free", async () => {
  await tablet();
  const task = { source: "module", options: [...FIVE, "October", "August"] };
  const { element, root, edge } = await started(1000, 800, await paperCrop(200, 90), { task });
  // The sheet in sight ends in the middle of the band.
  const band = root.querySelector(".tracing-choices")?.getBoundingClientRect() as DOMRect;
  const middle = band.top + band.height / 2;
  const cover = { bottom: element.getBoundingClientRect().bottom - middle };
  const { free, submission, png } = await element.exportForDrawing(cover);
  const [top, left, bottom, right] = submission.crop.sheetBox;
  const { view } = probe(element);
  if (view === undefined) throw new Error("the element is not laid out");
  const scale = submission.crop.width / (right - left);
  const foot = footOf(element, root, edge);
  expect(bottom).toBeLessThan(foot);
  expect(top + (free?.below?.from ?? 0) / scale).toBeGreaterThanOrEqual(foot);
  const image = await createImageBitmap(png);
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width: image.width, height: image.height });
  const context = canvas.getContext("2d") as CanvasRenderingContext2D;
  context.drawImage(image, 0, 0);
  const host = (root.querySelector("canvas") as HTMLCanvasElement).getBoundingClientRect();
  const x = ((band.left + band.width / 2 - host.left) / view.k + view.vx - left) * scale;
  const y = ((band.top + 6 - host.top) / view.k + view.vy - top) * scale;
  expect([...context.getImageData(x, y, 1, 1).data]).toEqual([245, 245, 247, 255]);
});

test("keeps a module's options a finger's size in a window made narrower, its paper written beside", async () => {
  await tablet();
  const task = { source: "module", options: ["A", "B", "C"] };
  const { element, root, edge } = await started(1000, 800, await paperCrop(200, 50), { task });
  const canvas = root.querySelector("canvas") as HTMLCanvasElement;
  write(canvas, () => viewOf(element), [100, 500], [180, 500]);
  element.style.width = "390px";
  await settle();
  await settle();
  await settle();
  expect(fingerSized(chipsOf(root), 3)).toBe(true);
  const { bottom } = edge.getBoundingClientRect();
  for (const chip of chipsOf(root)) expect(chip.bottom).toBeLessThan(bottom);
  const lies = element.tracing;
  await opened(root, edge);
  expect(element.tracing).toBe(lies);
  expect(edge.getBoundingClientRect().bottom).toBe(bottom);
});

test("keeps a module's paper as it lies when its options open within the room", async () => {
  const task = { source: "module", options: FIVE };
  const { element, root, edge, changes } = await started(400, 800, await paperCrop(200, 50), {
    task,
  });
  const shut = edge.getBoundingClientRect();
  const state = element.tracing;
  const told = changes.length;
  const paper = await opened(root, edge);
  expect(element.tracing).toBe(state);
  expect(paper.height).toBe(shut.height);
  nearEdge(paper.top, shut.top);
  expect(changes.length).toBe(told);
});

describe("a module's task too tall for the room at letters a child reads", () => {
  afterEach(async () => {
    await page.viewport(414, 896);
  });
  /** The letters of a statement app draws for a phone, 797 px wide: 44 of its px. */
  const PHONE = { "--novatrail-canvas-paper-letters": "22.08" };
  const PAD = { "--novatrail-canvas-pad-bottom": "80px" };
  /** The size of the statement's letters on the screen, CSS px. */
  const lettersOn = (edge: Element, letters = 22.08) =>
    (edge.getBoundingClientRect().width * letters) / 400;
  const viewportOf = (root: ShadowRoot) => {
    const viewport = root.querySelector<HTMLElement>(".viewport");
    if (!viewport) throw new Error("the element has no viewport");
    return viewport;
  };

  test("comes with its words 12 px high, its first ones in sight under the grip, and runs on below, where a scroll brings its end", async () => {
    const task = { source: "module" };
    const crop = await paperCrop(797, 3600);
    const { element, root, edge, changes, room, box } = await started(390, 800, crop, {
      style: { ...PHONE, ...PAD },
      task,
    });
    // Whole, its letters would be under 9 px.
    expect(lettersOn(edge)).toBeGreaterThanOrEqual(11.9);
    expect(lettersOn(edge)).toBeLessThan(12.4);
    const paper = edge.getBoundingClientRect();
    nearEdge(paper.top, Math.max(box.top, 0) + 34);
    nearEdge(paper.right, room.right);
    expect(paper.bottom).toBeGreaterThan(room.bottom);
    expect(changes.at(-1)).toBe(element.tracing);
    viewportOf(root).scrollTop = paper.bottom - (room.bottom - 80) + 1;
    await settle();
    expect(edge.getBoundingClientRect().bottom).toBeLessThanOrEqual(room.bottom - 80 + 1);
  });

  test("a photo of a tall task, whose letters no one measured, a paper whose letters the consumer did not say, and one that fits come as they did, whole", async () => {
    const tall = await paperCrop(797, 3600);
    for (const [crop, options] of [
      [tall, { style: { ...PHONE, ...PAD } }],
      [tall, { style: PAD, task: { source: "module" } }],
      [await paperCrop(797, 1000), { style: { ...PHONE, ...PAD }, task: { source: "module" } }],
    ] as const) {
      const { element, edge, room } = await started(390, 800, crop, options);
      expect(edge.getBoundingClientRect().bottom).toBeLessThanOrEqual(room.bottom - 80 + 1);
      element.remove();
    }
  });

  test("is no wider than the room, though its words are smaller then", async () => {
    // Letters of 8 four-hundredths: 12 px would take a paper 600 px wide.
    const style = { "--novatrail-canvas-paper-letters": "8" };
    const task = { source: "module" };
    const crop = await paperCrop(797, 3600);
    const { edge, room } = await started(390, 800, crop, { style, task });
    const paper = edge.getBoundingClientRect();
    expect(paper.left).toBeGreaterThanOrEqual(room.left - 1);
    nearEdge(paper.right, room.right);
  });

  test("its options, scrolled to and opened, move nothing, the words no smaller; opened as it comes, they leave its first words in sight", async () => {
    // Without the room of its options it would fit at larger letters; with it, not at 12 px.
    const crop = await paperCrop(797, 2400);
    const style = { ...PHONE, ...PAD };
    const shut = await started(390, 800, crop, {
      style,
      task: { source: "module", options: FIVE },
    });
    const floor = shut.room.bottom - 80;
    const start = shut.edge.getBoundingClientRect();
    expect(start.bottom).toBeGreaterThan(floor + 1);
    // The learner scrolls to the button, at the paper's end.
    viewportOf(shut.root).scrollTop = start.bottom - floor;
    await settle();
    const before = shut.edge.getBoundingClientRect();
    const paper = await opened(shut.root, shut.edge);
    expect(lettersOn(shut.edge)).toBeGreaterThanOrEqual(11.9);
    expect(paper).toEqual(before);
    for (const chip of chipsOf(shut.root)) expect(chip.bottom).toBeLessThanOrEqual(floor + 1);
    shut.element.remove();
    const open = await started(390, 800, crop, {
      style,
      task: { source: "module", options: FIVE, optionsOpen: true },
    });
    await expect.poll(() => chipsOf(open.root).length).toBe(FIVE.length);
    await settle();
    await settle();
    expect(lettersOn(open.edge)).toBeGreaterThanOrEqual(11.9);
    expect(viewportOf(open.root).scrollTop).toBe(0);
    nearEdge(open.edge.getBoundingClientRect().top, Math.max(open.box.top, 0) + 34);
  });

  test("its options, asked for by the keyboard on an element as tall as its sheet, come into sight by the page's scroll", async () => {
    await page.viewport(390, 800);
    const { element, root, edge } = await started(390, undefined, await paperCrop(797, 2600), {
      style: PHONE,
      task: { source: "module", options: FIVE },
    });
    // The focus goes to the last, the one chosen.
    element.chosen = FIVE.length - 1;
    const reveal = root.querySelector<HTMLButtonElement>(".tracing-choices .reveal");
    reveal?.focus({ preventScroll: true });
    await opened(root, edge);
    expect(scrollY).toBeGreaterThan(0);
    const option = root.activeElement?.getBoundingClientRect();
    expect(chipsOf(root)).toHaveLength(FIVE.length);
    expect(option?.bottom).toBeLessThanOrEqual(innerHeight + 1);
    scrollTo(0, 0);
  });

  test.each(["off the page", "out of sight"])(
    "read while the element is %s, comes as any other once it is there",
    async (where) => {
      // A phone on its side, the consumer's band over its top: the paper not laid yet lies as one
      // scrolled down does, its top above the room and its bottom below it.
      await page.viewport(844, 390);
      const crop = await paperCrop(797, 3600);
      const element = document.createElement("novatrail-canvas");
      element.style.width = "844px";
      element.style.height = "390px";
      const band = { "--novatrail-canvas-top": "60px" };
      for (const [name, value] of Object.entries({ ...PHONE, ...PAD, ...band })) {
        element.style.setProperty(name, value);
      }
      made.push(element);
      if (where === "out of sight") {
        element.style.display = "none";
        document.body.append(element);
      }
      const decode = vi.spyOn(HTMLImageElement.prototype, "decode");
      element.paper = { statement: crop, source: "module" };
      await expect.poll(() => decode.mock.results.length).toBe(1);
      await decode.mock.results[0]?.value;
      decode.mockRestore();
      // The picture's pixels are read after it is decoded.
      await settle();
      await settle();
      element.style.display = "";
      if (where === "off the page") document.body.append(element);
      const edge = element.shadowRoot?.querySelector(".tracing .edge");
      if (!edge) throw new Error("the element has no tracing paper");
      await expect.poll(() => lettersOn(edge)).toBeGreaterThanOrEqual(11.9);
      await settle();
      expect(lettersOn(edge)).toBeLessThan(12.4);
      const paper = edge.getBoundingClientRect();
      nearEdge(paper.top, Math.max(element.getBoundingClientRect().top, 60) + 34);
      nearEdge(paper.right, rightOf(element));
    },
  );

  test.each([false, true])(
    "stays under the eyes that read on as the window's height changes, as a phone's bar of the address does, written on or not: %s",
    async (written) => {
      const task = { source: "module" };
      const crop = await paperCrop(797, 3600);
      const { element, root, canvas, edge } = await phone(crop, { ...PHONE, ...PAD }, task);
      viewportOf(root).scrollTop = 300;
      await settle();
      if (written) {
        const { left, top } = canvas.getBoundingClientRect();
        const box = edge.getBoundingClientRect();
        const send = (type: string, x: number, buttons: number) =>
          canvas.dispatchEvent(
            new PointerEvent(type, {
              ...mouse,
              clientX: box.left + x,
              clientY: top + 200,
              button: 0,
              buttons,
              pressure: 0.5,
            }),
          );
        expect(left).toBeLessThan(box.left);
        send("pointerdown", 40, 1);
        send("pointermove", 80, 1);
        send("pointerup", 80, 0);
        await settle();
        expect(element.history).toHaveLength(1);
      }
      const at = edge.getBoundingClientRect().top;
      const state = element.tracing;
      await page.viewport(390, 740);
      await settle();
      await new Promise((resolve) => setTimeout(resolve, 0));
      await settle();
      nearEdge(edge.getBoundingClientRect().top, at);
      expect(element.tracing).toBe(state);
    },
  );

  /** A task on an element that fills a phone's window, as app's screen does, laid at the start. */
  async function phone(crop: Blob, style: Record<string, string>, task: object) {
    await page.viewport(390, 800);
    const fixed = { position: "fixed", inset: "0", width: "", height: "" };
    const made = await started(390, 800, crop, { style: { ...style, ...fixed }, task });
    const canvas = made.root.querySelector("canvas");
    if (!canvas) throw new Error("the element has no canvas");
    return { ...made, canvas };
  }
});

test("has no violation axe finds, the tracing paper shown and hidden", async () => {
  const { element } = await paper();
  await axeOf(element);
  buttonOf(element, "Hide the task").click();
  await settle();
  await axeOf(element);
});

test("takes no task, no example and no tracing state without the paper", async () => {
  const { element } = await paper();
  expect(() => {
    element.task = {
      id: "t",
      statement: [],
      canvas: { kind: "handwriting_sheet" },
      items: [],
    } as never;
  }).toThrow(TypeError);
  const bare = document.createElement("novatrail-canvas");
  made.push(bare);
  expect(() => {
    bare.tracing = { at: [0, 0], hidden: false };
  }).toThrow(TypeError);
  expect(() => {
    bare.paper = { statement: "a crop" } as never;
  }).toThrow(TypeError);
});

test("writes a stroke begun on the tracing paper from its corner, and one elsewhere on the sheet", async () => {
  const { element, canvas, view } = await paper();
  write(canvas, view, [300, 100], [320, 110]);
  write(canvas, view, [300, 900], [320, 910]);
  const writes = element.history.filter((event) => event.kind === "write");
  expect(writes.map((event) => ("on" in event ? event.on : undefined))).toEqual([
    "tracing",
    undefined,
  ]);
  const [onPaper] = writes;
  if (onPaper?.kind !== "write") throw new Error("no stroke");
  expect(onPaper.stroke.points[0]?.x).toBeCloseTo(120, 0);
  expect(element.filled).toEqual([[true]]);
});

test("a stroke written on the sheet under the tracing paper's marker leaves the canvas as a sheet drawn at once shows it", async () => {
  const { element, canvas, statement, view } = await paper();
  // A marker on the paper, across where the sheet's stroke will go.
  element.pens = { ...element.pens, pen: "marker" };
  write(canvas, view, [260, 100], [300, 104], [340, 100], [380, 104]);
  element.pens = { ...element.pens, pen: "pen" };
  await settle();
  // A pen's stroke begun on the sheet below the paper, up under the marker: each frame fills
  // the stroke and, over it, the paper's strokes in its rectangle.
  const send = (type: string, y: number, init: PointerEventInit) =>
    sendOn(canvas, view, type, [320, y], init);
  send("pointerdown", 900, { button: 0, buttons: 1, pressure: 0.5 });
  await settle();
  const filled: number[] = [];
  for (let y = 860; y >= 40; y -= 40) {
    const before = probe(element).fills;
    send("pointermove", y, { buttons: 1, pressure: 0.5 });
    await settle();
    filled.push(probe(element).fills - before);
  }
  // Far below the paper the stroke alone; once its outline reaches the marker, the marker too.
  expect(filled[0]).toBe(1);
  expect(filled.at(-1)).toBe(2);
  send("pointerup", 40, { button: 0, buttons: 0 });
  await settle();
  const writes = element.history.filter((event) => event.kind === "write");
  expect(writes.map((event) => ("on" in event ? event.on : undefined))).toEqual([
    "tracing",
    undefined,
  ]);

  const fresh = document.createElement("novatrail-canvas");
  fresh.style.width = "500px";
  document.body.append(fresh);
  made.push(fresh);
  fresh.paper = { statement };
  fresh.tracing = element.tracing;
  fresh.history = element.history;
  await settle();
  const freshCanvas = fresh.shadowRoot?.querySelector("canvas");
  const freshGrip = fresh.shadowRoot?.querySelector<HTMLButtonElement>("button.grip");
  if (!freshCanvas || !freshGrip) throw new Error("the element has no tracing paper");
  await expect.poll(() => freshGrip.hidden).toBe(false);
  await settle();
  const pixels = (of: HTMLCanvasElement) =>
    of.getContext("2d")?.getImageData(0, 0, of.width, of.height).data ?? new Uint8ClampedArray();
  const written = pixels(canvas);
  const whole = pixels(freshCanvas);
  expect(written.length).toBe(whole.length);
  // Chromium's and Firefox's rasterizer give the marker's smoothed edge, where the pen's
  // rectangle cuts it, up to 14 levels more or less than a painting of the whole does; the marker
  // filled twice there would be 40 off and more.
  let off = 0;
  for (let i = 0; i < whole.length; i++) {
    if (Math.abs((written[i] ?? 0) - (whole[i] ?? 0)) > 24) off++;
  }
  expect(off).toBe(0);
});

test("a stroke under way on the tracing paper shows where it goes, frame by frame", async () => {
  const { canvas, view } = await paper();
  const send = (type: string, x: number, init: PointerEventInit) =>
    sendOn(canvas, view, type, [x, 200], init);
  send("pointerdown", 220, { button: 0, buttons: 1, pressure: 0.5 });
  for (let x = 240; x <= 400; x += 20) {
    send("pointermove", x, { buttons: 1, pressure: 0.5 });
    await settle();
  }
  // The ink under way, in the device pixels of a point it has passed.
  const { k, vx, vy } = view();
  const scale = canvas.width / canvas.getBoundingClientRect().width;
  const alpha = canvas
    .getContext("2d")
    ?.getImageData(Math.floor((300 - vx) * k * scale), Math.floor((200 - vy) * k * scale), 1, 1)
    .data[3];
  expect(alpha).toBeGreaterThan(0);
  send("pointerup", 400, { button: 0, buttons: 0 });
});

test("hides and shows the tracing paper by its button, which tells", async () => {
  const { element, grip } = await paper();
  const told: TracingState[] = [];
  element.addEventListener("tracingchange", (event) => told.push(event.detail));
  buttonOf(element, "Hide the task").click();
  await settle();
  expect(element.tracing?.hidden).toBe(true);
  expect(grip.hidden).toBe(true);
  buttonOf(element, "Show the task").click();
  expect(told.map(({ hidden }) => hidden)).toEqual([true, false]);
  // The consumer's state tells nothing.
  element.tracing = { at: [100, 200], hidden: false };
  expect(told).toHaveLength(2);
  // Past the page it lies on the sheet still, which goes on as far as its reach.
  element.tracing = { at: [2000, 0], hidden: false };
  expect(element.tracing).toEqual({ at: [2000, 0], hidden: false, scale: 1 });
  expect(() => {
    element.tracing = { at: [10000, 0], hidden: false };
  }).toThrow(TypeError);
  expect(told).toHaveLength(2);
});

test("rules its sheet by the grid the consumer gives, dots as it comes, lines, squares or none, as far as the sheet goes, and tells nothing of it", async () => {
  const { element, root } = await paper();
  const grid = root.querySelector(".grid");
  const told: unknown[] = [];
  element.addEventListener("gridchange", (event) => told.push(event.detail));
  const extent = () => {
    const box = root.querySelector(".sheet")?.getBoundingClientRect();
    const { k } = viewOf(element);
    return { width: Math.round((box?.width ?? 0) / k), height: Math.round((box?.height ?? 0) / k) };
  };
  expect(element.grid).toBe("dots");
  // Dots are tiles of a pattern, and the path is empty.
  expect(grid?.getAttribute("d")).toBe("");
  // 25 units at k 0.5 are 12.5 px: the dots and the squares show every second, 25 px apart.
  expect(dotTilesOf(root)).toEqual(dotTiles(50, extent()));
  expect(grid?.classList.contains("dots")).toBe(true);
  for (const [given, path] of [
    ["lines", gridPath({ kind: "lines", step: 40 }, extent())],
    ["squares", gridPath({ kind: "squares", step: 50 }, extent())],
    ["blank", ""],
    ["dots", ""],
  ] as const) {
    element.grid = given;
    expect(element.grid).toBe(given);
    expect(grid?.getAttribute("d"), given).toBe(path);
    expect(grid?.classList.contains("dots"), given).toBe(given === "dots");
    expect(dotTilesOf(root), given).toEqual(given === "dots" ? dotTiles(50, extent()) : undefined);
  }
  // The bar's button says the grid the consumer gave.
  element.grid = "blank";
  expect(buttonOf(element, "Grid: blank").hidden).toBe(false);
  // Undefined changes nothing, and a grid of no name is a TypeError that changes nothing either.
  element.grid = undefined;
  expect(element.grid).toBe("blank");
  for (const bad of ["none", "Dots", 25, null]) {
    expect(() => {
      Reflect.set(element, "grid", bad);
    }).toThrow(
      /^the grid of <novatrail-canvas> is one of "dots", "lines", "blank", "squares", not /,
    );
  }
  expect(element.grid).toBe("blank");
  expect(told).toEqual([]);
  // The ruling follows the sheet as it grows past the page, by the ink on it.
  element.grid = "lines";
  const before = extent();
  element.history = [
    {
      kind: "write",
      t: 10,
      stroke: { id: 1, kind: "pen", points: [{ x: before.width + 500, y: 100, t: 0, p: 0.5 }] },
    },
  ];
  await settle();
  expect(extent().width).toBeGreaterThan(before.width);
  expect(grid?.getAttribute("d")).toBe(gridPath({ kind: "lines", step: 40 }, extent()));
});

test("thins its dots and squares as the sheet grows small on the screen, every ruling where the own step put one", async () => {
  const { element, root } = await paper(1000);
  const extent = () => {
    const box = root.querySelector(".sheet")?.getBoundingClientRect();
    const { k } = viewOf(element);
    return { width: Math.round((box?.width ?? 0) / k), height: Math.round((box?.height ?? 0) / k) };
  };
  // A tablet's width at the fit: every 25 units.
  expect(viewOf(element).k).toBeCloseTo(1, 6);
  expect(dotTilesOf(root)).toEqual(dotTiles(25, extent()));
  // A phone's: every 50, about 20 px.
  element.style.width = "393px";
  await settle();
  const k = viewOf(element).k;
  expect(thinned({ kind: "dots", step: 25 }, k).step).toBe(50);
  expect(dotTilesOf(root)).toEqual(dotTiles(50, extent()));
  element.grid = "squares";
  expect(root.querySelector(".grid")?.getAttribute("d")).toBe(
    gridPath({ kind: "squares", step: 50 }, extent()),
  );
  // Lines keep their step: they are a line's height.
  element.grid = "lines";
  expect(root.querySelector(".grid")?.getAttribute("d")).toBe(
    gridPath({ kind: "lines", step: 40 }, extent()),
  );
  // Wide again: every 25 once more.
  element.grid = "dots";
  element.style.width = "1000px";
  await settle();
  expect(dotTilesOf(root)).toEqual(dotTiles(25, extent()));
});

test("lays the sheet out past a tracing paper the consumer gives beyond it, by one view more, and back as it is given back", async () => {
  const { element, root } = await paper();
  const width = () => {
    const box = root.querySelector(".sheet")?.getBoundingClientRect();
    return Math.round((box?.width ?? 0) / viewOf(element).k);
  };
  const before = width();
  element.tracing = { at: [before - 100, 100], hidden: false };
  await settle();
  expect(width()).toBeGreaterThan(before);
  element.tracing = { at: [180, 60], hidden: false };
  await settle();
  expect(width()).toBe(before);
});

test("has a grid only while it shows a task from paper: none before it, a TypeError given then, the learner's kept for another crop, and dots again for a new task from paper", async () => {
  const bare = document.createElement("novatrail-canvas");
  document.body.append(bare);
  made.push(bare);
  expect(bare.grid).toBeUndefined();
  expect(() => {
    bare.grid = "lines";
  }).toThrow(/^<novatrail-canvas> shows no task from paper: its grid is given after the paper$/);
  bare.grid = undefined;
  expect(bare.grid).toBeUndefined();
  const { element } = await paper();
  element.grid = "squares";
  // Another crop in its place keeps the learner's grid.
  element.paper = { statement: await paperCrop(300, 60) };
  expect(element.grid).toBe("squares");
  element.paper = undefined;
  expect(element.grid).toBeUndefined();
  element.paper = { statement: await paperCrop() };
  expect(element.grid).toBe("dots");
  // A grid given before the element is upgraded comes after its paper.
  const early = upgraded(made, { paper: { statement: await paperCrop() }, grid: "lines" });
  expect(early.grid).toBe("lines");
});

test("ends a stroke under way on the tracing paper when the paper is hidden", async () => {
  const { element, canvas, view } = await paper();
  sendOn(canvas, view, "pointerdown", [300, 100], { button: 0, buttons: 1, pressure: 0.5 });
  sendOn(canvas, view, "pointermove", [320, 110], { buttons: 1, pressure: 0.5 });
  buttonOf(element, "Hide the task").click();
  const writes = () => element.history.filter((event) => event.kind === "write");
  expect(writes().map((event) => ("on" in event ? event.on : undefined))).toEqual(["tracing"]);
  // The pointer goes on over a paper that is not there, and writes nothing more.
  sendOn(canvas, view, "pointermove", [340, 120], { buttons: 1, pressure: 0.5 });
  sendOn(canvas, view, "pointerup", [340, 120], { button: 0, buttons: 0 });
  expect(writes()).toHaveLength(1);
});

test("drops a stroke under way on the tracing paper when the paper goes", async () => {
  const { element, canvas, view } = await paper();
  sendOn(canvas, view, "pointerdown", [300, 100], { button: 0, buttons: 1, pressure: 0.5 });
  sendOn(canvas, view, "pointermove", [320, 110], { buttons: 1, pressure: 0.5 });
  element.paper = undefined;
  sendOn(canvas, view, "pointerup", [320, 110], { button: 0, buttons: 0 });
  expect(element.history).toEqual([]);
  expect(element.tracing).toBeUndefined();
});

test("keeps the tracing paper where it lies for a new object of the same crop", async () => {
  const { element, statement } = await paper();
  const told: TracingState[] = [];
  element.addEventListener("tracingchange", (event) => told.push(event.detail));
  element.tracing = { at: [100, 200], hidden: true };
  const again = { statement };
  element.paper = again;
  expect(element.paper).toBe(again);
  expect(element.tracing).toEqual({ at: [100, 200], hidden: true, scale: 1 });
  // Another crop is another task: its paper starts again, opaque.
  element.paper = { statement: await paperCrop() };
  expect(element.tracing).toEqual({ at: [180, 60], hidden: false, scale: 1, opaque: true });
  expect(told).toHaveLength(0);
});

test("brings a paper given wholly off the sheet at its real size onto it once its picture is read", async () => {
  const element = document.createElement("novatrail-canvas");
  element.style.width = "500px";
  document.body.append(element);
  made.push(element);
  const told: TracingState[] = [];
  element.addEventListener("tracingchange", (event) => told.push(event.detail));
  // A tall crop: 175 × 700 on the sheet, and the largest paper, 800 wide, till it is read.
  element.paper = { statement: await paperCrop(50, 200) };
  element.tracing = { at: [-750, 100], hidden: false };
  expect(element.tracing).toEqual({ at: [-750, 100], hidden: false, scale: 1 });
  await expect.poll(() => element.tracing?.at).toEqual([0, 100]);
  expect(told).toHaveLength(0);
});

test("hides a mark on the tracing paper's strokes with the paper", async () => {
  const { element, root, canvas, view } = await paper();
  write(canvas, view, [300, 100], [320, 140]);
  const work = (await element.exportWork()) as ExportedPaper | null;
  if (work === null || !("statement" in work)) throw new Error("no work of a task from paper");
  const [group] = work.submission.groups;
  if (group === undefined) throw new Error("no group");
  element.marks = {
    submission: work.submission,
    marks: [{ kind: "frame", at: { group: group.label }, name: "Look here" }],
  };
  await settle();
  const frame = root.querySelector(".marks rect[role=img]");
  expect(frame?.getAttribute("display")).toBeNull();
  buttonOf(element, "Hide the task").click();
  await settle();
  expect(frame?.getAttribute("display")).toBe("none");
  buttonOf(element, "Show the task").click();
  await settle();
  expect(frame?.getAttribute("display")).toBeNull();
});

/** Where the paper's top edge stops at the stage's top: its grip, 29 CSS px above it, on the stage. */
const topmost = (view: () => View) => 29 / view().k;

test("moves the tracing paper by its grip's keys, kept to the sheet and its grip to the stage", async () => {
  const { element, grip, view } = await paper();
  const told: TracingState[] = [];
  element.addEventListener("tracingchange", (event) => told.push(event.detail));
  grip.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
  expect(element.tracing?.at).toEqual([160, 60]);
  grip.dispatchEvent(
    new KeyboardEvent("keydown", { key: "ArrowUp", shiftKey: true, bubbles: true }),
  );
  expect(element.tracing?.at).toEqual([160, topmost(view)]);
  expect(told).toHaveLength(2);
});

test("moves a paper given with its grip past the stage's edge no further out, and does not leap it in", async () => {
  const { element, grip } = await paper();
  // From 600 the paper's middle, where its grip is, is right of the stage of 500 CSS px.
  element.tracing = { at: [600, 60], hidden: false };
  await settle();
  const press = (key: string) =>
    grip.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  press("ArrowRight");
  expect(element.tracing?.at).toEqual([600, 60]);
  press("ArrowLeft");
  expect(element.tracing?.at).toEqual([580, 60]);
});

test("moves the tracing paper past the page by its grip's keys, and the sheet goes on past it by one view more", async () => {
  const { element, root, grip } = await paper();
  const width = () => {
    const box = root.querySelector(".sheet")?.getBoundingClientRect();
    return Math.round((box?.width ?? 0) / viewOf(element).k);
  };
  const before = width();
  // The crop's paper is 800 units wide: from 180, its right edge goes past the page's at 1000.
  grip.dispatchEvent(
    new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true }),
  );
  expect(element.tracing?.at).toEqual([280, 60]);
  await settle();
  expect(width()).toBe(before + 80);
});

test("gives the work for checking: the task's crop, and the crop of the paper and the strokes", async () => {
  const { element, canvas, view, statement } = await paper();
  expect(await element.exportWork()).toBeNull();
  write(canvas, view, [300, 100], [320, 140]);
  const work = (await element.exportWork()) as ExportedPaper | null;
  if (work === null || !("statement" in work)) throw new Error("no work of a task from paper");
  expect(work.statement).toBe(statement);
  expect(work.png.type).toBe("image/png");
  expect(work.submission.tracing).toEqual({ at: [180, 60], hidden: false, scale: 1 });
  // The marks of its submission go back to it, and not once the paper has moved.
  element.marks = { submission: work.submission, marks: [] };
  element.tracing = { at: [100, 60], hidden: false };
  expect(element.marks).toBeUndefined();
});

test("keeps the paper's strokes in a history given back, and no sheet takes them", async () => {
  const { element, canvas, view } = await paper();
  write(canvas, view, [300, 100], [320, 110]);
  const history = element.history;
  const again = upgraded(made, { paper: element.paper, history, tracing: element.tracing });
  expect(again.history).toEqual(history);
  const sheet = document.createElement("novatrail-canvas");
  made.push(sheet);
  expect(() => {
    sheet.history = history;
  }).toThrow(TypeError);
  expect(() => {
    element.paper = undefined;
  }).toThrow(TypeError);
  expect(again).toBeInstanceOf(NovatrailCanvas);
});

test("draws a verdict at each answer's box, a tick or a cross on its halo, by its name, with no violation", async () => {
  const { element, root, canvas, view } = await paper();
  write(canvas, view, [300, 100], [320, 140]);
  const work = (await element.exportWork()) as ExportedPaper | null;
  if (work === null || !("statement" in work)) throw new Error("no work of a task from paper");
  element.marks = {
    submission: work.submission,
    marks: [
      { kind: "verdict", at: { box: [0, 0, 400, 300] }, correct: true, name: "Task 1: right" },
      { kind: "verdict", at: { box: [500, 0, 900, 300] }, correct: false, name: "Task 2: not yet" },
    ],
  };
  await settle();
  const signs = [...root.querySelectorAll<SVGGElement>(".marks g[role=img]")];
  expect(
    signs.map((sign) => [sign.getAttribute("aria-label"), sign.getAttribute("class")]),
  ).toEqual([
    ["Task 1: right", "right"],
    ["Task 2: not yet", "not-yet"],
  ]);
  expect(signs.every((sign) => sign.getAttribute("display") === null)).toBe(true);
  // A tick and a cross, the second below the first: each stands by its own answer.
  const [first, second] = signs.map((sign) => sign.getBoundingClientRect());
  if (!first || !second) throw new Error("no verdict drawn");
  expect(second.top).toBeGreaterThan(first.top);
  // A verdict's place is 28 CSS px square, 24 units: the halo's circle leaves its hairline room.
  expect((signs[0]?.getScreenCTM()?.a ?? 0) * 24).toBeCloseTo(28, 3);
  await axeOf(element);
  // A verdict is a task from paper's: a sheet of the other kind takes none.
  expect(() => {
    element.marks = {
      submission: work.submission,
      marks: [{ kind: "verdict", at: { group: "A" }, correct: true, name: "Task 1" }],
    } as never;
  }).toThrow(/a box alone/);
});

test("takes the marks of a work whose strokes on the tracing paper were copied and moved", async () => {
  const { element, root, canvas, view } = await paper();
  write(canvas, view, [220, 80], [340, 80]);
  element.tool = "select";
  await settle();
  write(canvas, view, [200, 68], [360, 68], [360, 100], [200, 100], [200, 70]);
  await settle();
  await userEvent.click(buttonOf(element, "Copy"));
  await settle();
  const copy = element.history.at(-1);
  if (copy?.kind !== "copy") throw new Error(`the history ends in ${copy?.kind}, not a copy`);
  expect(copy.on).toBe("tracing");
  // The copies stay taken: a drag of them moves them on the tracing paper.
  write(canvas, view, [280, 98], [300, 104]);
  await settle();
  expect(element.history.at(-1)?.kind).toBe("move");
  const work = (await element.exportWork()) as ExportedPaper | null;
  if (work === null || !("statement" in work)) throw new Error("no work of a task from paper");
  element.marks = {
    submission: work.submission,
    marks: [{ kind: "verdict", at: { box: [0, 0, 1000, 1000] }, correct: true, name: "Task 1" }],
  };
  await settle();
  expect(element.marks?.submission).toBe(work.submission);
  expect(root.querySelectorAll(".marks g[role=img]")).toHaveLength(1);
});

test("draws the line marker of «Show where» under the strokes its box takes, or at its box where it takes none, a button by its name, with no violation", async () => {
  const { element, root, canvas, view } = await paper();
  write(canvas, view, [300, 100], [320, 140]);
  const work = (await element.exportWork()) as ExportedPaper | null;
  if (work === null || !("statement" in work)) throw new Error("no work of a task from paper");
  const name = "Tutor's mark: where the mistake is. Open the hint";
  element.marks = {
    submission: work.submission,
    marks: [
      { kind: "line_marker", at: { box: [0, 0, 1000, 1000] }, name },
      // Where no stroke is: the mistake may be the photo's ink.
      { kind: "line_marker", at: { box: [0, 900, 100, 1000] }, name: `${name} 2` },
    ],
  };
  await settle();
  const markers = [...root.querySelectorAll<SVGGElement>("svg.markers g.marker[role=button]")];
  expect(markers.map((marker) => marker.getAttribute("aria-label"))).toEqual([name, `${name} 2`]);
  const [taken, none] = probe(element).marks;
  expect(taken?.ids).toEqual([1]);
  expect(none?.ids).toEqual([]);
  for (const marker of markers) expect(marker.getAttribute("display")).toBeNull();
  // Over the tracing paper, under the ink.
  const layer = root.querySelector("svg.markers");
  const paperLayer = root.querySelector("svg.tracing");
  if (!layer || !paperLayer) throw new Error("no layers");
  expect(paperLayer.compareDocumentPosition(layer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(layer.compareDocumentPosition(canvas) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  await axeOf(element);
  // A wavy line is no mark.
  expect(() => {
    element.marks = {
      submission: work.submission,
      marks: [{ kind: "wavy_line", at: { box: [0, 0, 1000, 1000] }, name }],
    } as never;
  }).toThrow(/not "wavy_line"/);
});

test("a line marker over the tracing paper lets its print show: a dark pixel of the print under its band stays dark", async () => {
  const { element, root, canvas } = await paper();
  const image = root.querySelector(".tracing image");
  if (!image) throw new Error("no picture of the crop");
  // The darkest pixel of the crop's picture on the screen, on its black bar.
  const picture = image.getBoundingClientRect();
  const host = element.getBoundingClientRect();
  const before = await screenshot(element);
  let bar = { x: 0, y: 0, dark: Number.POSITIVE_INFINITY };
  for (let y = picture.top + 2; y < picture.bottom - 2; y += 2) {
    for (let x = picture.left + 2; x < picture.right - 2; x += 2) {
      const dark = Math.max(...before(x - host.left, y - host.top));
      if (dark < bar.dark) bar = { x, y, dark };
    }
  }
  expect(bar.dark).toBeLessThan(60);
  // A level stroke 12 CSS px above it, clear of it: the marker's band, 44 px high about the
  // stroke, lies over it.
  const send = (type: string, x: number, init: PointerEventInit) =>
    canvas.dispatchEvent(
      new PointerEvent(type, {
        pointerId: 1,
        pointerType: "mouse",
        isPrimary: true,
        bubbles: true,
        clientX: x,
        clientY: bar.y - 12,
        ...init,
      }),
    );
  send("pointerdown", bar.x - 20, { button: 0, buttons: 1, pressure: 0.5 });
  send("pointermove", bar.x, { buttons: 1, pressure: 0.5 });
  send("pointermove", bar.x + 20, { buttons: 1, pressure: 0.5 });
  send("pointerup", bar.x + 20, { button: 0, buttons: 0 });
  await settle();
  const work = (await element.exportWork()) as ExportedPaper | null;
  if (work === null || !("statement" in work)) throw new Error("no work of a task from paper");
  element.marks = {
    submission: work.submission,
    marks: [{ kind: "line_marker", at: { box: [0, 0, 1000, 1000] }, name: "Open the hint" }],
  };
  await settle();
  const marker = root.querySelector("svg.markers g.marker")?.getBoundingClientRect();
  if (!marker) throw new Error("no line marker");
  expect(bar.x > marker.left && bar.x < marker.right).toBe(true);
  expect(bar.y > marker.top && bar.y < marker.bottom).toBe(true);
  const after = (await screenshot(element))(bar.x - host.left, bar.y - host.top);
  expect(Math.max(...after)).toBeLessThan(60);
});

test("takes no worked example while it shows a paper, nor a paper while it shows a task or an example, and the same paper or no state changes nothing", async () => {
  const { element } = await paper();
  expect(() => {
    element.workedExample = workedExample();
  }).toThrow(/shows a task from paper: a worked example/);
  const given = element.paper;
  const state = element.tracing;
  element.paper = given;
  element.tracing = undefined;
  expect(element.paper).toBe(given);
  expect(element.tracing).toBe(state);
  const statement = await paperCrop();
  const tasked = document.createElement("novatrail-canvas");
  made.push(tasked);
  tasked.task = sheetTask();
  expect(() => {
    tasked.paper = { statement };
  }).toThrow(/shows a task: a task from paper/);
  const example = document.createElement("novatrail-canvas");
  made.push(example);
  example.workedExample = workedExample();
  expect(() => {
    example.paper = { statement };
  }).toThrow(/shows a worked example: a task from paper/);
});

test("moves the tracing paper by a drag of its grip, kept to the sheet and its grip to the stage, and tells once the drag is let go", async () => {
  const { element, root, grip, view } = await paper();
  const told: TracingState[] = [];
  element.addEventListener("tracingchange", (event) => told.push(event.detail));
  const { k } = view();
  const send = (type: string, init: PointerEventInit) =>
    grip.dispatchEvent(new PointerEvent(type, { ...mouse, ...init }));
  // Another button than the main one starts no drag.
  send("pointerdown", { button: 2, buttons: 2, clientX: 100, clientY: 50 });
  send("pointermove", { buttons: 2, clientX: 140, clientY: 50 });
  expect(element.tracing?.at).toEqual([180, 60]);
  send("pointerdown", { button: 0, buttons: 1, clientX: 100, clientY: 50 });
  expect(grip.classList.contains("dragging")).toBe(true);
  // A second pointer starts no drag of its own, and its moves are none of this one's.
  send("pointerdown", { pointerId: 2, button: 0, buttons: 1, clientX: 0, clientY: 0 });
  send("pointermove", { pointerId: 2, buttons: 1, clientX: 400, clientY: 400 });
  send("pointerup", { pointerId: 2, button: 0, buttons: 0, clientX: 400, clientY: 400 });
  expect(element.tracing?.at).toEqual([180, 60]);
  send("pointermove", { buttons: 1, clientX: 100 - 40 * k, clientY: 50 + 20 * k });
  expect(element.tracing?.at[0]).toBeCloseTo(140, 6);
  expect(element.tracing?.at[1]).toBeCloseTo(80, 6);
  expect(told).toHaveLength(0);
  send("pointerup", { button: 0, buttons: 0, clientX: 100 - 40 * k, clientY: 50 + 20 * k });
  expect(grip.classList.contains("dragging")).toBe(false);
  expect(told).toHaveLength(1);
  expect(told[0]?.at[0]).toBeCloseTo(140, 6);
  // A drag far beyond the sheet's edge leaves the paper at its left edge, and at the top where its
  // grip meets the stage's, there still to be taken; a cancelled one ends there too.
  send("pointerdown", { button: 0, buttons: 1, clientX: 100, clientY: 50 });
  send("pointermove", { buttons: 1, clientX: 100 - 2000 * k, clientY: 50 - 2000 * k });
  send("pointercancel", { buttons: 0, clientX: 100 - 2000 * k, clientY: 50 - 2000 * k });
  expect(element.tracing?.at).toEqual([0, topmost(view)]);
  expect(told).toHaveLength(2);
  await settle();
  const stage = root.querySelector(".stage")?.getBoundingClientRect();
  expect(grip.getBoundingClientRect().top).toBeCloseTo(stage?.top ?? Number.NaN, 0);
  // A drag that leaves the paper where it was tells nothing.
  send("pointerdown", { button: 0, buttons: 1, clientX: 100, clientY: 50 });
  send("pointermove", { buttons: 1, clientX: 100 - 50 * k, clientY: 50 });
  send("pointerup", { button: 0, buttons: 0, clientX: 100 - 50 * k, clientY: 50 });
  expect(told).toHaveLength(2);
});

test("moves the tracing paper by every arrow, and takes no other key nor an arrow with Ctrl, Alt or Meta", async () => {
  const { element, grip, view } = await paper();
  const told: TracingState[] = [];
  element.addEventListener("tracingchange", (event) => told.push(event.detail));
  const press = (key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
    grip.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect(press("ArrowRight")).toBe(true);
  expect(press("ArrowDown", { shiftKey: true })).toBe(true);
  expect(element.tracing?.at).toEqual([200, 160]);
  expect(press("a")).toBe(false);
  for (const modifier of ["ctrlKey", "altKey", "metaKey"]) {
    expect(press("ArrowLeft", { [modifier]: true })).toBe(false);
  }
  expect(element.tracing?.at).toEqual([200, 160]);
  expect(told).toHaveLength(2);
  // Where the grip meets the stage's edge an arrow toward it moves nothing, and tells nothing.
  press("ArrowUp", { shiftKey: true });
  press("ArrowUp", { shiftKey: true });
  expect(element.tracing?.at).toEqual([200, topmost(view)]);
  press("ArrowUp");
  expect(told).toHaveLength(4);
});

test("shows the grip's name in a tooltip on a mouse's hover, not a finger's touch, and Escape dismisses it", async () => {
  const { root, grip } = await paper();
  const tip = root.querySelector<HTMLElement>(".grip-tip");
  if (!tip) throw new Error("the grip has no tooltip");
  expect(tip.hidden).toBe(true);
  grip.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "touch" }));
  expect(tip.hidden).toBe(true);
  await userEvent.hover(grip);
  expect(tip.hidden).toBe(false);
  expect(tip.textContent).toBe("Move the task");
  expect(tip.getAttribute("aria-hidden")).toBe("true");
  // Beside the grip, to its right and at its middle, wherever the paper lies.
  const near = grip.getBoundingClientRect();
  const box = tip.getBoundingClientRect();
  expect(box.left).toBeCloseTo(near.right + 8, 0);
  expect((box.top + box.bottom) / 2).toBeCloseTo((near.top + near.bottom) / 2, 0);
  // Another key passes it by; Escape dismisses it, the pointer still on the grip.
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
  expect(tip.hidden).toBe(false);
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  expect(tip.hidden).toBe(true);
  // The pointer leaves and comes back: it shows again, and a drag dismisses it.
  grip.dispatchEvent(new PointerEvent("pointerleave"));
  grip.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
  expect(tip.hidden).toBe(false);
  grip.dispatchEvent(new PointerEvent("pointerdown", { ...mouse, button: 0, buttons: 1 }));
  expect(tip.hidden).toBe(true);
  grip.dispatchEvent(new PointerEvent("pointerup", { ...mouse, button: 0, buttons: 0 }));
  grip.dispatchEvent(new PointerEvent("pointerleave"));
  // The focus shows it as the browser shows the focus, and its loss hides it.
  grip.focus();
  expect(tip.hidden).toBe(!grip.matches(":focus-visible"));
  grip.blur();
  expect(tip.hidden).toBe(true);
});

test("names the button atop the tools by the paper's state in its tooltip too, as it is pressed", async () => {
  const { element, root } = await paper();
  const tip = root.querySelector<HTMLElement>(".tip:not(.grip-tip)");
  if (!tip) throw new Error("the bar has no tooltip");
  const button = buttonOf(element, "Hide the task");
  await userEvent.hover(button);
  expect(tip.textContent).toBe("Hide the task");
  button.click();
  expect(button.textContent).toBe("Show the task");
  expect(tip.textContent).toBe("Show the task");
});

test("lays the crop's picture and both layers' strokes into the picture of the work, the paper hidden or not", async () => {
  const { element, canvas, view } = await paper();
  write(canvas, view, [300, 100], [340, 100]);
  write(canvas, view, [300, 900], [340, 900]);
  for (const hidden of [false, true]) {
    if (hidden) buttonOf(element, "Hide the task").click();
    const bitmap = await createImageBitmap(await element.exportPicture());
    const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
    if (context === null) throw new Error("no context to read the picture with");
    context.drawImage(bitmap, 0, 0);
    const gray = (x: number, y: number) => context.getImageData(x, y, 1, 1).data[0];
    // The crop is 800 × 200 on the sheet at [180, 60]: its grey paper, its black bar, the
    // stroke on it, the stroke on the sheet, and the sheet's white.
    expect(gray(220, 70), "the crop's paper").toBe(221);
    expect(gray(400, 160), "the crop's print").toBe(0);
    expect(gray(320, 100), "the paper's stroke").toBeLessThan(100);
    expect(gray(320, 900), "the sheet's stroke").toBeLessThan(100);
    expect(gray(100, 1200), "the sheet").toBe(255);
  }
});

test("a crop the browser cannot read is a paper of the largest size, white in the work, and says so", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const element = document.createElement("novatrail-canvas");
    element.style.width = "500px";
    document.body.append(element);
    made.push(element);
    // A crop that goes before it is read is not the paper's: the one after it is.
    element.paper = { statement: await paperCrop() };
    element.paper = { statement: new Blob(["no picture"], { type: "image/png" }) };
    pin(element);
    const grip = element.shadowRoot?.querySelector<HTMLButtonElement>("button.grip");
    await expect.poll(() => grip?.hidden).toBe(false);
    expect(warn).toHaveBeenCalledWith(
      "<novatrail-canvas> could not read the task's crop:",
      expect.anything(),
    );
    const edge = element.shadowRoot?.querySelector(".tracing rect.edge");
    expect([edge?.getAttribute("width"), edge?.getAttribute("height")]).toEqual(["800", "700"]);
    const canvas = element.shadowRoot?.querySelector("canvas");
    if (!canvas) throw new Error("no canvas");
    write(canvas, () => viewOf(element), [300, 100], [320, 140]);
    const work = (await element.exportWork()) as ExportedPaper | null;
    expect(work?.png.type).toBe("image/png");
    // The same sheet asked again gives the same work.
    const again = (await element.exportWork()) as ExportedPaper | null;
    expect(again?.submission).toEqual(work?.submission);
  } finally {
    warn.mockRestore();
  }
});

test("ends an erasing under way on the tracing paper when the paper is hidden, and drops one when the paper goes", async () => {
  const { element, canvas, view } = await paper();
  write(canvas, view, [300, 100], [340, 100]);
  buttonOf(element, "Eraser").click();
  sendOn(canvas, view, "pointerdown", [320, 100], { button: 0, buttons: 1, pressure: 0.5 });
  sendOn(canvas, view, "pointermove", [322, 100], { buttons: 1, pressure: 0.5 });
  buttonOf(element, "Hide the task").click();
  expect(element.history.map(({ kind }) => kind)).toEqual(["write", "erase"]);
  sendOn(canvas, view, "pointerup", [322, 100], { button: 0, buttons: 0 });
  expect(element.history).toHaveLength(2);
  // On a paper with no strokes an erasing under way goes with the paper, and the sheet stays.
  const other = await paper();
  buttonOf(other.element, "Eraser").click();
  sendOn(other.canvas, other.view, "pointerdown", [600, 200], { button: 0, buttons: 1 });
  sendOn(other.canvas, other.view, "pointermove", [602, 200], { buttons: 1 });
  other.element.paper = undefined;
  expect(other.element.tracing).toBeUndefined();
  sendOn(other.canvas, other.view, "pointerup", [602, 200], { button: 0, buttons: 0 });
  expect(other.element.history).toEqual([]);
});
