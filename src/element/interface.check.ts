// Type-checked by ci-lint and never built: the element's interface as a consumer's types see it.
// What a consumer may do type-checks; each line under a
// directive must be an error, and were it not, the directive would go unused, and that would be the
// error instead. The types of the contract are spec's: the element is its
// CanvasElement, and the entry point gives the same types as spec's package.

import type * as spec from "@altnovatrail/spec/canvas";
import type * as open from "@altnovatrail/spec/formatv0/open";
import type { All, Same } from "../core/entry.check.js";
import type {
  CanvasElement,
  CanvasEventMap,
  CropStroke,
  DemoChangeEvent,
  DemoState,
  EraserMode,
  ExportedCell,
  ExportedPaper,
  ExportedSheet,
  ExportedWork,
  ExportedWorkbook,
  Filled,
  GridChange,
  GridChangeEvent,
  HistoryChange,
  HistoryChangeEvent,
  HistoryEvent,
  Manifest,
  Mark,
  MarkPress,
  MarkPressEvent,
  Marks,
  Media,
  NovatrailCanvas,
  OffWordsEvent,
  OptionTap,
  OptionTapEvent,
  OptionTries,
  OptionVerdict,
  PaintStats,
  PaperGrid,
  PaperSubmission,
  PaperTask,
  PenChangeEvent,
  PenKind,
  PenSettings,
  Piece,
  SheetSubmission,
  StrokeStyle,
  Tool,
  ToolChange,
  ToolChangeEvent,
  TracingChangeEvent,
  TracingState,
  TutorAct,
  Widget,
  WidgetBundle,
  WidgetCall,
  WidgetCallOutcome,
  WidgetFail,
  WidgetFailEvent,
  WidgetResume,
  WidgetStateChange,
  WidgetStateEvent,
  WidgetStatus,
  WidgetView,
  WorkbookSubmission,
  WorkedExample,
} from "./index.js";

/**
 * The entry point's types of the contract are spec's, under spec's names: a copy
 * that went its own way would be false here. The DOM's map of events holds the contract's, each
 * event's type, which the package puts there. The data's types the DOM-free part checks the same.
 */
export type Contract = All<
  [
    Same<CanvasElement, spec.CanvasElement>,
    Same<CanvasEventMap, spec.CanvasEventMap>,
    Same<CropStroke, spec.CropStroke>,
    Same<DemoChangeEvent, spec.DemoChangeEvent>,
    Same<EraserMode, spec.EraserMode>,
    Same<ExportedCell, spec.ExportedCell>,
    Same<ExportedPaper, spec.ExportedPaper>,
    Same<ExportedSheet, spec.ExportedSheet>,
    Same<ExportedWork, spec.ExportedWork>,
    Same<ExportedWorkbook, spec.ExportedWorkbook>,
    Same<GridChange, spec.GridChange>,
    Same<GridChangeEvent, spec.GridChangeEvent>,
    Same<HistoryChange, spec.HistoryChange>,
    Same<HistoryChangeEvent, spec.HistoryChangeEvent>,
    Same<Mark, spec.Mark>,
    Same<MarkPress, spec.MarkPress>,
    Same<MarkPressEvent, spec.MarkPressEvent>,
    Same<Marks, spec.Marks>,
    Same<Media, spec.Media>,
    Same<OffWordsEvent, spec.OffWordsEvent>,
    Same<OptionTap, spec.OptionTap>,
    Same<OptionTapEvent, spec.OptionTapEvent>,
    Same<OptionTries, spec.OptionTries>,
    Same<OptionVerdict, spec.OptionVerdict>,
    Same<PaintStats, spec.PaintStats>,
    Same<PaperGrid, spec.PaperGrid>,
    Same<PaperSubmission, spec.PaperSubmission>,
    Same<PaperTask, spec.PaperTask>,
    Same<PenChangeEvent, spec.PenChangeEvent>,
    Same<PenKind, spec.PenKind>,
    Same<PenSettings, spec.PenSettings>,
    Same<Piece, spec.Piece>,
    Same<StrokeStyle, spec.StrokeStyle>,
    Same<ToolChange, spec.ToolChange>,
    Same<ToolChangeEvent, spec.ToolChangeEvent>,
    Same<TracingChangeEvent, spec.TracingChangeEvent>,
    Same<TracingState, spec.TracingState>,
    Same<TutorAct, spec.TutorAct>,
    Same<Widget, spec.Widget>,
    Same<WidgetBundle, spec.WidgetBundle>,
    Same<WidgetCall, spec.WidgetCall>,
    Same<WidgetCallOutcome, spec.WidgetCallOutcome>,
    Same<WidgetFail, spec.WidgetFail>,
    Same<WidgetFailEvent, spec.WidgetFailEvent>,
    Same<WidgetResume, spec.WidgetResume>,
    Same<WidgetStateChange, spec.WidgetStateChange>,
    Same<WidgetStateEvent, spec.WidgetStateEvent>,
    Same<WidgetStatus, spec.WidgetStatus>,
    Same<WidgetView, spec.WidgetView>,
    Same<Filled, spec.Filled>,
    Same<Tool, spec.Tool>,
    Same<GlobalEventHandlersEventMap["historychange"], CanvasEventMap["historychange"]>,
    Same<GlobalEventHandlersEventMap["toolchange"], CanvasEventMap["toolchange"]>,
    Same<GlobalEventHandlersEventMap["demochange"], CanvasEventMap["demochange"]>,
    Same<GlobalEventHandlersEventMap["tracingchange"], CanvasEventMap["tracingchange"]>,
    Same<GlobalEventHandlersEventMap["gridchange"], CanvasEventMap["gridchange"]>,
    Same<GlobalEventHandlersEventMap["optiontap"], CanvasEventMap["optiontap"]>,
    Same<GlobalEventHandlersEventMap["markpress"], CanvasEventMap["markpress"]>,
    Same<GlobalEventHandlersEventMap["offwords"], CanvasEventMap["offwords"]>,
    Same<GlobalEventHandlersEventMap["penchange"], CanvasEventMap["penchange"]>,
    Same<GlobalEventHandlersEventMap["widgetstate"], CanvasEventMap["widgetstate"]>,
    Same<GlobalEventHandlersEventMap["widgetfail"], CanvasEventMap["widgetfail"]>,
  ]
>;
export const contract: Contract = true;

declare const sheet: NovatrailCanvas;
declare const crop: SheetSubmission["crop"];
declare const done: ExportedWork;
declare const boxes: WorkbookSubmission;
declare const manifest: Manifest;
declare const given: open.Task;
declare const lesson: open.WorkedExample;

/** A task's open view on a handwriting sheet, as the module format 0.11 has it. */
const posts = {
  id: "posts-1",
  statement: [{ text: "How many posts are there?" }],
  canvas: { kind: "handwriting_sheet" },
  items: [{ answer_slots: [{ binding: "anywhere" }] }],
} as const;

/** The tag gives the element's type, made or found. */
export const made: NovatrailCanvas = document.createElement("novatrail-canvas");
export const found: NovatrailCanvas | null = document.querySelector("novatrail-canvas");
/** The element is the contract's, as app holds it by spec's types. */
export const held: spec.CanvasElement = made;

/** The event's type holds on the element and on the document it bubbles up to. */
sheet.addEventListener("historychange", (event: HistoryChangeEvent) => event.detail.from);
document.addEventListener("historychange", (event) => {
  const events: readonly HistoryEvent[] = event.detail.events;
  return events;
});

/** The learner's choice of tool is told on the element and on the document alike. */
sheet.addEventListener("toolchange", (event: ToolChangeEvent) => event.detail.tool);
document.addEventListener("toolchange", (event) => {
  const tool: Tool = event.detail.tool;
  return tool;
});
sheet.tool = "eraser";
/** The hand moves the sheet and writes nothing. */
sheet.tool = "hand";
sheet.task = posts;
/** A task on a widget: the widget's kind and scene, and the widget's state as its answer. */
sheet.task = {
  ...posts,
  widget: { kind: "cards", scene_schema: 1, scene: { cards: ["A", "B"] } },
  items: [{ answer_slots: [{ binding: "widget" }] }],
};
sheet.task = { ...posts, canvas: { kind: "handwriting_sheet", grid: "dots", grid_step: 40 } };
sheet.task = {
  id: "tables-1",
  statement: posts.statement,
  canvas: { kind: "workbook" },
  items: [{ line: [{ text: "7 ×" }, { binding: "box" }, { text: "= 56" }] }],
};
sheet.manifest = manifest;
sheet.manifest = undefined;
/** app's task, of spec's type, goes in as it is, the chips of what it gives too. */
sheet.task = given;
sheet.task = { ...posts, givens: ["A post every 4 m."], unknown: "How many posts there are." };

export const work: Promise<ExportedWork | null> = sheet.exportWork();
/** The work's key tells its kind: the crop of a sheet, or the crops of a workbook's boxes. */
export const sent: Blob | readonly Blob[] =
  "png" in done ? done.png : done.cells.map(({ png }) => png);
export const place: readonly [number, number] | undefined =
  "cells" in done ? [done.cells[0]?.item ?? 1, done.cells[0]?.slot ?? 1] : undefined;
export const history: readonly HistoryEvent[] = sheet.history;
/**
 * The picture of the work, a PNG of the whole surface with no condition, for a stored work's
 * picture: always a Blob, never null.
 */
export const picture: Promise<Blob> = sheet.exportPicture();
/** The debug view reads what the drawing costs, and turns on the flash of what a frame paints. */
export const stats: PaintStats = sheet.paintStats;
export const lastArea: number | undefined = sheet.paintStats.last?.area;
sheet.paintFlash = true;
// @ts-expect-error The reading is the element's: a consumer sets none.
sheet.paintStats = stats;
// @ts-expect-error The flash is on or off, nothing else.
sheet.paintFlash = "on";
/** A workbook's marks stand on answer cells, by their item and slot. */
sheet.marks = {
  submission: boxes,
  marks: [{ kind: "frame", at: { cell: { item: 1, slot: 2 } }, name: "This box" }],
};
/**
 * Which answer slots the strokes fill, per item, per slot: a workbook's boxes, or a sheet's one
 * answer anywhere; null for a sheet of choices or with no task.
 */
export const filled: Filled | null = sheet.filled;
export const first: boolean | undefined = sheet.filled?.[0]?.[0];
/**
 * A task from paper: its crop, a Blob, as tracing paper over a sheet of its grid, where the learner
 * moves and hides it, which a tracingchange tells; its work holds the crop beside the work's.
 */
declare const statement: Blob;
declare const fromPaper: ExportedPaper;
sheet.paper = { statement };
sheet.tracing = { at: [180, 60], hidden: true };
export const lies: readonly [number, number] | undefined = sheet.tracing?.at;
sheet.addEventListener("tracingchange", (event: TracingChangeEvent) => event.detail.hidden);
document.addEventListener("tracingchange", (event) => {
  const state: TracingState = event.detail;
  return state;
});
/**
 * Its sheet's grid, the learner's, which a gridchange tells and the consumer gives back; none
 * without a task from paper.
 */
sheet.grid = "lines";
sheet.grid = undefined;
export const ruled: PaperGrid | undefined = sheet.grid;
sheet.addEventListener("gridchange", (event: GridChangeEvent) => event.detail.grid);
document.addEventListener("gridchange", (event) => {
  const chosen: GridChange = event.detail;
  sheet.grid = chosen.grid;
});
/**
 * A task of a module's options on the tracing paper: a tap tells an optiontap, and the consumer,
 * which holds the choice and what each option came to, sets them; its work holds the strokes alone
 * beside the crop.
 */
sheet.paper = { statement, source: "module", options: ["7", "8", "9"] };
sheet.paper = { statement, source: "module", options: ["7", "8", "9"], optionsOpen: true };
sheet.chosen = 1;
sheet.chosen = undefined;
export const picked: number | undefined = sheet.chosen;
sheet.optionVerdicts = ["not_yet", null, "correct"];
export const judged: readonly (OptionVerdict | null)[] = sheet.optionVerdicts;
sheet.optionChecking = true;
export const checking: boolean = sheet.optionChecking;
sheet.optionTries = { state: "last", tries: 2, line: "One more try — the last one" };
export const tries: spec.OptionTries | undefined = sheet.optionTries;
sheet.addEventListener("optiontap", (event: OptionTapEvent) => event.detail.option);
/**
 * A module's widget on the tracing paper of a task of a module: its state and its failure told by
 * events, its handles called in a batch, its step's view and who takes the pointers set by the step.
 */
const bundle: WidgetBundle = {
  kind: "cards",
  kind_version: "1.0",
  protocol: "1.3",
  digest: "sha256:00",
  script: "'sha256-0'",
  style: "'sha256-0'",
};
const segmentWidget: Widget = {
  src: "https://widgets.example/cards.html",
  bundle,
  segment: { scenes: { start: {} }, steps: [{ scene: "start", moves: [] }] },
  seed: "7",
};
sheet.widget = segmentWidget;
sheet.widgetMode = "grown_up";
sheet.widgetView = { step: 0 };
sheet.widgetActive = true;
export const widgetStatus: WidgetStatus | undefined = sheet.widgetStatus;
export const resumeFrom: WidgetResume | undefined = sheet.widget?.resume;
export const stepLaid: WidgetView | undefined = sheet.widgetView;
const calls: readonly WidgetCall[] = [{ handle: "show", arguments: { parts: ["A"] } }];
export const outcomes: Promise<readonly WidgetCallOutcome[]> = sheet.callWidget(calls);
sheet.closeWidget();
// A step of a lesson: its picture with the words to mark, its marks judged, its hint shown.
sheet.paper = {
  statement,
  source: "lesson",
  words: [{ id: "horns", box: { x: 10, y: 10, width: 30, height: 10 } }],
};
const marked: spec.MarksVerdict = sheet.checkMarks({
  places: [{ place: "horns", mark: "mark" }],
  otherwise: "Mark the sign.",
});
export const said: string | undefined = marked.verdict === "not_yet" ? marked.text : undefined;
export const hinted: Promise<WidgetCallOutcome> = sheet.showHint({ handle: "show", arguments: {} });
// @ts-expect-error A check names the marks it expects.
sheet.checkMarks({ otherwise: "Mark the sign." });
// @ts-expect-error A mark is expected on one place, never on a group.
sheet.checkMarks({ places: [{ group: ["A", "B"], mark: "loop" }], otherwise: "Circle both." });
// @ts-expect-error A hint is one call.
void sheet.showHint(calls);
// A step of a tap: a tap crosses a card out, and the program rings the one left once right.
sheet.tapMark = "cross_out";
export const tapping: "cross_out" | "loop" | "tick" | undefined = sheet.tapMark;
// A tap of ✓ in a cell turns it to ✗ at the next tap: ✗ is no tap of its own.
sheet.tapMark = "tick";
// @ts-expect-error A tap puts a cross, a loop or ✓.
sheet.tapMark = "cross";
// Only the cards to sift take a tap: a group names its cards, and a card shown as a clue takes none.
sheet.tapOn = ["choices"];
export const tappable: readonly string[] | undefined = sheet.tapOn;
// @ts-expect-error The parts are a list of IDs.
sheet.tapOn = "choices";
export const tapped: spec.MarksVerdict = sheet.checkMarks({
  places: [{ place: "A", mark: "cross_out" }],
  tap: "cross_out",
  lays: [{ place: "B", mark: "loop" }],
  otherwise: "Cross out A.",
});
sheet.tapMark = undefined;
sheet.tapOn = undefined;
// The step moves on: its marked words stay lit, its strokes on words go, its marks are fixed.
export const movedOn: boolean = sheet.keepStep(["horns"]);
// @ts-expect-error The words kept are their IDs.
sheet.keepStep("horns");
sheet.addEventListener("widgetstate", (event: WidgetStateEvent) => {
  const change: WidgetStateChange = event.detail;
  return change.version;
});
document.addEventListener("widgetfail", (event: WidgetFailEvent) => {
  const fail: WidgetFail = event.detail;
  return fail.code;
});
// @ts-expect-error widgetStatus is the element's to tell.
sheet.widgetStatus = "ready";
// @ts-expect-error The mode is a child's or a grown-up's.
sheet.widgetMode = "teacher";
document.addEventListener("optiontap", (event) => {
  const tap: OptionTap = event.detail;
  sheet.chosen = tap.option;
});
export const own: Blob | undefined = fromPaper.strokes;
/** Where the crop of the strokes alone lies on the crop of the work, beside it. */
export const ownAt: readonly [number, number, number, number] | undefined = fromPaper.strokesBox;
/** A line marker pressed: app opens the rung's words at its rectangle. */
sheet.addEventListener("markpress", (event: MarkPressEvent) => {
  const press: MarkPress = event.detail;
  return [press.mark, press.rect.x, press.rect.y, press.rect.width, press.rect.height];
});
/** A step of words: its places dotted, and a press off the words answered by the frame. */
sheet.wordStep = true;
sheet.addEventListener("offwords", (event: OffWordsEvent) => {
  const none: null = event.detail;
  sheet.statementFramed = true;
  return none;
});
// @ts-expect-error Whether the picture stands framed is a boolean.
sheet.statementFramed = "yes";
sheet.marks = {
  submission: fromPaper.submission,
  marks: [{ kind: "line_marker", at: { box: [400, 100, 480, 600] }, name: "Open the hint" }],
};
sheet.marks = {
  submission: fromPaper.submission,
  // @ts-expect-error A line marker stands at a box alone.
  marks: [{ kind: "line_marker", at: { group: "A" }, name: "Open the hint" }],
};
sheet.marks = {
  submission: fromPaper.submission,
  // @ts-expect-error The wavy line is no kind of a mark.
  marks: [{ kind: "wavy_line", at: { box: [400, 100, 480, 600] }, name: "Where" }],
};
/**
 * The settings of the pen and the eraser, which a penchange tells and the consumer gives back to
 * the next element; undefined changes nothing.
 */
export const pens: PenSettings = sheet.pens;
sheet.pens = pens;
sheet.pens = undefined;
sheet.pens = { ...pens, pen: "marker", eraser: "part", eraserSize: 44 };
sheet.addEventListener("penchange", (event: PenChangeEvent) => event.detail.pen);
document.addEventListener("penchange", (event) => {
  const kept: PenSettings = event.detail;
  const style: StrokeStyle = kept.styles[kept.pen];
  sheet.pens = kept;
  return style.color;
});
/** A stroke keeps its style, and a cut its pieces, each of the stroke it was cut of. */
export const styled: StrokeStyle | undefined = sheet.history.flatMap((event) =>
  event.kind === "write" ? [event.stroke] : [],
)[0]?.style;
export const pieces: readonly Piece[] = sheet.history.flatMap((event) =>
  event.kind === "cut" ? event.pieces : [],
);
export const beside: Blob | undefined = "statement" in done ? done.statement : undefined;
export const laid: TracingState = fromPaper.submission.tracing;
sheet.marks = { submission: fromPaper.submission, marks: [] };
/** The tutor in grown-up mode reads the crop's strokes by its context, and acts on the sheet by it. */
export const seen: readonly CropStroke[] = sheet.cropStrokes(fromPaper.submission);
export const forDrawing: Promise<ExportedPaper> = sheet.exportForDrawing();
export const acted: Promise<void> = sheet.drawTutor(fromPaper.submission, {
  strokes: [{ points: [10, 10, 40, 12], color: "#ff3b30", width: 2 }],
  erase: seen.map(({ id }) => id),
});
// @ts-expect-error A sheet's context is no task from paper's.
sheet.cropStrokes(crop as unknown as SheetSubmission);
// @ts-expect-error The crop is a Blob, not its address.
sheet.paper = { statement: "blob:crop" };
sheet.paper = undefined;
sheet.history = undefined;
sheet.history = [];
/** A lesson's worked example, of spec's type, goes in as it is, and off by undefined. */
sheet.workedExample = lesson;
sheet.workedExample = {
  statement: posts.statement,
  canvas: { kind: "handwriting_sheet", grid: "lines" },
  demo: [
    { text: "Draw the path." },
    { picture: "pictures/path.png", alt: "", width: 60, height: 20 },
  ],
};
sheet.workedExample = undefined;
export const example: WorkedExample | undefined = sheet.workedExample;
/**
 * How far the learner has gone through the demo, which app keeps as demochange tells it and gives
 * back after the example; the event's type holds on the element and on the document alike.
 */
sheet.demoState = { opened: 2, hidden: true };
sheet.demoState = undefined;
export const state: DemoState | undefined = sheet.demoState;
sheet.addEventListener("demochange", (event: DemoChangeEvent) => event.detail.opened);
document.addEventListener("demochange", (event) => {
  const kept: DemoState = event.detail;
  sheet.demoState = kept;
});

/** A task's temporary tools the element takes, though the contract's task has none. */
sheet.task = { ...posts, canvas: { kind: "handwriting_sheet", tools: ["pen"] } };

// @ts-expect-error The tools are the element's own: the contract's task has no tools.
held.task = { ...posts, canvas: { kind: "handwriting_sheet", tools: ["pen"] } };
// The media are the contract's: app gives them through it.
held.media = async (ref) => new Blob([ref]);
held.media = undefined;
// @ts-expect-error A picture's file comes as a Blob, not as its address.
held.media = async (ref: string) => ref;
// The tutor's marks are the contract's too, with the submission's context.
held.marks = sheet.marks;
held.marks = undefined;
// @ts-expect-error Nor the commands undo and clear: the element's own buttons call them.
held.undo();
// @ts-expect-error The same for clear.
held.clear();
// The picture of the work is the contract's: app puts it as a stored work's picture.
export const agreed: Promise<Blob> = held.exportPicture();
// @ts-expect-error exportPNG() is gone: the picture of the work is exportPicture().
sheet.exportPNG();
// @ts-expect-error null is no history: undefined, and undefined alone, is the empty one.
sheet.history = null;
document.addEventListener("historychange", (event) => {
  // @ts-expect-error The events told are the sheet's, to read.
  event.detail.events.push(event.detail.events[0]);
});
document.addEventListener("toolchange", (event) => {
  // @ts-expect-error The tool told is the learner's choice, to read.
  event.detail.tool = "pen";
});
// @ts-expect-error The filled boxes are the element's to tell, not the consumer's to set.
sheet.filled = null;
// @ts-expect-error Nor to change in place.
sheet.filled?.[0]?.push(true);
// @ts-expect-error A workbook's work has no PNG of a sheet: its key tells which it is.
export const png: Blob = done.png;
if ("cells" in done) {
  // @ts-expect-error The crops are the element's to give, not the consumer's to change.
  done.cells.push({ item: 1, slot: 1, png: new Blob() });
}
// @ts-expect-error An answer cell has no ID: its place names it.
sheet.marks = { submission: boxes, marks: [{ kind: "frame", at: { cell: "a" }, name: "This" }] };
// @ts-expect-error null is no manifest: undefined, and undefined alone, is none.
sheet.manifest = null;
// @ts-expect-error null is no worked example: undefined, and undefined alone, is none.
sheet.workedExample = null;
// @ts-expect-error A task is no worked example: it has items and no demo.
sheet.workedExample = posts;
// @ts-expect-error null is no state of a demo: undefined, and undefined alone, changes nothing.
sheet.demoState = null;
// @ts-expect-error A state says whether the demo is hidden too.
sheet.demoState = { opened: 1 };
document.addEventListener("demochange", (event) => {
  // @ts-expect-error The state told is the learner's, to read.
  event.detail.opened = 2;
});
// @ts-expect-error The grid's step is grid_step in the format, not step.
sheet.task = { ...posts, canvas: { kind: "handwriting_sheet", step: 40 } };
// @ts-expect-error The height of a digit is the manifest's, not the task's.
sheet.task = { ...posts, canvas: { kind: "handwriting_sheet", digit: 48 } };
// @ts-expect-error What the statement gives is a list of texts, not one.
sheet.task = { ...posts, givens: "A post every 4 m." };
// @ts-expect-error A tool the sheet has not is no tool of it.
sheet.tool = "ruler";
document.addEventListener("optiontap", (event) => {
  // @ts-expect-error The option told is the learner's tap, to read.
  event.detail.option = 0;
});
// @ts-expect-error An option is chosen by its index, not by its text.
sheet.chosen = "8";
// @ts-expect-error An option comes to "correct" or "not_yet", or to nothing yet, null.
sheet.optionVerdicts = ["wrong", null, null];
// @ts-expect-error The verdicts the consumer holds, not one to write in place.
sheet.optionVerdicts[0] = "correct";
// @ts-expect-error The wait is on or off, not a word for it.
sheet.optionChecking = "true";
// @ts-expect-error The options are texts.
sheet.paper = { statement, source: "module", options: [7, 8] };
// A task the engine chose toward the goal: its item, as the consumer words it, on the sign.
sheet.paper = { statement, source: "module", goal: "Goal 1 · Logic and reasoning" };
// @ts-expect-error The item is its words, not its number.
sheet.paper = { statement, source: "module", goal: 1 };
// @ts-expect-error A grid of no name is no grid: a blank sheet is "blank".
sheet.grid = "none";
// @ts-expect-error null is no grid: undefined, and undefined alone, changes nothing.
sheet.grid = null;
document.addEventListener("gridchange", (event) => {
  // @ts-expect-error The grid told is the learner's choice, to read.
  event.detail.grid = "dots";
});
// @ts-expect-error A kind of pen the popover has not is no kind of pen.
sheet.pens = { ...pens, pen: "brush" };
// @ts-expect-error null is no settings: undefined, and undefined alone, changes nothing.
sheet.pens = null;
document.addEventListener("penchange", (event) => {
  // @ts-expect-error The settings told are the learner's, to read.
  event.detail.pen = "pen";
});
// @ts-expect-error Marks whose submission has no digest are no marks of a submission.
sheet.marks = { submission: { crop, groups: [] }, marks: [] };
