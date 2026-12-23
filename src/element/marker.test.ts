import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { Box } from "../core/geometry.js";
import type { SheetSubmission } from "../core/marks.js";
import type { MarkPress, NovatrailCanvas } from "./index.js";
import { hand, placed, settle, sheetWork } from "./pointer.fixture.js";
import { probe } from "./probe.js";

// The tutor's line marker of "Show where" on a sheet in a browser: under the whole line of the
// strokes its box takes, on a layer under the ink, at least 44 CSS px high; a button by its name,
// which Enter and Space press under any tool, and a tap of the pen on it presses it and writes
// nothing, while a stroke of the pen over it writes and another tool's press does what that tool
// does.

const made: HTMLElement[] = [];
afterEach(() => {
  for (const element of made.splice(0)) element.remove();
});

const NAME = "Tutor's mark: where the mistake is. Open the hint";

/**
 * A sheet of three strokes, 40 units high: two on one line, the first of which the marker's box
 * takes, and one on a line below. Its marks: a frame over empty paper, which has no place, and the
 * line marker, the second of the marks given.
 */
async function marked(tool?: "eraser" | "select" | "hand") {
  const { element, root, canvas, view } = await placed(made, 600);
  const pen = hand(canvas, view);
  for (const [x, y] of [
    [100, 100],
    [300, 105],
    [100, 400],
  ] as const) {
    pen.down(x, y);
    pen.move(x + 10, y + 20);
    pen.move(x + 20, y + 40);
    pen.up(x + 20, y + 40);
  }
  await settle();
  const { submission } = await sheetWork(element);
  element.marks = {
    submission,
    marks: [
      { kind: "frame", at: { box: [0, 0, 1, 1] }, name: "Nothing" },
      {
        kind: "line_marker",
        at: { box: onCrop(submission, { minX: 98, minY: 98, maxX: 122, maxY: 142 }) },
        name: NAME,
      },
    ],
  };
  if (tool !== undefined) element.tool = tool;
  await settle();
  const marker = root.querySelector<SVGGElement>("svg.markers g.marker");
  if (!marker) throw new Error("no line marker");
  const presses: MarkPress[] = [];
  const events: Event[] = [];
  const heard = (event: Event) => {
    events.push(event);
    presses.push((event as CustomEvent<MarkPress>).detail);
  };
  document.addEventListener("markpress", heard);
  made.push({ remove: () => document.removeEventListener("markpress", heard) } as HTMLElement);
  return { element, root, canvas, view, pen, marker, presses, events };
}

/** A box of the sheet, in units, on the crop in whole thousandths, rounded inward. */
function onCrop(
  submission: SheetSubmission,
  { minX, minY, maxX, maxY }: Box,
): [number, number, number, number] {
  const [top, left, bottom, right] = submission.crop.sheetBox;
  const y = (v: number) => (1000 * (v - top)) / (bottom - top);
  const x = (v: number) => (1000 * (v - left)) / (right - left);
  return [Math.ceil(y(minY)), Math.ceil(x(minX)), Math.floor(y(maxY)), Math.floor(x(maxX))];
}

/** The marker's frame as the element last drew it, in sheet units. */
function frameOf(element: NovatrailCanvas): Box {
  const frame = probe(element).marks.find(({ name }) => name === NAME)?.frame;
  if (!frame) throw new Error("no frame of the marker");
  return frame;
}

test("stands under the whole line of the strokes its box takes, on a layer under the ink, at least 44 CSS px high, in the theme's yellow with its edge", async () => {
  const { element, root, canvas, view, marker } = await marked();
  const [mark] = probe(element).marks;
  expect(mark?.ids).toEqual([1, 2]);
  const { k } = view();
  const frame = frameOf(element);
  // From the leftmost stroke of the line to its rightmost, 8 CSS px past each.
  expect(frame.minX).toBeCloseTo(100 - 8 / k, 6);
  expect(frame.maxX).toBeCloseTo(320 + 8 / k, 6);
  expect(frame.minY).toBeLessThanOrEqual(100);
  expect(frame.maxY).toBeGreaterThanOrEqual(145);
  const rect = marker.getBoundingClientRect();
  expect(rect.height).toBeGreaterThanOrEqual(44 - 0.5);
  // The layer lies under the drawing surface, which takes every press.
  const layer = root.querySelector("svg.markers");
  if (!layer) throw new Error("no layer of the markers");
  expect(layer.compareDocumentPosition(canvas) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(layer.getAttribute("role")).toBe("none");
  expect(layer.hasAttribute("aria-hidden")).toBe(false);
  const middle = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  expect(root.elementFromPoint(middle.x, middle.y)).toBe(canvas);
  const [fill, edge] = [...marker.children];
  if (!fill || !edge) throw new Error("no fill and edge");
  expect(getComputedStyle(fill).fill).toBe("rgb(255, 235, 153)");
  // Multiplied over what lies under it, so that a print under the band shows.
  expect(getComputedStyle(fill).mixBlendMode).toBe("multiply");
  expect(getComputedStyle(edge).stroke).toBe("rgb(168, 107, 0)");
  element.style.setProperty("--novatrail-canvas-line-marker", "#ffe066");
  expect(getComputedStyle(fill).fill).toBe("rgb(255, 224, 102)");
  // A button by its name, in the order of Tab.
  expect(marker.getAttribute("tabindex")).toBe("0");
  await expect.element(page.getByRole("button", { name: NAME })).toBeInTheDocument();
});

test("follows its strokes: narrower as one is erased, gone when all are, back with undo", async () => {
  const { element, canvas, view, marker } = await marked();
  const whole = frameOf(element);
  element.tool = "eraser";
  const eraser = hand(canvas, view);
  eraser.down(310, 125);
  eraser.up(310, 125);
  await settle();
  const narrower = frameOf(element);
  expect(narrower.minX).toBeCloseTo(whole.minX, 6);
  expect(narrower.maxX).toBeCloseTo(120 + 8 / view().k, 6);
  eraser.down(110, 120);
  eraser.up(110, 120);
  await settle();
  expect(probe(element).marks[0]?.frame).toBeNull();
  expect(marker.getAttribute("display")).toBe("none");
  element.undo();
  element.undo();
  await settle();
  expect(frameOf(element)).toEqual(whole);
});

test("a tap of the pen on it writes no stroke and tells markpress from the host, its index in the marks given and its place in the viewport, frozen", async () => {
  const { element, view, pen, marker, presses, events } = await marked();
  const before = element.history.length;
  const { minX, maxX, minY, maxY } = frameOf(element);
  const x = (minX + maxX) / 2;
  const y = (minY + maxY) / 2;
  pen.down(x, y);
  pen.move(x + 4 / view().k, y + 4 / view().k);
  pen.up(x + 4 / view().k, y + 4 / view().k);
  await settle();
  expect(element.history).toHaveLength(before);
  expect(presses).toHaveLength(1);
  const [press] = presses;
  const [event] = events;
  expect(event?.bubbles).toBe(true);
  expect(event?.composed).toBe(true);
  expect(event?.target).toBe(element);
  expect(Object.isFrozen(press)).toBe(true);
  expect(Object.isFrozen(press?.rect)).toBe(true);
  expect(press?.mark).toBe(1);
  const rect = marker.getBoundingClientRect();
  expect(press?.rect).toEqual({ x: rect.x, y: rect.y, width: rect.width, height: rect.height });
});

test("a dot on the marked line opens the explanation and is not written, beside the line's strokes as on them; with the marker gone, it is", async () => {
  const { element, pen, presses } = await marked();
  const before = element.history.length;
  const { minY, maxY } = frameOf(element);
  // On the paper between the two strokes of the line, and on the second of them.
  for (const [x, y] of [
    [210, (minY + maxY) / 2],
    [310, 125],
  ] as const) {
    pen.down(x, y);
    pen.up(x, y);
  }
  await settle();
  expect(presses.map(({ mark }) => mark)).toEqual([1, 1]);
  expect(element.history).toHaveLength(before);
  // The consumer takes the marks away with any other work, and the line takes dots again.
  element.marks = undefined;
  pen.down(210, (minY + maxY) / 2);
  pen.up(210, (minY + maxY) / 2);
  await settle();
  expect(presses).toHaveLength(2);
  expect(element.history).toHaveLength(before + 1);
  expect(element.history.at(-1)).toMatchObject({ kind: "write" });
});

test("a stroke of the pen over it that strays past the tap writes over it, and tells nothing", async () => {
  const { element, view, pen, presses } = await marked();
  const before = element.history.length;
  const { minX, maxX, minY, maxY } = frameOf(element);
  const y = (minY + maxY) / 2;
  pen.down(minX + 2, y);
  pen.move(minX + 2 + 6 / view().k, y);
  pen.move(Math.min(maxX, minX + 2 + 30 / view().k), y);
  pen.up(Math.min(maxX, minX + 2 + 30 / view().k), y);
  await settle();
  expect(element.history).toHaveLength(before + 1);
  expect(element.history.at(-1)?.kind).toBe("write");
  expect(presses).toHaveLength(0);
});

test.each(["eraser", "select", "hand"] as const)(
  "under the %s a press on it does what that tool does, and tells nothing",
  async (tool) => {
    const { element, pen, presses } = await marked(tool);
    const { minX, maxX, minY, maxY } = frameOf(element);
    // On the second stroke of the line, within the marker.
    expect(310 > minX && 310 < maxX && 125 > minY && 125 < maxY).toBe(true);
    pen.down(310, 125);
    pen.up(310, 125);
    await settle();
    expect(presses).toHaveLength(0);
    expect(element.history.filter(({ kind }) => kind === "write")).toHaveLength(3);
    expect(element.history.at(-1)?.kind === "erase").toBe(tool === "eraser");
  },
);

test.each([undefined, "eraser", "hand"] as const)(
  "Enter and Space press it under any tool: %s",
  async (tool) => {
    const { element, marker, presses } = await marked(tool);
    const before = element.history.length;
    marker.focus();
    expect(element.shadowRoot?.activeElement).toBe(marker);
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    await userEvent.keyboard("a");
    expect(presses.map(({ mark }) => mark)).toEqual([1, 1]);
    expect(element.history).toHaveLength(before);
  },
);
