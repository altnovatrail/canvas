// The open view of a task of the module format 0.7. What a consumer gives is of spec's
// type, from its npm package at the version of the spec/ submodule, with one field
// of the element's own, `canvas.tools`, until the format has one. The element checks a task as
// the schema does, every object closed: a field the open view has not — an old name, a closed field
// — is a TypeError. What the check gives is the element's own shape of the same task, its
// canvas kinds apart, which the rest of the element reads.

import type { Tool } from "@altnovatrail/spec/canvas";
import type * as open from "@altnovatrail/spec/formatv0/open";
import { closed, listOf, sameItems, shown, text, whole } from "./fields.js";
import {
  DEFAULT_GRID,
  GRID_KINDS,
  GRID_STEP,
  GRID_STEP_MAX,
  GRID_STEP_MIN,
  type Grid,
  type GridKind,
} from "./grid.js";
import { type Page, pageOf, samePage } from "./page.js";
import { isJson } from "./widgetschema.js";

/** The canvas kinds of the module format: the handwriting sheet and the workbook. */
export const SHEET_KIND = "handwriting_sheet";
export const WORKBOOK_KIND = "workbook";

/**
 * What a press of the primary button does on the sheet: the pen writes, the eraser erases,
 * the hand moves the sheet. A pen's eraser erases whatever the tool, if the task allows the
 * eraser. spec's type.
 */
export type { Tool };

/**
 * The tools of the module format a task allows, in the order their buttons stand: the pen, the
 * eraser. Select and the hand are no tools of the format: every sheet the learner writes on has
 * them.
 */
export const TOOLS: readonly Tool[] = Object.freeze(["pen", "eraser"]);

/** The tool that moves the sheet and writes nothing. */
export const HAND: Tool = "hand";

/** The tool that takes strokes within a lasso or a rectangle, to move, copy or delete them. */
export const SELECT: Tool = "select";

export function isTool(value: unknown): value is Tool {
  return value === HAND || value === SELECT || (TOOLS as readonly unknown[]).includes(value);
}

/** A paragraph of a task's statement, or a piece of text of a workbook's line. */
export interface TextPart {
  readonly text: string;
}

/** A picture of a task's statement. */
export interface PicturePart {
  /** Its path from the module's media/, which the consumer's `media` takes to give its file. */
  readonly picture: string;
  /**
   * What the picture shows, in words: a screen reader reads it, and it stands in the picture's
   * place until the picture comes, or if it never does. Empty for a picture that only decorates.
   */
  readonly alt: string;
  /** The picture's size in whole CSS pixels, which it keeps narrower when the statement is. */
  readonly width: number;
  readonly height: number;
}

/** A part of a task's statement: a paragraph, or a picture. */
export type StatementPart = TextPart | PicturePart;

/** A rectangle of the handwriting sheet, in its units from the top left corner. */
export interface Zone {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/**
 * An answer slot of an item on a handwriting sheet: anywhere on the sheet, the whole sheet, a zone
 * of it, a choice of options, or, in a task on a widget, the widget's state.
 */
export type AnswerSlot =
  | { readonly binding: "anywhere" | "sheet" | "widget" }
  | { readonly binding: "zone"; readonly zone: Zone }
  | { readonly binding: "choice"; readonly options: readonly string[] };

/**
 * The widget a task stands on: its kind, the major version of the kind's scene schema and the
 * task's scene, any JSON by that schema. The consumer hosts it through the element's `widget`; the
 * element checks the task's and draws nothing of it.
 */
export interface TaskWidget {
  readonly kind: string;
  readonly scene_schema: number;
  readonly scene: unknown;
}

/** An item of a handwriting sheet: its answer slots, and what it asks, "a)". */
export interface SheetItem {
  readonly text?: string;
  readonly answer_slots: readonly AnswerSlot[];
}

/** A piece of a workbook's line: a piece of text, or a box, an answer slot. */
export type LinePart = TextPart | { readonly binding: "box" };

/** An item of a workbook: a line of text and boxes, as in 7 × [ ] = 56. */
export interface WorkbookItem {
  readonly line: readonly LinePart[];
}

/** The canvas of a handwriting sheet: its grid, and the tools the task allows. */
export interface SheetCanvas {
  readonly kind: typeof SHEET_KIND;
  /** Squares unless given. */
  readonly grid?: GridKind;
  /** The grid's step in sheet units, a whole number from 20 to 500: 50 unless given. */
  readonly grid_step?: number;
  /**
   * The tools the task allows, the element's own field until the format has one: the canvas
   * takes "pen" and "eraser", and passes over the names it does not know — a ruler, a calculator —
   * which are app's to show or come with new versions of the canvas. The pen and the eraser unless
   * given; a list without the pen is a TypeError, for the canvas writes with it.
   */
  readonly tools?: readonly string[];
}

/** The canvas of a workbook, which lays out its lines itself, and the tools the task allows. */
export interface WorkbookCanvas {
  readonly kind: typeof WORKBOOK_KIND;
  readonly tools?: readonly string[];
}

/**
 * The canvas of a task as a consumer gives it: spec's, and the tools the task allows, the
 * element's own field until the format has one.
 */
export interface Canvas extends open.Canvas {
  readonly tools?: readonly string[];
}

/**
 * The open view of a task as a consumer gives it, what the learner's app receives: spec's type,
 * its canvas with the element's own tools. A type gives the shape and nothing more: the
 * element checks the value itself.
 */
export interface Task extends open.Task {
  readonly canvas: Canvas;
}

/** What a task of either canvas kind has, as the element checked it. */
interface CheckedFields {
  /** The task's local ID. */
  readonly id: string;
  /** What the learner reads, in the module's explanation language, which the manifest names. */
  readonly statement: readonly StatementPart[];
  /**
   * What the statement gives, short texts all different, and what the task asks to find: the chips
   * the learner ticks at a solving step, which app shows, not the element.
   */
  readonly givens?: readonly string[];
  readonly unknown?: string;
}

/** A task on a handwriting sheet, as the element checked it. */
export interface SheetTask extends CheckedFields {
  readonly canvas: SheetCanvas;
  /** The widget the task stands on, of a task on a widget alone. */
  readonly widget?: TaskWidget;
  readonly items: readonly SheetItem[];
}

/** A task on a workbook, as the element checked it: a line for each item. */
export interface WorkbookTask extends CheckedFields {
  readonly canvas: WorkbookCanvas;
  readonly items: readonly WorkbookItem[];
}

/**
 * A task as the element checked it, of either canvas kind: its ID, its statement, what the
 * statement gives and asks, its canvas and its items — no key, solution or trap, nor its skills,
 * band, difficulty and age categories, nor the task template it may be an instance of. It is a Task
 * too, which task.check.ts holds to.
 */
export type CheckedTask = SheetTask | WorkbookTask;

/**
 * What the sheet makes of a task: the grid on the sheet, the statement above it and the tools it
 * allows, in the order of `TOOLS`.
 */
export interface SheetTemplate {
  readonly grid: Grid;
  readonly statement: readonly StatementPart[];
  readonly tools: readonly Tool[];
}

/**
 * What the workbook makes of a task: the layout of its lines on the page, the statement above
 * it and the tools it allows.
 */
export interface WorkbookTemplate {
  readonly page: Page;
  readonly statement: readonly StatementPart[];
  readonly tools: readonly Tool[];
}

/** What the canvas makes of a task, of either kind: a workbook's has its page. */
export type Template = SheetTemplate | WorkbookTemplate;

/** The template of a sheet without a task: squares of 50 units, no statement, both tools. */
export const NO_TASK: SheetTemplate = Object.freeze({
  grid: DEFAULT_GRID,
  statement: Object.freeze([]),
  tools: TOOLS,
});

/** The fields of a task's open view: the rest of a task is closed. */
const OPEN = ["id", "statement", "givens", "unknown", "canvas", "widget", "items"];

/** The most items a task has: the column of a workbook's numbers holds two digits. */
const ITEMS_MAX = 99;

/**
 * A task's open view, checked as the format's schema checks it, and a copy of it with the fields
 * the schema names: the element reads each field once, and what it shows is what it checked. What
 * the schema refuses is a TypeError that names the field by its path, a field the open view has not
 * among it. A field is left out by `undefined` alone: `null` is a value, and a wrong one.
 */
export function taskOf(value: unknown): CheckedTask {
  const task = closed(value, "task", OPEN, "a task's open view");
  const id = idOf(task.id, "task.id");
  const statement = listOf(task.statement, "task.statement", 1, "parts", partOf);
  const canvas = canvasOf(task.canvas, "task.canvas");
  const widget = task.widget === undefined ? undefined : widgetOf(task.widget, "task.widget");
  if (canvas.kind === WORKBOOK_KIND) {
    if (widget !== undefined) {
      throw new TypeError(
        `task.canvas.kind: "${SHEET_KIND}", for a task on a widget stands on a handwriting sheet, not "${WORKBOOK_KIND}"`,
      );
    }
    const items = itemsOf(task.items, workbookItemOf);
    return { id, statement, ...askedOf(task), canvas, items };
  }
  const items = sheetItemsOf(task.items, widget !== undefined);
  return { id, statement, ...askedOf(task), canvas, ...(widget && { widget }), items };
}

/** A task's items, one at least and ITEMS_MAX at most, each read by `each`. */
function itemsOf<T>(value: unknown, each: (item: unknown, path: string) => T): T[] {
  const items = listOf(value, "task.items", 1, "items", each);
  if (items.length > ITEMS_MAX) {
    throw new TypeError(`task.items: ${ITEMS_MAX} items at most, not ${items.length}`);
  }
  return items;
}

/** The widget of a task on a widget: its kind, the major version of its scene schema, its scene. */
function widgetOf(value: unknown, path: string): TaskWidget {
  const widget = closed(value, path, ["kind", "scene_schema", "scene"], "a task's widget");
  const { kind, scene } = widget;
  if (typeof kind !== "string" || !WIDGET_NAME.test(kind)) {
    throw new TypeError(
      `${path}.kind: a widget kind's name in snake_case from a letter, at most 64 characters, not ${shown(kind)}`,
    );
  }
  const scene_schema = whole(widget.scene_schema, `${path}.scene_schema`, 0, 9999);
  // JSON as the widget protocol takes it, 64 levels deep at most: a deeper scene never reaches the
  // widget. A copy, so that the consumer's object changed later is not what the element checked.
  if (scene === undefined || !isJson(scene)) {
    throw new TypeError(`${path}.scene: the task's scene, a JSON value, not ${shown(scene)}`);
  }
  return { kind, scene_schema, scene: JSON.parse(JSON.stringify(scene)) };
}

/** A widget kind's name, as the widget protocol names it (widget_name). */
const WIDGET_NAME = /^[a-z][a-z0-9_]{0,63}$/;

/**
 * What the statement gives and what the task asks to find, as the task has them: the element checks
 * them and shows neither, for the chips are app's to show.
 */
function askedOf({
  givens,
  unknown,
}: Record<string, unknown>): Pick<CheckedFields, "givens" | "unknown"> {
  return {
    ...(givens === undefined
      ? {}
      : { givens: textsOf(givens, "task.givens", 1, "givens", "a given") }),
    ...(unknown === undefined
      ? {}
      : { unknown: text(unknown, "task.unknown", "what the task asks to find") }),
  };
}

/** Whether a task is on a handwriting sheet. */
export function isSheet(task: CheckedTask): task is SheetTask {
  return task.canvas.kind === SHEET_KIND;
}

/**
 * Whether a task's one answer slot is anywhere on the sheet or the whole sheet, which the strokes
 * on the sheet fill: not a sheet of choices, whose options app marks, nor a workbook.
 */
export function wholeSheet(task: CheckedTask | undefined): boolean {
  return (
    task !== undefined &&
    isSheet(task) &&
    task.items.some(({ answer_slots }) => answer_slots.some(isWhole))
  );
}

/** Whether an answer slot is anywhere on the sheet or the whole sheet: its task's only one. */
function isWhole({ binding }: AnswerSlot): boolean {
  return binding === "anywhere" || binding === "sheet";
}

/**
 * The template of a task `taskOf` gave, or of no task for `undefined`. A workbook's lines are laid
 * out on its page, and a task whose lines do not fit is a TypeError at the first item that does
 * not.
 * A zone on the sheet is a TypeError until an epic of its own; a choice the sheet passes
 * over, and an item's text too: app shows them.
 */
export function templateOf(task: CheckedTask | undefined): Template {
  if (task === undefined) return NO_TASK;
  if (!isSheet(task)) {
    return { page: pageOf(task.items), statement: task.statement, tools: allowedOf(task.canvas) };
  }
  for (const [i, item] of task.items.entries()) {
    for (const [j, slot] of item.answer_slots.entries()) {
      if (slot.binding === "zone") {
        throw new TypeError(
          `task.items[${i}].answer_slots[${j}].binding: the handwriting sheet takes no "zone" yet, only "anywhere", "sheet", "choice" and "widget"`,
        );
      }
    }
  }
  return {
    grid: gridFrom(task.canvas),
    statement: task.statement,
    tools: allowedOf(task.canvas),
  };
}

/** Whether a template is a workbook's. */
export function isWorkbook(template: Template): template is WorkbookTemplate {
  return "page" in template;
}

/** The tools a task allows, of those the canvas has, in the order of TOOLS. */
function allowedOf({ tools }: SheetCanvas | WorkbookCanvas): readonly Tool[] {
  return tools === undefined ? TOOLS : TOOLS.filter((tool) => tools.includes(tool));
}

/** Whether two templates show the same: the same layer, the same statement, the same tools. */
export function sameTemplate(a: Template, b: Template): boolean {
  return sameLayer(a, b) && sameStatement(a, b) && sameTools(a, b);
}

/** Whether two templates allow the same tools. */
export function sameTools(a: Template, b: Template): boolean {
  return a.tools.length === b.tools.length && a.tools.every((tool, i) => tool === b.tools[i]);
}

/**
 * Whether two templates draw the same on the layer of the template: the same grid on a sheet, the
 * same lines on a workbook's page.
 */
export function sameLayer(a: Template, b: Template): boolean {
  if (isWorkbook(a) || isWorkbook(b)) {
    return isWorkbook(a) && isWorkbook(b) && samePage(a.page, b.page);
  }
  return a.grid.kind === b.grid.kind && a.grid.step === b.grid.step;
}

/** Whether two templates show the same statement. */
export function sameStatement(a: Template, b: Template): boolean {
  return sameItems(a.statement, b.statement, samePart);
}

/** The names of Windows devices, which no ID or file of a module has (common.schema.json). */
const DEVICES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/;

/** The file formats of a picture, by their extensions: PNG, JPEG and WebP. */
const PICTURES = ["png", "jpg", "webp"];

/**
 * Whether a name is in kebab-case from a letter, as a module's names are: counting-gaps. The name
 * is split at its hyphens rather than matched by a pattern of nested repeats: the check is linear.
 */
function kebab(name: string): boolean {
  const [first = "", ...rest] = name.split("-");
  return /^[a-z][a-z0-9]*$/.test(first) && rest.every((word) => /^[a-z0-9]+$/.test(word));
}

/** The task's local ID: kebab-case, at most 64 characters, no Windows device (local_id). */
function idOf(value: unknown, path: string): string {
  if (typeof value !== "string" || value.length > 64 || !kebab(value) || DEVICES.test(value)) {
    throw new TypeError(
      `${path}: the task's local ID, in kebab-case from a letter, at most 64 characters, no name of a Windows device, not ${shown(value)}`,
    );
  }
  return value;
}

/** A part of a statement — a task's or a worked example's: a paragraph, or a picture. */
export function partOf(value: unknown, path: string): StatementPart {
  return textOrPictureOf(value, path, "the statement");
}

/**
 * A part of a text the learner reads, `of` naming the text: a paragraph, or a picture with what it
 * shows and the size it is shown at — of a task's statement, a worked example's, or its demo.
 */
export function textOrPictureOf(value: unknown, path: string, of: string): StatementPart {
  const part = closed(value, path, ["text", "picture", "alt", "width", "height"], "a part");
  if (part.picture === undefined) {
    closed(part, path, ["text"], `a paragraph of ${of}`);
    return { text: text(part.text, `${path}.text`, "a paragraph") };
  }
  closed(part, path, ["picture", "alt", "width", "height"], `a picture of ${of}`);
  const picture = pictureOf(part.picture, `${path}.picture`);
  const alt = altOf(part.alt, `${path}.alt`);
  const width = whole(part.width, `${path}.width`, 1);
  return { picture, alt, width, height: whole(part.height, `${path}.height`, 1) };
}

/** What a picture shows, in words, which a screen reader reads: "" for one that only decorates. */
export function altOf(value: unknown, path: string): string {
  if (typeof value !== "string") {
    throw new TypeError(
      `${path}: what the picture shows, in words, or "" for a picture that only decorates, not ${shown(value)}`,
    );
  }
  return value;
}

/**
 * A picture's path from the module's media/: names in kebab-case, none a Windows device, joined by
 * /, and the extension of a PNG, JPEG or WebP file, at most 128 characters (picture_path).
 */
export function pictureOf(value: unknown, path: string): string {
  if (typeof value === "string" && value.length <= 128) {
    const names = value.split("/");
    const file = names.pop() ?? "";
    const dot = file.lastIndexOf(".");
    names.push(file.slice(0, dot));
    if (
      dot > 0 &&
      PICTURES.includes(file.slice(dot + 1)) &&
      names.every((name) => kebab(name) && !DEVICES.test(name))
    ) {
      return value;
    }
  }
  throw new TypeError(
    `${path}: a picture's path from media/, in kebab-case, of a .png, .jpg or .webp file, not ${shown(value)}`,
  );
}

/** The canvas of a task: its kind, and the fields of that kind. */
function canvasOf(value: unknown, path: string): SheetCanvas | WorkbookCanvas {
  const canvas = closed(value, path, ["kind", "grid", "grid_step", "tools"], "a task's canvas");
  if (canvas.kind === WORKBOOK_KIND) {
    closed(canvas, path, ["kind", "tools"], "a workbook's canvas");
    if (canvas.tools === undefined) return { kind: WORKBOOK_KIND };
    return { kind: WORKBOOK_KIND, tools: toolsOf(canvas.tools, `${path}.tools`) };
  }
  if (canvas.kind !== SHEET_KIND) {
    throw new TypeError(
      `${path}.kind: "${SHEET_KIND}" or "${WORKBOOK_KIND}", not ${shown(canvas.kind)}`,
    );
  }
  const sheet: { -readonly [K in keyof SheetCanvas]: SheetCanvas[K] } = {
    kind: SHEET_KIND,
    ...gridOf(canvas, path),
  };
  if (canvas.tools !== undefined) sheet.tools = toolsOf(canvas.tools, `${path}.tools`);
  return sheet;
}

/** The grid a handwriting sheet's canvas draws, the defaults filled in: squares of 50 units. */
export function gridFrom({
  grid = DEFAULT_GRID.kind,
  grid_step = GRID_STEP,
}: Pick<SheetCanvas, "grid" | "grid_step">): Grid {
  return { kind: grid, step: grid_step };
}

/** A handwriting sheet's grid as its canvas gives it: its kind and its step, each if given. */
export function gridOf(
  canvas: Record<string, unknown>,
  path: string,
): Pick<SheetCanvas, "grid" | "grid_step"> {
  const grid: { -readonly [K in "grid" | "grid_step"]?: SheetCanvas[K] } = {};
  if (canvas.grid !== undefined) {
    if (!GRID_KINDS.includes(canvas.grid as GridKind)) {
      throw new TypeError(`${path}.grid: "squares", "lines" or "dots", not ${shown(canvas.grid)}`);
    }
    grid.grid = canvas.grid as GridKind;
  }
  if (canvas.grid_step !== undefined) {
    grid.grid_step = whole(canvas.grid_step, `${path}.grid_step`, GRID_STEP_MIN, GRID_STEP_MAX);
  }
  return grid;
}

/**
 * The names of the tools a task allows: strings, the pen among them. A name the canvas does
 * not know it passes over when it makes its template.
 */
function toolsOf(value: unknown, path: string): string[] {
  const names = listOf(value, path, 0, "tools", (name, at) => {
    if (typeof name !== "string") {
      throw new TypeError(`${at}: a tool's name, a string, not ${shown(name)}`);
    }
    return name;
  });
  if (!names.includes("pen")) {
    throw new TypeError(`${path}: the canvas writes with "pen", which ${shown(value)} lacks`);
  }
  return names;
}

/**
 * The items of a handwriting sheet. An answer anywhere on the sheet, the whole sheet or the
 * widget's state is the only answer slot of its task: AI could not tell two of the first apart,
 * and a widget has one state. A task on a widget has one item, of answer slots anywhere, of a
 * choice or of the widget's state; only such a task has the last.
 */
function sheetItemsOf(value: unknown, onWidget: boolean): SheetItem[] {
  const items = itemsOf(value, sheetItemOf);
  for (const [i, { answer_slots }] of items.entries()) {
    for (const [j, { binding }] of answer_slots.entries()) {
      const path = `task.items[${i}].answer_slots[${j}].binding`;
      if (onWidget && binding !== "anywhere" && binding !== "choice" && binding !== "widget") {
        throw new TypeError(
          `${path}: "anywhere", "choice" or "widget", for the task stands on a widget, not "${binding}"`,
        );
      }
      if (!onWidget && binding === "widget") {
        throw new TypeError(
          `${path}: "widget" binds the state of a task's widget, and the task has none`,
        );
      }
    }
  }
  const only = items.some(({ answer_slots }) => answer_slots.some(isOnly));
  if (!only && !onWidget) return items;
  if (items.length > 1) {
    const why = only
      ? "an answer anywhere on the sheet, the whole sheet or the widget's state is its task's only answer slot"
      : "a task on a widget has one";
    throw new TypeError(`task.items: one item, for ${why}, not ${items.length}`);
  }
  const slots = items[0]?.answer_slots.length ?? 0;
  if (only && slots > 1) {
    throw new TypeError(
      `task.items[0].answer_slots: one answer slot, for an answer anywhere on the sheet, the whole sheet or the widget's state is its task's only one, not ${slots}`,
    );
  }
  return items;
}

/** Whether an answer slot is its task's only one: anywhere, the whole sheet, the widget's state. */
function isOnly({ binding }: AnswerSlot): boolean {
  return binding === "anywhere" || binding === "sheet" || binding === "widget";
}

function sheetItemOf(value: unknown, path: string): SheetItem {
  const item = closed(value, path, ["text", "answer_slots"], "an item of a handwriting sheet");
  const asks =
    item.text === undefined ? undefined : text(item.text, `${path}.text`, "what the item asks");
  const slots = listOf(item.answer_slots, `${path}.answer_slots`, 1, "answer slots", slotOf);
  return asks === undefined ? { answer_slots: slots } : { text: asks, answer_slots: slots };
}

function slotOf(value: unknown, path: string): AnswerSlot {
  const slot = closed(value, path, ["binding", "zone", "options"], "an answer slot");
  const what = `an answer slot bound ${shown(slot.binding)}`;
  switch (slot.binding) {
    case "anywhere":
    case "sheet":
    case "widget":
      closed(slot, path, ["binding"], what);
      return { binding: slot.binding };
    case "zone":
      closed(slot, path, ["binding", "zone"], what);
      return { binding: "zone", zone: zoneOf(slot.zone, `${path}.zone`) };
    case "choice":
      closed(slot, path, ["binding", "options"], what);
      return { binding: "choice", options: optionsOf(slot.options, `${path}.options`) };
    default:
      throw new TypeError(
        `${path}.binding: "anywhere", "sheet", "zone", "choice" or "widget", not ${shown(slot.binding)}`,
      );
  }
}

export function zoneOf(value: unknown, path: string): Zone {
  const zone = closed(value, path, ["left", "top", "width", "height"], "a zone");
  return {
    left: whole(zone.left, `${path}.left`, 0, 999),
    top: whole(zone.top, `${path}.top`, 0, 1399),
    width: whole(zone.width, `${path}.width`, 1, 1000),
    height: whole(zone.height, `${path}.height`, 1, 1400),
  };
}

function optionsOf(value: unknown, path: string): string[] {
  return textsOf(value, path, 2, "options", "an option");
}

/** A list of at least `least` texts, all different, as a choice's options and a task's givens are. */
function textsOf(value: unknown, path: string, least: number, what: string, one: string): string[] {
  const texts = listOf(value, path, least, what, (item, at) => text(item, at, one));
  if (new Set(texts).size < texts.length) {
    throw new TypeError(`${path}: ${what} all different, not ${shown(value)}`);
  }
  return texts;
}

/** An item of a workbook: a line with at least one box. */
function workbookItemOf(value: unknown, path: string): WorkbookItem {
  const item = closed(value, path, ["line"], "an item of a workbook");
  const line = listOf(item.line, `${path}.line`, 1, "pieces of text and boxes", linePartOf);
  if (!line.some((part) => "binding" in part)) {
    throw new TypeError(
      `${path}.line: at least one box, { binding: "box" }, not ${shown(item.line)}`,
    );
  }
  return { line };
}

/** A piece of a workbook's line: a piece of text, or a box. */
function linePartOf(value: unknown, path: string): LinePart {
  const part = closed(value, path, ["text", "binding"], "a piece of a line");
  if (part.binding === undefined) {
    closed(part, path, ["text"], "a piece of a line's text");
    return { text: text(part.text, `${path}.text`, "a piece of the line's text") };
  }
  closed(part, path, ["binding"], "a box of a line");
  if (part.binding !== "box") {
    throw new TypeError(`${path}.binding: "box", a box of a workbook, not ${shown(part.binding)}`);
  }
  return { binding: "box" };
}

/**
 * Whether two parts of a text the learner reads show the same: the same paragraph, or the same
 * picture with the same description and size.
 */
export function samePart(a: StatementPart, b: StatementPart): boolean {
  if ("text" in a) return "text" in b && a.text === b.text;
  return (
    "picture" in b &&
    a.picture === b.picture &&
    a.alt === b.alt &&
    a.width === b.width &&
    a.height === b.height
  );
}
