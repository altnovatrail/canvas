import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { budget } from "../core/budget.fixture.js";
import { CROP } from "../core/crop.js";
import type { View } from "../core/screen.js";
import { workForCheck } from "../core/submission.js";
import { sheetTask } from "../core/tasks.fixture.js";
import type { ExportedPaper, NovatrailCanvas } from "./index.js";
import { at, GRIP_MS, paperCrop, pin, placed, settle } from "./pointer.fixture.js";
import { probe } from "./probe.js";
import { PAGE_ZOOM } from "./session.js";

// A task of a module whose answer is a choice: its options are radio buttons on the tracing
// paper under its picture, behind one button till the learner presses it, a part of the paper that
// grows to hold them, moves and scales with it, and leaves the paper round them to the ink. A tap
// tells an optiontap, and the element shows as chosen, and as judged, what the consumer sets alone.
// The paper of a task of a module is opaque. Its work holds the crop of the strokes alone beside
// the crop with the paper.

const made: HTMLElement[] = [];
afterEach(() => {
  for (const element of made.splice(0)) element.remove();
  // The zoom is the page's: one a test left would lay the next test's sheet by it.
  PAGE_ZOOM.set(1);
});

const THREE = ["7", "8", "9"];

/**
 * A task of a module on an element 500 CSS px wide: its picture a crop of 200 × 50 px, a paper of
 * 800 × 200 units at its own size where it starts, at (180, 60), and its options under it, laid out,
 * shown by their button unless `shut`, or by `optionsOpen` if `open`, the element styled by `style`.
 */
async function module(
  options: readonly string[] | null = THREE,
  shut = false,
  style: Record<string, string> = {},
  open = false,
) {
  const { element, root, canvas, view } = await placed(made, 500);
  for (const [name, value] of Object.entries(style)) element.style.setProperty(name, value);
  const statement = await paperCrop();
  element.paper = {
    statement,
    source: "module",
    ...(options === null ? {} : { options }),
    ...(open ? { optionsOpen: true } : {}),
  };
  pin(element);
  const grip = root.querySelector<HTMLElement>(".grip");
  const band = root.querySelector<HTMLElement>(".tracing-choices");
  const group = root.querySelector<HTMLElement>(".tracing-choices .options");
  const reveal = root.querySelector<HTMLButtonElement>(".tracing-choices .reveal");
  const edge = root.querySelector<SVGRectElement>(".tracing .edge");
  const image = root.querySelector<SVGImageElement>(".tracing image");
  if (!grip || !band || !group || !reveal || !edge || !image) {
    throw new Error("the element has no tracing paper");
  }
  await expect.poll(() => grip.hidden, { timeout: GRIP_MS }).toBe(false);
  await settle();
  await settle();
  const taps: number[] = [];
  element.addEventListener("optiontap", (event) => taps.push(event.detail.option));
  if (!shut && !open && options !== null) {
    reveal.click();
    await settle();
    await settle();
  }
  const buttons = () => [...group.querySelectorAll("button")];
  return {
    element,
    root,
    canvas,
    view,
    band,
    group,
    reveal,
    edge,
    image,
    buttons,
    taps,
    statement,
  };
}

/** A mouse's stroke on the canvas through the points of the sheet given, by a script. */
function write(canvas: HTMLCanvasElement, view: () => View, ...points: [number, number][]) {
  const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, bubbles: true };
  const send = (type: string, [x, y]: [number, number], init: PointerEventInit) =>
    canvas.dispatchEvent(
      new PointerEvent(type, { ...mouse, ...at(canvas, view(), x, y), ...init }),
    );
  const [first, ...rest] = points;
  if (first === undefined) return;
  send("pointerdown", first, { button: 0, buttons: 1, pressure: 0.5 });
  for (const point of rest) send("pointermove", point, { buttons: 1, pressure: 0.5 });
  send("pointerup", rest.at(-1) ?? first, { button: 0, buttons: 0 });
}

/** Whether a part of the options is seen: shut, they are laid out in their room unseen. */
const seen = (part: Element) => getComputedStyle(part).visibility === "visible";

/** Whether two places on the screen meet, within the paper's edge of a CSS pixel and its rounding. */
function near(a: number, b: number): boolean {
  return Math.abs(a - b) < 1.5;
}

/** The paper made larger or smaller by the learner, a press of the bar of scale: by how much. */
async function scaledBy(element: NovatrailCanvas, name: "Larger" | "Smaller"): Promise<number> {
  const before = element.tracing?.scale ?? 1;
  const buttons = element.shadowRoot?.querySelectorAll<HTMLElement>(".tracing-scale button") ?? [];
  [...buttons].find((button) => button.textContent === name)?.click();
  await settle();
  await settle();
  return (element.tracing?.scale ?? 1) / before;
}

/** The layers a stroke of the history was written on: the paper's, or the sheet's. */
function layers(element: NovatrailCanvas) {
  return element.history.flatMap((event) =>
    event.kind === "write" ? [event.on === undefined ? "sheet" : event.on] : [],
  );
}

/** The work of a task from paper for checking, not null. */
async function paperWork(element: NovatrailCanvas): Promise<ExportedPaper> {
  const work = (await element.exportWork()) as ExportedPaper | null;
  if (work === null || !("statement" in work)) throw new Error("no work of a task from paper");
  return work;
}

test("shows a task of a module's options as radio buttons under its picture, a group named in the element's language, none chosen, the first a stop of Tab; the paper's edge holds them", async () => {
  const { element, band, group, edge, image, buttons } = await module();
  expect(band.hidden).toBe(false);
  expect(seen(group)).toBe(true);
  expect(group.getAttribute("role")).toBe("radiogroup");
  expect(group.getAttribute("aria-label")).toBe("Answers");
  expect(buttons().map((button) => button.textContent)).toEqual(THREE);
  expect(buttons().map((button) => button.getAttribute("role"))).toEqual([
    "radio",
    "radio",
    "radio",
  ]);
  expect(buttons().map((button) => button.getAttribute("aria-checked"))).toEqual([
    "false",
    "false",
    "false",
  ]);
  expect(buttons().map((button) => button.tabIndex)).toEqual([0, -1, -1]);
  expect(element.chosen).toBeUndefined();
  // Under the picture, within the paper's edge, which grew down to hold them.
  const picture = image.getBoundingClientRect();
  const paper = edge.getBoundingClientRect();
  const options = band.getBoundingClientRect();
  expect(near(options.top, picture.bottom)).toBe(true);
  expect(near(options.bottom, paper.bottom)).toBe(true);
  expect(near(options.left, paper.left) && near(options.right, paper.right)).toBe(true);
  for (const button of buttons()) {
    const box = button.getBoundingClientRect();
    expect(box.top).toBeGreaterThan(picture.bottom);
    expect(box.bottom).toBeLessThan(paper.bottom);
  }
  element.lang = "ru";
  await settle();
  expect(group.getAttribute("aria-label")).toBe("Варианты ответа");
});

test("shows as chosen what the consumer sets alone: a tap tells and chooses nothing, and other options drop the choice", async () => {
  const { element, buttons, taps } = await module();
  element.chosen = 1;
  expect(element.chosen).toBe(1);
  expect(buttons().map((button) => button.getAttribute("aria-checked"))).toEqual([
    "false",
    "true",
    "false",
  ]);
  expect(buttons().map((button) => button.tabIndex)).toEqual([-1, 0, -1]);
  buttons()[2]?.click();
  expect(taps).toEqual([2]);
  expect(element.chosen).toBe(1);
  expect(buttons()[2]?.getAttribute("aria-checked")).toBe("false");
  element.chosen = undefined;
  expect(buttons().map((button) => button.getAttribute("aria-checked"))).toEqual([
    "false",
    "false",
    "false",
  ]);
  // The same crop in a new object with the same options keeps the choice; other options drop it.
  element.chosen = 0;
  const statement = element.paper?.statement as Blob;
  element.paper = { statement, source: "module", options: [...THREE] };
  expect(element.chosen).toBe(0);
  element.paper = { statement, source: "module", options: ["7", "8"] };
  expect(element.chosen).toBeUndefined();
  expect(buttons().map((button) => button.textContent)).toEqual(["7", "8"]);
  // A new task from paper comes with none chosen.
  element.chosen = 1;
  element.paper = { statement: await paperCrop(100, 50), source: "module", options: ["7", "8"] };
  expect(element.chosen).toBeUndefined();
});

test("takes options on a task of a module alone, each a text, and a chosen index within them alone", async () => {
  const { element } = await module();
  const statement = element.paper?.statement as Blob;
  for (const options of [[], ["7"], ["7", " "], ["7", ""], [7, 8], "7"]) {
    expect(() => {
      element.paper = { statement, source: "module", options } as never;
    }).toThrow(TypeError);
  }
  expect(() => {
    element.paper = { statement, options: ["7", "8"] };
  }).toThrow(TypeError);
  for (const option of [3, -1, 1.5, "1", null]) {
    expect(() => {
      element.chosen = option as never;
    }).toThrow(TypeError);
  }
  expect(element.chosen).toBeUndefined();
  const bare = document.createElement("novatrail-canvas");
  made.push(bare);
  expect(() => {
    bare.chosen = 0;
  }).toThrow(TypeError);
  const { element: plain, band, group } = await module(null);
  expect(band.hidden).toBe(true);
  expect(group.children).toHaveLength(0);
  expect(() => {
    plain.chosen = 0;
  }).toThrow(TypeError);
});

test("a pointer's tap on an option tells an optiontap from the element, bubbling and composed, its detail frozen, and writes nothing", async () => {
  const { element, buttons } = await module();
  const heard: Event[] = [];
  document.addEventListener("optiontap", (event) => heard.push(event), { once: true });
  const button = buttons()[1];
  if (!button) throw new Error("no option");
  await userEvent.click(button);
  const [event] = heard;
  if (!(event instanceof CustomEvent)) throw new Error("no optiontap reached the document");
  expect(event.target).toBe(element);
  expect([event.bubbles, event.composed]).toEqual([true, true]);
  expect(event.detail).toEqual({ option: 1 });
  expect(Object.isFrozen(event.detail)).toBe(true);
  expect(element.history).toEqual([]);
});

test("the options are one stop of Tab, the arrows move among them round, choosing nothing, and Enter or Space tells", async () => {
  const { element, root, buttons, taps } = await module();
  element.chosen = 1;
  const [first, second, third] = buttons();
  if (!first || !second || !third) throw new Error("no options");
  second.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(root.activeElement).toBe(third);
  await userEvent.keyboard("{ArrowDown}");
  expect(root.activeElement).toBe(first);
  await userEvent.keyboard("{ArrowLeft}");
  expect(root.activeElement).toBe(third);
  await userEvent.keyboard("{Home}");
  expect(root.activeElement).toBe(first);
  await userEvent.keyboard("{End}");
  expect(root.activeElement).toBe(third);
  await userEvent.keyboard("{ArrowUp}");
  expect(root.activeElement).toBe(second);
  expect(taps).toEqual([]);
  expect(buttons().map((button) => button.tabIndex)).toEqual([-1, 0, -1]);
  await userEvent.keyboard("{ArrowLeft}");
  await userEvent.keyboard("{Enter}");
  await userEvent.keyboard("{ArrowRight}");
  await userEvent.keyboard(" ");
  expect(taps).toEqual([0, 1]);
  expect(element.chosen).toBe(1);
});

test("a press on the picture writes on the paper, one in the options' room nothing, shut or open, and the options take their own presses", async () => {
  const { element, root, canvas, view, reveal, buttons, edge } = await module(THREE, true);
  const paper = edge.getBoundingClientRect();
  // Left of the options, centred on their band, under the picture, on the paper.
  const beside: [number, number] = [300, 300];
  const point = at(canvas, view(), ...beside);
  expect(point.clientY).toBeLessThan(paper.bottom);
  for (const shut of [true, false]) {
    if (!shut) reveal.click();
    await settle();
    // The canvas has the press still, so that a finger there scrolls and an eraser erases.
    expect(root.elementFromPoint(point.clientX, point.clientY)).toBe(canvas);
    write(canvas, view, beside, [340, 320]);
    expect(layers(element)).toEqual([]);
  }
  write(canvas, view, [300, 200], [340, 220]);
  expect(layers(element)).toEqual(["tracing"]);
  const [onPaper] = element.history;
  if (onPaper?.kind !== "write") throw new Error("no stroke");
  expect(onPaper.stroke.points[0]?.y).toBeCloseTo(140, 0);
  // Under the paper, on the sheet.
  write(canvas, view, [650, 600], [690, 620]);
  expect(layers(element)).toEqual(["tracing", "sheet"]);
  // An option's middle is the option's.
  const box = buttons()[0]?.getBoundingClientRect();
  if (!box) throw new Error("no option");
  const middle = root.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  expect(middle?.closest("button")).toBe(buttons()[0]);
});

test("lays long options out in rows that wrap within the paper, a long one within its pill, and the paper grows down to hold them, alike at any scale", async () => {
  const long = [
    "December",
    "January",
    "February",
    "September",
    "November",
    "A month whose name is far too long to stand in one line of the paper's width at all, however wide the paper is laid out and however small its letters are",
  ];
  const short = await module();
  const { element, band: strip, edge, image, buttons } = await module(long);
  const rows = new Set(buttons().map((button) => Math.round(button.getBoundingClientRect().top)));
  expect(rows.size).toBeGreaterThan(2);
  const within = strip.getBoundingClientRect();
  for (const button of buttons()) {
    const box = button.getBoundingClientRect();
    expect(box.left).toBeGreaterThanOrEqual(within.left);
    expect(box.right).toBeLessThanOrEqual(within.right);
  }
  const last = buttons().at(-1)?.getBoundingClientRect();
  const first = buttons()[0]?.getBoundingClientRect();
  if (!last || !first) throw new Error("no options");
  expect(last.height).toBeGreaterThan(first.height * 1.2);
  // The paper holds them all: taller than with one row, its edge at their bottom.
  const band = (paper: { edge: SVGRectElement; image: SVGImageElement }) =>
    paper.edge.getBoundingClientRect().height - paper.image.getBoundingClientRect().height;
  expect(band({ edge, image })).toBeGreaterThan(band(short) * 2);
  expect(near(within.bottom, edge.getBoundingClientRect().bottom)).toBe(true);
  // As much larger on the screen as the learner makes the paper, in the same rows.
  const before = band({ edge, image });
  const by = await scaledBy(element, "Larger");
  expect(by).toBeGreaterThan(1.1);
  expect(band({ edge, image }) / before).toBeCloseTo(by, 1);
  expect(
    new Set(buttons().map((button) => Math.round(button.getBoundingClientRect().top))).size,
  ).toBe(rows.size);
});

test("keeps the chosen paper's frame and its corners over the options' band", async () => {
  const { root, band } = await module();
  const grip = root.querySelector<HTMLButtonElement>(".grip");
  const frame = root.querySelector<HTMLElement>(".tracing-frame");
  if (!grip || !frame) throw new Error("no grip or frame");
  const { left, top } = grip.getBoundingClientRect();
  const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, bubbles: true };
  const where = { clientX: left + 10, clientY: top + 10 };
  grip.dispatchEvent(
    new PointerEvent("pointerdown", { ...mouse, ...where, button: 0, buttons: 1 }),
  );
  grip.dispatchEvent(new PointerEvent("pointerup", { ...mouse, ...where, button: 0, buttons: 0 }));
  await settle();
  expect(frame.hidden).toBe(false);
  expect(band.compareDocumentPosition(frame) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  const box = frame.getBoundingClientRect();
  // The bottom left corner, over the band's corner, takes a press.
  expect(root.elementFromPoint(box.left + 2, box.bottom - 2)?.closest(".corner")).toBe(
    frame.querySelector(".corner.bl"),
  );
});

test("hides the options with the paper, and shows them with it again", async () => {
  const { element, band, group } = await module();
  element.tracing = { at: [180, 60], hidden: true };
  await settle();
  expect(band.hidden).toBe(true);
  element.tracing = { at: [180, 60], hidden: false };
  await settle();
  expect(band.hidden).toBe(false);
  expect(seen(group)).toBe(true);
});

test("keeps the options behind one round button with an icon alone at the paper's bottom right, which shows them in its place, a band across the paper's bottom, and tells nothing; a new task shuts them again", async () => {
  const { element, root, band, group, reveal, edge, image, taps } = await module(THREE, true);
  expect(band.hidden).toBe(false);
  expect(seen(group)).toBe(false);
  expect(reveal.hidden).toBe(false);
  expect(reveal.getAttribute("role")).toBeNull();
  expect(reveal.type).toBe("button");
  expect(reveal.textContent).toBe("");
  expect(reveal.getAttribute("aria-label")).toBe("Answer options");
  expect(reveal.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  // Under the picture, at the paper's right, within it; round.
  const picture = image.getBoundingClientRect();
  const shut = reveal.getBoundingClientRect();
  const paper = edge.getBoundingClientRect();
  expect(shut.top).toBeGreaterThan(picture.bottom);
  expect(shut.bottom).toBeLessThan(paper.bottom);
  expect(shut.right).toBeLessThan(paper.right);
  expect(shut.left).toBeGreaterThan(paper.left + paper.width * 0.8);
  expect(Math.abs(shut.width - shut.height)).toBeLessThan(0.5);
  const style = getComputedStyle(reveal);
  expect([style.backgroundColor, style.color]).toEqual(["rgb(0, 113, 227)", "rgb(255, 255, 255)"]);
  // The band stands there already, grey and empty, the button in the middle of its last row.
  const room = getComputedStyle(band, "::before");
  expect(room.backgroundColor).toBe("rgb(245, 245, 247)");
  expect(near(band.getBoundingClientRect().top, picture.bottom)).toBe(true);
  expect(near(band.getBoundingClientRect().bottom, paper.bottom)).toBe(true);
  const row = [...group.querySelectorAll("button")].at(-1)?.getBoundingClientRect() as DOMRect;
  expect(near((shut.top + shut.bottom) / 2, (row.top + row.bottom) / 2)).toBe(true);
  const lay = element.tracing;
  reveal.click();
  await settle();
  await settle();
  expect(taps).toEqual([]);
  expect(reveal.hidden).toBe(true);
  expect(getComputedStyle(reveal).display).toBe("none");
  expect(seen(group)).toBe(true);
  // The band from the picture's bottom to the paper's, grey, the options in it centred.
  const opened = edge.getBoundingClientRect();
  const strip = group.getBoundingClientRect();
  expect(element.tracing).toBe(lay);
  for (const side of ["left", "top", "width", "height"] as const) {
    expect(opened[side]).toBe(paper[side]);
  }
  expect(near(strip.top, picture.bottom) && near(strip.bottom, opened.bottom)).toBe(true);
  expect(getComputedStyle(group).backgroundColor).toBe("rgb(245, 245, 247)");
  const chips = [...group.querySelectorAll("button")].map((button) =>
    button.getBoundingClientRect(),
  );
  const left = Math.min(...chips.map((chip) => chip.left));
  const right = Math.max(...chips.map((chip) => chip.right));
  expect(Math.abs(left - strip.left - (strip.right - right))).toBeLessThan(1.5);
  // The same crop anew keeps them shown; another crop shuts them, the same texts too.
  const statement = element.paper?.statement as Blob;
  element.paper = { statement, source: "module", options: [...THREE] };
  expect(seen(group)).toBe(true);
  element.paper = { statement: await paperCrop(100, 50), source: "module", options: [...THREE] };
  expect(reveal.hidden).toBe(false);
  expect(seen(group)).toBe(false);
  element.lang = "ru";
  await settle();
  expect(reveal.getAttribute("aria-label")).toBe("Варианты ответа");
  expect(root.activeElement).not.toBe(reveal);
});

test("opens the options as the paper comes with optionsOpen, with no press and no button, the paper in its room; refuses it without options or not a boolean", async () => {
  const { element, root, group, reveal, edge, band, buttons, taps } = await module(
    THREE,
    false,
    {},
    true,
  );
  expect(reveal.hidden).toBe(true);
  expect(seen(group)).toBe(true);
  expect(taps).toEqual([]);
  // The focus stays where it was: nobody pressed.
  expect(root.activeElement).toBeNull();
  const pressed = await module();
  const [by, own] = [pressed.edge, edge].map((each) => each.getBoundingClientRect());
  expect(near(own?.height ?? 0, by?.height ?? 1) && near(own?.width ?? 0, by?.width ?? 1)).toBe(
    true,
  );
  expect(near(band.getBoundingClientRect().bottom, own?.bottom ?? 0)).toBe(true);
  for (const button of buttons()) {
    expect(button.getBoundingClientRect().height).toBeGreaterThan(43.5);
  }
  buttons()[1]?.click();
  expect(taps).toEqual([1]);
  // Unset on the same crop shuts nothing; another crop waits behind the button; set, it opens.
  const statement = element.paper?.statement as Blob;
  element.paper = { statement, source: "module", options: [...THREE], optionsOpen: false };
  await settle();
  expect(seen(group)).toBe(true);
  const other = await paperCrop(100, 50);
  element.paper = { statement: other, source: "module", options: [...THREE] };
  await settle();
  await settle();
  expect(seen(group)).toBe(false);
  element.paper = { statement: other, source: "module", options: [...THREE], optionsOpen: true };
  await expect.poll(() => seen(group)).toBe(true);
  expect(() => {
    element.paper = { statement, source: "module", optionsOpen: true };
  }).toThrow(TypeError);
  expect(() => {
    element.paper = { statement, source: "module", options: THREE, optionsOpen: 1 } as never;
  }).toThrow(TypeError);
});

test("keeps the options' button a finger's size on the screen on a paper shown small, the paper's size the same", async () => {
  const { element, reveal, edge } = await module(THREE, true);
  const whole = edge.getBoundingClientRect().height;
  let by = 1;
  while (by > 0.41) by *= await scaledBy(element, "Smaller");
  const small = reveal.getBoundingClientRect();
  expect(small.width).toBeGreaterThan(31.5);
  expect(Math.abs(small.width - small.height)).toBeLessThan(0.5);
  expect(Math.abs(edge.getBoundingClientRect().height - whole * by)).toBeLessThan(1);
  expect(small.right).toBeLessThan(edge.getBoundingClientRect().right);
  expect(small.bottom).toBeLessThan(edge.getBoundingClientRect().bottom);
});

/** The options' letters on the screen in 400ths of the paper's width there, and the band's height. */
function lettersOn(band: HTMLElement, chip: HTMLElement) {
  const { width, height } = band.getBoundingClientRect();
  const letters = Number.parseFloat(getComputedStyle(chip).fontSize) * (width / band.offsetWidth);
  return { letters: (letters / width) * 400, band: (height / width) * 400 };
}

test("lays the options' letters by the consumer's --novatrail-canvas-paper-letters, in 400ths of the paper's width, read as the task's picture is read; 15 by default", async () => {
  const letters = "--novatrail-canvas-paper-letters";
  const plain = await module();
  const by15 = lettersOn(plain.band, plain.buttons()[0] as HTMLElement);
  expect(Math.abs(by15.letters - 15)).toBeLessThan(0.1);
  for (const value of ["abc", "0", "-3", "22px"]) {
    const { band, buttons } = await module(THREE, false, { [letters]: value });
    expect(Math.abs(lettersOn(band, buttons()[0] as HTMLElement).letters - 15)).toBeLessThan(0.1);
  }
  const { element, band, buttons, reveal, edge } = await module(THREE, false, { [letters]: "22" });
  const by22 = lettersOn(band, buttons()[0] as HTMLElement);
  expect(Math.abs(by22.letters - 22)).toBeLessThan(0.1);
  // The chips and their band grow with the letters, and the paper's edge still holds them.
  expect(by22.band).toBeGreaterThan(by15.band * 1.3);
  expect(near(band.getBoundingClientRect().bottom, edge.getBoundingClientRect().bottom)).toBe(true);
  // A change of the property lays out nothing anew till the next task's picture is read.
  element.style.setProperty(letters, "30");
  await settle();
  await settle();
  expect(lettersOn(band, buttons()[0] as HTMLElement).letters).toBeCloseTo(22, 1);
  element.paper = { statement: await paperCrop(), source: "module", options: THREE };
  await settle();
  await settle();
  reveal.click();
  await expect
    .poll(() => lettersOn(band, buttons()[0] as HTMLElement).letters, { timeout: GRIP_MS })
    .toBeCloseTo(30, 1);
});

test("the options' band stays above the room the consumer keeps over its bars for its cards, shut and open", async () => {
  const element = document.createElement("novatrail-canvas");
  element.style.width = "600px";
  element.style.height = "500px";
  element.style.setProperty("--novatrail-canvas-pad-bottom", "80px");
  element.style.setProperty("--novatrail-canvas-card-room", "120px");
  document.body.append(element);
  made.push(element);
  const options = ["December", "January", "February", "September", "November"];
  element.paper = { statement: await paperCrop(100, 60), source: "module", options };
  const root = element.shadowRoot;
  const grip = root?.querySelector<HTMLElement>(".grip");
  const group = root?.querySelector<HTMLElement>(".tracing-choices .options");
  const reveal = root?.querySelector<HTMLButtonElement>(".tracing-choices .reveal");
  if (!grip || !group || !reveal) throw new Error("the element has no tracing paper");
  await expect.poll(() => grip.hidden, { timeout: GRIP_MS }).toBe(false);
  await settle();
  await settle();
  const floor = Math.min(
    element.getBoundingClientRect().bottom - 80,
    document.documentElement.clientHeight,
  );
  const shut = element.tracing;
  expect(group.getBoundingClientRect().bottom).toBeLessThanOrEqual(floor - 120 + 1);
  reveal.click();
  await settle();
  await settle();
  await settle();
  expect(element.tracing).toBe(shut);
  expect(seen(group)).toBe(true);
  expect(group.getBoundingClientRect().bottom).toBeLessThanOrEqual(floor - 120 + 1);
});

test("the button that shows the options is a stop of Tab, and Enter on it takes the focus to the option Tab comes to", async () => {
  const { element, root, reveal, buttons, taps } = await module(THREE, true);
  element.chosen = 2;
  reveal.focus();
  await userEvent.keyboard("{Enter}");
  await settle();
  expect(reveal.hidden).toBe(true);
  expect(root.activeElement).toBe(buttons()[2]);
  expect(taps).toEqual([]);
});

/**
 * A task of a module on an element 390 × 640 CSS px, as a phone's, a band of the consumer's 60 px
 * over its top and bars of 80 px over its bottom, styled by `style` too: a tall statement, `tall`
 * pixels to its 200 across, over the options, the last of them chosen, shut behind their button.
 * `room` is where the paper may lie, client pixels.
 */
async function phone(tall: number, options: readonly string[], style: Record<string, string> = {}) {
  const element = document.createElement("novatrail-canvas");
  element.style.width = "390px";
  element.style.height = "640px";
  element.style.setProperty("--novatrail-canvas-top", "60px");
  element.style.setProperty("--novatrail-canvas-pad-bottom", "80px");
  for (const [name, value] of Object.entries(style)) element.style.setProperty(name, value);
  document.body.append(element);
  made.push(element);
  element.paper = { statement: await paperCrop(200, tall), source: "module", options };
  element.chosen = options.length - 1;
  const root = element.shadowRoot as ShadowRoot;
  const part = <T extends HTMLElement>(name: string) => root.querySelector<T>(name) as T;
  await expect.poll(() => part(".grip").hidden, { timeout: GRIP_MS }).toBe(false);
  await settle();
  await settle();
  const { top } = element.getBoundingClientRect();
  return {
    element,
    root,
    viewport: part(".viewport"),
    band: part(".tracing-choices"),
    reveal: part<HTMLButtonElement>(".tracing-choices .reveal"),
    buttons: () => [...root.querySelectorAll<HTMLElement>(".tracing-choices .options button")],
    room: { top: top + 60, bottom: top + 640 - 80 },
  };
}

/** The paper fitted to its options opened, scrolled and drawn there. */
async function opened() {
  for (let frames = 0; frames < 4; frames += 1) await settle();
}

const MONTHS = ["December", "January", "February", "September", "November"];

test("opened by a tap, the options past the sheet's bottom take the focus with no scroll of the browser's: the paper fits smaller, its statement's beginning in sight", async () => {
  // No bars over the bottom: the paper ends at the sheet's edge, and the option chosen opens past it.
  const { root, viewport, band, reveal, buttons, room } = await phone(330, MONTHS, {
    "--novatrail-canvas-pad-bottom": "0px",
  });
  await userEvent.click(reveal);
  await opened();
  expect(root.activeElement).toBe(buttons().at(-1));
  expect(viewport.scrollTop).toBe(0);
  expect(band.getBoundingClientRect().bottom).toBeLessThanOrEqual(room.bottom + 80 + 1);
});

test("a paper too tall to fit scrolls as the keyboard opens its options only as far as brings the one in focus above the consumer's bars", async () => {
  const { root, viewport, reveal, room } = await phone(400, MONTHS, {
    "--novatrail-canvas-card-room": "100px",
    "--novatrail-canvas-paper-letters": "21",
  });
  // By the keyboard, whose focus every engine gives, on the option chosen, past the sheet's edge.
  reveal.focus({ preventScroll: true });
  await userEvent.keyboard("{Enter}");
  await opened();
  expect(viewport.scrollTop).toBeGreaterThan(0);
  const option = root.activeElement?.getBoundingClientRect();
  expect(near(option?.bottom ?? 0, room.bottom)).toBe(true);
});

test("the keyboard's focus on an option out of sight brings it in, clear of the consumer's bars, as the options open and by the arrows", async () => {
  const { element, root, viewport, reveal, buttons, room } = await phone(
    100,
    Array.from({ length: 14 }, (_, n) => `The answer of the number ${n + 1}`),
    { "--novatrail-canvas-paper-letters": "21" },
  );
  const inRoom = (option: Element | undefined) => {
    const box = (option as Element).getBoundingClientRect();
    return box.top >= room.top - 1 && box.bottom <= room.bottom + 1;
  };
  reveal.focus({ preventScroll: true });
  await userEvent.keyboard("{Enter}");
  await opened();
  // More of them than the room holds: the chosen one, which has the focus, is the last.
  expect(inRoom(buttons()[0])).toBe(false);
  expect(root.activeElement).toBe(buttons().at(-1));
  expect(inRoom(buttons().at(-1))).toBe(true);
  await userEvent.keyboard("{Home}");
  await settle();
  expect(root.activeElement).toBe(buttons()[0]);
  expect(inRoom(buttons()[0])).toBe(true);
  // An option in sight already moves nothing.
  const { scrollTop } = viewport;
  await userEvent.keyboard("{ArrowDown}");
  await settle();
  expect(root.activeElement).toBe(buttons()[1]);
  expect(viewport.scrollTop).toBe(scrollTop);
  await userEvent.keyboard("{Home}{ArrowUp}");
  await settle();
  expect(root.activeElement).toBe(buttons().at(-1));
  expect(inRoom(buttons().at(-1))).toBe(true);
  // A paper that runs past the side of the sheet in sight: across too, clear of the bar of tools.
  element.zoom = 2;
  await opened();
  const { right } = viewport.getBoundingClientRect();
  const bar = (root.querySelector(".tools") as Element).getBoundingClientRect().right;
  for (const [key, n] of [
    ["{Home}", 0],
    ["{End}", 13],
  ] as const) {
    viewport.scrollLeft = 0;
    await settle();
    const option = buttons()[n] as HTMLElement;
    expect(option.getBoundingClientRect().right).toBeGreaterThan(right);
    await userEvent.keyboard(key);
    await settle();
    expect(root.activeElement).toBe(option);
    expect(inRoom(option)).toBe(true);
    expect(viewport.scrollLeft).toBeGreaterThan(0);
    expect(option.getBoundingClientRect().left).toBeGreaterThanOrEqual(bar);
  }
});

test("draws what each option came to: correct green with a tick, not yet orange and struck out, and once one is correct the rest faded; each named so", async () => {
  const { element, group, buttons } = await module();
  const look = () =>
    buttons().map((button) => {
      const style = getComputedStyle(button);
      const words = button.querySelector("span") as HTMLElement;
      const tick = button.querySelector(".tick") as Element;
      return {
        verdict: button.dataset.verdict,
        background: style.backgroundColor,
        color: style.color,
        struck: getComputedStyle(words).textDecorationLine,
        tick: getComputedStyle(tick).display !== "none",
        opacity: style.opacity,
        name: button.getAttribute("aria-label"),
        disabled: button.getAttribute("aria-disabled"),
      };
    });
  expect(element.optionVerdicts).toEqual([]);
  const plain = look();
  element.optionVerdicts = ["not_yet", null, null];
  expect(Object.isFrozen(element.optionVerdicts)).toBe(true);
  const [notYet, open, also] = look();
  expect(notYet).toEqual({
    verdict: "not_yet",
    background: "rgb(255, 241, 230)",
    color: "rgb(160, 65, 0)",
    struck: "line-through",
    tick: false,
    opacity: "1",
    name: "7: not yet",
    disabled: "true",
  });
  expect(open).toEqual(plain[1]);
  expect(also).toEqual(plain[2]);
  expect(group.hasAttribute("data-solved")).toBe(false);
  element.optionVerdicts = ["not_yet", "correct", null];
  const [first, right, faded] = look();
  expect(right).toEqual({
    verdict: "correct",
    background: "rgb(36, 138, 61)",
    color: "rgb(255, 255, 255)",
    struck: "none",
    tick: true,
    opacity: "1",
    name: "8: correct",
    disabled: "true",
  });
  expect([first?.opacity, faded?.opacity]).toEqual(["0.4", "0.4"]);
  expect([faded?.verdict, faded?.name, faded?.disabled]).toEqual([undefined, null, "true"]);
  // The words of the verdict in the element's language; the texts stay the options'.
  element.lang = "ru";
  await settle();
  expect(buttons().map((button) => button.getAttribute("aria-label"))).toEqual([
    "7: пока нет",
    "8: верно",
    null,
  ]);
  expect(buttons().map((button) => button.textContent)).toEqual(THREE);
  // None judged again, as it was.
  element.optionVerdicts = [null, null, null];
  expect(look()).toEqual(plain);
});

test("an option judged tells no optiontap, by a tap or the keyboard, nor does any once one is correct; the arrows still move among them", async () => {
  const { element, root, buttons, taps } = await module();
  element.optionVerdicts = ["not_yet", null, null];
  const [first, second, third] = buttons();
  if (!first || !second || !third) throw new Error("no options");
  // A pointer's press goes to a button marked disabled all the same: the element turns it away.
  const press = { force: true } as const;
  await userEvent.click(first, press);
  first.focus();
  await userEvent.keyboard("{Enter}");
  await userEvent.click(second);
  expect(taps).toEqual([1]);
  element.optionVerdicts = ["not_yet", null, "correct"];
  await userEvent.click(second, press);
  await userEvent.click(third, press);
  second.focus();
  await userEvent.keyboard(" ");
  await userEvent.keyboard("{ArrowRight}");
  expect(root.activeElement).toBe(third);
  await userEvent.keyboard("{Enter}");
  expect(taps).toEqual([1]);
  expect(element.history).toEqual([]);
});

test("while the consumer checks the option chosen, a ring round it pulses, the option itself as chosen and busy, and no option tells an optiontap, by a tap or the keyboard, though none looks disabled", {
  timeout: budget(967),
}, async () => {
  expect(matchMedia("(prefers-reduced-motion: no-preference)").matches).toBe(true);
  const { element, root, buttons, taps } = await module();
  const look = () =>
    buttons().map((button) => {
      const style = getComputedStyle(button);
      const ring = getComputedStyle(button, "::after");
      return {
        busy: button.getAttribute("aria-busy"),
        disabled: button.getAttribute("aria-disabled"),
        background: style.backgroundColor,
        color: style.color,
        opacity: style.opacity,
        animation: style.animationName,
        ring:
          ring.content === "none" || ring.content === "normal"
            ? null
            : [
                ring.position,
                ring.top,
                ring.left,
                ring.borderTopWidth,
                ring.borderTopStyle,
                ring.borderTopColor,
                ring.animationName,
                ring.animationDuration,
                ring.animationTimingFunction,
                ring.animationIterationCount,
              ].join(" "),
      };
    });
  element.chosen = 1;
  const chosen = look();
  expect(chosen.map((option) => option.ring)).toEqual([null, null, null]);
  expect(element.optionChecking).toBe(false);
  element.optionChecking = true;
  expect(element.optionChecking).toBe(true);
  const [first, second, third] = look();
  expect(second).toEqual({
    ...chosen[1],
    busy: "true",
    ring: "absolute -6px -6px 3px solid rgb(0, 113, 227) novatrail-checking 1.2s ease-in-out infinite",
  });
  expect([first, third]).toEqual([chosen[0], chosen[2]]);
  const [one, two, three] = buttons();
  if (!one || !two || !three) throw new Error("no options");
  // The ring's opacity runs from nothing up to whole and back; the option's own stays whole.
  const pulse = two.getAnimations({ subtree: true })[0];
  if (pulse === undefined) throw new Error("the ring does not pulse");
  pulse.pause();
  pulse.currentTime = 600;
  expect(getComputedStyle(two, "::after").opacity).toBe("1");
  pulse.currentTime = 0;
  expect(getComputedStyle(two, "::after").opacity).toBe("0");
  expect(getComputedStyle(two).opacity).toBe("1");
  pulse.play();
  await userEvent.click(one);
  await userEvent.click(two);
  await userEvent.click(three);
  three.focus();
  await userEvent.keyboard("{Enter}");
  await userEvent.keyboard("{ArrowLeft}");
  expect(root.activeElement).toBe(two);
  await userEvent.keyboard(" ");
  expect(taps).toEqual([]);
  expect(element.history).toEqual([]);
  // Done, as it was: each tells again.
  element.optionChecking = false;
  expect(look()).toEqual(chosen);
  await userEvent.click(three);
  expect(taps).toEqual([2]);
  // A wait with none chosen shows nothing and holds no press.
  element.chosen = undefined;
  element.optionChecking = true;
  expect(buttons().map((button) => button.getAttribute("aria-busy"))).toEqual([null, null, null]);
  await userEvent.click(one);
  expect(taps).toEqual([2, 0]);
});

test("the verdict on the option chosen, or a correct one, ends its wait though the consumer leaves it checking, and a new option or task comes not checking", async () => {
  const { element, buttons, taps } = await module();
  const busy = () => buttons().map((button) => button.getAttribute("aria-busy"));
  element.chosen = 0;
  element.optionChecking = true;
  // Another option's verdict leaves the wait.
  element.optionVerdicts = [null, "not_yet", null];
  expect([element.optionChecking, busy()]).toEqual([true, ["true", null, null]]);
  element.optionVerdicts = ["not_yet", "not_yet", null];
  expect([element.optionChecking, busy()]).toEqual([false, [null, null, null]]);
  await userEvent.click(buttons()[2] as HTMLElement);
  expect(taps).toEqual([2]);
  // The next option chosen waits; a correct one ends it.
  element.chosen = 2;
  element.optionChecking = true;
  expect(busy()).toEqual([null, null, "true"]);
  element.optionVerdicts = ["not_yet", "not_yet", "correct"];
  expect([element.optionChecking, busy()]).toEqual([false, [null, null, null]]);
  // Left checking on a judged option, nothing waits.
  element.optionChecking = true;
  expect(busy()).toEqual([null, null, null]);
  // Other options, or another task, come not checking.
  const statement = element.paper?.statement as Blob;
  element.paper = { statement, source: "module", options: ["7", "8"] };
  expect(element.optionChecking).toBe(false);
  element.chosen = 0;
  element.optionChecking = true;
  element.paper = { statement: await paperCrop(100, 50), source: "module", options: ["7", "8"] };
  expect(element.optionChecking).toBe(false);
  element.optionChecking = true;
  element.paper = undefined;
  expect(element.optionChecking).toBe(false);
  // So does a paper of another crop with no options.
  element.paper = { statement, source: "photo" };
  element.optionChecking = true;
  element.paper = { statement: await paperCrop(100, 50), source: "photo" };
  expect(element.optionChecking).toBe(false);
  for (const value of ["true", 1, null, undefined]) {
    expect(() => {
      element.optionChecking = value as never;
    }, String(value)).toThrow(TypeError);
  }
  expect(element.optionChecking).toBe(false);
});

test("takes the verdicts as a list of the options' length alone, each correct, not yet or none, and drops them with another task or other options", async () => {
  const { element } = await module();
  for (const verdicts of [
    [],
    [null, null],
    [null, null, null, null],
    ["right", null, null],
    [true, null, null],
    [undefined, null, null],
    "correct",
    null,
    undefined,
  ]) {
    expect(() => {
      element.optionVerdicts = verdicts as never;
    }, JSON.stringify(verdicts)).toThrow(TypeError);
  }
  expect(element.optionVerdicts).toEqual([]);
  element.optionVerdicts = ["correct", null, null];
  // The same crop anew with the same options keeps them; other options drop them.
  const statement = element.paper?.statement as Blob;
  element.paper = { statement, source: "module", options: [...THREE] };
  expect(element.optionVerdicts).toEqual(["correct", null, null]);
  element.paper = { statement, source: "module", options: ["7", "8"] };
  expect(element.optionVerdicts).toEqual([]);
  element.optionVerdicts = [null, "not_yet"];
  element.paper = { statement: await paperCrop(100, 50), source: "module", options: ["7", "8"] };
  expect(element.optionVerdicts).toEqual([]);
  // A paper without options, and an element without a paper, take an empty list alone.
  element.paper = { statement, source: "module" };
  element.optionVerdicts = [];
  expect(() => {
    element.optionVerdicts = [null];
  }).toThrow(TypeError);
  const bare = document.createElement("novatrail-canvas");
  made.push(bare);
  bare.optionVerdicts = [];
  expect(() => {
    bare.optionVerdicts = ["correct"];
  }).toThrow(TypeError);
});

test("on the last answer the options left stay open, none chosen nor judged, the band blue under a line of pips and the consumer's words, which describe the group, each option ringed in the accent; the paper grows by the line", async () => {
  const { element, root, band, group, edge, image, buttons } = await module();
  const head = root.querySelector<HTMLElement>(".tracing-choices .tries");
  if (!head) throw new Error("no line over the options");
  expect(head.hidden).toBe(true);
  expect(element.optionTries).toBeUndefined();
  const tall = () => edge.getBoundingClientRect().height - image.getBoundingClientRect().height;
  const before = tall();
  element.chosen = 0;
  element.optionVerdicts = ["not_yet", null, null];
  // The options left of the same statement, in the consumer's new order.
  const statement = element.paper?.statement as Blob;
  element.paper = { statement, source: "module", options: ["9", "8"] };
  element.optionTries = { state: "last", tries: 2, line: "One more try — the last one" };
  expect(Object.isFrozen(element.optionTries)).toBe(true);
  await settle();
  await settle();
  expect(buttons().map((button) => button.textContent)).toEqual(["9", "8"]);
  expect([element.chosen, element.optionVerdicts]).toEqual([undefined, []]);
  expect(seen(group)).toBe(true);
  expect(head.hidden).toBe(false);
  expect(head.textContent).toBe("One more try — the last one");
  expect(group.getAttribute("aria-describedby")).toBe(head.id);
  expect(root.getElementById(head.id)).toBe(head);
  const pips = [...head.querySelectorAll<HTMLElement>(".pip")].map(
    (pip) => getComputedStyle(pip).backgroundColor,
  );
  expect(pips).toEqual(["rgb(255, 149, 0)", "rgba(0, 0, 0, 0)"]);
  expect(head.querySelector(".pips")?.getAttribute("aria-hidden")).toBe("true");
  const line = getComputedStyle(head);
  expect([line.color, line.backgroundColor, line.fontWeight]).toEqual([
    "rgb(0, 88, 184)",
    "rgb(238, 244, 255)",
    "600",
  ]);
  expect(getComputedStyle(group).backgroundColor).toBe("rgb(238, 244, 255)");
  for (const button of buttons()) {
    const style = getComputedStyle(button);
    expect([style.backgroundColor, style.color, style.opacity]).toEqual([
      "rgb(255, 255, 255)",
      "rgb(0, 88, 184)",
      "1",
    ]);
    expect(style.boxShadow).toContain("rgb(0, 113, 227)");
    expect(button.getAttribute("aria-disabled")).toBeNull();
  }
  // The line within the band, and the paper grown by it.
  const within = band.getBoundingClientRect();
  expect(head.getBoundingClientRect().top).toBeGreaterThanOrEqual(within.top - 0.5);
  expect(tall()).toBeGreaterThan(before + head.getBoundingClientRect().height * 0.5);
  expect(near(within.bottom, edge.getBoundingClientRect().bottom)).toBe(true);
});

test("once the answers are used up the band is grey, its pips and words grey, every option faded and none tells an optiontap; a check of the option chosen ends", async () => {
  const { element, root, group, buttons, taps } = await module();
  const head = root.querySelector<HTMLElement>(".tracing-choices .tries");
  if (!head) throw new Error("no line over the options");
  const statement = element.paper?.statement as Blob;
  element.paper = { statement, source: "module", options: ["9", "8"] };
  element.optionTries = { state: "last", tries: 2, line: "One more try — the last one" };
  element.chosen = 1;
  element.optionChecking = true;
  element.optionVerdicts = [null, "not_yet"];
  element.optionTries = { state: "spent", tries: 2, line: "No tries left" };
  expect(element.optionChecking).toBe(false);
  await settle();
  expect(head.textContent).toBe("No tries left");
  const line = getComputedStyle(head);
  expect([line.color, line.backgroundColor]).toEqual(["rgb(99, 99, 102)", "rgb(245, 245, 247)"]);
  expect(getComputedStyle(group).backgroundColor).toBe("rgb(245, 245, 247)");
  expect(
    [...head.querySelectorAll<HTMLElement>(".pip")].map(
      (pip) => getComputedStyle(pip).backgroundColor,
    ),
  ).toEqual(["rgb(199, 199, 204)", "rgb(199, 199, 204)"]);
  const [left, wrong] = buttons();
  if (!left || !wrong) throw new Error("no options");
  expect(buttons().map((button) => getComputedStyle(button).opacity)).toEqual(["0.4", "0.4"]);
  expect(buttons().map((button) => button.getAttribute("aria-disabled"))).toEqual(["true", "true"]);
  const words = wrong.querySelector("span") as HTMLElement;
  expect([
    getComputedStyle(wrong).backgroundColor,
    getComputedStyle(words).textDecorationLine,
  ]).toEqual(["rgb(255, 241, 230)", "line-through"]);
  await userEvent.click(left, { force: true });
  left.focus();
  await userEvent.keyboard("{Enter}");
  expect(taps).toEqual([]);
  // A choice of two whose first wrong option used the answers up has one pip.
  element.optionTries = { state: "spent", tries: 1, line: "No tries left" };
  expect(head.querySelectorAll(".pip")).toHaveLength(1);
});

test("takes the band's state on the last answer as an OptionTries alone, with options, keeps it with the options left of the same statement, and drops it with another statement", async () => {
  const { element, root } = await module();
  const head = root.querySelector<HTMLElement>(".tracing-choices .tries");
  for (const tries of [
    null,
    "last",
    {},
    { state: "used_up", tries: 2, line: "No tries left" },
    { state: "last", tries: 3, line: "One more try" },
    { state: "last", tries: 0, line: "One more try" },
    { state: "spent", tries: 2 },
    { state: "spent", tries: 2, line: "  " },
    { state: "spent", tries: 2, line: 7 },
  ]) {
    expect(() => {
      element.optionTries = tries as never;
    }, JSON.stringify(tries)).toThrow(TypeError);
  }
  expect(element.optionTries).toBeUndefined();
  const last = { state: "last", tries: 2, line: "One more try — the last one" } as const;
  element.optionTries = last;
  expect(element.optionTries).toEqual(last);
  // A new object of the same fields, as a render gives it, keeps the one the element holds.
  const held = element.optionTries;
  element.optionTries = { ...last };
  expect(element.optionTries).toBe(held);
  const statement = element.paper?.statement as Blob;
  element.paper = { statement, source: "module", options: ["8", "9"] };
  expect(element.optionTries).toEqual(last);
  element.paper = { statement: await paperCrop(100, 50), source: "module", options: ["8", "9"] };
  expect(element.optionTries).toBeUndefined();
  expect(head?.hidden).toBe(true);
  element.optionTries = last;
  element.optionTries = undefined;
  expect(element.optionTries).toBeUndefined();
  // A paper without options, and an element without a paper, take none.
  element.paper = { statement, source: "module" };
  expect(() => {
    element.optionTries = last;
  }).toThrow(TypeError);
  const bare = document.createElement("novatrail-canvas");
  made.push(bare);
  bare.optionTries = undefined;
  expect(() => {
    bare.optionTries = last;
  }).toThrow(TypeError);
});

test("the line of the last answer is seen only while the options are open: shut behind their button, it has its room as they do, and nothing moves as they open", async () => {
  const { element, root, reveal, edge } = await module(THREE, true);
  const before = edge.getBoundingClientRect().height;
  const head = root.querySelector<HTMLElement>(".tracing-choices .tries");
  element.optionTries = { state: "last", tries: 2, line: "One more try — the last one" };
  await settle();
  await settle();
  if (!head) throw new Error("no line");
  expect(seen(head)).toBe(false);
  const shut = edge.getBoundingClientRect().height;
  expect(shut).toBeGreaterThan(before);
  reveal.click();
  await settle();
  await settle();
  expect(seen(head)).toBe(true);
  expect(edge.getBoundingClientRect().height).toBe(shut);
});

test("lays a task of a module's paper opaque, white over the grid, its options' band too, with no Opaque, where a photo's has Opaque, pressed as it comes", async () => {
  const { root, edge } = await module();
  const layer = root.querySelector<SVGSVGElement>(".tracing");
  const ground = root.querySelector<SVGRectElement>(".tracing .ground");
  if (!layer || !ground) throw new Error("no tracing paper");
  expect(getComputedStyle(layer).mixBlendMode).toBe("normal");
  expect(getComputedStyle(ground).fill).toBe("rgb(255, 255, 255)");
  // Opaque already, it has no Opaque to press.
  expect(root.querySelector<HTMLButtonElement>(".tracing-scale button.opaque")?.hidden).toBe(true);
  const paper = edge.getBoundingClientRect();
  const white = ground.getBoundingClientRect();
  expect(
    [white.left, white.top, white.right, white.bottom].map((side, n) =>
      near(side, [paper.left, paper.top, paper.right, paper.bottom][n] as number),
    ),
  ).toEqual([true, true, true, true]);
  const { element: photo } = await placed(made, 500);
  photo.paper = { statement: await paperCrop() };
  const own = photo.shadowRoot;
  await expect
    .poll(() => own?.querySelector<HTMLElement>(".grip")?.hidden, { timeout: GRIP_MS })
    .toBe(false);
  const through = own?.querySelector<SVGSVGElement>(".tracing");
  const bare = own?.querySelector<SVGRectElement>(".tracing .ground");
  if (!through || !bare) throw new Error("no tracing paper");
  expect(getComputedStyle(through).mixBlendMode).toBe("normal");
  expect(getComputedStyle(bare).fill).toBe("rgb(255, 255, 255)");
  expect(
    own
      ?.querySelector<HTMLButtonElement>(".tracing-scale button.opaque")
      ?.getAttribute("aria-pressed"),
  ).toBe("true");
});

test("gives a task of a module's work the crop of the strokes alone beside the crop with the paper, the paper's strokes while it is shown, as a sheet's crop is made", async () => {
  const { element, canvas, view } = await module();
  write(canvas, view, [300, 900], [420, 930]);
  const alone = await paperWork(element);
  expect(alone.strokes?.type).toBe("image/png");
  expect(alone.png.type).toBe("image/png");
  // The crop of the sheet's stroke alone is a sheet's crop of it, byte for byte.
  const { element: sheet } = await placed(made, 500, undefined, { task: sheetTask() });
  sheet.history = element.history;
  const own = await sheet.exportWork();
  if (own === null || !("png" in own)) throw new Error("no work of the sheet");
  const bytes = async (blob: Blob | undefined) => [
    ...new Uint8Array((await blob?.arrayBuffer()) ?? new ArrayBuffer(0)),
  ];
  expect(await bytes(alone.strokes)).toEqual(await bytes(own.png));
  // With the paper's picture the crop is another.
  expect(await bytes(alone.png)).not.toEqual(await bytes(own.png));
  // A stroke on the paper is in it while the paper shows, and not while it is hidden.
  write(canvas, view, [300, 100], [340, 140]);
  const both = await paperWork(element);
  expect(await bytes(both.strokes)).not.toEqual(await bytes(own.png));
  element.tracing = { at: [180, 60], hidden: true };
  const hidden = await paperWork(element);
  expect(await bytes(hidden.strokes)).toEqual(await bytes(own.png));
});

test("gives beside a task of a module's crop of the strokes alone where it lies on the crop of the work, in whole thousandths rounded outward, within it", async () => {
  const { element, canvas, view } = await module();
  write(canvas, view, [300, 900], [420, 930]);
  const work = await paperWork(element);
  const at = work.strokesBox;
  if (at === undefined) throw new Error("no place of the crop of the strokes");
  expect(Object.isFrozen(at)).toBe(true);
  expect(at.every((v) => Number.isInteger(v) && v >= 0 && v <= 1000)).toBe(true);
  expect(at[0] < at[2] && at[1] < at[3]).toBe(true);
  // The crop of the strokes alone is a sheet's crop of the stroke: each edge of it on the crop of
  // the work, kept to that crop, and the box's edge at most a thousandth outside it.
  const own = workForCheck(probe(element).strokes, CROP.digit);
  if (own === null) throw new Error("no crop of the strokes");
  const inner = own.submission.crop.sheetBox;
  const [top, left, bottom, right] = work.submission.crop.sheetBox;
  const share = (v: number, from: number, to: number) =>
    Math.min(1000, Math.max(0, (1000 * (v - from)) / (to - from)));
  const edges = [
    share(inner[0], top, bottom),
    share(inner[1], left, right),
    share(inner[2], top, bottom),
    share(inner[3], left, right),
  ];
  for (const n of [0, 1]) {
    expect(at[n]).toBeLessThanOrEqual((edges[n] ?? 0) + 1e-9);
    expect(at[n]).toBeGreaterThan((edges[n] ?? 0) - 1);
  }
  for (const n of [2, 3]) {
    expect(at[n]).toBeGreaterThanOrEqual((edges[n] ?? 0) - 1e-9);
    expect(at[n]).toBeLessThan((edges[n] ?? 0) + 1);
  }
});

test("gives a task from a photo's work no crop of the strokes alone", async () => {
  const { element, canvas, view } = await placed(made, 500);
  element.paper = { statement: await paperCrop() };
  await expect
    .poll(() => element.shadowRoot?.querySelector<HTMLElement>(".grip")?.hidden, {
      timeout: GRIP_MS,
    })
    .toBe(false);
  write(canvas, view, [300, 900], [420, 930]);
  const photo = await paperWork(element);
  expect("strokes" in photo).toBe(false);
  expect("strokesBox" in photo).toBe(false);
});
