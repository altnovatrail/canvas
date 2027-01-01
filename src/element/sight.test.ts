import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import type { NovatrailCanvas, TracingState } from "./index.js";
import { buttonOf, GRIP_MS, paperCrop, settle } from "./pointer.fixture.js";

// The tracing paper the element no longer lays by the window — its options opened, the learner's
// move, the work begun — comes back into sight as the window or the container grows smaller: by
// the least move at its scale, smaller only when it does not fit so, and only when it went past
// its room — the sheet in sight right of the bar of tools and 16 px in from the right, 34 px below
// the top, and above the consumer's bars and its room for cards. A paper in its room stays, and so
// does one under a pointer. Each test sets the window it needs, and the next starts at Vitest's
// own, 414 × 896.

const made: HTMLElement[] = [];
afterEach(async () => {
  for (const element of made.splice(0)) element.remove();
  await page.viewport(414, 896);
});

const PAD = 80;
const CARDS = 120;

/** A window of this size, and its layout and the look at the paper after it come. */
async function windowOf(width: number, height: number): Promise<void> {
  await page.viewport(width, height);
  await settle();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await settle();
}

/**
 * A task of a module on an element that fills a window of `width` × `height` CSS px, as app's
 * screen does, with its bars and its room for cards at the bottom: its picture a tall crop, its
 * options shut, the paper laid at the start.
 */
async function task(width: number, height: number, style: Record<string, string> = {}) {
  await page.viewport(width, height);
  const element = document.createElement("novatrail-canvas");
  element.style.position = "fixed";
  element.style.inset = "0";
  element.style.setProperty("--novatrail-canvas-pad-bottom", `${PAD}px`);
  element.style.setProperty("--novatrail-canvas-card-room", `${CARDS}px`);
  for (const [name, value] of Object.entries(style)) element.style.setProperty(name, value);
  document.body.append(element);
  made.push(element);
  const changes: TracingState[] = [];
  element.addEventListener("tracingchange", (event) => changes.push(event.detail));
  const options = ["A", "B", "C", "D", "E"];
  element.paper = { statement: await paperCrop(160, 200), source: "module", options };
  const root = element.shadowRoot;
  const grip = root?.querySelector<HTMLButtonElement>("button.grip");
  const edge = root?.querySelector<SVGRectElement>(".tracing .edge");
  const group = root?.querySelector<HTMLElement>(".tracing-choices .options");
  const reveal = root?.querySelector<HTMLButtonElement>(".tracing-choices .reveal");
  const bar = root?.querySelector<HTMLElement>(".tools:not(.row)");
  if (!grip || !edge || !group || !reveal || !bar) throw new Error("the element has no paper");
  await expect.poll(() => grip.hidden, { timeout: GRIP_MS }).toBe(false);
  await settle();
  await settle();
  /** Where the paper may lie now, client px. */
  const room = () => {
    const box = element.getBoundingClientRect();
    const view = document.documentElement;
    return {
      left: Math.max(box.left, bar.getBoundingClientRect().right) + 16,
      right: Math.min(box.right, view.clientWidth) - 16,
      top: Math.max(box.top, 0) + 34,
      bottom: Math.min(box.bottom - PAD, view.clientHeight) - CARDS,
    };
  };
  return { element, grip, edge, group, reveal, changes, room };
}

/** Whether a box lies in the room, within a pixel: Firefox's box of an SVG rect takes half a stroke. */
function inRoom(box: DOMRect, room: ReturnType<Awaited<ReturnType<typeof task>>["room"]>) {
  expect(box.left).toBeGreaterThanOrEqual(room.left - 1);
  expect(box.right).toBeLessThanOrEqual(room.right + 1);
  expect(box.top).toBeGreaterThanOrEqual(room.top - 1);
  expect(box.bottom).toBeLessThanOrEqual(room.bottom + 1);
}

/**
 * A mouse's events on the grip, by a script, `across` CSS px right of where the first finds it: its
 * pointer is captured by none, and the grip takes its moves itself.
 */
function mouseOn(grip: HTMLElement) {
  const { left, top } = grip.getBoundingClientRect();
  const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, bubbles: true };
  return (type: string, across: number, buttons: number) =>
    grip.dispatchEvent(
      new PointerEvent(type, {
        ...mouse,
        clientX: left + 10 + across,
        clientY: top + 10,
        button: 0,
        buttons,
      }),
    );
}

/** The options opened, the second tapped and judged wrong, as app shows a wrong answer. */
async function wrong(element: NovatrailCanvas, reveal: HTMLButtonElement): Promise<void> {
  reveal.click();
  await settle();
  await settle();
  element.chosen = 1;
  element.optionVerdicts = [null, "not_yet", null, null, null];
  await settle();
}

test("brings the paper with its options opened back into sight as the window grows narrower, moved first and smaller only when it must, each time told", async () => {
  const { element, edge, group, reveal, changes, room } = await task(1194, 834);
  await wrong(element, reveal);
  inRoom(edge.getBoundingClientRect(), room());
  const opened = element.tracing;
  const scale = opened?.scale;
  const told = changes.length;
  // An iPad turned: the paper laid at the window's right goes past it, and moves back whole.
  await windowOf(834, 834);
  expect(element.tracing).not.toBe(opened);
  expect(element.tracing?.scale).toBe(scale);
  inRoom(edge.getBoundingClientRect(), room());
  inRoom(group.getBoundingClientRect(), room());
  expect(changes.length).toBe(told + 1);
  expect(changes.at(-1)).toBe(element.tracing);
  await windowOf(600, 834);
  inRoom(edge.getBoundingClientRect(), room());
  inRoom(group.getBoundingClientRect(), room());
  expect(changes.at(-1)).toBe(element.tracing);
  // A phone's low window: too tall for the room at its scale, smaller, as much as fits, the options
  // a finger's size in it still.
  const before = element.tracing?.scale ?? 1;
  await windowOf(414, 520);
  const after = element.tracing?.scale ?? 1;
  expect(after).toBeLessThan(before);
  expect(after).toBeGreaterThan(0.4);
  inRoom(edge.getBoundingClientRect(), room());
  inRoom(group.getBoundingClientRect(), room());
  const { height } = edge.getBoundingClientRect();
  expect((height / after) * (after + 0.01)).toBeGreaterThan(room().bottom - room().top);
  expect(changes.at(-1)).toBe(element.tracing);
  for (const button of group.querySelectorAll("button")) {
    const chip = button.getBoundingClientRect();
    expect(Math.min(chip.width, chip.height)).toBeGreaterThan(43.9);
  }
});

test("leaves the paper wholly in sight where it lies, and tells nothing, as the window changes", async () => {
  const { element, edge, reveal, changes } = await task(1194, 834);
  await wrong(element, reveal);
  // The consumer's place, far in from the right: in sight at every window tried.
  element.tracing = { at: [120, 80], hidden: false, scale: 0.5 };
  await settle();
  const kept = element.tracing;
  const told = changes.length;
  await windowOf(900, 834);
  await windowOf(1000, 700);
  expect(element.tracing).toBe(kept);
  expect(changes.length).toBe(told);
  expect(edge.getBoundingClientRect().right).toBeLessThan(900);
});

test("brings the paper the learner moved past the right back into sight at the learner's scale", async () => {
  const { element, grip, edge, changes, room } = await task(1194, 834);
  const send = mouseOn(grip);
  send("pointerdown", 0, 1);
  send("pointermove", 150, 1);
  send("pointerup", 150, 0);
  await settle();
  const moved = element.tracing;
  expect(edge.getBoundingClientRect().right).toBeGreaterThan(room().right + 100);
  const told = changes.length;
  await windowOf(834, 834);
  expect(element.tracing).not.toBe(moved);
  expect(element.tracing?.scale).toBe(moved?.scale);
  inRoom(edge.getBoundingClientRect(), room());
  expect(changes.length).toBe(told + 1);
  expect(changes.at(-1)).toBe(element.tracing);
});

test("moves no paper a pointer holds as the window changes, laid at the start or not, and lays it by the window once it lets go", async () => {
  const { element, grip, edge, changes, room } = await task(1194, 834);
  // Pressed as the element lays it at the start.
  const press = mouseOn(grip);
  press("pointerdown", 0, 1);
  const pressed = element.tracing;
  await windowOf(1100, 834);
  expect(element.tracing).toBe(pressed);
  expect(edge.getBoundingClientRect().right).toBeGreaterThan(room().right + 1);
  press("pointerup", 0, 0);
  await settle();
  inRoom(edge.getBoundingClientRect(), room());
  expect(changes.at(-1)).toBe(element.tracing);
  // Moved by the learner, then held past the room.
  const drag = mouseOn(grip);
  drag("pointerdown", 0, 1);
  drag("pointermove", 160, 1);
  const held = element.tracing;
  await windowOf(834, 834);
  expect(element.tracing).toBe(held);
  expect(edge.getBoundingClientRect().right).toBeGreaterThan(room().right + 1);
  const told = changes.length;
  drag("pointerup", 160, 0);
  await settle();
  // The learner's move told, then the element's.
  expect(changes.length).toBe(told + 2);
  expect(changes.at(-1)).toBe(element.tracing);
  expect(element.tracing?.scale).toBe(held?.scale);
  inRoom(edge.getBoundingClientRect(), room());
});

/** A mouse's stroke across the element's canvas, by a script, at `y` from `from` to `to`, client px. */
async function strokeOn(element: NovatrailCanvas, y: number, from: number, to: number) {
  const canvas = element.shadowRoot?.querySelector("canvas");
  if (!canvas) throw new Error("the element has no canvas");
  const mouse = { pointerId: 2, pointerType: "mouse", isPrimary: true, bubbles: true };
  const send = (type: string, x: number, buttons: number) =>
    canvas.dispatchEvent(
      new PointerEvent(type, { ...mouse, clientX: x, clientY: y, button: 0, buttons }),
    );
  send("pointerdown", from, 1);
  send("pointermove", to, 1);
  send("pointerup", to, 0);
  await settle();
}

test("brings the paper back as the window changes after a stroke on it, and one hidden through a change as it is shown", async () => {
  const { element, edge, changes, room } = await task(1194, 834);
  // A stroke on the paper: the element lays it by the window no more.
  const { left, top, right } = edge.getBoundingClientRect();
  await strokeOn(element, top + 40, left + 40, left + 80);
  expect(element.history).toHaveLength(1);
  await windowOf(1000, 834);
  expect(edge.getBoundingClientRect().right).toBeLessThan(right);
  inRoom(edge.getBoundingClientRect(), room());
  // Hidden through a change of the window, and shown again.
  buttonOf(element, "Hide the task").click();
  await settle();
  const hidden = element.tracing;
  await windowOf(834, 834);
  expect(element.tracing).toBe(hidden);
  buttonOf(element, "Show the task").click();
  await settle();
  expect(element.tracing?.hidden).toBe(false);
  inRoom(edge.getBoundingClientRect(), room());
  expect(changes.at(-1)).toBe(element.tracing);
});

test("leaves the paper the learner scrolled away from, to write below it, as the window changes", async () => {
  const { element, edge, changes } = await task(1194, 834);
  const viewport = element.shadowRoot?.querySelector<HTMLElement>(".viewport");
  if (!viewport) throw new Error("the element has no viewport");
  viewport.scrollTop = 900;
  await settle();
  expect(edge.getBoundingClientRect().bottom).toBeLessThan(0);
  await strokeOn(element, 300, 400, 460);
  expect(element.history).toHaveLength(1);
  const kept = element.tracing;
  const told = changes.length;
  await windowOf(834, 834);
  expect(element.tracing).toBe(kept);
  expect(changes.length).toBe(told);
});

test("brings the paper back into a window narrower than a container of its own size", async () => {
  const { element, edge, reveal, changes, room } = await task(1194, 834, {
    position: "absolute",
    width: "1194px",
    height: "834px",
  });
  await wrong(element, reveal);
  const told = changes.length;
  await windowOf(834, 834);
  expect(element.getBoundingClientRect().width).toBe(1194);
  inRoom(edge.getBoundingClientRect(), room());
  expect(changes.length).toBe(told + 1);
});
