// axe-core over the element's shadow tree, in the tests in a browser: app's CI does not look
// into the canvas's element, so canvas's own does. The rules are those of WCAG 2.0, 2.1
// and 2.2 at levels A and AA (wcag.fixture.ts). Its target-size measures WCAG 2.5.8,
// 24 × 24 CSS px; the 44 × 44 of WCAG 2.5.5, which spec's standard of UI packages asks of canvas
// too, is the bar's own test. What axe cannot tell it leaves incomplete: a test names those it
// expects of its kind of canvas, so that a new one does not pass in silence. Like the tests, the
// build leaves this module out, and the package never has it.

import axe from "axe-core";
import { expect, vi } from "vitest";
import { SHORT } from "../core/pages.fixture.js";
import { DEMO, REMAINDERS, sheetTask, workbookTask, workedExample } from "../core/tasks.fixture.js";
import type { ExportedPaper, NovatrailCanvas, WorkedExample } from "./index.js";
import {
  arrive,
  buttonOf,
  consumerButton,
  GRIP_MS,
  level,
  paperCrop,
  placed,
  quarters,
  settle,
  sheetWork,
} from "./pointer.fixture.js";
import { TAGS } from "./wcag.fixture.js";

/** A pair of colours a node of color-contrast is in, its text's and its background's, as axe's
 * failure data gives them: #rrggbb. */
export type Pair = readonly [foreground: string, background: string];

/**
 * Run axe over a root — the element, whose open shadow root it enters — and throw, naming each rule
 * and node, on any violation, and on incomplete rules other than those named. A node of
 * color-contrast in one of the system's pairs is none of the element's: in forced colours its text
 * and background are the system's, of a pair it defines for the node's role.
 */
export async function axeOf(
  root: Element,
  incomplete: readonly string[] = [],
  system: readonly Pair[] = [],
): Promise<void> {
  const result = await axe.run(root, { runOnly: { type: "tag", values: [...TAGS] } });
  const ours = (id: string, node: axe.NodeResult) => {
    const data = node.any[0]?.data as { fgColor?: string; bgColor?: string } | undefined;
    const pair = [data?.fgColor, data?.bgColor];
    return id !== "color-contrast" || !system.some(([fg, bg]) => pair[0] === fg && pair[1] === bg);
  };
  const violations = result.violations
    .map(({ id, nodes }) => ({ id, nodes: nodes.filter((node) => ours(id, node)) }))
    .filter(({ nodes }) => nodes.length > 0)
    .map(
      ({ id, nodes }) =>
        `${id}: ${nodes.map((node) => `${String(node.target)} — ${node.failureSummary}`).join("; ")}`,
    );
  if (violations.length > 0) throw new Error(`axe finds violations:\n${violations.join("\n")}`);
  const left = new Set(result.incomplete.map(({ id }) => id));
  const named = new Set(incomplete);
  if (left.size !== named.size || [...left].some((id) => !named.has(id))) {
    // What axe could not decide beyond the names, node by node, or the names it decided after all.
    const undecided = result.incomplete
      .filter(({ id }) => !named.has(id))
      .flatMap(({ id, nodes }) =>
        nodes.map((node) => `${id}: ${String(node.target)} — ${reasonOf(node)}`),
      );
    const decided = incomplete.filter((id) => !left.has(id)).map((id) => `${id}: decided`);
    throw new Error(
      `axe leaves incomplete ${[...left].join(", ") || "nothing"}, not ${incomplete.join(", ") || "nothing"}:\n${[...undecided, ...decided].join("\n")}`,
    );
  }
}

/** Why axe could not decide on a node: the message key of the first of its checks that gives one. */
function reasonOf(node: axe.NodeResult): string {
  for (const check of [...node.any, ...node.all, ...node.none]) {
    const data = check.data as { messageKey?: unknown } | null | undefined;
    if (typeof data?.messageKey === "string") return data.messageKey;
  }
  return node.failureSummary ?? "no reason given";
}

/** The relative luminance of an opaque colour as getComputedStyle gives it (WCAG 2.2, «relative
 * luminance»): a colour seen through, of an alpha below 1, has none of its own. */
function luminance(colour: string): number {
  const found = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(colour);
  if (!found) throw new Error(`${colour} is no rgb() colour`);
  if (found[4] !== undefined && Number(found[4]) < 1) throw new Error(`${colour} is not opaque`);
  const [r = 0, g = 0, b = 0] = found.slice(1, 4).map((value) => {
    const c = Number(value) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The contrast ratio of two opaque colours, from 1 to 21 (WCAG 2.2, «contrast ratio»). */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

/**
 * The contrast of the ring round an option the consumer checks, at its opacity as it stands, to
 * the band of the options it lies on: a mark of state, which axe does not measure.
 */
export function ringContrast(option: Element): number {
  const ring = getComputedStyle(option, "::after");
  const band = option.parentElement;
  if (band === null) throw new Error("the option is in no band");
  const under = getComputedStyle(band).backgroundColor;
  const alpha = Number(ring.opacity);
  const [r = 0, g = 0, b = 0] = channelsOf(ring.borderTopColor).map(
    (value, n) => value * alpha + (channelsOf(under)[n] ?? 0) * (1 - alpha),
  );
  return contrast(`rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`, under);
}

/** "rgb(r, g, b)" as its three numbers. */
function channelsOf(colour: string): number[] {
  return (colour.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number);
}

/** What axe leaves incomplete on a workbook: the contrast of its printed lines, which the layer of
 * input covers, so that axe cannot tell their background. */
export const WORKBOOK_INCOMPLETE: readonly string[] = ["color-contrast"];

/** What axe leaves incomplete on a worked example on a sheet: the contrast of the labels of Next
 * and Demo, and of the consumer's buttons after them, whose row stands over the sheet's canvas and
 * pictures, which axe takes for images, so that it cannot tell their background. a11y.test.ts
 * measures Next's and Demo's against the glass over the paper. */
export const EXAMPLE_INCOMPLETE: readonly string[] = ["color-contrast"];

/** A kind of canvas axe looks at: how to put one on the page, and what axe leaves incomplete. */
export interface Kind {
  readonly name: string;
  readonly put: (made: HTMLElement[]) => Promise<NovatrailCanvas>;
  readonly incomplete: readonly string[];
  /**
   * What axe leaves incomplete where the buttons stand on what it can tell, if not `incomplete`:
   * on the opaque Canvas of forced colours, and on an element 300 CSS px tall, where a worked
   * example's row stands over the text of its open parts rather than over the sheet.
   */
  readonly clear?: readonly string[];
  /**
   * What axe leaves incomplete on an element 300 CSS px tall, if not `clear`: there an open
   * popover stands over the statement's text, whose background axe cannot see through it.
   */
  readonly low?: readonly string[];
}

/** The consumer's media, a new one for each element: every picture the same file of four colours,
 * and every call kept, so that the files given can be waited for. */
const media = () => vi.fn(() => quarters());

/**
 * The pictures an element shows once their files have come: as many images, HTML and SVG, as
 * given, and the frames they were drawn in. It waits for the files and their decodes themselves,
 * not for a time: under load a file of the consumer's can take longer than any time a test would
 * guess. The decodes are those a spy on `HTMLImageElement.prototype.decode` records, which
 * the test's file puts before each test, as arrive() asks.
 */
async function pictured(element: NovatrailCanvas, images: number): Promise<void> {
  // The loads first, however long the consumer's media takes: a file a canvas encodes may come
  // after the first task, and arrive() waits only for the decodes of files that have come.
  await new Promise((resolve) => setTimeout(resolve));
  const given = element.media;
  if (!vi.isMockFunction(given)) throw new Error("pictured waits for the files a mock gave");
  if (images > 0 && given.mock.calls.length === 0) throw new Error("the element asked for no file");
  await Promise.allSettled(given.mock.results.map(({ value }) => value));
  await arrive();
  // The tracing paper's picture is a task from paper's, and a statement's or a demo's alone count.
  expect(element.shadowRoot?.querySelectorAll("img, image:not(.tracing image)").length).toBe(
    images,
  );
}

/** A sheet put on the page, 400 CSS px wide, with a level stroke on it. */
async function written(made: HTMLElement[]) {
  const { element, canvas, view } = await placed(made, 400, undefined, { task: sheetTask() });
  level(canvas, view(), 200, 100, 300);
  await settle();
  return element;
}

/**
 * A sheet `width` CSS px wide in `lang` with a stroke, the popover of its pen or of its eraser
 * open, and the pen's other colours shown, its pop-in played out: a press of the chosen tool opens
 * its popover, and the eraser is chosen by a first.
 */
function popover(which: "Pen" | "Eraser", width: number, lang = "en") {
  return async (made: HTMLElement[]) => {
    const { element, canvas, view } = await placed(made, width, undefined, { task: sheetTask() });
    level(canvas, view(), 200, 100, 300);
    const tool = buttonOf(element, which);
    element.lang = lang;
    if (which === "Eraser") tool.click();
    tool.click();
    const pop = element.shadowRoot?.querySelector<HTMLElement>('[role="dialog"]:not([hidden])');
    if (!pop) throw new Error(`no popover of the ${which} opened`);
    pop.querySelector<HTMLElement>("[aria-expanded]")?.click();
    await settle();
    await Promise.all(pop.getAnimations().map((animation) => animation.finished));
    return element;
  };
}

/** A worked example on a new element — it shows one only before it shows a task —, every part of
 * its demo opened, and its pictures come; the consumer's button in its row, if asked. */
function example(given: WorkedExample, images = 0, actions = false) {
  return async (made: HTMLElement[]) => {
    const { element } = await placed(made, 400);
    if (actions) element.append(consumerButton());
    element.media = media();
    element.workedExample = given;
    element.demoState = { opened: given.demo.length, hidden: false };
    await pictured(element, images);
    return element;
  };
}

/** A task from paper on a new element, its tracing paper read, a stroke on it, and the tutor's
 * verdict over it and its line marker under it. */
async function fromPaper(made: HTMLElement[]) {
  const { element, root, canvas, view } = await placed(made, 400);
  element.paper = { statement: await paperCrop() };
  await expect
    .poll(() => root.querySelector<HTMLElement>(".grip")?.hidden, { timeout: GRIP_MS })
    .toBe(false);
  level(canvas, view(), 100, 200, 300);
  await settle();
  const work = (await element.exportWork()) as ExportedPaper | null;
  if (work === null || !("statement" in work)) throw new Error("no work of a task from paper");
  element.marks = {
    submission: work.submission,
    marks: [
      { kind: "verdict", at: { box: [0, 0, 400, 300] }, correct: true, name: "Task 1: right" },
      {
        kind: "line_marker",
        at: { box: [500, 0, 900, 300] },
        name: "Where the mistake is. Open the hint",
      },
    ],
  };
  await settle();
  return element;
}

/**
 * A task of a module on a new element, its options under its picture, shown by their button
 * unless `shut`, the second chosen, judged by `verdicts` if any, and checked if `checking`, the
 * pulse of its ring held at that time, its options' letters the consumer's `letters` if any, on
 * the last answer by `tries` if any, the options left four, and a stroke on the paper over its
 * picture.
 */
async function fromModule(
  made: HTMLElement[],
  {
    shut = false,
    verdicts,
    checking,
    letters,
    tries,
  }: {
    shut?: boolean;
    verdicts?: readonly ("correct" | "not_yet" | null)[];
    checking?: number;
    letters?: string;
    tries?: "last" | "spent";
  } = {},
) {
  const { element, root, canvas, view } = await placed(made, 400);
  if (letters !== undefined) element.style.setProperty("--novatrail-canvas-paper-letters", letters);
  element.paper = {
    statement: await paperCrop(),
    source: "module",
    options:
      tries === undefined
        ? ["December", "January", "February", "September", "November"]
        : ["September", "November", "December", "February"],
  };
  await expect
    .poll(() => root.querySelector<HTMLElement>(".grip")?.hidden, { timeout: GRIP_MS })
    .toBe(false);
  if (!shut) root.querySelector<HTMLButtonElement>(".tracing-choices .reveal")?.click();
  element.chosen = 1;
  if (verdicts !== undefined) element.optionVerdicts = verdicts;
  if (tries !== undefined) {
    element.optionTries = {
      state: tries,
      tries: 2,
      line: tries === "last" ? "One more try — the last one" : "No tries left",
    };
  }
  element.optionChecking = checking !== undefined;
  if (checking !== undefined) {
    for (const pulse of root.getAnimations()) {
      pulse.pause();
      pulse.currentTime = checking;
    }
  }
  await settle();
  level(canvas, view(), 230, 700, 900);
  await settle();
  return element;
}

/** Every kind of canvas the element shows: a sheet with its task and a stroke, a statement with
 * pictures, a workbook, marks on a sheet, a worked example on a sheet with pictures beside it and
 * on its sheet, without the consumer's button in its row and with it, one on a workbook, a task
 * from paper with the tutor's marks, a task of a module with its options, and a sheet with the popover of its pen or its eraser open. */
export const KINDS: readonly Kind[] = [
  { name: "a sheet with its task and a stroke", put: written, incomplete: [] },
  {
    name: "a statement with pictures",
    put: async (made) => {
      const statement = [
        { text: "Look at the pictures." },
        {
          picture: "pictures/posts.png",
          alt: "A path with posts along it",
          width: 120,
          height: 60,
        },
        { picture: "pictures/clock.png", alt: "A clock at three", width: 120, height: 60 },
      ];
      const { element } = await placed(made, 400);
      element.media = media();
      element.task = sheetTask({ statement });
      await pictured(element, 2);
      return element;
    },
    incomplete: [],
  },
  {
    name: "a workbook",
    put: async (made) =>
      (await placed(made, 400, undefined, { task: workbookTask(SHORT) })).element,
    incomplete: WORKBOOK_INCOMPLETE,
  },
  {
    name: "marks on a sheet, a frame and a line marker",
    put: async (made) => {
      const element = await written(made);
      const { submission } = await sheetWork(element);
      element.marks = {
        submission,
        marks: [
          { kind: "frame", at: { group: "A" }, name: "This" },
          { kind: "line_marker", at: { box: [0, 0, 1000, 1000] }, name: "Open the hint" },
        ],
      };
      await settle();
      return element;
    },
    incomplete: [],
  },
  {
    name: "a worked example on a sheet, with pictures",
    put: example(workedExample(), DEMO.filter((part) => "picture" in part).length),
    incomplete: EXAMPLE_INCOMPLETE,
    clear: [],
  },
  {
    name: "a worked example on a sheet, with pictures and the consumer's button in its row",
    put: example(workedExample(), DEMO.filter((part) => "picture" in part).length, true),
    incomplete: EXAMPLE_INCOMPLETE,
    clear: [],
  },
  {
    name: "a worked example on a workbook",
    put: example(REMAINDERS as WorkedExample),
    incomplete: WORKBOOK_INCOMPLETE,
  },
  {
    name: "a task from paper, with a stroke, a verdict and a line marker",
    put: fromPaper,
    incomplete: [],
  },
  {
    name: "a task of a module with its options, one chosen, and a stroke on its paper",
    put: fromModule,
    incomplete: [],
  },
  {
    name: "a task of a module with its options behind their button",
    put: (made) => fromModule(made, { shut: true }),
    incomplete: [],
  },
  {
    name: "a task of a module with the option chosen checked, its ring unseen",
    put: (made) => fromModule(made, { checking: 0 }),
    incomplete: [],
  },
  {
    name: "a task of a module with the option chosen checked, its ring at its fullest",
    put: (made) => fromModule(made, { checking: 600 }),
    incomplete: [],
  },
  {
    name: "a task of a module in the consumer's large letters, the option chosen checked, its ring at its fullest",
    put: (made) => fromModule(made, { checking: 600, letters: "22" }),
    incomplete: [],
  },
  {
    name: "a task of a module with its options judged, one not yet, then one correct",
    put: (made) => fromModule(made, { verdicts: ["not_yet", "correct", null, null, null] }),
    incomplete: [],
  },
  {
    name: "a task of a module on its last answer, the band blue under its pips and words",
    put: (made) => fromModule(made, { tries: "last", verdicts: [null, null, null, null] }),
    incomplete: [],
  },
  {
    name: "a task of a module with its answers used up, the band grey, the second wrong struck out",
    put: (made) => fromModule(made, { tries: "spent", verdicts: [null, "not_yet", null, null] }),
    incomplete: [],
  },
  {
    name: "a sheet with the pen's popover open right of the bar, its other colours shown",
    put: popover("Pen", 800),
    incomplete: [],
    low: ["color-contrast"],
  },
  {
    name: "a sheet with the eraser's popover open in Russian, along the element's bottom",
    put: popover("Eraser", 400, "ru"),
    incomplete: [],
    low: ["color-contrast"],
  },
];
