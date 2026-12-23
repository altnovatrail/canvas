import { afterEach, expect, test } from "vitest";
import type { View } from "../core/screen.js";
import { NovatrailCanvas, type TracingState } from "./index.js";
import {
  accessibilityTree,
  at,
  buttonOf,
  devtools,
  iconOf,
  paperCrop,
  pin,
  press,
  settle,
} from "./pointer.fixture.js";
import { probe } from "./probe.js";

// The tracing paper's scale and the reading of its statement, as the mockup's
// `Zadacha-masshtab` has them: the grip chooses the paper, its corners and its bar scale it, Ctrl
// with the wheel too, and "Recognise" puts the statements read in place of the crop.

const made: HTMLElement[] = [];
afterEach(() => {
  for (const element of made.splice(0)) element.remove();
});

/** A task from paper whose crop, 200 × 50 px, is a paper of 800 × 200 units at its own size. */
async function paper(width = 500) {
  const element = document.createElement("novatrail-canvas");
  element.style.width = `${width}px`;
  element.style.height = "700px";
  document.body.append(element);
  made.push(element);
  element.paper = { statement: await paperCrop() };
  pin(element);
  await settle();
  const root = element.shadowRoot;
  const canvas = root?.querySelector("canvas");
  const grip = root?.querySelector<HTMLButtonElement>("button.grip");
  const bar = root?.querySelector<HTMLElement>(".tracing-scale");
  const frame = root?.querySelector<HTMLElement>(".tracing-frame");
  const sign = root?.querySelector<HTMLElement>(".tracing-sign");
  if (!root || !canvas || !grip || !bar || !frame || !sign) throw new Error("no tracing paper");
  await expect.poll(() => grip.hidden).toBe(false);
  const changes: TracingState[] = [];
  element.addEventListener("tracingchange", (event) => changes.push(event.detail));
  return { element, root, canvas, grip, bar, frame, sign, changes, view: () => viewOf(element) };
}

function viewOf(element: HTMLElement): View {
  const { view } = probe(element);
  if (view === undefined) throw new Error("the element is not laid out");
  return view;
}

const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, bubbles: true };

/** Where the paper's top edge stops at the stage's top: its grip, 29 CSS px above it, on the stage. */
const topmost = (view: () => View) => 29 / view().k;

/** The grip's press and release: the paper is chosen, and stays where it lies. */
function choose(grip: HTMLButtonElement) {
  const { left, top } = grip.getBoundingClientRect();
  const where = { clientX: left + 10, clientY: top + 10 };
  grip.dispatchEvent(
    new PointerEvent("pointerdown", { ...mouse, ...where, button: 0, buttons: 1 }),
  );
  grip.dispatchEvent(new PointerEvent("pointerup", { ...mouse, ...where, button: 0, buttons: 0 }));
}

test("the grip chooses the paper: its frame, its corners and its bar; a press on the sheet lets it go", async () => {
  const { canvas, grip, bar, frame, view } = await paper();
  expect(frame.hidden && bar.hidden).toBe(true);
  choose(grip);
  await settle();
  expect(frame.hidden || bar.hidden).toBe(false);
  expect(frame.querySelectorAll(".corner").length).toBe(4);
  expect(bar.getAttribute("role")).toBe("toolbar");
  expect(bar.getAttribute("aria-label")).toBe("Task scale");
  // The bar stands under the paper, centred on it.
  const paperBox = frame.getBoundingClientRect();
  const barBox = bar.getBoundingClientRect();
  expect(barBox.top).toBeGreaterThan(paperBox.bottom);
  expect(
    Math.abs((barBox.left + barBox.right) / 2 - (paperBox.left + paperBox.right) / 2),
  ).toBeLessThan(1);
  canvas.dispatchEvent(
    new PointerEvent("pointerdown", {
      ...mouse,
      ...at(canvas, view(), 900, 1200),
      button: 0,
      buttons: 1,
    }),
  );
  canvas.dispatchEvent(
    new PointerEvent("pointerup", {
      ...mouse,
      ...at(canvas, view(), 900, 1200),
      button: 0,
      buttons: 0,
    }),
  );
  await settle();
  expect(frame.hidden && bar.hidden).toBe(true);
});

test("Larger, Smaller and the percentage scale it about its centre, each telling of itself", async () => {
  const { element, grip, changes, view } = await paper();
  choose(grip);
  await settle();
  expect(buttonOf(element, "100%").getAttribute("aria-label")).toBe("100%: back to 100%");
  buttonOf(element, "Larger").click();
  expect(element.tracing?.scale).toBe(1.2);
  expect(element.tracing?.at[0]).toBeCloseTo(100, 6);
  // About its centre its top would be at 40, its grip past the stage's top: it stops where the grip
  // meets it.
  expect(element.tracing?.at[1]).toBeCloseTo(topmost(view), 6);
  expect(changes.at(-1)).toBe(element.tracing);
  await settle();
  buttonOf(element, "120%").click();
  expect(element.tracing?.scale).toBe(1);
  expect(element.tracing?.at[0]).toBeCloseTo(180, 6);
  buttonOf(element, "Smaller").click();
  expect(element.tracing?.scale).toBe(0.83);
  expect(changes.length).toBe(3);
  // Never smaller than 0.4 of its size.
  for (let n = 0; n < 10; n++) buttonOf(element, "Smaller").click();
  expect(element.tracing?.scale).toBe(0.4);
});

test("in Russian the percentage stands against its sign, as in English", async () => {
  const { element, grip } = await paper();
  element.lang = "ru";
  choose(grip);
  await settle();
  expect(buttonOf(element, "100%").getAttribute("aria-label")).toBe("100%: вернуть 100%");
  buttonOf(element, "Увеличить").click();
  await settle();
  expect(buttonOf(element, "120%").getAttribute("aria-label")).toBe("120%: вернуть 100%");
});

test("hiding the paper and showing it again keeps its scale and its place", async () => {
  const { element, grip, changes } = await paper();
  choose(grip);
  await settle();
  buttonOf(element, "Larger").click();
  const scaled = element.tracing;
  buttonOf(element, "Hide the task").click();
  await settle();
  expect(element.tracing).toEqual({ ...scaled, hidden: true });
  buttonOf(element, "Show the task").click();
  await settle();
  expect(element.tracing).toEqual(scaled);
  expect(changes.at(-1)).toEqual(scaled);
});

test("a corner's drag scales it from the corner across, and tells once it is let go", async () => {
  const { element, grip, frame, changes, view } = await paper();
  element.tracing = { at: [300, 400], hidden: false };
  choose(grip);
  await settle();
  const corner = frame.querySelector<HTMLElement>(".corner.br");
  if (corner === null) throw new Error("no corner");
  const { left, top, width, height } = corner.getBoundingClientRect();
  const from = { clientX: left + width / 2, clientY: top + height / 2 };
  // Half the paper's width on the screen, outward: half its size again.
  const by = 400 * view().k;
  corner.dispatchEvent(
    new PointerEvent("pointerdown", { ...mouse, ...from, button: 0, buttons: 1 }),
  );
  corner.dispatchEvent(
    new PointerEvent("pointermove", {
      ...mouse,
      clientX: from.clientX + by,
      clientY: from.clientY,
      buttons: 1,
    }),
  );
  expect(element.tracing).toEqual({ at: [300, 400], hidden: false, scale: 1.5 });
  expect(changes.length).toBe(0);
  corner.dispatchEvent(
    new PointerEvent("pointerup", {
      ...mouse,
      clientX: from.clientX + by,
      clientY: from.clientY,
      button: 0,
    }),
  );
  expect(changes.length).toBe(1);
  // The top left corner scales it from the bottom right.
  await settle();
  const tl = frame.querySelector<HTMLElement>(".corner.tl");
  if (tl === null) throw new Error("no corner");
  const box = tl.getBoundingClientRect();
  const start = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
  tl.dispatchEvent(new PointerEvent("pointerdown", { ...mouse, ...start, button: 0, buttons: 1 }));
  tl.dispatchEvent(
    new PointerEvent("pointerup", {
      ...mouse,
      clientX: start.clientX - 200 * view().k,
      clientY: start.clientY,
      button: 0,
    }),
  );
  expect(element.tracing).toEqual({ at: [100, 350], hidden: false, scale: 1.75 });
});

test("a scale keeps the grip on the stage: by a corner the paper gives way, and Fit brings a grip past the edge back", async () => {
  const { element, root, grip, frame, view } = await paper();
  const { k } = view();
  element.tracing = { at: [300, topmost(view)], hidden: false };
  choose(grip);
  await settle();
  // The top left corner drawn up and out: the paper grows, its top where its grip meets the stage's.
  const tl = frame.querySelector<HTMLElement>(".corner.tl");
  if (tl === null) throw new Error("no corner");
  const box = tl.getBoundingClientRect();
  const start = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
  tl.dispatchEvent(new PointerEvent("pointerdown", { ...mouse, ...start, button: 0, buttons: 1 }));
  tl.dispatchEvent(
    new PointerEvent("pointerup", {
      ...mouse,
      clientX: start.clientX - 200 * k,
      clientY: start.clientY - 50 * k,
      button: 0,
    }),
  );
  expect(element.tracing?.scale).toBe(1.25);
  expect(element.tracing?.at[0]).toBeCloseTo(100, 6);
  expect(element.tracing?.at[1]).toBeCloseTo(topmost(view), 6);
  await settle();
  const stage = root.querySelector(".stage")?.getBoundingClientRect();
  expect(grip.getBoundingClientRect().top).toBeCloseTo(stage?.top ?? Number.NaN, 0);
  // A paper given with its grip past the top: Fit brings it back.
  element.tracing = { at: [180, 0], hidden: false };
  await settle();
  buttonOf(element, "Fit").click();
  expect(element.tracing?.at[1]).toBeGreaterThanOrEqual(topmost(view) - 1e-9);
});

test("Ctrl with the wheel over the paper scales it by a notch, and tells once the wheel rests", async () => {
  const { element, root, changes } = await paper();
  const viewport = root.querySelector(".viewport");
  const image = root.querySelector(".tracing image");
  if (viewport === null || image === null) throw new Error("no viewport");
  const box = image.getBoundingClientRect();
  const over = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
  const notch = new WheelEvent("wheel", {
    ...over,
    deltaY: -100,
    ctrlKey: true,
    bubbles: true,
    cancelable: true,
  });
  viewport.dispatchEvent(notch);
  expect(notch.defaultPrevented).toBe(true);
  expect(element.tracing?.scale).toBe(1.08);
  expect(changes.length).toBe(0);
  await expect.poll(() => changes.length).toBe(1);
  // Without Ctrl, or off the paper, the wheel is the page's.
  const plain = new WheelEvent("wheel", { ...over, deltaY: -100, bubbles: true, cancelable: true });
  viewport.dispatchEvent(plain);
  expect(plain.defaultPrevented).toBe(false);
  const off = new WheelEvent("wheel", {
    clientX: box.left + box.width / 2,
    clientY: box.bottom + 200,
    deltaY: -100,
    ctrlKey: true,
    bubbles: true,
    cancelable: true,
  });
  viewport.dispatchEvent(off);
  expect(off.defaultPrevented).toBe(false);
});

test("Fit makes it as wide as the window right of the bar of tools", async () => {
  const { element, grip, view } = await paper();
  choose(grip);
  await settle();
  buttonOf(element, "Fit").click();
  const { k } = view();
  const across = element.getBoundingClientRect().width / k;
  const scale = element.tracing?.scale ?? 0;
  expect(Math.abs(scale - (across - 240) / 800)).toBeLessThan(0.01);
  expect(element.tracing?.at[0]).toBe(180);
});

test("a state with a scale draws the paper and its strokes at it, and the work tells it", async () => {
  const { element, root, canvas, view } = await paper();
  element.tracing = { at: [100, 100], hidden: false, scale: 2 };
  await settle();
  const image = root.querySelector(".tracing image");
  expect(image?.getAttribute("width")).toBe("1600");
  expect(image?.getAttribute("height")).toBe("400");
  // A stroke on the paper at twice its size keeps its points on the paper, in its own units.
  const send = (type: string, x: number, y: number, init: PointerEventInit) =>
    canvas.dispatchEvent(
      new PointerEvent(type, { ...mouse, ...at(canvas, view(), x, y), ...init }),
    );
  send("pointerdown", 300, 200, { button: 0, buttons: 1, pressure: 0.5 });
  send("pointermove", 500, 300, { buttons: 1, pressure: 0.5 });
  send("pointerup", 500, 300, { button: 0, buttons: 0 });
  const history = element.history;
  const write = history?.find((event) => event.kind === "write");
  expect(write?.kind === "write" && write.on).toBe("tracing");
  const points = write?.kind === "write" ? write.stroke.points : [];
  expect(points[0]?.x).toBeCloseTo(100, 0);
  expect(points[0]?.y).toBeCloseTo(50, 0);
  const work = await element.exportWork();
  expect(work !== null && "tracing" in work.submission && work.submission.tracing?.scale).toBe(2);
  expect(() => {
    element.tracing = { at: [0, 0], hidden: false, scale: 5 };
  }).toThrow(TypeError);
});

test("a photo's paper comes opaque, on white, Opaque pressed, and says so as it is laid", async () => {
  const element = document.createElement("novatrail-canvas");
  element.style.width = "500px";
  element.style.height = "700px";
  document.body.append(element);
  made.push(element);
  const laid: TracingState[] = [];
  element.addEventListener("tracingchange", (event) => laid.push(event.detail));
  element.paper = { statement: await paperCrop() };
  await expect.poll(() => laid.length).toBeGreaterThan(0);
  await settle();
  expect(laid.every((state) => state.opaque === true)).toBe(true);
  expect(element.tracing?.opaque).toBe(true);
  const root = element.shadowRoot;
  const layer = root?.querySelector<SVGSVGElement>(".tracing");
  const ground = root?.querySelector<SVGRectElement>(".tracing .ground");
  const opaque = root?.querySelector<HTMLButtonElement>(".tracing-scale button.opaque");
  if (!layer || !ground || !opaque) throw new Error("no tracing paper");
  expect(getComputedStyle(layer).mixBlendMode).toBe("normal");
  expect(getComputedStyle(ground).fill).toBe("rgb(255, 255, 255)");
  expect(opaque.getAttribute("aria-pressed")).toBe("true");
  expect(iconOf(opaque).dataset.icon).toBe("contrast-square-rounded");
});

test("Opaque lays a see-through photo's paper, as the consumer gave it, on white and back, pressed, in the state with its place and told; the work for checking stays the same", async () => {
  const { element, root, canvas, grip, changes, view } = await paper();
  press(canvas, view(), 200, 300, 500).lift();
  await settle();
  const before = await element.exportWork();
  choose(grip);
  await settle();
  const opaque = root.querySelector<HTMLButtonElement>(".tracing-scale button.opaque");
  const layer = root.querySelector<SVGSVGElement>(".tracing");
  const ground = root.querySelector<SVGRectElement>(".tracing .ground");
  if (!opaque || !layer || !ground) throw new Error("no Opaque");
  expect(opaque.hidden).toBe(false);
  expect(opaque.textContent).toBe("Opaque");
  expect(opaque.getAttribute("aria-pressed")).toBe("false");
  expect(iconOf(opaque).dataset.icon).toBe("contrast-square-outline-rounded");
  expect(getComputedStyle(layer).mixBlendMode).toBe("multiply");
  opaque.click();
  await settle();
  expect(opaque.getAttribute("aria-pressed")).toBe("true");
  expect(iconOf(opaque).dataset.icon).toBe("contrast-square-rounded");
  expect(getComputedStyle(layer).mixBlendMode).toBe("normal");
  expect(getComputedStyle(ground).fill).toBe("rgb(255, 255, 255)");
  expect(element.tracing?.opaque).toBe(true);
  expect(changes.at(-1)).toEqual(element.tracing);
  const after = await element.exportWork();
  if (before === null || after === null || !("png" in before) || !("png" in after)) {
    throw new Error("no work of a task from paper");
  }
  expect(new Uint8Array(await after.png.arrayBuffer())).toEqual(
    new Uint8Array(await before.png.arrayBuffer()),
  );
  expect(after.submission).toEqual(before.submission);
  opaque.click();
  await settle();
  expect(opaque.getAttribute("aria-pressed")).toBe("false");
  expect(getComputedStyle(layer).mixBlendMode).toBe("multiply");
  expect(element.tracing === undefined || "opaque" in element.tracing).toBe(false);
  expect(changes.length).toBe(2);
  // The consumer gives it back with the task: no event.
  const given = element.tracing;
  if (given === undefined) throw new Error("no state");
  element.tracing = { ...given, opaque: true };
  await settle();
  expect(opaque.getAttribute("aria-pressed")).toBe("true");
  expect(getComputedStyle(layer).mixBlendMode).toBe("normal");
  expect(changes.length).toBe(2);
});

test("Recognise asks for the reading, waits, shows the statements in place of the crop, and Original the photo", async () => {
  const { element, root, grip, sign } = await paper();
  choose(grip);
  await settle();
  const mode = root.querySelector<HTMLButtonElement>(".tracing-scale .mode");
  if (mode === null) throw new Error("no button");
  // No reading given: no button.
  expect(mode.hidden).toBe(true);
  expect(sign.textContent).toBe("Photo of the task");
  let asked = 0;
  element.addEventListener("tracingread", () => asked++);
  element.reading = { state: "ready" };
  expect(mode.hidden).toBe(false);
  expect(mode.textContent).toBe("Recognise");
  mode.click();
  expect(asked).toBe(1);
  element.reading = { state: "busy" };
  expect(mode.textContent).toBe("Recognising…");
  expect(mode.getAttribute("aria-disabled")).toBe("true");
  expect(sign.textContent).toBe("Recognising…");
  expect(root.querySelector<HTMLElement>(".scan")?.hidden).toBe(false);
  // The sweeping line runs through the middle of its glow, which has no edge to one side.
  const glow = root.querySelector<HTMLElement>(".scan i");
  if (glow === null) throw new Error("no glow");
  expect(getComputedStyle(glow).borderRightStyle).toBe("none");
  expect(glow.getBoundingClientRect().width).toBeGreaterThan(0);
  const line = getComputedStyle(glow, "::after");
  expect(Number.parseFloat(line.left) + Number.parseFloat(line.width) / 2).toBeCloseTo(
    glow.getBoundingClientRect().width / 2,
    1,
  );
  mode.click();
  expect(asked).toBe(1);
  element.reading = { state: "done", statements: ["□ − 3 = 7"] };
  await settle();
  const text = root.querySelector<HTMLElement>(".statements");
  expect(text?.hidden).toBe(false);
  expect(text?.textContent).toBe(" − 3 = 7");
  expect(text?.querySelectorAll(".slot").length).toBe(1);
  expect(root.querySelector(".tracing image")?.getAttribute("display")).toBe("none");
  expect(sign.textContent).toBe("Recognised by AI");
  expect(mode.textContent).toBe("Original");
  mode.click();
  expect(text?.hidden).toBe(true);
  expect(sign.textContent).toBe("Photo of the task");
  expect(mode.textContent).toBe("Recognise");
  // The statements that came show again with no new reading.
  mode.click();
  expect(asked).toBe(1);
  expect(text?.hidden).toBe(false);
  expect(() => {
    element.reading = { state: "done" } as never;
  }).toThrow(TypeError);
  expect(Object.isFrozen(element.reading)).toBe(true);
});

test("the statements read draw a fraction built up, nested as printed, a power raised and the unknowns in italics, within the paper", async () => {
  const { element, root, grip } = await paper();
  choose(grip);
  element.reading = { state: "ready" };
  root.querySelector<HTMLButtonElement>(".tracing-scale .mode")?.click();
  element.reading = {
    state: "done",
    statements: [
      "\\frac{3}{17} + \\frac{1 + \\frac{1}{2}}{□} =",
      "x^{2} = 49",
      "Ann has 3 apples.",
    ],
  };
  await settle();
  const text = root.querySelector<HTMLElement>(".statements");
  if (text === null) throw new Error("no statements");
  const [first, second, third] = [...text.querySelectorAll<HTMLElement>(".line")];
  if (!first || !second || !third) throw new Error("not three lines");
  const fractions = [...first.querySelectorAll("mfrac")];
  expect(fractions.length).toBe(3);
  for (const fraction of fractions) {
    const [over, under] = [...fraction.children];
    if (!over || !under) throw new Error("a fraction without its two rows");
    const middle = (e: Element) => {
      const box = e.getBoundingClientRect();
      return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
    };
    expect(middle(over).y).toBeLessThan(middle(under).y - 4);
    expect(Math.abs(middle(over).x - middle(under).x)).toBeLessThan(2);
  }
  // The fraction within a fraction is set smaller than the one on the line.
  const size = (e: Element | undefined) =>
    Number.parseFloat(getComputedStyle(e as Element).fontSize);
  expect(size(fractions[2]?.firstElementChild ?? undefined)).toBeLessThan(
    size(fractions[0]?.firstElementChild ?? undefined),
  );
  expect(first.querySelectorAll("mspace.slot").length).toBe(1);
  expect(second.querySelector("msup")?.textContent).toBe("x2");
  expect(second.querySelectorAll("i").length).toBe(0);
  expect(third.textContent).toBe("Ann has 3 apples.");
  expect(third.querySelector("i")).toBe(null);
  // Every line within the paper, the fractions too.
  const paperBox = text.getBoundingClientRect();
  for (const line of [first, second, third]) {
    const box = line.getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(paperBox.top - 1);
    expect(box.bottom).toBeLessThanOrEqual(paperBox.bottom + 1);
    expect(box.width).toBeLessThanOrEqual(paperBox.width + 1);
  }
  element.reading = { state: "done", statements: ["3x + 5 = 20"] };
  await settle();
  expect([...text.querySelectorAll("i")].map((i) => i.textContent)).toEqual(["x"]);
});

test("a long statement wraps within the paper, whole, at letters larger than one line would leave it", async () => {
  const { element, root, grip } = await paper();
  choose(grip);
  element.reading = { state: "ready" };
  root.querySelector<HTMLButtonElement>(".tracing-scale .mode")?.click();
  const long =
    "Повар в первый день израсходовал 15 г специй, а во второй – на 3 г больше. В баночке осталось специй на 2 г меньше, чем повар израсходовал в первый день. Сколько всего граммов специй было в баночке? Выбери правильный ответ.";
  element.reading = { state: "done", statements: [long] };
  await settle();
  const text = root.querySelector<HTMLElement>(".statements:not(.sizer)");
  const line = text?.querySelector<HTMLElement>(".line");
  if (!text || !line) throw new Error("no statement");
  await settle();
  const size = Number.parseFloat(text.style.fontSize);
  const paperBox = text.getBoundingClientRect();
  const box = line.getBoundingClientRect();
  // Whole, within the paper.
  expect(line.textContent).toBe(long);
  expect(box.left).toBeGreaterThanOrEqual(paperBox.left - 1);
  expect(box.right).toBeLessThanOrEqual(paperBox.right + 1);
  expect(box.top).toBeGreaterThanOrEqual(paperBox.top - 1);
  expect(box.bottom).toBeLessThanOrEqual(paperBox.bottom + 1);
  // In three rows at least, so its letters are three times as large as one row would leave them.
  expect(box.height).toBeGreaterThan(size * 1.2 * 2.5);
  // The copy that sizes it says nothing and is out of sight.
  const sizer = root.querySelector<HTMLElement>(".statements.sizer");
  expect(sizer && getComputedStyle(sizer).visibility).toBe("hidden");
});

test("statements read while the paper was hidden fit it once it is shown", async () => {
  const { element, root, grip } = await paper();
  choose(grip);
  element.reading = { state: "ready" };
  root.querySelector<HTMLButtonElement>(".tracing-scale .mode")?.click();
  await settle();
  buttonOf(element, "Hide the task").click();
  await settle();
  // A line far wider than the paper, read while nothing of it is laid out.
  const long =
    "\\frac{48}{5} : \\frac{27}{4} \\cdot \\frac{5}{12} - \\frac{17}{6} + \\frac{169}{94} \\cdot (1 - 13 : 26) =";
  element.reading = { state: "done", statements: [long.repeat(2)] };
  await settle();
  buttonOf(element, "Show the task").click();
  const text = root.querySelector<HTMLElement>(".statements");
  if (text === null) throw new Error("no statements");
  await expect
    .poll(() => {
      // Hidden, a line is 0 wide, and that is no fit.
      const width = text.querySelector(".line")?.getBoundingClientRect().width ?? 0;
      return width === 0 ? Number.POSITIVE_INFINITY : width / text.getBoundingClientRect().width;
    })
    .toBeLessThanOrEqual(1);
  // Fitted, it stays within the paper, its letters not shrunk past reading.
  await settle();
  const line = text.querySelector(".line")?.getBoundingClientRect().width ?? 0;
  expect(line).toBeLessThanOrEqual(text.getBoundingClientRect().width);
  expect(Number.parseFloat(text.style.fontSize)).toBeGreaterThan(8);
});

test("a statement read is fitted anew as its letters change, as a font that comes late does, with no loop of its observer on the window", async () => {
  const { element, root, grip } = await paper();
  choose(grip);
  element.reading = { state: "ready" };
  root.querySelector<HTMLButtonElement>(".tracing-scale .mode")?.click();
  await settle();
  element.reading = { state: "done", statements: ["Сколько всего граммов специй? ".repeat(20)] };
  await settle();
  const text = root.querySelector<HTMLElement>(".statements:not(.sizer)");
  const cover = root.querySelector<HTMLElement>(".tracing-cover");
  if (text === null || cover === null) throw new Error("no statements");
  await expect.poll(() => text.style.fontSize).not.toBe("");
  const before = Number.parseFloat(text.style.fontSize);
  const loops: string[] = [];
  const heard = (event: ErrorEvent) => {
    loops.push(event.message);
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  window.addEventListener("error", heard, true);
  try {
    // Wider lines: at the old size the statement would take more rows than the paper holds.
    cover.style.wordSpacing = "12px";
    await expect.poll(() => Number.parseFloat(text.style.fontSize)).toBeLessThan(before * 0.95);
    for (let frames = 0; frames < 5; frames += 1) await settle();
  } finally {
    window.removeEventListener("error", heard, true);
  }
  expect(loops).toEqual([]);
  const line = text.querySelector(".line")?.getBoundingClientRect().height ?? 0;
  expect(line).toBeLessThanOrEqual(text.getBoundingClientRect().height);
});

test("statements with fractions settle on one size that fits: the observer of their lines does not swing between two", async () => {
  // A crop and a sheet on which WebKit's fractions, laid out by whole pixels, once swung the size
  // for good.
  const element = document.createElement("novatrail-canvas");
  element.style.width = "1180px";
  element.style.height = "700px";
  document.body.append(element);
  made.push(element);
  element.paper = { statement: await paperCrop(680, 200) };
  await settle();
  const root = element.shadowRoot;
  const grip = root?.querySelector<HTMLButtonElement>("button.grip");
  if (!root || !grip) throw new Error("no tracing paper");
  await expect.poll(() => grip.hidden).toBe(false);
  element.reading = { state: "ready" };
  root.querySelector<HTMLButtonElement>(".tracing-scale .mode")?.click();
  await settle();
  const text = root.querySelector<HTMLElement>(".statements");
  if (text === null) throw new Error("no statements");
  const sizes: string[] = [];
  const watch = new MutationObserver(() => sizes.push(text.style.fontSize));
  watch.observe(text, { attributes: true, attributeFilter: ["style"] });
  element.reading = {
    state: "done",
    statements: [
      "\\frac{48}{5} : \\frac{27}{4} \\cdot \\frac{5}{12} - \\frac{17}{6} = □",
      "\\frac{1}{2} + \\frac{1}{3} = □",
    ],
  };
  await new Promise((resolve) => setTimeout(resolve, 500));
  const settled = sizes.length;
  await new Promise((resolve) => setTimeout(resolve, 500));
  watch.disconnect();
  expect(sizes.length).toBe(settled);
  expect(settled).toBeLessThan(8);
  const paperBox = text.getBoundingClientRect();
  for (const line of text.querySelectorAll(".line")) {
    expect(line.getBoundingClientRect().width).toBeLessThanOrEqual(paperBox.width + 1);
  }
});

test("a reading given without a task from paper is a TypeError", () => {
  const element = new NovatrailCanvas();
  expect(() => {
    element.reading = { state: "ready" };
  }).toThrow(TypeError);
});

test("a task of a module says so above the paper, shows its picture and offers no Recognise", async () => {
  const { element, root, grip, sign } = await paper();
  const statement = element.paper?.statement;
  if (statement === undefined) throw new Error("no paper");
  element.paper = { statement, source: "module" };
  choose(grip);
  await settle();
  const mode = root.querySelector<HTMLButtonElement>(".tracing-scale .mode");
  expect(sign.textContent).toBe("Task of the module");
  expect(sign.dataset.shows).toBe("module");
  element.reading = { state: "ready" };
  expect(mode?.hidden).toBe(true);
  expect(root.querySelector(".tracing image")?.getAttribute("display")).toBeNull();
  // The same picture as a photo's crop again: the photo's sign and its Recognise.
  element.paper = { statement };
  expect(sign.textContent).toBe("Photo of the task");
  expect(mode?.hidden).toBe(false);
  expect(() => {
    element.paper = { statement, source: "book" } as never;
  }).toThrow(TypeError);
});

test("a task toward the goal names its item on the sign after its words, one line no wider than the paper", async () => {
  const { element, grip, frame, sign, changes } = await paper(320);
  const statement = element.paper?.statement;
  if (statement === undefined) throw new Error("no paper");
  element.paper = { statement, source: "module", goal: "Goal 1 · Logic and reasoning" };
  choose(grip);
  await settle();
  const words = sign.querySelector<HTMLElement>(".words");
  const goal = sign.querySelector<HTMLElement>(".goal");
  if (words === null || goal === null) throw new Error("no sign");
  expect(sign.textContent).toBe("Task of the module· Goal 1 · Logic and reasoning");
  expect(goal.hidden).toBe(false);
  expect(getComputedStyle(goal).color).toBe("rgb(0, 88, 184)");
  expect(goal.getBoundingClientRect().left).toBeGreaterThan(words.getBoundingClientRect().right);
  // The sign is out of the accessibility tree: the grip tells the item.
  const described = grip.getAttribute("aria-describedby");
  expect(element.shadowRoot?.getElementById(described ?? "")?.textContent).toBe(
    "Goal 1 · Logic and reasoning",
  );
  if (devtools) {
    const nodes = await accessibilityTree();
    const gripNode = nodes.find((node) => node.name?.value === "Move the task");
    expect(gripNode?.description?.value).toBe("Goal 1 · Logic and reasoning");
  }
  // The goal no longer holds the item while the task is open: the sign changes, the paper stays.
  const before = changes.length;
  element.paper = { statement, source: "module", goal: "Logic and reasoning" };
  expect(goal.textContent).toBe("· Logic and reasoning");
  // An item longer than the paper is wide is cut short; the sign's words and its line stay whole.
  element.paper = {
    statement,
    source: "module",
    goal: "Goal 3 · Reasoning about the symmetry of figures drawn on squared paper, at length",
  };
  await settle();
  const paperBox = frame.getBoundingClientRect();
  const signBox = sign.getBoundingClientRect();
  expect(signBox.width).toBeLessThanOrEqual(paperBox.width + 0.5);
  expect(signBox.height).toBe(24);
  expect(getComputedStyle(goal).textOverflow).toBe("ellipsis");
  expect(goal.scrollWidth).toBeGreaterThan(goal.clientWidth);
  expect(words.scrollWidth).toBeLessThanOrEqual(words.clientWidth);
  expect(changes.length).toBe(before);
  // A paper narrower than the sign's words: the item gives way, the words stay whole.
  element.paper = { statement: await paperCrop(40, 40), source: "module", goal: "Goal 1 · Logic" };
  await settle();
  element.tracing = { at: [180, 60], hidden: false, scale: 0.4 };
  const cover = element.shadowRoot?.querySelector(".tracing-cover");
  // The new crop is read before the paper and its sign come back into sight at the new scale.
  await expect
    .poll(() => {
      const wordsWidth = words.getBoundingClientRect().width;
      return wordsWidth > 0 && (cover?.getBoundingClientRect().width ?? Infinity) < wordsWidth;
    })
    .toBe(true);
  await settle();
  expect(goal.clientWidth).toBeLessThan(goal.scrollWidth);
  expect(words.scrollWidth).toBeLessThanOrEqual(words.clientWidth);
  expect(sign.getBoundingClientRect().right).toBeGreaterThanOrEqual(
    words.getBoundingClientRect().right + 10,
  );
  // A task toward none: the sign's words alone, as wide as they are.
  element.paper = { statement: element.paper.statement, source: "module" };
  await settle();
  expect(goal.hidden).toBe(true);
  expect(sign.textContent).toBe("Task of the module");
  expect(sign.style.maxWidth).toBe("");
  expect(grip.hasAttribute("aria-describedby")).toBe(false);
  for (const given of [
    { statement, goal: "Goal 1 · Logic" },
    { statement, source: "module", goal: " " },
    { statement, source: "module", goal: 1 },
  ]) {
    expect(() => {
      element.paper = given as never;
    }, JSON.stringify(given.goal)).toThrow(TypeError);
  }
});
