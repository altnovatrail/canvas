// The tracing paper of a task from paper: the task's crop over the dotted sheet, on a layer
// of its own between the author's demo and the learner's ink, in sheet units, so that it moves with
// the sheet as it scrolls and zooms. A photo comes opaque, on white; let through by Opaque, the crop
// is multiplied over the sheet: the white of its paper lets the dots and the strokes under it show,
// and its print stays dark. Its grip "Move the task",
// a bar above its top edge, moves it by the pointer — a drag, kept to the sheet — and by the arrow
// keys, a step at a time, Shift a leap (WCAG 2.1.1); a drag is the pointer's one way, as the sheet
// moves under the hand. Either stops where the grip meets the stage's edge, and a scale that would
// take the grip past it moves the paper back to it: a grip past the edge could never be taken again. The grip's tooltip says its name on the hover of a pointer that
// hovers and on the keyboard's focus, and Escape dismisses it, as the bar's do (WCAG 1.4.13). The
// crop's picture is read once, to its grey pixels, for the crop of the work. A task of a module's
// paper is opaque instead, white over the grid: its picture is the module's text on white, and the
// grid through it would only be noise under the print.
//
// Its scale, as the mockup's `Zadacha-masshtab` has it: the grip's press, or its focus,
// chooses the paper — a blue frame round it with a handle at each corner, which a drag scales from
// the corner across, and under it the bar of scale: smaller, the percentage, which sets it back to
// its own size, larger, fit to the window, and Opaque, pressed as a photo comes on white, which
// lets the grid and the strokes under it show through, and again hides them —; a press on the sheet
// lets it go. The bar's buttons
// are the keyboard's way, and a drag's alternative (WCAG 2.5.7). Above its corner a sign says what
// it shows: the photo, the reading on its way, or the statements the AI read, which the bar's last
// button offers, waits for and gives back the photo from; or, for a task of a module, whose
// picture is the module's text, the module's book, with no button to read it.
//
// A task of a module whose answer is a choice has its options on the paper, under the picture, as
// the interface mockup draws them: a light grey band across the paper's bottom from the start, as
// tall as the options in it, and in its last row at the right one small round button, its icon a
// list and no words; once the learner presses it, in its place, the options as white chips, centred
// in rows that wrap, the one the consumer chose filled with the accent, each the consumer judged
// green with a tick or orange and struck out, and the rest faded once one is correct. On the last
// answer the consumer gives the options left, and the band turns blue under a line of pips and its
// words, the options ringed in the accent; once the answers are used up it turns grey, every option
// faded and none taking a press. The options stay behind the button till a learner asks, so that a
// guess among them is no shortcut past the work; a new task shuts them again. A judged option tells
// nothing more, nor does any once one is correct. They are a part of the paper, which has their
// room before they open, so that they cover nothing the learner wrote under it as they do: they
// move, scale and hide with it, and the band, which lies over the ink, takes none. They are laid
// out at the paper's own size, a CSS pixel a unit, and scaled with it to the screen, so that how
// they wrap, and how far the paper grows, is the same at every zoom. They are a group of radio
// buttons, a stop of Tab with the arrow keys among them, as the tool bar's tools; a press, Enter or
// Space tells the consumer, which holds the choice and gives it back. This module is no entry point
// of the package.

import type {
  OptionTries,
  OptionVerdict,
  PaperTask,
  TracingReading,
} from "@altnovatrail/spec/canvas";
import { sameItems } from "../core/fields.js";
import type { Box } from "../core/geometry.js";
import {
  type Gray,
  grayOf,
  LARGEST,
  LEAST_LETTERS,
  SCALE,
  type Size,
  scaleOf,
  sizeOf,
  TRACING,
} from "../core/tracing.js";
import { SVG, write } from "./attributes.js";
import { ICONS, type IconName, ROW } from "./icons.js";
import { type Labels, percentText, say } from "./labels.js";
import { lineOf } from "./notation.js";
import { arrowedTo, asRadio, draw, plainButton } from "./tools.js";

/**
 * What the grip, the corners and the bar ask of the element: the tracing paper moved to a place,
 * or to a place at a scale, or fit to the window, the change ended, the statement read, and an
 * option pressed or come to by the keyboard.
 */
export interface TracingMoves {
  /** The place the learner moves it to: the element keeps it to the sheet, and gives where it lies. */
  readonly move: (at: readonly [number, number]) => readonly [number, number];
  /** The place and the scale the learner gives it: the element keeps it to the sheet. */
  readonly resize: (at: readonly [number, number], scale: number) => Placed;
  /** As large as the window's width takes it, right of the bar of tools. */
  readonly fit: () => void;
  /** Opaque, or see-through again: the element tells of the change at once. */
  readonly opaque: () => void;
  /** The change is over: a drag let go, a key pressed, a button pressed, the wheel at rest. */
  readonly moved: () => void;
  /** The learner pressed "Recognise" while the reading is offered. */
  readonly read: () => void;
  /** The learner pressed an option, by its index, the chosen one too. */
  readonly tap: (option: number) => void;
  /**
   * The keyboard took the focus to an option, with no scroll of the browser's: `opened` as the
   * options opened, or by the arrows.
   */
  readonly focused: (opened: boolean) => void;
  /**
   * How far down the paper, in its units, the first of the learner's strokes on the sheet begins of
   * those that begin between `from` and `to` there, across it, if any does.
   */
  readonly written: (from: number, to: number) => number | undefined;
}

/**
 * Where the sheet is on the stage: `k` CSS pixels a unit, the visible part's top left corner, and
 * the stage's size, CSS pixels.
 */
export interface StageView {
  readonly k: number;
  readonly vx: number;
  readonly vy: number;
  readonly width: number;
  readonly height: number;
  /** Where the consumer's bars at the bottom begin on the stage, CSS px; the stage's height if none. */
  readonly floor?: number;
  /** The CSS pixels a unit the sheet is laid out at, before the learner's zoom; `k` if none. */
  readonly fit?: number;
}

/** The least size of the options' button on the screen, CSS px, however small the paper is shown. */
const LEAST_BUTTON = 32;

/**
 * The least size of an option's chip on the screen, CSS px, across and high, on the paper as it came: a
 * target a finger takes (WCAG 2.5.5) whatever letters the consumer drew the statement in.
 */
const LEAST_CHIP = 44;
/** In how many steps the chips go smaller than that, where they would reach over the learner's work. */
const CHIP_STEPS = 8;
/** And how far above the line of its first stroke they then end, in the paper's units: its ink has a width. */
const CHIP_CLEAR = 8;

/** Where the paper lies and how large, as the element kept it to the sheet. */
interface Placed {
  readonly at: readonly [number, number];
  readonly scale: number;
}

/** A corner of the frame, by its sides: top or bottom, then left or right. */
type Corner = "tl" | "tr" | "bl" | "br";

/** What the paper shows: the crop, or the statements read. */
type View = "photo" | "text";

/** Where the paper's picture comes from: a photo's crop, or a module's text drawn. */
type Source = NonNullable<PaperTask["source"]>;

/** The grip's size, CSS pixels: a target of 68 × 44 (WCAG 2.5.5), the bar above the paper's edge. */
const GRIP = Object.freeze({ width: 68, height: 44, over: 29 });

/**
 * The bar of scale and the sign, CSS pixels, as the mockup sets them: the bar `gap` under the
 * paper, `height` high, and kept `margin` within the stage; the sign `over` above the paper's top.
 */
const BAR = Object.freeze({ gap: 18, height: 52, margin: 8 });
/**
 * The element's styles take the sign's other measures from here: its padding at each side, the gap
 * between its icon, words and goal, and its icon's size.
 */
export const SIGN = Object.freeze({ over: 34, padding: 10, gap: 6, icon: 12 });

/** The ID in the shadow root of the goal's item on the sign, which describes the grip. */
const GOAL_ID = "tracing-goal";
/** The ID of the words over the options on the last answer, which describe their group. */
const TRIES_ID = "tracing-tries";

/** How far above the paper's top its grip and its sign reach, CSS pixels. */
export const ABOVE = Math.max(GRIP.over, SIGN.over);

/**
 * The options under the picture, laid out on a paper 400 of its pixels wide: in 400ths of the
 * paper's width, their letters those of the statement the consumer drew to the paper's width — the
 * style property `letters` the consumer sets, `font` where it sets none —, and the rest in their
 * letters' size, so that the options grow with the statement. The style holds the rest of the
 * numbers in `em`.
 */
const OPTIONS = Object.freeze({
  across: 400,
  font: 15,
  letters: "--novatrail-canvas-paper-letters",
});
/** The room the options take before they are laid out: the button's row, in their letters' size. */
const ONE_ROW = (6 + 36 + 12) / 15;

/** The smallest letters of the statements read, CSS pixels at the paper's own size. */
const SMALLEST = 4;

/** How long the wheel rests before a scale by it is over, ms. */
const WHEEL_REST = 300;

/**
 * Where a widget's panel stands: `left` and `top` on the stage, CSS pixels; `by`, the stage's
 * pixels a unit of the paper; `width`, the paper's width in its units; `top0`, the panel's top on the
 * paper, in its units.
 */
export interface PanelPlace {
  readonly left: number;
  readonly top: number;
  readonly by: number;
  readonly width: number;
  readonly top0: number;
}

/** The crop's picture as the element read it: its size on the sheet and its grey pixels. */
interface Read {
  readonly size: Size;
  readonly gray: Gray | null;
  /** The paper's units a pixel of the picture: its size on the sheet over its own. */
  readonly unit: number;
}

/** The tracing paper's layer, its grip and the grip's tooltip, and the crop's picture. */
export class TracingPaper {
  /** The layer, in sheet units by its view box, which says nothing to a screen reader. */
  readonly layer = document.createElementNS(SVG, "svg");
  readonly #image = document.createElementNS(SVG, "image");
  /**
   * Under the picture, the whole paper: white for a task of a module, nothing for a photo. Where a
   * widget's panel stands, between the picture and the options, the ground leaves it a hole, its
   * part under the options a rect of its own: the panel lies under the paper's layer.
   */
  readonly #ground = document.createElementNS(SVG, "rect");
  readonly #groundBelow = document.createElementNS(SVG, "rect");
  readonly #edge = document.createElementNS(SVG, "rect");
  /** The frame round the picture, a step's statement and instruction, while the consumer asks. */
  readonly #framing = document.createElementNS(SVG, "rect");
  /**
   * Over the picture and a widget's panel, under the strokes: what the element lays on a step of a
   * lesson, in the paper's units — the rings of a verdict and the outline of a hint.
   */
  readonly overlay = document.createElementNS(SVG, "g");
  /** The grip, a button of the stage's own, which takes the pointer as the canvas does. */
  readonly grip = document.createElement("button");
  /** The grip's tooltip, which says what its name says already: a screen reader reads that alone. */
  readonly tip = document.createElement("div");
  /**
   * Under the ink, over the paper: the statements read, in place of the crop, and the light that
   * sweeps the crop while they are read. It says nothing: the bar's button and the sign do.
   */
  readonly cover = document.createElement("div");
  readonly #text = document.createElement("div");
  /**
   * The statements again, out of sight, which `#fitText` sizes in its search: the shown ones change
   * their size once, at its end.
   */
  readonly #sizer = document.createElement("div");
  readonly #scan = document.createElement("div");
  /** Over the ink: the frame of the paper chosen, and its corners, which scale it. */
  readonly frame = document.createElement("div");
  /** Over the ink: the sign above the paper's corner of what it shows. */
  readonly sign = document.createElement("div");
  readonly #signWords = document.createElement("span");
  /** The item of the goal after the sign's words and a dot, out of sight on a task toward none. */
  readonly #signGoal = document.createElement("span");
  readonly #goalWords = document.createElement("span");
  /** The width of the sign's words as they are laid out, which the sign never cuts. */
  #wordsWidth = 0;
  readonly #wordsSized = new ResizeObserver(([entry]) => {
    this.#wordsWidth = entry?.borderBoxSize[0]?.inlineSize ?? 0;
    this.#fitSign();
  });
  /** The paper's width on the stage, which the sign keeps within but for its own words. */
  #paperWidth = 0;
  /** Over the ink: the bar of scale under the paper chosen. */
  readonly bar = document.createElement("div");
  readonly #smaller = plainButton("smaller");
  readonly #percent = document.createElement("button");
  readonly #larger = plainButton("larger");
  readonly #fit = plainButton("fit");
  /** A toggle, pressed while a photo's paper is opaque; a task of a module's has none. */
  readonly #opaque = plainButton("opaque");
  readonly #mode = plainButton("recognise");
  /**
   * Over the ink: the options of a task of a module under the picture, which take the pointer
   * where they stand and leave the band round them to the canvas: the button that shows them, over
   * the room of the group of radio buttons, which is laid out unseen till it is pressed.
   */
  readonly choices = document.createElement("div");
  readonly #reveal = plainButton("options");
  readonly #group = document.createElement("div");
  /** Over the options on the last answer: a pip for each answer, and the consumer's words. */
  readonly #head = document.createElement("div");
  readonly #pips = document.createElement("span");
  readonly #line = document.createElement("span");
  /** The options' texts, in their order, the one the consumer chose, and what each came to. */
  #options: readonly string[] = [];
  #picked: number | undefined;
  #verdicts: readonly (OptionVerdict | null)[] = [];
  /** How the band stands on the last answer, as the consumer said: none before it. */
  #tries: OptionTries | undefined;
  /** The consumer checks the option it chose: till its verdict, no option tells a press. */
  #checking = false;
  /** The learner pressed the button that shows the options. */
  #open = false;
  /** Whether the options open with no press, as the consumer asks. */
  #unasked = false;
  /**
   * How far the options reach below the picture, in their letters' size: the same at any width of
   * the paper, whose 400ths their letters are, and at any zoom, which only scales them.
   */
  #band = 0;
  /** The options' letters, in 400ths of the paper's width, as the consumer set them for this picture. */
  #letters: number = OPTIONS.font;
  /** The statement's letters are as large, for the consumer said so: else no one knows their size. */
  #lettered = false;
  /** The scale the paper came at: the element's, or the consumer's. */
  #came = 1;
  /** The CSS pixels a unit the sheet is laid out at, before the learner's zoom. */
  #laidAt = 1;
  /** The options laid out anew, by their texts, their font or the paper's width. */
  readonly #laid = new ResizeObserver((entries) => this.#measure(entries));
  /**
   * The paper's width, in units, that the options were last laid out across, a CSS pixel each, in
   * their picture's letters: none since a picture was read, till they are laid out by it.
   */
  #across: number | undefined;
  /** The least size of a chip they were laid out by, in the paper's units, before any work was in its way. */
  #chip: number | undefined;
  /** Hears that the paper's size is known, or changed: `grown` by its options, laid out anew. */
  #sized: (grown: boolean) => void = () => undefined;
  readonly #moves: TracingMoves;
  #labels: Labels | undefined;
  #lang = "en";
  #scale = 1;
  #chosen = false;
  #reading: TracingReading | undefined;
  #source: Source = "photo";
  #unit = 1;
  #pictured: Blob | undefined;
  #shows: View = "photo";
  /** The learner asked for the statements: they take the crop's place once they come. */
  #asked = false;
  /** The statements drawn, and the size they were fitted to: drawn again only when either changes. */
  #drawn = "";
  /** The letters' size the paper's height gives the statements, before they are fitted. */
  #full = 0;
  /**
   * The sizes of the copy's lines, which change when they are first laid out — the paper hidden when
   * they were drawn, or the font not yet loaded: they are fitted again. The copy's and not the shown
   * lines', whose size the fitting changes at once: an observer that resizes what it observes tells
   * the window of a loop. The copy takes the size fitted a frame later.
   */
  readonly #lines = new ResizeObserver(() => this.#fitText());
  /** The frame that gives the copy the size fitted: 0 while none is due. */
  #sizing = 0;
  /** The paper on the stage, CSS pixels, as last placed. */
  #box = { width: 0, height: 0 };
  /** A corner's drag under way: its pointer, where it began, the paper then and the corner. */
  #corner:
    | {
        readonly pointerId: number;
        readonly x: number;
        readonly y: number;
        readonly at: readonly [number, number];
        readonly scale: number;
        readonly k: number;
        readonly corner: Corner;
      }
    | undefined;
  #wheel: ReturnType<typeof setTimeout> | undefined;
  #blob: Blob | undefined;
  #url: string | undefined;
  #connected = false;
  #read: Promise<Read> = Promise.resolve({ size: LARGEST, gray: null, unit: 1 });
  /** The picture's size on the sheet, and the paper's, with its options under the picture. */
  #picture: Size = LARGEST;
  #size: Size = LARGEST;
  /** The height of a widget's panel under the picture, in the paper's units: 0 without one. */
  #panelHeight = 0;
  /** A widget's panel's height at a width of the paper, both in its units; none without a widget. */
  #panelAt: ((width: number) => number) | undefined;
  /** Where the panel stood on the stage as the paper was last placed; none while it is out of sight. */
  #panelPlace: PanelPlace | undefined;
  /** The picture is read, or could not be: till then the paper is neither shown nor written on. */
  #ready = false;
  /** A drag under way: its pointer, where it began on the screen and the paper then. */
  #drag:
    | {
        readonly pointerId: number;
        readonly x: number;
        readonly y: number;
        readonly at: readonly [number, number];
        readonly k: number;
      }
    | undefined;
  #at: readonly [number, number] = [0, 0];
  #k = 1;
  /** The sheet's view on the stage as the last place() had it, which keeps the grip on the stage. */
  #view: StageView | undefined;
  #hovered = false;
  #focused = false;
  #dismissed = false;
  readonly #escape = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || this.tip.hidden) return;
    this.#dismissed = true;
    this.#showTip();
  };

  constructor(moves: TracingMoves) {
    this.#moves = moves;
    this.layer.setAttribute("class", "tracing");
    this.layer.setAttribute("preserveAspectRatio", "none");
    this.layer.setAttribute("aria-hidden", "true");
    this.#image.setAttribute("preserveAspectRatio", "none");
    this.#ground.setAttribute("class", "ground");
    this.#groundBelow.setAttribute("class", "ground");
    this.#edge.setAttribute("class", "edge");
    this.#framing.setAttribute("class", "asked");
    this.#framing.setAttribute("hidden", "");
    this.overlay.setAttribute("class", "overlay");
    this.layer.append(
      this.#ground,
      this.#groundBelow,
      this.#image,
      this.#edge,
      this.#framing,
      this.overlay,
    );
    this.layer.setAttribute("display", "none");
    this.grip.type = "button";
    this.grip.className = "grip";
    const bar = document.createElement("span");
    bar.className = "bar";
    bar.setAttribute("aria-hidden", "true");
    this.grip.append(bar);
    this.grip.hidden = true;
    this.tip.className = "tip grip-tip";
    this.tip.setAttribute("aria-hidden", "true");
    this.tip.hidden = true;
    this.grip.addEventListener("pointerdown", (event) => this.#down(event));
    this.grip.addEventListener("pointermove", (event) => this.#move(event));
    this.grip.addEventListener("pointerup", (event) => this.#up(event));
    this.grip.addEventListener("pointercancel", (event) => this.#up(event));
    this.grip.addEventListener("lostpointercapture", (event) => this.#up(event));
    this.grip.addEventListener("keydown", (event) => this.#key(event));
    this.grip.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      this.#hovered = true;
      this.#showTip();
    });
    this.grip.addEventListener("pointerleave", () => {
      this.#hovered = false;
      this.#dismissed = false;
      this.#showTip();
    });
    this.grip.addEventListener("focus", () => {
      this.#focused = this.grip.matches(":focus-visible");
      // The keyboard chooses the paper by its grip, and Tab goes on to the bar of scale.
      if (this.#focused) this.#choose(true);
      this.#showTip();
    });
    this.grip.addEventListener("blur", () => {
      this.#focused = false;
      this.#dismissed = false;
      this.#showTip();
    });
    this.#build();
  }

  /** The cover, the frame and its corners, the sign and the bar, out of sight till the paper is. */
  #build(): void {
    this.cover.className = "tracing-cover";
    this.cover.setAttribute("aria-hidden", "true");
    this.cover.hidden = true;
    this.#text.className = "statements";
    this.#text.hidden = true;
    this.#sizer.className = "statements sizer";
    this.#sizer.hidden = true;
    this.#scan.className = "scan";
    this.#scan.hidden = true;
    this.#scan.append(document.createElement("i"));
    this.cover.append(this.#text, this.#sizer, this.#scan);
    this.frame.className = "tracing-frame";
    this.frame.setAttribute("aria-hidden", "true");
    this.frame.hidden = true;
    for (const corner of ["tl", "tr", "bl", "br"] as const) {
      const handle = document.createElement("div");
      handle.className = `corner ${corner}`;
      handle.addEventListener("pointerdown", (event) => this.#cornerDown(event, corner));
      handle.addEventListener("pointermove", (event) => this.#cornerMove(event));
      handle.addEventListener("pointerup", (event) => this.#cornerUp(event));
      handle.addEventListener("pointercancel", (event) => this.#cornerUp(event));
      handle.addEventListener("lostpointercapture", (event) => this.#cornerUp(event));
      this.frame.append(handle);
    }
    this.sign.className = "tracing-sign";
    this.sign.setAttribute("aria-hidden", "true");
    this.sign.hidden = true;
    this.#signWords.className = "words";
    this.#signGoal.className = "goal";
    this.#signGoal.hidden = true;
    this.#goalWords.id = GOAL_ID;
    this.sign.append(document.createElement("span"), this.#signWords, this.#signGoal);
    this.#wordsSized.observe(this.#signWords);
    this.bar.className = "tracing-scale";
    this.bar.setAttribute("role", "toolbar");
    this.bar.hidden = true;
    this.#smaller.classList.add("icon");
    this.#larger.classList.add("icon");
    this.#percent.type = "button";
    this.#percent.className = "percent";
    this.#opaque.classList.add("opaque");
    this.#opaque.setAttribute("aria-pressed", "false");
    this.#mode.classList.add("mode");
    const line = document.createElement("span");
    line.className = "line";
    line.setAttribute("aria-hidden", "true");
    this.bar.append(
      this.#smaller,
      this.#percent,
      this.#larger,
      line,
      this.#fit,
      this.#opaque,
      this.#mode,
    );
    this.#smaller.addEventListener("click", () => this.#zoomBy(1 / SCALE.button));
    this.#larger.addEventListener("click", () => this.#zoomBy(SCALE.button));
    this.#percent.addEventListener("click", () => this.#zoomTo(1));
    this.#fit.addEventListener("click", () => {
      this.#moves.fit();
      this.#moves.moved();
    });
    this.#opaque.addEventListener("click", () => this.#moves.opaque());
    this.#mode.addEventListener("click", () => this.#pressMode());
    this.choices.className = "tracing-choices";
    this.choices.hidden = true;
    this.#reveal.classList.add("reveal");
    // An icon alone: its name is its label, which takes no row of the paper.
    this.#reveal.querySelector(".label")?.remove();
    this.#reveal.addEventListener("click", (event) => this.#openOptions(event.detail === 0));
    this.#group.className = "options";
    this.#group.setAttribute("role", "radiogroup");
    this.#group.addEventListener("keydown", (event) => this.#arrow(event));
    // The pips say nothing a screen reader needs: the words beside them say it, and describe the
    // group.
    this.#head.className = "tries";
    this.#head.id = TRIES_ID;
    this.#head.hidden = true;
    this.#pips.className = "pips";
    this.#pips.setAttribute("aria-hidden", "true");
    this.#head.append(this.#pips, this.#line);
    this.choices.append(this.#reveal, this.#head, this.#group);
    this.#laid.observe(this.choices);
    // Escape lets the paper go, and the focus goes back to its grip.
    this.bar.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      this.#choose(false);
      this.grip.focus();
    });
  }

  /** The paper's units a pixel of its picture, once read: 1 till then. */
  get unit(): number {
    return this.#unit;
  }

  /** Whether the picture stands framed in the accent, as the consumer asks. */
  get framed(): boolean {
    return !this.#framing.hasAttribute("hidden");
  }

  set framed(framed: boolean) {
    if (framed) this.#framing.removeAttribute("hidden");
    else this.#framing.setAttribute("hidden", "");
  }

  /** The paper's scale, as the element last placed it. */
  get scale(): number {
    return this.#scale;
  }

  /**
   * The reading of the statement the consumer gives: the bar offers "Recognise" while it is any,
   * and the statements take the crop's place once they come for the learner who asked.
   */
  set reading(reading: TracingReading | undefined) {
    this.#reading = reading;
    if (reading === undefined || reading.state !== "done") {
      this.#shows = "photo";
      if (reading === undefined) this.#asked = false;
    } else if (this.#asked) {
      this.#asked = false;
      this.#shows = "text";
    }
    this.#drawn = "";
    this.#showReading();
  }

  /**
   * Where the paper's picture comes from: a module's text has nothing to read, and its sign says
   * whose it is.
   */
  set source(source: Source) {
    if (source === this.#source) return;
    this.#source = source;
    this.layer.classList.toggle("module", source !== "photo");
    this.#opaque.hidden = source !== "photo";
    this.#shows = "photo";
    this.#drawn = "";
    this.#showReading();
  }

  /**
   * The item of the goal a task of a module was chosen toward, after the sign's words, or none.
   */
  set goal(goal: string | undefined) {
    if (goal === undefined) {
      if (!this.#signGoal.hidden) this.#signGoal.replaceChildren();
    } else if (this.#goalWords.textContent !== goal || this.#signGoal.hidden) {
      this.#goalWords.textContent = goal;
      this.#signGoal.replaceChildren("· ", this.#goalWords);
    }
    this.#signGoal.hidden = goal === undefined;
    // The sign is out of the accessibility tree: the grip of the paper tells the item instead.
    write(this.grip, "aria-describedby", goal === undefined ? null : GOAL_ID);
    this.#fitSign();
  }

  /**
   * The sign one line no wider than the paper, but never narrower than its icon and words: the
   * goal's item alone gives way, cut short with "…". Without an item it is as wide as its words.
   * Two pixels more hold the border it has in forced colours.
   */
  #fitSign(): void {
    const head = 2 * SIGN.padding + SIGN.icon + 2 * SIGN.gap + Math.ceil(this.#wordsWidth) + 2;
    const most = this.#signGoal.hidden ? "" : `${Math.max(this.#paperWidth, head)}px`;
    if (this.sign.style.maxWidth !== most) this.sign.style.maxWidth = most;
  }

  /**
   * The options of a task of a module, or none: a button each under the picture, in their order,
   * none chosen and none judged till the consumer says. The same texts again change nothing, the
   * choice and the verdicts neither.
   */
  set options(options: readonly string[] | undefined) {
    const texts = options ?? [];
    if (sameItems(texts, this.#options)) return;
    this.#options = texts;
    this.#picked = undefined;
    this.#verdicts = [];
    this.#checking = false;
    this.#group.replaceChildren(
      ...texts.map((text, n) => {
        const button = asRadio(document.createElement("button"));
        button.type = "button";
        // Its words on a fill of their own over the button's, which is opaque in forced colours:
        // the system's Highlight may be translucent, and so has to lie on Canvas, not on the ink.
        const words = document.createElement("span");
        words.textContent = text;
        const tick = iconOf(ROW.correct.outline);
        tick.classList.add("tick");
        words.prepend(tick);
        button.append(words);
        button.tabIndex = n === 0 ? 0 : -1;
        button.addEventListener("click", () => {
          if (!this.#settled(n) && !this.#waiting()) this.#moves.tap(n);
        });
        button.addEventListener("focus", () => this.#stopAt(n));
        return button;
      }),
    );
    // Laid out anew as the paper is laid or placed next.
    this.#band = texts.length === 0 ? 0 : this.#band || ONE_ROW;
    this.#across = undefined;
    this.#resize();
    this.#showVerdicts();
  }

  /**
   * What each option came to, by its index, as the consumer checked it: drawn on its button, which
   * tells nothing more; once one is correct none does, and the others fade.
   */
  set verdicts(verdicts: readonly (OptionVerdict | null)[]) {
    this.#verdicts = verdicts;
    this.#showVerdicts();
  }

  /**
   * Whether the consumer checks the option it chose: while that option has no verdict it shows the
   * wait, and no option tells a press, though none looks disabled.
   */
  set checking(checking: boolean) {
    this.#checking = checking;
    this.#showVerdicts();
  }

  /**
   * How the band stands on the last answer, or none: "last" blue under its pips and words, every
   * option ringed in the accent; "spent" grey, every option faded and none telling a press.
   */
  set tries(tries: OptionTries | undefined) {
    if (tries === this.#tries) return;
    this.#tries = tries;
    this.#pips.replaceChildren(
      ...Array.from({ length: tries?.tries ?? 0 }, (_, n) => {
        const pip = document.createElement("span");
        // The first pip is the answer used; on the last answer the one after it is left.
        pip.className = n === 0 ? "pip used" : "pip";
        return pip;
      }),
    );
    this.#line.textContent = tries?.line ?? "";
    this.#showHead();
    this.#showVerdicts();
  }

  /**
   * Whether the options open with no press of their button, as soon as the paper is placed. Unset, it
   * shuts none that are open.
   */
  set optionsOpen(open: boolean) {
    this.#unasked = open;
  }

  /** The options behind their button again, as a new task from paper comes. */
  shut(): void {
    if (!this.#open) return;
    this.#open = false;
    this.#reveal.hidden = false;
    this.choices.classList.remove("open");
  }

  /**
   * The line of pips and words over the options on the last answer: shut, it is as unseen as they are,
   * and its room is on the paper too.
   */
  #showHead(): void {
    const shown = this.#tries !== undefined;
    this.#head.hidden = !shown;
    write(this.#group, "aria-describedby", shown ? TRIES_ID : null);
    write(this.choices, "data-tries", this.#tries?.state ?? null);
  }

  /**
   * The option the consumer chose, by its index among the options, or none: it alone shows as
   * chosen, and Tab comes to it.
   */
  set chosen(option: number | undefined) {
    if (option === this.#picked) return;
    this.#picked = option;
    const buttons = this.#group.children;
    for (let n = 0; n < buttons.length; n++) {
      write(buttons[n] as Element, "aria-checked", String(n === option));
    }
    if (option !== undefined) this.#stopAt(option);
    this.#showVerdicts();
  }

  /** The press on the sheet lets the paper go: its frame, corners and bar go out of sight. */
  letGo(): void {
    this.#choose(false);
  }

  /** Ctrl or ⌘ with the wheel over the paper: its scale by a notch, over once the wheel rests. */
  wheel(up: boolean): void {
    this.#zoomBy(up ? SCALE.wheel : 1 / SCALE.wheel, false);
    clearTimeout(this.#wheel);
    this.#wheel = setTimeout(() => {
      this.#wheel = undefined;
      this.#moves.moved();
    }, WHEEL_REST);
  }

  /**
   * The tracing paper's size on the sheet: the picture's, and under it its options', if any; the
   * largest till the crop's picture is read.
   */
  get size(): Size {
    return this.#size;
  }

  /**
   * Whether the paper's size is known: before it, a stroke would be kept to the largest paper and
   * the crop drawn stretched, so the paper waits for its picture.
   */
  get ready(): boolean {
    return this.#ready;
  }

  /** Whether the picture last given is read: a step's next one keeps the paper ready before it. */
  get pictured(): boolean {
    return this.#blob !== undefined && this.#pictured === this.#blob;
  }

  /**
   * The least scale at which the statement's words read on the screen, `k` of its pixels a unit of
   * the sheet: its letters `LEAST_LETTERS` high. 0 where the size of its letters is not known, as
   * a photo's, or a module's whose consumer did not say it.
   */
  readable(k: number): number {
    if (!this.#lettered || this.#source === "photo") return 0;
    return LEAST_LETTERS / (this.#font() * k);
  }

  /** How far the options reach up from the paper's bottom, in its units: 0 without them. */
  get #offered(): number {
    return this.#band * this.#font();
  }

  /** What of the paper takes ink: all above the room of its options. */
  get writable(): Size {
    const { width, height } = this.#size;
    return { width, height: height - this.#offered };
  }

  /** Whether `y` units down the paper lies in the room of its options, open or shut, or below it. */
  offersAt(y: number): boolean {
    return this.#options.length > 0 && y >= this.#size.height - this.#offered;
  }

  /** Where the option in focus lies on the paper, in its units: none while none has the focus. */
  get focused(): Box | undefined {
    const option = this.#group.querySelector(":focus");
    if (option === null) return undefined;
    const box = option.getBoundingClientRect();
    const band = this.choices.getBoundingClientRect();
    if (!(band.width > 0)) return undefined;
    const by = this.#size.width / band.width;
    const head = this.#size.height - this.#offered - band.top * by;
    return {
      minX: (box.left - band.left) * by,
      minY: head + box.top * by,
      maxX: (box.right - band.left) * by,
      maxY: head + box.bottom * by,
    };
  }

  /** The scale the paper came at: laid by the element, or given by the consumer. */
  get cameAt(): number {
    return this.#came;
  }

  /**
   * The paper came at `scale` on a sheet laid out at `fit` CSS pixels a unit before the learner's
   * zoom: its options are laid out by them at once, and its size is with their band. Whether the size
   * changed.
   */
  came(scale: number, fit: number = this.#laidAt): boolean {
    this.#came = scale;
    this.#laidAt = fit;
    return this.#layOptions();
  }

  /** Other work is on the sheet: the options are laid out clear of it as the paper is placed next. */
  clearWork(): void {
    this.#chip = undefined;
  }

  /** Whether a pointer holds the grip or a corner: the paper is the learner's till it lets go. */
  get held(): boolean {
    return this.#drag !== undefined || this.#corner !== undefined;
  }

  /** Whether the options are open: shut again as a new task from paper comes. */
  get opened(): boolean {
    return this.#open;
  }

  /** The crop's picture as read: its size and its grey pixels, or none if it could not be read. */
  get read(): Promise<Read> {
    return this.#read;
  }

  /**
   * A crop to lay as the tracing paper, or none. Its picture is read at once; `sized` hears when
   * the paper's size is known, and again as it changes: `grown` where its options alone were laid out
   * anew.
   */
  show(blob: Blob | undefined, sized: (grown: boolean) => void, keep = false): void {
    if (blob === this.#blob) return;
    this.#blob = blob;
    this.#sized = sized;
    // A step's next picture keeps the one shown till it is read: the paper, its panel and the
    // strokes on it stay in sight from step to step.
    const kept = keep && blob !== undefined && this.#ready;
    if (!kept) {
      this.#picture = LARGEST;
      this.#unit = 1;
      this.#resize();
      this.#ready = false;
      this.#release();
    }
    if (blob === undefined) {
      this.#read = Promise.resolve({ size: LARGEST, gray: null, unit: 1 });
      return;
    }
    if (this.#connected && !kept) this.#address();
    this.#read = readOf(blob).then((read) => {
      if (this.#blob === blob) {
        if (kept) {
          this.#release();
          if (this.#connected) this.#address();
        }
        this.#unit = read.unit;
        this.#pictured = blob;
        this.#readLetters();
        this.#across = undefined;
        this.#picture = read.size;
        this.#resize();
        this.#ready = true;
        sized(false);
      }
      return read;
    });
  }

  /** The labels of the grip, its tooltip, the sign and the bar, in the element's language. */
  label(labels: Labels, lang: string): void {
    this.#labels = labels;
    this.#lang = lang;
    write(this.grip, "aria-label", labels.moveTask);
    write(this.grip, "lang", lang);
    this.tip.textContent = labels.moveTask;
    write(this.tip, "lang", lang);
    for (const part of [this.bar, this.sign]) write(part, "lang", lang);
    write(this.bar, "aria-label", labels.scaleButtons);
    write(this.#group, "aria-label", labels.options);
    write(this.choices, "lang", lang);
    write(this.#reveal, "aria-label", labels.showOptions);
    this.#showVerdicts();
    for (const [button, words] of [
      [this.#smaller, labels.smaller],
      [this.#larger, labels.larger],
      [this.#fit, labels.fit],
      [this.#opaque, labels.opaque],
    ] as const) {
      const label = button.querySelector(".label");
      if (label !== null && label.textContent !== words) label.textContent = words;
    }
    this.#showScale();
    this.#showReading();
  }

  /**
   * The layer and the grip as the tracing paper now is: at `at`, shown or hidden, or not there at
   * all, and the grip where the sheet's view puts the paper's top edge on the stage.
   */
  place(
    state:
      | {
          readonly at: readonly [number, number];
          readonly hidden: boolean;
          readonly scale?: number;
          readonly opaque?: boolean;
        }
      | undefined,
    view: StageView,
  ): void {
    this.#at = state?.at ?? [0, 0];
    this.#k = view.k;
    this.#view = view;
    const scale = state?.scale ?? 1;
    if (scale !== this.#scale) {
      this.#scale = scale;
      this.#showScale();
    }
    const opaque = state?.opaque === true;
    this.layer.classList.toggle("opaque", opaque);
    write(this.#opaque, "aria-pressed", String(opaque));
    draw(this.#opaque, "opaque", opaque);
    const shown = state !== undefined && !state.hidden && this.#blob !== undefined && this.#ready;
    write(this.layer, "display", shown ? null : "none");
    if (this.grip.hidden === shown) this.grip.hidden = !shown;
    if (this.cover.hidden === shown) this.cover.hidden = !shown;
    // A step of a lesson shows no sign: the paper is the lesson's, not a task's.
    const signed = shown && this.#source !== "lesson";
    if (this.sign.hidden === signed) this.sign.hidden = !signed;
    const offered = shown && this.#options.length > 0;
    if (this.choices.hidden === offered) this.choices.hidden = !offered;
    if (offered) {
      // A window of another width shows the sheet at another size, and the chips are laid out by it.
      this.#laidAt = (view.fit ?? view.k) || 1;
      if (this.#layOptions()) this.#sized(true);
      if (this.#unasked && !this.#open) this.#openOptions(false);
    }
    const chosen = shown && this.#chosen;
    for (const part of [this.frame, this.bar]) if (part.hidden === chosen) part.hidden = !chosen;
    if (!shown) {
      this.#panelPlace = undefined;
      this.#showTip();
      return;
    }
    const [x, y] = this.#at;
    const width = this.#size.width * scale;
    const height = this.#size.height * scale;
    // The picture above, the edge round it and the options under it, and between the picture and
    // the options a widget's panel, which the ground leaves clear.
    const pictured = this.#picture.height * scale;
    const paneled = this.#panelHeight * scale;
    this.overlay.setAttribute("transform", `translate(${x} ${y}) scale(${scale})`);
    for (const [shape, top, tall] of [
      [this.#ground, y, this.#panelHeight > 0 ? pictured : height],
      [
        this.#groundBelow,
        y + pictured + paneled,
        this.#panelHeight > 0 ? height - pictured - paneled : 0,
      ],
      [this.#image, y, pictured],
      [this.#edge, y, height],
      [this.#framing, y, pictured],
    ] as const) {
      write(shape, "x", String(x));
      write(shape, "y", String(top));
      write(shape, "width", String(width));
      write(shape, "height", String(Math.max(tall, 0)));
    }
    const { k } = view;
    const box = {
      left: (x - view.vx) * k,
      top: (y - view.vy) * k,
      width: width * k,
      height: height * k,
    };
    if (offered) this.#placeChoices(box.left, box.top + (pictured + paneled) * k, k * scale);
    this.#panelPlace =
      this.#panelAt !== undefined
        ? Object.freeze({
            left: box.left,
            top: box.top + pictured * k,
            by: k * scale,
            width: this.#picture.width,
            top0: this.#picture.height,
          })
        : undefined;
    const left = box.left + box.width / 2 - GRIP.width / 2;
    const top = box.top - GRIP.over;
    this.grip.style.transform = `translate(${left}px, ${top}px)`;
    this.tip.style.setProperty("--tip-x", `${left + GRIP.width + 8}px`);
    this.tip.style.setProperty("--tip-y", `${top + GRIP.height / 2}px`);
    for (const [part, tall] of [
      [this.cover, pictured * k],
      [this.frame, box.height],
    ] as const) {
      part.style.transform = `translate(${box.left}px, ${box.top}px)`;
      part.style.width = `${box.width}px`;
      part.style.height = `${tall}px`;
    }
    this.sign.style.transform = `translate(${box.left}px, ${box.top - SIGN.over}px)`;
    this.#paperWidth = box.width;
    this.#fitSign();
    // Under the paper, above the consumer's bars at the bottom; with no room there, above the paper's
    // grip and sign; with none there either, kept within the stage: a paper as tall as the window
    // keeps its bar.
    const floor = Math.min(view.floor ?? view.height, view.height) - BAR.margin;
    const below = box.top + box.height + BAR.gap;
    const above = box.top - ABOVE - BAR.gap - BAR.height;
    const barY =
      below + BAR.height <= floor
        ? below
        : above >= BAR.margin
          ? above
          : Math.max(BAR.margin, Math.min(below, floor - BAR.height));
    this.bar.style.setProperty("--bar-x", `${box.left + box.width / 2}px`);
    this.bar.style.setProperty("--bar-y", `${barY}px`);
    // The paper's corners round with its scale, as the mockup's: 6 px at its own size, 12 at most.
    this.frame.style.setProperty("--round", `${Math.round(6 * Math.min(scale, 2))}px`);
    this.#box = { width: box.width, height: pictured * k };
    if (this.#shows === "text") this.#drawText();
    this.#showTip();
  }

  connect(): void {
    this.#connected = true;
    // A picture read off the page found no style to tell the letters by.
    if (this.#ready && !this.#lettered) {
      this.#readLetters();
      this.#resize();
    }
    if (this.#blob !== undefined && this.#url === undefined) this.#address();
  }

  /** The element left the page: the crop's address goes, and a drag or a tooltip with it. */
  disconnect(): void {
    this.#connected = false;
    cancelAnimationFrame(this.#sizing);
    this.#sizing = 0;
    this.#lines.disconnect();
    this.#drawn = "";
    this.#release();
    this.#drag = undefined;
    this.grip.classList.remove("dragging");
    this.#hovered = false;
    this.#focused = false;
    this.#corner = undefined;
    if (this.#wheel !== undefined) {
      clearTimeout(this.#wheel);
      this.#wheel = undefined;
      this.#moves.moved();
    }
    this.#showTip();
  }

  /**
   * The letters' size as the consumer set it: read once a picture, so that the paper's size and the
   * options' layout agree till the next.
   */
  #readLetters(): void {
    const letters = lettersOf(this.choices);
    this.#letters = letters ?? OPTIONS.font;
    this.#lettered = letters !== undefined;
  }

  /**
   * The paper's size: its picture's, a widget's panel under it, and its options' under that, in
   * their letters' size.
   */
  #resize(): void {
    const { width, height } = this.#picture;
    const panel = this.#panelAt?.(width) ?? 0;
    this.#panelHeight = Number.isFinite(panel) && panel > 0 ? panel : 0;
    this.#size =
      this.#band === 0 && this.#panelHeight === 0
        ? this.#picture
        : Object.freeze({ width, height: height + this.#panelHeight + this.#band * this.#font() });
  }

  /**
   * A widget's panel under the picture, as high as `heightAt` gives at the picture's width, both in
   * the paper's units, or none: the paper grows to hold it, which `sized` hears once the picture is
   * read, and again as another picture or another height comes.
   */
  setPanel(heightAt: ((width: number) => number) | undefined): void {
    this.#panelAt = heightAt;
    const before = this.#size;
    this.#resize();
    if (this.#ready && (this.#size.width !== before.width || this.#size.height !== before.height)) {
      this.#sized(false);
    }
  }

  /**
   * Where a widget's panel stands on the stage as the paper was last placed — its corner, CSS
   * pixels of the stage a unit of the paper, the paper's width in its units and the panel's top on
   * the paper —, or none while the paper is out of sight or holds no panel.
   */
  get panel(): PanelPlace | undefined {
    return this.#panelPlace;
  }

  /** The size of the options' letters on the paper, in its units. */
  #font(): number {
    return (this.#picture.width * this.#letters) / OPTIONS.across;
  }

  /**
   * The options as the browser laid them out at the paper's own size: how far they reach, in their
   * letters' size. A change of it changes the paper's size, which `sized` hears.
   */
  #measure(entries: readonly ResizeObserverEntry[]): void {
    const { width } = this.#picture;
    const height = entries.at(-1)?.borderBoxSize[0]?.blockSize ?? 0;
    // Out of sight, or not yet laid out by this picture: it keeps what it reached last.
    if (this.choices.hidden || this.#across !== width || !(height > 0)) return;
    const band = height / this.#font();
    if (Math.abs(band - this.#band) < 1e-3) return;
    this.#band = band;
    this.#resize();
    if (this.#ready) this.#sized(true);
  }

  /**
   * The options laid out for the paper's width and for the scale it came at, at once: a CSS pixel a
   * unit of the paper's own size, each chip no smaller than a finger takes on the paper as it came, at
   * the sheet's own zoom — a least size in the paper's units, the same whatever the learner zoomed or
   * scaled, so that the chips scale with the paper as its letters do. Where they would reach over what
   * the learner has written under the paper, as in a window made narrower, the chips are as much smaller
   * as leaves it in sight, down to what their words take. Whether the paper's size changed.
   */
  #layOptions(): boolean {
    if (this.#options.length === 0) return false;
    const { width } = this.#picture;
    const chip = LEAST_CHIP / (this.#laidAt * this.#came);
    if (this.#across === width && this.#chip === chip) return false;
    this.#across = width;
    this.#chip = chip;
    const { style, hidden } = this.choices;
    style.width = `${width}px`;
    style.fontSize = `${this.#font()}px`;
    this.choices.hidden = false;
    const head = this.writable.height;
    let band = this.#bandBy(chip);
    if (this.#moves.written(head, head + band) !== undefined) {
      const ends = head + band;
      // What begins over the least room they take is in the way of any.
      const ink = this.#moves.written(head + this.#bandBy(0), ends) ?? ends;
      for (let n = CHIP_STEPS; n >= 0; n--) {
        band = this.#bandBy((chip * n) / CHIP_STEPS);
        if (head + band + CHIP_CLEAR <= ink) break;
      }
    }
    this.choices.hidden = hidden;
    band /= this.#font();
    if (!(band > 0) || Math.abs(band - this.#band) < 1e-3) return false;
    this.#band = band;
    this.#resize();
    return true;
  }

  /** How high the options are laid out, in the paper's units, with chips no smaller than `chip` of them. */
  #bandBy(chip: number): number {
    // Up to the sixty-fourth of a pixel layout keeps, so that a chip is never a hair under it.
    this.choices.style.setProperty("--chip", `${Math.ceil(chip * 64) / 64}px`);
    // As laid out, before the scale on the screen; none off the page, where it is not laid out.
    return Number.parseFloat(getComputedStyle(this.choices).height);
  }

  /**
   * The options at their place on the stage, under the picture's `left` and `top`, scaled to the
   * screen by `by`, its pixels a unit of the paper's own size.
   */
  #placeChoices(left: number, top: number, by: number): void {
    this.choices.style.transform = `translate(${left}px, ${top}px) scale(${by})`;
    // The button no smaller than a finger takes on the screen: in the paper's units, larger as the
    // paper is shown smaller. It grows up and left from its corner, and lays out nothing else, so the
    // paper's size stays the same at every zoom.
    const least = `${LEAST_BUTTON / by}px`;
    if (this.choices.style.getPropertyValue("--least") !== least) {
      this.choices.style.setProperty("--least", least);
    }
  }

  /**
   * The options in place of their button, in the room the paper had for them: neither it nor the sheet
   * moves. The focus, if the button had it, goes to the option Tab comes to, which leaves it nowhere
   * else as the button goes; the option the keyboard, `keyed`, took it to comes into sight.
   */
  #openOptions(keyed: boolean): void {
    const focused = this.#reveal.matches(":focus");
    this.#open = true;
    this.choices.classList.add("open");
    this.#reveal.hidden = true;
    if (!focused) return;
    // With no scroll of the browser's: an option past the sheet's edge it would take to the middle,
    // and the statement away.
    for (const button of this.#group.children) {
      if ((button as HTMLElement).tabIndex === 0) {
        (button as HTMLElement).focus({ preventScroll: true });
      }
    }
    if (keyed) this.#moves.focused(true);
  }

  /**
   * Whether the option at `n` tells nothing on a press: judged, another correct, or the answers used
   * up.
   */
  #settled(n: number): boolean {
    return (
      (this.#verdicts[n] ?? null) !== null ||
      this.#verdicts.includes("correct") ||
      this.#tries?.state === "spent"
    );
  }

  /** Whether the option chosen waits for its verdict, which no other press may overtake. */
  #waiting(): boolean {
    return this.#checking && this.#picked !== undefined && !this.#settled(this.#picked);
  }

  /**
   * Each option as what it came to: its verdict, on the button and in its name, in the element's
   * language; on the group whether one is correct, which fades the rest; and on the option chosen
   * whether it waits for its verdict.
   */
  #showVerdicts(): void {
    const solved = this.#verdicts.includes("correct");
    write(this.#group, "data-solved", solved ? "" : null);
    const waiting = this.#waiting();
    const buttons = this.#group.children;
    for (let n = 0; n < buttons.length; n++) {
      const button = buttons[n] as Element;
      const verdict = this.#verdicts[n] ?? null;
      write(button, "data-verdict", verdict);
      write(button, "aria-disabled", this.#settled(n) ? "true" : null);
      write(button, "aria-busy", waiting && n === this.#picked ? "true" : null);
      const labels = this.#labels;
      const name =
        verdict === null || labels === undefined
          ? null
          : say(verdict === "correct" ? labels.optionCorrect : labels.optionNotYet, {
              option: this.#options[n] ?? "",
            });
      write(button, "aria-label", name);
    }
  }

  /** The arrow keys, Home and End move the focus among the options, choosing none. */
  #arrow(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const buttons = [...this.#group.children] as HTMLElement[];
    const at = buttons.indexOf(event.target as HTMLElement);
    if (at < 0) return;
    const to = arrowedTo(event.key, buttons.length, at, "both");
    if (to === undefined) return;
    event.preventDefault();
    // The element itself brings it into sight: the browser does not know of the consumer's bars.
    buttons[to]?.focus({ preventScroll: true });
    this.#moves.focused(false);
  }

  /** The one option Tab comes to: the last focused, or the one chosen. */
  #stopAt(option: number): void {
    const buttons = this.#group.children;
    for (let n = 0; n < buttons.length; n++) {
      (buttons[n] as HTMLElement).tabIndex = n === option ? 0 : -1;
    }
  }

  #address(): void {
    if (this.#blob === undefined) return;
    this.#url = URL.createObjectURL(this.#blob);
    this.#image.setAttribute("href", this.#url);
  }

  #release(): void {
    if (this.#url !== undefined) URL.revokeObjectURL(this.#url);
    this.#url = undefined;
    this.#image.removeAttribute("href");
  }

  #down(event: PointerEvent): void {
    if (event.button !== 0 || this.#drag !== undefined) return;
    event.preventDefault();
    this.#choose(true);
    try {
      this.grip.setPointerCapture(event.pointerId);
    } catch {
      // An event a script made, which no pointer backs: the drag goes on by its moves all the same.
    }
    this.#drag = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      at: this.#at,
      k: this.#k,
    };
    this.grip.classList.add("dragging");
    this.#dismissed = true;
    this.#showTip();
  }

  #move(event: PointerEvent): void {
    const drag = this.#drag;
    if (drag === undefined || event.pointerId !== drag.pointerId) return;
    this.#at = this.#moves.move(
      this.gripOnStage(
        [
          drag.at[0] + (event.clientX - drag.x) / drag.k,
          drag.at[1] + (event.clientY - drag.y) / drag.k,
        ],
        this.#scale,
        { at: drag.at, scale: this.#scale },
      ),
    );
  }

  /**
   * The place nearest `at` where the grip of the paper at `scale` lies wholly on the stage, as the
   * sheet's view now puts it: the grip is the one way to move the paper, and one past the stage's
   * edge is out of reach. A move or a scale from a paper whose grip lies past the edge already,
   * `from`, takes it no further out, and does not leap it in; with no `from`, as Fit's, it comes in.
   */
  gripOnStage(
    at: readonly [number, number],
    scale: number,
    from?: { readonly at: readonly [number, number]; readonly scale: number },
  ): readonly [number, number] {
    const view = this.#view;
    if (view === undefined) return at;
    const { k } = view;
    const half = this.#size.width * scale * 0.5;
    const left = view.vx + GRIP.width / 2 / k;
    const top = view.vy + GRIP.over / k;
    const centre = within(
      at[0] + half,
      left,
      view.vx + (view.width - GRIP.width / 2) / k,
      from === undefined ? left : from.at[0] + this.#size.width * from.scale * 0.5,
    );
    const y = within(
      at[1],
      top,
      view.vy + (view.height - GRIP.height + GRIP.over) / k,
      from === undefined ? top : from.at[1],
    );
    return [centre - half, y];
  }

  #up(event: PointerEvent): void {
    const drag = this.#drag;
    if (drag === undefined || event.pointerId !== drag.pointerId) return;
    if (event.type === "pointerup") this.#move(event);
    this.#drag = undefined;
    this.grip.classList.remove("dragging");
    this.#moves.moved();
  }

  /** The arrow keys move the paper a step, and with Shift a leap; no other key is the grip's. */
  #key(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const by = event.shiftKey ? TRACING.leap : TRACING.step;
    const [x, y] = this.#at;
    let to: readonly [number, number];
    if (event.key === "ArrowLeft") to = [x - by, y];
    else if (event.key === "ArrowRight") to = [x + by, y];
    else if (event.key === "ArrowUp") to = [x, y - by];
    else if (event.key === "ArrowDown") to = [x, y + by];
    else return;
    event.preventDefault();
    // Where it lies now, not at the next frame's place(): keys pressed within one frame add up.
    this.#at = this.#moves.move(
      this.gripOnStage(to, this.#scale, { at: this.#at, scale: this.#scale }),
    );
    this.#moves.moved();
  }

  /** The paper chosen, or let go: its frame, corners and bar come or go with the next place. */
  #choose(chosen: boolean): void {
    if (this.#chosen === chosen) return;
    this.#chosen = chosen;
    const shown = chosen && !this.grip.hidden;
    for (const part of [this.frame, this.bar]) if (part.hidden === shown) part.hidden = !shown;
  }

  /** A scale about the paper's centre, kept to the rule; over at once unless the wheel goes on. */
  #zoomTo(scale: number, over = true): void {
    const to = scaleOf(scale);
    const from = this.#scale;
    if (to !== from) {
      const { width, height } = this.#size;
      const [x, y] = this.#at;
      // Where it lies now, not at the next frame's place(): presses within one frame add up.
      const about: readonly [number, number] = [
        x + (width * (from - to)) / 2,
        y + (height * (from - to)) / 2,
      ];
      this.#resized(
        this.#moves.resize(this.gripOnStage(about, to, { at: this.#at, scale: from }), to),
      );
    }
    if (over) this.#moves.moved();
  }

  #zoomBy(factor: number, over = true): void {
    this.#zoomTo(this.#scale * factor, over);
  }

  /** A corner's press: the paper scales from the corner across as the pointer goes. */
  #cornerDown(event: PointerEvent, corner: Corner): void {
    if (event.button !== 0 || this.#corner !== undefined) return;
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    try {
      if (handle instanceof Element) handle.setPointerCapture(event.pointerId);
    } catch {
      // An event a script made, which no pointer backs: the drag goes on by its moves all the same.
    }
    this.#corner = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      at: this.#at,
      scale: this.#scale,
      k: this.#k,
      corner,
    };
  }

  /**
   * The scale a corner's drag gives, as the mockup's: the larger of the pointer's two moves
   * outward, each over the paper's own size on the screen, added to the scale it began at; the
   * corner across stays where it was.
   */
  #cornerMove(event: PointerEvent): void {
    const drag = this.#corner;
    if (drag === undefined || event.pointerId !== drag.pointerId) return;
    const across = drag.corner.endsWith("r") ? 1 : -1;
    const down = drag.corner.startsWith("b") ? 1 : -1;
    const { width, height } = this.#size;
    const grown = Math.max(
      (across * (event.clientX - drag.x)) / (width * drag.k),
      (down * (event.clientY - drag.y)) / (height * drag.k),
    );
    const scale = scaleOf(drag.scale + grown);
    const [x, y] = drag.at;
    // The corner across stays, unless the grip would go past the stage's edge: then the paper does.
    const from: readonly [number, number] = [
      across < 0 ? x + width * (drag.scale - scale) : x,
      down < 0 ? y + height * (drag.scale - scale) : y,
    ];
    this.#resized(
      this.#moves.resize(this.gripOnStage(from, scale, { at: drag.at, scale: drag.scale }), scale),
    );
  }

  #resized(placed: Placed): void {
    this.#at = placed.at;
    if (placed.scale === this.#scale) return;
    this.#scale = placed.scale;
    this.#showScale();
  }

  #cornerUp(event: PointerEvent): void {
    const drag = this.#corner;
    if (drag === undefined || event.pointerId !== drag.pointerId) return;
    if (event.type === "pointerup") this.#cornerMove(event);
    this.#corner = undefined;
    this.#moves.moved();
  }

  /** The percentage, in the element's language, and the name of the button that sets it back. */
  #showScale(): void {
    const percent = percentText(this.#lang, this.#scale);
    if (this.#percent.textContent !== percent) this.#percent.textContent = percent;
    if (this.#labels !== undefined) {
      write(this.#percent, "aria-label", say(this.#labels.scaleReset, { percent }));
    }
  }

  /**
   * "Recognise" offers the reading, waits for it, and gives the photo back once the statements
   * show; statements that came show again with no new reading.
   */
  #pressMode(): void {
    const reading = this.#reading;
    if (reading === undefined || reading.state === "busy") return;
    if (reading.state === "done") {
      this.#shows = this.#shows === "text" ? "photo" : "text";
      this.#drawn = "";
      this.#showReading();
      return;
    }
    this.#asked = true;
    this.#moves.read();
  }

  /** The bar's last button, the sign and the cover, by the reading and what the paper shows. */
  #showReading(): void {
    const labels = this.#labels;
    const module = this.#source !== "photo";
    const reading = module ? undefined : this.#reading;
    this.#mode.hidden = reading === undefined;
    const busy = reading?.state === "busy";
    const text = this.#shows === "text";
    this.#mode.classList.toggle("busy", busy);
    this.#mode.classList.toggle("back", text);
    if (busy) this.#mode.setAttribute("aria-disabled", "true");
    else this.#mode.removeAttribute("aria-disabled");
    draw(this.#mode, text ? "original" : "recognise", false);
    write(this.#image, "display", text ? "none" : null);
    this.#text.hidden = !text;
    this.#sizer.hidden = !text;
    this.#scan.hidden = !busy;
    if (text) this.#drawText();
    const shows = module ? "module" : busy ? "busy" : text ? "text" : "photo";
    if (this.sign.dataset.shows !== shows) {
      this.sign.dataset.shows = shows;
      this.sign.firstElementChild?.replaceWith(signOf(shows));
    }
    if (labels === undefined) return;
    const words = busy ? labels.recognising : text ? labels.original : labels.recognise;
    const label = this.#mode.querySelector(".label");
    if (label !== null && label.textContent !== words) label.textContent = words;
    const sign = module
      ? labels.moduleShown
      : busy
        ? labels.recognising
        : text
          ? labels.readingShown
          : labels.photoShown;
    if (this.#signWords.textContent !== sign) this.#signWords.textContent = sign;
  }

  /**
   * The statements in place of the crop, each wrapped within the paper, "□" a dashed box and a fraction built up
   * (./notation.ts): their letters as large as the paper's height shares out among them, and
   * smaller where, wrapped, they would not fit.
   */
  #drawText(): void {
    const { width, height } = this.#box;
    const reading = this.#reading;
    const statements = reading?.state === "done" ? reading.statements : [];
    const key = JSON.stringify([statements, Math.round(width), Math.round(height)]);
    if (key === this.#drawn) return;
    this.#drawn = key;
    this.#text.replaceChildren(
      ...statements.map((statement) => {
        const line = document.createElement("div");
        line.className = "line";
        line.append(...lineOf(statement));
        return line;
      }),
    );
    const count = Math.max(1, statements.length);
    this.#full = Math.min(height / (count * 1.5), height * 0.55);
    this.#text.style.fontSize = `${this.#full}px`;
    this.#sizer.style.fontSize = `${this.#full}px`;
    this.#sizer.replaceChildren(...[...this.#text.children].map((line) => line.cloneNode(true)));
    cancelAnimationFrame(this.#sizing);
    this.#sizing = 0;
    this.#lines.disconnect();
    for (const line of this.#sizer.children) this.#lines.observe(line);
    this.#fitText();
  }

  /**
   * The statements' letters at the largest size at which they fit the paper, up to its full size:
   * each statement wraps at its spaces within the paper's width, and together they stand within its
   * height; a piece that cannot wrap, as a long formula without a space or a fraction, makes it
   * smaller still. The size is searched on the copy out of sight, which goes back to the size it had,
   * and the shown statements take it once: the observer of the copy's lines, which calls this
   * again, sees no change of its own making, and at the next frame the copy at the size fitted. The
   * same layout gives the same size, and a size within half a percent stays.
   */
  #fitText(): void {
    const { height } = this.#box;
    const lines = [...this.#sizer.children] as HTMLElement[];
    const first = lines[0];
    const last = lines.at(-1);
    if (first === undefined || last === undefined) return;
    const fits = (size: number): boolean | undefined => {
      this.#sizer.style.fontSize = `${size}px`;
      // The lines as laid out, not the box's scroll: centred, they spill over both its edges.
      const tall = last.offsetTop + last.offsetHeight - first.offsetTop;
      // Not laid out: hidden, or out of the page. The observer calls again once they are.
      if (tall === 0 || first.clientWidth === 0) return undefined;
      return (
        tall <= height * 0.92 && lines.every((line) => line.scrollWidth <= line.clientWidth + 1)
      );
    };
    const was = this.#sizer.style.fontSize;
    const full = fits(this.#full);
    if (full === undefined) {
      this.#sizer.style.fontSize = was;
      return;
    }
    let best = this.#full;
    if (!full) {
      // The largest size that fits, to a twentieth of a pixel; at the least the smallest.
      let low = SMALLEST;
      let high = this.#full;
      while (high - low > 0.05) {
        const middle = (low + high) / 2;
        if (fits(middle)) low = middle;
        else high = middle;
      }
      best = low;
    }
    this.#sizer.style.fontSize = was;
    cancelAnimationFrame(this.#sizing);
    this.#sizing = 0;
    const fitted = `${best}px`;
    if (was !== fitted) {
      this.#sizing = requestAnimationFrame(() => {
        this.#sizing = 0;
        this.#sizer.style.fontSize = fitted;
      });
    }
    const size = Number.parseFloat(this.#text.style.fontSize) || 0;
    if (Math.abs(size - best) > best * 0.005) this.#text.style.fontSize = `${best}px`;
  }

  /** The tooltip on hover or the keyboard's focus, unless Escape or a drag dismissed it. */
  #showTip(): void {
    const wanted = !this.grip.hidden && (this.#hovered || this.#focused) && !this.#dismissed;
    if (this.tip.hidden === !wanted) return;
    this.tip.hidden = !wanted;
    if (wanted) document.addEventListener("keydown", this.#escape, true);
    else document.removeEventListener("keydown", this.#escape, true);
  }
}

/**
 * The statement's letters as the consumer sets them on the element, in 400ths of the paper's width:
 * a number above 0, without units, or none.
 */
function lettersOf(part: Element): number | undefined {
  const letters = Number(getComputedStyle(part).getPropertyValue(OPTIONS.letters).trim());
  return Number.isFinite(letters) && letters > 0 ? letters : undefined;
}

/**
 * The crop's picture, read: decoded by the browser, its size on the sheet by its proportions, and
 * its pixels drawn once at its own size and read back as grey. A picture the browser cannot decode
 * has the largest size and no pixels, and says so in the console.
 */
async function readOf(blob: Blob): Promise<Read> {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const { naturalWidth: width, naturalHeight: height } = image;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    const size = sizeOf(width, height);
    const unit = width > 0 ? size.width / width : 1;
    if (context === null) return { size, gray: null, unit };
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, width, height);
    // The canvas's memory goes at once, not at a collection: WebKit caps what all canvases hold.
    canvas.width = 0;
    canvas.height = 0;
    return { size, gray: grayOf(data, width, height), unit };
  } catch (error) {
    console.warn("<novatrail-canvas> could not read the task's crop:", error);
    return { size: LARGEST, gray: null, unit: 1 };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * The sign's mark of what the paper shows: the photo's, the reading's wait, the AI's reading, or a
 * module's text.
 */
function signOf(shows: "busy" | "text" | "photo" | "module"): Element {
  if (shows === "busy") {
    const spinner = document.createElement("span");
    spinner.className = "spinner";
    return spinner;
  }
  return iconOf(
    ROW[shows === "module" ? "module" : shows === "text" ? "recognise" : "original"].outline,
  );
}

/** An icon of the set, which says nothing to a screen reader. */
function iconOf(name: IconName): SVGSVGElement {
  const { viewBox, paths } = ICONS[name];
  const icon = document.createElementNS(SVG, "svg");
  icon.setAttribute("viewBox", viewBox);
  icon.setAttribute("aria-hidden", "true");
  for (const d of paths) {
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", d);
    icon.append(path);
  }
  return icon;
}

/**
 * `value` kept from `low` to `high`, widened to take `was` where it lay beyond them; `low` where
 * the two cross, as on a stage too small for the grip.
 */
function within(value: number, low: number, high: number, was: number): number {
  return Math.max(Math.min(low, was), Math.min(value, Math.max(high, was)));
}
