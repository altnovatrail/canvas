import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { CROP } from "../core/crop.js";
import { pageOf } from "../core/page.js";
import { SHORT } from "../core/pages.fixture.js";
import { toScreen, type View } from "../core/screen.js";
import { SHEET } from "../core/sheet.js";
import { workForCheck } from "../core/submission.js";
import { workbookTask, workedExample } from "../core/tasks.fixture.js";
import { axeOf, KINDS, type Pair } from "./axe.fixture.js";
import "./index.js";
import {
  arrive,
  buttonOf,
  consumerButton,
  GRIP_MS,
  iconOf,
  paperCrop,
  pin,
  placed,
  QUARTERS,
  quarters,
  sameColours,
  sheetColours,
  sheetWork,
} from "./pointer.fixture.js";
import { probe } from "./probe.js";
import { Overlay } from "./rings.js";

// The sheet with forced colours, in a browser context that is in the mode from the start:
// the system's colours stand in for the consumer's theme on the screen, the tutor's frames and a
// workbook's print too, and the crop for checking is as it always is; a picture keeps its own
// colours. vitest.config.ts runs this file alone, in a project of its own.

const made: HTMLElement[] = [];
// The decodes the element asks for, which arrive() and the kinds with pictures wait for.
beforeEach(() => {
  vi.spyOn(HTMLImageElement.prototype, "decode");
});
afterEach(() => {
  for (const element of made.splice(0)) element.remove();
  vi.restoreAllMocks();
});

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
async function settle(): Promise<void> {
  await frame();
  await frame();
}

/** The colour a system colour keyword computes to here, read off an element of the page. */
function system(keyword: string): string {
  const swatch = document.createElement("div");
  swatch.style.color = keyword;
  document.body.append(swatch);
  const colour = getComputedStyle(swatch).color;
  swatch.remove();
  return colour;
}

/** An element's bar and its parts, its first line and its tooltip among them. */
function barOf(element: HTMLElement) {
  const root = element.shadowRoot;
  const bar = root?.querySelector(".tools");
  const line = root?.querySelector(".tools .line");
  const tip = root?.querySelector<HTMLElement>(".tip");
  if (!root || !bar || !line || !tip) throw new Error("the element has no bar of buttons");
  const [pen, eraser, undo, clear] = ["Pen", "Eraser", "Undo", "Clear"].map((label) =>
    buttonOf(element, label),
  );
  if (!pen || !eraser || !undo || !clear) throw new Error("the bar has not its buttons");
  return { root, bar, line, tip, pen, eraser, undo, clear };
}

/** The glass of a bar or a row: the mode's Canvas, its edge the text's. */
function forcedGlass(box: Element): string[] {
  const style = getComputedStyle(box);
  return [style.backgroundColor, style.borderTopStyle, style.borderTopColor];
}

/** "rgb(r, g, b)" as its three numbers. */
function channels(colour: string): number[] {
  return (colour.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number);
}

test("with forced colours the sheet takes the system's colours, whatever the consumer's theme, and the crop for checking keeps its own", async () => {
  expect(matchMedia("(forced-colors: active)").matches).toBe(true);
  // The mode forces colours, not the media query alone: a page's own colour gives way.
  expect(system("rgb(255, 0, 0)")).toBe(system("CanvasText"));
  const theme = document.createElement("div");
  theme.style.setProperty("--novatrail-canvas-ink", "rgb(0, 0, 255)");
  theme.style.setProperty("--novatrail-canvas-grid", "rgb(200, 0, 0)");
  theme.style.setProperty("--novatrail-canvas-mark", "rgb(0, 160, 0)");
  document.body.append(theme);
  made.push(theme);
  const element = document.createElement("novatrail-canvas");
  element.style.width = "400px";
  theme.append(element);
  await settle();
  const root = element.shadowRoot;
  const canvas = root?.querySelector("canvas");
  const grid = root?.querySelector(".grid");
  const sheet = root?.querySelector(".sheet");
  if (!canvas || !grid || !sheet) throw new Error("the element has no stage");

  const text = system("CanvasText");
  expect(getComputedStyle(canvas).color).toBe(text);
  expect(getComputedStyle(grid).stroke).toBe(system("GrayText"));
  const dot = root?.querySelector(".template pattern .grid");
  if (!dot) throw new Error("the template has no dot");
  expect(getComputedStyle(dot).stroke).toBe(system("GrayText"));
  expect(getComputedStyle(sheet).outlineColor).toBe(text);

  // The ink, six strokes over one another so that the middle of the line is covered.
  const view = probe(element).view as View;
  const rect = canvas.getBoundingClientRect();
  const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, bubbles: true };
  for (let i = 0; i < 6; i++) {
    for (const [type, x, button, buttons] of [
      ["pointerdown", 100, 0, 1],
      ["pointermove", 300, -1, 1],
      ["pointerup", 300, 0, 0],
    ] as const) {
      const point = toScreen(view, x, 300);
      canvas.dispatchEvent(
        new PointerEvent(type, {
          ...mouse,
          clientX: rect.left + point.x,
          clientY: rect.top + point.y,
          button,
          buttons,
          pressure: buttons === 0 ? 0 : 0.5,
        }),
      );
    }
  }
  await settle();
  const scale = canvas.width / SHEET.width;
  const ink = canvas
    .getContext("2d")
    ?.getImageData(Math.floor(200 * scale), Math.floor(300 * scale), 1, 1);
  const drawn = [...(ink?.data ?? [])].slice(0, 3);
  for (const [i, channel] of channels(text).entries()) {
    expect(Math.abs((drawn[i] ?? Number.NaN) - channel)).toBeLessThanOrEqual(3);
  }

  // A frame of the tutor's round the strokes: the system's highlight, not the theme's colour; and
  // a line marker under them, outlined and edged in the highlight, with no fill over the print.
  const sent = await sheetWork(element);
  element.marks = {
    submission: sent.submission,
    marks: [
      { kind: "frame", at: { group: "A" }, name: "This line" },
      { kind: "line_marker", at: { box: [0, 0, 1000, 1000] }, name: "Open the hint" },
    ],
  };
  await settle();
  const frame = root?.querySelector(".marks rect");
  if (!frame) throw new Error("no frame drawn");
  expect(getComputedStyle(frame).stroke).toBe(system("Highlight"));
  const fill = root?.querySelector(".markers .fill");
  const edge = root?.querySelector(".markers .edge");
  if (!fill || !edge) throw new Error("no line marker drawn");
  expect(getComputedStyle(fill).fill).toBe("none");
  expect(getComputedStyle(fill).stroke).toBe(system("Highlight"));
  expect(getComputedStyle(edge).stroke).toBe(system("Highlight"));

  // The crop for checking is the sheet's own raster, whatever colours the system forces.
  const work = await sheetWork(element);
  const own = workForCheck(probe(element).strokes, CROP.digit);
  if (own === null) throw new Error("the sheet gave no work for checking");
  expect(new Uint8Array(await work.png.arrayBuffer())).toEqual(own.png);
});

test("with forced colours the bar takes the system's colours, its glass the canvas's within a border of text, its buttons those of buttons, their icons too: the tool in use the highlight's, an unavailable button the grey of disabled text", async () => {
  const theme = document.createElement("div");
  theme.style.setProperty("--novatrail-canvas-ink", "rgb(0, 0, 255)");
  theme.style.setProperty("--novatrail-canvas-paper", "rgb(255, 255, 200)");
  document.body.append(theme);
  made.push(theme);
  const element = document.createElement("novatrail-canvas");
  element.style.width = "400px";
  theme.append(element);
  await settle();
  const { bar, line, pen, eraser, undo, clear } = barOf(element);
  // The glass is the canvas's, whatever blurs behind it, and its edge and lines the text's.
  expect(forcedGlass(bar)).toEqual([system("Canvas"), "solid", system("CanvasText")]);
  expect(getComputedStyle(line).backgroundColor).toBe(system("CanvasText"));
  expect(getComputedStyle(eraser).backgroundColor).toBe(system("ButtonFace"));
  expect(getComputedStyle(eraser).color).toBe(system("ButtonText"));
  expect(getComputedStyle(eraser).borderTopColor).toBe(system("ButtonBorder"));
  // The pen is in use: not by its background alone, which the mode would take away.
  expect(pen.getAttribute("aria-checked")).toBe("true");
  expect(getComputedStyle(pen).backgroundColor).toBe(system("Highlight"));
  expect(getComputedStyle(pen).color).toBe(system("HighlightText"));
  // An icon is the colour of its button's text, whatever the mode makes it.
  expect(getComputedStyle(iconOf(eraser)).fill).toBe(system("ButtonText"));
  expect(getComputedStyle(iconOf(pen)).fill).toBe(system("HighlightText"));
  // Nothing to undo yet, and nothing to clear.
  for (const unavailable of [undo, clear]) {
    expect(unavailable.getAttribute("aria-disabled")).toBe("true");
    expect(getComputedStyle(unavailable).color).toBe(system("GrayText"));
    expect(getComputedStyle(unavailable).borderTopColor).toBe(system("GrayText"));
    expect(getComputedStyle(iconOf(unavailable)).fill).toBe(system("GrayText"));
  }
});

test("with forced colours the ring of a button in focus is the system's highlight, on the tool in use and on an unavailable button alike, and its tooltip the canvas's, with the text's colour and border", async () => {
  const element = document.createElement("novatrail-canvas");
  element.style.width = "400px";
  element.style.setProperty("--novatrail-canvas-ink", "rgb(0, 0, 255)");
  element.style.setProperty("--novatrail-canvas-accent", "rgb(255, 0, 0)");
  document.body.append(element);
  made.push(element);
  await settle();
  const { root, pen, clear, tip } = barOf(element);
  await userEvent.tab();
  for (const focused of [pen, clear]) {
    // Clear stands before the zoom's two buttons, the last of the bar.
    if (focused === clear) await userEvent.keyboard("{End}{ArrowUp}{ArrowUp}");
    expect(root.activeElement).toBe(focused);
    expect(focused.matches(":focus-visible")).toBe(true);
    const style = getComputedStyle(focused);
    expect(style.outlineStyle).toBe("solid");
    expect(style.outlineWidth).toBe("2px");
    expect(style.outlineColor).toBe(system("Highlight"));
    // The keyboard's focus shows the button's tooltip, in the system's colours, not its own.
    expect([tip.hidden, tip.textContent]).toEqual([false, focused.textContent]);
    const shown = getComputedStyle(tip);
    expect([
      shown.backgroundColor,
      shown.color,
      shown.borderTopStyle,
      shown.borderTopColor,
    ]).toEqual([system("Canvas"), system("CanvasText"), "solid", system("CanvasText")]);
  }
});

test("with forced colours the ring of the sheet's container in focus is the system's highlight", async () => {
  const element = document.createElement("novatrail-canvas");
  element.style.width = "400px";
  element.style.height = "300px";
  element.style.setProperty("--novatrail-canvas-ink", "rgb(0, 0, 255)");
  document.body.append(element);
  made.push(element);
  await settle();
  const root = element.shadowRoot;
  const viewport = root?.querySelector(".viewport");
  const ring = root?.querySelector(".ring");
  if (!viewport || !ring) throw new Error("the element has no container and ring");
  await userEvent.tab();
  await userEvent.tab();
  expect(root?.activeElement).toBe(viewport);
  const style = getComputedStyle(ring);
  expect([style.display, style.outlineStyle, style.outlineWidth]).toEqual([
    "block",
    "solid",
    "2px",
  ]);
  expect(style.outlineColor).toBe(system("Highlight"));
});

test("with forced colours a workbook's text and the frames of its boxes are the system's text colour, whatever the consumer's ink, and a filled box's frame and a mark's on it the highlight", async () => {
  const theme = document.createElement("div");
  theme.style.setProperty("--novatrail-canvas-ink", "rgb(0, 0, 255)");
  document.body.append(theme);
  made.push(theme);
  const element = document.createElement("novatrail-canvas");
  element.style.width = "400px";
  element.task = workbookTask(SHORT);
  theme.append(element);
  await settle();
  const text = element.shadowRoot?.querySelector(".print text");
  const box = element.shadowRoot?.querySelector(".print rect");
  if (!text || !box) throw new Error("the workbook has no print");
  // Explicit: SVG keeps its parent's colour in the mode, and the theme's ink would stay.
  expect(getComputedStyle(text).fill).toBe(system("CanvasText"));
  expect(getComputedStyle(box).stroke).toBe(system("CanvasText"));
  // A stroke across the first box fills it.
  const first = pageOf(SHORT).items[0]?.boxes[0];
  if (first === undefined) throw new Error("the page has no box");
  const y = first.top + first.height / 2;
  element.history = [
    {
      kind: "write",
      t: 100,
      stroke: {
        id: 1,
        kind: "pen",
        points: [
          { x: first.left + 30, y, t: 0, p: 0.5 },
          { x: first.left + 70, y, t: 60, p: 0.5 },
        ],
      },
    },
  ];
  expect(box.classList.contains("filled")).toBe(true);
  expect(getComputedStyle(box).stroke).toBe(system("Highlight"));
  // The tutor's mark on that box, as on a sheet.
  const work = await element.exportWork();
  if (work === null || !("cells" in work)) throw new Error("the workbook gave no work of boxes");
  element.marks = {
    submission: work.submission,
    marks: [{ kind: "frame", at: { cell: { item: 1, slot: 1 } }, name: "This box" }],
  };
  await settle();
  const mark = element.shadowRoot?.querySelector(".marks rect");
  if (!mark) throw new Error("no frame drawn");
  expect(getComputedStyle(mark).stroke).toBe(system("Highlight"));
});

test("with forced colours a worked example's row is of the same glass, its line before the consumer's button the text's, Demo draws its icon in the colour of button text, Next unavailable is the grey of disabled text, and a picture's frame in the list of parts the system's text colour", async () => {
  const element = document.createElement("novatrail-canvas");
  element.style.width = "400px";
  element.style.setProperty("--novatrail-canvas-ink", "rgb(0, 0, 255)");
  element.workedExample = workedExample();
  element.append(consumerButton());
  document.body.append(element);
  made.push(element);
  await settle();
  const root = element.shadowRoot;
  const row = root?.querySelector(".tools.row");
  const line = row?.querySelector(".line");
  if (!row || !line) throw new Error("the worked example has no row");
  expect(forcedGlass(row)).toEqual([system("Canvas"), "solid", system("CanvasText")]);
  expect(getComputedStyle(line).backgroundColor).toBe(system("CanvasText"));
  const [next, demo] = ["Next", "Demo"].map((label) => buttonOf(element, label));
  if (!next || !demo) throw new Error("the row has no Next and Demo");
  const icon = iconOf(demo);
  expect(getComputedStyle(icon).fill).toBe(system("ButtonText"));
  // The paragraph and the picture beside the sheet, which stands in its frame till its file comes.
  next.click();
  next.click();
  const frame = root?.querySelector(".parts .picture");
  if (!frame) throw new Error("the list has no picture");
  expect(getComputedStyle(frame).borderTopColor).toBe(system("CanvasText"));
  // A hidden demo has no part for Next to open.
  demo.click();
  expect(next.getAttribute("aria-disabled")).toBe("true");
  expect(getComputedStyle(next).color).toBe(system("GrayText"));
  expect(getComputedStyle(icon).fill).toBe(system("ButtonText"));
});

test("with forced colours a picture on an area of the sheet keeps the colours of its file, as a picture does", async () => {
  const element = document.createElement("novatrail-canvas");
  element.style.width = "400px";
  element.workedExample = workedExample({
    demo: [
      {
        picture: "pictures/path.png",
        alt: "A path.",
        area: { left: 100, top: 100, width: 400, height: 300 },
      },
    ],
  });
  // The file made before it is asked for: arrive() waits only for the decodes of files that have
  // come, and a canvas may take longer than that to encode one.
  const file = await quarters();
  element.media = async () => file;
  document.body.append(element);
  made.push(element);
  await arrive();
  buttonOf(element, "Next").click();
  // The middle of each quarter of the picture, on the sheet.
  const shown = await sheetColours(element, [
    [200, 175],
    [400, 175],
    [200, 325],
    [400, 325],
  ]);
  expect(sameColours(shown, QUARTERS)).toEqual([true, true, true, true]);
});

/**
 * The system's pairs of a selected control, Highlight on HighlightText, as axe names colours: one
 * when both are opaque, rgb() of whole channels, and none when either is not — axe blends a
 * translucent colour with what lies under it, as Chromium's Highlight is, and reports no such pair.
 */
function highlight(): Pair[] {
  const probe = document.createElement("div");
  probe.style.cssText = "background-color: Highlight; color: HighlightText";
  document.body.append(probe);
  const { color, backgroundColor } = getComputedStyle(probe);
  probe.remove();
  const hex = (rgb: string) =>
    /^rgb\((\d+), (\d+), (\d+)\)$/
      .exec(rgb)
      ?.slice(1)
      .map((n) => Number(n).toString(16).padStart(2, "0"))
      .join("");
  const [fg, bg] = [hex(color), hex(backgroundColor)];
  return fg === undefined || bg === undefined ? [] : [[`#${fg}`, `#${bg}`]];
}

test.each(KINDS)(
  "$name has no violation that axe finds in forced colours either",
  async ({ put, incomplete, clear = incomplete }) => {
    // The selected tool is in the system's Highlight and HighlightText, whose contrast is the
    // system's, in every engine: Firefox's own palette has them 2.94 to 1, white on #3399ff.
    // The bar's glass is the mode's opaque Canvas, and axe tells what stands on it.
    await axeOf(await put(made), clear, highlight());
  },
);

test("with forced colours the ring round an option the consumer checks is the system's highlight, whole and still, the option as chosen", async () => {
  const kind = KINDS.find(({ name }) => name.endsWith("its ring at its fullest"));
  if (kind === undefined) throw new Error("no kind of an option checked");
  const element = await kind.put(made);
  const chosen = element.shadowRoot?.querySelector<HTMLElement>(
    '.tracing-choices .options button[aria-checked="true"]',
  );
  if (!chosen) throw new Error("no option chosen");
  expect(chosen.getAttribute("aria-busy")).toBe("true");
  expect(chosen.getAnimations({ subtree: true })).toEqual([]);
  const ring = getComputedStyle(chosen, "::after");
  // 3 px off the option's border of 1 px.
  expect([
    ring.borderTopColor,
    ring.borderTopWidth,
    ring.top,
    ring.opacity,
    ring.animationName,
  ]).toEqual([system("Highlight"), "3px", "-7px", "1", "none"]);
  expect(getComputedStyle(chosen).borderTopWidth).toBe("1px");
  expect(getComputedStyle(chosen).opacity).toBe("1");
});

test("with forced colours a marked word and a verdict's ring are the system's highlight, and a hint's outline and its label the colours of links and text", async () => {
  const { element } = await placed(made, 500);
  element.paper = {
    statement: await paperCrop(),
    source: "lesson",
    words: [
      { id: "horns", box: { x: 10, y: 10, width: 30, height: 10 } },
      { id: "hat", box: { x: 50, y: 10, width: 30, height: 10 } },
    ],
  };
  pin(element);
  const root = element.shadowRoot;
  const grip = root?.querySelector<HTMLElement>(".grip");
  await expect.poll(() => grip?.hidden, { timeout: GRIP_MS }).toBe(false);
  // Across the word "hat", 200..320 × 40..80 of the paper's units: hat marked, not horns.
  element.history = [
    {
      kind: "write",
      t: 2,
      on: "tracing",
      stroke: {
        id: 1,
        kind: "pen",
        points: [
          { x: 205, y: 60, t: 1, p: 0.5 },
          { x: 315, y: 58, t: 2, p: 0.5 },
        ],
      },
    },
  ];
  const word = root?.querySelector(".overlay .lit .word");
  if (!word) throw new Error("no word marked");
  expect(getComputedStyle(word).stroke).toBe(system("Highlight"));
  expect(getComputedStyle(word).fill).toBe("none");
  const verdict = element.checkMarks({
    places: [{ place: "horns", mark: "mark" }],
    otherwise: "Mark the sign.",
  });
  expect(verdict.verdict).toBe("not_yet");
  const ring = root?.querySelector(".overlay .ring");
  if (!ring) throw new Error("no ring");
  expect(getComputedStyle(ring).stroke).toBe(system("Highlight"));
  // The outline drawn on the same overlay, as a hint lays it.
  const overlay = root?.querySelector<SVGGElement>(".overlay");
  if (!overlay) throw new Error("no overlay");
  new Overlay(overlay).outline([{ x: 40, y: 40, width: 120, height: 40 }], "Pip shows");
  const outline = root?.querySelector(".overlay .outline");
  const text = root?.querySelector(".overlay .pill text");
  if (!outline || !text) throw new Error("no outline");
  expect(getComputedStyle(outline).stroke).toBe(system("LinkText"));
  expect(getComputedStyle(text).fill).toBe(system("CanvasText"));
  // The program's marks on the parts, as a tap and a right lay them: the ink of the strokes, the
  // veil of a part crossed out the canvas's.
  new Overlay(overlay).mark([
    { box: { x: 40, y: 240, width: 80, height: 60 }, mark: "cross_out" },
    { box: { x: 160, y: 240, width: 80, height: 60 }, mark: "loop" },
    { box: { x: 280, y: 240, width: 60, height: 40 }, mark: "tick" },
  ]);
  const veil = root?.querySelector(".overlay .program .veil");
  const cross = root?.querySelector(".overlay .program line");
  const loop = root?.querySelector(".overlay .program .loop .frame");
  const tick = root?.querySelector(".overlay .program .tick polyline");
  if (!veil || !cross || !loop || !tick) throw new Error("no marks of the program");
  expect(getComputedStyle(veil).fill).toBe(system("Canvas"));
  expect(getComputedStyle(cross).stroke).toBe(system("CanvasText"));
  expect(getComputedStyle(loop).stroke).toBe(system("CanvasText"));
  // The loop hugs its part: a frame 2 units out of its box, clear of the parts beside it.
  expect([
    loop.getAttribute("x"),
    loop.getAttribute("y"),
    loop.getAttribute("width"),
    loop.getAttribute("height"),
  ]).toEqual(["158", "238", "84", "64"]);
  expect(getComputedStyle(tick).stroke).toBe(system("CanvasText"));
  // Rings «Not yet» round two cells of a table that touch go inside them and never meet; a ring
  // round a place with room about it stands its full 5 units out. The row that holds the cells is
  // no place beside them.
  const left = { x: 40, y: 400, width: 60, height: 40 };
  const right = { x: 100, y: 400, width: 60, height: 40 };
  const far = { x: 300, y: 400, width: 60, height: 40 };
  const row = { x: 40, y: 400, width: 120, height: 40 };
  new Overlay(overlay).ring(
    [left, right, far].map((box) => ({ box })),
    [row, left, right, far],
  );
  const rings = [...(root?.querySelectorAll(".overlay .ring") ?? [])]
    .slice(-3)
    .map((ring) => ["x", "width"].map((name) => Number(ring.getAttribute(name))));
  expect(rings).toEqual([
    [41.75, 56.5],
    [101.75, 56.5],
    [295, 70],
  ]);
});
