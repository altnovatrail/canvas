import { afterEach, beforeEach, expect, test } from "vitest";
import { cdp } from "vitest/browser";
import { sheetTask, workedExample } from "../core/tasks.fixture.js";
import { ringContrast } from "./axe.fixture.js";
import { buttonOf, devtools, paperCrop, pin, placed, settle, spacer } from "./pointer.fixture.js";
import { probe } from "./probe.js";
import { inkAt, lines, paper } from "./tutor.fixture.js";

// Motion and the learner's wish for less of it (WCAG 2.3.3, which spec's standard of UI packages
// asks of canvas): nothing in the element moves but the scrolling and the tutor's act in grown-up
// mode, whose strokes are drawn one after another as a hand writes them, and at once with reduced
// motion; its scrolls jump to where they go — two fingers and a part of a worked example brought
// into sight — whatever smoothness the page asks of its scrolling. The style animates nothing: its one transition, of the canvas's
// colour, a millisecond long, moves nothing and only tells the element to draw the ink anew. The
// page asks for reduced motion here, through the DevTools protocol, so that a smoothness that came
// in quietly would fail where a learner who asked for none would see it.

const made: HTMLElement[] = [];
const smooth: HTMLElement[] = [];

beforeEach(async () => {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  expect(matchMedia("(prefers-reduced-motion: reduce)").matches).toBe(true);
});

afterEach(async () => {
  for (const each of smooth.splice(0)) each.style.scrollBehavior = "";
  for (const element of made.splice(0)) element.remove();
  window.scrollTo({ top: 0, behavior: "instant" });
  await cdp().send("Emulation.setEmulatedMedia", { features: [] });
});

/** A page, or an ancestor, that asks its scrolling to be smooth. */
function smoothly(element: HTMLElement): void {
  element.style.scrollBehavior = "smooth";
  smooth.push(element);
}

test.runIf(devtools)(
  "Next brings a part into sight at once, out from under the consumer's band, though the page asks for smooth scrolling",
  async () => {
    smoothly(document.documentElement);
    const { element } = await placed(made, 400);
    element.workedExample = workedExample();
    element.style.setProperty("--novatrail-canvas-top", "30px");
    spacer(made);
    await settle();
    // The page scrolled well below the list: the part comes back up into sight, and down from
    // under the band at once too.
    window.scrollTo({ top: 1200, behavior: "instant" });
    await settle();
    buttonOf(element, "Next").click();
    const item = element.shadowRoot?.querySelector(".parts li")?.getBoundingClientRect();
    expect(item?.top).toBeGreaterThanOrEqual(30 - 0.5);
    expect(item?.bottom).toBeLessThanOrEqual(window.innerHeight);
  },
);

/** The media query of the one motion: the wait for a reading, to whom motion is no harm. */
const NO_PREFERENCE = "(prefers-reduced-motion: no-preference)";

/** Every style rule of a sheet, those inside its media queries too, but for the motion's own. */
function rulesOf(rules: CSSRuleList): CSSStyleRule[] {
  return [...rules].flatMap((rule) => {
    if (rule instanceof CSSStyleRule) return [rule];
    if (rule instanceof CSSMediaRule && rule.conditionText === NO_PREFERENCE) return [];
    if (rule instanceof CSSGroupingRule) return rulesOf(rule.cssRules);
    return [];
  });
}

test.runIf(devtools)(
  "the element's style animates nothing but the wait for a reading, an option the consumer checks, a widget's skeleton and a popover of the pen or the eraser as it opens, and those only with no preference for less motion, asks for no smooth scrolling, and its one transition is the canvas's colour, which moves nothing",
  async () => {
    const { root } = await placed(made, 400, undefined, { task: sheetTask() });
    const sheets = root.adoptedStyleSheets;
    expect(sheets.length).toBeGreaterThan(0);
    const all = sheets.flatMap((sheet) => [...sheet.cssRules]);
    // Its keyframes are the waits' and the popover's alone, and only a query of no preference
    // names them.
    expect(all.filter((rule) => rule instanceof CSSKeyframesRule).map((rule) => rule.name)).toEqual(
      [
        "novatrail-scan",
        "novatrail-spin",
        "novatrail-checking",
        "novatrail-skeleton",
        "novatrail-pop",
      ],
    );
    const waits = all.filter(
      (rule): rule is CSSMediaRule =>
        rule instanceof CSSMediaRule && rule.conditionText === NO_PREFERENCE,
    );
    expect(
      waits.flatMap((rule) =>
        [...rule.cssRules].map((each) => (each as CSSStyleRule).selectorText),
      ),
    ).toEqual([
      ".scan i",
      ".spinner, .tracing-scale .mode.busy::before",
      '.tracing-choices .options button[aria-busy="true"]::after',
      ".widget-phrase.loading",
      ".pop:not([hidden])",
    ]);
    const rules = sheets.flatMap((sheet) => rulesOf(sheet.cssRules));
    expect(rules.length).toBeGreaterThan(0);
    const moving: string[] = [];
    for (const rule of rules) {
      for (const property of rule.style) {
        // A rule that stops an animation, as forced colours do, moves nothing.
        const stops = rule.style.animationName === "none";
        if (property.startsWith("animation") && !stops) {
          moving.push(`${rule.selectorText} { ${property} }`);
        }
        if (property === "scroll-behavior" && rule.style.scrollBehavior === "smooth") {
          moving.push(`${rule.selectorText} { scroll-behavior: smooth }`);
        }
        if (property.startsWith("transition") && rule.selectorText !== "canvas") {
          moving.push(`${rule.selectorText} { ${property} }`);
        }
      }
    }
    expect(moving).toEqual([]);
    const canvas = rules.filter((rule) => rule.selectorText === "canvas");
    expect(canvas.map((rule) => rule.style.transition).filter(Boolean)).toEqual([
      "color 1ms step-end",
    ]);
  },
);

test.runIf(devtools)(
  "draws the tutor's act at once, its last stroke too, by the next frame",
  async () => {
    const { element, submission } = await paper(made);
    const done = element.drawTutor(submission, lines(submission, 120, 40));
    const first = await Promise.race([
      done.then(() => "drawn"),
      new Promise((resolve) => requestAnimationFrame(() => resolve("a frame"))),
    ]);
    expect(first).toBe("drawn");
    await settle();
    expect(inkAt(element, 350, 120)).toBe(true);
    expect(inkAt(element, 350, 120 + 39 * 6)).toBe(true);
  },
);

test.runIf(devtools)(
  "moves the view to the tutor's act beyond the part in sight at once, and draws it there by the next frame",
  async () => {
    const { element } = await paper(made);
    const drawing = await element.exportForDrawing();
    const y = drawing.submission.crop.sheetBox[2] + 400;
    const before = probe(element).view?.vy ?? 0;
    const done = element.drawTutor(drawing.submission, lines(drawing.submission, y, 2));
    expect(probe(element).view?.vy).toBeGreaterThan(before);
    const first = await Promise.race([
      done.then(() => "drawn"),
      new Promise((resolve) => requestAnimationFrame(() => resolve("a frame"))),
    ]);
    expect(first).toBe("drawn");
    await settle();
    expect(inkAt(element, 350, y)).toBe(true);
  },
);

test.runIf(devtools)(
  "the ring round an option the consumer checks stands whole and still to whom asks for less motion, 3:1 at least against the band, the option whole and busy",
  async () => {
    const { element, root } = await placed(made, 500);
    element.paper = { statement: await paperCrop(), source: "module", options: ["7", "8", "9"] };
    pin(element);
    root.querySelector<HTMLButtonElement>(".tracing-choices .reveal")?.click();
    await settle();
    element.chosen = 1;
    element.optionChecking = true;
    const buttons = [...root.querySelectorAll<HTMLElement>(".tracing-choices .options button")];
    const busy = buttons[1] as HTMLElement;
    expect(busy.getAttribute("aria-busy")).toBe("true");
    expect(busy.getAnimations({ subtree: true })).toEqual([]);
    const ring = getComputedStyle(busy, "::after");
    expect([ring.animationName, ring.opacity, ring.borderTopWidth]).toEqual(["none", "1", "3px"]);
    expect(ringContrast(busy)).toBeGreaterThanOrEqual(3);
    expect(buttons.map((button) => getComputedStyle(button).opacity)).toEqual(["1", "1", "1"]);
  },
);
