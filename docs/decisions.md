# canvas decision log

> Why canvas is built the way it is. Each entry: what was decided, why, what was rejected, and in its tail "— *Consequence:*" the files, by their paths, that a change of it edits.
>
> **Rule:** do not propose again what was rejected without new facts. If a decision has to change, ask the author and rewrite its entry in its place, and every entry the change touches: an entry is its text in force — what was decided, why, what was rejected and what a change of it edits —, git keeps the old text, and the commit says why. An entry's number stands in its heading alone: an entry cites no other entry and no section, says in words what it rests on, and carries no date of who decided it and no amendment; a fact that no run of ours checks cites its one record of [sources.md](sources.md).
>
> The repository was set up 2026-10-19 from the template of `spec` v0.1.0. How it comes to differ from the template — tools in the devcontainer, rules in RUN.md — is recorded here as a decision. Next number — R100.
>
> Open questions that concern several repositories — О-, П-, Т- — are in the registers of `spec`, in `spec/docs/product.md`, `spec/docs/privacy.md` and `spec/docs/repositories.md`. What is still to decide in the component itself is in [architecture.md](architecture.md).

## The checks and the findings

**R01. The documents are checked by `docs-check-repo` of the `spec` the submodule stands on, the checks of CI every repository has are `.github`'s shared ones, and a finding of the scanners is closed before the next task.**
- **The documents.** `just -f spec/justfile docs-check-repo` checks the links, the sections and the numbers of the log, the tables of `run/` and the citations of `spec` against the submodule. An example of a citation is written in inline code, which the check does not take for one.
- **The shared checks** — secrets, DCO, CodeQL, Scorecard, the documents — are the calls of `.github`'s workflows, by the SHA of its release. SonarCloud is no workflow: it analyses the repository by itself, by `.sonarcloud.properties`, with `spec/**` outside, and its quality gate is a check like the others. All but Scorecard hold a merge, and merging is by merge commit only.
- **The findings** of SonarCloud, CodeQL and Scorecard on the last task are closed before a new one. A finding a change cannot close stays open with its reason recorded: one common to all repositories in `spec`'s log, one of `canvas`'s own here.

— *Why:* the shared documents job runs `docs-check-repo` of the caller's submodule, so the check that holds a merge is the one a session runs before it. One set of checks in all repositories needs no choice here.

— *Rejected:*
- examples of citations in guillemets: the check reads a number in guillemets as a citation, and leaving them unchecked would let a wrong one through;
- checks of our own beside the shared ones, or shared checks only once there is code: the documents need them from the first day.

— *Consequence:* `.github/workflows/`, `.github/dependabot.yml`, `.sonarcloud.properties`; the submodule `spec/`; RUN.md, the rules of checks and of findings.

## The work plan

**R02. A task waits for the tasks whose decisions it needs, not for the whole of the epic they stand in: so the first code of the handwriting sheet and of the samples page began while the rest was still being detailed.**
- A task without code decides how a part is built, and a task of code takes it as decided. The skeleton waited for the drawing engine and the docking with `app`, the input for the sheet's logical coordinates, the sample file and the samples page for the sample file's contents, and none of them for the end of the detailing.
- The detailing's summary checks the tasks of code against how [architecture.md](architecture.md) says the component is built, and edits the bodies of those its decisions changed.
- The handwriting sheet came first as the check board of `tutor` takes it — input, undo of a stroke, clearing and the PNG of the work.

— *Why:*
- The dependency is the tasks', not the epic's: behind the whole detailing the first code would have waited for its most tied task, the sample file's contents, which rested on the eval protocol and on the volunteers' consent.
- The sooner the samples page came, the fewer samples were written in a temporary format that would have to be converted, and the sooner the measurement ran on the canvas the learners have.

— *Rejected:*
- the code after the detailing's summary: it would wait for decisions it does not need;
- tasks of code inside the epic of the detailing: its result and its list of what it leaves out would no longer hold.

— *Consequence:* RUN.md, the order of the tasks in table 1.

## The container

**R03. The devcontainer is the one `spec`'s recipe builds for `canvas` at the submodule's tag, taken whole; canvas's own in it are its names and the versions raised ahead of the template.**
- `.devcontainer/` is written by `just new-repo-draft canvas typescript 3.2 <tag>` in a temporary clone of `spec`, not edited by hand. What stays of canvas's own over a move are the names of the container and of the network and the base image Dependabot raises; what `just -f spec/justfile devcontainer-outdated` names — the extensions of VS Code and Claude Code — is raised after it. A raise of Playwright ahead of the template waits for `spec` as a row «For spec's registers» (В89).
- An archive the Dockerfile downloads is checked against its sha256 — an `ARG` for each architecture beside the version — before it is unpacked.
- Claude Code is installed without the packages' scripts, and its `install.cjs` is run by name: without it `claude` is a stub that says the native binary is not installed.

— *Why:* the container is the same in every repository, so what one learns of it holds in all of them, and a fix is made once, in `spec`.

— *Rejected:*
- carrying the template's changes over selectively, or by hand: each difference would be a decision to keep, with no reason for one;
- moving to a tag without its devcontainer: the container and the documents would speak of different versions.

— *Consequence:* `.devcontainer/`; a new image is built here by Rebuild Container.

## The review of a task

**R04. A task's review is one round of `/code-review high`, and a small change may go without one; the report says whether there was a review, and if not, why.** The findings are fixed, and the review is not run again.

— *Why:* the rule is `spec`'s and the same in every repository. A second round reads mostly what the first has read, and the checks, not the review, hold the merge.

— *Rejected:* rounds until a review finds nothing — its cost grows with each round, and what it finds shrinks.

— *Consequence:* RUN.md, the rules of review and of the report; AGENTS.md, which says how Codex stands in for the command.

## The drawing engine, the coordinates, the package and the sample file

**R05. The drawing engine is code of our own on the browser's API. The canvas is a stack of layers of page elements. The learner's ink on the screen is Canvas 2D with the outline of perfect-freehand and the index of strokes rbush, and the template and the tutor's layer are HTML and SVG. The strokes, the history, the stroke groups, the crop and its PNG are DOM-free code of our own.**
- **Layers.** Each layer is a page element of its own: all of one size, in the units of the sheet and in `spec`'s order of a canvas's layers — the template, the widget, the demo, the learner's work and the tutor's layer, from the bottom up. They stand in the scene — the visible part of the sheet — and shift in the frame in which the ink is drawn. The template holds the grid, and the statement stands above the sheet, in the same scrolling. The tutor's layer is in two elements: the sketch and the line marker under the learner's work, the marker over the tracing paper, the boxes and the other marks above it. What draws what — [architecture.md](architecture.md), where it describes the drawing engine and the layers.
- **The widget layer** — a place of its own in the stack, where a module's widget runs in an iframe sandbox, in its panel on the tracing paper. The step distributes the input through `pointer-events`, by `widgetActive`, never a tool: an inactive layer gets `none`, and the active one drops its `none` but does not get `auto`, so the consumer's `none` on the element, which keeps writing off during the check, still reaches the drawing surface.
- **Input** — code of our own on Pointer Events, one pointer at a time, and `pointercancel` cancels a stroke. Palm rejection is canvas-api's, pen mode in the session and a threshold of the touch's size ([canvas-api@0901af0, `docs/spec.md`](https://github.com/mathtrail/canvas-api/blob/0901af0/docs/spec.md)), with `canvas`'s own numbers: pen mode for the whole page till it reloads, and a palm is a touch wider or taller than 100 CSS px.
- **DOM-free** — the strokes, the writing history, the index, the groups and boxes, the snapping of marks, the raster of the crop and its PNG: plain TypeScript, the same in the browser and in Node. The raster and the PNG encoder are our own, and the bytes are the same in any JavaScript engine.
- **The browser's drawing surface** draws the ink on the screen and the picture of a work: a `<canvas>` out of the document fills each stroke's outline the screen fills, and the crop's encoder writes its pixels. The crop for checking is never drawn by it.
- **Versions** — perfect-freehand and rbush at the exact versions of `package.json`.
- `canvas` builds no text canvas: the engine and the stack serve the one kind there is, the handwriting sheet, and with it a worked example and a task from the learner's paper.

— *Why:* the sources — MathTrail's [canvas-api@0901af0](https://github.com/mathtrail/canvas-api/tree/0901af0) and [standalone@c6cbeb2](https://github.com/mathtrail/mathtrail-standalone/tree/c6cbeb2), sources 1.4, 2.1, 2.7 and 3.1, [Pointer Events Level 3](https://www.w3.org/TR/2026/REC-pointerevents3-20260630/), measurements 4.1 and the libraries' code and documentation at the versions linked below.
- **A place of its own for the iframe.** The widget's iframe sandbox, the only thing the interface loads at run time, needs a place of its own between the layers. A stack of page elements has one, and Konva puts no HTML between its layers: "It can't render DOM elements directly" ([react-konva-utils@15b6009](https://github.com/konvajs/react-konva-utils/blob/15b6009acbaf37c913c722a460664e1c2c98e3af/README.md)).
- **Accessibility.** The argument of MathTrail standalone — a screen reader does not read the drawing surface — weighs for the statement, the tools and the marks, not for the ink. Handwriting stays a picture in any technology, and the learner sees what was read as text — «Я прочитал 6». So the statement and the tools are HTML, the marks are SVG, and the drawing surface is only for the ink.
- **The eraser and the marks.** An eraser of whole strokes and marks tied to strokes, as `spec`'s canvas and the study have them, are code of our own in any option. Of the libraries whose eraser was checked, only Excalidraw and drauu delete a stroke whole; in the others the eraser erases pixels or there is none.
- **The crop.** The browser's drawing surface cannot give the crop for checking and for samples:
  - the HTML Standard does not define the bytes of a PNG;
  - in Node — for the tests and the synthetic samples — the drawing surface needs a native package with pixels of its own (the READMEs of [Konva 10.9.0](https://github.com/konvajs/konva/blob/d95eed6d46e785efba6ab5e9eaf5a1d6bbb528c6/README.md), [Fabric.js 7.4.0](https://github.com/fabricjs/fabric.js/blob/v740/README.md) and [Paper.js 0.14.0](https://github.com/paperjs/paper.js/blob/v0.14.0/README.md));
  - browsers add noise to what is read from a drawing surface: Brave by default, Firefox on the desktop in standard protection too ([`RFPTargetsDefaultBaseline.inc` of Firefox 158.0.2](https://github.com/mozilla-firefox/firefox/blob/cc4ebb2adcb7/toolkit/components/resistfingerprinting/RFPTargetsDefaultBaseline.inc)), Safari in Private Browsing and possibly in all browsing. The noise is small, but the same strokes would give different bytes.
  The picture of a work needs none of this — no repeated bytes, no Node —, so the browser draws it.
- **Size:** perfect-freehand and rbush together — ≈4 KB gzip, Konva — ≈58 KB (measurements 4.1).
- **No framework.** The part on the page holds on to none, so it fits whatever `app` is built with.

— *Rejected:*
- **Konva**, which canvas-api planned:
  - it has two drawing surfaces of its own for each layer, and HTML and an iframe go only on top of its scene ([`overview.md` of its documentation at 04f3b66](https://github.com/konvajs/site/blob/04f3b66143ef9733662c8b2d86c6be61b2827a7b/content/docs/overview.md));
  - it gives no accessibility; the eraser in its example erases pixels; export goes by the browser's drawing surface, and in Node it needs `canvas` or `skia-canvas` ([its documentation at 04f3b66](https://github.com/konvajs/site/tree/04f3b66143ef9733662c8b2d86c6be61b2827a7b), [its README at 10.9.0](https://github.com/konvajs/konva/blob/d95eed6d46e785efba6ab5e9eaf5a1d6bbb528c6/README.md));
  - its strength — the scene graph, the events of shapes, dragging — the sheet does not need: the learner writes and erases, Select moves and scales what it took by the strokes' own points, and the marks are not moved;
  - MathTrail has no experience with Konva: canvas-api's client never had it;
- **Fabric.js, Paper.js, PixiJS and Two.js.** Fabric and Paper have no pressure, and Two.js has no input at all. In Fabric and PixiJS the eraser erases pixels, and Paper has no eraser — only the blend `destination-out`. In Node, Fabric, Paper and Two.js need node-canvas, and PixiJS has no ready adapter for Node; besides, PixiJS draws with WebGL and weighs ≈237 KB ([Fabric.js 7.4.0](https://github.com/fabricjs/fabric.js/blob/v740/README.md), [Paper.js 0.14.0](https://github.com/paperjs/paper.js/blob/v0.14.0/README.md), [PixiJS 8.22.0](https://github.com/pixijs/pixijs/blob/v8.22.0/src/events/FederatedPointerEvent.ts), [Two.js 0.8.24](https://github.com/jonobr1/two.js/blob/v0.8.24/README.md); sources 2.7; measurements 4.1);
- **Excalidraw** is an application for React, not a drawing engine. A web component would carry React inside, beside the framework of `app` — a duplicate of the framework, which an interface built from packages at build time avoids ([Excalidraw 0.18.1](https://github.com/excalidraw/excalidraw/blob/v0.18.1/packages/excalidraw/element/types.ts); sources 2.7);
- **tldraw** (sources 2.1):
  - its license forbids work in production without a key, and the code checks the key and may send usage data; the package needs React;
  - its Agent starter kit goes to AI providers itself and changes the board ([`templates/agent` at e8eb1cf](https://github.com/tldraw/tldraw/tree/e8eb1cf5635d28a2d516f0c0d823ed35f3ea9dc9/templates/agent)) — while only `tutor` calls the models, and the tutor never touches the learner's work;
  - the terms of its other licenses were not read: React and the data collection reject it anyway, and the bindings by ID, for which the study cites it, carry over without it;
- **signature_pad and Atrament** — they draw on one drawing surface, and their eraser erases pixels; Atrament besides keeps no strokes: "draws directly onto the canvas bitmap" ([signature_pad 5.1.4](https://github.com/szimek/signature_pad/blob/v5.1.4/README.md), [Atrament 5.1.0](https://github.com/jakubfiala/atrament/blob/v5.1.0/README.md));
- **drauu** deletes a stroke whole, but everything else — the writing history, the IDs of strokes for marks, the crop — would be code of our own, and in Node it needs a DOM ([drauu 1.0.0](https://github.com/antfu/drauu/blob/v1.0.0/README.md));
- **ink in SVG.** Theme and scaling are simpler, but each stroke is a DOM element, and SVG has no low-latency mode `desynchronized`;
- **one drawing surface for all layers** — an iframe will not fit between the layers, and a screen reader will not read the statement on a drawing surface;
- **the crop by the browser's drawing surface** — OffscreenCanvas and `convertToBlob`: the bytes depend on the browser and its noise, and Node needs a native package.

— *Revisit* — when tools come that rotate — the ruler and the protractor —, or the creative canvas: they may need a scene graph. The DOM-free part does not change from this.

— [architecture.md](architecture.md), the drawing engine, the layers and the code; `package.json`, `src/core/`, `src/element/`.

**R06. The handwriting sheet counts in logical units: the task's page is 1000 × 1400 of them, as canvas-api's sheet, at the sheet's top left, its origin, and the sheet goes on past it to the right and down, within a reach of 10000 × 14000. The crop by A3 goes for checking. The place in the observation is in fractions 0–1000 of the crop, and `canvas` on the device turns it into units of the sheet. Stroke groups are by space and time, as in `tutor`, and a mark holds on to its strokes.**
- **The units.** The origin is the page's top left corner, the y axis points down, and the scale is the same on both axes. In units of the sheet are the strokes, the grid, the zone of an answer slot, the areas of a worked example, the tracing paper of a task from the learner's paper and all the layers, and all the layers have one transform to the screen.
- **The page** — `SHEET` in `src/core/sheet.ts` — is a constant of the canvas kind, not a setting of the module, and there is one. The task's zones and a worked example's areas lie on it; a worked example's sheet is the page alone. The page fits the width of its area, up to 1000 CSS px, times the zoom of the bar, and what does not fit scrolls. The picture of the work for `PutWork` is the page and the ink past it, a pixel a unit while it holds no more bytes than the page's.
- **The reach** — `REACH`, ten pages across and ten down. The sheet goes past the page as far as the page, the ink and the tracing paper go and one view of the window more to the right, two views more down (`extentOf`), never beyond the reach. A point of a writing history (`src/core/history.ts`), a stroke's extent (`src/core/geometry.ts`), the box of a crop and of a mark (`src/core/marks.ts`) and the place of the tracing paper (`src/core/tracing.ts`) are valid within the reach, not within the page: a history with a point beyond it is a `TypeError`, and input beyond it presses to its edge (`toSheet` in `src/core/screen.ts`). spec's contract `InkPoint` names these bounds.
- **The crop** — by A3 of the study: the visible strokes, wherever they lie on the sheet, a margin, and a scale such that the lower median of the heights of the strokes' bundles becomes the digit height D: the module's, or `CROP.digit` of `src/core/crop.ts` for a module that names none. `sheet_box` — where the crop with its margin lies on the sheet. Its rules and formulas — [architecture.md](architecture.md), where it describes the sheet's logical coordinates.
- **The place from the model.** The adapter of `tutor` turns the provider's convention into fractions 0–1000 of the crop, and `canvas` turns the fractions into units of the sheet by `sheet_box`, in whole numbers. `sheet_box` and the table "group → strokes" do not leave the device.
- **Stroke groups** — by space and time, as in the measurement of `tutor`; the rule and its thresholds are `canvas`'s own, `src/core/groups.ts`.
- **Marks** — `{stroke_ids, snapped_box}`, as in the study: the model's box takes the strokes of its submission by a rule in integers, and stands around those of them that are visible now. There is no text canvas, and so no mark by words.

— *Why:* the sources — MathTrail's [canvas-api@0901af0](https://github.com/mathtrail/canvas-api/tree/0901af0), [tutor@231bf8b](https://github.com/altnovatrail/tutor/tree/231bf8b), sources 1.4 and 4.1.
- **The units of the sheet** do not depend on the screen, as in canvas-api. One constant page gives the same zones of slots and the same samples on any device, and the module format needs no parameter for it.
- **The page at the origin.** The sheet grows right and down, so whatever lies on the page keeps its units however far the learner writes.
- **The reach.** The rules of the groups, the crop and the marks count in whole tenths of a unit, and a bound keeps their numbers small and a history's numbers sane, whatever a history from outside holds.
- **The crop by A3** evens out handwriting: the model sees digits about as high as the module asked, however large or small the learner wrote and whatever the screen. Empty margins and large digits would give extra pixels, and at Anthropic and OpenAI the tokens of an image grow with its size.
- **The fractions of the crop:**
  - the providers name the place differently: Claude in pixels of the image after its own downscaling, Gemini in fractions 0–1000, and OpenAI has no box format. Only the adapter of `tutor` can recompute the place after the downscaling: only it sees that downscaling;
  - fractions mean the same for any image — for the crop of the sheet, and for that of a task from paper. So the observation — the shared type of `tutor`, `module-kit` and eval — does not depend on the canvas kind;
  - only `canvas` knows where the crop lies on the sheet. The server does not need `sheet_box`, and less data goes out, as `spec` keeps data to a minimum;
  - the study's example is built the same way: the fractions are «внутреннее соглашение», and by `sheet_box` «устройство возвращает рамки на лист».
- **Groups by space and time** — as in `tutor`: a stroke added later beside an old entry becomes a group of its own and does not merge with it. The labels in the samples of `canvas` and in the measurement of `tutor` are built by one rule. The price accepted: the same strokes written in another order give other groups, and the partition carries a rough sign of the process — by the study's scale of risk, the group boxes are then nearer to (b) than to (a). The crop's scale does not depend on the groups: it is set by the stroke bundles.
- **Marks by strokes** — a mark holds on to its content, not to a place on the screen.

— *Rejected:*
- **the whole page on the screen** — on a screen wider than it is tall, the page would be fitted by height, and the grid's cell would shrink;
- **the page's size as a setting of the module** — an extra parameter of the module format, on which the zones of slots would depend;
- **several pages** — the crop and the groups would know about pages, and canvas-api managed with one sheet;
- **a sheet with no bound** — the rules' whole numbers and a history's would have none;
- **the whole sheet as the picture for checking**, as in canvas-api, — the scale of the digits would depend on the handwriting, and empty margins would cost tokens;
- **a crop without scaling** — the same dependence on handwriting;
- **units of the sheet in the observation**, with the transform in the adapter of `tutor`, — `tutor` would get `sheet_box` with the work, and the observation would depend on the canvas kind;
- **fractions, but `api` turns them into units of the sheet** — `api` would get `sheet_box` and would know the sheet's geometry;
- **groups without time** (as the study has them) — the bounding boxes can be derived from the picture itself, but the groups of `canvas` would diverge from the groups of the measurement of `tutor`, and what was added later would merge with the earlier writing;
- **rules of groups of their own for the device and for the runner** — the labels in the samples and in the measurement would diverge.

— *Revisit:*
- the groups — by the findings of the measurement of `tutor`, which compares labels and a bounding box, so far only on Claude's models;
- the page — if a task's zones need more than one page.

— [architecture.md](architecture.md), the sheet's logical coordinates; `src/core/sheet.ts`, `screen.ts`, `history.ts`, `geometry.ts`, `crop.ts`, `groups.ts`, `marks.ts`, `tracing.ts`.

**R07. The canvas enters its consumer as a web component — one element `<novatrail-canvas>` for all it shows, without a framework and with an open Shadow DOM. It gets data by properties, gives the work for checking and the picture of the work by methods, and the writing history by a property and an event. The types of the agreement with `app` are `spec`'s, and the package declares only its own.**
- **The element.** One element shows a task on the handwriting sheet, the one canvas kind the format has, a task on the tracing paper, a widget on it and a worked example, by the property the consumer gives. A new kind would come with a new version of the package, released before the module that takes it. It registers when its entry point is imported, and the DOM-free part is a separate entry point, `@altnovatrail/canvas/core`, which is imported in Node too and gives the types of data, `replay` and the page's size `SHEET`.
- **It gets**, by properties:
  - `task` — the task's open view, in the format's names, in snake_case; the element shows the statement above the sheet, and the task's field `canvas.tools` says which tools to show; `paper` is a task on the tracing paper, `workedExample` a lesson's worked example, `widget` a module's widget, each with the state `app` keeps of it beside it;
  - `manifest` — the open view of the module manifest, from which it reads the module format version, the digit height on the crop and the explanation language in which the statement is;
  - `media` — a function that gives a promise of a media file `Blob`; a picture is named by its path from `media/`, and a task by its full ID;
  - `history` — the writing history;
  - `marks` — the tutor's marks of one submission together with its context, the numbers of the crop and the groups;
  - `tool`, `"pen"`, `"eraser"`, `"select"` or `"hand"` — what the primary button does; the pen's eraser erases with any `tool` but the hand;
  - `pens` — the learner's settings of the pen and the eraser.

  The language comes from the attribute `lang` on the element itself: the element watches it and labels its own buttons by it, and the row of buttons sets itself the language of its labels, since a screen reader reads English labels under another language in English. The theme is CSS variables of the names `--novatrail-canvas-*`: the paper, the ink, the grid, the marks, the accent, the bar's glass. Three attributes more change the element: `tools-hidden` takes its buttons out of sight, `paper-hidden` all of the sheet but its grid, and `unstyled` writes without the pen's settings.
- **It gives:**
  - `history` — the writing history, by the same property;
  - the event `historychange` — a `CustomEvent` after each action on the sheet, whose `detail` is the new events of the history and the number of the first of them;
  - the asynchronous method `exportWork()` — the PNG of the crop and the context of the submission with a digest, and `null` for a sheet without strokes, a task on the tracing paper's too;
  - the method `exportPicture(): Promise<Blob>` — the PNG of the strokes its surface shows, with no condition, for `StoredWork.picture`;
  - an event for each thing the learner changes with the element's own controls — the tool, the pens, the grid, the tracing paper, the demo, an option, a mark pressed — and for what its widget says: `CanvasEventMap` names them all. What the consumer sets by a property sends none;
  - the commands `undo()`, `redo()` and `clear()`, which its own buttons call.

  The element sends the events from itself, and they bubble. It sends no event `speak`: there is no text canvas and no "listen" on the canvas.
- **The context of the submission** — `sheet_box`, the group boxes and the table "label → stroke IDs" — is held by `app`, not by the canvas, and is returned only to the element that gave it: another's is a `TypeError`. `sheet_box` and the table do not go to the server, which works in fractions of the crop, and whether the group boxes go is Т-31.
- **The types.** The agreement with `app` is `CanvasElement` of `@altnovatrail/spec/canvas`, which `spec` writes by hand: the properties, the methods, the events, the writing history, the work, the context of the submission with its parts, `media` with `Media`, and the marks `Marks`, `Mark` and `Anchor`, which `spec` checked against the message `Mark` of the contract `novatrail.api.v1`. The element's class is `implements CanvasElement`, and the package adds the element to `HTMLElementTagNameMap` and its events to `GlobalEventHandlersEventMap`, by `extends CanvasEventMap`. The package has no declarations of its own of the agreement's types: both entry points give `spec`'s types under their names — the same types, as they give `Manifest` and `WorkedExample` —, the types of data, the writing history and the context of the submission with its parts, and the element's entry point also `CanvasElement`, `CanvasEventMap`, the types of the events and of the work, `Filled`, `Tool` and `Media`. A consumer takes them from either package, and [README.md](README.md) shows `spec`'s path, which is how `app` takes them. The package's own are only what the agreement does not name: `undo()`, `redo()` and `clear()`, the task and the canvas with the temporary `canvas.tools` (Д5), `Crop` and `GridKind`. Through `CanvasElement` there is no field `canvas.tools`, so a task literal with it is a type error there, and through `NovatrailCanvas` it is not.

The design is in [architecture.md](architecture.md).

— *Why:*
- **A web component:**
  - the package has several consumers — `app`, the samples page, the site, the card of the MCP channel —, and the framework of each is decided by its repository;
  - `app`'s framework is `app`'s to choose, and the part of the canvas on the page needs no framework: the drawing engine is code of our own on the browser's API;
  - React 19 and Preact take the element by themselves. React 19 "passes all tests on Custom Elements Everywhere", and Preact: "Preact fully supports Web Components" (sources 3.3).
- **One element.** What a task is solved on is the module's choice for each task, and how it is shown is code of the platform, not of a module. `app` holds one element whatever comes.
- **Shadow DOM.** The styles of the page and of the element do not touch each other. The price: ARIA references by ID do not leave the shadow root, so everything they refer to lives inside the element.
- **Properties, methods and events.** `app` saves the history after each action, so it comes by an event. `app` asks for the crop on "Check" and for the picture when it stores the work, so they are given by methods. `app` holds the context of the submission: the canvas has no data of its own.
- **Media files are `Blob`:** the canvas calls no one over the network.
- **The types are `spec`'s.** These data travel between repositories, and the formats and the agreements that repositories share live in `spec`, from whose releases the code takes them. `interface.check.ts` and `entry.check.ts` hold the types of the entry points identical to `spec`'s, with `readonly` and optional fields, and the trial consumer takes the agreement's types from `spec`.

— *Rejected:*
- **a component of the framework of `app`** — it would decide for `app`, which chooses its framework itself, and would carry the framework into the samples page and into the second build, though the canvas does not need it. Were the second consumer's framework another, `app`'s build would carry two frameworks;
- **a mount function** — every consumer would write the mounting, unmounting and cleanup itself, and each framework would need a binding of its own. A web component gives this by the browser's means;
- **a Preact component in the wrapper `preact-custom-element`** — it would carry Preact inside the canvas, which needs no framework;
- **an element of its own for each canvas kind** — `app` would choose the element itself and would be edited with each new kind;
- **the page's shared DOM** — the styles of `app` could shift the canvas's layers, and the canvas's styles would touch `app`;
- **media files by URL** — the canvas would go to the network itself;
- **the context of the submission in the canvas's memory** — the canvas would hold data of its own;
- **one entry point, and the element registers when it is imported** — the DOM-free part could not be imported in Node, where there is no DOM to register the element in;
- **entry points without the agreement's types**, so that a consumer would take them only from `spec` — there would be one path, but the tests, `demo/` and the consumer of `core` would have to import the same type in a new way, and the entry points already give `Manifest` and `WorkedExample`.

— *Revisit* — if one page needs two versions of the package: the element's name is one for the whole page, and registries of names for shadow trees were not checked here.

— *Consequence:*
- `package.json` — two entry points, the element and `core`;
- `src/element/index.ts` — the element, its properties, methods and events, `implements CanvasElement`, and the additions to `HTMLElementTagNameMap` and `GlobalEventHandlersEventMap`;
- `src/core/index.ts` and `src/core/marks.ts` — the types of `spec` under their names, and `replay`;
- `src/element/interface.check.ts` and `src/core/entry.check.ts` — the identity of the types with `spec`'s; `src/element/consumer.test.ts` — the trial consumer;
- `src/element/labels.ts` — the labels and names are inside the element;
- `src/eval/` — the sample takes the writing history and the crop in the same form in which the element gives them;
- `page/` — the samples page is a build of its own of the same element;
- [README.md](README.md) — the path of the types from `spec`;
- [architecture.md](architecture.md) — the design of the element and what `app` has to do: it holds the context of the submission itself.

**R08. The package comes out on npm — `@altnovatrail/canvas`, in the scope of the organization `altnovatrail`. Everything that `canvas` puts out is the files of one GitHub release with the signature of the shared `release.yml` of `.github`: the package, the synthetic samples and their list, the build of the samples page, the generator of a module's eval set, the license and the sums. The same file of the package goes to npm — by a step of the same shared release, through trusted publishing, without a long-lived token.**
- **The release** comes out by itself, after CI on `main` and by the button. The `release.yml` of `canvas` calls the shared one by the SHA of its release, and the shared one gives a release only if the paths it is built from have changed. The line is `RELEASE_LINE` in `.github/workflows/release.yml`, and the comment beside it says which module format the element reads. A line is raised when a release stops accepting what the release before it accepted — a format version or another input of the contract —, and a new line's first release is `v<line>.0`: the recipe `release-version` takes the line's next patch.
- **The files** are written by `release-files <version>` in the stage `toolchain-core`, six and `SHA256SUMS`:
  - `altnovatrail-canvas-<X.Y.Z>.tgz` — `npm pack` packs it from a copy of what it takes — `lib/`, `package.json`, README, LICENSE and NOTICE —, and the tree's `package.json` stays `0.0.0`. `scripts/release.ts` checks the very archive released, by the output of `npm pack --json`: the package's name, the version, the file's name — what the shared `release.yml` looks for —, and that it holds only the build; the recipe takes the file's name from this check;
  - `synthetic-samples_v<X.Y.Z>.tar.gz` — flat, one JSON per sample —, and its list `synthetic-samples_v<X.Y.Z>.tsv`, what each sample shows;
  - `samples-page_v<X.Y.Z>.html` — built by `node scripts/page.ts dist <number>`, with the text sets in force and the license notices inside. It takes the text sets from the copy of `spec`'s release file of the legal texts in `tasks/`, on the day of the build in UTC, or on the day of `SOURCE_DATE_EPOCH` to repeat a build, and the tasks from the copy of the open views of a release of `modules` in `tasks/`. `ci-licenses` checks both on every pull request, and `LEGAL_FILE` and `MODULES_FILE` hold their sums: `release-files` downloads nothing, the synthetic samples and the page take one path of the file, and a pull request builds the same page as a release;
  - `synthetic-module_v<X.Y.Z>.mjs` — the generator of a module's eval set, written after the page;
  - `LICENSE`.

  The recipe takes a number of the form `v0.1.0`, as the recipe of `module-kit` does — strictly `v<major>.<minor>.<patch>`, without leading zeros and without a suffix —, and writes it without `v` as the package's version. Each file has a cosign signature, with its bundle beside it. `dist/` is given to these files only. The same commit gives the same sums on the same day — `npm pack` pins the time and the order of the files —, and the recipe prints `SHA256SUMS` to the log, so that the build can be repeated and checked. The release's description begins with a paragraph about the page and about the IP address, which the job `notes` of `canvas`'s own `release.yml` puts there.
- **The paths** are what the consumer gets, by the rule of the template of `.github`'s calling `release.yml`: «в перечне то, что получит потребитель». They are the package's code, `src/*.ts` without `*.test.ts`, `*.fixture.ts` and `*.check.ts`; `package.json`, `tsconfig.base.json` and `tsconfig.build.json`; `justfile`; README, LICENSE and NOTICE, which go into the archive; the whole `.devcontainer/Dockerfile`, whose stage `toolchain-core` holds Node and the npm that packs the archive, for a path names no stage; `release.yml` itself, so that a change of `RELEASE_LINE` gives a release; and what the synthetic samples, the page and the generator are built from: the page's sources, template and kept notices, its builder with the readers of the legal texts and of the open views, the policy and the notices, the programs of `tsconfig` whose options Vite reads, the script of the archive, the generator's code, its entry point, its builder, the shared helpers of the notices and `tsconfig.node.json`, the files of `tasks/` and the lock file, whose packages write each synthetic sample's JSON. The package alone needs no lock file in the list: it does not go into the archive, and the compiler is pinned by an exact version in `package.json`.
- **The probe.** Our own `release.yml` runs on each pull request too, with `publish: false` — `publish` is `true` everywhere but `pull_request`. The shared `release.yml` then builds the files, signs them and checks the signatures, and the npm step checks the archive and makes a trial publication; nothing goes out either to a GitHub release or to npm. So each change of the paths is tried before it is released. After CI on `main` our own `release.yml` runs only if CI passed: with `publish: false` the shared job does not ask this. The key `permissions` raises the write permissions in a Dependabot pull request too: "You can use the `permissions` key in your workflow to increase the access for the token" ([GitHub Docs at 33b1f4a](https://github.com/github/docs/blob/33b1f4a/content/code-security/reference/supply-chain-security/troubleshoot-dependabot/dependabot-on-actions.md)).
- **npm** gets the same `.tgz` by the same run, from the npm step of the shared release, which the input `npm-package: "@altnovatrail/canvas"` turns on for every event. The trusted publisher is `canvas`'s `release.yml`, and tokens that bypass 2FA are forbidden. The registry takes the archive by OIDC from a reusable workflow of another repository, and npm creates the provenance itself: the certificate names `.github`'s shared `release.yml` at the SHA of its release, and the SLSA predicate names `canvas`'s `release.yml` on `main`. The trusted publisher's setting allows staged publishing — npm creates every new setting so — and direct publication too, `--allow-publish`, and the step publishes directly. The bug npm/cli#9969 — the registry refuses the exchange for repositories with an immutable subject of GitHub's OIDC token — is open, and `canvas` has such a subject, but the exchange goes through for it (sources 7.2; npm's `trusted-publishers.mdx` at [7e98ab4](https://github.com/npm/documentation/blob/7e98ab4d9c17afad7157be171a684bbeffbaa53f/content/packages-and-modules/securing-your-code/trusted-publishers.mdx), `npm-trust.md` of [npm/cli v11.19.0](https://github.com/npm/cli/blob/v11.19.0/docs/lib/content/commands/npm-trust.md)).
- **How they are taken:**
  - `app` — an exact version from npm, and during development a working copy by a link;
  - the samples page's build — the same package, with the contract's types from `spec`: the page is a consumer, as `app` is;
  - the CI of `tutor` — the archive of the synthetic samples by tag and sum, with its bundle;
  - an adult — the build of the page from the release's page.
- **Signature.** The signature of the file itself ties the version on npm to the signed release: the archive from the registry is the same bytes as the release file `altnovatrail-canvas-<X.Y.Z>.tgz`. The consumer checks it by `spec`'s recipe `release-verify-npm` in the CI of the pull request that changes its lock file: the signature by the bundle of this file in the release, and `integrity` by the checked bytes. The recipe accepts the files of `canvas` only if the shared `release.yml` of `.github` signed them, on a call of the `release.yml` of `canvas` from `main` at the tag's commit, with immutable releases and the ruleset of the tags `v*` turned on. In `canvas` both are on: the ruleset `v-tags` — `refs/tags/v*`, the rules `update`, `deletion` and `non_fast_forward`, without bypass — is the same as in `module-kit`. `SHA256SUMS` is not needed for this check, but it stays a release file: by it the build is repeated and checked.

The design — [architecture.md](architecture.md).

— *Why:* the comparison of the registries is in [architecture.md](architecture.md) (GitHub Docs at cca0c9d, [authenticate-packages.md](https://github.com/github/docs/blob/cca0c9d7299f760587d6601bd96acfd2f5cb8929/data/reusables/package_registry/authenticate-packages.md) and [packages-classic-pat-only.md](https://github.com/github/docs/blob/cca0c9d7299f760587d6601bd96acfd2f5cb8929/data/reusables/package_registry/packages-classic-pat-only.md); [npm/cli v12.2.1](https://github.com/npm/cli/tree/ae98c62586b6fea44114f72e249e246a2981de70) and [npm's documentation at 4e8e03b](https://github.com/npm/documentation/tree/4e8e03b978033529bf8f50d74305b29939eb022c); sources 7.2).
- **npm** passes the criterion the registry was chosen by — by an exact version and without a token, for the authors of widgets too:
  - anyone installs a public package in a scope — "Scoped public packages can be downloaded and installed by anyone";
  - a version does not change — "Registry data is immutable" —, and its number is not reused;
  - an organization for public packages is free;
  - trusted publishing does without a token and gives provenance.
- **The same file.** npm checks the registry's signature and the provenance, but not which workflow built the package. So the file itself holds the tie of the package to the signed release, and the lock file's sha512 is checked against the signed bytes.
- **A step of the shared release:**
  - publication is the same for all repositories with packages on the shared release, and `.github` holds what they share;
  - OIDC needs no secret, and the shared workflow takes none;
  - from a reusable workflow, npm checks the name of the calling workflow. The provenance certificate, by Fulcio's rule, names the shared `release.yml` in its SAN, as the cosign signatures do.
- **One release.** `app`, the CI of `tutor` and an adult take one version by one tag, and each release carries all the files `canvas` has. The page and the synthetic samples are not packages: they are downloaded as files, as `tutor`'s CI asks. So a release for the page alone is a new version on npm too, by the same step.
- **A release is irreversible.** An immutable release cannot be replaced, and a number that npm has once taken cannot be returned: "Once package@version has been used, you can never use it again" ([npm's `unpublish.mdx` at 4e8e03b](https://github.com/npm/documentation/blob/4e8e03b978033529bf8f50d74305b29939eb022c/content/policies/unpublish.mdx)). The shared `release.yml` allows the probe itself: "A run that publishes nothing may run anywhere: a pull request tries a change that way" ([`release.yml` of `.github` v0.1.38](https://github.com/altnovatrail/.github/blob/v0.1.38/.github/workflows/release.yml)). With `npm-package` it checks the archive by the same code that later publishes — `package.json`, the registry and a trial publication —, and the own check of `canvas` is the one that the local build sees too.
- **The paths** are by the rule of the template: for Go the list holds the whole Dockerfile, because Go is pinned there, and in `canvas` npm packs the archive from the same stage.
- **The line.** In versions 0.y.z, y carries a change of behaviour — that is how `spec` compares module versions too —, and the number tells a consumer that what the release before took is no longer accepted.
- **A package's first version** goes to npm by hand, with the same release file, checked: a trusted publisher is set up only for a package that is in the registry, and the shared `release.yml` checks the registry before the GitHub release, so for a package that is not there a run with `npm-package` stops and the release does not come out at all.

— *Rejected:*
- **GitHub Packages** — a token is needed even to install a public package, and only a personal access token (classic);
- **GitHub releases only** — npm 12 closes installation by a link by default:
  - a project would need `allow-remote=root`;
  - a package that itself depends on a NovaTrail package by a link would need `all`;
  - in npm 11, which comes with Node 24, installation by a link is still open, but it is already being closed;
- **a publication job of our own in the `release.yml` of `canvas`** — a copy in every repository with packages. It too needs an edit of `.github`: the shared `release.yml` has no outputs — neither the version nor a sign that the release came out;
- **staged publishing** — the author with 2FA approves each version, and the release waits for a person again, while it must come out by itself;
- **publication of each version by hand** — the release waits for a person the same way, and the step can be forgotten;
- **a long-lived npm token in the secrets** — the shared workflow takes no secrets, and npm will remove direct publication by a granular token in January 2027;
- **`npm publish` from the tree** — npm would build its own archive, not the one signed in the release;
- **the page and the synthetic samples as npm packages** — they are taken as files: an adult without npm, the CI of `tutor` by tag and sum;
- **separate releases for the page and the synthetic samples** — one version of `canvas` would have several tags;
- **paths without README and the Dockerfile** — the README in the npm archive would lag behind until a version with code, and a new npm in the image may build the archive otherwise: the template's rule would be broken;
- **the lock file in the paths for the package** — each raise of a development tool would give a version, and the lock file does not go into the archive;
- **the filter `paths` on `pull_request`** — it would repeat the list in another syntax, and a run of a change outside the list ends as soon as the number is computed;
- **the probe only on `main`, as in the template** — the first probe would come with the merge, and `main` would be the first to see an error of the recipe;
- **a trial pull request without a merge, like the probes of `.github`** — nobody would check between releases that the recipe has not broken;
- **checking an archive built from the root instead of the one released** — `scripts/package.ts` looks at `npm pack --dry-run` of the tree with the version `0.0.0`, and what goes out is a copy with another version;
- **keeping the line when a release stops accepting a format** — nothing might break, but the number would not say that the older manifest is no longer accepted.

— *Revisit:*
- if `spec` chooses another registry for the UI packages;
- if versions without edits of the code — a raise of a tool changes `package.json`, tasks edit README, and Dependabot the image — become noise for `app`, which takes the package;
- if `canvas` gets pull requests from forks: they have no write permissions and no OIDC, and the probe does not start there. It is not in the ruleset and does not hold the merge;
- when the samples page moves to the hosting of the build of `app` (Т-17).

— *Consequence:*
- `package.json` — the name `@altnovatrail/canvas`, the field `repository`, which npm checks, and the folder of the package's build, `lib/`, outside `dist/`; `.npmrc` and the stage `toolchain-core` of `.devcontainer/Dockerfile` follow the agreement of `.github`'s TypeScript wrapper;
- `.github/workflows/ci.yml` — the calling job of the TypeScript wrapper, by its release's SHA, and the ruleset of `main` requires its five checks "TypeScript / …";
- `.github/workflows/release.yml` — `RELEASE_LINE`, the paths, `publish`, `npm-package` and the job `notes`;
- `justfile` — `release-files`; `scripts/release.ts` — the check of the released archive;
- README.md — the Release badge and the badge of the release number; [docs/README.md](README.md) — the installation by exact version and the check by `release-verify-npm`;
- [architecture.md](architecture.md) — publication and release;
- `tasks/` — the copies of the open views of a release of `modules` and of `spec`'s file of the legal texts.

**R09. The sample file is the eval protocol's message `Sample`: what it holds is set by the purpose and by who wrote, and the provenance — a person or synthetic — does not change the composition. The writing history, with no pressure, is only in a measurement sample by an adult, and eval-set samples and child samples hold the final geometry of the visible strokes, with no time, pressure or order of writing. Synthetic samples come out in every composition. All of them hold the strokes' styles, crops at the eval's heights and at the module's, which `canvas` draws, the stroke groups, the markup and a reference to the task with no key. About the person — the purpose, who wrote, the consent's text version and, except in the eval set, a random writer code.**
- **Three fields** set the file's composition and where it may go:
  - **purpose** — the measurement or the eval set. An eval-set sample goes by a pull request into `modules` and is published under Apache-2.0, and what is published in a module cannot be withdrawn. A measurement sample by an adult stays outside git, with the measurement's organizer;
  - **who wrote** — an adult in their own hand, an adult imitating a child's, or a child. A child only with the purpose "measurement". Their sample is on a separate form a parent or guardian signs, lies outside the repositories, with no pull request, for two years from the session, in the operator's closed bucket, which only the measurement's organizer sees. It goes to no AI until the work of a child under 13 is admitted to the provider, and `tutor`'s runner holds this by the field;
  - **provenance** — a person or synthetic. A synthetic sample has a seed, and its ID is `synthetic-<seed>`, while a person's sample has an ID of 12 random characters. Synthetic samples come out in every composition, and `tutor`'s CI checks that its runner reads them all.
- **Composition:**
  - **a measurement sample by an adult** — the writing history as the element gives it, with no pressure. A stroke is an ID, a pointer type, its style if it was written with one, and points: x, y and time, in the order of writing. Erasures, cuts, clearings and undos come with their time; a move or a scale of Select is an erasure and a writing of the new strokes, and a copy the writing alone, for the protocol has no event of Select. Time is whole milliseconds from the sample's first event, with no date, and coordinates are units of the sheet to a precision of 0.1, rounded as `round(10 × v)`, a half up. A history with an act of the tutor, a step of a lesson moved on or a mark of the program gives no sample: a `TypeError`;
  - **an eval-set sample and a child sample** — the final geometry of the visible strokes. Points go along the stroke's length, a stroke's direction is canonical, and strokes are numbered by place. It holds each stroke's style, and no time, no pressure, no order of writing and nothing erased. On the scale of A4 of the study "A child's handwriting on the canvas and the AI tutor" («Рукопись ребёнка на канве и ИИ-наставник») this is class (b): the division into strokes and the split into groups remain;
  - **in all of them** — the crops, each with its own parameters; the stroke groups — boxes in fractions of each crop and a table "label → stroke IDs"; the markup; the reference to the task; the versions; the consent's text version.
- **The order of computation**, in the module `src/eval/`:
  1. the groups and the table of boxes are built on the raw history, by space and time, and the labels are given by place: by the top of the group's rectangle, then by its left edge. The rule computes in tenths of a unit and whole milliseconds, as the sample rounds, so on the recorded history it gives the same groups;
  2. in eval-set samples and child samples the strokes are numbered anew, by place, and the table of groups and the markup move to the new numbers;
  3. the points are rounded, and in eval-set samples and child samples also resampled: in the canonical direction, along the stroke's length every 0.25 unit, keeping the ends and the points the stroke's box rests on;
  4. `h_med` is computed from the recorded geometry, the boxes from the groups, and for each crop D, `s`, `sheet_box`, the width and the height. All of it goes into the file, and the runner will repeat the boxes from what is recorded.

  The crop computes in tenths of a unit, as the sample writes, so a measurement sample's crop matches the crop that `app` sends byte for byte. In eval-set samples and child samples the crop's numbers are the same as from the history, since the resampling keeps the stroke's extreme points, and the step is taken such that no difference shows on the crop.
- **The crops** are drawn by `canvas` on saving — at each digit height that the eval protocol names, `CROP.heights`, and at the module's digit height, the working one, at which `app` sends the crop. The set's shared numbers are the box of the points and `h_med` in tenths. Each writer of the file draws the crops from the strokes the file holds, and `spec`'s check computes them again. The states — after a line and a pause in a line — are drawn by the runner, from the writing history. So only measurement samples by adults have them.
- **The markup** is the protocol's field `markup`: the truth of each answer slot that AI reads — the value as written, or why there is none —, the notes of the slots, and on a sheet the writing parts with their kind, text, strokes, "crossed out", "illegible" and "final answer" and the number of the first error. It holds no scenario of the sheet, no intended text of a line and no expected outcome. After saving the markup does not change. A child sample is marked up by an adult — from the child's words, after writing —, and the file names how the markup was obtained. In synthetic samples the first error is the code's choice by the seed.
- **The reference to the task** is without the key: the release of `modules` by its tag, the module with its version and the digest of its package; the task's ID and, for a templated one, the seed; the digest of the open view, the `sha256:` of its canonical text. The key is with the runner.
- **The versions** are `canvas_version` and `text_set_version`, and in a file that the page did not write, synthetic samples' too, `0.0.0` and `none`. An eval-set sample also has `license: "Apache-2.0"`.
- **About the person** — the purpose, who wrote, the consent's text version and, except in eval-set samples, a random writer code of 8 characters, which the page makes; it takes a code typed in the protocol's shape, 6 to 16. No name, email or GitHub account, no device, browser, screen or language, no date, age or grade.
- **The container** is the message `Sample` of the package `novatrail.eval.v1`, one JSON per sample by the JSON mapping of proto3; the crops are PNG in base64. The code of `@altnovatrail/contracts` writes and reads it, and `spec`'s recipe `sample-check` checks the file.
- **The module is no part of the package:** no consumer of the element writes samples. The example files of `examples/`, one of each composition, hold the code to the format.

How it is built — the sample file in [architecture.md](architecture.md).

— *Why:*
- **The history where it is read.** The measurement needs it: the model must see the course of reasoning, and `tutor`'s runner builds the states by the strokes' time. The course of the pen is biometric data (П-18), so only an adult gives it, for a measurement, outside git. The submitted work carries one crop, and a module's eval set measures what goes in the work. What is published in a module is not withdrawn, and raw strokes with time and pressure are the riskiest class on the scale of A4 of the study. Data — a minimum.
- **No pressure.** No kind of a model's input takes it.
- **The final geometry, not a single crop.** The parts of the markup are sets of strokes, and `tutor`'s runner counts the model's box as a hit on the line of the first error by points: "within the box with a margin of 8 px, most of the visible points are of this very line". Without strokes there is none. The canonical direction and the numbers by place remove the order of writing from the geometry.
- **Groups by time for a child too.** The boxes and the table of groups in a sample must be those `app` sends.
- **`canvas` draws the crops.** The runner compares digit heights "in pairs with 32 px on the same lines". So the comparison runs on one render, and it is the same as `app`'s.
- **The protocol's markup.** The runner reads every sample with one code, and it gets the outcome by the key.
- **The writer code.** In `tutor`'s measurement the lines of one sheet are "linked by the writer", and by the code the runner will also account for the link between the sheets of one writer. Child samples are withdrawn by the code and deleted on schedule: the adult writes the code down beside the consent. The eval set needs no code, and it would link the published samples to each other.
- **A reference without the key.** The canvas gets no task's key; the key lies in the module's package, with the runner. The digest of the open view stays the same whichever release the task came from.
- **JSON of proto3.** `spec`'s contracts are protobuf, and in proto3's JSON mapping bytes are a base64 string.

— *Rejected:*
- **the history in all adults' samples**: the open eval set would forever hold the dynamics of the pen, which the eval set does not read;
- **the history for a child** — class (c) on the scale of A4;
- **only a crop for a child** — without strokes the runner cannot count a hit on a line by its points;
- **groups without time for a child** — the crop would not be the one `app` sends;
- **one field "kind of sample"** — it would mix the purpose, who wrote and the provenance, and synthetic samples are needed in every composition;
- **a random ID for synthetic samples** — one seed must give the same file byte for byte;
- **one crop, with the runner drawing the other heights** — the comparison of heights would have two renders;
- **pressure in a measurement sample**, as the element records it — no kind of a model's input takes it;
- **date, age, grade, device** — no check reads them. A child's band of grades is in the organizer's record, not in the file;
- **a writer code in the eval set**.

— *Revisit:*
- if `spec`'s rule of checking adds the history, the states or the group boxes (Т-31) to the check: eval-set samples are then recorded anew, they cannot be supplemented;
- when the eval protocol changes `Sample`: the file follows it, and `canvas` proposes its own change as a row «For spec's registers»;
- the groups — by the measurement's findings: eval-set samples keep the groups of their own version of `canvas`.

— *Consequence:*
- `src/core/history.ts` and `src/core/recorder.ts` — undo and the clearing of the sheet are written into the history;
- `src/core/groups.ts` — the groups on the raw history, labels by place;
- `src/core/crop.ts` — a crop at any digit height, with its parameters and the groups' frames;
- `src/eval/sample.ts` and `src/eval/resample.ts` — the sample file of each composition; `src/eval/synthetic.ts` — synthetic samples in every composition, the ID from the seed; `examples/`;
- `page/markup.ts` and `page/steps.ts` — the markup and the writer code;
- [architecture.md](architecture.md) — the sample file;
- `tutor` takes the crops and the groups from the sample, and `modules` checks the purpose and "who wrote".

## What `spec` decides

**R10. A question that concerns more than one repository is `spec`'s to decide, and `canvas` records what the answer means for it: of the widget protocol it is the host, of a withdrawal it learns nothing by itself, and when the work is read is not its to say.**
- **The widget protocol** — its messages, versions and conformance tests — is `spec`'s. `canvas` holds the application's side of it, the host, and passes `spec`'s tests of a host.
- **A withdrawn version** of a widget or a module the element does not learn of: it knows neither `api` nor the index and goes to no network. `app` settles it before it gives the element a task or a widget. The samples page's build takes no version the index of its release of `modules` marks withdrawn, and reading the marks of the newest index, as `spec` asks, is Д33; a build already released cannot be changed, so a child's session is held on the latest release alone, and the page says so.
- **When the work is read** is `app`'s: `historychange` carries the writing history for `app` to keep, and the work goes for reading on the learner's action alone. A hint the learner asks for is `app`'s button too.

— *Why:* the same questions stand before `app`, `api`, `modules` and the widgets, and an answer of `canvas`'s own would be a second one.

— *Rejected:*
- deciding the protocol or the withdrawal here;
- an element that asks the index itself: the canvas would have a network of its own and data of its own.

— *Consequence:* `src/core/widget.ts`, `src/element/widget.ts`; `scripts/modules.ts` and `page/texts.ts`; `run/QUESTIONS.md`, whose rows «For spec's registers» carry such a question out; [architecture.md](architecture.md) — the widget host, publication and release.

## The samples page and its purposes

**R11. The samples page: the purpose is chosen on the page itself, and the page takes no consent. It shows the notice of the purpose and writes into the file the version of the purpose's text set, and the written consent is a signed form, which the organizer accepts before the first sample or session. A purpose — the measurement, the eval set, a child's session — is open only with a text set of its own in force. The age is a declaration «мне 18 лет или больше, и по законам места, где я живу, я вправе заключить этот договор», and the writer code is one per person.**
- **The purpose** — the measurement or the eval set, or below them a child's session — is chosen on the page, at each opening and before writing, and the page does not remember it. There is one build, the release's file, for adults' and children's samples alike.
- **The text set** — a set of the part `legal` from `spec`'s release file, `LEGAL_FILE` of `scripts/legal.ts`: the samples page notice and the consent form. Each purpose has its own — `measure`, `eval-set` and `child-sample` —, with its own version, which does not depend on the language. The file gets the version of the purpose's set as the "consent's text version": the ID and the number joined by a hyphen, as `measure-1`. The author puts a version in force. The text in force is the English one, and the page shows its gist in its own language.
- **Consent — as in MathTrail's canvas-api:**
  - the page takes no consent: it shows the notice of the purpose;
  - the written consent is a signed form outside the page. The organizer accepts it before the first sample or session, and the person declares on the page that this is done;
  - what holds this is not the page but the acceptance of files and the checks by the fields. The measurement's organizer, `tutor`'s runner and `modules`'s CI check the version of the text set and "who wrote". The page is a barrier of the interface, not a boundary, like the PIN of the grown-up mode.
- **A purpose with no set in force** on the day of the build is closed in it, the measurement too, and the page says why. Which sets are in force is `spec`'s file's to say, and `scripts/legal.test.ts` holds it. A set for tests exists only in the tests and in a page of version `0.0.0`: the release's paths do not take it, and it does not go into a release.
- **The age** is a declaration, with no year of birth; it does not change the sample file's composition. "Adult" in `spec` is the category "18 and over". Whether this is enough for consent and for a license to one's own work in every country is a legal question, which the author decides on Claude's analysis.
- **The writer code** is one per person, and only in the measurement and the child's session. The page makes it but does not remember it: the person enters their code or asks for a new one. The adult gets the child's code in advance, without the child, and writes it into the consent form, and the organizer accepts the form with the code already in it. In each session the adult enters this code: a session does not begin with a new one. The code is a pseudonym, not anonymity.
- **What the page remembers** about people — nothing: no codes, no purpose, no declarations. It asks for all of this at each opening.
- **Where the file goes** the page says once it is saved: to the organizer, by an upload link that works for 12 hours at most, and then off the device. An eval set's sample the organizer brings into `modules`; a child's never becomes a pull request.
- **The texts.** The page's own words are its code, `page/texts.ts`, and the texts of the notice and of the consent are `spec`'s. The platform has no lawyer: legal questions are decided by the author on Claude's analysis.

How it is built — the samples page's steps in [architecture.md](architecture.md).

— *Why:*
- **The purpose on the page.** The measurement and an eval set are written on the tasks of the same release of `modules`, so the source of the tasks does not set the purpose. A second build for a second purpose is what `spec` rejected for children's samples, which are made with the same page. And a choice at each opening keeps one from publishing out of habit what was written for the measurement.
- **The notice and the form.** A mark on a page that anyone can download can be set by anyone. canvas-api decided the same: «`POST /v1/me/consent` только отмечает, что уведомление прочитано», and the operator confirms the consent by a signed form ([canvas-api@0901af0, `docs/decisions.md`](https://github.com/mathtrail/canvas-api/blob/0901af0/docs/decisions.md)). The version in the file links the sample to the text the person saw.
- **The form before the first sample.** In canvas-api «до `verified` профили детей и холсты не создаются» ([canvas-api@0901af0, `docs/decisions.md`](https://github.com/mathtrail/canvas-api/blob/0901af0/docs/decisions.md)): data appear after the consent, not before it.
- **Closed without a set in force.** The person would agree to a text nobody has approved. For an eval set nothing could be mended: a pull request publishes a sample at once, and it cannot be removed afterwards. Even after the history is rewritten, the commits stay accessible "through any pull requests that reference them", and GitHub Support does not delete data that are not secret ([GitHub Docs at efd4783](https://github.com/github/docs/blob/efd4783/content/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository.md)).
- **A declaration, not a year of birth.** So `spec` confirms an adult's age, and so it was in canvas-api: «отметка 18+ при согласии» ([canvas-api@0901af0, `docs/privacy.md`](https://github.com/mathtrail/canvas-api/blob/0901af0/docs/privacy.md)). A year of birth is superfluous data, and the page cannot check it anyway.
- **The code per person, not per device.** By the code the runner accounts for the link between the sheets of one writer, and by a child's code the consent is withdrawn and the samples are deleted on schedule. On a shared tablet a device's code would be shared, and a consent withdrawal by it would touch other people's samples, and a person with two devices would have two codes. The page remembers no codes, so on a shared tablet no one will see or choose someone else's code. The child's code comes before the form: the form is accepted before the session, and the code must be in it by then.

— *Rejected:*
- **the build sets the purpose** — by the source of the tasks or by a parameter: the first tells the purposes apart by what they share, the second means two builds, where the release carries one;
- **a mark on the page as the consent itself** — anyone can set it, and both samples to publish and a child's need a written consent;
- **the page says nothing of consent** — the person would not learn what is in the file and where it will go;
- **a purpose opened on a draft text**, be it for the author's own samples alone — samples would be written without a consent text in force; the author writes theirs as a volunteer, with a form;
- **a year of birth** — superfluous data;
- **a code per device** — it mixes people on a shared device;
- **the page remembers codes and offers "this is me"** — on a shared tablet someone else's code is visible, and it can be chosen;
- **the page makes the child's code in the first session** — by then the form has already been accepted, and it has no code;
- **a code from the organizer** on the form — the page makes the code, as the sample file holds it.

— *Revisit:* if the page moves to hosting (Т-17) — what it says about the IP address.

— *Consequence:*
- `page/` — the choice of the purpose, the writers' codes, "who wrote" for each sample, the barriers by the text sets; `page/sets/test/` — the set for tests;
- `scripts/legal.ts` and `scripts/page.ts` — the sets of `spec`'s file on the day of the build; a set newly in force opens its purpose with the move to `spec`'s tag, with no change of the page's code;
- `.github/workflows/release.yml` — its job `notes` puts at the start of the release's description, once the shared `release.yml` has written it, a paragraph on the page, with what GitHub sees of whoever downloads it;
- **`tutor`** — the runner checks the version of the text set and "who wrote"; **`modules`** — its CI too;
- [architecture.md](architecture.md) — the sample file, the samples page's steps.

## The package's code, tools and tests

**R12. The code of `canvas` is the package `@altnovatrail/canvas` at the root of the repository, on npm, which comes with Node. It has two entry points: `@altnovatrail/canvas` — the element, `@altnovatrail/canvas/core` — the DOM-free part. The build is `tsc` into `lib/`, formatting and linting are Biome, the tests are Vitest in Node and in Chromium, WebKit and Firefox. The recipes `ci-lint`, `ci-test`, `ci-engines`, `ci-vuln` and `ci-licenses` follow the contract of the TypeScript wrapper, the licenses are checked by `spec`'s recipe, and the versions, each exact in `package.json`, are the latest of those released no later than three days before the installation, but for those that `spec` or another package sets. The shared workflows of `.github` are on one release.**
- **The package** — `package.json` and the lock file at the root, and `.npmrc` sets `ignore-scripts=true` and `save-exact=true`, as the contract of `.github`'s TypeScript wrapper asks:
  - `exports`: `"."` leads to `lib/element/index.js`, which registers `<novatrail-canvas>` on import, and `"./core"` to `lib/core/index.js`, with no DOM. Each entry point has its own declarations. `sideEffects` names only the element's entry point: otherwise the consumer's bundler would drop the registration;
  - `name` is `@altnovatrail/canvas`, and `version` is `0.0.0`: the release's recipe `release-files` writes in the number. `repository` is `git+https://github.com/altnovatrail/canvas.git`, which trusted publishing checks. `files` is `lib` and `NOTICE`;
  - `dependencies` — perfect-freehand and rbush, the outline of the ink and the index of strokes of the drawing engine, and `@altnovatrail/spec`, the types of the module format and of the contract with `app`: declarations only, and the package's declarations refer to them. `devDependencies` — the tools: typescript, Biome, Vitest with its browser and coverage packages, Vite, playwright, axe-core and the types of Node and of rbush; `@iconify-json/material-symbols` and `@iconify/utils`, with which `scripts/icons.ts` writes the icons of the row's buttons into `src/element/icons.ts` and writes `NOTICE`; `@altnovatrail/contracts`, the code of `spec`'s contracts and the test vectors of the rules the device and the runner share, which the tests and the sample file take; `@bufbuild/protobuf`, with which the sample file's module `src/eval/` writes and reads the message `Sample` of that code; and ajv, yaml and the readers of Markdown, with which the page's builder reads `spec`'s file of the legal texts. `src/eval/` is outside the package: `tsconfig.build.json` does not build it, and the package is without these dependencies.
- **Versions.** Each is the latest of those released no later than three days before the installation, like Dependabot's pause `cooldown`. `npm install --before=<date>` applies the date to the transitive packages too. Four packages are taken without the pause, at the version that something else sets, and Dependabot does not touch them:
  - `@altnovatrail/spec` and `@altnovatrail/contracts` — at the version of the tag of the submodule `spec/`, and a move to a tag moves them with it: the tag sets the version, `release-verify-npm` checks the signature, and `@altnovatrail/spec` has no dependencies of its own;
  - `@bufbuild/protobuf` — at the version that `@altnovatrail/contracts` pins exactly (its `dependencies` in `package-lock.json`): with another one the lock file would hold two copies, and the sample file's module writes and reads the contracts package's messages with the one that package installs. It moves with `@altnovatrail/contracts`, by a move to a tag of `spec`;
  - `@iconify-json/material-symbols` — at the version a row of spec's COORDINATION.md names, not the latest past the pause: `app` builds in `canvas`, `skill-map` and its own icons at one version of the set, and a raise by each one's Dependabot would let the three drift apart (spec's decision log, [`spec/docs/decisions.md`](../spec/docs/decisions.md)). `just icons` then writes the icons and `NOTICE` by the new set.
- **The build** — `tsc -p tsconfig.build.json` into `lib/`: JavaScript and declarations, and `lib/` is cleaned before the build. The package has no bundler: the consumer's bundler resolves the dependencies. `dist/` stays for the release's files, and the samples page and the generator of a module's eval set are each built into one file by Vite's API, by builders of their own.
- **Types** — three programs of `tsc --noEmit`, each with `lib` and `types` set explicitly. Since TypeScript 6 `types` is empty by default, and `rootDir` is the config's folder.
  - the DOM-free part, `src/eval/` with it, sees only ES2022 — neither DOM nor Node. This holds the promise of the drawing engine and of the element's docking: the DOM-free part is the same in a browser and in Node;
  - the element sees ES2022 and DOM, and so do the samples page and `demo/main.ts`;
  - the scripts, configs, tests, `probe/` and `emulators/` see Node too.

  The negative checks are the files `*.check.ts`, which the build does not take. `document` and `process` in the DOM-free part and `process` in the element must be errors, or else the unused `@ts-expect-error` becomes an error. The root `tsconfig.json` refers to the three programs, and the editor takes a file's own program for it. Imports in `src/` are with `.js`: `rewriteRelativeImportExtensions` rewrites `.ts` only in JavaScript, and would leave `./sheet.ts` in the build's declarations. Node itself runs the scripts, by type stripping, and they import `.ts`.
- **Formatting and linting** — Biome, the set `recommended`, an indent of two spaces, a line of 100 characters, as in the Dockerfile and `spec/tools`. Biome looks only at the code and its configs: not `spec/`, not `.devcontainer/`, not the lock file.
- **Tests** — Vitest, three projects, each with its own `include`: `spec/tools` has tests of its own.
  - `node` — the DOM-free part, the sample file, the scripts, the page's modules, `probe/` and `emulators/`;
  - `browser` — the element, through `@vitest/browser-playwright`, in Chromium twice — with a pixel density of 1 and of 2 — and in WebKit and Firefox. The second Chromium is the same Chromium with `deviceScaleFactor: 2` in Playwright's context: a density that the DevTools protocol sets in the middle of a test tells the test's frame nothing;
  - `forced colors` — the tests of the element in forced colours, in Chromium and Firefox: WebKit has no such mode.

  `headless: true` is set explicitly. This departs from the contract, by which `CI` turns headless on: there is no display either in the container or on the runner, and without it `just ci` would fail in the container. In CI `CI` still keeps `test.only` out.

  After the build `scripts/package.ts` checks the package as a consumer takes it: the DOM-free part imports in bare Node by the package's name, both entry points and their declarations are in place, and `npm pack` takes only `lib/`, `NOTICE`, `package.json`, README and LICENSE. In `.gitignore` `/.vitest/` stands beside `__screenshots__/`: Vitest 5 puts the screenshots of failed tests there.
- **The recipes** — the `justfile` at the root:
  - `ci-lint` — `biome ci`, the three programs of `tsc`, and the check that the icons and `NOTICE` are what `scripts/icons.ts` writes;
  - `ci-test` — the build, `vitest run --coverage` in Node and in Chromium, and the check of the package;
  - `ci-engines` — `vitest run` in WebKit and Firefox;
  - `ci-vuln` — `npm audit --omit=dev --audit-level=high`, as the wrapper's contract recommends and as MathTrail's `canvas-api` does;
  - `ci-licenses` — `just -f spec/justfile licenses-check-repo package-lock.json licenses.json`, then `spec`'s recipe `release-verify-npm package-lock.json`; then the files of `tasks/` — `release-verify` of the legal texts and of the index of `modules`, whose digest holds the package beside it, and `modules-open check` of the copy of the open views —, and `sample-check` of the examples, of the synthetic samples and of the samples the released generator writes on a module's package;
  - `ci` — all five, for the developer; also `build`, `fmt` and `demo` — the page `demo/`, on which the author tries the element by hand, on Vite's development server.

  `ci-lint`, `ci-test` and `ci-engines` install the packages themselves, `npm ci --ignore-scripts`, with a stamp from the sums of `package.json` and the lock file, like `spec`'s `_tools`. In CI they always install, in the container when something has changed. Binaries are taken only from `node_modules/.bin`.
- **The license check** — `spec`'s recipe `licenses-check-repo`, and `canvas` has no script of its own for the lock file; the notices of what the page and the generator carry are its builders' (`scripts/notices.ts`):
  - **what is `spec`'s:** the list of category A, the parsing of SPDX expressions and the rule of exceptions, at the submodule's tag. An exception for a license off the list holds only a package the lock file marks `dev`, and it covers too the builds for platforms that the tool itself names in `optionalDependencies`, while they are `dev` and under the same license. A lock file without `packages` is refused: an old lock file would pass with nothing checked. The list follows `canvas`'s tag of `spec`, not a release of `.github`, and the check reads no `ALLOWED_LICENSES`;
  - **what is `canvas`'s:** the exceptions — `licenses.json` at the root, the name that `.github` and `spec/justfile` recommend. The format is JSON, as `spec` set it: a package has `license` — what the lock file says — and `reason`, and `reason`, why the tool may carry it. There are no other fields, and a file of the wrong shape stops the check. There are two exceptions, both tools under MPL-2.0 that the lock file marks `dev`: `lightningcss`, with its builds, and `axe-core`;
  - **the signatures:** after `licenses-check-repo`, `release-verify-npm` holds every package of `@altnovatrail` in the lock file to the signed file of its release, as the signature rule of RULES.md bids. The recipe installs `spec/tools` from `spec`'s lock file and goes to Sigstore, the npm registry and GitHub, and when one of them does not answer, the package is refused.
- **Dependabot** — an entry `npm` in `/` by `.github`'s template of `dependabot.yml`, with a pause of three days, and under `github-actions` the group `shared-workflows`, `altnovatrail/.github/*`, as that template has it: every reference to a shared workflow in one pull request, to one release, where Dependabot opened one per file and once left two of the seven untouched. The entry `npm` has three additions:
  - the group `vitest` — `vitest`, `@vitest/*` and `vite`: `@vitest/browser-playwright` and `@vitest/coverage-v8` require `vitest` exactly at their own version, and Vite, which Vitest runs on, moves with them;
  - `ignore` of the major versions of `@types/node`: they follow Node in the Dockerfile, which is raised by hand;
  - `ignore` of `@altnovatrail/spec`, `@altnovatrail/contracts`, `@bufbuild/protobuf` and `@iconify-json/material-symbols`: their versions are set elsewhere, as "Versions" says.

  `playwright` comes in a pull request of its own. It is red until the image and the revisions of the three browsers are raised by hand in `.devcontainer/Dockerfile` in that same pull request.
- **CI.** All seven references to `.github`'s shared workflows — `secrets.yml`, `dco.yml`, `documents.yml` and `typescript.yml` in `ci.yml`, `codeql.yml`, `scorecard.yml` and `release.yml` — are at one release, by its SHA with the tag beside it, which `gh release verify` accepted. `canvas` does not call `go.yml`.
  - The job "TypeScript" in `ci.yml` gives `typescript.yml` `id-token: write`: its job `coverage` sends the coverage report of `ci-test` to Codecov by OIDC, as the check "TypeScript / coverage", which the ruleset `main` does not have, and the merge is held by `codecov/patch`. It gives the input `engines` too: WebKit and Firefox are the check "TypeScript / engines", by `ci-engines`, beside `ci-test`, and the ruleset `main` requires it. Until a check is in the ruleset, a red one still holds the merge through `codecov/patch`: the job `coverage` waits for every check, and without its upload `codecov/patch` does not come.
  - In `typescript.yml` the job `toolchain` alone builds the image on a miss and hands it to the checks by an artifact of the run; it and `documents.yml` save the cache only on a push to `main`, by the path of `spec`'s `toolchain.sh`, `novatrail-toolchain.tar` ([`typescript.yml` of `.github` v0.1.33](https://github.com/altnovatrail/.github/blob/v0.1.33/.github/workflows/typescript.yml)). The release builds the stage `toolchain-core`, and "TypeScript / lint", "vuln" and "licenses" and `documents.yml` run in it ([`.github` v0.1.33](https://github.com/altnovatrail/.github/tree/v0.1.33/.github/workflows): `release.yml`, `typescript.yml` and `documents.yml`). The job `licenses` takes the submodule `spec` — all of the caller's submodules, and `canvas` has one —, and the other jobs run without `spec/`. Only `CI` goes from the step's environment into the container, and the wrapper passes no `ALLOWED_LICENSES` — which the license check does not read.
  - `codeql.yml` calls the shared `codeql.yml` with the input `languages: javascript-typescript` and sets no `paths-ignore`. `release.yml` sets no `previous-file`; the shared one checks a number npm has held by `time.unpublished.versions` too, and signs the files eight at once, held to one attestation.
  - The composite action `toolchain` of `.github` is not taken: it gives a job of the caller's own the image and the caches of Go by the keys of `go.yml`, and the jobs of `page.yml` and `emulators.yml` take the image of `typescript.yml`, by its key, and run no Go ([`.github/actions/toolchain/action.yml` of `.github` v0.1.33](https://github.com/altnovatrail/.github/blob/v0.1.33/.github/actions/toolchain/action.yml)).
  - `canvas`'s own session writes its CI files, and the workflows themselves name the release: a raise of the references is a commit, not an entry.
- **README.md** has no section of installing and no command: it holds only what the component is and its place in NovaTrail, and the commands are run by agents, not people. The two installs at exact versions, the check of the lock file by `release-verify-npm` and why a consumer's version of `@altnovatrail/spec` goes by the tag of the consumer's own submodule `spec`, not by `canvas`'s `dependencies`, are in [docs/README.md](README.md): the contract's types are structural, and `tsc` catches a mismatch of shape at the seam (Д186 in `spec`'s RUN.md).
- **The code's skeleton** — the sheet's size 1000 × 1400 in the DOM-free part and the class `NovatrailCanvas` with an open Shadow DOM. The element is registered once: a second copy of the module finds the name taken, changes nothing and writes a warning about it to the console — the page's elements are then built by the other copy, whatever its version.

The design — [architecture.md](architecture.md).

— *Why:*
- **npm** comes with Node, and the wrapper's contract requires no other. The repository has one package, and the root is the folder where the wrapper calls `just`.
- **Biome, not ESLint.** TypeScript 7 is a compiler in Go, without the classic API of `typescript`, and typescript-eslint 8.72.0 requires `typescript` below 6.1 ([the registry](https://registry.npmjs.org/typescript-eslint/8.72.0)). With ESLint, a TypeScript 6 would have to be kept beside it only for linting. Biome alone does formatting and linting and does without TypeScript, as in MathTrail's `canvas-api`.
- **A pause in choosing versions** — the same protection as Dependabot's `cooldown`: a version that is withdrawn a day later does not get into the lock file.
- **Three programs** — as in MathTrail's `canvas-api`, where the scripts' program does not see the DOM. Here, in addition, the DOM-free part sees neither DOM nor Node.
- **`spec`'s recipe for the licenses.** Repositories take the list and the check of npm's lock file by `spec`'s recipes, so the rule lives in one copy. The job `licenses` of the wrapper takes the submodule, which CI would otherwise not have.
- **`--omit=dev`.** An advisory on a tool that ships nowhere would hold up every merge, as `canvas-api` found. Advisories on tools come with Dependabot's alerts, and `canvas` has them on. So such an advisory stays an alert and holds up no merge: GHSA-fc5q-39xc-vjpf, filed as a ReDoS in `picomatch` up to 4.0.7, which only Vite and Vitest bring in, `dev` in the lock file, stood as Scorecard's alert #35 until GitHub withdrew it as "not a security issue" (sources 7.14). `picomatch` matches the globs of the tests and of the dev server, written in this repository, not input from outside, and nothing that ships holds it, so `ci-vuln` rightly passed it.
- **One release of `.github` for all seven references**, the latest: references at different releases would force reading each release separately, and the group `shared-workflows` raises them together ([`.github`'s `docs/architecture.md` at v0.1.33](https://github.com/altnovatrail/.github/blob/v0.1.33/docs/architecture.md)).

— *Rejected:*
- ESLint 10 with typescript-eslint and Prettier — for the reason above;
- the entry points `/element` and `/core` with no root — `app` would write an extra path, and registration on the package's import is the usual way of a web component. A single entry point is rejected too: the DOM-free part could not be imported in Node;
- a bundler for the package — Vite, tsdown, esbuild: `tsc` is enough for a library, and the consumer's bundler will resolve the dependencies. Vite serves the page `demo/` and builds what is one file, the samples page and the generator;
- the latest versions on the day of installation — a package may put out three releases in a row within hours;
- `headless` by `CI`, as in `.github`'s probe — in a container with no display `just ci` would fail;
- a full `npm audit` in `ci-vuln` — for the reason above;
- keeping `scripts/licenses.ts` beside `spec`'s recipe — the rule would again live in two copies, which is what `spec` rejected in giving the recipes;
- taking only the list from `spec`, `licenses-allowed`, and checking with a script of its own — the bound `dev` and the builds would stay in `canvas`'s copy;
- a Dependabot group across several ecosystems for the pair of `playwright` and the image — GitHub's documentation does not say what then happens to the entry's other packages ([github/docs at 1696b2d](https://github.com/github/docs/tree/1696b2d/content/code-security));
- `.ts` imports in `src/` with `rewriteRelativeImportExtensions` — the build's declarations would refer to `.ts` files, which the package does not have;
- waiting for Dependabot's pull requests to raise the references — without the group they come a pull request per file, each a round of checks, and the pause of three days checks nothing here: only `canvas` calls `typescript.yml`, and the pull request with the raise checks the wrapper;
- a raise of the references apart from the change that needs it — the job `licenses` of a release without `spec/` would turn "TypeScript / licenses" red, and a release without the input `engines` rejects it, while without the input `ci-engines` would run nowhere in CI;
- `overrides` of `picomatch` to a version that does not exist; dismissing its alert as a false positive — the package is affected.

— *Revisit:*
- `target` and `lib` ES2022 — when the devices' browsers are known;
- the TypeScript 7 extension for the editor: the TypeScript built into VS Code is of another version, and the judge is `ci-lint`;
- Scorecard's alert on `picomatch` — once Vite and Vitest take a fixed `picomatch` and Dependabot raises them.

— *Consequence:*
- `src/core/` and `src/element/` hold the code, and the tests `*.test.ts` beside it; the element's tests run in the project `browser`, and the synthetic samples are drawn with the DOM-free part;
- the release takes `lib/` and `NOTICE` through `npm pack`, and `release-files` writes in `version`;
- if the package's declarations begin to refer to rbush's types, `@types/rbush` moves to `dependencies`: otherwise for `app` they will be `any` or an error;
- `package.json`, `package-lock.json`, `.npmrc`, `.gitignore`, `tsconfig*.json`, `biome.json`, `vitest.config.ts`, `justfile`, `licenses.json`, `NOTICE`, `src/`, `scripts/`, `demo/`, `.github/workflows/`, `.github/dependabot.yml`, `.claude/rules/ci.md`, CLAUDE.md, README.md, [docs/README.md](README.md); [architecture.md](architecture.md) — publication and release, the code, the recipes and CI.

**R13. `canvas`'s container is the output of `spec`'s template for the kind `typescript`, in three stages, with nothing of its own but versions raised ahead of the template. `toolchain-core` holds the base image, Node, just, Go and buf; `toolchain` over it adds Chrome Headless Shell, WebKit and Firefox from the Playwright image, pinned by tag and digest, and their system libraries from a snapshot of the Ubuntu archive; `devcontainer` over that adds the Biome extension. Chrome Headless Shell is a build of Google Chrome for Testing under Google's free terms, WebKit and Firefox are under open licenses, and each is a named exception for a tool that ships nowhere.**
- **The stages.** `toolchain-core` — the base image, Node, just, Go and buf, each with its sums for both architectures: with buf `spec`'s recipe `sample-check` checks the sample files by the image of the contracts in the submodule. The release and the checks that start no browser run in it. `toolchain` adds the three browsers and their system packages, which the tests and the emulators need, and `devcontainer` the Biome extension. `devcontainer.json` names the container in its network, `--network-alias=canvas`. `.devcontainer/` is what the template's recipe `new-repo-draft` writes for `canvas` of the kind `typescript` (`just new-repo-draft canvas typescript 3.2 <tag>` in a clone of `spec` at the tag `spec/` stands on).
- **The browsers.** `COPY --from=mcr.microsoft.com/playwright`, by its tag and digest, with amd64 and arm64, takes only the folders `chromium_headless_shell`, `webkit` and `firefox` of `/ms-playwright` — the builds Playwright runs in headless mode. The revisions are `ARG`s by `browsers.json` of the same version of `playwright-core`, the digest is the tag's index in MCR, and `ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright` lies outside `HOME`. FFmpeg and the full Chromium with `WidevineCdm` are not copied: the tests do not run them. The folder of Chrome Headless Shell took 273 MB at revision 1248 (measurements 4.2).
- **The libraries** — the lists `chromium`, `webkit` and `firefox` for Ubuntu 24.04 in the same version's `nativeDeps.ts`, each package once — Chromium's first, then what WebKit and Firefox add —, and Playwright's fonts, `libfontconfig1`, `libfreetype6` and `fonts-liberation` among them, as in `.github`'s probe. apt reads the snapshot alone, `ARG UBUNTU_SNAPSHOT`, by a source of its own in a folder of its own, not the base image's sources with `--snapshot`.
  - So each package has an exact version — the one the archive had on that date —, and `apt` checks the archive's signature itself. `spec` makes the snapshot a rule of every repository.
- **Integrity** — by the rules: the image is pinned by tag and digest, as the hard rule of exact versions asks, and Playwright publishes no sums of its downloads, as `.github`'s TypeScript wrapper records for its browser.
- **How it is raised.**
  - The image's tag is the version of the package `playwright` in the lock file, and each revision is the one `browsers.json` of that version names. Otherwise Playwright finds no browser, and `ci-test` fails: "Executable doesn't exist at /ms-playwright/chromium_headless_shell-<revision>/…"; a missing WebKit or Firefox fails `ci-engines` too, though the Dockerfile's comment names `ci-test` alone.
  - Dependabot reads only the `FROM` lines in the Dockerfile, and the image stands in `COPY --from`. So the tag, the digest and the three revisions are raised by hand, together. `spec` raises them in the template, and `canvas` gets them by its move to the tag; if a new `playwright` is needed sooner, all are raised here first, in the Dependabot pull request that raises the package, and a row «For spec's registers» asks the template for the same: so stands the version now (В89).
  - The same edit raises the snapshot. It is also raised if the build fails after a new digest of the base image.
- **The browsers' terms.**
  - `ABOUT` in the folder of Chrome Headless Shell: "Google Chrome … Copyright 2026 Google LLC. All rights reserved … See the Terms of Service at chrome://terms". At revision 1248 the binary called itself "Google Chrome for Testing 156.0.8078.4" (measurements 4.2).
  - Playwright v1.64.1 downloads it from `cdn.playwright.dev/builds/cft/…`: this is a build of Chrome for Testing, not Chromium from source, though Playwright's `docs/src/browsers.md` writes of "open source Chromium builds". For arm64 the source is the same, `linux-arm64/chrome-headless-shell-linux-arm64.zip`, but that binary was not opened here: the image was built only on amd64.
  - Chrome's terms are the Google Terms of Service and Chrome's Additional Terms of Service: "These Google Chrome and ChromeOS Additional Terms of Service apply to the executable code version of Chrome and ChromeOS" and "Most source code for Chrome is available free of charge under open source software license agreements". The list of these licenses is `LICENSE.headless_shell` in the folder, and Chromium's BSD-3-Clause comes first in it.
  - The browser ships nowhere and puts nothing of its own into what ships: it only runs the tests. So it is a named exception of the shared rule of licenses, which accepts free terms for a CI tool, for open source or for everyone, within two bounds, and names Chrome Headless Shell as the first such tool. `canvas` keeps both: NovaTrail does not distribute the browser — the image of the stage `toolchain` with it is published nowhere —, and the package is built, run and deployed without it. Google's terms for CI are accepted by the author as the organization's representative, and by a contributor who runs the tests in their own container, themselves.
  - WebKit is under LGPL-2.0-or-later and BSD-2-Clause, Firefox under MPL-2.0: CI tools that ship nowhere, which `spec`'s rule of licenses names too.
- **The Biome extension**, as the template has it — MIT and Apache-2.0. The extension runs Biome from the project's `node_modules`, and Biome is the default TypeScript formatter.
- **The cost.** An image is built once, on a miss of the cache of GitHub Actions, by the job "TypeScript / toolchain", and the checks of the run take it; only a push to `main` saves the cache. The checks that start a browser, "TypeScript / test" and "engines", run in `toolchain`; the release and the checks that start none — "TypeScript / lint", "vuln" and "licenses" and Documents — run in `toolchain-core`, and Secrets, DCO, CodeQL and SonarCloud build no stage. The five "TypeScript / …" checks are required in the ruleset `main` beside Documents, so on a miss, without MCR and `snapshot.ubuntu.com`, the merge does not pass. In `.github`'s probe the stage with the browsers built in 46–56 seconds against 21 without them ([`.github`'s `docs/architecture.md` at ffa555d](https://github.com/altnovatrail/.github/blob/ffa555d/docs/architecture.md)).

— *Why:* the probes and the build are in [plan/E2.md](plan/E2.md), and the browsers' terms are quoted above (sources 7.7).
- The browsers' path is the one `.github`'s probe went through and the contract of its TypeScript wrapper recommends, but only with the builds that run.
- The snapshot gives each package an exact version without a change of the base image, by one `ARG` line, as for Node and just.
- Chrome Headless Shell is the engine of Chrome on Android and the desktop. Playwright's builds under open licenses require more: Firefox under MPL-2.0 — 25 system packages, WebKit under LGPL-2.0-or-later and BSD-2-Clause — 52. They stand beside it: the element's tests run in all three engines, but for those that need the DevTools protocol, which run in Chromium.
- Playwright's WebKit is not Safari: it is built from WebKit's branch main, and Playwright "doesn't work with the branded version of Safari since it relies on patches" ([Playwright's `browsers.md` at 41d368a](https://github.com/microsoft/playwright/blob/41d368a5c7e7a2f32f6109ba736af9f25cfacd3d/docs/src/browsers.md)). It will not show the behavior of Safari on iPadOS — WebKit's bug 269535, sources 9.10 —, and Safari on the iPad stays with the emulators of `page.yml`.
- The stages come from the template's kind `typescript`, which `spec` keeps for every repository of the kind: a move to a tag of `spec` brings `.devcontainer/` as the recipe writes it, and a line of `canvas`'s own there lasts only until the template has it. The browsers are what `toolchain` adds to the core, and the release and the checks that start no browser build without them.

— *Rejected:*
- the whole folder `/ms-playwright`, as in the probe — FFmpeg and the full Chromium with the proprietary `WidevineCdm` would lie idle, and the terms of each would have to be named;
- the image in a `FROM` line, visible to Dependabot — it would come in a pull request of its own, red without its pair `playwright`, and with no pause `cooldown`: MCR's images have no release date;
- a sum of the browsers computed by `canvas` itself — a departure from `spec`'s rule that a download is checked against the sum its publisher lists, which `.github`'s wrapper keeps too;
- `apt` without versions, as in the probe — the hard rules require exact versions;
- the stage `toolchain` from the Playwright image — it has the user `pwuser` and a base image of its own;
- WebKit or Firefox instead of Chromium — they stand beside it, and the tests that need the DevTools protocol run in Chromium;
- `--shm-size` or `--ipc=host` in `devcontainer.json` — Playwright itself runs Chromium with `--disable-dev-shm-usage`, and the tests in the container pass without them.

— *Revisit* — if the stage's build on a miss turns out noticeably dearer than in `.github`'s probe.

— *Consequence:* `.devcontainer/Dockerfile`, `.devcontainer/devcontainer.json`; CLAUDE.md, Environment; [architecture.md](architecture.md) — publication and release, the recipes and CI; [sources.md](sources.md).

**R14. `lightningcss` under MPL-2.0 is a named exception of the license check, together with its builds for the platforms, as long as the lock file marks them `dev`.**
- It is Vite's CSS minifier: Vite depends on it directly. Vite comes as a required peer of Vitest and is a direct development dependency too, for the development server `just demo` and for the builders of the samples page and of the generator of a module's eval set. The lock file has `lightningcss` and the builds it names itself in `optionalDependencies`, all under MPL-2.0 and `dev`.
- It puts nothing of its own into what ships. `tsc` builds the package. The builders give Vite code alone: the page's style stands in `page/index.html` and goes into the file as it is written, and the element's is a string of its code, so there is no CSS for `lightningcss` to minify. The development server's CSS is processed by postcss. MPL-2.0 is OSI-approved and binds only the files of `lightningcss` itself.
- The exception lies in `licenses.json`, the file of exceptions of `spec`'s recipe `licenses-check-repo`: `"lightningcss": {"license": "MPL-2.0", "reason": …}`. The recipe holds the mechanism: by name and license, only for `dev`, and with the builds that `lightningcss` itself names — if they are `dev` and under MPL-2.0. The exception does not cover a package of a similar name that it does not name, and an exception that is not needed is an error.

— *Why:* an exception is by name only, for a tool that does not ship, and each comes with its own decision, as the shared rule of licenses and `.github`'s TypeScript wrapper say; MathTrail's canvas-api named the same. Without it "TypeScript / licenses" is red, on `lightningcss` and on each of its builds.

— *Rejected* — the recipe takes neither of these either:
- Vitest without Vite — it has the required peer `vite`;
- the builds by a pattern of the name, as in the probe of `.github` — the pattern would also cover someone else's package of a similar name;
- all the names as a list — each new build for a platform would need an edit of the exception, and `lightningcss` names them itself anyway.

— *Revisit* — if a builder gives Vite CSS to bundle. Even then `lightningcss` puts in no code of its own, but the decision is read again.

— *Consequence:* `licenses.json`; `scripts/page.ts`, `scripts/generator.ts`.

**R15. `samples/` is closed to agents: a rule in CLAUDE.md, `/samples/` in `.gitignore` and the `deny` rules of Claude Code — on reading and writing the folder, the repository's own and that of each clone in `.epics`, and on shell commands that name it as a word of its own or as part of a path.**
- These are the three bans that `tutor` keeps on its folder of samples ([tutor@f501412](https://github.com/altnovatrail/tutor/tree/f501412): `CLAUDE.md`, `.gitignore` and `.claude/settings.json`), with one difference. The Bash rule of `tutor` is `*samples*`, and those of `canvas` are patterns of the folder's name, not of the word. The name is closed:
  - at the start of a command — `samples`, `samples *`, `samples/*`;
  - after a space or `/` — `* samples`, `* samples *`, `* samples/*` and the same with `/`;
  - in quotes — `*"samples"*`, `*"samples/*` and the same with `'`;
  - after `=` — `*=samples`, `*=samples *`, `*=samples/*`;
  - after `<` and `>` — `*<samples*`, `*>samples*`.
- The rules on reading and writing are `/samples` and `/samples/**`, from the working folder, and `//workspaces/.epics/*/*/samples` and `//workspaces/.epics/*/*/samples/**`, from the root of the file system: the container mounts the host's `.epics`, where a task across repositories keeps its clones, `.epics/<epic>/<repo>`, and the folder of a clone of `canvas` there is closed as this one is.
- `samples/` holds the samples with handwriting, which do not get into the repository: the file the author saves while trying the samples page on a device, and everything with handwriting in it. The synthetic samples are not there.
- `spec`'s documents check reads only the files that git tracks or that the repository's `.gitignore` files do not keep out of git, and does not go into `samples/`. Other walks of the tree — `grep -r`, `find .` — go there, and the rule of CLAUDE.md on them stands.

— *Why:* the bans are in place before the first sample, as `tutor`'s are. Development agents have no access to eval samples outside the repositories (П-12).
- The Bash rule is narrower than that of `tutor`: in `canvas` the word stands in the names of the release's files — `samples-page_v<X.Y.Z>.html` and `synthetic-samples_v<X.Y.Z>.<…>`. The patterns were checked on 16 commands with the folder — among them a path at the start of the command, in quotes, after `=` and in a redirection — and on 8 commands with these names and with recipes.
- `*` in a Bash rule matches any text; in a rule on reading or writing, `/samples` counts from the working folder and `//` from the root of the file system, and `*` is one level of folders (Claude Code's documentation, sources 7.7). A rule takes effect in the running session: the rule of `.epics` was checked on a folder of the same depth under `/tmp`, whose file it refused.
- The rule of `.epics` names the root of each clone, `*/*/samples`, not `**/samples`: a folder of that name deeper in another repository's clone is that repository's to close.

— *Rejected:*
- `Bash(*samples*)`, as in `tutor` — it would close `samples-page_v…` and `synthetic-samples_v…`;
- only the rule in CLAUDE.md — Claude Code would hold it by memory, not by a setting.

— *Consequence:*
- nobody names a folder of the code `samples`, at any depth: `*/samples/*` would close it too. The synthetic samples' folder is named otherwise;
- the rules are not an access boundary: a Bash rule, by Claude Code's documentation, "isn't a security boundary". So whatever needs the samples is run by the author;
- CLAUDE.md, `samples/`; `.gitignore`; `.claude/settings.json`.

## The questions to `spec`

**R16. A row «For spec's registers» leaves the table of questions once `spec` has recorded the answer: the documents of `canvas` then say what was decided, in their own words, and nothing here waits on the row's number.**
- The answer comes to `canvas` with a tag of `spec`, and the move to the tag deletes the row. Its number is not given again.
- What the answer changes goes where it holds: into the entry of this log it settles, into [architecture.md](architecture.md), into the code. A task that waited for it is no longer blocked.
- An answer that settles only what `canvas` had already decided changes no entry here.

— *Why:* rows left hanging made the sessions of `canvas` plan without knowing answers that were already out. And a number says nothing to who reads the entry years later, while a reason in words does.

— *Rejected:*
- leaving the row in the table with the mark «записано» — by the plan's rules a table of questions holds the open ones;
- citing the row or `spec`'s decision instead of saying what it decided.

— *Consequence:* `run/QUESTIONS.md`; RUN.md, the rules of the questions.

## The sheet's input, its commands and its trial consumer

**R17. The handwriting sheet is built as the element `<novatrail-canvas>` before the samples page, and what waits for a decision is an epic for later: its tasks leave table 1 with their bodies kept word for word in the archive, and come back with the same numbers. The check board of `tutor` does not take the element.**
- **What is deferred is the execution, not the decisions.** A decision made in the detailing stays in force and waits for its work. The bodies of deferred tasks lie in the archive of their epic, [docs/plan/](plan/); an epic that is taken returns its tasks to table 1 with their numbers, and the archive keeps a line in their place about where they went.
- **The order.** The sheet for the product — the eraser and the history, the layers and the grid, the groups, the crop, the marks, the full interface and input on tablets — came before the samples page: the sample file needs the eraser and the crop, the page's build the interface, and the devices the input on tablets.
- **Numbers.** An epic's number in this log is `canvas`'s own. `spec`'s epics of the same numbers are named as `spec`'s.
- **The board** of `tutor` stays on its own sheet of 1000 × 600, and there is no release for it. The sheet's interface is the product's: the properties, the event `historychange` and `exportWork()`. A return to the board is only by a new decision of the author.

— *Why:*
- The sheet is what `app` takes from `canvas` first, so it is not deferred for anything.
- The author's trial of the board needed nothing from `canvas`, and the big measurement, for which the samples page is built, could wait together with `tutor`'s side of it.
- A body kept is a plan kept: what was found while a task was planned would otherwise have to be found again.

— *Rejected:*
- building the samples page, the synthetic samples and the build from a file for a measurement that did not exist yet;
- keeping the deferred tasks in table 1 — the current epic would consist of tasks that nobody runs;
- one epic for everything deferred — the sheet and the samples page wait for different decisions;
- writing the deferred tasks anew when their epic is taken;
- a release for the board before the author decided whether it takes the element.

— *Consequence:* RUN.md, table 1; `run/EPICS.md`; [docs/plan/](plan/).

**R18. The sheet's input is one pointer at a time: its primary button writes or erases, and the pen's eraser erases. A stroke keeps every intermediate point except those closer than 0.1 unit to the last one recorded, and always the place and time of the lift. For the mouse and the finger a stroke with no style is even, and only the pen changes its thickness by pressure; a stroke with a style is drawn by its kind of pen. The drawing surface stands in the visible part of the sheet, and the sheet scrolls, down and across, by the native scrolling of its container, and on the drawing surface by two fingers, which zoom it too, by the hand and in pen mode by one finger, by code of its own.**
- **Pointer.** One pointer at a time writes or erases: the one that went down first, until it lifts — but the pen cancels a touch's stroke in progress and writes itself, and a second finger that touched soon after the first cancels the first one's stroke, and both scroll. With the hand as the tool a pointer moves the sheet and writes nothing, and with Select it takes strokes. A second pointer and any button but the primary one — the pen's button, the mouse's right and middle buttons — do not write, and the pen's eraser, `button` 5, erases. A stroke ends on `pointerup`, on a move whose primary button is no longer pressed, on the loss of capture and when the element leaves the page, and `pointercancel` throws it away, as the drawing engine's input does. The pointer's type is written as it came, as the sample file holds it. There is no context menu over the drawing surface — neither by a long press of the pen or the finger, nor by the right button —, and no text of the element is selected, as input on tablets has it.
- **Points** come from `getCoalescedEvents`, and where it is missing or the list is empty, from the event itself:
  - a point closer than 0.1 unit to the last one recorded is not written: the sample file would not keep such a difference. In memory the fractional numbers stay as they are;
  - the last point is always written, even closer than 0.1: the place and time of the lift, with the pressure of the previous move. A touch without movement is two points at one place, of the touch and of the lift;
  - the time is the `timeStamp` of each point, by the sheet's clock `Clock`, by which the time of erasing, clearing and undo runs too: milliseconds from the sheet's first event, as in the sample, and it does not decrease;
  - the pressure is clamped to 0–1: an event that a script makes may give more, and the sheet would write a history that it would not accept itself;
  - the stroke's ID is 1, 2, … in the order of the starts. It is not reused, and neither is the number of a stroke thrown away. When the sheet gets another history, the recorder drops the stroke under the pen and numbers the next one from the history's greatest ID + 1.
- **Line** — the outline of perfect-freehand, every parameter set explicitly. Of a stroke with no style: `size` 3 units — like the board's `lineWidth` 3 on a sheet 1000 wide ([tutor@3660eac, `internal/board/page.html`](https://github.com/altnovatrail/tutor/blob/3660eac/internal/board/page.html)) —, `smoothing` and `streamline` 0.5, round ends, no tapering, and `last` for a finished stroke. The pressure is the pointer's own, as the third number of a point, with `simulatePressure: false`. The pen's line is half a finger's at no pressure and twice it at full, `0.5 + 1.5 × p^0.8` of it, the pressure kept to 0–1 (`penWidth`), by `easing` with `thinning` 1, which hands it the pressure itself; each point's pressure is 0.65 its own and 0.35 the eased one of the point before it. The others have `thinning` 0, with which the library calls no `easing`: their line is even. A stroke of two points gets three between them at the pressures between, since the library would put its own there, and at the second, at 0.5. The ink reaches `INK_REACH`, 3 units, half the widest line, from a stroke's points. A stroke of one point goes into the library twice and is drawn as a circle with the line's diameter. The ink is the theme's, `#111` unless the consumer sets it. A stroke with a style has the width and the colour of its style: a liner's and a marker's line is even, and one of the kind "pen" follows a pen's pressure, or without one the speed, and thins at its ends.
- **The drawing surface** — one, as high as the visible part of the sheet, and its pixels are its size on the screen times `devicePixelRatio`. A media query tells the element of a new density. The `Path2D` path of a finished stroke is built once, and on each frame only the path of the stroke being written is built anew. While the view stays, the drawing surface keeps the finished strokes, and a frame paints only the rectangle, in whole device pixels, that changed: a stroke under way is filled over a buffer of the finished ink under it, taken at its first frame — the sheet's ink alone when the tracing paper's lies over the stroke, painted over it in the rectangle —, and a stroke that ends has its rectangle painted anew. A scroll, a new size, scale or colour, an undo and each frame of an eraser paint the strokes in sight anew. Strokes outside the visible part are not drawn, and a new size of the drawing surface, which wipes it, is drawn again at once — in the same frame, before the frame is painted. The buffer gives its memory back as the element leaves the page.
- **Scrolling** is native, of the container in the shadow root: the wheel, the scroll bar and the keyboard are the browser's. The drawing surface stands in the visible part (`position: sticky`) in a scene of layers, all of them shifted by a matrix in the ink's frame, and `vx` and `vy` are the drawing surface's offset from the left and the top of the sheet, divided by `k`. The sheet is wider than its container once it goes past the page or is zoomed in, and then it scrolls across the same way. Above the sheet, in the same scrolling, is the task statement. By default the element is as high as the statement and the sheet; if the consumer gave it a smaller height, they scroll inside it. At a new width `vx` and `vy` stay the same; a zoom keeps the point under the pinch, or the one the last press held, or else the middle of what is in sight, where it was on the screen. On the statement, the sheet and the page above it scroll by finger: `touch-action: none` is only on the drawing surface, and on it the two fingers, the hand and a finger in pen mode scroll by code of its own, which moves the same container.
- **Code.** The DOM-free part — the stroke, the screen transform, the input recorder and the outline, `src/core/` — with its tests in Node. Its public entry point does not change: the element takes these modules by a relative path. The input recorder hands a finished stroke to a handler, and the finished strokes are held by the work on the sheet. The module `src/element/probe.ts`, which the package does not export, shows the element's state to the tests. The element's tests run in Chromium twice, with density 1 and 2, and in WebKit and Firefox; real input of the mouse and of the pen with pressure goes through `Input.dispatchMouseEvent` of the DevTools protocol, in Chromium alone.

— *Why:* the sources — [perfect-freehand 1.2.3](https://github.com/steveruizok/perfect-freehand/tree/f56f097/packages/perfect-freehand), [Pointer Events Level 3](https://www.w3.org/TR/2026/REC-pointerevents3-20260630/), [canvas-api-onprem@f4bfe52](https://github.com/MathTrail/canvas-api-onprem/blob/f4bfe52/ui/src/components/OlympiadCanvas.tsx), sources 9.1, measurements 1.9 and 4.5.
- **One pointer.** One hand writes: a second pointer on the sheet is a palm, or a finger that scrolls.
- **Primary button.** The pen's button and eraser come with `button` 2 and 5, and the mouse's right button with 2. If they wrote, the pen's eraser would leave ink.
- **Last point.** `pointerup` has no intermediate points, and thinning would drop the place of the lift. The pressure at `pointerup` is 0 because the buttons are no longer pressed, not because it was measured. The groups are built by space and time, and the pause before the lift is part of the stroke's time.
- **The pen's curve.** Apple Pencil Pro in WebKit gives writing a pressure of about 0–0.2, its median about 0.1 (measurements 1.8): a straight width from half a line to one and a half left the pen's line thinner than a finger's almost always, and a press told little. The power 0.8 widens the line more in that low range, a hard press shows, a light one is thin, and the ease of the pressure from point to point keeps the pointer's noise out of the line. The author tried the curve on the iPad against the straight one and a finger, and took it.
- **Even line.** That is how the board's sheet draws. And the mouse's pressure is 0.5 while the button is pressed, by definition, not by measurement; so is the finger's where the hardware does not measure pressure.
- **`size` 3, without a multiplier.** perfect-freehand has one absolute threshold: the outline does not go around the last 3 units of a stroke. A measurement on straight strokes: at 0.5–1 unit the outline is wider by 0.1–0.3 unit because of it, and from 2 units on there is no difference.
- **The pixels of the drawing surface are its size on the screen times the density,** not `device-pixel-content-box`. When the density is emulated — both by the DevTools protocol and by Playwright's context — Chrome Headless Shell 156 gives this size at density 1, though `devicePixelRatio` is 2. So there would be nothing to check the buffer at density 2 with, and WebKit does not give this size at all. The cost is no more than a device pixel per edge, when the drawing surface's size on the screen is fractional.
- **Only the rectangle that changed.** Filling every stroke in sight on each frame cost more with each stroke, and an iPad grew hot on a full sheet: on 30 scribbles a frame of writing took 35 ms in WebKit, and 17 with the rectangle alone (measurements 1.17). Clipped to whole device pixels, the rectangle gets each pixel what a painting of the whole gives it, a marker's too: tests hold the two the same, within a few levels at an edge the clip cuts. A scroll shifting the drawing surface and painting the strips that came into sight was slower than painting anew in both engines (measurements 1.17).
- **Two instances of Chromium,** not emulation in the middle of a test: the test's frame does not notice such emulation — neither a ResizeObserver entry nor the media query's event arrives.
- **Native scrolling.** The wheel and the touchpad with their inertia, the scroll bar, the keyboard and the handover of scrolling to the page at the sheet's edge come for free and the same as everywhere on the page. Our own code for the wheel would have to write all this anew.

— *Rejected:*
- several pointers writing at once — a palm would write beside the pen;
- pressure for the mouse and the finger — the thickness would come from a number that the browser put in place of a measurement;
- an even line for the pen too, with no pressure — the pen's press, which a learner sees on paper, would be lost, and the crop for checking is even anyway;
- a tool of its own, a brush, whose line follows the pressure beside an even pen — one more button on the bar for what the pen's curve gives;
- the straight width from half a line to one and a half — for the reason above;
- all points without thinning — places that the sample file does not tell apart; thinning without the last point — the place and time of the lift would be lost;
- computing the outline in "sheet × 10", `size` 30 on points × 10 — a multiplier for the sake of the threshold of 3 units, while the difference is fractions of a unit on strokes shorter than 2 units;
- `device-pixel-content-box` — for the reason above. Return to it if the ink grows blurry on screens with a fractional density;
- our own code for the wheel with our own `vy` — for the reason above;
- the outline's path by the helper `getSvgPathFromStroke` from the README — the `Path2D` path is built by our own code, with curves through the midpoints of the edges;
- every stroke filled on each frame, and a scroll by the drawing surface shifted — for the reasons above; the finished ink copied whole from a buffer on each frame — 43 ms a frame of writing in WebKit against 35 (measurements 1.17); a buffer with a margin around the visible part, scrolled within — that copy too, and twice the memory, which WebKit caps for the page;
- public methods of the element for the sake of the tests — the element's methods are those of its interface.

— *Revisit:* a limit on a stroke's length. In canvas-api it is 2000 points ([canvas-api@0901af0, `docs/spec.md`](https://github.com/mathtrail/canvas-api/blob/0901af0/docs/spec.md)); here there is no limit. Return to it if a long stroke being written starts to lag.

— *Consequence:*
- `src/core/recorder.ts`, `src/core/outline.ts`, `src/core/screen.ts`, `src/core/hands.ts`; `src/element/index.ts`, `src/element/probe.ts`; `vitest.config.ts`;
- [architecture.md](architecture.md) — the drawing engine and the layers, the input, the tests.

**R19. Undo, redo and clearing are stacks of actions in the DOM-free part. Undo removes the last action, whatever it was, back to the last step of a lesson moved on, and clearing is an action too, and undo brings its strokes back. Redo does again what undo took back, the last first, till another action. The element opens the methods `undo()`, `redo()` and `clear()`, and its own buttons «Отменить», «Повторить» and «Очистить» call them.**
- **The work on the sheet** — `Work` in `src/core/work.ts`: the strokes that are visible, in the order in which they went down, and the stack of actions. An action is `write`, a stroke is written; `erase`, strokes are erased; `cut`, the eraser that takes a part left pieces of strokes; `clear`, the sheet is cleared, together with the strokes that were on it; `move`, `copy` or `scale`, Select's; or `tutor`, the tutor's act.
  - undo removes the last action: for `write` its stroke goes, for `erase` the erased strokes come back to their places on the sheet, and for the others the sheet comes back as it was — the same array. On a sheet with no actions it changes nothing and returns `false`;
  - clearing removes all the strokes in one action, and on an empty sheet it is not an action: `false`, and nothing goes onto the stack;
  - a step of a lesson moved on, `keep`, takes the step's strokes off the tracing paper and empties both stacks: undo never goes past it. A mark the program puts on a part by a tap, `mark`, is an event of the history and no action: a second tap takes it back;
  - the methods take the page's time — `undo(time)`, `clear(time)`, `erase(ids, time)` —, and each action that changed something writes an event of the writing history. The order of the history is the order of the actions: a stroke finished after an undo or a clearing comes after it in the history, though the time of its points is earlier;
  - another writing history replaces both the strokes and the stack, and the stack is built by the same rules that built it during writing: `undo()` after it removes its last action;
  - redo does the last action undo took back again, as an action of its kind and an event of it: a stroke written again, the same strokes erased, cut, moved or copied again, the sheet cleared again, the tutor's act again. Its new strokes take new IDs, from the recorder's, for the history gives a stroke's ID once; their points stay, but the tutor's, at the redo's time. An action that names strokes a redo wrote anew names them by their new IDs. Any other action empties the stack of redo, and a history given to the sheet leaves on it what the undos at its end took back.
- **The input recorder** does not hold a finished stroke. It first finishes it, then hands it to the handler it gets at creation — and the element puts the stroke into the work. The ID is still the recorder's, and undo does not give the ID back. The time of the strokes and of the actions is one clock of the sheet, the time from its first event.
- **The stroke being written** is touched by neither undo nor clearing: it is the recorder's and goes onto the sheet when it ends — after that action.
- **Element.** The methods `undo(): boolean`, `redo(): boolean` and `clear(): boolean` return `true` if the sheet changed, and the sheet is redrawn on the next frame; `historychange` comes after them only then. A finished stroke's path is built once, after an undone clearing too.
  - The element's own buttons «Отменить», «Повторить» and «Очистить» call `undo()`, `redo()` and `clear()`, and the methods stay: the consumer may call them too.
  - «Отменить», while there is nothing to undo, «Повторить», while there is nothing to redo, and «Очистить» on an empty sheet are disabled; `Work.undoable` and `Work.redoable` tell.
- **The next task** — not by `clear()`: undo would bring back the strokes of the previous task. The element has no reset that cannot be undone: the consumer puts a new element in its place or gives it another writing history.

— *Why:*
- **Clearing can be undone.** A child who pressed «Очистить» by accident does not lose the work. On the board clearing cannot be undone, but the board is the author's sheet, while the sheet of `canvas` is also the learner's.
- **Redo.** A learner who undid one step too many gets it back without writing it again, as a notes app lets them.
- **Redo as an action of its kind.** The contract of the history and every reader of it — the export, the samples, `api` — stay as they are: a redo replays as the action it does again. A kind of event of its own would change them all for a word the history does not need.
- **Stack of actions.** Erasing goes onto the same stack, its action keeping the erased strokes with their places, and the writing history records the actions as events with their time.
- **Methods beside the buttons.** The buttons and the consumer call the same operations, and that the sheet is redrawn after each of them is checked on the element itself.
- **First finish, then hand over.** Otherwise in the handler the stroke would be both live and on the sheet, and the event of change would see it twice.

— *Rejected:*
- clearing without undo, as on the board — an accidental clearing would wipe the work for good;
- a kind of event "redo" in the history — for the reason above; a redo under the strokes' old IDs — the history gives a stroke's ID once;
- a stack of redo kept past another action — a redo after new work would put back strokes the new work did not see;
- an access for the tests instead of the methods — the tests would call the operations around the interface;
- undo and clearing also removing the stroke being written — the ink would vanish from under a pen that is still on the sheet;
- the input recorder holding the finished strokes and the stack itself — it records input, and the work on the sheet is another thing: erasing goes into it too;
- a snapshot of the sheet for each action instead of a stack of actions — memory would grow by the whole sheet with each stroke, and erasing and the writing history fit actions, not snapshots.

— *Revisit:* a limit on the stack — if the stack becomes noticeable in memory: the cleared and erased strokes live in it for the sheet's whole life, and with them the paths the element built for them.

— *Consequence:*
- `src/core/work.ts` — the work on the sheet: the strokes, the stack with `undoable`, and the actions with the page's time;
- `src/core/recorder.ts` — a finished stroke goes to the handler;
- `src/element/` — `undo()`, `redo()` and `clear()`, the buttons that call them, and `historychange` after them;
- [architecture.md](architecture.md) — the work on the sheet and its history, docking with the app: the methods.

**R20. The element for a check: the consumer keeps writing off during the check by the style `pointer-events: none` on the element, and moves on to the next task with a new element or another writing history — the element has no reset that cannot be undone. `tutor`'s check board does not take the element, and the element has no picture or event of its own for it: the check takes the crop of `exportWork()`, a change of the work is told by `historychange`, and the PNG of the whole sheet is `exportPicture()`, for the stored work.**
- **The board** stays on its own sheet of 1000 × 600, and only a new decision of the author changes that. This entry's decisions are the element's interface for `app` and the samples page. What the board would need, [architecture.md](architecture.md) lists: among it, a height for the element, its own sheet's 600 px, in which the sheet of 1000 × 1400 scrolls, and a route on its server or a place in its page for the element's module — `go:embed` embeds the board's page, and the server answers only `/` and `/api/*`.
- **The picture of the whole sheet** is `exportPicture()`, for the stored work, not for the board: every stroke by the path the screen fills, a pen's with its pressure, in its style's colour or black without one, on white, by the crop's encoder rather than `toBlob`, and a white sheet rather than `null` when it is empty. What goes to the check is the crop of `exportWork()` alone: a PNG of the whole sheet beside it would invite sending the wrong picture.
- **The event of change** is `historychange`, from the host, which bubbles. It is also `composed`: if the element stands in the consumer's shadow tree, the event comes out of there too, and outside, the target becomes the host of that tree. It comes synchronously, when the work has already changed.
  - It comes on each event the history gained: a stroke that went onto the sheet, a press of the eraser that erased or cut something — one, when it is lifted —, a move, a copy or a scale of Select, the tutor's act, a step of a lesson moved on or a mark of the program, and `undo()`, `redo()` and `clear()` that returned `true`.
  - It does not come on a stroke that `pointercancel` threw away, on a press of the eraser without hits, on `undo()`, `redo()` and `clear()` that changed nothing, and while a stroke is being written.
  - A stroke that ended because the element was removed from the page gives the event too. Only the listeners of the element itself hear it: it does not reach the ancestors.
  - Whether there is something to undo, the element does not say.
- **Next task** — a new element in place of the former one, or another `history`, which replaces the sheet in place. The element has no reset that cannot be undone, and `clear()` will not do for this: undo would bring back the strokes of the previous task.
- **During the check** — `pointer-events: none` on the element. CSS inherits it into the shadow tree, and a new stroke cannot begin.
  - The cost: during this time the sheet does not scroll by the pointer either. The wheel and the scroll bar do not reach it, scrolling with two fingers does not start, and scrolling already started goes on until the lift: the drawing surface holds the fingers by capture.
  - The element's own buttons stop too, but only for the pointer: from the keyboard they work during the check too. By that time the work has already been taken by `exportWork()`, an undo or a clearing after it is an ordinary action with its own `historychange`, and the marks hold on to their strokes.
  - This holds as long as the element sets no `pointer-events` on the drawing surface and its ancestors: the other layers get `none`, and the consumer's `none` on the element still reaches the drawing surface. Tests hold this.
  - A stroke already being written is not stopped by the style: the drawing surface holds its pointer by capture, and the stroke goes to its end, goes onto the sheet and gives `historychange`. It is not in a work taken before that. On the board "Check" is pressed with the same mouse that writes, so there is no stroke under it at that moment.
- **Trial consumer** — `src/element/consumer.test.ts`: `app`'s path, only through the element's interface — the properties, the methods and the events, without `probe.ts`.
- **The page for trials by hand** — `demo/` and the recipe `just demo`.
  - It is the development server of Vite on `127.0.0.1:5173`, and VS Code forwards it to a browser outside the container.
  - It serves only the page, the element's sources and the packages they take. Without its own list `server.fs.allow` Vite would serve the whole repository, the folder closed to agents too ([Vite 8.3.4](https://github.com/vitejs/vite/blob/v8.3.4/packages/vite/src/node/server/index.ts#L1298); measurements 4.4).
  - The page has no build, and it is not in the package.

— *Why:*
- **One sheet.** One sheet for `app` and the samples page, and for the board should it take the element — without a second sheet and without a setting of the height.
- **No undo state.** The element's own buttons show whether there is something to undo, and `undo()` returns `false` when there is not. The event says that the sheet changed — for example, that the answers of the previous check no longer apply to it.
- **New element.** The canvas holds no data of its own, and replacing the sheet in place is what another `history` gives. A reset without undo would be a third command with the same meaning.
- **`pointer-events`, not `inert`.** HTML Standard: "Authors should not specify elements as inert unless the content they represent are also visually obscured in some way", and the sheet is visible during the check.

— *Rejected:*
- a sheet 1000 × 600 for the board — by a change of the sheet's size or by the sheet's height in the element's settings: the canvas would have two sheets of different heights, and the DOM-free part and the element would compute by it, not by a constant;
- for the board's picture, the ink's box instead of the whole sheet — that is already a crop without scaling, which the decision on the sheet's coordinates rejected for the product, not the board's PNG of its whole sheet;
- a data URL — a string a third longer than the bytes, and `app` would turn it back;
- a PNG of the whole sheet beside `exportWork()` for the check, and a plain event of change beside `historychange` — the wrong picture invited, and two events per action;
- the properties `canUndo` and `empty` — the consumer does not need them;
- the event without `composed` — a consumer that has the element in its own shadow tree would not hear it from outside;
- a reset of the sheet without undo, the move through `clear()` and `inert` — for the reasons above.

— *Revisit:*
- the board — if the author decides that it takes the element: a task of its own then gives it what [architecture.md](architecture.md) lists, and by the board's data, whether the models read a picture of 1000 × 1400 worse than one of 1000 × 600;
- stopping the writing — by a property of the element that stops only the writing, if a consumer needs to scroll the sheet during the check;
- the keyboard during the check — by a property, if `app` asks for it.

— *Consequence:*
- `src/element/` — the layers set no `pointer-events` on the drawing surface and its ancestors, and tests hold that the consumer's `none` stops the writing, the buttons' pointer and the scrolling with two fingers;
- `src/element/consumer.test.ts` — the trial consumer;
- `demo/`, `justfile` — the page for trials by hand and its recipe; `biome.json`, `tsconfig.element.json`, `tsconfig.node.json` — the page's sources in the checks;
- [architecture.md](architecture.md) — docking with the app: what the app does.

## No text canvas

**R21. `canvas` does not build a text canvas. The canvas kind it draws is the handwriting sheet, and a return to a text canvas is possible only by a new decision of the author.**
- **What is not built** — words and sentences in HTML with edits as their state, input from the keyboard on the canvas, marks by words, `{word_ids}`, edits as the work from `exportWork()`, and an event `speak` for «прослушать».
- **Input "as typed".** The sheet has no field to type into. An answer typed from the keyboard is a field of `app`'s, and how to take it as it was typed is not for `canvas` to decide; what was found of it stands in [architecture.md](architecture.md) as a record.
- **What stays.** The element `<novatrail-canvas>` is one for all it shows. A new kind, if the author decides on one, comes with a new version of the package, without an edit of `app`: a subject comes as a module's data, not as code.

— *Why:* the author's word «второй тип канвы делать не будем». No module on a text canvas is in the first slice, and the module format has no such kind.

— *Rejected:*
- deferring the text canvas as an epic for later — the author decided to remove it;
- keeping the decisions on it in force until a return — the documents would describe `{word_ids}` and `speak`, which nobody builds, and `app` would wait for an event that will not come.

— *Consequence:* [architecture.md](architecture.md) — the purpose and bounds; README.md — the canvas kind.

## The sheet for the product

**R22. The eraser erases along the path of the press, whole strokes or, chosen in its popover, a part of them: everything its path came near leaves the sheet in one action when it is lifted, and one undo brings it all back. It is turned on by the element's property `tool` and by the pen's eraser. The writing history is every action as an event with the sheet's time — a stroke, an erasing, a cut, a clearing, an undo, and Select's, the tutor's and a lesson step's own —, and each names the IDs it removed or brought back. The sheet's clock is one for the strokes and the actions.**
- **Eraser — along the path.** A press takes each stroke whose line comes no farther than the reach from the eraser's path; a touch is a path of one point.
  - The strokes under the eraser vanish from the screen at once, and leave the sheet when it is lifted — in one action of erasing on the stack of undo and clearing. One undo returns them all, to their former places.
  - `pointercancel` throws the press away, and the strokes come back. A press without hits is not an action.
  - On the lift, those of the taken strokes that are on the sheet then leave: for what was removed during the press by undo or clearing and did not come back, there is nothing left to erase.
  - A tutor's mark is not seen when all its strokes are erased, and it comes back with them after an undo. The strokes under a press of the eraser remove it from the screen at once, and `pointercancel` brings it back.
  - In pen mode a finger does not erase. Without pen mode, a press of the eraser by a finger is canceled by a second finger that touched soon after: scrolling begins, and nothing is erased.
  - Outside the drawing surface, clipped to the visible part of the container — where a captured pointer goes — the eraser takes nothing, and the path goes on from its last place on the screen. While the statement is visible above the sheet, the drawing surface goes below it. Otherwise a pointer beyond the edge of the drawing surface would lead the eraser along the sheet's border, to which the coordinate transform pins it, and over the invisible part of the sheet.
- **Reach** — taking whole strokes, the eraser's radius, at least `ERASER_RADIUS_PX / k`, 10 CSS px on the screen, whatever the sheet's zoom, plus half the stroke's widest line, `INK_REACH`, 3 units, for a stroke with no style ([perfect-freehand 1.2.3's `getStrokeRadius.ts`](https://github.com/steveruizok/perfect-freehand/blob/f56f097/packages/perfect-freehand/src/getStrokeRadius.ts)); taking a part, its radius alone, and the cut is the pen's settings' own. `k` is taken at the moment of the press. A hit is computed on the polyline of the stroke's raw points: the index of rbush finds the strokes by their boxes, and our own code computes the exact distance from a segment of the path to the segments of the stroke. The index is rebuilt when the sheet's array of strokes has changed, and only when it is accessed.
- **Turning on.** The property `tool` — `"pen"` by default, `"eraser"`, `"select"` or `"hand"`: with the eraser the primary button erases.
  - The element's buttons of the tools switch it, and the element announces the learner's change of the tool by the event `toolchange`; the consumer may switch it too. Another value is a `TypeError`. A value assigned before the element is registered, the element takes at creation, and an invalid one leaves the pen and writes a warning to the console: an exception in the constructor would leave the element not working.
  - The pen's eraser — `button` 5, and bit 32 in `buttons` ([Pointer Events Level 3](https://www.w3.org/TR/2026/REC-pointerevents3-20260630/)) — erases with any `tool` but the hand, if the task allows the eraser. In a task without it the pen's back end does nothing, `tool = "eraser"` is a `TypeError`, and a new task without the eraser brings back the pen.
  - A press goes on as it began: a change of `tool` does not change it. One pointer at a time writes or erases.
- **Sheet** — the strokes in the order in which they went down, not by ID. The action of erasing keeps the erased strokes with their places, and undo returns them to the same places: there is no snapshot of the whole sheet.
- **The writing history** — events in the order in which the actions went down, with the sheet's time:
  - "stroke" — the time when it went down, and the stroke itself: the ID, the pointer type and the points with time and pressure. Usually it goes down with its last point. If the stroke ended without `pointerup`, and another action went down while it was being written, then no earlier than that action;
  - "erasing" — the time of the lift and the IDs of the erased strokes, in the sheet's order;
  - "cut" — the time, the IDs of the strokes the eraser of a part crossed, and the pieces it left, each a stroke with an ID of its own;
  - "clearing" — the time and the IDs of everything that was on the sheet;
  - "undo" — the time, the IDs it removed and the IDs it brought back;
  - "move", "copy" and "scale" — Select's: the time, the IDs it took and the new strokes; "tutor" — the tutor's act, the same way;
  - "keep" — a step of a lesson moved on: the IDs of the paper's strokes it took off, the words it keeps and the runs of rings it joined —, and "mark" — a mark the program put on a part or took off it.

  A redo is written as the action it does again.

  The time when an action went down does not decrease along the history. Folding the history gives the sheet without the rules of the stack: it only adds and removes IDs. The events are plain data, in JSON as they are, by `spec`'s type `HistoryEvent`. The history goes out by the property `history` and the event `historychange`, and comes in by the same property. The next ID after an assigned history is the greatest in it + 1. An assigned history passes through the actions of the work on the sheet, each recorded action must match the given one, and its time is checked only for its order.
- **The sheet's clock** — milliseconds from the first access to it, not decreasing. The input recorder takes the time of the points from it, and the work on the sheet the time of erasing, clearing and undo, and only when the action went down: an empty undo does not touch the clock. An assigned history continues it by `resume`: from its last event plus the pause of the groups and 1 ms more, and the sheet's time is the time of its history. The page's time — the `timeStamp` of a pointer event and `performance.now()` at the methods — is counted from one origin (sources 9.3).
- **Code:** in the DOM-free part — `clock.ts`, `geometry.ts`, `history.ts`, `eraser.ts` and `work.ts`, with tests in Node; in the element — `tool`, the routing of input between the recorder and the eraser, drawing without the strokes under the eraser, and one helper for the upgrade of properties, `#adopt`, through which a value set before registration goes, `history` before `marks`; the properties it does not take yet are Д35 in [run/DEBT.md](../run/DEBT.md).

— *Why:* the sources — sources 9.3, [perfect-freehand 1.2.3](https://github.com/steveruizok/perfect-freehand/tree/f56f097/packages/perfect-freehand), [Pointer Events Level 3](https://www.w3.org/TR/2026/REC-pointerevents3-20260630/), [`protocol.d.ts` of playwright-core 1.64.1](https://cdn.jsdelivr.net/npm/playwright-core@1.64.1/types/protocol.d.ts) and `tutor`'s format of a sample, [tutor@231bf8b, RUN.md](https://github.com/altnovatrail/tutor/blob/231bf8b/RUN.md).
- **A path, not a touch.** Going over several strokes with the eraser is one action and one undo. A touch stays a particular case.
- **Under the eraser — at once, off the sheet — on the lift.** So erasing goes down as a stroke does: one action, one `historychange`, one event of the history. `pointercancel` throws it away, and `exportWork()` during the press gives the sheet as it still is.
- **Events with their own IDs.** Whoever reads the history — the runner of `tutor` or of eval — does not need to repeat the stack rules of `canvas`: it folds the history only adding and removing IDs, and reads clearing as erasing from the format of `tutor`: «стирание — время и ID стёртых штрихов» ([tutor@231bf8b, RUN.md](https://github.com/altnovatrail/tutor/blob/231bf8b/RUN.md)). IDs are not data about a person, and they add no information about the writing.
- **One time for erasing — the lift's.** The format of `tutor` gives erasing one time, and the work changes when the eraser is lifted.
- **The order in which they went down.** If several touches at once are ever allowed, stroke 3 may go down before stroke 2, and an order by ID would differ from the order of writing.
- **Index by the change of the array.** Each action gives a new array of strokes, and an index built for its own array does not diverge from it. Editing the index on each action is two places for it to go out of sync for every kind of action: the action and its undo.
- **Reach in CSS px.** In the sheet's units the eraser on a phone 360 px wide would be three times smaller than on a screen of 1000 px. Erasing is written by ID, so the history does not depend on the screen.
- **The pen's eraser.** A pen turned over erases, as on paper, and nothing needs switching. It cannot be passed through the DevTools protocol: the tests give it by synthetic events, and on devices it is checked by hand (the protocol's `MouseButton` in [`protocol.d.ts` of playwright-core 1.64.1](https://cdn.jsdelivr.net/npm/playwright-core@1.64.1/types/protocol.d.ts)).
- **One clock.** By the DOM Standard `timeStamp` is a "relative high resolution coarse time", and by High Resolution Time `now()` is the "current high resolution time", and both are counted from the time origin of the global object (sources 9.3). The cost: `undo()` gets the time of `performance.now()`, which is later than the click, and the next points of a stroke being written may be pulled up to it by a few milliseconds.

— *Rejected:*
- an eraser by touch — several strokes would be erased by several presses and undone by several undos;
- each hit as an action of its own — going over five strokes would mean five undos;
- undo and clearing with the time only — everyone who reads the history would have to repeat the stack rules;
- a time for each erased stroke — the format of `tutor` does not know it, and the work changes on the lift;
- only `tool` — a pen turned over would not erase; only the pen's eraser — the mouse and the finger would not erase at all;
- the sheet in the order of the IDs, an index edited on each action and the reach in the sheet's units — for the reasons above;
- a snapshot of the sheet for each erasing — memory would grow by the whole sheet with each action, and erasing fits an action, not a snapshot.

— *Revisit:*
- the reach — by the probe on devices (Д7); the pen's eraser — if on devices it comes otherwise than in Pointer Events Level 3;
- a hit by the raw points — if on fast strokes the eraser misses the ink. perfect-freehand smooths the path (`streamline` 0.5), and at a sharp corner with sparse points the ink may move away from the polyline farther than `INK_REACH`. Then — compute by perfect-freehand's middle line, `getStrokePoints`.

— *Consequence:*
- `src/core/eraser.ts`, `src/core/geometry.ts` — the reach and the hits on the stroke's segments;
- `src/core/work.ts` — the sheet's order, the action of erasing and the index of strokes;
- `src/core/history.ts` — the events of the history, their fold and the check of an assigned history;
- `src/core/clock.ts` — the sheet's clock and its continuation of an assigned history;
- `src/core/groups.ts` — the groups built from the history with its time;
- `src/element/` — `tool`, the pen's eraser, the routing of input, the marks under the eraser, `history` and `historychange`;
- `src/eval/` — the history in a sample file;
- [architecture.md](architecture.md) — the input, the work on the sheet and its history, the sample file;
- [sources.md](sources.md) — the record of the eraser and the writing history.

**R23. The sheet is a stack of layers in its visible part, in the platform's order of the layers, and all the layers move in the frame in which the ink is drawn. The task's page fits the width of its area, up to 1000 CSS px, times the zoom, from half to twice, and stands at the sheet's left, the sheet going on past it. On the template is the task's grid, and the element shows the task statement above the sheet, as wide as the page, in the same scrolling. The element gets the task and the media files by the properties `task` and `media`, and the theme by CSS variables.**
- **The layers** stand in the stage, from bottom to top:
  - the author's template — an SVG with the grid, `aria-hidden`;
  - the module's widget, in its panel on the tracing paper;
  - the place of the demo of a worked example;
  - the tracing paper of a task from paper;
  - the tutor's sketch and his line markers, each an SVG;
  - the ink — the drawing surface;
  - the tutor's marks — `role="none"`, each visible mark `role="img"` with an `aria-label`;
  - over them, what the learner takes hold of: Select's shape, its handles and its bar, and the tracing paper's options, frame, sign, grip and bar. The circle of a hovering pen lies between the ink and the marks.

  All the layers are of one size and `position: absolute`. The `viewBox` of each SVG is the visible part of the sheet in its units, `vx vy W/k H/k`, for a stage W × H CSS px. One layout sets it, in the same frame in which the ink is drawn: on scrolling and on a new size.
- **The view** is `k`, `vx` and `vy` (`View` in `src/core/screen.ts`): k = min(A / 1000, 1) for a container A CSS px wide as laid out — `fitScale`, the cap `K_MAX` —, times the page's zoom, from `ZOOM_MIN` to `ZOOM_MAX`, and `vx`, `vy` the left and the top of the visible part, in units. The cap is the layout's alone: the `k` of input, of the eraser's reach and of drawing comes from the sheet's rectangle on the screen, `scaleFor`, with no cap.
- **The page and the sheet.** The page stands at the sheet's left, with no margins, and the sheet goes on past the page, the ink and the tracing paper, a view to the right and two down, within its reach, `#reach`. The column is as wide as the sheet × k, and the container is `overflow: auto` and runs left to right whatever the page's direction: it scrolls across too. The element is as tall as the statement and the sheet unless it is given a height; then they scroll in it. The consumer's `--novatrail-canvas-pad-top` and `--novatrail-canvas-pad-bottom` pad the column: the statement starts below the first, and the sheet scrolls up past the second.
- **The stage** is the visible part on both axes: it sticks to the container's top and left, as wide and as tall as the container, or as the sheet × k where that is less. The drawing surface takes a pixel of its buffer for each device pixel, and a new density — the window on another screen, the browser's zoom — lays it out anew. In an element with a height the buffer is no larger than the container however far the sheet goes; in one without, it is as tall as the sheet.
- **The visible part** follows the scrolling, `#scrolled`, from where the sheet's top and left stand in the container's content, `#sheetEdge`. While the statement is in view, the drawing surface goes on below the visible part of the container, and the eraser takes nothing there, nor anything out of sight. A new width, or a statement of a new height, keeps the top left corner of the visible part at the same place of the sheet, unless the sheet's top, or its left, is in sight. A new height of the container alone touches no scrolling: a scroll in progress is not cut off.
- **Input** is taken by the drawing surface, the bar's buttons, the handles and bars that stand over the layers, and, on a step that waits on it, the widget's panel, through a hole in the drawing surface. The other layers have `pointer-events: none`, and no `pointer-events` is set on the drawing surface and its ancestors, so the consumer's `none` on the element reaches the drawing surface. One exception is a worked example's sheet: its drawing surface has `pointer-events: none` by a rule on the sheet's class, and a finger on it scrolls as the browser does. The stage bans the context menu and selection.
- **The grid** is squares, lines or dots: `squares`, `lines` and `dots`, as spec names them.
  - The step is from 20 to 500 units, 50 by default.
  - The lines lie strictly inside the sheet, at `i × step`, over the whole sheet as far as it goes, and their thickness is in CSS px at any `k`. The dots stand where the lines would cross.
  - A sheet without a task is in squares of 50: the module format knows no sheet without a grid. A task from paper has the grid the learner chooses, blank among them, and its dots and squares thin out where they would crowd on the screen: the step is doubled until it is wide enough (`thinned`).
  - The grid is built by the DOM-free part, `grid.ts`: squares and lines as a path, `gridPath`, and dots as the tiles of an SVG pattern, one dot in the middle of a tile a step square, over the rectangle of the rulings, `dotsTiling`. The browser draws a pattern's tile once and repeats it, while a path of dots draws the round cap of each again whenever the sheet scrolls and the `viewBox` moves: a sheet past the page held 14,248 of them, and a frame that scrolled took more than twice as long in Chromium and a third longer in WebKit (measurements 1.17). The dot of the tile is the bands' dot, a stroke of no length with `non-scaling-stroke`, which keeps its width in CSS px inside the pattern as on the sheet.
- **The statement** is above the sheet, in the element itself and in the same scrolling; a worked example's parts stand between it and the sheet.
  - It is as wide as the page at its fit, and sticks to the container's left: it scrolls down alone. It keeps the element's own direction, `--direction`, while the container runs left to right.
  - Paragraphs are text, through `textContent`, and pictures are an `<img>` from a `Blob` that the function `media` gives. The statement inherits its font and color from the consumer, and its language is the module manifest's, the property `manifest`, and without one the element's own.
  - A picture stands in a frame of its own size, and the size is given by the task. While the picture has not come, or if it never comes, the frame shows its description, and a screen reader reads it as a picture. A picture with an empty description is decoration, and it has no frame.
- **The pictures' files** are held by the element's one loader. A reference is one file and one call of `media`, however many pictures show it — the task statement, the example's statement, the demo's parts and the sheet's areas. A file is held while what the element shows names its reference, and the element asks for all of an example's pictures when the example comes. The `blob:` URL is one per reference while the element is on the page, and the loader decodes it, once, before a picture shows it. It is revoked when nothing names the reference any more, when the file did not decode and when the element has left the page. A reference without a file is asked for again with every new task and example, when the element returns to the page and at a new function `media`, which does not cancel the loads already begun.
- **No formulas** in a statement above the sheet: the format's paragraphs are text. The words read from the learner's own paper are another thing: a fraction or a power there is MathML.
- **Properties:**
  - `task` — the open view of the module format, checked as strictly as the schema: a field the open view does not have is a `TypeError` with its name. Only `undefined` omits a field, and `null` is a value, and a wrong one. The same task, or one equal to it by its template, changes nothing, and another changes only the template, and in it only what has changed: the grid or the statement. The work stays, since a new task is a new element;
  - `media` — a function that returns a `Promise<Blob>`;
  - `tool`, `task` and `media`, assigned before the element is registered, go through one shared helper: an invalid value leaves the property as the element starts it, and gives a warning.
- **The theme** is the variables `--novatrail-canvas-paper`, `--novatrail-canvas-ink` and `--novatrail-canvas-grid`, with light defaults at every `var()`; the bar and the marks have variables of their own.
  - In forced colors mode the system ones stand in their place: Canvas, CanvasText and GrayText.
  - The ink is drawn in the drawing surface's color as its style computed it, and is redrawn on a change of the theme.
  - The picture of the work and the crop are on white, whatever the theme.
  - The element is horizontal at any writing mode of the page, `:host { writing-mode: horizontal-tb }`.
- **Code:**
  - in the DOM-free part — `grid.ts`, `task.ts`, `fitScale` and `scaleFor` in `screen.ts`, `SHEET`, `REACH` and `extentOf` in `sheet.ts`;
  - in the element — the scene of layers, `#layout`, `#reach`, `#sheetEdge`, `#place` and `STYLE` in `index.ts`, and the statement in `statement.ts`;
  - tests in the browsers — `layers.test.ts`, `statement.test.ts` and `wide.test.ts`, the sheet past the page; forced colors mode is two Vitest instances, `forced colors chromium` and `forced colors firefox`, each with `forcedColors: "active"` in Playwright's context, `forced-colors.test.ts` — WebKit has no forced colours to emulate (measurements 1.5);
  - on the page for probes, `demo/` — the grid's kind and step, a statement with a picture and the dark theme.

— *Why:* the page stands at the left with the sheet past it: a sheet that grows with the ink gives room wherever the learner writes. The sources — sources 9.4; [SVG 2](https://www.w3.org/TR/2026/CR-SVG2-20261006/), [CSS Color Adjustment Level 1](https://www.w3.org/TR/2025/CR-css-color-adjust-1-20251216/) and [CSS Custom Properties Level 1](https://www.w3.org/TR/2022/CR-css-variables-1-20220616/); for formulas, [browser-compat-data v8.1.7](https://github.com/mdn/browser-compat-data/blob/v8.1.7/mathml/elements/math.json), [web-features 3.44.0](https://github.com/web-platform-dx/web-features/blob/v3.44.0/features/mathml.yml) and the READMEs of [KaTeX 0.19.1](https://cdn.jsdelivr.net/npm/katex@0.19.1/README.md) and [Temml 0.14.0](https://cdn.jsdelivr.net/npm/temml@0.14.0/README.md); for the tasks and the statement, [tutor@6af03a2](https://github.com/altnovatrail/tutor/tree/6af03a29585789dc51f5f359b67d2ff82e8add79), MathTrail's [standalone@e90334e](https://github.com/mathtrail/mathtrail-standalone/tree/e90334e1946ae26c627263075ae886636aa49270) and [canvas-api@0901af0](https://github.com/mathtrail/canvas-api/blob/0901af0/docs/spec.md), the illustration [`draft/NovaTrail Widget.html` of `spec` v0.2.18](https://github.com/altnovatrail/spec/blob/v0.2.18/draft/NovaTrail%20Widget.html) and [app@7a96676](https://github.com/altnovatrail/app/tree/7a966769bbc968f1709ce285ddcf3cc38c48b504); the probes, measurements 1.10.
- **The layers move in the ink's frame.** The browser takes the scrolling step before the frame callbacks (HTML Standard), and Chrome's compositor thread assembles frames even without the main thread. A layer that scrolls by itself would get a frame or two ahead of the ink on scrolling: the ink is redrawn by the scroll event. Moved in one frame, the layers lag all together and do not drift from one another.
- **`viewBox`, not a shift of an SVG the size of the whole sheet.** The browser rasterizes only the visible part, and a fractional shift does not blur the lines in CSS px. The thickness at `non-scaling-stroke` the browser computes from the viewport of the outermost SVG (SVG 2), so a transform of the page does not change it either.
- **The statement above the sheet:**
  - so it is at canvas-api — «текст над листом, а не часть листа», — on `tutor`'s board and in `spec`'s prototype;
  - HTML text grows with the browser's zoom and wraps by the width, while the page grows with the browser's zoom only until the page fills the element's width, and past it with the bar's zoom;
  - the statement's place on the sheet would depend on the device's fonts, while the strokes lie in the sheet's units. On another device the text would end up under the ink, and the answer slots could run onto it.

  spec has it so: the statement is part of the author's template, and the canvas kind decides whether it stands above the canvas or on it.
- **The statement as wide as the page**, at its left: it stays in sight and wraps as it would on the page alone while the sheet goes by under it.
- **Formulas.** Neither `tutor`'s tasks nor the 603 tasks of MathTrail standalone have any: there it is text with the signs ×, :, − and fractions of the form a/b. Nor are there libraries of formulas: neither KaTeX, nor MathJax, nor MathML is at `tutor`, at canvas-api or at standalone.
- **The picture's frame.** The task gives the picture a size, and the place for the picture is held until it comes: neither the text nor the sheet moves under the pen. A screen reader will read the description, and while the picture is not there, the learner will see it too.
- **The files' URLs:**
  - MDN advises revoking the URL when the picture has left the document, not on load;
  - moving the element on the page is a disconnection and a connection in one task, so the URL is revoked after a microtask if the element has not come back;
  - otherwise the pictures of every task would be held in memory while `app` is open, since the consumer moves to a new task with a new element.
- **The cap of `k`:**
  - a drawing surface as tall as the sheet, in an element without a height, grows with the square of `k`. At a width of 2560 px and a density of 2, the page alone would take a buffer of 5120 × 7168 pixels, ≈147 MB, without the cap, and of 2000 × 2800, ≈22 MB, with it;
  - a square of 50 px and a line of 3 px stay on a wide screen as they are on paper, a pixel a unit as on the picture of the work.
- **The cap at the layout, not at the input.** An element 800 px wide in an ancestor with `transform: scale(1.5)` is wider than 1000 px on the screen. With the cap at the input the points would land 20 % off.
- **A variable's default at every `var()`.** A declaration in `:host` would set the variable on the host itself, and the value the element inherits from the page would not reach the shadow tree.

— *Rejected:*
- layers that scroll together with the content, and a shift of an SVG the size of the whole sheet instead of `viewBox` — for the reasons above;
- **a grid of dots as one path** — for the reason above; **the dots of the visible part alone**, a path rebuilt as the sheet scrolls — as fast in WebKit as the pattern, slower in Chromium, and a path written anew at every step of the grid; **dots as a CSS background** — as fast, but a second way of moving a layer beside `viewBox`; **dots on a drawing surface of their own**, filled by a pattern each frame — slower in WebKit than the path; **a dot of the tile by its radius**, set from `k` — one more attribute the layout writes at each new scale, where the stroke keeps its width by itself;
- the statement on the sheet — for the reasons above; the statement at the consumer — spec gives the canvas the display of the module's content: the statement and media;
- the page in the middle of a wide screen, with margins at its sides — the sheet grows to the right, and nothing would fill the room at the page's left;
- `k` with no cap — the drawing surface's buffer and the square would grow with the screen, and each consumer would guard against it by itself;
- the fit with a lower limit too — the page would not fit the width of a narrow screen;
- the cap at `scaleFor` — for the reason above;
- formulas now — KaTeX 0.19.1 with its own CSS and 60 font files, Temml 0.14.0 or MathML from the open view: the tasks do not need them;
- a picture that has not come silently disappearing, as in standalone — the learner would lose what is on it;
- an event to the consumer about a picture that has not come — `app` knows anyway that its function gave no file;
- a theme without variables — `app` could not set a dark theme.

— *Revisit:*
- the cap of `k` — by the probe on devices;
- a drawing surface the size of the whole sheet with the native scrolling, without lag, — to measure there too;
- formulas — when a task needs them: with no dependencies — MathML Core, and from LaTeX — Temml;
- the statement on the sheet — if the module format puts on the sheet pictures that one writes over.

— *Consequence:*
- `src/core/` — the grid, the task, the view, the reach;
- `src/element/` — the layers, the layout, the statement, the theme and their tests;
- `demo/` — the grid, a statement with a picture, the dark theme;
- `vitest.config.ts` — the instances of forced colors mode;
- [architecture.md](architecture.md) — the purpose and bounds, the drawing engine and the layers, the sheet's logical coordinates, accessibility.

**R24. The stroke groups are by nearness in space and in time. Two strokes are neighbors if there are no more than 2 s between them, and the boxes of their points come closer than a square — 50 units horizontally and vertically. A group is the strokes that a chain of neighbors joins. The rule takes the visible strokes and counts in integers: in tenths of a unit and in milliseconds. The labels are A, B, C… by place, top to bottom. The group's rectangle is in the sheet's units, and the group box in fractions of the crop is computed by the crop.**
- **The input** is the visible strokes of the final sheet with the time of their points: the fold of the writing history, which is also the strokes on the sheet. What is erased and what is removed by undo does not enter the groups, and what is brought back by undo enters with the time when it was written. Erasing and undo do not split groups. A stroke without points or one ID on two strokes is a `TypeError`, and a rule whose limit is not a finite number from 0 is a `RangeError`.
- **Integers.** Places are in tenths of a unit, `round(10 × v)`, and time is in whole milliseconds, `round(t)`: so the sample records them. A half is rounded up: 100.05 units is 1001 tenths. A stroke's span is from the earliest time of its points to the latest. Further on the rule only subtracts and compares.
- **Neighbors** — both conditions at once, and in both the boundary is included:
  - the pause between the strokes — from the end of the earlier one to the start of the later one, and 0 for strokes that overlap in time, which the sheet does not write, for one pointer writes at a time, but a history given to it may hold — is no more than 2000 ms;
  - the gap between the boxes of their points is no more than 500 tenths, 50 units, horizontally, and as much vertically.
- **A group** is the strokes linked by a chain of neighbors. The candidates for neighbors are found by an rbush index over the boxes in tenths, widened by the threshold: on integers this is exactly the condition of place. Time is checked separately.
- **The labels** are by place, top to bottom:
  - the order is by the group's rectangle in tenths: top, left, bottom, right. Then by the earliest start, and only if that too is the same — by the smaller ID;
  - the labels are A…Z, then AA…AZ, BA…ZZ, AAA…;
  - in the table "label → strokes' IDs" the IDs go in ascending order;
  - the sample sets the labels before it renumbers the strokes by place.
- **The group's rectangle** is the common rectangle of the points of its strokes in the sheet's units, `[ymin, xmin, ymax, xmax]`, by the geometry it was given: on the device by the raw strokes, in the sample by the recorded ones. The "group box" is already fractions of the crop: the crop computes it, and its `h_med` is over stroke bundles, without time. The groups give the crop the boxes and the table "label → strokes' IDs".
- **What follows from it:**
  - what is written later next to older writing is a group of its own;
  - a stroke that touches two groups joins them only if it is no farther than 2 s from the strokes of both. Otherwise it enters the one that is nearer in time, or stands alone;
  - lines written one after another do not merge: under a stroke of a line lies a stroke written a line later. The exception is short lines of one or two signs;
  - a drawing holds together while its neighboring parts are written without a pause for thought;
  - a tutor's mark with a group label holds on to the strokes of its group's row of the table of its submission;
  - the clock after an assigned history runs from its last event plus 2001 ms, so the first stroke of a new session is no neighbor of the strokes of the past one. `exportWork()` takes the groups from `groupsOf`.
- **The eval protocol** holds this rule as it is written here, and assigns an erased stroke to the groups of the visible strokes that would have been its neighbors: without visible neighbors — to none, with neighbors in two groups — to both. Its test vectors are `vectors/eval/v1/groups.json` of the package `@altnovatrail/contracts`. The rule changes only in `spec`, and `canvas` brings a change as a row «For spec's registers».
- **Code** — `groups.ts` in the DOM-free part, with tests in Node:
  - the rule `GROUP_RULE`;
  - the groups `groupsOf`;
  - the pairs of neighbors `neighboursOf`;
  - the rectangle `rectOf`;
  - the label `labelOf`.

  The synthetic sheets are in the tests, and the groups test checks the sheet's code against the eval protocol's vectors. On the page for probes, `demo/`, — the groups under the sheet and the rule's fields.

— *Why:* the sources — sources 9.5, the code and documents of `tutor`, `spec` and MathTrail and the languages' specifications linked below.
- **Nobody had the rule.** `tutor` builds the groups «так, как их построит устройство, — по пространству и времени, без разметки», and neither the algorithm nor the thresholds were at `tutor`, at `spec` or at MathTrail ([tutor@016d1e5](https://github.com/altnovatrail/tutor/tree/016d1e50f5544bbc55f7f98e43ab33eaa2d92de0), [`spec` v0.2.32](https://github.com/altnovatrail/spec/tree/v0.2.32), MathTrail's [canvas-api@0901af0](https://github.com/mathtrail/canvas-api/blob/0901af0/docs/spec.md) and [standalone@491d5c2](https://github.com/mathtrail/mathtrail-standalone/blob/491d5c28c255353b50b84ab1dc68a7022a3a7d55/SPEC.md)). So the rule is `canvas`'s own, and the eval protocol took it from here.
- **Pairs, not series.** Time is compared between two neighbors, not over the whole sheet. So a return to older writing amid fast work elsewhere still gives a group of its own.
- **2 seconds.** The mean pause of writing in children of grades 3 and 5 is about 400 ms, and 2000 ms is the threshold below which studies of writing count a pause as part of the writing itself (sources 9.5). A longer pause is thought, and what is written after it is already another thought.
- **A square in both directions.** Digits in neighboring squares of the default grid are one group, and across an empty square they are different ones. Vertically the same square holds dots, fraction bars, underlines and the crossbars of a drawing. Lines are kept apart by time: under a stroke lies a stroke written a line later.
- **The sweep** of other pauses, squares and rules over ten synthetic sheets (measurements 5.1): the accepted rule breaks none, half the square's height takes the drawing apart, a shorter pause too, and a longer one runs lines together. A column whose answer digits are written with a thought of 2.5 s each splits under every pause of up to 2 s: this is the price of the pause.
- **Integers and subtraction.** `tutor`'s runner repeats the rule in Go, and the Go specification allows several floating-point operations to be fused into one and to give a different result. In JavaScript `Math.hypot` is an approximate function ([the Go specification at 72edc30](https://github.com/golang/go/blob/72edc307c89f81d0f1270dcb02d48ad976803551/doc/go_spec.html); [ECMAScript at 40ce6f2](https://github.com/tc39/ecma262/blob/40ce6f206b5669e69bf010a38267ae24a2843404/spec.html)). So the distances along the lines of strokes in the two implementations could diverge at the boundary. Here only the conversion to integers rounds — one multiplication by 10 and the rounding of a half up —, and further on the rule subtracts and compares integers and rounds nothing.
- **Labels by place.** Labels in the order of writing would give away the course of the work, which a sample of the eval set holds no longer. The ID is also the order of writing, so it decides only when two groups coincide both in place and in start.

— *Rejected:*
- **series by pauses:** a pause longer than 2 s over the whole sheet starts a new series, and a group is only inside a series. A fast return to older writing would merge with it, and what is written later next to older writing would be no group of its own;
- **a group is open while it is being written:** a stroke enters the group next to it if its last stroke landed no earlier than 2 s before. Lines would then be kept apart only by a vertical threshold smaller than the gap between lines, 12 units, and dots and bars farther than 12 would move away into groups of their own. Besides, the rule depends on the order of traversal, and it is harder for the runner to repeat;
- **place alone:** what is added later would merge with the earlier writing, and the groups would diverge from those of `tutor`'s measurement;
- **the thresholds 50 × 25** — by the sweep above: the "ladder" falls apart;
- **the distance along the lines of strokes:** a circle around the answer would not take everything inside it, but the root and the fused operations would set the device and the runner apart at the boundary;
- **thresholds from the grid step or from the size of the handwriting:** the rule would need the task's step or an estimate of the handwriting of its own — the device, the runner and the sample alike;
- **a pause of 4–6 s**, like the long pause in `tutor`'s action log and at canvas-api's line ([tutor@016d1e5, `docs/decisions.md`](https://github.com/altnovatrail/tutor/blob/016d1e50f5544bbc55f7f98e43ab33eaa2d92de0/docs/decisions.md); [canvas-api@2796f48, `docs/spec.md`](https://github.com/mathtrail/canvas-api/blob/2796f48/docs/spec.md)), — by the sweep above;
- **labels in the order of writing**, as in the study's example, — they give away the course of the work; **labels by reading lines** — they need a rule of lines of their own;
- **erasing and undo as a boundary of groups:** a correction in place would tear a digit off its number;
- **groups over the whole history, with the erased strokes:** an erased stroke would glue visible ones together, and it is not in the picture;
- **boxes in fractions of the crop in the rule of groups:** they need `sheet_box`, the crop's width and height, and that is the crop's;
- **`h_med` over the groups:** a median over groups is fragile: a sheet with one drawing and one number gives the median of two numbers, (300 + 32) / 2 = 166 units, and the digits on the crop come out ≈ 6 px.

— *Revisit:*
- by `tutor`'s measurement, which compares the labels with the model's box, only on the models of Claude ([tutor@016d1e5, `docs/decisions.md`](https://github.com/altnovatrail/tutor/blob/016d1e50f5544bbc55f7f98e43ab33eaa2d92de0/docs/decisions.md)). The reference for the groups is the markup by lines: a group must not go beyond a marked-up line;
- when a task's grid step is not 50 — the thresholds, maybe, from the step;
- if the measurement shows that the merging of short lines in a row gets in the way.

— *Consequence:*
- `src/core/groups.ts` and `groups.test.ts` — the rule, its functions, the synthetic sheets and the test against the eval protocol's vectors;
- `src/core/crop.ts` — the group boxes in fractions of the crop;
- `src/element/` — the clock after an assigned history and `exportWork()`;
- `demo/` — the groups under the sheet and the rule's fields;
- [architecture.md](architecture.md) — the work on the sheet and its history, the sheet's logical coordinates;
- a change of the rule is a row «For spec's registers», `run/QUESTIONS.md`: it changes only in the eval protocol.

**R25. The crop for checking is by stroke bundles: the scale is such that the lower median of the bundles' heights, but no higher than 100 units, becomes the digit height D. The crop fits into Claude's standard level — no longer than 1568 px and no more than 1568 tokens —, and a side smaller than 200 px gets a wider margin. The line of a stroke with no style is D / 12, of one with a style its width at the crop's scale, and the group boxes are by the ink, outward. The crop's numbers are computed in integers, and the raster and the PNG are code of its own, the same in any JavaScript engine.**
- **The input:**
  - the visible strokes of the final sheet, their stroke groups and the digit height D — an integer number of px from 1 to 256, 24 unless the module's manifest names another; on a task from paper the tracing paper's rectangle too;
  - places are in tenths of a unit, `round(10 × v)`, a half up, as for the groups. So both the numbers and the raster are computed;
  - errors:
    - a point that is not finite or is outside the sheet's reach, a D not from the range — `RangeError`;
    - a stroke without points, an ID twice, groups that do not cover the visible strokes exactly once each — `TypeError`;
  - an empty sheet gives no crop, and in its place is `null`: it is cut off before the AI call.
- **Bundles and `h_med`:**
  - a stroke lower than 15 units is a bar: a dot, a minus, a fraction bar, an underline. It does not count and links nothing;
  - the other strokes whose boxes touch or overlap are one bundle. A gap of no more than 0 horizontally and vertically, the link is by a chain, and time does not matter;
  - `h_med` is the lower median of the bundles' heights: the ⌊(n − 1) / 2⌋-th from the lowest. If there are no bundles, `h_med` equals 15 units;
  - the scale takes it no higher than 100 units: H = min(`h_med`, 100).
- **The scale and the limit:**
  - D′ is the largest integer no greater than D at which the crop fits into the limit; s = D′ / H;
  - w₀ = ⌈(B.xmax − B.xmin) × s⌉ + 2m, where m is 12 px or, if larger, half the widest line rounded up and a pixel more, and B is the box of the visible points, on a task from paper of the tracing paper too; h₀ — the same way;
  - the width is max(w₀, 200), the left margin is m + ⌊(width − w₀) / 2⌋, and the work stands in the middle. The height and the top margin — the same way;
  - the limit is Claude's standard level: max(width, height) ≤ 1568 and ⌈width / 28⌉ × ⌈height / 28⌉ ≤ 1568 tokens. At D′ = 1 the crop always fits.
- **`sheet_box`** is where the crop together with its margins lies on the sheet, in the sheet's units: xmin = B.xmin − left margin / s, xmax = xmin + width / s, y — the same way. Its formula is `sheetBoxOf`. By the `sheet_box` of its submission, with its margins, the model's box in fractions lands on the sheet — in integers, on the crop itself, with the same numbers as its raster —, and by it the element checks the context that came back with the marks.
- **The line** of a stroke with a style is its width at the crop's scale, 1 px at least; of one with no style, max(D′, 12) / 12 px: at 24 px — 2, at 16 — 1.33, at 48 — 4, and no thinner than 1 px. At any D up to 256 the half of a line with no style is smaller than 12 px, so only a styled line widens the margin.
- **The group boxes** are the group's ink: the rectangle of its points, widened by half the group's widest line and by the pixel of its edge, in fractions 0–1000 of the crop, `[ymin, xmin, ymax, xmax]`. The raster also paints this pixel, so every pixel of the group's ink lies in its box. The minimum is rounded down and the maximum up, so min < max for any group, a dot's too, as a box of the observation must be.
- **Integers:**
  - the tenths of the points, H, D′, the margins and the sizes are integers smaller than 2^53. JavaScript computes them exactly, and Go in `int64`;
  - `s`, `sheet_box` and the line are each one division of two integers, and IEEE 754 rounds it the same way in both languages;
  - the formulas in integers are in the header of the test vectors.
- **The raster:**
  - gray, one byte a pixel, when no stroke has a style: white is 255, ink is 0; RGB, three bytes, when one has;
  - a stroke's segment is a line of one width with round ends, and a stroke of one point is a dot as wide as the line;
  - a pixel takes the fraction that the line covers, by a slope of one pixel at the edge, and in gray the darkest of what covers it. The segment's ends are taken in one order, however it was written;
  - in RGB each stroke is one layer, laid by ID ascending: a pen or a liner is its colour at its opacity over what lies under it, a marker multiplies what lies under it by its colour, at its opacity, and a stroke with no style is black and opaque;
  - only +, −, ×, ÷, `Math.sqrt` and `Math.round` go into a pixel: ECMAScript rounds them the same way, and the bytes are the same in any engine.
- **PNG** — an encoder of its own:
  - the signature, IHDR, one IDAT and IEND, with no ancillary chunks;
  - gray or RGB, 8 bits a channel, as the raster is;
  - inside — a zlib stream of one block of fixed Huffman. Each row is without a filter, and a repeat is searched for in two places: the byte before and the row above;
  - the worst case in gray is 9 bits per pixel, at 1568 tokens ≈ 1.4 MB, and in base64 less than 2 MB. The gray crop of a sheet of lines weighs a few KB, and that of the whole sheet about 10 KB.
- **What follows from it:**
  - a drawing, a fraction, a column and a circle around the answer do not throw the scale off;
  - the scale depends neither on the groups nor on the order of writing: the same final sheet gives the same crop;
  - the crop of a measurement sample matches `app`'s crop byte for byte: both compute in tenths. For the eval-set samples and the child samples the numbers are the same: the resampling keeps the extreme points of a stroke, so `h_med` is by the recorded geometry and the boxes by the groups. The synthetic samples are drawn by the same code;
  - the weak spots are lines that touch, a cross through the whole writing and a frame around everything. They glue the bundles together, and the digits come out smaller than D;
  - long work is drawn smaller than D, and D′ says so.
- **The rule is `spec`'s eval protocol**, as written here: the device and `tutor`'s runner draw by it, and the runner converts the strokes to the crop's pixels with the same integers. The term "stroke bundle" is in `spec/docs/concepts.md`'s glossary. The protocol's `bundle_median` is h_med itself, and the crop's `exact.median` is H in tenths, min(h_med, 1000), the height the scale takes. The rule changes only in `spec`.
- **Code** — the DOM-free part, with tests in Node:
  - `crop.ts` — the constants `CROP`, the bundles `bundlesOf`, the median `medianOf`, the crop's numbers `cropOf` and `sheetBoxOf`;
  - `raster.ts` — the pixels `rasterOf` and the crop's PNG `pictureOf`;
  - `png.ts` — the encoder `encodePNG`;
  - `sets.ts` — the union-find of the bundles and of the groups, and `geometry.ts` — the conversion to tenths, shared with the groups;
  - `exportWork()` calls `groupsOf`, `cropOf` and `pictureOf` through `workForCheck`, and takes D from the module manifest, `canvas.digit_height` — from 1 to 256 px, 24 by default. The entry point `core` exports the types `Crop` and `Frame` and none of the rules of `crop.ts`, `raster.ts` and `png.ts`: the eval protocol has them.

  The synthetic sheets are `sheets.fixture.ts`, outside the build and the package, and the crop test checks the code against `vectors/eval/v1/crops.json` of the package `@altnovatrail/contracts`. A test in Chromium checks that the browser reads the PNG into the same grays. On the page for trials — the crop at the chosen digit height and its size at the heights of eval.

— *Why:* the device and `tutor`'s runner must draw one picture of the same work, a model must read it, and its size must cost what any model of Claude takes whole. The sources — sources 9.6; [tutor@74f0019](https://github.com/altnovatrail/tutor/tree/74f0019b2742a0d6a4e7ee5732da8d7f31da16a4), `spec` [v0.2.18](https://github.com/altnovatrail/spec/tree/v0.2.18) and [v0.2.32](https://github.com/altnovatrail/spec/tree/v0.2.32), MathTrail's [canvas-api@0901af0, `docs/spec.md`](https://github.com/mathtrail/canvas-api/blob/0901af0439280334b3da33ffc4cc5c853e4403ff/docs/spec.md); [ECMAScript at 40ce6f2](https://github.com/tc39/ecma262/blob/40ce6f206b5669e69bf010a38267ae24a2843404/spec.html), Go's [`math/sqrt.go` at 0d37007](https://github.com/golang/go/blob/0d37007fda071631fbcb520b99c85a8e4c93108a/src/math/sqrt.go) and [the Go specification at 72edc30](https://github.com/golang/go/blob/72edc307c89f81d0f1270dcb02d48ad976803551/doc/go_spec.html); [PNG, Third Edition](https://www.w3.org/TR/2025/REC-png-3-20250624/), [RFC 1950](https://www.rfc-editor.org/rfc/rfc1950) and [RFC 1951](https://www.rfc-editor.org/rfc/rfc1951).
- **The median of the groups is fragile.** A stroke group is the whole writing: a fraction, a column, lines in a row. On the "ladder" the ordinary median of the groups is 46 units at a digit of 36, and a drawing with a number gives the mean of the drawing and the digit, 168. Bundles take a sign on its own, and a drawing as one bundle.
- **The sweep** over twenty-six synthetic sheets (measurements 5.2): no rule is without failures — bundles break on lines that touch, the heights of strokes on a drawing next to a number, the stroke groups on a fraction, a column and words.
- **The standard level.**
  - Claude has two levels: "Standard | All other models | 1,568 px | 1,568" and "High-resolution | Claude 4.7 and later models | 2,576 px | 4,784". A picture costs "⌈width / 28⌉ × ⌈height / 28⌉ visual tokens", and "Images larger than either limit are downscaled before processing".
  - `tutor`'s Claude adapter tells the API to reject a picture that the API would downscale. A crop larger than the model's limit would fail the call.
  - The standard level is taken by any model of Claude, and by OpenAI at `high` — up to 2,500 patches of 32 px and 2048 px — too.
  - A sheet filled with digits of 36 units fits at D = 32: 913 × 1269 px, 1518 tokens.
- **No smaller than 200 px.** "Claude might hallucinate or make mistakes when interpreting low-quality, rotated, or very small images under 200 pixels". An answer of one digit at 24 px is about 12 × 24 px of work: the margin around it grows, and the scale does not.
- **The line D / 12.** `tutor`'s board draws 3 px at one unit per pixel, and the digit of its synthetic samples is 36: that is 1/12. Crops at different D are one drawing at different scales. At canvas-api the line was 4 units at one pixel per unit.
- **Boxes by the ink.** In `spec` a box of the observation is valid only if «целые 0–1000 и min < max», and the adapter checks it. For a group of a dot or of a bar a box by the points degenerates. The raster paints pixels another half pixel beyond the edge of the line, so without the pixel of the edge the light edge of the ink would lie outside the box.
- **Integers and one division.** Go may fuse "x*y + z" into one operation ([the Go specification at 72edc30](https://github.com/golang/go/blob/72edc307c89f81d0f1270dcb02d48ad976803551/doc/go_spec.html)), while a division of two integers is one operation, and IEEE 754 rounds it the same way. Computing `sheet_box` by its formulas in floating-point numbers diverges from the exact result in the last bit in about a third of cases — 948.4499999999999 instead of 948.45 on a probe of 100,000 random sheets —, so the vectors carry integers.
- **A raster and a PNG of its own**, in the DOM-free code: the HTML Standard does not set the bytes of a PNG (sources 3.1), and the browser's drawing surface brings in noise. In ECMAScript `Math.sqrt` is "Return 𝔽(the square root of ℝ(n))", and `hypot` and trigonometry are "implementation-approximated". So perfect-freehand does not go into the crop.

— *Rejected:*
- **the median of the stroke groups** — by the sweep: a fraction, a column and lines in a row are one tall group;
- **the heights of strokes** — by the sweep: a drawing of many tall strokes next to one number throws the scale off;
- **bundles by the touching of lines, not of boxes** — the sample's resampling would change the touching, and the median would jump;
- **the ordinary median** — with two bundles, a drawing and a number, it is their mean;
- **bars that link** — a fraction whose bar touches the digits becomes one bundle;
- **perfect-freehand and the browser's drawing surface on the crop** — approximate functions and the browser's noise would change the bytes;
- **deflate without compression** — 1.2 MB for the crop of the whole sheet;
- **dynamic Huffman** — it would compress better, but it needs code trees of its own and their own recording, and the crop of a sheet of lines weighs a few KB anyway;
- **LZ77 hash chains** — the repeats of strokes on white are runs of white and the row above;
- **an alpha channel** — the crop is on white; **RGB for every crop** — strokes with no style are black, and gray is a third of the bytes;
- **Claude's high level** — a model of the standard level would downscale such a crop, and `tutor`'s adapter rejects such a one;
- **a crop without a lower limit** — it can be smaller than 200 px;
- **a line as on the screen, 3 units × s,** — thin for large handwriting, bold for small;
- **a constant line, 3 px,** — bold at 16 px and thin at 48;
- **boxes by the points with the rounding of a half** — for a dot and a bar min = max, and the observation does not accept such a box;
- **boxes by the edge of the line, without the pixel of the edge,** — the light edge of the ink goes outside the box.

— *Revisit:*
- by `tutor`'s measurement of the AI's reading: the median, the heights D and the line — when it shows at which heights the model reads better;
- when the list of admitted models is fixed: if they are all of the high level, the limit can be raised;
- if lines that touch or crosses through the writing turn up in the samples — the rule of bundles.

— *Consequence:*
- `src/core/crop.ts`, `raster.ts`, `png.ts`, `sets.ts` and `geometry.ts` — the bundles, the crop's numbers with `sheetBoxOf`, the raster and the PNG; `sheets.fixture.ts` and `contracts.fixture.ts` — the synthetic sheets and spec's vectors of the crop;
- `src/core/marks.ts` — the model's box landing by `sheet_box`; `src/core/submission.ts` — `workForCheck`; `src/core/index.ts` — what the entry point `core` exports;
- `src/element/` — `exportWork()`, `probe.ts` and `picture.test.ts`, the grays in Chromium;
- `src/eval/` — the samples' crops, the resampling and the synthetic samples;
- `scripts/package.ts` and `tsconfig.build.json` — the fixtures outside the build and the package;
- `demo/` — the crop at the chosen digit height and its sizes;
- [architecture.md](architecture.md) — the sheet's logical coordinates, docking with the app: the methods, the code;
- [README.md](README.md) — the code by folders.

**R26. The tutor's marks hold on to the learner's strokes: a mark of the sheet is `{stroke_ids, snapped_box}`, and its box stands around those of its strokes that are visible now. The model's box in fractions of the crop is snapped to the strokes by a rule in integers: the box is wider by a quarter of the digit height, and a stroke is taken if no fewer than two thirds of its points are in it. The marks come by the property `marks`, together with the context of their submission.**
- **The input is the property `marks`:** the marks of one submission together with its context, by the types of `@altnovatrail/spec/canvas`:
  - the context is the crop's numbers, as `cropOf` gives them, with `sheet_box` and the group boxes, the groups of `groupsOf` — the table "label → strokes' IDs" —, and the digest of the table's strokes and of the crop's integers. The context goes to any sheet whose history holds its strokes: the element that gave it out, and the same sheet after a reload;
  - a mark is its kind, a place and a name. The kind is a frame, a line marker or, on a task from paper alone, a verdict on an answer. The place is a group label or a box `[ymin, xmin, ymax, xmax]` in integer fractions 0–1000 of the crop, a line marker's and a verdict's a box alone, and the name is what a screen reader reads, in the consumer's words. The marks in `api`'s answer come in the same fractions, and `canvas` converts them into the sheet's units;
  - `undefined` removes the marks. Each value is checked anew, even the same object, and marks of the same names on the same strokes write nothing;
  - `task` and `history` are given before `marks`: marks before their history are a `TypeError`. A new history sets the marks anew, wholly: if they do not land, `marks` = `undefined`.
- **The check** — a `TypeError` with the field's path:
  - the kind is not one of spec's `Mark`, or a verdict's on a sheet, the name is empty, the place has not exactly one key, the box is not four integers 0–1000 with min < max, the label is not in the table, IDs repeat in the groups;
  - the group boxes are not the right ones or not in the right order, or `sheet_box` is farther than a millionth of a unit from what the crop's integers yield. Snapping computes on integers, and a millionth can be lost by a store that keeps numbers shorter than JSON;
  - the context is someone else's: a stroke of the table that the sheet did not know, or the digest of the strokes the sheet knows, erased ones too, with the given integers, if it is not the right one; a sheet's context on a task from paper or the other way round, or the tracing paper at another place or scale than the context's;
  - the fields the sheet does not read, it skips. A value assigned before registration goes through the shared helper, so the errors are only `TypeError`, and `null` is an error too, as with `task`.
- **Where a mark is** is decided on assignment — by all the strokes the sheet has known, the erased ones too, but only from the submission's table:
  - a group label — the strokes of its row of the table;
  - a box — snapping, below.

  `stroke_ids` are the strokes taken, and `snapped_box` is the rectangle of their points, what the model saw. What is written after the submission is not in the table, and no mark takes it. A frame with not a single stroke is no mark, and the question sounds without it (sources 1.4; [canvas-api@0901af0, `docs/decisions.md`](https://github.com/mathtrail/canvas-api/blob/0901af0/docs/decisions.md)).
- **Snapping** — on the crop, in integers:
  - D′, the width w and the height h, the margins my and mx, B — the box of the points in tenths, H — the height by which the scale is taken, in tenths;
  - a point in tenths (px, py) stands on the crop at X = 1000 × ((px − B.xmin) × D′ + mx × H), and Y — the same way, with py, B.ymin and my: the place in px multiplied by 1000 × H;
  - a box holds a point if (xmin × w − μ × D′) × H ≤ X ≤ (xmax × w + μ × D′) × H, and the same by y, with h. The edges are inclusive, μ = 250 thousandths of D′;
  - a stroke is taken if k of its n points are in the box, k ≥ 1 and 3k ≥ 2n — no fewer than two thirds;
  - this is the same as laying the box on the sheet by `sheet_box` and widening it by H / 4. The box is first widened, then clipped by the sheet's reach, and the clipping changes nothing: the points lie within it;
  - for the submission's strokes every number is smaller than 2^31. The margin and the threshold are parameters of eval (sources 1.4): the function takes the rule, as `groupsOf` does, and an invalid rule is a `RangeError`.
- **In `spec`:** the types of the marks and of the submission's context are spec's agreement of `canvas` and `app`, and `app` words the names. The snapping rule is the eval protocol, as written here, with the margin and the share as parameters of eval, and it changes only in `spec`. The term "mark" is in spec's glossary.
- **The box on the sheet:**
  - around the points of those strokes of the mark that are visible now and not under the eraser's press, 10 units from them, and within the sheet's reach;
  - the corners are rounded, and the line is 2 CSS px at any zoom;
  - the color is the variable `--novatrail-canvas-mark`, blue `#2563eb` by default, not red, which would read as "wrong". In forced colors — `Highlight`;
  - new strokes do not move it. If all its strokes are erased, it is not seen, and undo brings it back.
- **Over a mark.** While the new points of the stroke being written, with the ink's reach, enter a mark's box, the mark fades to a quarter, and so until the stroke has landed or has been undone. A box that has appeared or moved in the middle of a stroke is checked against the whole stroke. The other marks do not change, and there is no transition.
- **Accessibility:**
  - the marks layer has a constant `role="none"`, and no `aria-hidden`;
  - a visible mark is `<rect role="img" aria-label="name">`, and a hidden one is `display="none"`;
  - the layer takes no input: `pointer-events: none`, as on all the layers but the drawing surface, so the press on a mark goes to the sheet.
- **Code:**
  - the DOM-free part: `marks.ts` — the rule `SNAP_RULE`, the check `marksOf`, the snapping `snapOf`, the line marker's line `lineOf`, the marks' places `placesOf`, the current box `shownOf` and the digest `digestOf`. The check's helper shared with the task is `fields.ts`, the box around boxes `around`, shared with the crop, is in `geometry.ts`;
  - the element — the property `marks` and the marks layer; `probe.ts` gives the tests the marks and their boxes;
  - a test checks the code against `vectors/eval/v1/snaps.json` of the package `@altnovatrail/contracts`, and the generator of sheets with a seed is in `sheets.fixture.ts`, shared with the crop test. The test's reference in BigInt is derived from `sheet_box` and does not repeat the formula. On the page for trials — the marks by a frozen submission.

— *Why:* a model's box is inexact, and a mark has to stand by the learner's own strokes, stay by them while the sheet scrolls and goes back in history, and never cover what is being written. The sources — MathTrail's [canvas-api@0901af0](https://github.com/mathtrail/canvas-api/tree/0901af0), its `docs/decisions.md` and `docs/spec.md`; [tutor@0f624a3](https://github.com/altnovatrail/tutor/tree/0f624a31d1a01cf02af6fa28816383e9bc3b28aa); `spec` [v0.2.18](https://github.com/altnovatrail/spec/tree/v0.2.18) and [v0.2.32](https://github.com/altnovatrail/spec/tree/v0.2.32); the locators of [`@vitest/browser` 5.0.5](https://cdn.jsdelivr.net/npm/@vitest/browser@5.0.5/dist/locators-BHr21v4S.js).
- **What others do.** canvas-api takes the strokes «у которых хотя бы половина точек лежит в рамке, расширенной на 10 единиц», but has no code of it. The study says «штрихи, точки которых в основном внутри (поля и порог — параметры eval)» (sources 1.4). `tutor` rejected snapping: the board draws the model's box as it is, and the measurement credits it by the line — «в рамке с полем 8 px больше всего видимых точек именно этой строки».
- **The margin is from the digit height.** The model's error is measured in the pixels of the picture it saw, and the digits on the crop are D′ px at any handwriting. 10 units of the sheet on the crop are from 3 px for large handwriting to 21 px for small. A quarter of a digit at D = 32 is 8 px, as much as the margin of `tutor`'s measurement.
- **The sweep** over thirty-four synthetic sheets (measurements 5.3): two thirds at the same margin are better than half at any shift of the model's box and take a neighbor less often. An eighth of a digit is more exact at small shifts, but at large ones there is no box one time in five, and the models' boxes on handwriting are inexact: the best model's F1 on the answer boxes is no higher than 55 %.
- **By all the strokes the sheet has known.** A mark holds on to what the model saw. Were it decided by the visible ones only, the marks that came after a clearing would not come back with undo, and a stroke erased before the mark came would not come back into its box.
- **Someone else's context.** Each element numbers the strokes from 1, and a new task is a new element. Another element's context would land on foreign strokes with the same IDs, and a check by place would let it through wherever the same thing was written in the same places on two sheets. The digest knows the strokes to a tenth and a millisecond, as the rules see them, and the crop's integers: another sheet's context or a changed one is a `TypeError`, and the same history after a reload gives the same digest.
- **Fading over a mark.** A mark does not cover the learner's work, and the box's line over the ink would cover what the learner writes across it. Only the mark that is being written into fades, and only while the writing goes on.
- **`role="none"`.** A root `<svg>` without `aria-hidden` the locators engine of Vitest counts as a picture: `SVG:()=>'img'` ([`@vitest/browser` 5.0.5](https://cdn.jsdelivr.net/npm/@vitest/browser@5.0.5/dist/locators-BHr21v4S.js)), and in Chromium it is a node of its own. A layer without a role would be read as an extra picture without a name, and `aria-hidden` would hide the marks too.

— *Rejected:*
- **10 units of the sheet, as in canvas-api,** — the margin depends on the handwriting, and by the sweep there are fewer exact ones at any shift;
- **half the points** — by the sweep: at the same margin there are fewer exact ones, and more neighbors;
- **no margin** — a model's box slightly narrower than the writing loses strokes: at a shift of up to ¼ of a digit there is no box almost every third time;
- **clipping first, widening then** — a box in the crop's margin beyond the sheet's edge would not take the ink at the edge;
- **deciding by the visible ones on assignment** — the marks after a clearing would not come back with undo;
- **the check by place**, the table's strokes lying wholly in their group boxes, — it lets through another sheet with the same work in the same places;
- **a limit on the box's area, as in canvas-api,** — the validity of a box is checked by `tutor`'s adapter, and the crop is cut to the work, and a large box on it is legitimate — for a column, for example;
- **removing a mark when any of its strokes is erased,** as in canvas-api, — the study removes it when all of them are erased (sources 1.4), and so does the sheet;
- **removing `aria-hidden` when there are marks** — the layer would be read as a picture with no name;
- **a mark that does not fade** — the box's line would lie on what the learner writes across it; **all the marks fade for the time of any stroke** — they would blink on every stroke.

— *Revisit:*
- the margin and the threshold — in `spec`'s eval protocol, by `tutor`'s measurement, if it measures the place on the device;
- snapping on a sample's final geometry: eval-set samples and child samples take the points along the stroke's length, every 0.25 units, so the share of points is another for them than for the sheet that wrote them. A sample holds no snapping and `tutor`'s runner does none, so nothing drifts apart until someone snaps a box to the strokes of the geometry.

— *Consequence:*
- `src/core/marks.ts` — the rule, the check, the snapping, the places, the current box and the digest; `src/core/fields.ts` and `src/core/geometry.ts` — the shared check helper and `around`;
- `src/core/marks.test.ts`, `src/core/sheets.fixture.ts` and `src/core/contracts.fixture.ts` — the tests, the sheets by seed and `spec`'s vectors;
- `src/element/` — the property `marks`, the marks layer, `probe.ts`, `marks.test.ts` and the trial consumer, which gives marks with a context;
- `demo/` — the marks by a frozen submission;
- [architecture.md](architecture.md) — the sheet's logical coordinates, docking with the app: the element and its properties, the sample file; [docs/README.md](README.md) — the marks.

**R27. The package's interface: the writing history comes in by the property `history` and goes out by it and by the event `historychange`, and the work for checking by `exportWork()`: the PNG of the crop, and the submission context with its digest. The same history changes nothing, and another one, once checked, replaces the sheet and places the marks anew. The entry point `core` gives the data types, the sheet's size and `replay`.**
- **`history` in:**
  - the same history changes nothing. It is the sheet's own array, or a history equal to it event by event — by the fields the sheet keeps, with extra fields skipped. `undefined` is an empty history. The stroke under the pen still lands, the marks stay, there is no event. So `app` can give its history at every re-render, and an array already found equal is not walked again while its length and the sheet's history stay the same;
  - another history is checked, and an error is a `TypeError` with the field's path, for example `history[3].stroke.points[0].x`:
    - the structure: the kind of the event and its fields, finite numbers, points within the sheet's reach, pressure from 0 to 1, at least one point in a stroke, IDs integers from 1 to 2^53 − 2, so that the next one is an integer too, and not repeated, the pointer type a string. A hole in the array is an error too;
    - time only for order: from 0 and not decreasing along the history, not decreasing within a stroke, and a record no earlier than its last point;
    - the stack rules exactly: the history passes through the actions of the sheet's work, each with its own time, and each one recorded must match the one given. Erasing takes strokes on the sheet, in the sheet's order, clearing applies to a non-empty sheet, and undo takes the last action in force, and `removed` and `restored` follow the stack exactly;
    - the events of a task from paper alone — the tutor's strokes, a step of a lesson moved on, the program's mark on a part, a stroke on the tracing paper — are an error on a sheet.

    On an error, the sheet and the stroke under the pen stay as they were;
  - another history replaces the sheet:
    - the strokes, the undo stack — the same rules build it — and the history, in the sheet's own frozen objects;
    - the next ID is the largest in the history + 1, and 1 for an empty history;
    - the clock runs from the last event + the groups' pause of 2 s + 1 ms, 2001 ms, and from 0 for an empty history. The sheet's time is its history's time;
    - the stroke and the eraser's press under the pen are reset: their IDs and time are from the previous sheet;
    - the marks are placed anew, below;
    - there is no event: the assignment is the consumer's own action;
  - a history that is a beginning of the sheet's history replaces it too, with a warning in the console: the actions after it are lost. An empty history is a new sheet, with no warning;
  - `null` is a `TypeError`. A value set before registration goes through the shared helper, before `marks`;
  - `task` and `history` do not depend on each other: neither resets the other, the order does not matter, and `exportWork()` takes the digit height at the moment of the call. A history does not know its own task: a history of another task under this one is the consumer's error.
- **`history` out:**
  - a read gives a frozen array, the same until the next action, with frozen events and strokes;
  - `historychange` is a `CustomEvent` from the host, `bubbles` and `composed`, synchronous after every action;
  - `detail` is `{ events, from }`, frozen: the new events of the history and the number of the first of them. A store whose length `from` does not equal has missed events and reads `history` again;
  - a listener's action during the event is announced by the next event, once the current one has gone round all the listeners: each hears the events in the history's order. An assignment resets the count of what has been announced;
  - a stroke that landed when the element had left the page is heard only by the element's own listeners. So `app` listens to the element, not to an ancestor.
- **`filled`**, read-only beside `history`: which answer slots the strokes fill: a sheet's one answer anywhere on it, whether the sheet holds a stroke, on a task from paper whether it or the tracing paper holds one, and `null` for a task of choices, one whose answer is the widget's state, a worked example and a sheet with no task. An action changes it before `historychange`, and an assignment of `task` or `history` changes it with no event.
- **`exportWork(): Promise<{ png, submission } | null>`:**
  - the sheet at the moment of the call: the stroke under the pen is not on it, and the strokes under an eraser not yet lifted are;
  - on a sheet, the groups by `groupsOf`, the crop by `cropOf` at the digit height and the PNG by `pictureOf`, and the context `{ crop, groups, digest }`, frozen: `crop` holds only the numbers by which the marks are placed (`CropNumbers`);
  - the digit height is `canvas.digit_height` of the property `manifest`, integer px from 1 to 256, 24 without a manifest or the field, taken at the moment of the call: `task` and `manifest` do not depend on each other;
  - on a task from paper, the task's `statement`, the PNG of the crop with the tracing paper's picture laid in, and the context with where the tracing paper lies, `tracing`; on a task of a module, beside them, `strokes`, the PNG of the strokes alone that the screen shows, for a check by the module's key, and `strokesBox`, where it lies on the first crop;
  - for a sheet with no strokes, and for a worked example, `null`: an empty work is cut off before the AI call;
  - the DOM-free part, `workForCheck` and `paperWorkForCheck`, computes all of it, and the element only reads the paper's picture and puts the bytes into a `Blob`.
- **The submission digest** is CRC-32 and Adler-32 from the PNG encoder, 16 hexadecimal digits, of a text in UTF-8:
  - the strokes of the table in ascending order of ID: the ID and the points in tenths of a unit and whole milliseconds, as the rules of the groups and the crop see them;
  - the context's integers: D′, width, height, margins, `exact`, groups and boxes, and on a task from paper where the tracing paper lies, its scale and the strokes written on it. `sheet_box` is not in the text: it is derived from these numbers and checked against them with a tolerance.

  The digest catches an accidental divergence, not a forgery: CRC-32 sees any change within 32 consecutive bits, and any other passes both sums with a chance no greater than about 2⁻³². `marksOf` checks the digest's form, and `placesOf` the digest itself: a stroke of the table that the sheet did not know is a `TypeError`, and so is a digest of strokes the sheet knows, erased ones too, with the integers given, if it is not the right one. The boxes' labels are matched against the groups too. The same history after a reload gives the same digest, and a sheet with other work or a changed context gives a `TypeError`. `app` keeps the history and the context as they are, through JSON: a store that rounds changes the digest.
- **Marks under a new history or a new page** are placed anew, whole: the digest holds the whole table. If they fit, they stay, and what has not changed is not written to the DOM. If they do not, `marks` = `undefined`, there are no boxes and no event; the same page writes nothing. Marks before their history are a `TypeError`, so the consumer gives `history` before `marks`.
- **The agreement** of `canvas` and `app` is in `spec`'s contract of the element: the property `history`, the event `historychange` with its frozen `detail` `{ events, from }`, and the asynchronous `exportWork()` with its work and its context, which carries the crop's integers and the digest; `app` keeps the history and the context as they are, without rounding.
- **The picture of the whole sheet** is another method, `exportPicture()`, the PNG of the strokes the sheet shows, with no condition, for the stored work, which `app` sends to be stored, not checked; `exportWork()` is the one that gives pictures for the check.
- **`core`** gives `SHEET` and `replay`, and as types the strokes and the history, the styles and the settings of the pen, the task with its canvas and grid, the worked example and its demo's state, the manifest, the marks and the submission's context with its parts, the crop, the groups and the tutor's strokes; `src/core/index.ts` lists them. `Media` stays with the element: it holds a `Blob`. The data types come from `spec`: from `@altnovatrail/spec/canvas`, and the task, the example and the manifest from `formatv0/open`. The code of `core` runs without the DOM, and `boundary.check.ts` holds it to that, but the file of `spec` the types come from names DOM types too — `Blob`, `CustomEvent` and `HTMLElement` —, and `core`'s declarations lead to it: a consumer of `/core` in Node without the DOM library and with `skipLibCheck: false` gets 6 errors TS2304, with `@types/node` one, on `HTMLElement`, and with `skipLibCheck` or the DOM none. No consumer is like that: `app`, the samples page, the tests and the synthetic samples have the DOM or `skipLibCheck`.
- **What it asks of the sheet:**
  - the input recorder clamps pressure to 0–1: an event that a script makes may give more, and the sheet would write a history it would not itself accept;
  - a stroke whose points are far outside the visible part is not drawn until it comes into it: an assigned history can hold thousands of strokes;
  - a stroke's ID does not repeat within one history.
- **The element's types** are `HistoryChange`, `HistoryChangeEvent`, and of the work `ExportedSheet` and `ExportedWork`, and `historychange` is in `GlobalEventHandlersEventMap`, with no code: the type holds on the element, on its ancestors and on `document`.
- **Code:**
  - in the DOM-free part: `resume` of the clock, `restart` of the input recorder, the check of the history and its comparison (`history.ts`), the restoring of the work, `Work.restore`, with actions that take the event's time, `nextIdOf` and `resumeOf` (`work.ts`), the digest `digestOf` (`marks.ts`), the work for checking `workForCheck` (`submission.ts`) and the manifest's digit height (`manifest.ts`);
  - in the element: `history`, `historychange`, `filled`, `exportWork()` and the new placing of marks;
  - the type checks: `entry.check.ts` and `interface.check.ts`;
  - the trial consumer goes `app`'s path, and the page for trials goes by `exportWork()` and has a button "Reopen".

— *Why:* `app` keeps the work on the device and re-renders at will, and the marks of a check come back after a while, perhaps to a reopened page: what the element gives out must come back whole and be told from another sheet's. The sources — [`spec` v0.2.32](https://github.com/altnovatrail/spec/tree/v0.2.32), [app@7a96676](https://github.com/altnovatrail/app/tree/7a966769bbc968f1709ce285ddcf3cc38c48b504), [tutor@41fde66](https://github.com/altnovatrail/tutor/tree/41fde663368d05ddb06fcfc5ce97955395ce309c).
- **One event.** One history event per action, and one `historychange`: a second event that says only that the work changed would double the listeners, and `detail` gives `app` what it has to append on the device.
- **One picture for the check.** What goes to the check is the crop: a picture of the whole sheet is larger and its writing smaller. The whole sheet's is a method of its own, for the stored work alone, so that nobody sends the wrong picture.
- **The same history, by content.** `app` keeps its copy — appended to, or read from the device — and gives it at every re-render. A comparison with the last array assigned would miss a copy appended to in place, and by identity alone the sheet would be rebuilt at every re-render.
- **A strict check.** The sheet takes only a history it could have written itself. The undo stack is built by the same rules that built it in writing, and `undo()` after opening takes back the previous action. Time only for order: the input keeps one writer at a time, so IDs grow in the order the strokes begin and strokes do not overlap in time, but the check does not rest on that: several touches at once would break the exact time of a record and growing IDs.
- **The digest.** Every sheet numbers its strokes from 1, and a check of the marks by place let through another sheet with the same work in the same places. The digest knows the strokes to a tenth and a millisecond, as the rules see them, and the context's integers: changed numbers of the crop would otherwise place the marks by numbers that are not theirs. It is synchronous, since the setter of `marks` is synchronous. It catches no forgery, and there is no need to catch one: the context is `app`'s own data, and an error of `app` — another's context or a changed one — it does see, but for a case with a chance of about 2⁻³².
- **The digit height in the manifest.** It is a setting of the module's canvas, and `spec` puts it into the module manifest, not into each task.
- **A pause after the history.** Without it, the first stroke of a new session would become a neighbor of the previous session's strokes and join their group.
- **Reset what is under the pen.** The ID of the stroke under the pen may coincide with a stroke of the new history, and its time may turn out earlier than the history's last event. The IDs an eraser's press has taken are from the previous sheet too: keep it, and lifting it would erase the strokes of the new history with the same IDs.
- **`core`.** A consumer without the DOM needs to read a saved history: the types and `replay`. The rules of the groups, of the crop and of snapping are the eval protocol's, and in `core` their signatures would become the package's interface, and the protocol is `spec`'s.

— *Rejected:*
- **an event that says only that the work changed, beside `historychange`**: two events per action;
- **the check of the marks by place**: it lets through another sheet with the same work;
- **marks that a new history always removes**: the same history after a reload would lose them; **marks that wait for their history**: another's context would then silently show nothing, without a `TypeError`;
- **comparison with the last array assigned** and **by identity only**: for the reasons above;
- **the exact time of a record and growing IDs**: several touches at once would break them;
- **a digit height for each task**, in the task's own field: it is the module canvas's setting;
- **`core` with the rules**: the eval protocol holds them; **`core` with `SHEET` only**: a consumer without the DOM could not read the history;
- **`core`'s own copies of the data types, with a check for identity**: the declarations would stay without the DOM, but the seam would again rest on copies, which the task's types from `spec` left behind; **a row «For spec's registers» about a DOM-free subpath at once**: a question to `spec` with no consumer;
- **SHA-256**: in the browser it is asynchronous; **one CRC-32**: it alone would be enough, and Adler-32 is a second sum for free, from the same PNG code;
- **an event on an assignment of `history`**: the assignment is the consumer's own action.

— *Revisit:*
- the composition of the event and of the context, with `spec`'s contract of the element and the eval protocol;
- the check of the history, if other code starts to give one: the stack rules are then a format;
- the warning about the beginning of a history, if a consumer rolls the sheet back that way on purpose;
- the data types of `core`, when a consumer of it without the DOM and without `skipLibCheck` appears: then a row «For spec's registers» about a subpath of `@altnovatrail/spec/canvas` with data types without the DOM.

— *Consequence:*
- `src/core/` — the check and comparison of the history, the restoring of the work, the digest, the work for checking, the clock, the recorder, and the exports of `index.ts` with `entry.check.ts`;
- `src/element/` — `history`, `historychange`, `filled`, `exportWork()`, the placing of marks anew, and `interface.check.ts`;
- `scripts/package.ts` — the entry points as a consumer takes them;
- `demo/` — the trials by `exportWork()` and "Reopen";
- `page/` and `src/eval/` — `historychange` heard on the element itself, and the measurement sample's history from `history`;
- [architecture.md](architecture.md) — docking with the app: the properties, the methods, the events and the types;
- README.md.

**R28. The sheet's own buttons are a vertical toolbar by the APG on the element's bar of glass: one Tab stop, the radio group «Инструмент» of the tools the task allows, Select and the hand, then «Отменить», «Повторить» and «Очистить», then the zoom. The labels come from a table of the element's own in `en` and `ru`, by the element's own `lang`; the tools from the task's field `canvas.tools`, the element's own; and the element announces a change of tool by the learner, and only by the learner, with the event `toolchange`.**
- **The bar** is `role="toolbar"`, `aria-orientation="vertical"`, first in the shadow tree, before the sheet's region; the mockup's bar of glass, and `tools-hidden` hides it. Its buttons, top to bottom:
  - on a task from paper only, the button atop the tools — "Hide the task" or "Show the task" — and a line;
  - the group `radiogroup` «Инструмент» of `<button role="radio" aria-checked>`: «Перо», «Ластик» if the task allows it, «Выделение», «Рука». The tool in use shows its icon filled; a second press of the pen, of the eraser or of Select in use opens its settings beside the bar;
  - «Отменить», «Повторить» and «Очистить», `<button>` elements that call `undo()`, `redo()` and `clear()`;
  - a line, «Крупнее» and «Мельче», the steps of the sheet's zoom;
  - on a task from paper only, a line and the button that turns the grid round.

  A button shows its icon alone, and its label in a tooltip beside it, on the pointer's hover and the keyboard's focus. A worked example has no bar: the learner does not write on its sheet, and its Next and Demo, then the consumer's own buttons in the slot `actions`, stand in a row of the same glass at the bottom.
- **The keyboard**, by APG Toolbar (sources 9.9):
  - one Tab stop, a roving `tabindex`: the first entry is on the first button shown — «Перо», or a task from paper's button atop the tools —, later ones on the button that had the focus last;
  - ArrowDown and ArrowUp go to the next and the previous button shown, round the bar, and Home and End to the first and the last; the arrows move the focus and choose nothing; ArrowLeft and ArrowRight do nothing;
  - Space and Enter press the button; the bar takes no key with Alt, Ctrl or Meta;
  - a button that goes — «Ластик» with a task without the eraser, a task from paper's two — gives its stop of Tab, and the focus if it had it, to the first button shown;
  - the glass is no Tab stop, and a press on it between buttons takes the focus nowhere.
- **Unavailable buttons:** «Отменить» and «Повторить» with nothing to undo or to do again, «Очистить» on an empty sheet, and each button of the zoom at its end are `aria-disabled="true"`: paler, still focusable, and a press does nothing.
- **The labels** are a table of the element's own, `src/element/labels.ts`, in the platform's interface languages `en` and `ru`, by the rules of translations the UI packages share. The table holds every word the element itself shows or names: the buttons, the group «Инструмент» (Tool), the bar's names, the kinds' names, the settings of the tools, a demo's parts, the tracing paper's controls, a task's options and a widget's panel:
  - the language is the element's own attribute `lang`, which it watches (`observedAttributes`); it does not read an ancestor's language;
  - the tag is looked up as [RFC 4647](https://www.rfc-editor.org/rfc/rfc4647#section-3.4)'s lookup does (sources 9.9): in lower case, the tail cut off subtag by subtag, a singleton subtag together with the next one; none found, English;
  - the bar, its tooltip and each other labelled node have their own `lang`, the language of the labels they show: a screen reader reads English labels under `lang="de"` in English; for a `lang` outside the table the region too;
  - the constructor labels in English and reads no attribute: one that was there before registration comes right after it;
  - a label with a number or a word inside is one string with placeholders by name — «Часть {n} из {total}.», «Толщина {n} из {total}», «{option}: верно» —, never pieces glued together; a place with no value is a `TypeError`, not braces on the screen;
  - no label counts things, so none has plural forms; the first that does takes the CLDR categories, `other` among them, by `Intl.PluralRules` of the label's language;
  - the buttons' labels are the words of the packages' shared table in `spec/docs/architecture.md`; no label tells the learner's gender or speaks as the AI in the first person (П-15). The phrases only `canvas` shows are in [architecture.md](architecture.md), with the docking with the app.
- **The names:** the bar is named by the kind's buttons — «Кнопки листа», «Кнопки задачи с бумаги»; "Sheet buttons", "Task from paper buttons" —, and the kind's own name — «Лист», «Задача с бумаги», «Пример» — is the scroll container's region, so that a screen reader does not show the toolbar and the region under one name.
- **The task's tools** are the field `task.canvas.tools`, the element's own: the module format has no field of tools — every task has the pen and the eraser, and a field for other tools is a minor version of the format (`spec/format/README.md`) —, and the element's strict check of the task lets this one field through. Its type is the element's `Task`, not `CanvasElement`'s (Д5 in [run/DEBT.md](../run/DEBT.md)):
  - a list of strings, as in spec's illustrations of a task; without the field the pen and the eraser. The sheet takes `"pen"` and `"eraser"` and skips unknown ones — a ruler, a calculator —: `app` shows some, others come with new versions of the element;
  - without `"pen"`, a `TypeError`: the sheet writes with the pen. Not a list, a hole or not a string: a `TypeError` with the field's path;
  - without `"eraser"` there is no eraser at all: no «Ластик»; the back end of the pen neither erases nor writes; `tool = "eraser"` is a `TypeError`;
  - Select and the hand are no tools of the format: every sheet the learner writes on has them, a worked example neither. A task from paper has the pen and the eraser;
  - undo and clearing are not tools: spec's list of the tools does not name them, and they always have buttons.
- **`tool` and the buttons are one** (`Tool` = `"pen" | "eraser" | "select" | "hand"`, spec's contract):
  - a button chooses `tool`, and an assignment of `tool` checks its button; a tool the sheet shown has not — the eraser without the task's, the hand on a worked example — is a `TypeError`;
  - a sheet shown anew without the tool in use puts the pen back, with no event; a press under way goes on as it began;
  - `toolchange` is a `CustomEvent` from the host, `bubbles` and `composed`, with a frozen `detail` `{ tool }`, on the learner's choice of another tool by a button. An assignment of `tool`, a second press of the chosen one and the pen put back give none;
  - a consumer that gives `tool` itself listens to `toolchange`, or its re-render brings back the previous tool; after a new task it takes `tool` from the element.
- **The theme:** the bar's text the ink; the chosen tool and the focus ring (`:focus-visible`, 2 px) the accent; an unavailable button paler by colour, `color-mix` of 40 % ink on paper, not by opacity, which would pale the ring too (WCAG 2.4.7, 1.4.11; sources 9.19) — by opacity only where `color-mix` is not supported. In forced colours: the bar Canvas and CanvasText; the buttons ButtonFace, ButtonText and ButtonBorder; the chosen one Highlight and HighlightText; an unavailable one GrayText; the ring Highlight.
- **The pointer:** the rail is as wide as nothing and has no `pointer-events` of its own, so a consumer's `pointer-events: none` on the element during a check stops the buttons' pointer too, but not their keys.

— *Why:* a tool that is not in the task's list is not on the sheet, and the bar works the same for a finger, a pen, a keyboard and a screen reader. The sources — sources 9.9; [WCAG 2.2](https://www.w3.org/TR/2024/REC-WCAG22-20241212/) and [WAI-ARIA 1.2](https://www.w3.org/TR/2023/REC-wai-aria-1.2-20230606/); `spec` [v0.2.18](https://github.com/altnovatrail/spec/tree/v0.2.18) and [v0.2.32](https://github.com/altnovatrail/spec/tree/v0.2.32), [app@7a96676](https://github.com/altnovatrail/app/tree/7a966769bbc968f1709ce285ddcf3cc38c48b504), [tutor@90589e5](https://github.com/altnovatrail/tutor/tree/90589e54f179652b96ac2941cf7765c9d7f4b25e) and MathTrail's [canvas-api@0901af0](https://github.com/mathtrail/canvas-api/tree/0901af0439280334b3da33ffc4cc5c853e4403ff).
- **`aria-disabled`, not `disabled`.** `disabled` takes a button out of the focus: the last undo from the keyboard would drop the focus off the bar. APG allows unavailable items of a toolbar to stay focusable, so that they are found.
- **Radio buttons, not toggles.** The tools are a choice of one, as APG's toolbar example describes it. A toggle `aria-pressed` would switch the tool off with a second press, into nothing. Buttons, not `<input type="radio">`: with native radios the arrows choose, and in a toolbar they only move the focus.
- **The element's own `lang`.** `app` sets the language, on the element itself. `HTMLElement.lang` does not reflect an ancestor's, and the element cannot watch all its ancestors.
- **A table of its own.** The UI packages share the rules of translations and each keeps its own tables; two rows of a table are easier to change than translations in every consumer.
- **The task allows.** "The tools are allowed by the task", says spec's description of the canvas: an eraser the task did not give erases neither by the button nor by the pen. Unknown tools are skipped: the task names `app`'s tools too, and the element's new tools come with new versions of the package.
- **`toolchange` only from the learner.** web.dev: "Do not dispatch events in response to the host setting a property (downward data flow)". The consumer made the assignment and knows of it.
- **Placeholders by name.** Languages put their words in other orders; a glued label could not be translated.
- **The bar named by its buttons.** In the screen reader's list of landmarks stands the sheet itself, under its kind's name.

— *Rejected:*
- **`disabled`** and **always available buttons**: for the reason above, and then nobody sees that there is nothing to undo;
- **`aria-pressed` on the tools** and **native radios**: for the reasons above;
- **an ancestor's language** and **`Intl.Collator.supportedLocalesOf`**, which looks up by the engine's languages, not by the table;
- **labels from the consumer**: every consumer, the samples page too, would translate them; **English only**: a Russian interface would read English;
- **a list that hides only the buttons**: the eraser would erase by the pen where the task did not give it; **an unknown tool is a `TypeError`**: the sheet would not show a task of `app` with a ruler or a calculator;
- **an event on an assignment of `tool`** and **an element with no event**: for the reasons above;
- **`delegatesFocus`**: a press on the drawing surface would give the focus to the pen's button;
- **plural forms in code now**: code the package does not call;
- **the bar named by the kind, the region «Лист с задачей»**: the pair «Лист» and «Лист с задачей» confuses; «Лист с условием» neither — «условие» in spec's glossary is a check's predicate, not the statement.

— *Revisit:* the field of tools, with the minor version of the format that has one (Д5 in [run/DEBT.md](../run/DEBT.md)); the keyboard during a check, by a property that stops it too, if `app` asks for one.

— *Consequence:*
- `src/element/tools.ts`, `src/element/labels.ts`, `src/element/index.ts` — the bar, the labels, `tool` and `lang`;
- `src/core/task.ts` — the check of `canvas.tools`;
- `src/element/tools.test.ts`, `src/element/labels.test.ts`;
- [architecture.md](architecture.md) — the bar, the labels and the theme, accessibility.

**R29. Input on tablets: pen mode is one for the whole page, from a pen's touch on any sheet till the page reloads, and nothing turns it off; in it a finger neither writes nor erases, one finger past the slop drags the sheet, and two fingers scroll and zoom it always. A palm is a touch wider or taller than 100 CSS px. One pointer writes at a time, and the pen removes a touch's stroke under way. Scrolling by fingers is code of its own, across as well as down.**
- **Pen mode** is one for the whole page, in its memory (`PEN_MODE`):
  - a pen's `pointerdown` on the drawing surface of any sheet the learner writes on turns it on, by either button — the tip or the pen's eraser. A hovering pen does not, nor a press under the hand, the tool that moves the sheet;
  - nothing turns it off: the next task is a new element, and the mode stays till the page reloads. Nothing is stored or sent;
  - in pen mode a finger neither writes nor erases. The mouse does not touch the mode;
  - a worked example's sheet neither turns it on nor off: its drawing surface takes no input and has the browser's `touch-action`, so a finger and a pen scroll it natively, as they scroll the statement;
  - the mode knows whether any sheet of the page is written on: each sheet enlists whether a pointer writes or erases on it (`enlist`, `writing`), and no single finger drags while one does.
- **A palm** is a touch whose `width` or `height` is greater than 100 CSS px, on `pointerdown` or on any coalesced `pointermove`:
  - it neither writes nor scrolls until it lifts;
  - the stroke it was already writing is removed, as on `pointercancel`: there is no history event, and its ID stays taken;
  - the palm ends the scrolling it was in.
- **Who writes:**
  - one pointer at a time. Several touches at once never write;
  - the pen removes a touch's stroke that is under way — that was a palm —, ends a gesture under way, and writes itself. While a pen or a mouse writes, a touch does nothing, and a touch that was on the screen when the pen came does nothing until it lifts;
  - without pen mode the first touch writes or erases by `tool`. A second touch that came no later than 150 ms after the first, while that one has moved no more than 8 px, removes its stroke or eraser's press, and both fingers scroll. A later second touch does nothing, and the stroke goes on;
  - in pen mode a touch waits. A second that comes within 150 ms of it makes the two a scroll; one that goes past 8 px with no second drags the sheet alone, by its own travel, and every other finger down then, and every one that comes while it drags, does nothing until it lifts. No single finger drags while a sheet of the page is written on, and a pen never drags;
  - a third touch does nothing. When one finger of a pair lifts, the gesture ends, and the other does nothing until it lifts;
  - a mouse and a pointer without a type write when nobody else writes;
  - a finger's press that was under way on another sheet when the pen turned the mode on goes to its end as it began;
  - the drawing surface holds by capture every pointer that came down on it, until it lifts, whether it writes or not. A pointer that comes down again under the same ID has lost its `pointerup`, and the stroke it was writing lands where it was — as on a loss of capture;
  - a pen that comes down while another pen is down writes: the other one's stroke or erasing lands where it was, as on a loss of capture, and the hands forget it (`HandsSheet.end`). A screen has one pen, and on an iPad the system's selection took a pen's touch and the page heard neither `pointerup` nor `pointercancel` nor a loss of capture; the next touch came under another ID, and the sheet, which waited for the old pen's lift, wrote nothing until the next task (measurements 1.8). With the hand, a pen that moves the sheet lets it go the same way. A finger still writes nothing in pen mode.
- **Scrolling by fingers** is code of its own, because `touch-action` acts on the pen too:
  - two fingers move the sheet with their midpoint, a dragging finger with itself. The threshold is that point's travel, 8 px; the first step has no jump: it is the share of the travel along each axis that lies beyond the threshold;
  - across counts only while the sheet is wider than its container (`HandsSheet.across()`, the container's overflow across); otherwise only the travel down counts. The rail: if, crossing the threshold, the point has gone twice as far along one axis as along the other, the gesture goes only along it until its end (`RAIL`): a scroll down does not wander sideways;
  - a step is a whole pixel, the remainder goes into the next step, and it is `behavior: "instant"`;
  - what to scroll along each axis, the gesture's first step along it chooses, and the choice holds until the gesture's end (the latch). It is the sheet's container if it can move that way, otherwise the host's nearest scrollable ancestor — across shadow boundaries, up to an `overscroll-behavior` of `contain` or `none` —, otherwise the page. A page with hidden overflow, as under a modal window, is not scrolled: a finger would not scroll it either. The page's overflow is the root's, and if the root's is `visible`, then `body`'s (CSS Overflow 3). A container at its edge passes the scrolling on with the next gesture;
  - the shift is divided by the target's own scale: an ancestor with `transform` changes the fingers' path on the screen;
  - two fingers whose span has changed by more than 8 px pinch too: the page's zoom goes by the span's ratio from there, about the fingers' middle, whose point of the sheet stays under it. The fingers of one event are read together, so that the sheet does not jump between the two. While another sheet of the page is written on, a pinch zooms nothing, for the zoom is every sheet's;
  - there is no inertia, and the sheet stops with the fingers;
  - for the time of a check, with `pointer-events: none` on the element, a new gesture does not start, and one already started goes on until the lift;
  - outside the drawing surface — the statement and the bar — a finger scrolls by native scrolling;
  - the hand moves the sheet through the same steps and latches, by its pointer's travel.
- **The thresholds** are `PALM_PX` 100 CSS px, `PAIR_MS` 150 ms, `SLOP_PX` 8 CSS px and `RAIL` 2, in pixels of the screen, not of the sheet.
- **No selection and no menu of the system** on the whole element, the bar, the statement, the parts and the sheet: `user-select: none` and `-webkit-touch-callout: none` on the host; `selectstart` stopped on the shadow root; a pen's `touchstart` and `touchmove` on the drawing surface cancelled, by `touchType` "stylus", and a finger's left as they are.
- **What the canvas will not fix:**
  - WebKit 269535: on an iPad the Apple Pencil gives no pointer events while a finger or the edge of a palm touches the screen;
  - Chrome on Android, when a pen touches, releases the touches under way by a `pointerup` event. A palm that was writing before the page's first pen leaves a stroke, and «Отменить» removes it;
  - a palm on the bar is not cut off.
- **Code:** `src/core/hands.ts` — the rule `Hands`, the mode `PenMode`, the types `Contact` and `HandsSheet`, the thresholds; `src/element/session.ts` — the page's `PEN_MODE`; `src/element/index.ts` — the field `#hands`, `#scroll`, `#pinch`, `#flush`, `#scrollerFor`, the latches `#latch` and `#latchAcross`, and `#lifted`, where a lift, a cancel and a lost capture release the latches. Tests: `src/core/hands.test.ts`, `src/element/hands.test.ts`, `src/element/selection.test.ts`.

— *Why:* it is built without a tablet, by the engines' code and documents, and devices check it later. The sources — [canvas-api@0901af0, `docs/spec.md`](https://github.com/mathtrail/canvas-api/blob/0901af0/docs/spec.md), [Pointer Events Level 3](https://www.w3.org/TR/2026/REC-pointerevents3-20260630/), [WCAG 2.2](https://www.w3.org/TR/2024/REC-WCAG22-20241212/), the engines' code — WebKit's [`PointerEventIOS.cpp`](https://github.com/WebKit/WebKit/blob/dfaf47f/Source/WebCore/dom/ios/PointerEventIOS.cpp) and [`NativeWebTouchEventIOS.mm`](https://github.com/WebKit/WebKit/blob/dfaf47f/Source/WebKit/Shared/ios/NativeWebTouchEventIOS.mm) at dfaf47f, Chromium's [`pointer_event_factory.cc`](https://github.com/chromium/chromium/blob/377f5e85f70e900020b60a03f67f07032f6ad1af/third_party/blink/renderer/core/events/pointer_event_factory.cc) and [`input_handler.cc`](https://github.com/chromium/chromium/blob/377f5e85f70e900020b60a03f67f07032f6ad1af/content/browser/devtools/protocol/input_handler.cc) at 377f5e8, Android's [`ViewConfiguration.java` at 8b948e5](https://github.com/aosp-mirror/platform_frameworks_base/blob/8b948e548b782592ae280a3cd9a91798afe6df9d/core/java/android/view/ViewConfiguration.java) —, the DevTools protocol's [`Input.pdl` at 1c3e94f](https://github.com/ChromeDevTools/devtools-protocol/blob/1c3e94f6cfa36eb231c03b1553faee7f649aa29a/pdl/domains/Input.pdl), [Playwright's `browsers.md` at 41d368a](https://github.com/microsoft/playwright/blob/41d368a5c7e7a2f32f6109ba736af9f25cfacd3d/docs/src/browsers.md), sources 9.10 and measurements 1.11.
- **A mode for the whole page.** A new task is a new element. A mode on the element would be reset at every task, and each task's first palm would write. canvas-api turns the mode on «в сессии» ("in the session").
- **No way out but a reload.** The author's word: «Непонял зачем инструмент draw with finger. Удали его». In pen mode the finger has a job — it moves the sheet —, and a learner whose pen is gone reloads the page.
- **One finger drags in pen mode**: it is the single pointer's way to scroll that [WCAG 2.2](https://www.w3.org/TR/2024/REC-WCAG22-20241212/)'s 2.5.1 asks for, on the two fingers' code and slop. A palm does not move the sheet by it: a touch wider than 100 px does nothing, a smaller one drags only past the slop with no second finger, and the pen, when it touches, ends the gesture.
- **No selection on the whole element.** On an iPad with Apple Pencil a pen's double tap or long press, the way a dot or an equals sign is written, selected text by the bar and brought up the system's menu of the selection over the sheet, with Scribble off too (measurements 1.8), while the styles kept only the scene from a selection. A selection is no part of what a screen reader reads, so the labels and names stay as they were; what reads a selection aloud, and the copy of the statement, go with it. A pen's touch events come after its pointer events, which write: cancelling them takes nothing from the stroke, and the system's gestures do not start.
- **No drag by one finger while a sheet is written on.** A drag may scroll an ancestor or the page, which moves every sheet of it: nothing moves under the pen.
- **100 px, not 30.** WebKit on iPadOS gives a touch a width of double the radius, and, by another project's report, at a fingertip that is 40–60 px. canvas-api's 30 px had no code behind it, and on the main device with a pen it would take drawing away from the finger. A high threshold lets a small touch of a palm through, but in pen mode a touch does not write anyway.
- **A palm by `pointerdown` and `pointermove`.** On `pointerup` Chromium gives `width` and `height` 1, and a palm grows as it lands.
- **The pen removes a touch's stroke.** A touch that writes when the pen touches is a palm that landed earlier. Pointer Events Level 3 allows the device itself, too, to ignore touches while the pen writes.
- **A window of 150 ms and a tolerance of 8 px.** Android waits 100 ms to tell a tap from a scroll (`TAP_TIMEOUT`) and counts as a scroll a path longer than 8 dp (`TOUCH_SLOP`). The 50 ms on top are a margin for children's fingers. The window works in pen mode too: a thumb that holds the tablet will not make a pair.
- **Scrolling by code of its own.** `touch-action` "does in fact apply to all forms of pointer inputs that allow direct manipulation", that is, to the pen too. The open W3C issue pointerevents #203 is about the same: a pen that writes beside a finger that scrolls cannot be expressed by `touch-action`.
- **A container for the whole gesture.** Within a gesture the sheet's container and the page do not compete, and at the edge the scrolling goes further with the next gesture. How the browsers themselves hold a gesture has not been checked against a source: this is a decision of our own.

— *Rejected:*
- **a mode on each element**: it would be reset at every task; **a property and an event** for `app`: more interface for what the page remembers anyway;
- **keeping the button «Рисовать пальцем»**, which turned pen mode off: the author's word above — an unexplained control on the bar; **a toggle with `aria-pressed`** would besides hold the choice when the pen is in the hand again, and a palm would write;
- **a switch to draw with the finger instead of pen mode**: an extra action for the learner on every device with a pen;
- **the mode by the pen's hovering**: a pen brought near the screen would take drawing from the finger before it writes;
- **the threshold of 30 px**: for the reason above;
- **several writing touches at once**: a palm would write beside a finger, and the order of the strokes by ID would diverge from the order of writing;
- **`touch-action: pan-y` on the drawing surface in pen mode**: `touch-action` acts on the pen too, and by WebKit 238543 Safari scrolls with two fingers even where `touch-action` forbids zooming;
- **handing the scrolling to the page in the middle of a gesture**: the container and the page would compete within one gesture;
- **delaying a finger's stroke**, so that the pen has time to remove it: a finger would draw with a lag;
- **touch events against WebKit 269535**: by Apple's forum, they behave the same;
- **inertia**: on iPad and Android it is tuned on the devices;
- **the selection forbidden on the scene alone**: the bar, the statement and the parts were selected, and the system's menu came up over the sheet; **a pen's touch events cancelled over the bar too**: the pen would press no button there, whose click follows the touch events; **a finger's on the drawing surface**: they start nothing of the system's that the styles let through, and fingers scroll by pointer events;
- **a new pen waiting for the old one's lift**: when iPadOS took a pen's touch, the sheet wrote nothing until the next task; **a timeout on a pen that is down and still**: a pen held still while thinking would lose its stroke.

— *Revisit:*
- the thresholds, the window, the slop, the rail, inertia, WebKit 269535 and 238543, and a palm before the first pen on Android — on devices, Д7 in [run/DEBT.md](../run/DEBT.md);
- the mode across a reload, by a property for `app`, if it asks;
- a way out of pen mode without a reload, if learners on devices need one.

— *Consequence:*
- the files and tests of **Code** above;
- [architecture.md](architecture.md) — the input, the bar, what the app does, accessibility;
- [sources.md](sources.md) — the record of input on tablets.

## The canvas and the module format

**R30. What a canvas is and what a task says of it are the module format's: its kinds, the grid and its step, the digit height on the crop, the tools. `canvas` invents no kind and no field of its own beside them but the temporary `canvas.tools`, and it comes out with a new kind before the module that takes it.**
- **The task's statement** is a part of the task, paragraphs and pictures with a description and a size, and the canvas kind decides where it stands: a sheet shows it above itself.
- **The digit height** is the module's, in its manifest, one for all its tasks.
- **A place on the canvas** outside the element is a box in fractions 0–1000 of the crop, `[ymin, xmin, ymax, xmax]`, in integers. The element turns it into the sheet's units, and the crop's `sheet_box` does not leave the device.
- **The writing history**, with its times, its pressure and what was erased, goes to `app`, which keeps it, and never to the AI. A check reads the picture of the work; in grown-up mode the tutor gets the points of the strokes in the crop beside it, by `cropStrokes()`, thinned, with no time and no pressure.

— *Why:* everyone who reads a module reads it by one schema, and the element's check of it is strict: a kind or a field it does not know is a `TypeError`. So an older `canvas` refuses a new kind, and the kind comes out first.

— *Rejected:*
- **a field of tools for the pen and the eraser in the format** — every task has both, and the format gets a field with the first module that needs a ruler or a calculator;
- **a digit height for each task** — it is a setting of the module's canvas;
- **places in the sheet's units outside the element** — `tutor`'s adapter would need `sheet_box` from the device, and the sheet's geometry would go to the server.

— *Revisit:* the field of tools, with the minor version of the format that has one (Д5 in [run/DEBT.md](../run/DEBT.md)).

— *Consequence:* `src/core/task.ts`, `src/core/manifest.ts`, `src/core/marks.ts`; [architecture.md](architecture.md) — the drawing engine and the layers, docking with the app.

## What is shared, held by code

**R31. What `canvas` shares with `app` and with `tutor` is written in `spec`, and `canvas` holds itself to it by code: to the rules of the groups, the crop and the snapping by the eval protocol's test vectors, and to the element's interface by the types of `@altnovatrail/spec/canvas`.**
- **The rules** stay inside the DOM-free part, and no entry point exports them. The tests check them against the vectors of the package `@altnovatrail/contracts`, at the tag the submodule stands on, and `tutor`'s runner is held by the same vectors.
- **The interface** — the properties, the events, the methods and the context of a submission — is `spec`'s `CanvasElement`, and a type check fails when the element and it part.
- **A change** of a rule or of the interface starts in `spec` and comes here with its tag. What only `canvas` decides, the look and the inside of the element, is here.

— *Why:* the device and `tutor`'s runner draw one picture by these rules, and `app` keeps what the element gives out and gives it back: without a check on both sides they would part silently.

— *Rejected:*
- **the rules in the entry point `core`** — their signatures would become the package's interface, and the protocol is `spec`'s;
- **the interface's types as the package's own** — `app` would take them from `canvas` unchecked, and the agreement would have no record in `spec`.

— *Consequence:* `src/core/contracts.fixture.ts` and the tests of the groups, the crop and the marks; `src/element/interface.check.ts` and `src/core/entry.check.ts`; [architecture.md](architecture.md) — docking with the app.

## The task's open view and the keyboard

**R32. The element takes the task's open view in the names of the module format, by `spec`'s types, and checks it strictly, as the schema does: a field the open view does not have is a `TypeError`, but for the element's own temporary `canvas.tools`. It takes the module manifest by the property `manifest` and reads from it the module format version — the one it reads, and only it —, the digit height and the explanation language. It draws the handwriting sheet: `zone` is a `TypeError`, and `app` shows the options of `choice` and the item's text.**
- **The task is the property `task`:** the task's open view by the format's `task.schema.json`.
  - Fields: `id`, the task's local ID; `statement`, the statement's parts; `givens` and `unknown`, the givens and the unknown, where the task has them; `canvas`, the canvas kind; `widget`, of a task on a widget its kind, the major version of its scene's schema and the scene; and `items`, the items, 99 at most. The canvas kind is `handwriting_sheet` with the grid `grid` and the step `grid_step`.
  - A sheet's item is the answer slots `answer_slots` and, where needed, `text`. The slot bindings are `anywhere`, `zone`, `choice` and `widget`.
  - The types of the task and of the manifest are `spec`'s, from the package `@altnovatrail/spec`, and `Task` adds to `spec`'s only the element's own `canvas.tools`. canvas's own types are only the narrowed ones, for the check: `CheckedTask` and its parts. Both entry points export the types, and at run time `core` exports only `SHEET` and `replay`.
  - `canvas.tools` is a temporary field, by the rules of the sheet's buttons, until the minor version of the format with a field of tools: in v0 every task has a pen and an eraser.
- **The check is as the schema's**, in the DOM-free part:
  - `id`, `statement`, `canvas` and `items` are required;
  - as in `task.schema.json`, the check covers the types, the enumerations, the integers and their bounds, the lengths of lists, the distinctness of options and the patterns — of the task's ID (`local_id`) and of the picture's path (`picture_path`);
  - the rules between fields are checked the same way: an answer slot `anywhere` or `widget` is the only one in its task, `widget` stands only in a task on a widget, and such a task has one item;
  - `givens` is a list of texts, from one, non-empty and distinct, and `unknown` is a non-empty text. The check only checks them: `app` shows the chips, and they do not go into the author's template;
  - every object is closed: a field the schema does not name is a `TypeError` with the field's path. So is a closed field: `skills`, `band`, `difficulty`, `age_categories` and an item's `skills`. There is no open view with them: the open view that `spec` builds for the learner's device leaves them out;
  - only `undefined` omits a field, and `null` is a wrong value;
  - the path names the field as a place in the format examples does: `#/items/0/answer_slots/0` is `task.items[0].answer_slots[0]`;
  - the format rules beyond the schema — `task.zones`, `task.known-pictures` and others — are checked by `module-kit`.
- **What the sheet shows** — the grid, the statement above the sheet and the tools, as the sheet's layers and its buttons have them:
  - `zone` is a `TypeError` on its `binding`: the sheet draws no zones and reads no answer by its place;
  - the sheet skips `choice`: `app` shows the options; and it skips the task's `widget`, whose fields it checks and which `app` gives to the property that hosts one;
  - the sheet skips the item's text too, and `app` shows it, together with the options. For `zone` the text's place is by the zone, and for `anywhere` the answer slot is the whole sheet, and the question stands in the statement.
- **The manifest is the property `manifest`:** the open view of the module manifest, as `app` has it. The element reads three fields of it and skips the rest:
  - `module_format_version` is the one `FORMAT` of `src/core/manifest.ts` names, otherwise a `TypeError`, the previous version too: while the format is v0, the platform reads only its current version, and a reader refuses a module of any other with the reason (`spec/format/README.md`);
  - `canvas.digit_height` is the digit height on the crop: whole px from 1 to 256, and 24 without the field, the format's default. `exportWork()` takes it at the moment of the call, as the package's interface has it;
  - `languages.explanation` is the statement's language, a tag by the pattern `language_tag`. A new language changes only the statement's attribute, and its pictures stay.

  The canvas settings in the manifest are the canvas's own: a setting the element does not know is a `TypeError`, as a task's field is, since without it the element would draw the module's canvas wrong. The element reads the same object of the manifest again: the consumer could have changed it in place.

  Without a manifest the digits are 24 px too: the default is one for both cases, `CROP.digit`, since `app` does not have two defaults, and without a manifest the element draws the crop as for a module without the field. Without a manifest the statement is in the element's own language. There is no manifest only with `undefined`, and `null` is a `TypeError`. `task` and `manifest` do not depend on each other, and a value assigned before registration goes through the shared helper, as `task`'s does.
- **The rest of the format** the element does not need:
  - the rules of version comparison are held by `module-kit` and `api`: the element compares no module versions and takes nothing from them. Nor does it need Starlark, the module index and the places of the package that each version holds;
  - the type `ModuleFormatVersion` of the package `@altnovatrail/spec` is `string`, and the check `FORMAT` holds the version.
- **The tests** run on copies of the format's examples and of its vectors of an open view, as rows of tables: the code and the tests do not read `spec/`, and each test file names the line of `spec` its copies hold at.
  - the open view of every valid example is a task, a task template's too: the placeholders stand in it as written. With its closed fields, an example is a `TypeError`;
  - an invalid example whose error is in the open view is a `TypeError` at its place or deeper. One whose error lies under a closed field, or is a closed field missing, has an open view that is a task, and a test holds that too;
  - of the invalid manifests only those whose error is in one of the element's three fields fail. The versions just before and just after the one read are refused;
  - the test of the submission's digest holds the crop at 32 px explicitly, since it holds the digest's record, not the height's default. The manifest of the tests of `app`'s path sets 16 px: at 24 it would not differ from the default, and at 32 the crop of its sheet no longer fits within the crop's limit.
- **The code:**
  - in the DOM-free part, `task.ts`: the types, the check `taskOf` and the template `templateOf`; `manifest.ts`: the settings `settingsOf` and the version `FORMAT`; the check's helpers are in `fields.ts`;
  - the helper of tasks and manifests for the tests and the trial page is `tasks.fixture.ts`;
  - in the element, the property `manifest`, and the statement's language is set apart from its parts (`statement.ts`).

— *Why:*
- the digit height and the language are the module's settings, one for all its tasks, and the format puts them in the manifest, which `app` has: the element reads them under the format's names, and `app` parses nothing;
- the check is strict, by the schema, since every object of the format is closed. Without strictness a mistyped `grid_step` would silently give a cell of 50, and an unknown setting of the module's canvas a crop at the default height;
- `app` shows the item's text on the sheet, since the options and the answer's fields are `app`'s screen: the text stands by what it asks for;
- the element reads the versions the format's text and `module-kit` read, so a module is taken or refused alike everywhere.

— *Rejected:*
- the element's own properties, the digit height and the statement's language: the names are not the format's, and `app` would parse the manifest itself;
- fields in the task, `canvas.digit_height` and `lang`, like `canvas.tools`: `spec`'s decision on the task file rejected a height on each task, and the strict check would have two more exceptions;
- skipping extra fields: a typo and an old name would silently give the default;
- checking only what the element reads: the TypeScript type and the check would part from the schema;
- checking the manifest whole: that is the work of `module-kit`, and the element needs three fields;
- `spec`'s schemas through a JSON Schema validator: the types for code are `spec`'s to give, and the check is written by the schema and held to its examples;
- the items' texts as paragraphs under the statement: the text of an item with a choice would stand apart from the options, which `app` shows;
- reading the previous version of the format beside the current one: the element would part from the format's text and from `module-kit`, which rejects a module of the previous version, and a field that is missing would mean one default in one version and another in the next.

— *Revisit:* `zone` on the sheet, when answers by a place on it are taken up.

— *Consequence:*
- `src/core/task.ts`, `manifest.ts` and `fields.ts` — the task's types, its check and its template; the manifest's settings and the format version; the check's helpers;
- `src/core/task.test.ts` and `manifest.test.ts` — the copies of the format's examples and vectors (Д5 in [run/DEBT.md](../run/DEBT.md)); `src/core/tasks.fixture.ts` — the helper of tasks and manifests;
- `src/element/` — the property `manifest`, the statement's language in `statement.ts`;
- `src/eval/tasks.ts` — the file of tasks of a version of the format the samples read, `RELEASE_FORMATS`;
- `page/` — the samples page gives the element the module manifest of the task too;
- `demo/` — the trial page with a manifest;
- a move to a new tag of `spec` compares the copies of the examples: `git -C spec diff <old> <new> -- format/`;
- [architecture.md](architecture.md) — the purpose and bounds, docking with the app, the tests, the task's fields.

**R33. The keyboard goes into the sheet and out of it: the element's scroll container, while its content overflows it, down or across, is a region — `role="region"`, `tabindex="0"` and the name of what the element shows (the platform's standard of accessibility for UI packages; WCAG 2.1.1, 2.1.2, 2.4.7). Tab enters it after the bar and leaves it for what follows the element, the browser's own keys scroll it, a ring inside its edge shows the keyboard's focus, and every scroll of the element is instant but the move of the view to the tutor's act in grown-up mode.**
- **When.** The three attributes come together, and only while the container's content overflows it by more than 0.5 px: down, `scrollHeight` over `clientHeight`, or across, `scrollWidth` over `clientWidth`. A sheet the learner writes on reaches one view of the container past the task's page, so it overflows across whatever the element's height, and the element without a height of its own has a region too, which the arrows left and right scroll; down, such an element does not overflow — the page scrolls it. A worked example's sheet is the page alone: a region only while it overflows. The check, `#region()`, runs on a new layout — a new size of the container, of the statement, of the list of parts, of the screen's density —, of the page, of the bar and of the window, not on scrolling, which changes no overflow. A container that holds the focus keeps the attributes until the focus leaves it (`blur`), not when the window loses it.
- **The keys.** The arrows, Page Up and Page Down, Home, End and Space scroll the focused container as the browser scrolls one: the element has no `keydown` of its own for them. No button scrolls the sheet; a pointer drags it — the hand with any pointer, one finger in pen mode, two fingers always.
- **The name** is by what the element shows — «Лист», «Задача с бумаги» or «Пример», "Sheet", "Task from paper", "Worked example" — in the labels' language, as the bar's name is, from `labels.ts`. The languages of the container and of the column, its only node, are set with the name, as the declared nonconformance of 3.1.2 for the region's name describes.
- **The focus ring** is 2 px of the ink's colour inside the edge of the visible part, Highlight in forced colours, as for the bar's buttons. It is the container's empty sibling `.ring` in the wrapper `.frame`, which does not scroll: the `outline` of the container itself is drawn under its positioned descendants, the paper `.sheet` and the scene, and a probe in Chromium showed it only above the statement. The bar of glass stands over it, `z-index: 1`. A pointer's press focuses the container without the ring and scrolls neither it nor the page, and `-webkit-tap-highlight-color: transparent` keeps a touch from flashing the whole sheet.
- **Motion (WCAG 2.3.3, which the platform's standard of UI packages takes beyond level AA).** The scrolling jumps, `behavior: "instant"`, even when the page asks for `scroll-behavior: smooth`: two fingers, the hand, a finger in pen mode, a part of a worked example and a picture on a sheet's area brought into sight. What moves else moves only under `prefers-reduced-motion: no-preference`: the signs of a wait — of the tracing paper's reading, of an option being checked, of a widget loading —, a popover as it opens, and the tutor's act in grown-up mode, its strokes drawn at a hand's speed and the view that goes to them eased.
- **The check.** `pointer-events: none`, which the consumer sets for the time of the check, stops the pointer, not the keys: the region scrolls from the keyboard, and scrolling changes neither the work, nor the history, nor the crop.

— *Why:*
- the platform's standard of UI packages bids every package "an own scroll container — only with `tabindex="0"`, the role `region` and a name": in Safari a scroll container without focusable content scrolls by no key — WebKit bug 277290, open since 2024-07-29 —, and the sheet's container holds only the statement, the demo's parts and the drawing surface (sources 9.11). 2.1.2 bids the keyboard be let out;
- the overflow, not the element's height: the consumer's height cannot be read from the style — `getComputedStyle` gives px already computed —, and without overflow there is nothing to scroll. Chrome's "Keyboard focusable scrollers" and axe's rule `scrollable-region-focusable` decide it so too (sources 9.11; the rule's [`scrollable-region-focusable-matches.js` of axe-core 4.14.0](https://github.com/dequelabs/axe-core/blob/v4.14.0/lib/rules/scrollable-region-focusable-matches.js));
- instant scrolling: a smooth one would need `prefers-reduced-motion` and a rule for a scroll begun in the middle of a run, and two fingers scroll instantly anyway; scrolling is the one motion Understanding 2.3.3 counts essential (sources 9.19).

— *Rejected:*
- **a Tab stop always on an element with a height** — with nothing to scroll it is a stop that does nothing;
- **an own `keydown` for the keys** — the browser scrolls a focused container itself;
- **`outline` or `box-shadow: inset` of the container itself** — both stand under the sheet, and forced colours remove the shadow;
- **`:has()` or a class set on `focus`** — the sibling selector `+` does the same without them;
- **smooth scrolling** — for the reason above.

— *Revisit:* the keyboard in Safari, on a device: the image has no Safari, and that the region scrolls from the keyboard there rests on bug 277290 and the platform's standard of UI packages, not on a probe; [architecture.md](architecture.md) lists it among what is not checked.

— *Consequence:*
- `src/element/index.ts` — the region `#region`, its name and languages `#nameRegion`, the ring `.ring` and the instant scrolling; `src/element/labels.ts` — the names;
- `src/element/keyboard.test.ts`, `src/element/wide.test.ts`, `src/element/motion.test.ts`, `src/element/a11y.test.ts` and `src/element/forced-colors.test.ts` — the keys, the region across, the motion, axe and the ring in forced colours;
- [architecture.md](architecture.md) — the input, the drawing engine and the layers, docking with the app, accessibility.

**R34. `canvas` draws one canvas kind of the module format, the handwriting sheet; a task on any other is a `TypeError`, but the widget, whose fields the element checks and which `app` hosts. The workbook of printed item lines with boxes, which the format held until 0.11, has no code here: no page layout, no box rule, no crops of boxes, no marks on boxes.**

— *Why:* no module took the workbook, and its layout, its box rule, its work for checking, its marks and its worked example were a second path through every part of the element, its contract with `app`, the sample file and the samples page. The format dropped the kind, and while it is v0 the platform reads its current version alone.

— *Rejected:*
- **the code kept for a later subject that writes in boxes** — a kind no module takes is held by no use, and a new one is laid out for the subject that needs it;
- **the box rule kept alone** — it reads nothing without the page that places the boxes.

— *Consequence:* `src/core/task.ts`, `src/element/index.ts`, `src/eval/`, `page/`, `examples/`, [architecture.md](architecture.md) — the task's fields, the sample file.

**R35. `canvas` lays out no page of text: the element holds no table of characters' widths and fits no piece of print. The statement is HTML in the device's font, above the sheet.**

— *Why:* the layout by a table of widths served the workbook's lines, whose boxes had to stand in one place on every device; a sheet has no print whose place matters.

— *Rejected:* **the table kept for a statement on the canvas** — the statement wraps and grows with the browser's zoom as HTML does.

— *Consequence:* [architecture.md](architecture.md) — the drawing engine and the layers.

**R36. The template layer holds the sheet's grid alone, `aria-hidden`: no text and no boxes stand on it.**

— *Why:* whatever a learner reads is HTML, which a screen reader and the user's spacing reach by themselves, and a grid says nothing to a screen reader.

— *Rejected:* **the items' texts in SVG on the template** — it needs a list, names and languages of its own in the shadow tree, and takes no spacing of the user's.

— *Consequence:* [architecture.md](architecture.md) — the drawing engine and the layers.

**R37. A stroke belongs to its group alone: no rule ties strokes to a box printed on the sheet.**

— *Why:* the sheet has one answer slot, `anywhere`, whose strokes are all of them, and the groups name what the check read.

— *Rejected:* **strokes by the boxes of a task's zones** — the sheet takes no zones.

— *Consequence:* [architecture.md](architecture.md) — the sheet's logical coordinates.

**R38. The work for checking is one picture of the whole work, `{ png, submission }`, and never one for each answer slot; on a task of a module laid as tracing paper the same work goes a second time as the strokes alone, for the check by the module's key.**

— *Why:* the model reads the whole course of the work, and one crop at the digit height costs least.

— *Rejected:* **a crop of each answer slot** — it cuts the solution from its result, and the sheet has one slot.

— *Consequence:* [architecture.md](architecture.md) — docking with the app.

**R39. A mark stands on a group of strokes, on a box in the crop's fractions or, on a task from paper, at a box of its picture; none stands on an answer slot by place.**

— *Why:* these are the places the check gives, and each holds on to the learner's strokes or the paper.

— *Rejected:* **a mark by the slot's place** — a sheet's one slot has no place of its own.

— *Consequence:* [architecture.md](architecture.md) — docking with the app; `src/core/marks.ts`.

## The open view

**R40. The element gets the open view of a task and of a lesson's worked example and nothing closed: no check of an answer slot, no solution, trap or step of a solution. It says only what is on the sheet, and `app` decides what follows from it.**
- **An empty answer** the element tells by `filled`: whether a step whose exit waits for something in each answer slot may go on is `app`'s to decide by it, together with the options and the widget's state, which `app` knows.
- **"Givens" and "unknown"**, the open fields of a task, the element checks and does not show: they are `app`'s.
- **A worked example** is not a task: its sheet takes no writing, and its demo opens part by part, or goes whole out of sight.
- **A step of a lesson that is judged by the learner's marks** is the one place where the element is told what is expected: `app` gives it the step's expected marks with the call `checkMarks`.

— *Why:* a task's key does not go to the learner's device until the attempt is closed by a correct answer, and the open view leaves out everything closed. An empty answer needs no key: the strokes on the sheet tell it.

— *Rejected:*
- **an empty answer sent to the check to be told so** — `filled` tells it with no call;
- **the fields a new version of the format opens let through unread** — the strict check refuses a field it does not know, so a version is taken together with its fields.

— *Consequence:* `src/core/task.ts`, `src/core/example.ts`, `src/core/filled.ts`, `src/core/markcheck.ts`; [architecture.md](architecture.md) — docking with the app.

## The types

**R41. The types of the task, the lesson, the manifest and the contract with `app` are `spec`'s, from the npm package `@altnovatrail/spec` in `dependencies`, at the exact version of the submodule's tag. Outward the element gives those types, the task's with the temporary field `canvas.tools`; its own narrowed types of a task and of a worked example stay inside, as what its checks give.**
- **The two move together:** the submodule and the packages `@altnovatrail/spec` and `@altnovatrail/contracts` are at one version, and Dependabot leaves the packages alone. The step `ci-licenses` checks each package of `@altnovatrail` in the lock file against the signed release of its version, by `spec`'s recipe `release-verify-npm`.
- **The narrowed types**, `CheckedTask`, `SheetItem`, `SheetCanvas` and the like, are what `taskOf` and the check of the worked example return, and the rest of the element reads by them. `src/core/task.check.ts` holds that a checked task is a task by `spec`'s type: if `spec` changes the form and the check does not, the type error is here, not at the seam with `app`.
- **`spec`'s types are flat**: they do not say which fields go together, so a wrong pair of fields is refused by the check, not by the compiler.
- **The trial consumer** gives a task and a manifest of `spec`'s types, as `app` does.

— *Why:* a task and a manifest that `app` got from `api` go into the element as they are, and one definition of the types cannot part from itself.

— *Rejected:*
- **flat types inside the element too** — each place that reads an item or an answer slot would narrow the type itself, though the check has already told what it is;
- **the narrowed types in the entry points** — a consumer would take `canvas`'s task types instead of `spec`'s, and the seam with `app` would rest on copies;
- **`peerDependencies`** — each package takes `spec`'s types as a copy of its own at an exact version, by `spec`'s decision on them, so packages of different releases stand side by side.

— *Revisit:* `canvas.tools`, with the minor version of the format that has a field of tools; the copies of the format's examples in the tests, by reading the release's file, if the copies become dearer (Д5 in [run/DEBT.md](../run/DEBT.md)).

— *Consequence:* `package.json` and `.github/dependabot.yml`; the step `ci-licenses` of the `justfile`; `src/core/task.ts`, `src/core/example.ts` and `src/core/task.check.ts`; `src/core/index.ts` and `src/element/index.ts`, what the entry points give; [architecture.md](architecture.md) — docking with the app: the types, publication and release, the recipes and CI.

## The worked example and the filled slots

**R42. On a sheet `filled` for a slot `anywhere`, and on a task from paper, is `[[has a stroke]]`, otherwise `null`. The element takes a lesson's worked example through the property `workedExample`, and then it is not a task: the learner does not write, its canvas takes no pointer, and the demo's parts are opened by the element's Next and Demo, in a row of glass at the band's bottom with the slot `actions` after them. For `app` there are the property `demoState` and the event `demochange`. The demo's paragraphs and pictures stand above the sheet, under the statement, a picture on an area of the sheet on the demo layer, and a polite region `status` announces the opened part.**
- **`filled` on a sheet:**
  - for a slot `anywhere`, and for a task from paper, whose one answer is the whole sheet, `[[true]]` if the sheet has a stroke that `exportWork()` would take, otherwise `[[false]]`. "Has a stroke" is the bar's «Очистить» enabled: the stroke under the pen does not count yet, and a stroke under the eraser before lift-off still does;
  - a sheet with only `choice` slots, one whose answer is the state of a widget, a sheet without a task and a worked example are `null`: the element has nothing to say — `app` marks the choice of an option, and the widget reports its state. The format gives no mixed task — a slot `anywhere` is the only one of its task — and the element's check rejects a slot in a zone, so the type `readonly (readonly boolean[])[] | null` holds one value at most;
  - an action changes it before `historychange`, an assignment of `task` or `history` without an event, and it is the same frozen array until it changes;
  - `app` reads the exit condition `answer_slots_filled` by the slot's binding: for `choice` its own choice of an option, for `widget` what the widget reported, for `anywhere` `filled[item − 1][slot − 1]`.
- **The example** is the open view of the segment `worked_example`, spec's type `WorkedExample` from the package `@altnovatrail/spec`: its statement, its canvas, a sheet with a grid, and the demo's parts — a paragraph, a picture beside the sheet with its size, or a picture on an area of the sheet, which has no size of its own. `exampleOf` (`src/core/example.ts`) checks it as strictly as a task is checked, each field named by its path from `workedExample`, with the format's rule `lesson.areas` (an area lies on the page, 1000 × 1400); `tools` on its canvas is a `TypeError`. `sameExample` is equality by content, the default grid filled in.
- **A task or an example, not both.** An example while `task` or a task from paper (`paper`) is shown, while the history is not empty, or while a stroke or an erasing is under way is a `TypeError`, checked before its shape; so are a task and a task from paper while an example is shown. `undefined` removes each property's own alone. An equal example changes nothing; another one replaces it and returns the demo to its start, with no event. Whatever the hands held when the example came — a palm, two scrolling fingers — goes, and captured pointers run to their lift doing nothing. One lesson segment is one element: `app` gives each its own, as it gives each task, for the element has no reset.
- **Example mode:**
  - `task` is `undefined`; `history` is empty, a non-empty one is a `TypeError`, and there is no `historychange`; assigning marks is a `TypeError` (nothing to mark), `undefined` may be assigned and they read `undefined`; `exportWork()` gives `null` and `filled` is `null`; `undo()` and `clear()` do nothing;
  - `tool` is `"pen"`, the template's tools are the pen alone, and `"eraser"`, `"select"` and `"hand"` are a `TypeError`, the last two being tools of a sheet the learner writes on; there is no `toolchange`;
  - `manifest` is checked as always and gives the language of the statement and the parts; `media` gives every picture of the example;
  - **the canvas takes no pointer:** the CSS rule `.sheet.example canvas { pointer-events: none; touch-action: auto; }` — on the sheet's class, not the element's style, so that without the class the canvas inherits the consumer's `none` again, by which it keeps writing off during a check. A press reaches the stage: a finger or a pen scrolls the container or the page by native scrolling and a pinch zooms the browser's page, as over the statement; nothing in the element zooms the sheet, which stands at its fit whatever the zoom of the other sheets of the page. The sheet neither turns the page's pen mode on nor off. The stage bans the context menu and selection, so a long press or a right click opens no menu over the sheet, and `#down` ignores an event a script sends the canvas;
  - **the sheet is the task's page alone**, 1000 × 1400 units fitted to the width: nothing past it to scroll across (`#reach` returns `SHEET`, where a sheet the learner writes on goes past the page).
  - **no bar**: the vertical bar of glass is hidden, for it holds only the tools of writing. The scroll container, while it scrolls, is the keyboard's region named by what the element shows, «Пример», "Worked example".
- **The row:** Next («Дальше», an arrow forward) and Demo («Показ», a disclosure button with `aria-expanded`, its icon an arrow down while the demo is shown and along the row while hidden; APG, Disclosure), both mirrored in right to left, stand in a row of the bar's glass at the bottom of the band, in its middle, each with its label beside its icon and each a stop of Tab of its own, no arrow keys between them; after a line, shown only while something is slotted, the named slot `actions`, where `app` puts its «Continue», as the mockup has one row. Next opens the next part; Demo hides and shows the whole demo. A row narrower than its buttons scrolls across inside its glass, and focus brings a button wholly into it. A removed example hands the focus from Next or Demo to the pen's button.
- **`demoState`** is a frozen `{ opened, hidden }`, spec's `DemoState`: `opened` how many parts are open, from the first, 0 to all; `hidden` whether the whole demo is hidden. It starts `{ opened: 0, hidden: false }` (`DEMO_START`, one object for all elements): the learner opens each part themself. Without an example it is `undefined`: assigning a state is then a `TypeError`, before its shape is checked, and `undefined` changes nothing. A state is an object of `opened`, a whole number from 0 to the number of parts, and `hidden`, `true` or `false`, else a `TypeError` that names the field (`demoStateOf`); it is copied and frozen, and one equal by content leaves the same object. Parts do not close one at a time for the learner; `app` may give fewer.
- **`demochange`** is a `CustomEvent` with the same `detail`, bubbling and `composed`, only when the learner changed the state with Next or Demo. Assigning `demoState` gives no event, announces nothing and scrolls nothing, as `tool` and `toolchange`. `app` keeps the state on the device and gives it back, and may lead the parts itself.
- **Next** is `aria-disabled` while the demo is hidden or all its parts are open, and keeps the focus, as the bar's buttons do. A press opens the part, lays the list out at once — so the sheet's new place is set before the container's scroll is heard and `ResizeObserver` does not bring the scroll back, and a sheet scrolled into sight stays where it was —, brings the part into sight, tells the region, and sends `demochange`. Demo changes `hidden` alone: the open parts stay, out of sight, a sheet in sight stays where it was, and nothing scrolls.
- **Into sight:** one target — for a picture on an area its area, for the other parts their list item —, by `scrollIntoView({ block: "nearest", behavior: "instant" })`, with a `scroll-margin-bottom` of the row's height and 32 px, so that what comes from below stops 16 px above the row. Then, while the consumer's band (`--novatrail-canvas-top`) covers its top, the scroller of the chain scrolls back by the cover, a scroller at its start handing the rest to the next, and each again only while its step leaves less covered than the last. A scroll margin at the top would hold for every scroller of the chain alike — the container and the page —, while the band stands over the top of what the rail sticks in and the scrollers within it, not over the page when the rail sticks in a scroller of its own. An area taller than what is in sight comes by its top: from below `nearest` places it so, and from above the band's loop brings its top back. The target of an area is the spot, a box of the area in the sheet's own flow, in shares of the page, with `visibility: hidden` — so it paints nothing and takes no pointer from the stage —, not the picture on the sticky stage, which moves only at the next frame; `clear()` takes the spot's place off.
- **Paragraphs and pictures beside the sheet** — above the sheet, under the statement: a numbered list of the open parts in the statement's column and scrolling, as wide as the page and at its left. A paragraph is its text, never markup: a module is data, not code; a picture beside the sheet is a frame of its own size, as in the statement, showing its description until its file is decoded, standing in its item's line from its top, so the item's number stays at the top.
- **Pictures on areas** stand on the demo layer, an SVG with the `viewBox` of the other layers, in the frame of the ink, in which every layer moves: an `<image>` at the area's `x`, `y`, `width` and `height`, stretched over it, `preserveAspectRatio="none"` — its corners at the area's (SVG 2), as the format bids a picture "at the size of its area" —, later parts on top by document order, placed by `placeOver`. Until its file is decoded the sheet is empty there and the description is in the item. A hidden demo is `display="none"` on the layer's group, which SVG has no `hidden` for. In forced colours a picture keeps its file's colours (CSS Color Adjust changes properties only).
- **Loading** is the element's one `Pictures` (`src/element/pictures.ts`): it asks for all the example's pictures when the example comes — the statement's and every part's —, holds each file and URL while the example names it, and decodes the URL before showing, so a part Next opens shows its picture in the same press; a hidden demo or a smaller `opened` asks for nothing again. The references are named at one place, the template's change: a file both the old and the new name stays, the gone ones go with their frames, and a loading under way goes to its reference only if named again. Chromium shows a new `<img>` or `<image>` with a decoded URL in the nearest frame (the HTML Standard's list of available images); where a browser does not, the frame shows the description until it decodes.
- **Accessibility:**
  - the reading order is the row — Next, Demo, the slot `actions` —, the statement, the list of parts. Unopened parts are not in the DOM; a hidden demo is the attribute `hidden` on the list, its parts and their pictures kept;
  - a picture on an area is read in its item: a `role="img"` inside the item with its description, the item keeping its own role; a decorative one is an empty item, and a decorative picture beside the sheet an unnamed frame. The demo layer is `aria-hidden`, as the marks' layer names its frames in words;
  - an opened part is announced by a polite region `role="status"`, empty in the shadow root from the start, out of sight but not hidden (a hidden region announces nothing): «Часть 2 из 4.» or "Part 2 of 4." in the labels' language, marked with its `lang`, then the part's text, the picture's description or the filled box in the manifest's language, with no `lang` of its own without a manifest; for a decorative picture the number alone. The region empties on an assigned state, on Demo, and on a new or removed example, so the same words can be announced again. Focus stays on Next, so the next press opens the next part. Next points to the region by `aria-controls` and Demo to the list (WAI-ARIA 1.2, `status`, `aria-expanded`);
  - the buttons are 44 × 44 targets, `aria-disabled` keeps the focus, system colours in forced colours, as on the bar; the level is WCAG 2.2 AA, the platform's one standard of accessibility for UI packages.
- **For `app`:** React assigns properties in JSX order, so `app` writes `workedExample` before `demoState`, as `history` before `marks`, listens to `ondemochange`, and gives back the state `demochange` told or none at all — a new literal on every render would return the demo to its start. It gives each segment a new element, in React by a new `key`, and imports the entry point before the first render, or React writes an attribute. React assigns `undefined` to a removed property, so `null` comes only if the consumer writes it.

— *Why:* sources 9.14 and 9.15; the format's text, `spec/format/README.md`; [WCAG 2.2](https://www.w3.org/TR/2024/REC-WCAG22-20241212/), [WAI-ARIA 1.2](https://www.w3.org/TR/2023/REC-wai-aria-1.2-20230606/), [SVG 2](https://www.w3.org/TR/2026/CR-SVG2-20261006/) and [CSS Color Adjustment Level 1](https://www.w3.org/TR/2025/CR-css-color-adjust-1-20251216/); the probes, measurements 1.14, and the colors of a picture's file in forced colors, `src/element/forced-colors.test.ts`.
- `filled` on a sheet as `[[has a stroke]]`: the platform has `app` read the exit condition from the canvas's `filled`, and a stroke counts by the rule of `exportWork()`.
- The element opens the parts and `app` knows and sets the state: the format lets the learner open and hide, and the example is tried without `app`'s player, on the demo page and in the test consumer. A property and an event are the contract of `tool` and `toolchange`.
- Above the sheet, where the statement stands, one column at any width: the sheet shifts when a part opens, but nobody writes on it.
- The canvas taking no pointer, not filtering events: the browser's own scrolling and pinch over the sheet, as over the statement, with nothing to write.
- Next and Demo in one row with `app`'s «Continue», as the mockup draws it; no bar, for nothing on it would serve a sheet nobody writes on. The label Demo is the glossary's term demo, «показ автора»; «из 4» tells how many are left.
- All pictures at once: an opened part shows its picture in the same press, at the price of the files of parts the learner will not open, within one example.
- Stretched over the area: where the drawing falls on the sheet's cells does not depend on the file; the price is distortion where the author did not give the area the picture's proportions, as the format bids. The later part on top: what was just opened is seen whole.

— *Rejected:*
- **`filled` per slot with `null` for a `choice`** — the type would change for a form the format does not allow; **`false` for a `choice`** — it says "empty" of what the element does not see; **`app` folding the `replay` history itself** — not the element the condition asks, and `app` would repeat the eraser's rule up to the lift;
- **the example through `task`** — the types and the check's errors would mix, and `app` would sort out what came; **an element of its own** — a second tag and a second copy of the buttons;
- **the names `example`, `demo`, `hidden`** — in `spec` "examples" are the format's example files; `demo` is `workedExample.demo` and the demo page's folder; `hidden` is an HTML attribute that would hide the element;
- **`touch-action: pan-y` on the canvas** — the events would come, each handler would filter them, and a pinch over the sheet would not zoom;
- **an event on an assignment of `demoState`** — `app` would hear its own action; **the element keeping a state given before the example to check later** — the error would surface away from where it was made;
- **closing parts one at a time** — the format opens them one at a time and hides the whole demo; **a Next that also shows a hidden demo** — two changes by one press, undoing the learner's choice to hide;
- **a number without the total** — the learner would learn of the end only by a paler Next; **Demo filled like the chosen tool** — it reads as a toggle and draws the eye from Next; **a line «Показ спрятан» in place of the list** — it repeats the icon;
- **the parts beside the sheet on a wide screen** — two layouts, and above the sheet on a narrow tablet all the same;
- **focus on the opened part** — it breaks repeated presses of Next and leads out of the row; **`aria-live="assertive"`** — a part does not call for interrupting the learner (WAI-ARIA 1.2, `status`);
- **loading a picture when its part opens** — each part would first show its description, perhaps for seconds over the network, and fewer `opened` from `app` would drop files to ask for again; **the files at once, the URL and decoding on showing** — a frame or two of description on every Next, and `SVGImageElement` has no `decode()` in SVG 2;
- **the demo layer as an HTML block with a matrix** — a second way of shifting beside `viewBox`, where every layer moves in the frame of the ink; **fitting the picture, `xMidYMid meet`** — the drawing slides off the cells the author set it on; **the earlier part on top** — a new part would go under the old, and Next might show nothing;
- **scrolling to the picture on the stage** — it stands at its old place until the next frame;
- **Next and Demo on a bar with «Continue» in a row of its own** — two rows where the mockup has one; **Next and Demo drawn by `app`** — the demo's accessibility would move to `app`.

— *Revisit:*
- Next and Demo made ones that can be switched off, if `app`'s lesson player wants one Next for parts and segments alike;
- `filled` for a slot in a zone — when the sheet takes zones: the element's check rejects one;
- a learner's writing on an example's sheet, and a demo above a lesson's task — with a version of the format that has them;
- on devices (Д7 in [run/DEBT.md](../run/DEBT.md)): VoiceOver on the `status` region in a shadow root and on the hidden demo layer; scrolling and pinch over the example's sheet by finger and pen on iPad; the sheet's place in an element without a height as the list grows; a picture in the same press, the frame's fallback and a picture on an area by a `blob:` URL in Safari; the scroll to the `visibility: hidden` spot.

— *Consequence:*
- `src/core/example.ts` — the example's types, its check `exampleOf`, `sameExample`, `DEMO_START` and `demoStateOf`;
- `src/element/index.ts` — `filled` on a sheet, the properties `workedExample` and `demoState`, the event `demochange`, the example mode and the spot of an area;
- `src/element/parts.ts` — the list of the open parts, the demo layer and the region `status`; `src/element/pictures.ts` — the loading of the example's pictures; `src/element/tools.ts` — the row of Next and Demo and the slot `actions`;
- [architecture.md](architecture.md) — the task's fields, the filled answer slots and the worked example.

## The coverage of the tests

**R43. The test coverage of `canvas` goes to Codecov from `.github`'s TypeScript wrapper. `ci-test` writes it, by the flag `--coverage`, as one lcov report, `coverage/lcov.info`, with the v8 provider over all three Vitest projects, in Node and Chromium; `ci-engines`, WebKit and Firefox, writes none. The report holds only the code of `src/` — every module but the tests, fixtures and type checks, and also one that no test loads, with zeros. A merge is held by `codecov/patch`, at least 90 % of the changed lines, which stands in the ruleset of `main`.**
- **The contract** — `.github`'s contract of the wrapper's coverage: the report is exactly `coverage/lcov.info`; a module without tests is in the report with zeros, through `coverage.include`; Vitest cleans `coverage/` itself; the caller has no artifact `typescript-coverage` of its own; its job gives `contents: read` and `id-token: write`; `.github/codecov.yml` follows `.github`'s template: patch 90 %, project only for information, a comment only when the coverage changes. The wrapper's job `coverage` waits for every check, `engines` too.
- **The provider** — `@vitest/coverage-v8` under MIT, in `devDependencies` at the version of Vitest itself, which it requires exactly: Dependabot raises them together in the group `vitest`.
- **The scope** — `coverage.include` is `src/**/*.ts`, and `coverage.exclude` is `*.test.ts`, `*.fixture.ts` and `*.check.ts`; the sample file of `src/eval/` counts too, though the package does not carry it. The report is `lcovonly`, and `text-summary` prints the total into the run's log. The element's modules run three times — in Chromium at density 1 and 2 and in forced colors —, and those of the DOM-free part in Node as well, and V8 adds up their hits into one line of the report: whether a line is covered does not change by this, only the number of hits grows.
- **Where it is on** — only in `ci-test`, by the flag: `vitest` in development writes no report, and `just ci` writes it, as CI does. V8 counts nothing in WebKit and Firefox, so the report covers the same lines as without them.
- **The permissions** — the job "TypeScript" in `ci.yml` has `contents: read` and `id-token: write`: the wrapper's nested job `coverage` gets no more than the caller gives, and without the permission the run does not start at all.

— *Why:* where the coverage goes to Codecov, a merge waits for `codecov/patch`, by the shared rules. V8 counts the coverage itself, without instrumenting, and the tests of the report run in Node and in Chromium, where it works. `src/` is what goes out to npm, what `app` takes, and what writes the samples of eval.

— *Rejected:*
- istanbul — it instruments the sources before the run, and the tests are slower, while the timed tests — a statement's pictures among them — are at the limit of a CI runner already;
- `scripts/` and `demo/` in the report — `scripts/package.ts` checks the package after the tests, and `demo/` is a page for trying by hand: both would stand with zeros, and their edits would require 90 % coverage of the new lines;
- coverage always, by the setting `coverage.enabled` — `vitest` in development would write a report on every run;
- the reporter `lcov` — it also writes HTML pages, which the wrapper does not take.

— *Revisit:* if code that only the tests in WebKit or Firefox reach has to count in the report: the v8 provider does not work there.

— *Consequence:*
- `codecov/patch` stands in the ruleset of `main`, set by Codecov's own app (sources 7.6): a merge of a pull request with code waits for it, and on a pull request that edits no code it comes as "Coverage not affected";
- every pull request with code covers at least 90 % of the changed lines with tests;
- `package.json`, `vitest.config.ts`, `justfile`, `.gitignore`, `.github/codecov.yml`, `.github/workflows/ci.yml`; [architecture.md](architecture.md) — the tests, the recipes and CI.

## The signatures of the packages

**R44. The packages of `@altnovatrail` in the lock file are held to the signed files of their releases inside the check "TypeScript / licenses", on every pull request and on `main`, not by a job of `canvas`'s own; and they are taken without the pause of three days for npm packages, since the tag of `spec` sets their version.**
- **The check.** `ci-licenses` calls `spec`'s recipe `release-verify-npm package-lock.json` after `licenses-check-repo`. The licenses job of `.github`'s TypeScript wrapper already takes the submodule `spec/` and goes to the network, and the ruleset of `main` requires it: there is no new required check. So `canvas` carries out the rule of RULES.md that a package of `@altnovatrail` enters only once `release-verify-npm` has accepted the lock file.
- **What it costs.** The recipe installs `spec/tools` from `spec`'s lock file on every run and reads Sigstore, the npm registry and GitHub: when one of them does not answer, the package is refused, and the pull request waits.
- **The author's hands, once:** immutable releases and a ruleset of the tags `v*` stand at `canvas`, which `release-verify` of a consumer rests on.

— *Why:* the pause guards against a version its author withdraws a day later, and it adds nothing to the check of the signature: the version is the tag's, and the bytes are the release's.

— *Rejected:*
- **a job of its own in `ci.yml`, only in a pull request that changes the lock file:** it is more exact, but it is `canvas`'s own copy of how the shared wrapper calls the recipe, with its own build of the stage and one more required check. The price of the chosen way is 10 to 20 s a run, and a failure of Sigstore, the registry or GitHub holds up any pull request, and with it the release;
- **a check in `.github`'s wrapper:** `typescript.yml` does not say what the recipes check, which is the repository's to decide;
- **waiting out the pause** before a move to a tag.

— *Revisit:* if failures of Sigstore start holding up pull requests that do not change the lock file — a job of its own only for those that do; when `canvas` gets a second lock file — the same recipe checks it.

— *Consequence:* the step `ci-licenses` of the `justfile`; `.github/workflows/ci.yml`; `.github/dependabot.yml`, which leaves the packages of `@altnovatrail` alone; [architecture.md](architecture.md) — publication and release.

## The element's commands

**R45. `media` and its type `Media` are a contract with `app`, by `spec`'s types; the commands `undo()`, `redo()` and `clear()` are the element's own, outside the contract.**
- The element takes `Media` from `@altnovatrail/spec/canvas` and gives that type at its entry point; `src/element/interface.check.ts` holds the two to be one, and the trial consumer gives `media` through `CanvasElement`, as `app` does.
- `undo()`, `redo()` and `clear()` are public methods of the class `NovatrailCanvas`: the element's buttons call them, and a consumer may. Each says whether there was anything to do, and sends a `historychange` if there was. The contract's text names them as the element's own, and `spec`'s type check holds that `CanvasElement` does not know them.

— *Why:* without `media` a statement shows no picture, so `app` must give it and must be able to rely on it. The learner undoes, redoes and clears by the element's buttons: `app` needs no command for that, and what the contract names `canvas` cannot change alone.

— *Rejected:* the commands in the contract — an obligation to a consumer that does not call them; `media` as a type of the package's own — `app` would hold a copy that could part from it.

— *Revisit:* when `app` calls one of the commands: it then goes into the contract, by a row «For spec's registers».

— *Consequence:* `src/element/index.ts`, `src/element/pictures.ts`, `src/element/interface.check.ts`, `src/element/consumer.test.ts`; [architecture.md](architecture.md) — docking with the app: the methods, the events and the types.

## The icons of the element's buttons

**R46. Each button of the element shows an icon of the set Material Symbols, style Rounded, by `spec`'s table of which icon each button's value shows. The script `scripts/icons.ts` writes them into the module `src/element/icons.ts` from the set's package `@iconify-json/material-symbols`, with `@iconify/utils` — both in `devDependencies` —, and writes `NOTICE`, which goes into the package's archive; `ci-lint` fails if either is not what the script writes. An icon is an SVG with no name for a screen reader, in the colour of its button's text; the icon of the tool in use, of the task shown and of a paper made opaque is filled, and those of «Отменить», «Повторить», «Дальше» and a hidden «Показ» are mirrored right to left.**
- **The values** are `TABLE` of `scripts/icons.ts`, by their buttons' keys: which icon a value shows, whether it has a fill and whether it is mirrored. A button whose icon tells a state shows another value: the grid's button the grid it shows, Select its shape, the lasso or the rectangle, «Показ» an arrow down while the demo is shown and along the row while it is hidden — the state is still told by `aria-expanded`. A value without a fill takes the outline in both states. A button that `canvas` brings in and `spec`'s table lacks gets its icon by a row «For spec's registers», and stands in `TABLE` meanwhile.
- **How an icon gets into the build:**
  - the script takes from the set the outline `<base>-outline-rounded`, and, where there is a fill, `<base>-rounded` too. A name the set does not have, or an icon made of anything but filled `path` contours, stops it. For the line icons, such as «Отменить», the outline in the set is an alias of the fill, as `spec`'s decision on the icons says;
  - the module is data: each icon its name, `viewBox` and contours `d`, and each value of `ROW` its two icons and its mirroring. The element builds the SVG through `createElementNS`, without `innerHTML`, so a page's Trusted Types policy does not touch it, and the SVG has its own size of one letter, should the element's style not come. The script formats the module by the Biome `ci-lint` checks with, run by this Node from `node_modules`, not from `PATH`, and its header names the set, its version and its license. `.sonarcloud.properties` excludes the module from the search for duplicates, `sonar.cpd.exclusions`: SonarCloud reads records of one shape as copies of each other, past its threshold of 3 % of the new lines;
  - at run time not one request: the contours are in the build, as `spec`'s decision on the icons bids, and the element calls nothing over the network. `canvas` has no bundler, only `tsc`;
  - `just icons` writes the module and `NOTICE` anew, and `node scripts/icons.ts --check` in `ci-lint` checks them, as `spec`'s `just types-check` checks its types.
- **The set's version** is the one a row of spec's COORDINATION.md names for `canvas`, `skill-map` and `app` together, which build in the same set, and it moves only by such a row: Dependabot ignores the package in `.github/dependabot.yml`, and the change that raises it runs `just icons` in its own branch. `@iconify/utils` moves like the other packages: the latest version released no later than three days before installation. The version is set in `package.json` and its lock file.
- **`NOTICE`** names the set, its author, its license and the address `google/material-design-icons`, and the set package's version. It is in `files` of `package.json`, `scripts/package.ts` requires it in the archive, `release-files` puts it there, and `release.yml` lists it among the release's paths. The license text is the package's own `LICENSE`, the same Apache-2.0.
- **Licenses.** `@iconify-json/material-symbols` is Apache-2.0, `@iconify/utils` and its dependencies MIT, all from `spec`'s list without exceptions. The icons ship though the set's package is in `devDependencies` — `spec`'s license check tells what ships by what goes into a deliverable, not by `dev` —; the code of `@iconify/utils` does not, only the set's data gets into the module.
- **The look:**
  - on a bar a button shows its icon alone, 20 px in a target of 44 × 44 CSS px, its label in the button out of sight and in its tooltip; «Дальше» and «Показ» show their label beside the icon;
  - the colour is `currentColor`: the tool in use is the accent, the others the ink's colour; in forced colours an icon is ButtonText, HighlightText for the chosen tool and GrayText for an unavailable button. The choice of a tool is still told by `aria-checked`;
  - right to left, the bar's `:dir(rtl)` mirrors the icons of `mirrored` values: their direction runs along the reading. The bar itself stays at the element's left.

— *Why:* `spec`'s decision on the icons bids every UI package draw the one set and build its icons in without a request at run time; for a package without a bundler its way is a script on `@iconify/utils` with a check in CI. The contours are data, not SVG text, since the element builds its SVGs through the DOM anyway. One version by a row of COORDINATION.md, as the same decision sets it: `app` builds in `canvas`, `skill-map` and its own icons at one version of the set, and Dependabot's raises a week apart would split it.

— *Rejected:*
- **unplugin-icons and other bundler plugins** — there is no bundler, only `tsc`;
- **SVGs copied into the repository, and Iconify components that fetch icons over the network** — `spec`'s decision on the icons rejected them;
- **an icon's body as an SVG string through `innerHTML`** — on a page with Trusted Types it would fail;
- **a module without a check in CI** — a hand edit or a new version of the set would silently drift from `NOTICE` and from the table;
- **the set raised by Dependabot** — each package would move on its own, and `app` would build in two versions.

— *Consequence:* `scripts/icons.ts`, `scripts/icons.test.ts`, `src/element/icons.ts`, `src/element/tools.ts`, `src/element/index.ts`, `NOTICE`, `package.json`, `justfile`, `scripts/package.ts`, `.github/workflows/release.yml`, `.github/dependabot.yml`, `.sonarcloud.properties`; `src/element/tools.test.ts`, `src/element/forced-colors.test.ts`; [architecture.md](architecture.md) — the bar, the labels and the theme.

## The protocol of eval and the element's code

**R47. The code that writes the sample file, and with it the package `@altnovatrail/contracts`, stays outside the package `@altnovatrail/canvas`: `contracts` is in `devDependencies`. The rules of the groups, the crop and the snapping `canvas` holds to `spec`'s test vectors alone, from that package, and keeps no vectors of its own.**
- `src/core/contracts.fixture.ts` translates the protocol's messages into the sheet's types, and the tests of the groups, the crop, the marks and the work run `canvas`'s code on every case.
- A rule that `spec` changes comes with the next tag, and the test holds the code to it.
- The crop of a sample holds `bundle_median` as the protocol defines it, h_med itself, and not the height the scaling takes, which is cut to a bound.

— *Why:* the device and `tutor`'s runner are held by the same cases. `app` writes no sample file: a dependency its code never calls would come to it with the package.

— *Rejected:*
- **vectors of `canvas`'s own beside `spec`'s** — two copies of one rule would silently part;
- **the vectors from the submodule `spec/`** — the code and the tests take `spec`'s files from the package of the same version, checked by its signature, and the jobs of the tests have no submodule.

— *Revisit:* if the code of the sample file has to go into the package: `@altnovatrail/contracts` then moves to `dependencies`.

— *Consequence:* `package.json`; `src/core/contracts.fixture.ts` and the tests that read it; `src/eval/sample.ts`; [architecture.md](architecture.md) — the sheet's logical coordinates, the sample file.

## The sample file

**R48. The sample file is built, written and read by the module `src/eval/`, outside the package, by the code of `@altnovatrail/contracts`: the message `Sample` of the package `novatrail.eval.v1` of each composition — a measurement by an adult with the writing history, an eval set's, and a child's with the final geometry. The final geometry is strokes in the canonical direction, with points along the stroke's length every 0.25 units and with the points the stroke's box rests on, numbered by place. The crops are drawn from the strokes the file holds, and their numbers are the same as from the history. The examples of each composition are written by a test into `examples/`, and `ci-licenses` checks them by `spec`'s recipe `sample-check`.**
- **The module** — `src/eval/sample.ts` and `src/eval/resample.ts`, without the DOM, in Node and in the browser. The samples page and the generators of the synthetic samples take it:
  - `sampleOf` assembles a sample from the purpose, "who wrote", the provenance, the writer code, the reference to the task, the sheet with the writing history, and the markup in the sheet's stroke numbers. A child's sample for an eval set, a writer code for an eval set, a measurement without a code, and a history with an act of the tutor, a step of a lesson moved on or a mark of the program are a `TypeError`; the rest is held by `sample-check`;
  - `sampleText` writes the file with every field, zeros too, by the proto names, and `readSample` reads strictly: an unknown field and another protocol are a `TypeError`;
  - `personId` and `writerCode` make the sample's ID — 12 characters `[a-z2-7]`, 60 bits — and the writer code — 8 characters `[0-9A-Z]` without I, L, O and U, 40 bits — from the caller's random bytes: for the page that is `crypto.getRandomValues`. `syntheticId` is `synthetic-<seed>`, as in `spec`'s examples.
- **The order of the computation:**
  1. the device builds the sheet's groups from the raw history, of the strokes as they came;
  2. the sample's history — time in whole milliseconds, places to a tenth, without pressure: the rounding keeps the order of the times, and a stroke lies no earlier than its last point, as the writing history has it;
  3. the final geometry — the visible strokes. The points go along the stroke's length by a step, and the ends and the first points that reach each edge of the stroke's box stay: a point on a segment lies in the stroke's box and does not leave it when rounded to a tenth. The step is counted from one end and from the other, each series is taken in the canonical direction — the one of the two that comes first by the points in tenths, each compared top first, then left —, and of the two series the one that comes first goes. So the direction is canonical by the file's own points, and a stroke written the other way gives the same points. A stroke that the file does not hold — an erased one — is a `TypeError` in the markup, and `sampleOf` does not change the caller's markup. The numbers are by place: the top of the stroke's box, its left edge, its bottom, its right edge, then the points in the canonical direction, and the former ID;
  4. the groups and the markup move to the new numbers;
  5. the crops — from the file's strokes, by the eval protocol, at each height of `CROP.heights` and at the module's height, without repeats, in ascending order. `bundle_median` is h_med itself, not the height the scaling takes.
- **The step of 0.25 units** is the largest of 0.25, 0.5 and 1 at which no pixel of the crop at any height moves by more than a quarter of the gray scale on the tests' synthetic sheets. At 0.5 a line's edge on lowercase letters at 48 px moves by up to 136 of 255, at 1 by up to 254. The crop's numbers are the same at all three: the strokes' boxes do not change. `src/eval/resample.test.ts` holds this.
- **The examples** of `examples/` are synthetic, a file of each composition, one of the samples page's own and one of a module's eval set. `src/eval/sample.test.ts` writes them through `toMatchFileSnapshot`: in CI the file is not rewritten, and a divergence from the code is a failure. `ci-licenses` calls `just -f spec/justfile sample-check examples/*.json`: in CI only the licenses job has the submodule `spec/`, and buf is in the stage `toolchain-core` it runs in.
- **Snapping does not take the final geometry**, by the eval protocol: snapping takes the strokes as they came — on the device the strokes of the submission, in eval those that the writing history shows —, and a sample's final geometry does not serve as its input. Eval chooses the margin and the threshold of snapping and measures snapping only on samples with a history. A runner that snaps a box to the final geometry departs from the protocol.

How it is built: [architecture.md](architecture.md), the sample file.

— *Why:*
- **Outside the package** — only the samples page and the generator write the sample file, both in this repository; `app` does not write it, and the package needs neither `@altnovatrail/contracts` nor `@bufbuild/protobuf`. The boundary is held by the package's check `scripts/package.ts`: a build file outside `lib/core` and `lib/element` is a failure, so a module that `core` imported by mistake will not get into the archive.
- **The examples in git** — `.github`'s shared wrapper does not give the submodule `spec/` to the tests: the code takes `spec`'s files from releases, not from the submodule. The licenses job gets it, and the files it checks are held by the test.
- **Along the length and with the box** — points along the stroke's length do not tell how fast it was written, nor the canonical direction from where; the stroke's box holds the stroke bundles, h_med and the group boxes, so the runner will repeat the crop's numbers from the file, as the eval protocol has it.
- **A step by pixels, not by eye** — "no difference is seen on the crop" a test holds only by a number, and a quarter of the gray scale at a line's edge is its measure.

— *Rejected:*
- **the code in the package, in `core`** — every consumer, `app` too, would pull in the code of the contracts, which it does not call;
- **a row for `.github`, so that the tests get `spec/`** — the check in CI would wait for an answer;
- **the step 0.5** — a line's edge moves by up to half the gray scale;
- **the points as they came, without time** — their density gives away the speed of writing;
- **thinning without inserting points** — the sparse places of a fast stroke would stay sparse.

— *Revisit:*
- when a measurement finds that the snapping on the device should count otherwise — the share by the length of the stroke is then proposed by a row «For spec's registers» of its own, as the eval protocol says;
- if the size of the eval set's files becomes a concern of `modules` — the step and the form of the record: a sheet's geometry takes about half a megabyte.

— *Consequence:*
- the synthetic samples: the generator calls `sampleOf` and `syntheticId`, and each of its files passes `sample-check` too;
- the samples page calls `sampleOf`, `personId` and `writerCode` with `crypto.getRandomValues`, and gives the markup in the sheet's stroke numbers;
- `src/eval/`, `examples/`, `scripts/package.ts`, `justfile`, `tsconfig.core.json`; [architecture.md](architecture.md) — the sample file.

**R49. The synthetic samples are drawn by the generator `src/eval/synthetic.ts`: the samples of `SET`, each from a seed of its own, on the tasks the measurement takes: the sheets of `check-board`, `MEASURED_MODULE`, among the open views of the release of `modules` that `MODULES_FILE` names. No set is in git: the recipe `just synthetic <folder>` writes it — in `ci-licenses`, where `sample-check` checks each file, and in `release-files` for the release's archive of the synthetic samples. The open views lie in `tasks/` as a copy, the samples page's build takes the same file, and `ci-licenses` holds it to what `module-kit` writes of the verified release on every pull request. The same generator also writes the synthetic samples of a module's eval set, on the module package that the call names, by the recipe `just synthetic-module`: the drawing is shared, and the choice of a task by the seed is this set's.**
- **The generator** — without DOM, like the whole of `src/eval/`:
  - `SET` holds of each sample the seed, the scenario, the purpose and who wrote. `syntheticSample` takes a task of those given by the seed, draws the scenario's strokes with the hand on a sheet, writes the markup in the numbers of the sheet's strokes and gives it all to `sampleOf`, which builds the sample file, with `syntheticId`. The writer code is `writerCode` from the bytes of the same generator of the seed;
  - the hand — `src/eval/hand.ts`: `Hand`, its own outlines of digits and signs `GLYPHS` and the fonts, which the synthetic sheets of the tests take from here too. The hand writes through `Recorder` into `Work`, on the sheet's clock, with the erasures, clearing and undo of the writing history, and the points between a stroke's corners stand 2 units apart and shift by the seed by up to 0.4 units. The hand has pressure, but it does not go into the file: `spec`'s eval protocol keeps no pressure in a sample;
  - the scenarios and what they give the markup — `SCENARIOS`: a correct solution without `first_error`; a solution with an error in a line that the seed chose, and with `first_error` on it; an answer erased and written again; a sheet cleared before the solution, and an extra stroke undone; a crossed-out answer written again below, with the note `crossed_out` at the answer's place; a mirrored digit of the answer — `UNREADABLE_AMBIGUOUS` and the note `mirrored`; an illegible answer — `UNREADABLE_ILLEGIBLE`; two final answers; a solution without an answer; an empty sheet; a number line with jumps — a drawing part, a line of the sum and the answer, and `first_error` is chosen by the seed;
  - the numbers of the lines — arithmetic from the seed's number: there is one line with an error, only in the error scenario, and the lines after it carry it. Whether the sum is right the markup does not say: by `spec`'s eval protocol the `first_error` of a synthetic sample is the seed's choice and says nothing about the solution;
  - the set holds each composition, each writer and each event of the history — writing, erasure, clearing and undo.
- **The tasks** — `src/eval/tasks.ts`. `openViewsOf` reads the open views and gives, by module, references to the tasks: the release, the module, its version and its package's digest, the task's ID and the digest of the open view — the sha256 of the canonical text of the task's object by RFC 8785, as the module format takes the digest of a package's object. `measuredTasksOf` gives those of the measurement's module. The hash is given by the caller: the DOM-free part has none of its own, and Node has it. A task with a field outside the format's open view is rejected, and the file with it, so the synthetic samples take no file with a closed field. Of a task only the ID, the canvas kind and the items are taken, and the file is of a version of the format the samples read, `RELEASE_FORMATS`, or it is refused.
- **The file** — `open-views.json` of `tasks/modules-<tag>/`, the one the samples page's build carries: the generator's script refuses one with another sha256 than `MODULES_FILE`'s.
- **The run in Node** — `scripts/synthetic.ts`: writes each sample as a file `<ID>.json` and prints a line per sample — the ID, the purpose, the writer and the scenario. The code of `src/` names its modules `.js`, and Node does not take such names for `.ts`, so `just synthetic` first builds the generator with `tsc` by `tsconfig.synthetic.json` into `build/`, and Node runs the build. It needs neither `spec/` nor `git`, and the network only for `npm ci`, when the packages are not installed yet, as the whole build does. Of the folder the recipe removes only the files of the previous set, `synthetic-*.json`. Two runs give the same bytes.

How it is built — the sample file, publication and release in [architecture.md](architecture.md).

— *Why:*
- **The set not in git** — megabytes that every change of the raster or of the points alters would clutter the history, and the generator repeats them byte for byte. `sample-check` checks the files in the tree, and `ci-licenses` writes them there itself.
- **The open views in the tree** — `release-files` runs without the network, and a release file enters CI only after `release-verify`; the samples page's build takes the same file.
- **A dozen samples** — each composition, writer, event and kind of markup at least once; `tutor`'s CI only checks that its eval runner reads the synthetic samples of a `canvas` release, with no AI calls: the runner needs to read the samples, not to measure AI on them.
- **A build by `tsc`, not a module loader of its own** — the compiler already checks this code in `ci-lint`, and a loader would be one more piece of code that the other repositories do not have.

— *Rejected:*
- **the set in git**, like `examples/`;
- **downloading the open views by tag** in `release-files` and in CI — `release-files` would have to go to the network;
- **a sample for each scenario on each task** — over a hundred samples, and the scenarios are the same;
- **an SHA-256 of its own in the DOM-free part** — Node gives it, and the generator runs only in Node.

— *Revisit:*
- when the measurement takes the tasks of another module — the generator's too, by the same `MEASURED_MODULE`.

— *Consequence:*
- [architecture.md](architecture.md) — the sample file, publication and release;
- `src/eval/`, `src/core/sheets.fixture.ts`, `scripts/synthetic.ts`, `tasks/`, `justfile`, `tsconfig.synthetic.json`, `.gitignore`.

**R50. The release carries the synthetic samples as two files: the archive `synthetic-samples_v<X.Y.Z>.tar.gz` — a flat tar, one file `<ID>.json` per sample — and the list `synthetic-samples_v<X.Y.Z>.tsv`: a line per sample, the ID, the purpose, who wrote and the scenario. The archive is written by code of its own, `scripts/archive.ts`, with no machine and no time in its bytes, and one commit gives the same archive. Both files are signed and stand in `SHA256SUMS`, and the release's paths take everything the synthetic samples are built from.**
- **The archive** — ustar: the names in ascending order, each file with a header with its name, size and checksum, mode `0644`, owner `0` with no name, time `0`, type "regular file"; no directories, a name of 1 to 100 bytes without `/`; at the end two empty blocks. Compression — gzip from `node:zlib`, level 9, with no file name and no time in the header. Deflate is the zlib of Node itself, whose version `.devcontainer/Dockerfile` pins, so the bytes are the same in the stage `toolchain-core`, not on any machine; a test holds the sha256 of a small archive, and a Node with another deflate fails it before the release. The repeat byte for byte, the headers, the empty folder, the refusals and the reading of the archive by GNU `tar` are held by `scripts/archive.test.ts` in `ci-test`.
- **`release-files`** writes the set by the recipe `just synthetic` into a temporary folder outside `dist/` — the shared release takes only files and fails on a subfolder —, packs it with `node scripts/archive.ts` and puts the list beside it: a line with the names of the columns `id`, `purpose`, `writer`, `scenario`, then a line per sample. The list is written by the generator itself, not by catching the recipe's output: nothing that `npm ci` or `tsc` would print gets into it. The archiver does not pack an empty folder. `SHA256SUMS` holds both beside the other files of the release.
- **The release's paths** in `.github/workflows/release.yml` hold `scripts/synthetic.ts`, `scripts/archive.ts`, `tsconfig.synthetic.json`, `tasks/*` and `package-lock.json`: the sample's JSON is written by the packages from it; the generator `src/eval/` is taken by the mask `src/*.ts`. So new synthetic samples come out as a release even if the package did not change.

How it is built — publication and release in [architecture.md](architecture.md).

— *Why:*
- **An archiver of its own** — `tutor`'s CI pins the archive's sum by tag, and the bytes must not depend on the versions of `tar` and `gzip` of the image and on their flags; code of its own is held by tests in `ci-test`, and a recipe is not.
- **The list as a separate file** — the release's description is written by the shared `release.yml` itself (`gh release create --generate-notes`), and no text can be passed into it; and a README inside the archive would make it not only the JSON that `tutor` asked for.

— *Rejected:*
- **GNU `tar` and `gzip` in the recipe** — only a run of the recipe would hold the repeat, and the bytes would be held by the versions of the image's tools;
- **the lines in the release's description** — the shared `release.yml` does not take it;
- **a README in the archive** — the archive would stop being only samples;
- **no list** — `tutor` will read the samples without it too, but matching the scenarios against its run is simpler by the list.

— *Revisit:* if `tutor` wants the set otherwise — by directories, with a manifest — `tutor` asks for it in its own plan, from the work of its CI that reads this archive.

— *Consequence:*
- `tutor`'s CI pins the archive by its sum and reads it with its runner;
- [architecture.md](architecture.md) — publication and release;
- `scripts/archive.ts`, `scripts/archive.test.ts`, `justfile`, `.github/workflows/release.yml`.

**R51. The element sets the styles of its Shadow DOM by `adoptedStyleSheets`, not by a `<style>` element in the shadow tree: one `CSSStyleSheet` per document, built by the window of that document and filled by `replaceSync()`. Under the CSP of `app` — `default-src 'none'; style-src 'self'; img-src blob:` — the element works and asks of the consumer's policy only `img-src blob:`, and, where it hosts a module's widget, the widgets' domain in `frame-src`. A test of the element under this policy, with `script-src 'self'` added for the test runner, holds this.**
- **The sheet.** The first element of a document builds the sheet by the constructor `CSSStyleSheet` of that document's window and fills it by `replaceSync()`, and the other elements of the document take the same object: the rules are parsed once per document, not for each element.
- **A move into another document.** A root can be given only a sheet of its own document: otherwise CSSOM throws `NotAllowedError`. Chromium, when it moves an element into another document — for instance, into an iframe of the same origin —, clears the `adoptedStyleSheets` of its root, and without a fix of its own the element would be left without styles both there and after its return. So `adoptedCallback()` gives the root the sheet of the new document. A document without a window cannot build a sheet: there the element is without styles until it gets into a document with a window. The test `index.test.ts` holds that a move loses no style.
- **The attribute `style`** the element does not write in the markup. The sizes it sets itself — to the frame of a picture in the statement and in the list of the demo's parts, to the visible part of the sheet, to the demo's area on the sheet — it assigns through CSSOM, by the properties of `style`. The policy of `app` does not block them in Chromium: the test compares the width of the frame of the statement's picture, and the height of the visible part of the sheet only indirectly, by a sheet that takes its place and takes strokes.
- **What else concerns the CSP:**
  - the pictures of the statement and of the demo — beside the sheet and on the sheet — are `blob:` addresses: `img-src blob:`;
  - the element loads no fonts: the font is the consumer's, and the package has no `@font-face`, so it needs no `font-src`;
  - media files come as a `Blob` from `media`, and the element does not go to the network: no `connect-src` is needed either;
  - the crop for the check is its own raster and its own PNG, without loads;
  - a widget is an iframe of the widgets' domain: `frame-src` names that origin alone. An element that hosts none needs no `frame-src`.
- **The test** — `src/element/csp.test.ts` in the project `browser`. The policy is that of `app` plus `script-src 'self'`: `default-src 'none'; style-src 'self'; img-src blob:; script-src 'self'`. It holds the styles and the pictures word for word by the policy of `app`, and lets scripts in from the origin of the tests' server, for the runner. It is set by a `<meta http-equiv="Content-Security-Policy">` element in the `<head>` of the test's frame, when the file's modules are already loaded: after that the frame loads nothing but `blob:` pictures, like the page of `app`, and the runner, already loaded, works. Each file of tests has its own frame, and the other files do not fall under the policy.
  - The first test holds that the policy acts: a `<style>` in the shadow root is blocked, and the page hears the event `securitypolicyviolation`.
  - Then — a sheet with a picture of the statement, a grid, strokes and a tutor's mark, the popovers of the pen and the eraser with the circle of a hovering pen, and a worked example with pictures beside the sheet and on it. The styles are in place, the sizes through CSSOM too, the pictures came by `blob:` addresses and are decoded, and there are no violation events.
  - With a `<style>` in the shadow tree the last three tests fail: the host has `display: inline`, and the violation event is `style-src-elem`.

How it is built — docking with the app, what the app does, in [architecture.md](architecture.md).

— *Why:* `spec`'s decision on UI packages as web components has this as a requirement of the contract: the CSP of `app` does not change with the canvas's version, and the other consumers need not allow inline styles.
- **A sheet per document, not per element** — a lesson of `app` has many elements, and the rules are parsed once.
- **`adoptedCallback()`** — without it an element moved into another document would lose its styles. A probe in the image's Chrome Headless Shell showed this: after a move the root has zero sheets, and the host has `display: inline` — both in an iframe and after the return (measurements 1.15).
- **`<meta>` in the test's frame** — Vitest serves the frame's page with its own scripts, and `default-src 'none'` as a header of the response would stop the runner itself. A `<meta>` after the modules are loaded gives the same policy word for word.
- **`script-src 'self'` in the test's policy** — the runner imports again, after a file's tests, the module that takes the coverage, `/@id/@vitest/coverage-v8/browser`, and `default-src 'none'` blocks this import: "Failed to fetch dynamically imported module", four unhandled errors on the two instances of Chromium, and `ci-test` fails, though every test of the file passes. Sources with a path — this module's, `/@id/`, `/@fs/`, `/node_modules/`, all three together and a path with `%40` — did not let the import in, and the whole origin did: so `'self'`, the same thing, shorter. The test does not catch a script that the element would load from its own origin; the element imports none after loading (`git grep "import("` in `src/core` and `src/element` outside the tests is empty), and its promise about the consumer's policy holds.

— *Rejected:*
- **a hash of the styles in the `style-src` of `app`, and `'unsafe-inline'`** — `spec`'s decision itself rejected them;
- **one sheet per module, with no regard to the document** — an element moved into an iframe would be left without styles;
- **a CSS file of the package through `<link rel="stylesheet">`** — the package has no bundler, only `tsc`: the file's address would be set by the consumer's bundler, and `style-src 'self'` would let the file in only from the consumer's origin;
- **a policy as a header of the server for the test's page** — it would stop the runner, and one that lets the runner in is no longer the policy of `app`;
- **a check only by hand, on `demo/`** — without CI a regression would pass unnoticed;
- **an older Playwright, whose browser lets the runner's import pass** — what `script-src 'self'` stops catching, a script the element loads from its own origin, the element never does, so the policy with it costs the test nothing.

— *Revisit* — if WebKit or Gecko blocks `replaceSync()` or the assignments through CSSOM under such a policy. CSP3 names the parsing of a declaration block and `insertRule` among the CSS algorithms that the absence of `'unsafe-eval'` closes, but writes at once that this "needs to be better explained" (sources 9.17). Chromium does not close them (measurements 1.15); the test of the policy runs in every engine of the project `browser`, WebKit and Firefox too.

— *Consequence:*
- [architecture.md](architecture.md) — docking with the app, what the app does; the tests;
- `src/element/index.ts`, `src/element/csp.test.ts`, `src/element/index.test.ts`.

## The probe of a page from a file

**R52. The probe of a page opened from a file is code in the repository, in `probe/`: one source — `page.html` and `probe.js` — and the script `probe/build.ts`, which writes two files from it, `t29-probe-csp.html` with the candidate policy of the page's build and `t29-probe-open.html` without it. The test `probe/probe.test.ts` opens both by `file://` in the image's Chrome Headless Shell. Neither the package nor the release's paths carry the probe: the emulators' workflow builds it and serves it itself.**
- **What the probe checks** — what the page's build will meet on the device: whether the scripts ran, `isSecureContext` and the protocol, whether there is `getCoalescedEvents`, the pointers by type — the number of events, the greatest pressure and the width of the touch, the number of intermediate events —, requests to `127.0.0.1:4` and `probe.invalid` through `fetch` and `<img>`, a `blob:` picture, `localStorage` by the file's name, and whether IndexedDB opens. The report is seen on the page and is saved as a file through `<a download>` with a blob — the way the page will save a sample.
- **The report** — only the fields of the list: numbers, flags, the browser's string, the file's name without folders and the probe's version. No paths, no messages of errors, no points of strokes: the report goes to the author in the chat and does not get into the repository. The name is cut after decoding, at the slash and the colon: an Android `content://` address hides the whole path in its last segment, `raw%3A%2Fstorage%2F…`. While the pointer moves, the report is written once a frame, so that the writing does not take time from the counting of events.
- **Blocked or failed.** A request that the policy stopped the page learns of by the event `securitypolicyviolation` with its address, and without the event the request failed in the network. An event that came later than the result corrects the result. Port 4 is not one of the ports that Chromium refuses by itself: on port 9 it answered `ERR_UNSAFE_PORT` even without the policy, and the probe would not tell the network from the browser (measurements 1.1).
- **The candidate policy** — `default-src 'none'; script-src` and `style-src` by hashes, `img-src blob:` for the pictures, `connect-src 'none'; base-uri 'none'; form-action 'none'`, by a `<meta>` element: a page from a file gets no headers of a response. The hashes are computed by `build.ts`. The code is ASCII without a carriage return: the parser drops it before the browser computes the hash; and the script has no `</script` and no `<!--`, which would close it earlier. Otherwise the build stops, and `<meta charset="utf-8">` stands first.
- **The test** — in the project `node`: Vitest in the browser serves pages by `http:`, and the probe needs `file:`. Under the policy each request beyond the file and its blob ends with the cause `csp`, and the events are two each for `connect-src` and `img-src`; without the policy the same requests fail with `ERR_CONNECTION_REFUSED` and `ERR_NAME_NOT_RESOLVED`. Also — the storage after a reload, the mouse pointer, the file's name from an Android address and the saved report with the fields of the list. A spoiled hash, or `connect-src *`, brings the test down.

— *Why:* there are no tablets, and the emulators' workflow takes the same probe into the emulators. A probe outside the repository would vanish with its pre-release: `canvas` has immutable releases turned on, and the tag name of a deleted release can no longer be taken. Code in the repository comes with its tests.
- **One source and a script** — SonarCloud would count two files with almost the same code as duplicated lines, and hashes computed by hand would drift from the code silently.
- **`node probe/build.ts`, without a recipe** — the `justfile` is among the release's paths, and a recipe of the probe would release a new version of the package without a single change in it.

— *Rejected:*
- **the probe outside the repository** — the emulators' workflow would write it anew, and the results of the two probes would compare poorly;
- **two files by hand** — duplicated lines, and hashes computed by hand;
- **a test in the project `browser`** — Vitest's frame comes by `http:`, not from a file, and the secure context, the storage and the policy are different there;
- **the probe inside the package or `demo/`** — the package carries nothing but `lib/` and NOTICE, and `demo/` is a page for trying by hand, on Vite, by `http:`.

— *Revisit:* when `safaridriver` drives the newest iPadOS too: the samples page's build, whose own test opens it from a file and whose workflow opens it on the devices, then answers all the probe is kept for, a system the drivers of the page do not reach.

— *Consequence:*
- the samples page's build takes its policy from the same `scripts/csp.ts`;
- [architecture.md](architecture.md) — the probes and the emulators;
- `probe/`, `scripts/csp.ts`, `tsconfig.node.json`, `vitest.config.ts`.

## The strokes a mark is snapped to

**R53. The box of a mark is snapped to the strokes as they came, on the device and in eval alike; the final geometry a sample keeps is no input of the snapping.**
- On the device the strokes are those of the submission; in eval, those the writing history shows. A sample without a history — an eval set's, a child's — measures no snapping, and the margin and the threshold of the rule are chosen on samples with one.
- A sheet without strokes does not go to the model: `exportWork()` gives `null`, and the runner measures such a sample without slots. The synthetic set holds one.

— *Why:* the rule counts the points of a stroke within the box, and the resampled points of the final geometry stand along the stroke evenly, where the hand's own crowd at its slow places: the two give other shares, so another stroke may be taken.

— *Rejected:* snapping to the final geometry in eval — the runner would measure a rule the device does not run.

— *Revisit:* if the share is ever taken by the length of a stroke, which both geometries give alike.

— *Consequence:* `src/core/marks.ts`, `src/eval/sample.ts`; `spec/contracts/README.md`, whose rule this is; [architecture.md](architecture.md) — the sheet's logical coordinates, the sample file.

## The emulators in CI

**R54. The probe of a page from a file and the samples page's build are opened by emulated devices on GitHub's runners, as a volunteer opens them, in two workflows of their own. The probe's, `.github/workflows/emulators.yml`, runs by hand and on a pull request that changes the probe, the workflow or the Dockerfile: the Android emulator, the iPad Simulator on two versions of iPadOS, and Safari on macOS. The samples page's, `.github/workflows/page.yml`, opens the page's builds in the Android emulator on every pull request that changes a path of its list, and in the iPad Simulator too on a push to `main` and by hand. Each device goes through the release build and the test build, each a run of its own. A failure of the device gets a second pass, a failure of the page none. One check is required, the summary job "Samples page".**
- **The files from the runner's own server**, `emulators/serve.ts`, with the headers of a GitHub release (sources 3.6), so that the device's browser downloads them. The Android emulator reaches it on its own `localhost` through `adb reverse`.
- **Android opens the page from Chrome's download**, by `content://`; **the iPad by http from the runner**, as from a hosting: from a file the page's script does not run there (measurements 1.3). Safari is driven by the system's `safaridriver`, with the image's own Xcode: after a switch by `xcode-select` it loses Simulator.app.
- **The probe's iPad job alone goes through WebDriverAgent**, at the tag and commit `probe/ipad.sh` pins, built by the runner's Xcode and kept in the cache; it is the one that runs the newest iPadOS, where `safaridriver` finds no session host in the simulator. It clicks an element where it can be hit, not in the middle of its frame: a dialog of Safari's is in the tree earlier than on the screen. The files it puts into "On My iPad" itself where the press of "Download" did not, and writes that into its findings: whether "Files" runs the page's script stays the same question.
- **Safari on macOS answers by a picture alone:** `safaridriver` opens no `file://` page, and AppleScript asks the runner's user for a consent nobody gives.
- **One way through the page for both devices**, `emulators/volunteer.ts`; a device gives only how the page opens, a stroke is drawn and a button pressed. On the iPad a stroke is the page's own pointer events of a touch, and a button its own `click()`: WebDriver's actions in the simulator went into another window or gave no stroke, and its click on the save button scrolled it and touched the sheet under it. What is checked is the page's path; the native input of a pen and a palm is hardware (Д7).
- **The watcher**, `emulators/watch.ts`, runs before the page's script: it records each violation of the policy, each error and each blob given to a link. On Android DevTools sets it; for Safari it is written into a copy of the build, its hash beside the script's in the policy, and nothing else in the copy changes: set after the loading, it did not see a request at the page's start. The drivers also require `default-src 'none'` and `connect-src 'none'` of the page's own policy: without it a failed request leaves no trace in Safari.
- **Waits are deadlines in seconds**, `until` in `emulators/wait.ts`, however long a try takes, and each command of WebDriver has a limit of its own. A step says whether it is the device's or the page's (`emulators/run.ts`). Before a stroke the driver waits until the page has drawn two frames: Safari in the simulator at times renders nothing for seconds, and that is the device's failure. A recovery between the passes that throws is logged, and the second pass runs all the same.
- **When the page's check runs.** The workflow starts on every pull request, and its job `changes` decides whether anything that goes into the build or checks it is touched. GitHub counts a skipped job as a success, so the summary job stands on every pull request and can be required; a job with a matrix that is skipped does not get its name, and a check by that name would hang.
- **The versions.** The runner's image, the Android system image's revision and macOS have nothing to pin them with: they are pinned as narrowly as the installer allows, and the run writes the exact ones into its artifact. The rest — the actions, the emulator's build, the tablet, Xcode and iPadOS — the workflows name.
- **The saved files** are read as sample files by `emulators/saved.ts` and held to the protocol by `sample-check`. The strokes are drawn by the code: there is no handwriting in a run, and its screenshots and reports are artifacts for a week.
- **Licenses — a named exception.** The Android emulator, its system image, `platform-tools` and Chrome in the image are on Google's terms, Xcode, Simulator, Safari and `safaridriver` on Apple's, free ones. They are tools of CI: NovaTrail distributes none of them, and it builds without them. WebDriverAgent, BSD, is shipped nowhere either.

— *Why:*
- **The emulators** — the author has no tablets, and the emulators answer the software part of the devices' checklist.
- **A server of the runner's own** — a pre-release for each run would burn the tag's name forever, since `canvas`'s releases are immutable and the tag name of a deleted release cannot be taken again; and a check on every pull request needs a way without a release.
- **Not the iPad on a pull request** — its job takes 7–10 minutes, and as many again waiting for a runner of macOS, while its driver works two; what only Safari sees shows on `main`, before a release.
- **Two builds** — the release build has no child sample session while no text set of it is in force, and the test build is not what a volunteer gets.
- **A second pass for the device alone** — a page's failure hidden by a repeat would pass unseen, and an emulator that adb loses, or a simulator that draws nothing, says nothing of the page.

— *Rejected:*
- **`adb push` of the file into the downloads, or the files put by `simctl` from the start** — neither the download nor how the browser opens it would be checked;
- **Playwright's `_android`, Appium, an XCUITest of our own** — more packages, or an Xcode project written without Xcode at hand, for what `adb`, DevTools and WebDriverAgent answer over HTTP;
- **an emulator in the development container** — it has no `/dev/kvm`, and the container's template is `spec`'s;
- **the page on the newest iPadOS through WebDriverAgent** — it sees neither the page's violations nor its requests nor the sample file, at ten more minutes of a build; **or as a red job that does not count** — a red cross on every pull request for nothing;
- **a filter of paths on the pull request** — the workflow would not start, and the required check would hang;
- **a larger macOS runner** — it is paid;
- **a cache of the Android emulator** — its action downloads the emulator all the same, and the Android job is not on the longest path.

— *Revisit:*
- when tablets appear — a step on hardware by the devices' checklist (Д7);
- if the Chrome of the Android image grows so old that it parts from the volunteers' tablets: nothing updates it in CI;
- when `safaridriver` finds a session in the simulator of the newest iPadOS — the page's check runs there;
- when the page gets a hosting — the iPad opens it from there.

— *Consequence:* `.github/workflows/emulators.yml`, `.github/workflows/page.yml`, `emulators/`, `probe/`; [architecture.md](architecture.md) — the probes and the emulators.

## The samples page

**R55. The samples page is built by `node scripts/page.ts <folder> <version>` into one file `samples-page_v<version>.html`: Vite's JS API bundles `page/main.ts` with the element and the sample file's module `src/eval/` into one script, and the builder embeds it and the style of `page/index.html` into the page with a policy without network by their hashes — the same as that of the probe of a page opened from a file (`scripts/csp.ts`). The builder puts into the bundle the sheets of the release of `modules` whose open views `tasks/` holds, with the pictures their statements name and the references to them, and the current text sets of `spec`'s release file of the legal texts. The license notices of all the code the file carries are in the file itself, and a package with a license off the list stops the build. `release-files` puts the page into the release.**
- **The builder** — Vite from the lock file: its JS API in library mode, `format: "iife"`, without writing to disk, `target: "es2022"` and `minify`. `lightningcss`, a named exception of the license check, takes no part in the build: the bundle has no CSS — the element's styles are `adoptedStyleSheets` —, and the page's style is embedded as it is.
- **In the release** — `release-files` builds the page with this builder. Two builds of one tree on one day give the same bytes, the builder's test holds this, and `SOURCE_DATE_EPOCH` names the day of a build that repeats another: which text sets are in force depends on it. So the page's sum in `SHA256SUMS` can be repeated. Vite takes the options of TypeScript from the file's program through `tsconfig.json`: a change of an option in `tsconfig.element.json` changes the page's bytes, so it and `tsconfig.core.json` — the programs of what the bundle carries — stand among the release's paths.
- **One file.** `<meta charset="utf-8">` at the start, the policy in a `<meta>`: `default-src 'none'`, the script and the style by hashes, `img-src blob:`, `connect-src 'none'`, `base-uri 'none'`, `form-action 'none'`. Not a single address: no `src`, no `href`. The build refuses if the template or the bundle has a control character other than a tab and a line feed — the parser would change it before the hash —, if the bundle carries `</script` or `<!--`, and if the template does not have exactly one place for the policy, the script and the notices.
- **The tasks.** `openViewsOf` requires a synchronous SHA-256, which the page does not have, so the builder loads `src/eval/tasks.ts` through Vite's `ssrLoadModule`, checks the open views against their sum, as the synthetic samples do, and puts into the bundle those the page can mark up, module after module, and in the choice a group per module — with the sample's references to them. A field outside the open view at any depth stops the build.
- **The text sets.** The builder takes `spec`'s release file of the legal texts from `tasks/spec-<tag>/`, by its sum (`LEGAL_FILE`), reads it by its own reader `scripts/legal.ts` and puts into the bundle the set of each purpose current on the day of the build, the notice in blocks. A purpose with no current set is closed in that build. The reader's packages — ajv, yaml and mdast — work only in the builder, and the bundle does not carry them: the file has no license notices of theirs.
- **The notices** — a `<details>` block at the bottom of the page: the license of `canvas`, each package of the bundle — by the folders of its modules in Vite's output, one nested in another's `node_modules` too —, `@altnovatrail/contracts` (Apache-2.0), `@bufbuild/protobuf` (Apache-2.0 AND BSD-3-Clause), `perfect-freehand` and `rbush` (MIT), `quickselect` (ISC) — with the text of its license, the NOTICE of the set Material Symbols, from which the element's icons come, and the license and the notice of each module whose tasks the page carries. A package's license must be in the builder's list, and its text in its folder or, if the npm package does not carry it, as a copy in `page/notices/` by name and version: so for `@bufbuild/protobuf`, whose text is taken from its repository at the package's tag — LICENSE and the BSD-3-Clause header of `varint.ts`. A new version without its own text stops the build. This is the check of what the build carries — in the builder and its test, not in `ci-licenses`. The helpers of the notices — the list of licenses, the bundle's packages, the kept texts and the check `carried` — are in `scripts/notices.ts`, which the builder of the generator of a module's eval set takes too.
- **The file** — by the protocol, through `sampleOf`, an ID from `crypto.getRandomValues`, the version of the texts and the page's version, and `<a download>` with a blob, as the probes on a computer and on Android checked (measurements 1.1, 1.2). The version of the texts is never `none`: the protocol leaves that to the files the page did not write.
- **A change of task** with unsaved writing asks for confirmation: otherwise the strokes would vanish silently.
- **Where it works** — a computer and Android (measurements 1.1, 1.2); on an iPad — no: "Files" shows the page in Quick Look without its script (measurements 1.3), so only the page's HTML itself can say so: the template has a paragraph `#no-script`, and the page's script, where it runs, removes it first of all. So the measurement is on computers and Android. The page is on no hosting; if it goes to one, it goes as a site with an origin of its own.

— *Why:* one file that opens from a disk and goes to no network is the page a volunteer can be handed without an account, a hosting or a server that sees them; Vite is in the tree already, and the policy's hashes need a script of our own in any case; the tasks are real, for a sample names its task; and the release's own recipe builds the page, so that the file handed out is the signed one.

— *Rejected:*
- **`vite-plugin-singlefile`** — a new dependency, and the policy's hashes would still have to be computed by ourselves;
- **synthetic tasks, from fixtures** — the sample's reference to a task would not be real, and `sampleOf` requires it;
- **`openViewsOf` in the page** — the page has no synchronous hash, and an asynchronous one would change the module's API for the sake of one place;
- **the raw history instead of a sample file** — what was saved would not be a sample.

— *Revisit:* when the page gets a hosting (Т-17) — the iPad, and what the paragraph without a script says.

— *Consequence:* `page/`, `scripts/page.ts`, `scripts/notices.ts`, `scripts/legal.ts`, `scripts/csp.ts`, `justfile`, `.github/workflows/release.yml`; [architecture.md](architecture.md) — publication and release, the samples page's steps.

## The markup of a sample on the page

**R56. The samples page marks up a sample after writing and saves it only when the markup is enough: a sheet — by the parts of the solution from the device's groups, which the writer merges, with the kind, the text, the flags, the first error and the final answer, as written. `page/markup.ts` builds the markup from the form by the eval protocol and names what it lacks, by the same rules by which `sample-check` holds the file. The page remembers nothing.**
- **The order on the screen.** Writing, "Mark up", the form, "Save the sample". "Mark up" takes the element's work — `exportWork()`: the crop of the sheet with the groups — and shows the crop that the model will see. A new stroke after that changes the groups, and the form goes away: the markup is asked for anew. "Who wrote" — in one's own handwriting or imitating a child's — is set for each sample, and that there is nothing personal on the sheet is confirmed for each.
- **A sheet.** The parts at first — a group per part, by the labels A, B, … by place, by the same rule of groups as the device's and `tutor`'s measurement. The writer merges a part with the next one, splits it into groups and rearranges the parts into the order in which the solution is read. A part has a kind, text or drawing; the text as written, or the drawing in words; crossed out, written illegibly on purpose, and the task's final answer. "Show on the sheet" draws the group boxes of the part as marks of the element with the anchor `{ group }`. A group in which two parts mixed the writer erases and writes anew.
- **The truth of a sheet** — of its one answer place, `anywhere` — is derived from the parts: without strokes — `UNREADABLE_BLANK`; without a final answer — `UNREADABLE_NO_FINAL_ANSWER`; two final answers or more — `UNREADABLE_SEVERAL_FINAL_ANSWERS`; one, written illegibly, — `UNREADABLE_ILLEGIBLE`; one with a mirrored digit — `UNREADABLE_AMBIGUOUS`; otherwise — the final answer as written, which the page offers as the part's text. The place's notes are a mirrored digit, and something crossed out and written again.
- **What is lacking** the page names before saving, and the save button is disabled until then: the text of a part, a final answer in a part not crossed out, the first error of a part not crossed out, the final answer; each group in exactly one part. So the page does not save a file that `sample-check` will reject.
- **The page's examples** — `examples/page-sheet-measurement.json`: the test `page/markup.test.ts` writes it by a synthetic sheet, and `ci-licenses` holds it by the recipe `sample-check`, like the examples of the sample file. In the emulators the drivers mark up through the page's form, and `sample-check` reads the files they saved.
- **The code** — in `page/`, not in `src/eval/`, which the synthetic samples share: the markup's form is the page's alone.
- **The page is not translated:** `translate="no"` and `<meta name="google" content="notranslate">`. Automatic translation would distort the form's texts and the legal ones, and Chrome's offer to translate covers the save button.

— *Why:* without the markup `sample-check` does not accept the page's file — "the markup has no truth" —, and `tutor`'s runner has nothing to measure on it. The device's groups are what the model is shown and what a mark names, so the writer marks up those, not strokes; and the writer knows what they wrote, so nobody has to read a stranger's hand.

— *Rejected:*
- **selecting the strokes of a part by hand** — more flexible, but the element would have to give out its selection, and a part of strokes that are no group is one the model is never shown;
- **a button for the next part while writing** — the strokes that cross out the earlier part would get into the new one;
- **an unfinished sheet in the storage** — the storage of a page from a file cannot be trusted, and in Chromium any local HTML file will read it (sources 3.6, measurements 1.2).

— *Revisit:* when the markup of parts from groups is not enough for the volunteers — the selection of strokes.

— *Consequence:* `page/markup.ts`, `page/main.ts`, `page/index.html`, `page/texts.ts`, `examples/page-sheet-measurement.json`; [architecture.md](architecture.md) — the samples page's steps.

## The cache of the `toolchain` image in the emulators' CI

**R57. The jobs of the emulators' workflows that run in a container of the stage `toolchain` take its image from the cache of GitHub Actions as `.github`'s shared workflows do: `spec`'s `toolchain.sh build` loads it from the file named by `TOOLCHAIN_IMAGE_FILE`, and without the file builds it from `.devcontainer/Dockerfile`; `canvas` keeps no script of its own for it. The key is the runner's OS and architecture and the Dockerfile's sha256. Only a push to `main` saves the entry, which every pull request reads. The checks that run no browser take the smaller image of the stage `toolchain-core`, by a file and a key of its own.**
- **The key and the rule of exact versions.** The Dockerfile pins everything it installs — the image by tag and digest, the archives by sha256, the apt packages by the ID of a snapshot —, so the image from the cache is the one that this Dockerfile would build. The key takes the whole file, the stage `devcontainer` too: a key by one stage would need a step of its own that cuts it out.
- **Without the network.** On a hit the Dockerfile is not executed: nodejs.org, the snapshot of the Ubuntu archive and Playwright's image, which at times do not answer, are not needed.
- **The saving** — right after the build, not at the end of the job: the image is good even if the emulator fails later. A run that saves nothing is not handed `TOOLCHAIN_IMAGE_FILE` without a file from the cache, so it only builds. A file that does not load, or gives another image, is deleted and the stage is built: a spoiled entry costs a run its speed, not its result. The file is deleted once it is loaded or saved: the emulator needs the disk.
- **The cache's scopes.** A cache saved in a pull request is seen only by that pull request, and the cache of `main` by all. Into the scope of `main` only the code merged there and actions pinned by SHA write, so a pull request, from a fork too, cannot substitute it. The image from the cache is checked against nothing — the build is not reproducible byte for byte —: the entry of `main` is held by what holds all the code on `main`, review and pinned actions. GitHub erases a cache after a week without access, and then the pull requests build the image until a push to `main` saves it again.
- **The warm-up** — a push to `main` runs `page.yml` in full, by the same list of paths as its job `changes` reads: it fills the cache and checks `main` itself, on the iPad too. `spec` is among the paths, for its `toolchain.sh` builds the stage.
- **The steps stand in the workflows themselves**, not in a composite action: Dependabot's `github-actions` looks at `.github/workflows` alone.
- **WebDriverAgent's build**, which the probe's iPad job takes, has an entry of its own. One of another commit, or one that does not start, is built anew; one that starts and then fails is deleted by hand. `emulators.yml` runs on no push, so a run by hand on `main` fills the entry every pull request reads.
- **The iPad's phases.** `emulators/simulator.sh` and `emulators/page-ipad.sh` write the time each phase starts into the job's log and into `phases.txt` of the artifact, and after them each line of the driver: without them the log does not show where the minutes before the first session go.

— *Why:* the build of the image was more than a minute of each job that needs it, and of the check of the iPad's files almost all. One path, one image's name and one key with the shared workflows, and `main` alone saving, give a Dockerfile one entry of each stage: the same key saved under several paths, and by pull requests too, kept the repository at the limit of its cache (measurements 3.1 spec).

— *Rejected:*
- **a cache of the Android emulator's boot snapshot** — a spoiled one would hang the boot, and the Android job runs beside others that take as long;
- **a cache of npm** — `npm ci` with the page's build takes seconds;
- **buildx with the cache `type=gha`** — a change of the Dockerfile would rebuild only its tail, but at two actions instead of one, and the image is still loaded into Docker;
- **a light warm-up job of its own** — cheaper than a full run, but one more branch of conditions, and nobody would then check `main` on the devices after a merge;
- **a script of our own in `emulators/`** — a second copy of `spec`'s `toolchain.sh`, kept in step by hand;
- **saving from a pull request** — its entry is read within that pull request alone, and such entries kept the cache at its limit. The cost: a pull request that changes the Dockerfile builds the image in each workflow, on each push;
- **the check of the iPad's files in the core** — it would do, but in a run that changed the Dockerfile it would build a second image for one job.

— *Revisit:* when the phases show where the minutes before the iPad's session go — a task of its own; if the Android job becomes the longest path — the boot snapshot; if the downloads of the emulator and of its system image bring runs down — a cache of them by a pinned build.

— *Consequence:* `.github/workflows/page.yml`, `.github/workflows/emulators.yml`, `emulators/simulator.sh`, `emulators/page-ipad.sh`; [architecture.md](architecture.md) — the probes and the emulators.

## An adult's steps on the samples page

**R58. Before writing, the samples page takes an adult through its start: the purpose — a measurement or a module's eval set —, the writer code for a measurement, the notice of the purpose with the version of its text set, and the declarations without which one cannot go on. Which purposes are open is decided by the text sets the build carries: each purpose has its own set from a release file of `spec`, a purpose is open with its current set, and one with none is closed. The builder puts the test part of sets only into a page of version `0.0.0`. What was started holds until the page is opened anew, and the page keeps it nowhere. The child sample session runs from the same start.**
- **Text sets** — each purpose has its own set from a release file of `spec`, in the part `legal`: the measurement's, the eval set's and the child sample session's. A set gives its purpose the notice and the version; a set of the page carries no status `draft` or `approved` of its own. The declarations and "where to hand over the file" are words of `page/texts.ts`.
  - `page/sets/` holds only the test part; the form in which the page takes a set is `page/sets.ts`.
- **Purposes** — by the build's sets, `page/steps.ts`:
  - a purpose is open with its current set; one without it is closed and named with the reason;
  - a module's eval set takes samples only of its own module's tasks, with the source `modules`, as `spec`'s contract of eval sets has it. Every task of the build is a module's, so the eval set has one reason to be closed — the set `eval-set` with no version in force;
  - once the writing begins, the choice offers the tasks of the purpose: for the eval set the tasks of every module, for the measurement and the child sample session those of one module alone. The choice has a group per module, named by its ID and version, and an instance of a template is named with its seed.
- **Declarations** — that the person is 18 or older and may make the agreement, and that the consent form of the set's version is signed and accepted by the organizer. Choosing another purpose asks them anew.
- **Writer code** — of the adult's purposes for a measurement only: one's own, typed, or a new one. The page accepts an entered code regardless of case and spaces if it is of 6–16 digits and capital Latin letters. A new one it shows and asks to be written down. The eval set has no code: its sample is published, and a code would link the samples.
- **The button that begins** is disabled while something is missing, and the page names what. After it, the start folds into a line — the purpose, the code, the version of the set —, and they can be changed only by opening the page anew, with a question if what was written is not saved. The page touches no browser storage: after a reload it remembers neither the purpose, nor the code, nor the declarations, and the storages are empty — so the page's test checks.
- **"Open a sample"** — a block of its own below the start: it opens a sample file for viewing, with no purpose, code or declarations, and goes away together with the start once writing has begun.
- **After saving**, the page says where to hand over the file: a measurement sample to the organizer; an eval-set sample to the organizer by an upload link, and the organizer adds it to `modules`, and the writer opens no pull request. The sample file of any purpose is named `<id>.json`, not `sample-<id>.json`: that is how it lies in a module's `eval/`, and the organizer renames nothing.
- **The test part.** The builder takes `--texts <folder>`, the folder of the test part `page/sets/test/`, in the layout of `legal`, with the sets `test-measure`, `test-eval-set` and `test-child-sample` in force. It puts the part only into a page of version `0.0.0`: `canvas` never has such a release, so the release does not carry the test part. The page's test builds both builds.
- **The texts** of the sets are the author's to approve, on Claude's analysis: the platform has no lawyer. The screen's words are in `page/texts.ts`.

— *Why:* what a writer consents to differs by purpose — a measurement sample can be withdrawn, a published one cannot, a child's needs a parent —, so each purpose has a notice, a form and a version of its own, and each may come into force before another. A closed purpose is named with its reason, not hidden: the writer sees what the page is for. The test part comes by a flag of the one builder, so that the builds cannot drift apart.

— *Rejected:*
- **a second entry point of the page with the test part** — two builds would drift apart more easily, and a flag with a refusal outside `0.0.0` holds the same with one;
- **changing the purpose or the code in the middle of writing** — the samples of one opening would mix purposes; opening the page anew is cheaper and more honest;
- **a code in the header for the whole opening** — anyone at a shared tablet would see it, and take it for theirs;
- **a draft of the texts for the author's own samples** — a second kind of set with rules of its own, for one person, once the sets themselves can be in force.

— *Revisit:* if a purpose is to be open to someone without a form.

— *Consequence:* `page/sets.ts`, `page/sets/`, `page/steps.ts`, `page/steps.test.ts`, `page/main.ts`, `page/index.html`, `page/texts.ts`, `scripts/page.ts`, `scripts/legal.ts`; [architecture.md](architecture.md) — the samples page's steps.

## The child sample session on the page

**R59. The page runs the child sample session from the same start: as the last choice, a group of its own below the adult's purposes. It is open only with a current set `child-sample` of the part `legal`, which carries the session's notice and form. The adult enters the child's code — the one written into the accepted form —, and a new code the page gives only for the form and starts no session with it. In the session the child writes and the adult does the markup; the file is a measurement, `WRITER_CHILD`, the final geometry and the code. Before saving, the page asks to check on an iPad that Safari's downloads land "On My iPad", not in iCloud Drive; after saving, it says that the file goes to the organizer by the session's upload link, which works for 12 hours at most, and then off the device. The session is tried on the test build, an artifact of CI.**
- **Where on the screen.** A radio button of the same group as the adult's purposes, in a nested group, the last inside the choice, with the reason for closing beside it. `page/steps.ts` holds the logic.
- **The code.** The step is shared with the measurement, but with its own words. The page shows a new code with the version of the text set — the form names it — and does not let the writing begin: the session begins with the code of a form the organizer has already accepted. On a switch between the measurement and the session the step is cleared, and the adult's and the child's new codes differ: they are the codes of two people. A sample of either has a code always.
- **Declarations** — that the adult is 18 or older and may make the agreement, and that a separate written form of this child's parent or guardian, of the set's version, with the code entered above, is signed and accepted by the organizer. The code itself is not in the text: the declarations are redrawn on a change of purpose, not of code. Under the choice stands that a session is only on the latest release of the page, since an older one may hold tasks withdrawn since, and where to see that release: the page goes to no network and cannot tell itself.
- **Writing and markup.** Who wrote is not asked, and the page says that the child writes and the adult marks up from the child's words, after the writing. The protocol's flag of a part written illegibly on purpose has another meaning on a child sample — not to be read from the child's words either —, and the label says it: without the flag the adult could not mark such a part, and the sheet's truth, which is derived from it, would be wrong.
- **The file** — the final geometry with no time and no pressure, the child's code, no license, by the eval protocol; `sampleOf` writes it.
- **iPad and iCloud.** The page does not see Safari's setting, so the adult who runs the session checks it (sources 3.6); the menu is named in the page's language and, on the Russian page, in English too.
- **The test build** — the page of version `0.0.0` with the test part of the legal texts, which `emulators/builds.sh` builds beside the release build. Both devices of `page.yml` go through the session on it, `emulators/saved.ts` holds the child's files to what the session must write, and the workflow keeps the page as an artifact for a week. Anyone signed in to GitHub can download it. The barrier is not its secrecy: its texts say that it is for tests, every file it saves carries a version of the test part and the page version `0.0.0`, which no release has, and the intake of files refuses both.

— *Why:* the written consent is a form the organizer accepted before the first session, so the page cannot be the place where a child's code is first used; and a file with a child's writing is a child's data, so the page says before saving where the device would put it. The place on the screen keeps one count of choices for a keyboard and a screen reader.

— *Rejected:*
- **a pre-release of `canvas` with the test build** — an action outside the repository for every run of the devices' checklist, and on the releases page, beside the real builds, it is easier to take for one of them;
- **a session with a new code in the same opening** — the organizer has not yet accepted a form with this code;
- **the words about the iPad in every purpose** — an adult's file is not a child's data; **or none, while the page is on no hosting** — then nobody would remember them when it is;
- **a separate radio group beside the purposes** — the same group in two neighboring sets confuses the arrows, Tab and a screen reader's count.

— *Revisit:* when the page gets a hosting (Т-17) and opens on an iPad — where the words about the downloads stand.

— *Consequence:* `page/steps.ts`, `page/main.ts`, `page/index.html`, `page/texts.ts`, `page/sets/test/`, `emulators/builds.sh`, `emulators/saved.ts`, `.github/workflows/page.yml`; [architecture.md](architecture.md) — the samples page's steps.

## The format's rules, held by `spec`'s examples and vectors

**R60. Where the element carries out a rule of the module format or of the eval protocol — a task's check, the reading of marks, the landing of a tap, the groups, the crop, the snapping —, the rule is `canvas`'s own code, and `spec`'s examples and vectors hold it in the tests.** The vectors that `@altnovatrail/spec` and `@altnovatrail/contracts` carry come from the packages; the examples and vectors of tasks, manifests and lessons, which no package carries, are copies in the tests.
- The code and the tests read nothing of `spec/`: in CI only the licenses job has the submodule.
- A copy is written as a change to what the examples share, with the keys in the format's order, an invalid one with the closed field at fault; its comment names the line of `spec` it was compared at. A move to a tag compares the copies with `git -C spec diff <old> <new> -- format/` (Д5).
- A refusal is held to the place the vector names, not to its words.

— *Why:* the rules are read by several programs — the element, `module-kit`, `api`, `tutor`'s runner —, and what makes them agree is one set of cases all of them pass, not one text of numbers copied around.

— *Rejected:*
- **the numbers of a rule taken from `spec`'s file at run time** — the package would carry a file to read what is a constant of its code, and a wrong constant would fail no sooner;
- **vectors of our own beside `spec`'s** — two sources of one rule;
- **the tests reading `spec/`** — they would pass only where the submodule is checked out.

— *Revisit:* when `@altnovatrail/spec` carries the examples too — the copies go.

— *Consequence:* `src/core/task.test.ts`, `src/core/manifest.test.ts`, `src/core/example.test.ts`, `src/core/places.test.ts`, `src/core/contracts.fixture.ts`; [architecture.md](architecture.md) — the tests.

## A worked example's demo

**R61. A worked example's demo is paragraphs and pictures, beside the sheet or on an area of it; no part of it writes a value.**

— *Why:* the example stands on a sheet, where the author draws what the learner is to see written, and a picture needs no font and no layout of the element's.

— *Rejected:* **a part that prints a value on the sheet** — print on the sheet needs a layout by a table of widths, for one use.

— *Consequence:* [architecture.md](architecture.md), the task's fields, filled answer slots and the worked example; `src/core/example.ts`, `src/element/parts.ts`.

## The measurement's tasks in the page's build

**R62. A task in the samples page's build and in the synthetic samples carries only the fields of the format's open view, which the types `@altnovatrail/spec/formatv0/open` name: a field outside them, at any depth, stops both. The build takes its tasks from the tree, as the synthetic samples do: there is nothing to download.**
- **The open fields** (`src/eval/tasks.ts`). Each type of a task's open view — `Task`, `StatementPart`, `Canvas`, `Widget`, `Item`, `AnswerSlot`, `SheetRectangle` and what they hold — has its own table of fields, written `satisfies Record<keyof open.X, Field>`. A field that `spec` opens fails `tsc` until it is named, and a closed field does not get into the table: the type does not have it. `openViewsOf` walks each task by the tables. A field of another name and a field of the wrong kind — an object instead of a text, a text instead of a list — is a `TypeError` with the path: `novatrail/check-board album: items[0] answer_slots[0] check is no field of the open view`. The check stands where the references are computed, so it runs in the very build that writes the release file, and in the synthetic samples too.
- **The choice of task.** A group for each module, in the file's order, and in it an entry with the task's ID, its value the task's number in the build: number 0 is the first task of `check-board`, as the emulators expect. Once a purpose begins, the tasks it does not take leave the choice.
- **Two sources.** A reference to a task names its source, and the samples of earlier builds name `tutor`'s file of open views, not a module. Whether to match the samples of one task from two sources, and by what, is the business of the runner of `tutor`, not of `canvas`: it keeps samples separate by source, and a sample counts toward the task of its own source.

— *Why:* one path of the file for the synthetic samples and the page is one check of what it holds. The fields go by the types of `spec`, not by a list of closed names of our own: by the format, all that is not open becomes closed.

— *Rejected:*
- **downloading the file in `release-files`** by tag and sum — a second path of the same file beside the synthetic samples' copy, and a pull request would check a build other than the one that comes out;
- **a search for closed names in the build's HTML** — the page's code itself carries such words as `key`, and the minified bundle writes field names without quotes.

— *Revisit:* when the format's open view gains a field — `tsc` names the table to change.

— *Consequence:* `src/eval/tasks.ts`, `scripts/page.ts`, `page/main.ts`; [architecture.md](architecture.md) — the sample file, the samples page's steps.

## Synthetic samples on a module's package

**R63. The synthetic samples of a module's eval set are written by the generator of `canvas` on a module's package — the folder that `module-kit build` wrote on the commit into which the samples go: `just synthetic-module <package> <tag> <folder> <task>:<seed>...`. `canvas` builds a task's open view from the package's canonical view with the same tables of open fields that hold the open views, and checks the package against its inventory. A sample is an eval set's, by an adult, under Apache-2.0, with the source `modules` and the tag the call named. A sheet with one place `anywhere` is drawn; a template, a choice and a zone are a refusal, and their samples are people's. A seed whose file is already in the folder is written anew only if it is a sample of the same task.**
- **The package** (`moduleTasksOf` in `src/eval/tasks.ts`). `inventory.json` and `server.json` are taken from the folder; a sample does not need `device/`. The inventory names a version of the format the samples read, the module's ID and version, and the digest and size of `server.json`, whose manifest is of the same format. The package digest is the sha256 of the inventory, by the module format. The tag is `vX.Y.Z`: the eval protocol does not check it.
- **The open view.** The walk by the tables of open fields is one for both inputs: in a file of open views a field outside the open view is a refusal, and in a package it is dropped, as the server drops it, by the format. A field of the wrong kind is a refusal in both. For a task that the generator does not draw — a choice, a zone — the digest of its open view is kept beside the reason, for people's samples name it; a template has no open view, and none.
- **Held to `module-kit`.** A test holds the digests of the specimen package's tasks equal to those that `module-kit` at `module_kit_tag` gave, and `openViewsOf` computes the digest of every open view of the page's build anew. On every package of a release of `modules` the two gave the same digests, byte for byte, when the projection was written.
- **The sample** (`moduleSample` in `src/eval/synthetic.ts`). The seed picks a scenario of a sheet, and the writer — an adult in their own hand or imitating a child's. There is no writer code, and the ID is `synthetic-<seed>`. A seed is from 0 to 2^32 − 1: the generator takes 32 bits from it, and two seeds above that would draw one sample.
- **The call** (`scripts/synthetic-module.ts`). First everything is checked — the package, each call, each drawing, each file of the same seed, read by `readSample` —, and only then written. The errors are all named at once, code 1; a call not in form is code 2. A person's sample under the same name is never overwritten. The recipe hands the arguments to Node as they are (`[positional-arguments]`), bypassing the shell's text, and runs the file a release carries, built as version 0.0.0.
- **A specimen module in the tree.** `tasks/modules-<tag>/` of `modules_tag` holds `module-index.json` with its Sigstore bundle and the `inventory.json` and `server.json` of the package of `check-board` the `justfile` names, byte for byte from the signed release. `ci-licenses` checks the index's signature, compares the inventory with the package digest in the index, writes a sample for each task the generator draws and holds them with `sample-check --eval-set`. The example of a module's sheet, `examples/module-sheet-eval-set.json`, on a package that a test writes from the specimen, is held the same way.

— *Why:* a pull request that brings samples into `modules` names tasks as they stand on its own commit, and only the package built there has them. The projection is `canvas`'s own, not `module-kit`'s, because `module-kit open` takes a package only by an entry of a release's index, and a commit's package is in no index. Templates and choices stay people's: an instance by its seed is `module-kit`'s to compute, and a choice has nothing drawn.

— *Rejected:*
- **the input `open-views.json` from `module-kit open`** for the generator — a commit's package would need a temporary index built for it. The page's build takes that input, for its packages are a release's;
- **a refusal on every known seed** — a pull request that changes a task's open view redoes its samples, and the call must overwrite them;
- **a copy of a second whole package** — a megabyte for the sake of sheets; an example on a package that a test writes holds the sheet.

— *Revisit:* when a module needs synthetic samples of templates or choices.

— *Consequence:* `src/eval/tasks.ts`, `src/eval/synthetic.ts`, `scripts/synthetic-module.ts`, `justfile`, `tasks/modules-<tag>/`, `examples/module-sheet-eval-set.json`; [architecture.md](architecture.md) — the sample file.

## The samples page's mode "open a file"

**R64. The samples page opens a sample file for viewing — by a section of its own, "Open a sample", under the start, in the same build and with no network. It shows the strokes, drawn from the file alone, the crops from the file and the markup in words, changing nothing, saving nothing and calling no AI. A sample of any purpose opens — an eval set's, a measurement's and a child's. For the writing history the end result is shown, and a checkbox adds, in another style, all that was written and is not visible at the end — erased, cleared and taken back by undo: that is in the file too.**
- **Where.** A section under the start: the choice of a file, a note that the file goes nowhere, and a line for a reading error. A chosen file hides the start and shows the sample; another file is chosen in the same field. The way back to the start is a new opening of the page: like the rest of the page, it remembers neither the file nor its content. Once writing has begun, the section is gone: viewing does not touch an unfinished sheet.
- **Reading.** Only `readSample`, the sample file's reader of `src/eval/`: a field outside the message or another protocol is an error text, and nothing is drawn. Beyond reading the page does not check the file — that is the `sample-check` of `spec`, and the eval protocol has other repositories write no check of their own.
- **The drawing** (`page/open.ts`, `page/main.ts`) — an SVG from the file, with no task: a sheet by its width and height, and the drawing's frame takes in a stroke beyond the sheet's edge too, so that none is cut off; the strokes as lines of the sheet's pen width (`INK_WIDTH`). For a history, the sheet's own `replay` (`src/core/history.ts`) computes what is visible at the end from the file's events: writing, erasing, clearing, undo. What was written and is not visible at the end is drawn dashed in the color `GrayText`, on top, only with the checkbox, and the checkbox names how many such strokes there are. The SVG's attributes are presentation attributes: the page's policy does not let in the attribute `style`.
- **Crops** — PNG from the file, by blob URL, as the markup's crops, by digit height.
- **Words.** The purpose, who wrote, the provenance, the writer code, the license, the versions, the task's source with the digests of the file and of the bank, its ID and the digest of its open view; the markup — the truth by places, the tags, the parts with their text as written, flags and number of strokes, the first error. A value of an enumeration that the page does not know is shown by its name in the protocol. The purpose and who wrote are named with the same words as in the start and the markup. Two files chosen in a row do not mix: the last is shown. The file's texts go into the page only as text, not as HTML.
- **Nothing leaves:** no requests, no downloads, no storage — the page's test holds this by `file://` on a sample of each composition from `examples/`.

— *Why:* `spec`'s decision that a module's sample is viewed before a push on this page. `modules` publishes an eval-set sample forever together with the texts of the markup, and a measurement sample goes to the organizer and to AI providers: only a person sees a name or a contact in it before the push, and the file is shown neither to an AI nor to an agent (П-12). The file itself carries the sheet, the strokes and the crops, so it opens whatever tasks the build has. What was erased stays in the file's history, and without it a name written and erased would go unnoticed.

— *Rejected:*
- **strokes on the element** — the build may not have the sample's task; the element has no mode "view only", and one could write on it;
- **eval-set samples only** — a measurement sample goes further too, to the organizer and AI providers, and a child's file already lies on the device where it is opened;
- **only the history's end result** — what was erased stays in the file; **a replay of the history in time** — more code, and it finds a name no better than the checkbox;
- **a choice "write or open" before the start** — an extra step for every volunteer for the sake of the organizer's mode; **viewing during writing too** — the unfinished sheet would have to be kept safe;
- **a build of its own for viewing** — `spec`'s decision on viewing a sample before a push requires the same build.

— *Revisit:* when the protocol gives a new field of a sample — its words here; the choice of a file in the system's picker on tablets is debt (Д7).

— *Consequence:* `page/open.ts`, `page/main.ts`, `page/index.html`, `page/texts.ts`; [architecture.md](architecture.md) — the samples page's steps.

## Devices in the emulators

**R65. The emulators of `page.yml` go through the checklist on devices: there are no tablets, and what only hardware shows is debt (Д7). Each device goes through two builds, each in a run of its own. On the release build, after the sheet's first stroke — a stroke that the browser cancels, the row's eraser and undo, a second stroke written and erased, and two fingers that scroll; the second task's sheet as an adult imitating a child; then the page is opened anew, and the sheet's file is opened in it. On the test build — its start and the child sample session. On Android the gestures are touches of Chrome itself through DevTools, on the iPad the page's pointer events.**
- **Gestures** (`emulators/volunteer.ts`, `emulators/watch.ts`). After the first stroke:
  - a stroke cut off by `pointercancel` does not change the history;
  - the bar's Eraser takes the next presses, and a stroke along the same path writes `erase`;
  - Undo writes `undo` and brings the stroke back;
  - the Pen comes back, a second stroke to the right of the first is written and erased — the file carries it as erased;
  - two fingers moving up shift the sheet's view or the window and write nothing — the sum of their scrolling serves as the measure.

  The driver finds the bar's buttons by their label in the element's shadow tree.
- **How on the devices.** Android — the DevTools `Input.dispatchTouchEvent`: Chrome's touches, several fingers and `touchCancel`, in the page's CSS pixels, and the first stroke still by the emulator's `input touchscreen swipe`. iPad — the page's own `PointerEvent`, `pointersBy` with one or two pointers, and `click()` on the buttons: WebDriver's touches in Simulator missed. The run's report names the way of each step.
- **A file opened on the page.** The page is opened anew — it remembers nothing —, and its section "Open a sample" gets the sheet's file. On Android, the very file from Chrome's downloads, `DOM.setFileInputFiles`, and if Chrome does not read it, the text. On the iPad, the text of the saved blob as a file of the page. The page's step holds: the view is shown, there is no fewer than one line, the erased stroke apart, the checkbox is there, all the crops are decoded. The emulators do not go through the system's file picker.
- **The test build** of the child sample session — `emulators/builds.sh` builds it beside the release, and it is served on a port and under a name of its own: Chrome keeps both downloads in one list and opens them by name. The steps:
  - the measurement, the eval set and the child's session are open, with no reason beside them;
  - a new child's code is shown for the form and starts no session;
  - the form's code starts the session;
  - the child writes, who wrote is not asked, the words about the iPad are there;
  - the label of a part's illegible flag is the child sample's;
  - both sheets are saved.
- **Files** (`emulators/saved.ts`). The expectation goes by folder: for the release, a history, the version of the measurement's current set, one sample in one's own hand and one imitating a child's; for the test build, `WRITER_CHILD`, the final geometry, the test set of the session and the code typed. `sample-check` holds the files of both folders.

— *Why:* Chrome's touches go the browser's real input path up to the pointer events, and on the iPad the driver has no such path: the page's events check the sheet's code in WebKit, but not the touch stack.

— *Rejected:*
- **WebDriverAgent touches on the iPad** — in the probe of a page from a file a download through it reached Files once in eight (measurements 1.3), and its touches missed the sheet;
- **synthetic events on Android too** — there the DevTools already open gives real touches;
- **the new steps only on `main`** — a failure of the eraser, undo or the child's session would be found only by a run after the merge;
- **the file's text on Android too** — then the step would not go through the file that Chrome really saved.

— *Revisit:* when there are tablets (Д7).

— *Consequence:* `emulators/volunteer.ts`, `emulators/watch.ts`, `emulators/page-android.ts`, `emulators/page-ipad.ts`, `emulators/builds.sh`, `emulators/saved.ts`; [architecture.md](architecture.md) — the probes and the emulators.

## The page in the release

**R66. Every release of `canvas` carries the samples page's build `samples-page_v<X.Y.Z>.html`, signed and in `SHA256SUMS`, as the other files are. `release-files` builds it with the same builder as the emulators do, and the release's paths take in everything it is built from. The release's description begins with a paragraph about the page: it opens from a file on a computer or Android, does not work on an iPad, goes to no network, and GitHub sees the IP address of whoever downloads the release file. A job of its own, `notes`, puts the paragraph in after the shared `release.yml`.**
- **The build** — `node scripts/page.ts dist <number>` in `release-files`, after the synthetic samples: the builder writes one file into the folder, and the recipe checks that it is named by the tag. The builder puts the test text set only into version `0.0.0`, and it does not go into a release. The release builds its files, the page's build among them, in the stage `toolchain-core` of the commit's Dockerfile: Node, npm and Vite, which are all the builder needs, are those of `toolchain`, so the bytes are the same in either.
- **Paths** — `paths` of `release.yml` hold all the page is built from: its code without the tests, the template, the kept notices, the builder with its readers and its policy, `tasks/`, the lock file and the programs of `tsconfig`, but not the test part of the texts. The programs, because Vite takes the transform options from them: `useDefineForClassFields: false` in `tsconfig.element.json` changes the page's bytes, and `tsconfig.node.json` gives the options for the `scripts/` that the generator of a module's eval set carries.
- **Repeatability.** The test `scripts/page.test.ts` builds version `1.2.3` twice — the second time in a process of its own, `node scripts/page.ts`, as `release-files` calls it — and expects the same bytes; `scripts/archive.test.ts` holds the repeat of the synthetic samples. The generator of a module's eval set is a second file of the same make: `scripts/generator.ts` builds it with the same Vite, and `scripts/generator.test.ts` holds its repeat. Repeatability on another machine is checked by comparing the released file with a rebuild. The emulators of a pull request build the same page from the same tree as version `0.0.0`, so they have checked the code that comes out: the version string and the script's hash in the policy differ.
- **The paragraph.** The shared `release.yml` writes the description itself, `gh release create … --generate-notes`, and takes no text of ours. The description of an immutable release can be changed: "Only the assets and tag are locked. You can still edit the title and release notes of a published immutable release" (GitHub Docs, "Immutable releases"; sources 7.6). The job `notes` runs after the shared one, with `contents: write`, however the shared one ended, if it ran: a release that came out while the npm step after it failed gets the paragraph too.
  - It finds the commit's release by `target_commitish` among all the pages of the list — the shared one creates the release with `--target` on the SHA —, and if there is no release, it writes nothing.
  - The paragraph with the release's tag goes first, between two HTML comment markers, `gh release edit --notes-file`. It removes the earlier paragraph between the markers, and the `\r` of an edit on the site does not break the markers: a rerun by the button, a new wording and a manual edit of the description leave one paragraph, and it does not touch a description that would not change.
  - On a pull request it takes the newest release and prints the description it would write, changing nothing: the script runs on every pull request, not only on `main`.

- **The documents.** What a release file of the page is and how it is verified is in [docs/README.md](README.md), among the release files, not in README.md.
- **The check of the released file** is the repeat of the bytes and the trial of the release on a pull request, which runs `release-files` and checks the signatures.

— *Why:* whoever downloads the page shows GitHub their IP address, and the page can say so only after the download: so the words stand where the file is downloaded. A job of our own writes the paragraph by itself on every release and does not wait for `.github`. The repeat of the bytes carries the check by the emulators of a pull request over to the released file with no new mode in the workflow and the drivers.

— *Rejected:*
- **an input for a text of our own in the shared `release.yml`** — a row for `.github` and waiting for its release for the sake of what only `canvas` needs;
- **the paragraph only in the repository's documents and on the page** — neither README.md nor [docs/README.md](README.md) is visible from the release's page;
- **the emulators on the release file** — the repeat of the bytes makes this superfluous, and an input `release` in `page.yml` and the drivers is new code;
- **the release after "Samples page"** — the release would wait for the iPad, which does not run on a pull request, and no measurement is written on one. Android holds every pull request with the page.

— *Revisit:* if the shared `release.yml` gives an input for a text of our own — remove the job `notes`; if the page moves to hosting (Т-17) — what the paragraph says about the IP address; if Vite stops giving the same bytes — the test holds the repeat.

— *Consequence:* `justfile`, `.github/workflows/release.yml`, `scripts/page.test.ts`, `scripts/archive.test.ts`; [architecture.md](architecture.md) — publication and release; [docs/README.md](README.md).

## The test part of the legal texts

**R67. The samples page's closed purposes are tried on a part of the legal texts for tests alone, `page/sets/test/`, in the layout of `spec`'s part `legal`, with its sets `test-measure`, `test-eval-set` and `test-child-sample` in force.** The flag `--texts <folder>` of the builder takes it only into a page of version `0.0.0`, which no release has, and no path of a release holds it.
- The builder looks in it for sets with the prefix `test-`, and reads it with the same reader, by the schema of the release's file.
- Its texts are in English, with headings, a list and a table, so that the notice's display is tried too; each says that it is a test set, not for samples. A stub of the privacy policy stands beside them, which the part's rules want.
- The page's tests build both pages, and the emulators go through the child's session on the test one. A sample it saves names a version of the test part.

— *Why:* a purpose opens by a set in force, and a set that the author has not approved is in force nowhere: without a part of its own the steps of a closed purpose would be tried only once volunteers have them. The prefix and the version `0.0.0` tell a sample of a trial from a real one, whoever got the page.

— *Rejected:*
- **the drafts of the real part in the test build, as if they were in force** — the devices would show real texts, but a draft is shown to nobody, and a sample would name a version that looks like a real one;
- **a second reader, or a set written in the page's code** — the reader and the display are what the trial is for.

— *Revisit:* when the version of the part `legal` changes — the test part moves to its layout.

— *Consequence:* `page/sets/test/`, `scripts/page.ts`, `scripts/legal.ts`, `scripts/page.test.ts`, `emulators/builds.sh`; [architecture.md](architecture.md) — the samples page's steps.

## The generator of a module's eval set as a release file

**R68. Every release of `canvas` carries the generator of a module's eval set as one file `synthetic-module_v<X.Y.Z>.mjs` — an ES module for Node 24 with no npm packages beside it, signed by the shared `release.yml` and in `SHA256SUMS`. `node <file> --module <package> <tag> <folder> <task>:<seed>...` writes the samples of a module's eval set, `node <file> --digest <package> <task>...` gives the digest of each task's open view, and `modules` checks the file with `release-verify` and holds it by tag and digest. The same file, built as version 0.0.0, is run by `just synthetic-module` and `ci-licenses`.**
- **The code.** The module mode is a module of its own, `scripts/synthetic-module.ts`, without `import.meta.main`: `moduleMain` returns the exit code — 0, 1 on a refusal, 2 on a call not in form —, and the file's entry point, `scripts/synthetic-module.main.ts`, calls it on the first argument `--module`. `scripts/synthetic.ts` holds the synthetic set alone, which `tsc` builds into `build/`. The file writes the usage line with its own name.
- **The second mode** — `--digest <package> <task>...`: a line per task, its ID and the digest of its open view separated by a tab, in the call's order — by the same projection as the reference to a task in a sample, without a second walk (`moduleDigests` in `scripts/synthetic-module.ts`). A task that is not in the package and a template are all named at once after the lines of the other tasks, and the code is 1: the CI of `modules` takes the lines of the others even then; a call without a package or tasks is code 2 and the usage line of both modes. The release's tag does not change the digest, and the call does not take it. By this command the CI of `modules` compares people's samples with the commit's package: the runner rejects a sample whose task is not the one it names.
- **The build** — `node scripts/generator.ts <folder> <version>`: an SSR build of the Vite that builds the page — all packages inside (`ssr.noExternal`), the modules `node:*` outside, the target the Node of the Dockerfile, the format `es`, without minification and into one module. The file opens with a comment `/*! … */`: what it is, Node 24, the call, the check by `release-verify`, the `LICENSE` of `canvas` — its `NOTICE` speaks of icons, which the file does not carry —, and the license notice of each package — `@altnovatrail/contracts`, `@bufbuild/protobuf`, `rbush` and `quickselect`; a comment's end inside the notices is broken up. A package with a license off the list stops the build: the page and the generator take the helpers of the notices from the shared `scripts/notices.ts`.
- **Repeatability and equality.** Two builds of one tree give the same bytes, and the file on the specimen package with the calls of `ci-licenses` writes the same files and lines as `writeModuleSamples`; `scripts/generator.test.ts` holds this, and it also runs the file from a folder without `node_modules`.
- **The release's paths** — `scripts/synthetic-module.ts`, `scripts/synthetic-module.main.ts`, `scripts/generator.ts`, `scripts/notices.ts` and `tsconfig.node.json`: Vite takes the transform options of the files of `scripts/` from it — an edit of `useDefineForClassFields` there changes the bytes of a class in `scripts/`.
- **The description and the commands** are in [docs/README.md](README.md), beside the release files: Node 24 with no package beside it, the arguments of `just synthetic-module`, the modes `--module` and `--digest` with its exit codes, the comment with the license notices, no minifying.

— *Why:* a release file enters the CI of `modules` only once `release-verify` has accepted it, as the shared rules require, and a clone of `canvas` built by `npm ci` and `tsc` is code with no check of a signature. One file for `just synthetic-module` and for `modules` makes "byte for byte" true by construction: `ci-licenses` tries the very form that comes out.

— *Rejected:*
- **esbuild** — a new dependency for what Vite, the first code's builder and the page's, already does;
- **a clone of `canvas` at the tag in the CI of `modules`** — code with no signature and a build by `npm ci` and `tsc` in another repository's CI;
- **`.js`** — with no `package.json` beside it Node recognizes an ES module by its syntax, and beside a `package.json` without `"type": "module"` it does not;
- **minified code, as the page's** — a reader of `modules` could not read what goes into its CI, and the size of a CLI affects nothing;
- **the synthetic set in the file too** — it reads the repository's `tasks/`, and the set comes out as an archive anyway;
- **a second path by `tsc` beside the file** — two codes of one generator, and only a test would hold them equal.

— *Revisit:* when `spec` raises Node in the devcontainer — the build's target and the header; if Vite stops giving the same bytes — the test holds the repeat.

— *Consequence:* `scripts/synthetic-module.ts`, `scripts/synthetic-module.main.ts`, `scripts/generator.ts`, `scripts/notices.ts`, `justfile`, `.github/workflows/release.yml`; [architecture.md](architecture.md) — publication and release, the sample file; [docs/README.md](README.md).

## The page's text sets from a release of `spec`

**R69. The samples page's text sets come from the file of a `spec` release, the part `legal`: a copy `tasks/spec-<tag>/legal-<version>.tar.gz` of the same tag as the submodule `spec/` and the package `@altnovatrail/spec`, which `ci-licenses` checks by the recipe `release-verify` and the builder holds by its sum. The build reads the part on the day of its build, a day in UTC, by the rules of the part's README, and each purpose has its own current set: the measurement's is `measure`, the eval set's is `eval-set`, the child sample session's is `child-sample`. A purpose opens with a set whose day has come, never ahead; a purpose with no current set is closed, the measurement too, each with a reason of its own. A sample's `text_set_version` is the set's ID and number joined by a hyphen, `measure-1`.**
- **The copy and the signature.** `release-verify spec <tag> <file>` recognizes a file of `spec` by its name and checks it against `git archive` of the folder `legal/` at the tag. So the copy lies in the folder of its tag, with its bundle of Sigstore beside it. The tag, the name and the sum are held by `LEGAL_FILE` in `scripts/legal.ts`, and a test checks the tag against `spec_tag` in the `justfile` and against the version of `@altnovatrail/spec`: a move to a new tag of `spec` raises them together with the file, a new archive of the same content too, for its sum is another.
- **The reader** is `scripts/legal.ts`, only in the builder and the tests: the part's schema through ajv, YAML 1.2 with no repeated keys and no anchors, and Markdown through mdast with GitHub's extensions, by the same packages as `spec/tools`. It unpacks exactly the bytes checked against the sum, takes the passport's schema from the same archive, then goes through the part's rules in order, the translations as well, and gives the current version of each text and set and the next one. The code of `canvas` and its tests do not read `spec/`, so the reader is its own, and a test runs every reading vector of the same archive through it, each on its day. The rule that a text in force never changes is `spec`'s own history, which `spec`'s CI held before it signed the part. A part the reader rejects stops the build.
- **The day.** The builder's day is today in UTC, or the day of `SOURCE_DATE_EPOCH`, the convention of reproducible builds: a rebuild of a release's tree on a later day, after a set's day has come, repeats the release's bytes with it. `release-files` sets nothing.
- **A set comes into force in `spec`:** a move to a new tag opens its purpose with no change of code. Which sets of the copy are current, `scripts/legal.test.ts` holds.

— *Why:* the legal texts are a normative part of `spec`, each version a file of its own forever, and a sample names the version of its set. The copy lies in the tree, as the open views of modules do: a pull request checks the same build that will come out, and the build needs no network. Each purpose has its own set, because the adults' and the child's consents are approved separately. The part is read on a day because a set applies from the day it was approved, and no screen shows it ahead.

— *Rejected:*
- **downloading the file in CI** — a second path beside the copy, and a pull request would check a build other than the one that will come out;
- **a reader without the schema and the rules**, trusting the signature, — the part's README says not to accept a part that even one step rejects;
- **the reader's code from `spec/tools`** — the release's build runs without the submodule;
- **reading the part on the tag's day, or on the commit's** — a set whose day comes after the tag would never open, and the builder builds from the tree alone, with no `git`;
- **a draft of our own while a purpose has no set in force** — it would open samples without a consent text.

— *Revisit:* when the version of the part `legal` changes — the file's name, the layout and the reader's types.

— *Consequence:* `scripts/legal.ts`, `scripts/page.ts`, `page/sets.ts`, `page/steps.ts`, `justfile`, `tasks/`; [architecture.md](architecture.md) — the samples page's steps, publication and release.

## axe-core in the tests

**R70. In the tests, axe-core checks the shadow tree of `<novatrail-canvas>` — by the rules of WCAG 2.2 level AA, with the root at the element itself, on every kind of canvas the tests name, in Chromium, WebKit and Firefox, and in forced colors in Chromium and Firefox. A test fails on every violation and on an "incomplete" that is not in the kind's named list; a `color-contrast` between two colours of the system's palette is the user's, not the element's, and does not fail it. The samples page goes through the same axe whole. axe-core is under MPL-2.0, a named exception of the license check, as `lightningcss` is.**
- **Why its own.** `app`'s CI does not check the subtree of the canvas element, by `app`'s own decision on its accessibility checks, so `canvas`'s CI holds it: "its own axe-core in CI" is what `spec`'s decision on one accessibility standard for the UI packages tells `canvas` to do.
- **The rules** are the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`: by the tag `wcag22aa` axe marks only what is new in 2.2, so all five are needed. The rule `target-size` measures 2.5.8, "at least 24 by 24 CSS pixels", and `spec`'s standard requires 2.5.5 too, 44 × 44: the test of the sheet's toolbar holds that measure. What axe does not measure at all — the keyboard inside the sheet, zoom, the layout in a low window — the element's own tests do.
- **How.** `axe-core` right in the tests of Vitest browser: a test runs inside the page, and `axe.run(element)` goes through the open shadow root. The helper `axeOf` and the kinds of canvas, `KINDS` — sheets, a task from paper and a task of a module in their states, marks, worked examples with their parts open — are in `src/element/axe.fixture.ts`, which `src/element/a11y.test.ts` in the project `browser`, at both densities and in all three engines, and `src/element/forced-colors.test.ts`, in Chromium and Firefox, take. The tags are in `src/element/wcag.fixture.ts`, with no DOM: both the element's tests and the page's test take them. The helper's error names the rule, the node and `failureSummary`; a test also holds that the helper fails on a button without a name put into the shadow root.
- **"Incomplete".** What axe cannot determine it leaves "incomplete", not as a violation. A kind names its "incomplete" ones, so that a new one does not pass silently.
- **The system's palette in forced colours.** In Firefox's forced colours `Highlight` on `HighlightText` is 2.94:1, which `color-contrast` finds on the row's selected tool: `axeOf` takes the pairs of the system's palette that the test reads from the engine, and drops a `color-contrast` whose two colours are such a pair — they are the user's palette, not the element's colours (measurements 1.5). A pair is taken only when both colours are opaque: Chromium's `Highlight` is translucent, which axe blends with what lies under it, so there it takes none.
- **The samples page.** `scripts/page.test.ts` puts `axe.source` into the page through `page.evaluate` — the page's policy does not let in a script it did not bring —, and goes through the start of both builds, the notice of each open purpose, the writing, the markup form and "Open a sample" with each file of the examples; a button without a name put into the page gives `button-name`.
- **The license.** axe-core is under MPL-2.0, approved by OSI, with no dependencies, only in the tests: it puts nothing of its own into the package or the page, and NovaTrail does not distribute it. So it is a named exception in `licenses.json`.

— *Why:* a named "incomplete" neither fails every run nor lets a new one pass unseen. `axe-core` runs right in the tests because they run inside the page, beside the element. The samples page is what volunteers get, and no other check looks at it.

— *Rejected:*
- **`@axe-core/playwright`** — it needs Playwright's `Page` object, and a test of Vitest browser runs inside the page; one more package under MPL-2.0 for what `axe.run` does itself;
- **exceptions of rules for known violations** — a violation is fixed when it appears, or declared as a nonconformance;
- **only the tag `wcag22aa`** — it carries only what is new in 2.2.

— *Revisit:* when axe learns to determine the background under the input layer — a kind's named "incomplete" goes; when the row, the sheet or zoom change — their kinds in `KINDS`; with a new version of axe — the list of "incomplete" and the rules.

— *Consequence:* `src/element/axe.fixture.ts`, `src/element/wcag.fixture.ts`, `src/element/a11y.test.ts`, `src/element/forced-colors.test.ts`, `scripts/page.test.ts`, `licenses.json`; [architecture.md](architecture.md) — the tests, accessibility.

## Modules' tasks on the samples page

**R71. The samples page's build carries modules' tasks — a copy of what `module-kit` at `module_kit_tag` writes by its command `open` about the release `page_modules_tag` of `modules` with the templates' seeds `open_seeds`. The measurement, the child sample session and the synthetic samples take the tasks of `novatrail/check-board`, `MEASURED_MODULE`, and an eval set those of every module. The copy lies in `tasks/modules-<tag>/`, and `ci-licenses` writes the output anew from the files that `release-verify` accepted and checks it against the copy byte for byte. The page takes sheets with one answer place `anywhere`, with the media of their statements and the module manifest, and leaves to `app` the choice that is marked by a tap. A sample's reference names the release that issued the package, the module, its version and the package digest, the task, for an instance its seed, and the digest of the open view that `module-kit` gives.**

- **Why a copy, and not `module-kit` in the build.** The release's build runs with no network, no token and no `spec/`. So the build takes a file of the tree, and `ci-licenses` has the network and `spec/`. The recipe `just modules-open`:
  - downloads the `module-kit` binary for its machine, `linux_amd64` or `linux_arm64`, and the archives of the packages that `module-kit open` will take from the copy's index — for each module the newest version of the format `module-kit` at `module_kit_tag` reads, `MODULE_FORMAT`, that the index has not withdrawn (`scripts/modules.ts packages`). The archive is named by the package digest, in the release of its entry;
  - has `release-verify` accept the binary, the copy's index and each archive, unpacks the packages and runs `module-kit open` with `--index` and `--latest` — the copy's index, the newest on the day of the copy —, and with the seeds from `justfile`;
  - checks the output against the copy (`check`, in `ci-licenses`) or writes the copy anew (`copy`, on a move to another release or to other seeds).
- **The versions.** The tags are the `justfile`'s, and `MODULES_FILE` holds the same: a move to another release of `modules` or `module-kit`, or to other seeds, runs `just modules-open copy` and raises them together.
- **What is in the copy.** The release's `module-index.json` with its signature, `open-views.json` as it is, and for each module `modules/<ID>/<version>/` — `LICENSE`, `NOTICE` if there is one, and only those files of `media/` that the statements of the tasks the page takes name, — without the media of lessons and solutions, which are most of a package. `MODULES_FILE` in `src/eval/tasks.ts` holds the tag, the seeds and the sum of `open-views.json`, and a test holds their agreement with `justfile`.
- **What the page takes.** `marksUp` in `scripts/open-views.ts` is one for the build and for the selection of the copy's media: a sheet with one place `anywhere` — among them a choice written by hand too, the check `choice` with the place `anywhere`, by the module format. Tapped choice (`binding: choice`) is shown and marked by `app`, and the element skips it, so the page does not take it and it does not stop the build. A module of no task the page takes, as one of tapped choices alone, the page does not carry; how many views of the copy it takes, `scripts/page.test.ts` and `emulators/watch.ts` hold.
- **What the build checks.** `openViewsOf` reads `open-views.json` of the format `module-kit-open-views` version 0 and of a version of the module format the samples read, `RELEASE_FORMATS`: each view is only the fields of the open view, and its `canonicalText` gives the very digest that `module-kit` wrote, otherwise `TypeError`. So the sample's digest is the one that the `just eval-match` of `modules` checks it against. A picture is PNG or WebP, otherwise the build stops.
- **The sample's reference.** The source `modules` is `tag`, `module`, `version`, `package_digest`. By the contract `tag` is "the release of `modules` whose index holds the package", and this is the entry's `release` — the release that issued the package, which may be older than the copy's. The tag does not change when `canvas` moves to a new release of `modules` with the same package. `task` is the task's ID, for an instance the template's ID, and `seed` is its seed in decimal digits.
- **The page.** The module manifest gives the element the digit height, and the media are a `Blob` from the build's data by the statement's reference. The license notices of the file name each module: Apache-2.0, `LICENSE` — the same text as `canvas`'s, otherwise its own —, and its `NOTICE`, if it has one. 
- **The measurement is on `check-board`.** Its tasks came from the bank `tutor` measures by, their open views the same, digest for digest, and they show several forms of a solution — an equation, a chain, a word problem —, on a sheet with one answer and no picture. A sample names the module as its source; samples of earlier builds name `tutor`'s file, and the page opens those too.

— *Why:* the eval sets of modules want people's samples above all of templates and of choices by hand, which the generator of synthetic samples does not draw. A copy, not a download: the release's build has no network, and a pull request checks the very build that will come out. One source of tasks for every purpose is one file to verify, one reader of it and one kind of reference, and a module's tasks are renewed with the module, where a file of another repository's bank stood still.

— *Rejected:*
- **`module-kit` in the build** — the release's build has no network, so the binary and the packages would have to be put in the tree;
- **a copy of the packages' archives with a choice of a template's instance of our own** — the choice of an instance by seed is the format's generator, the code of `module-kit`, and the packages' media would be in the tree;
- **a copy of the whole output of `open`** — most of it media of lessons and solutions that the page does not show;
- **the measurement on `tutor`'s file of open views** — a second source with a reader of its own;
- **the measurement on the tasks of every module** — a volunteer would choose among hundreds, most of them with a picture to answer by one number, and the samples of one task would be few;
- **`--latest` from the newest release of `modules` on every run** — the copy would stop matching with no change in the tree; a new release comes by a change of the copy of its own;
- **seeds for each template as a list of its own** — `module-kit open` takes one shared list.

— *Revisit:* when `modules` issues new versions of modules or withdraws one — the copy anew, `just modules-open copy`, with the tag and the sum; when `module-kit` comes out with a new projection or output format — the same; when the measurement asks for tasks with a picture or of a school subject other than arithmetic — another `MEASURED_MODULE`, or a list of them.

— *Consequence:* `justfile`, `scripts/modules.ts`, `scripts/open-views.ts`, `scripts/page.ts`, `src/eval/tasks.ts`, `page/main.ts`, `emulators/watch.ts`, `tasks/modules-<tag>/`; [architecture.md](architecture.md) — the sample file, the samples page's steps.

## The notice on the page

**R72. The samples page shows a purpose's notice as its gist in the page's language, from the passport of the part `legal`, and below it the full English text, which is the one in force, and says so. It builds the text from blocks, as text, with no HTML. A translation of a legal text the page does not show.**
- **The blocks.** The builder turns the notice's Markdown into headings, paragraphs, lists with the number of the first item, tables, quotes, code and the thematic break, and within a line bold, italics, code and the line break; the page builds elements from them (`page/notice.ts`), so its policy needs nothing. A node of another kind stops the build.
- **The Markdown** is read as the part's README says a text is written, CommonMark with GitHub's tables and nothing more of GFM: `~30 days~` and `[ ]` stay text. The part's rule on a text's Markdown reads the same text with all of GFM, so that a bare address is a link and is rejected.
- **The headings** stand below the notice's own: the first level is the fourth, and those deeper than the third merge into the sixth, the last HTML has. The English text carries `lang="en"`.

— *Why:* the English text is in force, and a consent says what is mandatory in the reader's language too: the gist is approved with the text and given in every language of the interface. A translation has no force, and a page of two full texts would leave the reader to guess which binds.

— *Rejected:*
- **the text's translation beside or instead of the English** — it has no force, and the gist already stands in the reader's language;
- **HTML from Markdown in the builder** — it would have to be inserted as HTML, and blocks keep text as text;
- **display with all of GFM** — it would strike through `~30 days, ~90 days~` and make `[ ]` a task checkbox.

— *Consequence:* `scripts/legal.ts`, `page/sets.ts`, `page/notice.ts`, `page/main.ts`; [architecture.md](architecture.md) — the samples page's steps.

## The sheet past the page

**R73. The sheet goes past the page, and the page's zoom scales it from half its fit to twice it. The task's page, 1000 × 1400 units, stands at the sheet's left, fitted to the width of its area up to a CSS px a unit, times the zoom; the sheet goes on to the right as far as the page, the ink and the tracing paper go and one view more, and down as far and two views more, within the reach of 10000 × 14000 units. Zoom in and Zoom out on the bar step the zoom by quarters, and a pinch of two fingers sets it between. The container scrolls the sheet across as well as down; the statement and a demo's parts keep the page's fit at its left.**
- **The scale** `k = min(A / 1000, 1) × z`, A the container's width in CSS px and z the page's zoom: at 100 % the page fits the width, and on a wide screen it is 1000 CSS px, a pixel a unit as on the picture (`fitScale` and `K_MAX` in `src/core/screen.ts`). Nothing else changes `k` but the width.
- **The zoom** (`PageZoom` in `src/core/zoom.ts`, `PAGE_ZOOM` in `src/element/session.ts`): one for every sheet of the page, from 100 % when the page is loaded, till it is loaded again, in memory alone, as the pen mode is; a new element takes it. From 50 % to 200 %: Zoom in and Zoom out, after a line below Clear, go to the next quarter up or down — 50, 75, … 200 % —, each `aria-disabled` at its end, and do nothing while a pointer writes or erases on a sheet of the page. Two fingers whose span has changed by more than the slop pinch (`Hands` in `src/core/hands.ts`): the zoom goes by the span's ratio from there, read once both fingers have moved, or one twice while the other stands, since a browser tells their moves one by one. A press keeps the point of the sheet in the middle of the part in sight where it was on the screen, and a pinch the point under the fingers' middle (`#zoomed`); the next press keeps the same point while nothing has scrolled or moved the container since (`#held`), so that a zoom out at the sheet's edge, where the scroll stops short, and back in comes back where it was. A worked example's sheet is its page at the fit, whatever the zoom: it has no bar. The consumer reads the zoom and sets it by the element's property `zoom`, within the same bounds and not while a pointer writes: `app` draws the sheet back while its tutor's window lies over a part of it, and gives the learner's zoom back after, unless it reads another there than it set. No event tells of a change: the one consumer that sets a zoom asks as it takes it back.
- **The extent** (`extentOf` in `src/core/sheet.ts`, `#reach` in `src/element/index.ts`): right and bottom are the furthest of the page, the strokes of the sheet and the tracing paper's rectangle where it lies (its own strokes count with it), plus one view of the window in units across and two down, at the window's own fit, `innerWidth / fitScale(innerWidth)` across and twice `innerHeight / fitScale(innerWidth)` down, divided by the zoom's quarter below it while the zoom is under 100 %, so that a pinch lays the sheet out anew only as it crosses a quarter — the window, not the container, for a container as tall as its content would grow the sheet by itself, and a room that the container's size set would change inside the observer's report, which the browser tells the window as a loop —, each rounded up and kept within `REACH`. A stroke, an undo, a clearing, a new history, the tracing paper moved or given, a zoom and a resize of the window lay the sheet out anew when the extent or the zoom changes (`#regrow`), and the sheet takes its size from the stylesheet, by the zoom and the extent's ratio to the page (`--zoom`, `--across`, `aspect-ratio`), so that a resize of the container sizes it with no script; there is always somewhere to move it to and write, and an undo or a clearing takes the room back. A worked example's sheet is its page alone: the learner does not write on it.
- **The layout.** The column is as wide as the extent times `k`, the sheet's box in its proportions; the stage, the visible part on both axes, is no larger than the container, and the canvas's buffer does not grow with the extent or the zoom. The container scrolls both ways, `overflow: auto`, with no scrollbars, `scrollbar-width: none` — they took a strip of the sheet at its right and bottom, and it is moved as "Moving it" below says —, and runs left to right whatever the page's direction: the column is the page's fit times `--zoom` and `--across`, the extent's width over the page's; the statement and a demo's parts are as wide as the page's fit, stick to the container's left, and keep the element's own direction, as its style computes it — by `dir` or by `direction`. The grid rules the whole extent and is drawn anew when the extent or the grid changes: squares and lines by their path (`gridPath`), dots by the tiles of a pattern over the rectangle of their rulings (`dotsTiling`). A dot is 3 CSS px across at the fit and above it — 2 on a sheet narrower than 600 CSS px, a phone's —, and smaller by the zoom below it: a sheet zoomed out is no field of dots. The anchor is the top left corner of the visible part: a new width keeps it where it was on the sheet, unless the sheet's top, or its left, is in sight.
- **The padding** `--novatrail-canvas-pad-top` and `--novatrail-canvas-pad-bottom`, which the consumer sets when its own bars float over the element's top and bottom (the mockup's glass bars): the column takes them as its padding, so the statement starts below the first and the sheet scrolls up past the second, and the bar's band ends above the second. The padding is the sheet's paper, not the page's background: its grid goes on above the sheet, where no statement stands, and below it, a ruling on each step as the sheet's own, the one on the sheet's edge too (`gridBand`), for under floating bars a white strip cut the sheet off. Both are 0 by default, and with 0 no band shows. Any CSS length goes, `5rem` as well as `80px`: a popover of the bar ends above the second by the column's padding as laid out, in pixels, never by the property's own words.
- **Moving it:** the hand, two fingers, one finger in pen mode, the wheel, the trackpad and the keys of the scroll container's region, across too once the sheet is wider than the container. What a drag scrolls on each axis its first step along that axis chooses — the container, the nearest ancestor that can, the page —, and a gesture of the fingers that at the slop has gone twice as far along one axis as the other goes along it alone to its end, `RAIL` in `src/core/hands.ts`.
- **What stays the page:** the task's zones and a worked example's areas lie on it; the work for checking is the crop of the strokes wherever they lie, and `exportPicture()` is the page with the ink past it, but not the room of the views: neither depends on the zoom.
- **WCAG.** 1.4.10: the sheet scrolls in two directions, which a two-dimensional layout is allowed. 1.4.4: Zoom in takes the page to twice its fit, by the technique G178 (sources 9.18), and the browser's zoom enlarges and reflows the statement, a demo's parts and the labels. 2.5.1: the pinch is not the only way, the bar's buttons are single presses.
- **The tests** are `src/element/wide.test.ts` and `src/element/zoom.test.ts`: the extent past the ink and back, a history far past the page, the statement's width and direction, the anchor, a stroke and the eraser past the page, the region across without a height, one view of every layer, the grid over the extent, a worked example's page alone, and the hand; the zoom's sizes and ends, its steps from the keyboard, the middle in sight that stays, and the way back from the edge, a stroke and the work at any zoom, the page's zoom on every sheet, the grid's dots, and the pinch. The extent's arithmetic is `src/core/sheet.test.ts`, the zoom's `src/core/zoom.test.ts`, the rail and the pinch `src/core/hands.test.ts`, `vx` `src/core/screen.test.ts`.

— *Why:* the drawing area fills what is in sight, as in Apple's Notes and by the interface mockup, with the page at the left and the sheet growing right. The zoom, from half the fit to twice it and with a pinch, is there because on a tablet the print and the ink were too small to read, and a whole task could not be seen at once; the dots grow smaller below the fit, or a sheet zoomed out is a field of dots. A sheet that grows with the ink gives room wherever the learner writes, and the hand moves it with any pointer. The page stays 1000 × 1400 units: the zones, the lines, the crop's rule and the samples count in them. The reach bounds a history's numbers and the rules' whole numbers; ten pages each way is more than a task needs. The zoom is the page's, as the pen mode is, so that a learner who needs it asks once.

— *Rejected:*
- **no zoom of any kind** — a learner who sees the print too small has nothing to press;
- **a zoom of the sheet alone, its own for each element** — the next task is a new element, and a learner who needs it larger would ask again at each;
- **a zoom stored with the profile** — a state of the interface, not data, as the pen mode; nothing is stored or sent;
- **a sheet of a fixed width of three screens**, as the mockup draws it — the mockup's `SW = 3W` is a drawing convenience: a fixed width runs out where the learner writes, and a wide empty sheet scrolls for nothing;
- **centring the page on a wide screen** — the sheet grows to the right, and a page in its middle would leave room at its left that nothing fills;
- **a sheet without a bound** — a history with points of any size would reach the rules' whole numbers and the stage's arithmetic;
- **the span read at each finger's move** — a browser tells the two fingers' moves one by one, and the span between one moved and one not yet makes a scroll of two fingers a pinch;
- **a drawing surface as large as the sheet** — at ten pages it would be many times the container; the stage stays the visible part.

— *Revisit:* the room of the views, the reach, the rail and the pinch on devices (Д7 in [run/DEBT.md](../run/DEBT.md)).

— *Consequence:* [architecture.md](architecture.md) — the drawing engine and the layers, the sheet's logical coordinates, docking with the app, accessibility; `src/core/sheet.ts`, `src/core/screen.ts`, `src/core/zoom.ts`, `src/core/hands.ts`, `src/core/grid.ts`, `src/element/session.ts`, `src/element/index.ts`, `src/element/wide.test.ts`, `src/element/zoom.test.ts`.

## Declared nonconformances

**R74. What the element does not yet meet of `spec`'s standard of UI packages is named in [architecture.md](architecture.md), on accessibility — the criterion, what stands instead and when it goes —, and `app` takes it onto its page on accessibility. Three are declared: 2.5.7 — the sheet, the tracing paper and what Select took are moved with a single pointer by dragging alone —; 2.5.5 and 2.5.8 — the options of a task of a module grow small with the tracing paper they stand on —; 3.1.2 — the name of the sheet's region in an element without an attribute `lang`. The answer in handwriting `app` declares (О-25).**
- **2.5.7 Dragging Movements.** The sheet is moved with a single pointer by dragging alone: the hand under any pointer, one finger in pen mode, two fingers always; the tracing paper of a task from paper by dragging its grip, and the strokes Select took by dragging inside their box. The sheet's scrolling is the element's own, which Understanding 2.5.7 counts, and the keyboard is no substitute (sources 9.10). Instead: the wheel, the trackpad and the keys of the scroll container's region, the arrow keys on the grip, Copy and Delete beside the box, and in an element without a height the page's own scrolling down, which 2.5.7 does not count. No term: a single-pointer way without dragging comes back only by a change of `spec`'s standard, which took away the buttons that scrolled.
- **2.5.5 and 2.5.8, the options' targets.** An option is 44 × 44 CSS px at least on the paper as it came, and less as the paper is shown smaller after — under 24 at about half that size. Instead: the paper's Larger and Fit and the bar's Zoom in make them larger, and the keyboard reaches each, whatever its size. No term: their size is the statement's, by the interface mockup.
- **3.1.2 Language of Parts, the region's name.** The region's name is a label, and the scroll container holds the statement, the parts and the sheet in one column:
  - with an attribute `lang` the table of labels does not know — the RFC 4647 lookup finds nothing, as for `de`, `fr-CA` or an empty attribute, not for `ru-RU` or `en-GB` —, the container takes the labels' `lang`, English, and the column, its only node, the attribute's: the name is voiced in its own language, and the rest in the element's;
  - with an attribute the table knows, both take it: Firefox gives a shadow tree no language of its host, and WebKit takes no new one into it, though HTML has a node whose parent is a shadow root take its host's (measurements 1.5);
  - without the attribute neither has a `lang`, and the English name is voiced in the page's language, which the element inherits: the container cannot be given `lang="en"`, which would fall on the column too, and the column cannot be given the page's language, which the element does not read. This is the nonconformance. Instead: the English name. No term; `app` never has it — it always sets the attribute, in `en` or `ru`.
  - `#nameRegion` sets both languages with the region's name — on a new value of the attribute, its removal and a change of the canvas kind. The other fallback labels — the bar's buttons, the parts' numbers — carry their own `lang="en"`.
- **Declared by `app`, not by `canvas`:** an answer in handwriting — 2.1.1, 2.5.1 and 2.5.7, until a second way of answering (О-25); a task from paper solved in handwriting — 2.1.1, with no term; submission on Check — 3.3.4, `app`'s button, since `exportWork()` submits nothing.
- **Limits, not nonconformances:** the handwriting of the samples page is the sample itself, the exception of 2.1.1 for a path, and the page is no screen of `app` (sources 9.20).
- **Not checked:** the keyboard in the region in Safari; VoiceOver and TalkBack, Д7; the accessibility trees of WebKit and Firefox, which the tests read only through the DOM and axe.
- **A new nonconformance** that a task or a review finds goes into [architecture.md](architecture.md), on accessibility, and into a row «For spec's registers» for `app`'s page, and one that is gone leaves both the same way.

— *Why:*
- `spec`'s standard of UI packages bids a package declare by itself, and `app` gather what is declared;
- 1.4.4 is met, not declared: Understanding 1.4.4 — "it should still be possible to get 200% text enlargement in some way compared to the default 100% zoom" —, and its technique G178 is controls on the page (sources 9.18). Zoom in takes the page to twice its fit;
- 3.1.2: the path through the column keeps one node with the element's language, and the name is set in the step that sets the languages.

— *Rejected:*
- **a scale of the page beyond the fit by a setting of `app`**, given by a style property — the bar's Zoom in gives it on every sheet, where the learner is;
- **the region's name through `aria-labelledby` on a node with `lang="en"`** — the name the browser computes is a string without a language;
- **`lang` on the container and the column only while the container is a region** — a `lang` without a name falls on nothing, and the role and the language would part where the region comes and goes: on scrolling, focus and `blur`;
- **the column's language read from an ancestor without the attribute** — the element would watch the `lang` of every ancestor and of the document, whose changes give no events, and `app` sets the attribute.

— *Consequence:* [architecture.md](architecture.md) — docking with the app, accessibility; `src/element/index.ts` (`#nameRegion`); `src/element/keyboard.test.ts`, `src/element/a11y.test.ts`, `src/element/labels.test.ts`.

## Tests under load

**R75. A test's time limit is its own: a test or a hook gets a timeout of twenty times its own time on a free runner of CI, rounded up to whole tens of seconds, when this is longer than its project's default limit, and one helper holds the rule, `budget()` in `src/core/budget.fixture.ts`. A test waits for the event it waits for, not for time. An enumeration checks each of its states once and gathers the violations under one `expect`, when these are the same checks for less work.**
- **The projects' default limits** are Vitest's: in Node 5 s per test and 10 s per hook, in the browser 15 and 30 s. So a limit of its own goes to a Node test from 0.3 s — from this time on Vitest writes the test a line in the log —, to a Node hook longer than 0.5 s and to a browser test longer than 0.75 s. The rest stay on the default, with no literal of their own.
- **A test that goes over every example or vector** of a format of `spec` in one body has `EVERY_VECTOR`, a minute, though it takes milliseconds: its time grows with each vector `spec` adds, where nobody touched the test. `scripts/vector-limits.test.ts` holds each such test to a timeout of its own.
- **A test's time** is its line in the log of a green run of "TypeScript / test": coverage is on there, and the browsers of the other projects run beside the project `node`. A hook has no line, and its time is the file's line minus the lines of its tests. A test writes only its time, `{ timeout: budget(1_450) }` as the second argument, and a hook `budget()` as the last one.
- **Its own event, not time:** `pictured` in `src/element/axe.fixture.ts` waits for the media files and their parsing, not for a poll of the number of pictures, and fails at once if the element did not ask for the files; the page's tests wait by Playwright's waits for a node, for visibility and for the form.
- **The probe, storage:** `probe/probe.test.ts` closes the page that wrote and reads the record in a new page of the same file and context, not after a reload: under load the first document after a reload read the storage as empty at times, and there is no event the test would have failed to wait for (measurements 3.2; Д34).
- **The enumeration of the work's steps** in `src/core/work.test.ts`: a step's checks depend only on the steps before it, so each state is checked in the first sequence with that beginning, and the end in all of them. The violations gather as a line with the steps, and the comparison is Node's `isDeepStrictEqual`, stricter than `toEqual`.

— *Why:* a timeout holds against a hang, not against slowness, and the tests' times under a loaded host grow many times. Twenty is the margin that a host loaded several times over its cores needs; a host loaded more than that no limit of a sane length holds (measurements 3.2). A limit of its own for each test, because a shared one would hide a test that slowed down by a mistake. The helper holds the multiplier in one place, and the test keeps what was learned about it — its time.

— *Rejected:*
- **ten times** — a loaded host goes past it in the heavier tests; **thirty times** — the limits reach minutes, and a hung test holds CI that long;
- **a shared `testTimeout`, `hookTimeout` or limit of `expect.poll` in `vitest.config.ts`**, or a project of its own for heavy tests — it would hide a test slowed by a mistake, and for every test at once;
- **`--maxWorkers`** — the host's load does not depend on the number of Vitest's threads;
- **`sequence.groupOrder`, the browsers after Node** — CI is longer, and it does not save from load from outside;
- **`retry`** — hides a race instead of waiting for its event;
- **fewer cases** — the test catches less;
- **waiting before the reload until the record reaches the browser's storage** — under load the reloaded document still read it empty.

— *Consequence:* a new test gets `budget()` with its own time when twenty of its times are longer than the project's limit, and a test whose time on the runner has grown gets a new time; `src/core/budget.fixture.ts`, `scripts/vector-limits.test.ts`, `.claude/rules/ci.md`; [architecture.md](architecture.md) — the tests.

## The settings of Claude Code

**R76. `.claude/settings.json` is the template's keys of `spec` — the hook that keeps one task to one session, the size a session is compacted at, no connector of claude.ai, and the paths of `spec/` whose instructions are not loaded — beside `canvas`'s own `permissions`, the deny rules that keep every agent out of the folder of handmade samples.**
- A move to a tag of `spec` takes a change of the template's keys as it is, into those keys alone.
- The hook runs from the submodule, `spec/tools/session/`, so a change of it comes with the tag.

— *Why:* the rules imported from `spec` say that the hook holds them, and without it their words would be untrue here. The deny rules are `canvas`'s, for no other repository has a folder of real handwriting beside its code.

— *Rejected:*
- **the template's file taken whole** — it does not know the deny rules, and one move would open the samples to every agent;
- **the settings of `canvas` alone** — a rule all repositories share would hold in all but one.

— *Consequence:* `.claude/settings.json`, CLAUDE.md, AGENTS.md.

## The documents and their limits

**R77. The documents are laid out for a session that reads them in parts, as `spec` lays out its own: CLAUDE.md is thin, and the checks of each part are the rules `.claude/rules/<part>.md`; a fact no run checks is a record of `docs/sources.md`, a measurement one of `docs/measurements.md`; the documents of `docs/`, but for the archives `docs/plan/`, are in English. `docs-budgets.json` holds the limits `canvas` sets itself: how large an entry of this log may be, the named entries that may be larger, and that the rules of citations and of comments are checked.**
- A limit in `docs-budgets.json` is what the text needs after it was cut, not what it happened to grow to: an entry or a section over its limit is first shortened, moved to where it belongs or split by topic. A section of [architecture.md](architecture.md) has no exception: it stays under `spec`'s limit.
- A probe or a measurement leaves an entry for `docs/measurements.md`, and the entry keeps what it decided by it.
- An archive is moved word for word and never rewritten, its citations too: what a document has since moved, the archive's reader finds in git.

— *Why:* a session pays for what it reads, and a document read whole for one of its topics is paid for whole. A limit that a check holds is the only one that stays.

— *Rejected:*
- **no limits, by the reader's judgement** — each task adds a little, and none is the one to stop;
- **a limit raised for a text that only grew** — it then holds nothing;
- **the measurements left in the entries** — an entry is read for its decision, and its numbers of a day are wrong the day after.

— *Consequence:* `docs-budgets.json`, CLAUDE.md, `.claude/rules/`, [sources.md](sources.md), [measurements.md](measurements.md).

## The three engines

**R78. The element's tests run in the three engines, Chromium, WebKit and Firefox, from the image of the stage `toolchain`; those that need the DevTools protocol run in Chromium alone. Chromium and Node run with coverage in `ci-test`, WebKit and Firefox without it in `ci-engines`, side by side.**
- **The instances** (`vitest.config.ts`): Chromium at a plain screen's density and once more at the double one, WebKit and Firefox at the plain one; and with forced colours Chromium and Firefox, for WebKit has none to emulate.
- **The protocol.** Playwright opens a session of DevTools in Chromium alone, so `devtools` of `pointer.fixture.ts` marks the tests of real input, of Chromium's own accessibility tree and of emulated media `test.runIf(devtools)`, and a test that also reads the tree reads it `if (devtools)`.
- **What the engines give differently** (measurements 1.5) the element meets where it is the element's: the language of the shadow tree is set on the scroll container and the column too. Where it is the engine's own, the test does: whole pixels of scrolling in WebKit are compared to within a device pixel, a glyph's box and `scrollIntoView` in Firefox to a share of the size, and a pair of the system's palette in forced colours is not the element's contrast.

— *Why:* nobody checks the element on devices by hand, so the engines are the check of what a browser other than Chrome does with it. V8's coverage works in Chromium alone, so the two others run apart, and beside it rather than after it, for the time of a pull request (measurements 3.1 spec).

— *Rejected:*
- **marking what an engine does otherwise `skip`** — some of it was the element's fault, and a skip would have kept it;
- **the double density in WebKit and Firefox too** — it holds the element's arithmetic of device pixels, which Chromium's instance checks, and would double the time of two engines;
- **leaving the files with the protocol out of WebKit and Firefox** — they hold tests that do not need it beside those that do;
- **`userEvent` of Vitest instead of the protocol**, so that the input tests run in all three — it gives no pen's pressure and no touches of several fingers, which the tests of tablet input rest on.

— *Revisit:* if Playwright opens the protocol, or an input of its own with pressure and several touches, in the other engines.

— *Consequence:* `vitest.config.ts`, `justfile`, `.github/workflows/ci.yml`, `src/element/pointer.fixture.ts`, `src/element/axe.fixture.ts`; [architecture.md](architecture.md) — the tests, the recipes and CI.

## The work plan's files

**R79. The work plan has `spec`'s layout: RUN.md holds the rules, in English, and table 1; the epics for later, the questions, the debt and the open tasks outside an epic are files of `run/`, each opening with its rules.** `canvas`'s own rules beside the template's are four:
- two epics may be current at once, when the author runs a second beside the first;
- a deferred task of an epic that comes back to table 1 keeps its number and its body, and the archive a line that says where it went;
- a question for `spec` leaves table 3 once `canvas` stands on the tag that has the answer;
- the measurement of an epic's tokens goes into `docs/measurements.md`.

— *Why:* `spec`'s sessions read the questions of every repository at one path, and its check of the documents reads the tables under their English headings. A table read by `grep` for its rows costs a session a few of them, not the whole.

— *Rejected:*
- **a layout of our own** — no session of `spec` would find the questions;
- **the history of a row in the row** — a row holds what is open, and what was done is the archive's.

— *Consequence:* RUN.md, `run/`, CLAUDE.md.

## The speed of the emulators' iPad jobs

**R80. The emulators' iPad jobs do nothing twice and keep nothing running that they no longer need: the probe's job takes WebDriverAgent's build for testing from the cache of GitHub Actions, its driver reads the tree by its session and names the app in front to WebDriverAgent, the iPad jobs of `emulators.yml` and `page.yml` stop the simulator and the servers before their files are kept, and the samples page's iPad job writes the pages' copies and starts their servers before Simulator boots.**
- **The cache of WebDriverAgent** — `build/wda/Build/Products`: the `.xctestrun` file and the apps it names, all that `xcodebuild -xctestrun … test-without-building` needs, so a hit clones and builds nothing, and `commit.txt`, the commit it was built from. The key is `wda-<commit>-xcode-<build>-<OS>-<architecture>-<sha256 of probe/ipad.sh>`: the commit the script pins, which the step holds to 40 hex digits, the build of the Xcode, `ProductBuildVersion` of its `version.plist`, as `emulators/simulator.sh` reads it, and the script's sha256, which holds how it builds. Not by the build's own sha256: it is not reproducible byte for byte. A build from the cache of another commit, or one that does not answer `/status` within ten minutes by the clock, is stopped, its runner on the simulator terminated, and built anew; its log is kept apart, `wda-cache.txt`, and a warning of GitHub asks for the entry to be deleted — `actions/cache` saves no second entry under a key, so until then every run pays the wait. A build of the run that started, `build/wda-started`, is saved after the probe whatever the probe found. A pull request's entry is its own, and a run by hand on `main` fills the one every pull request reads. A build from the cache is checked against nothing, as the image of the stage is, and so risks little: a cached build that does not start costs a run its time, not its result; one that starts and then fails fails the probe as a fresh build would, and its entry is deleted by hand.
- **The active app** — a read of the tree without a session has WebDriverAgent ask the accessibility service for the active apps, and it is silent for one to three minutes (measurements 3.1). So the driver reads `/session/<id>/source`, which takes the session's app, and sets `defaultActiveApplication` to the app each `open` brings in front, so that a read in the Files app asks that app's state alone ([`FBSession.m`](https://github.com/appium/WebDriverAgent/blob/v16.15.3/WebDriverAgentLib/Routing/FBSession.m), [`FBSessionCommands.m`](https://github.com/appium/WebDriverAgent/blob/v16.15.3/WebDriverAgentLib/Commands/FBSessionCommands.m) and [`FBSettings.m`](https://github.com/appium/WebDriverAgent/blob/v16.15.3/WebDriverAgentLib/Utilities/FBSettings.m) of WebDriverAgent v16.15.3).
- **The stop** — `emulators/stop.sh`, a step with `if: always()` right after the run's own: the servers of `emulators/serve.ts`, `safaridriver`, `xcodebuild` and `xcrun simctl shutdown all`, none of it failing the job. Left running, the simulator and WebDriverAgent's `xcodebuild` kept the runner busy through the upload of the probe's artifact and the runner's cleanup of orphan processes (measurements 3.1).
- **The pages before the boot** — `emulators/page-ipad.sh` writes the copies with the watcher and starts both servers before `emulators/simulator.sh`: after the boot the simulator holds the runner.

— *Why:* a run waits for its longest job, and that was the iPad's: WebDriverAgent built from source each time, minutes of silence at the first read of the tree, and an upload beside a simulator still running (measurements 3.1). What the run proves stays the same.
— *Rejected:*
- **the build for a generic simulator, `generic/platform=iOS Simulator`, before the boot** — it would let the build go beside the boot, but it is untried here, and with the cache a run builds rarely;
- **a run of `emulators.yml` on a push to `main`, to fill the cache** — the probe has answered its question and runs on its own changes and by hand; a run by hand on `main` fills the entry when it is wanted;
- **the stop at the very end of the job** — the upload is what the running simulator slowed, so the stop goes before it.

— *Revisit:* if the hang comes back in a run with the session's tree — the next AX call of WebDriverAgent, by its log.

— *Consequence:* `.github/workflows/emulators.yml`, `.github/workflows/page.yml`, `probe/ipad.sh`, `probe/ipad.ts`, `emulators/stop.sh`, `emulators/page-ipad.sh`; [architecture.md](architecture.md) — the probes and the emulators.

## The stages of the container

**R81. What runs no browser runs in the stage `toolchain-core` — Node, just, Go and buf —, and only what runs one in `toolchain`, which adds the browsers: the release, "TypeScript / lint", "vuln" and "licenses" and the documents' check take the core; the tests, the probe and the emulators the whole.**
- **What the core holds for `canvas`.** `release-files` runs Node, npm, `tsc` and Vite; `ci-lint` Biome, `tsc` and `scripts/icons.ts`; `ci-vuln` `npm audit`; `ci-licenses` `spec`'s recipes, which run Node and `buf`, and the binary of `module-kit` that `modules-open` downloads and checks. None starts a browser.
- **The shared workflows read the stages** in the caller's Dockerfile, with no input: a job takes the core where the Dockerfile has it.
- The stages are those of the template of `spec`: `canvas` adds none of its own.

— *Why:* a release and a check waited for browsers they never start, minutes of a build each time the image was not in the cache (measurements 3.1 spec).

— *Rejected:*
- **an input or a setting of `canvas`'s own for the stage** — the Dockerfile already says it;
- **the page's build or the synthetic samples in `toolchain`** — they need no browser, and the tests that open the page in one are `ci-test`'s.

— *Consequence:* a change of the stages changes the image: until the first push to `main` with the new Dockerfile saves both entries, every pull request builds both; `.devcontainer/Dockerfile`, `.github/workflows/`, `.claude/rules/ci.md`; [architecture.md](architecture.md) — the recipes and CI.

## README.md

**R82. README.md says what the component is and its place in NovaTrail, and nothing that ages: no status, no version, no tag of `spec`, no date, no commands and no sections of installing, building, releases or the license; its badges stay. What it leaves out is in `docs/README.md`: the code by folders, the recipes, the release files.** Its links to `spec` lead to the repository, not to a tag.

— *Why:* a status and a tag in README went stale with each task and each move, and a stale README is the first thing a stranger reads. The tag stands where a session reads it, in the submodule, CLAUDE.md and RUN.md; the license is named by LICENSE, NOTICE and a badge. It is one rule for the README of every NovaTrail repository.

— *Rejected:* **the commands in README, as is usual** — they are for whoever builds the package, and that reader goes to `docs/`.

— *Consequence:* README.md, [docs/README.md](README.md).

## The picture of a work

**R83. The picture of a work is the element's method `exportPicture(): Promise<Blob>` of the agreement's `CanvasElement`: the PNG of the strokes the surface shows, with no condition — the sheet's page and the ink past the page, right and down —, for `StoredWork.picture` of `PutWork`. Each stroke is the outline the screen fills, in its style on white, at a pixel a unit while the picture's rows hold no more bytes than the page's and scaled down past that, and the pixels go through the crop's encoder, grey, 8 bits, when every stroke is black or grey, RGB otherwise: 1,576,640 bytes at most.**
- **What it gives:**
  - always a `Blob` of the type `image/png`, never `null`: an empty sheet and a worked example give the white page, and the picture is the same before the first `exportWork()` and after it. `app` puts the work when it writes it to the device, at each submission and when the attempt closes, and `api` checks the picture's PNG signature alone, by the contracts text `spec/contracts/README.md` on the stored work, so the size changes nothing there;
  - **the extent** (`pictureOf` in `src/core/sheet.ts`, `#inkReach` in `src/element/index.ts`): the page whole, whatever the element's size, scroll and density of the screen, and the ink past it, right and down: the strokes of the sheet and the tracing paper's rectangle where it lies, counted whole with its strokes, `INK_REACH` added to their right and bottom, with no room past the ink, within `REACH`. The room of one view that the sheet adds past the ink is for writing, not the work. A worked example's picture is its page: it has no ink;
  - **the scale:** a pixel a unit while the rows, (width + 1) × height bytes with their filter bytes, hold no more than the page's, `PICTURE_BYTES = (1000 + 1) × 1400`; past that, the scale at which they hold just that, the width and the height rounded down. The size is in the PNG's header, and `app` shows the picture as an image;
  - the strokes as `exportWork()` and `filled` take them at the call, and as the history has them: not the stroke under way, but the strokes under an eraser not yet lifted, which the screen already hides. No template, grid, demo or tutor's marks, no theme and no forced colours: the contract names the strokes alone. On a task from paper, the strokes of both layers, the tracing paper's where it lies, hidden or not, with the crop's picture laid in grey and multiplied, at the picture's scale;
  - each stroke by its path the screen fills, built once (`#finished`): a pen's line widens with its pressure as on the screen, and the picture looks as the sheet does;
  - the pixels: a `<canvas>` of its own, out of the document, filled white, the paths in their styles at the picture's scale, with no theme, read back by `getImageData` — when every stroke is the palette's black or a grey, the red of a pixel its grey; otherwise its three channels, at the scale at which (3 × width + 1) × height holds within `PICTURE_BYTES` —, and `encodePNG` of the crop. The canvas gives its memory back at once, set to 0 × 0: WebKit caps what all canvases hold.
- **Size:** the encoder spends at most 9 bits on a byte of a row and on its filter byte, so rows within `PICTURE_BYTES` with their chunks are 1,576,640 bytes at most, 1.5 MiB of the 4 MiB a stored work holds with its history and contexts, however far the ink goes. Handwriting leaves most rows white, which the encoder takes as repeats. `png.test.ts` holds the bound on noise of the page's size, and `sheet.test.ts` that `pictureOf` keeps the rows within `PICTURE_BYTES` and as large as they can be within it.
- **The agreement:** `CanvasElement` of `@altnovatrail/spec/canvas` names `exportPicture(): Promise<Blob>`, and `interface.check.ts` holds it through `CanvasElement`, as `exportWork()`.
- **Tests:** `src/element/surface.test.ts`, in the three engines — a PNG of 1000 × 1400 by its signature and header on a sheet with ink on the page, before the first submission and after it, the same bytes; undo takes a stroke off it; a worked example's is white; and against the surface's own canvas, every dark pixel of the picture over ink of the screen, and the screen's full ink over ink of the picture. `src/element/wide.test.ts` holds that a stroke past the page is on it, at the size `pictureOf` gives, and `src/core/sheet.test.ts` the arithmetic of `pictureOf`.

— *Why:* whoever draws the sheet and the crop draws the picture too, and they look the same.
- **The screen's outline.** The picture is the work as the learner saw it. An even line is for what a model reads, and the stored work goes to no model: the server keeps its bytes and reads none of them, by the contracts text on the stored work.
- **The ink past the page.** The sheet goes past the page, and the stored work is all that was written: a picture of the page alone would cut off ink to its right and below it, with nothing to tell the learner. Scaling down past the page's bytes keeps the bound of a picture of a fixed size, so the limit of a stored work holds at any reach, and the PNG names its own size.
- **The crop's encoder.** One form of PNG for both pictures of the element, grey and with no ancillary chunk, and a bound under the limit that no browser's encoder gives. The noise some browsers add to what `getImageData` reads, or the white a fingerprinting guard gives, is accepted: nothing outside the tests compares the picture's bytes, and the test engines add none.
- **A pixel a unit:** the ink is 3 px, as on a screen of a pixel a unit. Two pixels a unit would be four times the pixels and a bound of 6.3 MB, over the limit; half a pixel would thin the ink to 1.5 px.
- **A promise**, as `exportWork()` gives: one form for the two methods, and room to draw off the main thread later.

— *Rejected:*
- **`app` drawing it by `replay(history)`** — a second drawing of the same work; **the crop of the last submission** — nothing before the first one;
- **the crop's raster at a pixel a unit** — the same bytes in every engine and in Node, but an even line: the pen's widths would be gone, and the picture would not look as the sheet does;
- **`toBlob` of the canvas** — the browser's encoder, its colour type and size its own, with no bound under the limit;
- **`null` on an empty surface**, as `exportWork()` — the picture has no condition, and `app` puts the work before the first submission too;
- **the template, the grid and the marks on the picture** — the contract names the strokes;
- **the page alone, with a warning on the bar when ink goes past it** — the stored work would be short of what was written;
- **the sheet stopping at the page for a task that is checked** — a learner who runs out of room would lose what the sheet past the page gives;
- **the ink's extent at a pixel a unit, unscaled** — ten pages each way would have no bound under the limit.

— *Consequence:* `src/core/sheet.ts`, `src/core/png.ts`, `src/element/index.ts`, `src/element/interface.check.ts`; [architecture.md](architecture.md) — docking with the app: the methods.

## The tool bar by the interface mockup

**R84. The element's buttons are the interface mockup's vertical bar of glass, drawn by `canvas` with the style properties the consumer sets: 52 CSS px wide, radius 26, 16 px from the element's left edge, in the middle of the part in sight, over the sheet; its buttons icons alone in 44 × 44 targets, each with a tooltip that Escape dismisses; the tool in use filled with the accent. No button scrolls the sheet: the hand moves it with any pointer, in pen mode one finger drags it, two always, and 2.5.7 is a declared nonconformance. A worked example has no bar: its Next and Demo stand in a row of the same glass at the bottom.**
- **The look** is the mockup's, `spec/draft/mockup/` and its README: `.glass` — `rgba(255,255,255,0.76)`, `blur(22px) saturate(180%)` and its shadow —, the paper alone where `backdrop-filter` is not supported; the selected tool the accent at 12 % with the accent's icon, `#0071E3`, whose contrast to its fill holds 1.4.11 for an icon; icons of Material Symbols, Rounded, by `spec`'s table of which icon each button's value shows. A new tool is behaviour, which the mockup's look does not decide.
- **The layout:** the shadow root's `.frame` is a grid of one cell, the rail and the scroll container in it. The rail sticks to the top of what scrolls the element, `--novatrail-canvas-top` below it, as tall as the element's part in sight — the frame, or the scroller's or the window's height below the offset, which the element measures, a percentage and `auto` with it —, less `--novatrail-canvas-pad-bottom`, and as wide as nothing, so that a consumer's `pointer-events: none` stops the bar too; it centres the bar, which takes no room of the layout. A bar taller than the rail less 32 px scrolls inside its glass (1.4.10). At 320 CSS px the page does not scroll sideways.
- **The buttons**, top to bottom: on a task from paper "Hide the task" or "Show the task" and a line; the radio group of the tools — the pen, the eraser where the task allows it, Select and the hand; Undo, Redo and Clear; after a line, Zoom in and Zoom out; on a task from paper a line and the grid's button last. A worked example's Next and Demo — actions, which keep their labels by `spec`'s standard, each a stop of Tab of its own — stand in a row of the same glass at the rail's bottom, in its middle, and after a line the named slot `actions`, where `app` puts its "Continue", as the mockup has one row.
- **The tooltip** is the element's own (WCAG 1.4.13): the button's label, on a mouse's or a pen's hover and on keyboard focus, not on a touch; Escape dismisses it, heard on `document` while it shows; the pointer can move onto it, and it goes 200 ms after the pointer has left both. It is `aria-hidden`, for the button's name says the same. Its fill is opaque, white on `#1d1d1f`, as the mockup's: over the canvas, which axe takes for an image, a fill seen through leaves color-contrast «incomplete», and opaque it is what axe measures the white against, 16.8:1. The tests check the tooltip's contrast by axe on a hover too, and `tools.test.ts` moves the mouse to a corner after each test, so that no file inherits a tooltip. The example's row of glass stays seen through, its contrast the test's own.
- **The style properties** the consumer sets beside `--novatrail-canvas-*`: `--novatrail-canvas-accent` and `--novatrail-canvas-glass`, defaults the mockup's, `--novatrail-canvas-top`, the offset of the band the bar centres in, `--novatrail-canvas-pad-top` and `--novatrail-canvas-pad-bottom`, how far its own bars float over the element's top and bottom, `--novatrail-canvas-card-room`, how far above the second its cards may reach, which the tracing paper the element lays keeps clear of, and `--novatrail-canvas-paper-letters`, the letters of a module's statement in 400ths of its picture's width, which the options take; and the boolean attribute `tools-hidden`, which takes the rail out of sight and of the accessibility tree, as `app` does while its tutor's window stands over the sheet from below; the tracing paper the element lays keeps clear of the rail's place then too, for it comes back over it. They are the agreement of `canvas` and `app`, in the comment of `CanvasElement` in `types/canvas/` of `spec`.
- **No buttons that scroll:** `spec`'s standard of UI packages took them away, and its table of icons has no rows up, down, left and right. The sheet is moved by the hand with any pointer, by one finger in pen mode — once it has gone past the slop with no second finger — and by two always — a pen only under the hand —, and scrolled by the wheel, the trackpad and the keys of its region. 2.5.1 holds: it "does not apply to gestures that involve dragging in any direction". 2.5.7 does not, and [architecture.md](architecture.md), on accessibility, declares it, with no term, for `app`'s page on accessibility.
- **What stays of the sheet's own toolbar:** a toolbar by the APG, one Tab stop, the radio group of the tools, `aria-disabled` that keeps the focus, 44 × 44 targets, the theme's ink and paper, forced colours, no motion but the scrolling, and `pointer-events: none` stopping the pointer alone.

— *Why:* `spec`'s decision on the interface mockup has `canvas` draw the panel by it, and rejected `app` drawing it, which would move the panel's accessibility; `spec`'s standard of UI packages took the buttons that scrolled away. The rail keeps the bar where the mockup has it, in the middle of the screen, in an element with a height as `app` gives it and in one the page scrolls, with no script on scrolling; a tooltip the element draws itself can be dismissed, which the mockup's CSS tooltip cannot. The finger's drag reuses the two fingers' code and the slop. A worked example's sheet takes no tool, so it has no bar.

— *Rejected:*
- **the bar fixed to the window** — the element is any box of a page, and a bar fixed to the window would leave it;
- **placing the bar by a script on every scroll** — it would lag behind the page's scrolling on a phone; the sticky rail moves with it;
- **a tooltip by CSS alone**, as the mockup's `.tip` — Escape cannot dismiss it (WCAG 1.4.13);
- **the tooltip as the button's description** — a screen reader would read the same words twice;
- **a tooltip seen through**, as the mockup had it — axe leaves its contrast «incomplete», and skips the rule for the whole tree when told to ignore it; **moving the mouse away alone** — the next test that leaves a tooltip would fail `main`, and a learner's tooltip would go unchecked;
- **the arrows behind one button "Move"** — `spec`'s standard rejected it;
- **Next and Demo on a bar, with `app`'s "Continue" in a row of its own** — two rows where the mockup has one; and **`app` drawing Next and Demo** — the demo's accessibility would move to `app`.

— *Consequence:* `src/element/tools.ts`, `src/element/index.ts`, `src/core/hands.ts`, `src/element/labels.ts`, `scripts/icons.ts`; [architecture.md](architecture.md) — the bar, the labels and the theme, accessibility; measurements 1.7.

## The agreement with the consumer

**R85. What the element takes and gives — its properties, methods and events, the style properties `--novatrail-canvas-*`, its attributes and its slots — is named in `spec`'s types, `CanvasElement` of `@altnovatrail/spec/canvas` and its comment, and `app` rests on nothing that `spec` has not taken.** A need for one more is a question to `spec`, a row of [run/QUESTIONS.md](../run/QUESTIONS.md), with the options and a recommendation.
- `src/element/interface.check.ts` holds the types: a method or a property that `spec` names and the element lacks, or gives of another type, fails `tsc`. The style properties, the attributes `tools-hidden` and `paper-hidden` and the slot `actions` no type holds: the comment names them, and the element's tests hold what they do.
- A few members are the element's own, beyond the agreement, for its own page, its tests or a view of its load: [architecture.md](architecture.md) names them, and `app` rests on none that `spec` does not name.

— *Why:* `app` and `canvas` are released apart, and `app` takes the element at an exact version: an agreement that stood in the element alone would change under it. One text for both also tells a consumer that is no `app` what it may rest on.

— *Rejected:*
- **a style property added as the element needs it, told to `app` in the release's notes** — no text would hold it, and its next change would break `app` unseen;
- **the agreement in `canvas`'s package, with `spec` naming the tag alone** — a change of it would be reviewed where nobody weighs `app`'s side.

— *Consequence:* `src/element/interface.check.ts`, `src/element/index.ts`; [architecture.md](architecture.md) — docking with the app.

## Moves to a tag of `spec`

**R86. `canvas` stands on the tag of its submodule `spec/`, and a move to a new tag is its commit, which says why, and no entry of this log: the packages `@altnovatrail/spec` and `@altnovatrail/contracts` at its version (`package.json`), the copy of the part `legal` in `tasks/spec-<tag>/` that `LEGAL_FILE` of `scripts/legal.ts` and `spec_tag` of the justfile name, and the lines of CLAUDE.md and RUN.md that name the tag move with it, by spec's `xrepo pin` and the recipe `just pin-spec` that `.github/pins.json` names for the copy. The shared workflows of `.github` are on one release, by the SHA of its tag, in `.github/workflows/`. `.devcontainer/` takes a change of the template only when it is more than a comment, or when its comments break the rule of citations; whatever the template brings, the move then raises what `just -f spec/justfile devcontainer-outdated` still names, until it exits with 0: the VS Code extensions, `canvas`'s own too, and `CLAUDE_CODE_VERSION`, which the extension `anthropic.claude-code` shares.**
- **How the container's versions rise:** `devcontainer-outdated` runs before the template is taken, its output in the task's report, and again after it: Dependabot reads no `ARG` of a Dockerfile ([`file_parser.rb` of dependabot-core at fda701f](https://github.com/dependabot/dependabot-core/blob/fda701f/docker/lib/dependabot/docker/file_parser.rb)), `.github/dependabot.yml` has no ecosystem that reads `devcontainer.json`, the check asks the Marketplace and npm (`spec/tools/toolchain/outdated.mjs`), and the template is only as new as its tag. A new major version is taken once its changelog is read; one that breaks a setting of `devcontainer.json` stays at the old major's last minor version, the reason in the report. A `CLAUDE_CODE_VERSION` above the tag's is taken only once Claude Code's headless documentation and changelog show that its `claude -p` still signs in by the subscription (measurements 1.19 spec), by which spec's orchestrator runs each task; otherwise it stays at the tag's version and the question goes to the author.
- **What a move checks:** `git -C spec log <old>..<new>` for what the tags bring `canvas`; `git -C spec diff <old> <new> -- format types contracts legal repo-template .devcontainer` for the copies of the format's examples and vectors (Д5 in [run/DEBT.md](../run/DEBT.md)), the package's types and the template, whose `.devcontainer/` is a link to spec's own, which a diff of `repo-template` alone does not show; `release-verify` on the new copy of `legal`, which a new release gives another sum even when its files are the same (`.claude/rules/tasks.md`); `just ci` and `docs-check-repo` on the new tag.
- **Why the template's comment alone is not taken:** a change of the Dockerfile misses CI's cache of the image `toolchain`, held by the Dockerfile's sha256, for every job, which then builds it from the network again; the next move that changes `.devcontainer/` otherwise takes it with the rest. A comment that cites a decision is taken at once, the template's whole, since the documents check stops on it and the miss of the cache comes once.

— *Why:* the current state lives where it is set, and a session takes the tag from the submodule and the lines of CLAUDE.md and RUN.md; the moves' chronicle is git and the archives `docs/plan/`.

— *Rejected:*
- **an entry for each move**: a chronicle that every next move had to amend;
- **the template's versions alone**: a release that comes out after the tag, and `canvas`'s own extension, which the template does not hold, would stay behind until a later move;
- **`devcontainer-outdated` in CI**, on each pull request or on a schedule: a new release of an extension elsewhere would turn every pull request red until a raise, and CI would call the Marketplace and npm;
- **the composite action `toolchain` in `page.yml` and `emulators.yml`** — it is for a job that runs Go, by the keys of `go.yml`.

— *Consequence:* `justfile`, `package.json`, `scripts/legal.ts`, `scripts/pin-spec.ts`, `.github/pins.json`, `tasks/`, `.github/workflows/`, `.devcontainer/`, CLAUDE.md, RUN.md.

## A task from paper

**R87. A task from the learner's paper is its crop, `paper.statement`, laid as tracing paper over a sheet of the learner's grid, dots as it comes, on a layer of SVG of its own in sheet units: as large as fits within 800 × 700 units in its proportions, shown at first at the top right of the sheet in sight, a CSS pixel a unit or as much smaller as fits it there whole, but with the words of a module's statement no smaller than 12 CSS px, multiplied over the sheet. Its grip "Move the task" moves it by a drag and by the arrow keys, kept wholly on the sheet; the first button of the bar hides and shows it. A stroke begun on the shown paper is the paper's, `on: "tracing"`, from its corner; the work's crop takes in the paper's rectangle with the strokes, by the crop's rule, and the crop's picture is laid into it, grey, by our own code.**
- **The layers:** the paper lies between the demo's layer and the learner's work, in `spec`'s order of the layers, `mix-blend-mode: multiply`: the white of the paper lets the dots and the sheet's strokes show, the print stays dark. A thin edge outlines it. Its strokes are drawn over it, moved by its corner, and not at all while it is hidden; they stay in the history and in the work. The sheet's dots stand 25 units apart (`TRACING.dots`); the other grids' rulings are those of the grid's button.
- **The size and the place:** the paper shows, and takes strokes, once its picture is decoded: before it a stroke would be kept to the wrong size and the crop drawn stretched. Till then the `tracing` given is checked against the largest paper, 800 × 700, and its place does not hang on its size; once it is read, a place that leaves the paper wholly off the sheet moves to the nearest one wholly on it, with no event. A `paper` of the same `statement` Blob changes nothing. A `tracing` the consumer gives is a TypeError when it leaves the paper wholly off the sheet; the grip and the keys keep it wholly on it. The property sends no event; the grip sends `tracingchange` once a drag is let go and after each key, the button after each press, and the start each time it lays the paper.
- **The start** (`#placeAtStart` in `src/element/index.ts`): a new task's paper lies at the top right of the sheet in sight — within the element's container and the window both —, 16 CSS px off its right edge, its top `ABOVE`, 34 px, below the consumer's band over the top, `--novatrail-canvas-top`, so that its grip and its sign stand clear of the consumer's top bar; at its own size on the screen, a CSS pixel a unit — past scale 1 where the sheet is shown smaller, as on a phone, whose statement is otherwise too small to read, and under it where the learner zoomed the sheet in —, or as much less, down to the hundredth and to 0.4 at least, as fits it whole between the bar of tools, 16 px to its left, and the room the consumer keeps over its bars at the bottom for its cards, `--novatrail-canvas-card-room` above `--novatrail-canvas-pad-bottom`, any CSS length but a percentage, 0 by default, read in pixels each time the paper is laid, by a probe as tall as it: a card that then comes, as a verdict on an option, lies between the paper and the bars, and the paper stays. A module's statement, whose letters the consumer sizes by `--novatrail-canvas-paper-letters`, is laid no smaller than makes them 12 CSS px, `LEAST_LETTERS`, on every screen: a paper too tall for the room at that size runs on below it, and the learner scrolls the sheet to its rest. Only a paper that would then be wider than the room is laid smaller, by its width, for a line past the screen's edge reads worse than small letters. A photo, whose letters no one knows, and a paper without the property fit whole as before. A paper scrolled into stays where the learner reads as the element's size or the widget's panel under it changes; the next step's comes with its first words. The room bounds the paper alone; the rail, the column's padding, its band and the scale bar keep to the bars. It is laid again as its size changes and as the element's size changes — once no pointer holds it or writes on it —, until the consumer gives a place, the learner moves, scales, hides it or makes it opaque, writes, or opens the options. The room of a module's options is a part of the paper it lays, open or shut, so that their opening moves nothing. Once the element lays it no more, a change of the window's size or of the container's width that leaves the shown paper past that room brings it back in (`#keepInSight`): by the least move at its scale, the learner's too, smaller about its top right corner only as much as it must, to 0.4, and one larger even then at the room's top and left; a paper in the room stays, and so does one wholly above or below the sheet in sight, which the learner scrolled away from; one a pointer holds or writes on, or hidden, comes in once let go or shown; and a place the consumer gives as the element comes stays till the first change. Each laying and each such move sends `tracingchange`: the consumer keeps the place and gives it back, so that a task opened again on another window lies where the strokes of its sheet were written beside it. The state told, given back as the very object, leaves the place the element's; any other, of the same values too, is the consumer's. Before the element is laid out the paper keeps the rule's place, [180, 60], from which Fit counts too.
- **The grip** is a button of 68 × 44 CSS px above the paper's top edge, with pointer capture; ← → ↑ ↓ move the paper 20 units, with Shift 100; its tooltip is the bar's. **The button** "Hide the task" / "Show the task" changes its name by the state, with no `aria-pressed`. Its icon is `article`, filled while the task shows: the mockup's page is `description`, which `app` gives the solution shown, and in `spec`'s table of icons one icon is one value. 
- **The strokes:** a press begun on the shown paper writes on it, its points from the paper's corner, kept to it; an erasing begun on it takes only its strokes, and one begun elsewhere only the sheet's. Hiding the paper ends a stroke or an erasing under way on it, as a lost capture does; taking the paper off or giving another drops it, as a new history does. Undo and Clear act on both. `historyOf` and `Work.restore` keep `on` only with a paper, and a history with `on` given to a sheet is a TypeError.
- **The work:** `exportWork()` gives `ExportedPaper` — the crop as given, and the PNG of the strokes of both layers on the sheet with the paper's rectangle kept to the sheet, cropped and scaled by the crop's rule —, null without a stroke. The picture is read once, decoded by the browser, to grey by BT.601's luma in whole numbers over white, and laid into the ink's pixels by the mean of the picture's pixels whose centres fall in each, or the nearest when it grows, multiplied: the PNG is the same in every engine. The context's digest gains the line `tracing x y ids`, and marks whose context lay the paper elsewhere are a TypeError.
- **The verdict mark**, `VerdictMark`, a task from paper's alone: a tick or a cross by each answer of a frame of several tasks, `correct` whether it is right. Its place is the box of the answer its reading gave, laid on the sheet by the crop's `sheetBox`, and a model's box may be off by half a line: the verdict stands by the group of the learner's strokes nearest that box, the pairs of a verdict and a group nearest each other first — the gap between their boxes, then the distance of their centres —, one group a verdict, and none farther than the taller of the two boxes. With no group in reach it stands by the box itself, for the answer may be the photo's ink. It holds none of the strokes: a change of the work puts the marks away. It stands 4 CSS px off that box's right edge, at the middle of its height, 28 CSS px on every screen, kept to the sheet: a tick of `#15803d` or a cross of `#b45309`, an amber, for «not yet» is no failure, on a white circle with a hairline, each above 3:1 on white, so the halo holds them over any page; in forced colours `Highlight` on `Canvas`. It is a `<g>` of `role="img"` named as `app` names it, and fades as a frame does while a stroke comes over it. A verdict at a group, without `correct`, or on another kind of sheet is a TypeError.

— *Why:* the learner solves beside the print, not under a copy of it, and the crop shows the model the task and the answer together. The start at the top right is where a paper laid by hand comes, whole, smaller when it does not fit, and clear of the bar at the left. The room for the consumer's cards is the mockup's state of a wrong option: the card stands over the consumer's bar of buttons and the paper over the card, so that every option stays in sight and another can be pressed. The PNG is scaled by the handwriting, as the crop is. Sheet units let the paper move with the sheet as it scrolls, and each task keep its own place (`TracingState.at`).

— *Rejected:*
- **the verdict mark at the reading's box alone** — a model's box drifts by up to half a line, and a tick by the next answer misleads;
- **the verdict snapped by the rule of a frame's box**, the strokes with two thirds of their points in the box — a box off by half a line takes none of the answer's strokes;
- **the paper fixed on the screen, one place for every task** — the strokes beside it scroll with the sheet, and it would leave them;
- **the cards' room in `--novatrail-canvas-pad-bottom`** — the rail's band would end above the cards' room, and the bar of tools centred in it would scroll in its glass on an iPad and a phone, for a room that holds a card only while one shows;
- **the paper laid anew as a card comes** — the options would slide from under the finger that pressed one;
- **a new task's paper at the rule's place, [180, 60], at its own size** — on a wide window it stood at the left by the bar, away from where the learner looks for the task, and on a narrow one ran past the window's edge;
- **every task whole at the start, whatever its height** — on a phone the words of a tall one came out at 6 to 8 px, and the learner had to zoom before reading;
- **the width fitted always and the height scrolled** — a task a little taller than the room would be cut where it reads well whole;
- **the start laid anew at every change of the window, for the whole task** — it would move the paper off the strokes written beside it: the laying ends at the first work;
- **the start told by no event** — a task opened again on another window would lie elsewhere than the strokes of its sheet and the context of its Check;
- **the paper left where it lay once the element lays it no more** — an iPad turned, or a window narrowed, with the options open put the paper's right and its chips past the screen's edge, out of reach;
- **the picture scaled by the browser's `drawImage`** — its resampling differs between engines, and the crop's bytes would with it;
- **the crop scaled to the paper's size**, not by the crop's rule — the readers are tuned to its height of the handwriting;
- **a switch with `aria-pressed`** — its name and its state would say the same twice.

— *Consequence:* `src/core/tracing.ts`, `src/core/submission.ts`, `src/core/marks.ts`, `src/core/history.ts`, `src/core/work.ts`, `src/element/tracing.ts`, `src/element/index.ts`, `src/element/tools.ts`; [architecture.md](architecture.md) — the task from paper.

## The hand and a task from paper's grid

**R88. The hand is a tool of the element on every sheet the learner writes on: with it a press of any pointer — a pen, a finger, a mouse — moves the sheet and writes nothing. A task from paper's sheet has a grid the learner chooses, `grid`, dots as the task comes, which the bar's last button turns round — dots, lines, blank, squares — and `gridchange` tells.**
- **The hand** is `"hand"` of spec's `Tool`, `"pen" | "eraser" | "select" | "hand"` (`types/canvas/` of `spec`), and no tool of the module format: `canvas.tools` names the pen and the eraser alone (`TOOLS` in `src/core/task.ts`), and the element gives the hand besides to a sheet and a task from paper (`HAND`, `#allows`). A worked example has no hand: `tool = "hand"` there is a `TypeError`, as the eraser is in a task without it.
- **What it does:** a press with the hand — of a pen, a finger or a mouse, by any button — takes the pointer by capture and moves the sheet with it, both ways, through the same scrolling as two fingers, `#scroll` and `#flush`: what each axis scrolls, the container, the nearest ancestor that can or the page, its first step along it chooses, for the whole drag. It writes nothing, erases nothing — a pen's eraser neither — and gives no event. One pointer at a time: the first that comes down drags, and another while it does does nothing; the drag ends when its pointer lifts, is cancelled or loses its capture, or the element leaves the page. The touch rule of pen mode is not asked: a pen's touch under the hand does not put the page in pen mode, and a palm, like any first pointer, drags. A press under way when the tool changes goes on as it began. The canvas shows the cursor `grab`, and `grabbing` while it drags.
- **The button** "Hand" is a radio button of the group of tools, after Select, its icon `pan-tool` of Material Symbols, filled while it is the tool; the learner's choice is told by `toolchange` as any tool's.
- **The grid of a task from paper:** the property `grid` of spec's `PaperGrid`, `"dots" | "lines" | "blank" | "squares"` — `undefined` without a task from paper, `"dots"` as one comes, and kept when another crop replaces the task. A grid given before the task from paper, or one not of `PaperGrid`, is a `TypeError`; `undefined` changes nothing; the property tells nothing. The learner turns it by the bar's last button, after a line below the zoom's: dots → lines → blank → squares → dots, and the element sends `gridchange` from the host, `bubbles` and `composed`, with a frozen `detail` `{ grid }`. The grid is a choice of the view, not of the work: `app` keeps it in its solving screen's state across the tasks of one visit and gives it back to a new element, and a reload or a new visit starts with dots — no field of the device's task, the export or the server holds it.
- **The rulings** (`PAPER_GRIDS`, `rulingsOf` and `nextGrid` in `src/core/tracing.ts`): dots 25 units apart, as the tracing paper's (`TRACING.dots`), lines 40, squares 25, and a blank sheet none. The grid covers the whole extent of the sheet. The grid lies under the tracing paper and the learner's work and goes into no crop.
- **Thinned on the screen** (`thinned` in `src/core/grid.ts`): the dots and the squares double their step — 25, 50, 100 units — till they stand `GRID_GAP_MIN_PX`, 16 CSS px, apart at the scale on the screen, so every ruling shown is one the own step put and none moves as the scale changes; the lines keep their step, a written line's height. A phone's sheet, k about 0.39, shows dots every 50 units, about 20 px, a tablet's at its fit every 25. The element rules it anew as the scale changes.
- **The button's look:** its icon and its name say the grid shown — "Grid: dots", "Grid: lines", "Grid: blank", "Grid: squares" —, with the icons `background-dot-small`, `view-headline`, `crop-square` and `grid-on`, none filled. Its name, not `aria-pressed`, says the state, as the task from paper's button atop the tools does. Only a task from paper has the button: a module task's grid is its author's.

— *Why:* a mouse has no two fingers, and the sheet goes past the page: without the hand it would be moved by the wheel and the keys alone. The hand is the element's because the sheet's extent is: a module author has nothing to decide about moving it. A task from paper has no author's grid, so the learner chooses the paper it is solved on, as in Apple's Notes, by one button whose icon says what it shows. On a phone dots 25 units apart were a field of dots 10 px apart, so the grid thins with the scale.

— *Rejected:*
- **the hand as a tool of the module format** — an author has nothing to decide about it, and every sheet needs it;
- **a pan by the space bar alone**, as drawing programs have — no touch has a space bar;
- **a pop-over of the four grids** — two presses where a turn takes one or two, and a second pop-over beside the pen's;
- **the grid's button on a module task** — a task's grid is its author's;
- **a task's own grid thinned on a small screen** — its step may count, as squares to draw a figure by;
- **a smaller dot alone, the step kept** — 10 px apart on a phone is a field of dots however small they are;
- **the grid stored by `canvas`** — it holds no data of its own; the consumer keeps it, as `tracing`;
- **the grid stored by `app`, by task or by profile** — a field of the device's task and of the export for a setting of the view, which changes nothing of the work or its check.

— *Consequence:* `src/core/task.ts`, `src/core/tracing.ts`, `src/core/grid.ts`, `src/element/index.ts`, `src/element/tools.ts`, `src/element/labels.ts`, `scripts/icons.ts`; [architecture.md](architecture.md) — the drawing engine and the layers, the input, the bar, the labels and the theme.

## The scale of the tracing paper and its reading

**R89. The tracing paper of a task from paper has a scale, `tracing.scale`, from 0.4 to 4 in hundredths, 1 as it comes: the learner sets it by its corners, by the buttons of its bar — Smaller, the percent, Larger and Fit — and by Ctrl or ⌘ with the wheel over it. The bar's last button, Recognise, asks the consumer to read the statement by AI, `tracingread`, and the consumer gives the reading back, `reading`: the paper then shows the statement's text in place of the photo, Original takes it back, and a sign above the paper says which it shows.** The paper lies opaque on the sheet or, by a toggle, multiplied over it.
- **Choosing the paper:** a press on its grip, or the grip focused from the keyboard, chooses it: its frame with four corners, and its bar under it, come into sight; a press on the sheet, or Escape in the bar, lets it go, the focus back on the grip. The corners are 44 × 44 CSS px to hit, 18 to see; the bar is a toolbar, its buttons the tool bar's look, above the consumer's bottom bars.
- **The scale:** Smaller and Larger divide and multiply it by 1.2, the wheel's notch by 1.08, both about the paper's centre; the percent, named in spec's table of words, puts it back to 1. A corner dragged scales the paper by the farther of its two moves, the opposite corner standing. Fit lays the paper across the visible part of the sheet, 180 units from its left edge and 60 from its right, and down at least 60 units from its top, centred when it is short. Each keeps the paper wholly on the sheet, and `tracingchange` tells it once the move is over: the wheel's, once it rests 300 ms.
- **The strokes on the paper** keep its own units, from its corner: on the sheet they lie at `at + point × scale`, their width scaled with it, so the writing grows and shrinks with the print. A press on the paper takes its point by the scale, and the eraser's reach on it is divided by it. The work's crop takes the paper's rectangle at its scale, and the submission's context names `tracing.scale`; the digest of the marks' paper names the scale only when it is not 1, so a digest of before stays the same.
- **The reading:** `reading` is spec's `TracingReading` — `"ready"`, `"busy"`, or `"done"` with `statements`, from none to 20 strings, "□" for each answer box —, `undefined` without a paper, and dropped with a new paper or none. Recognise is in sight only while a reading is given: on `"ready"` its press sends `tracingread`, with no detail, and the consumer gives `"busy"` and then `"done"`, or `"ready"` again when none came. A reading done shows its text once the learner asked for it; Original and Recognise turn it round with no call. The text is the statements, each wrapped at its spaces within the paper, the answer boxes dashed, and the reading's notation drawn as the page prints it: a fraction `\frac{…}{…}` built up and a power `^{…}` raised, by the browser's MathML, a fraction full size on the line and one within it smaller, as a book sets them; a sign a model may write as LaTeX's command, as `\cdot`, drawn as the sign, `\left` and `\right` dropped, any other command shown as written; in a statement with no word, its lone letters in italics. Its size is the largest at which all of it fits the paper. The photo stays the work's: the crop and its picture laid into the work are the photo's, whatever the paper shows.
- **The sign** above the paper's top left corner says what it shows: the photo of the task, the reading under way, with a spinner, or what the AI recognised.
- **The opaque paper** lies on a white ground its size. So a photo comes, `tracing.opaque` true in the state the element lays; Opaque, a toggle between Fit and Recognise, pressed then, multiplies it over the sheet, and again lays it on white; the check's crop is the same.
- **The wait:** while the reading is busy, a band runs across the paper and a spinner turns in the sign and in the button, only under `prefers-reduced-motion: no-preference`; otherwise the band stands still at a third of the paper and the spinner is a still ring.
- **What `canvas` keeps:** nothing. The consumer keeps the scale with `tracing`, which the work's context needs; which of the photo and the text the paper shows is the view's, and comes back as the photo with each mount.

— *Why:* the photo of a small task is hard to read on a tablet, and a clean text helps the learner. The scale is kept because the strokes on the paper lie by it, the mode is not because it changes nothing of the work. Opaque is kept with the place, as hiding is; a photo comes opaque, for the grid and the strokes under it crossed its print, and the learner pressed Opaque on every task. The state keeps `opaque` true, not a field turned over, so that a state kept before reads as it did. The reading is the consumer's: `canvas` calls no service.

— *Rejected:*
- **the sheet's zoom alone for the photo** — the learner's writing on the sheet changes size with the print, and the photo of a small task needs a scale of its own against the sheet;
- **the strokes on the paper kept in sheet units** — a scale would leave them where they were, off the print they answer;
- **the scale stored with no strokes scaled**, a picture alone — the work's context would lie;
- **the text drawn by `canvas` from the photo** — `canvas` reads nothing and calls no service;
- **a library to lay out LaTeX** — a dependency shipped in the element for two constructs the browser's MathML lays out itself; **a fraction guessed from a slash** — a fraction within a fraction is lost, and a word problem's «3/4 of a cake» would stand built up;
- **the mode stored by the consumer** — a setting of the view, as the grid's;
- **Opaque dropped with each mount** — turned again on each return; **a photo see-through as it comes** — Opaque pressed on every task;
- **the wait's animation always** — WCAG 2.3.3, and the element moves nothing but the scrolling where motion is not wanted; **none at all** — a wait that moves says that something is under way, and a still band with a still ring says it as well where motion is not wanted.

— *Consequence:* `src/core/tracing.ts`, `src/core/submission.ts`, `src/core/notation.ts`, `src/element/notation.ts`, `src/element/tracing.ts`, `src/element/index.ts`, `src/element/labels.ts`, `scripts/icons.ts`; [architecture.md](architecture.md) — the task from paper.

## The pen's settings and the partial eraser

**R90. The pen and the eraser have their settings, as in Apple's Notes: a second press of the chosen pen opens its popover — the kind of pen, five widths, the opacity and the colour, each kind its own —, a second press of the chosen eraser its own — whole strokes or a part, five sizes —, and a pen's hover shows a circle of its size and colour. Every stroke the element writes has spec's `style`; the settings are the property `pens` and the event `penchange`; the eraser that takes a part writes the event `cut`. The crop for checking and the picture of a work draw each stroke in its style. The samples page writes no style for now.**
- **The kinds of pen**, the pen, the liner and the marker:
  - the pen widens and narrows with a pen's pressure by the pen's curve of the sheet's line, and, under a finger or a mouse, with the speed: slow is wider. The speed is the drawing's own, by the times and places of the points, eased from point to point, and never goes into `p`, which stays what the pointer reported. Both ends are a little finer: from 0.45 of the width at the end to the whole width four widths in, the last end once the stroke is finished;
  - the liner is one width all along; the marker one width, four times the pen's step, laid on the ink under it by `multiply`;
  - each kind keeps its own width, opacity and colour. The widths are five steps, 1.2, 2, 3, 4.5 and 7 units, a marker's four times as wide; the opacity whole percent from 10 to 100, a step of the slider each, so that any opacity `pens` gives is one it shows; the colours the palette's five — black, blue, green, yellow and red — and twelve behind "More colours", all of `src/core/style.ts`. A new element starts with the pen, black, 4.5 units — the fourth width of five — and opaque, the liner blue at 2, the marker yellow, 18 units — four times 4.5 — and 40 %, and the eraser taking whole strokes at 16 units.
- **On the screen** a stroke is filled once, in its colour at its opacity, so a translucent stroke is no darker where it crosses itself; a marker multiplies what the ink surface holds under it. The palette's black follows the theme's ink colour, and in forced colours every stroke is the ink colour: a colour of the learner's own would vanish on the system's background. A stroke with no style is drawn as before.
- **The eraser** has a size, a diameter in units, one of 8, 16, 28, 44 and 64:
  - taking whole strokes, it reaches its radius, but never less than the 10 CSS px it reached before, so that a finger on a phone still finds a stroke, and beyond that half the stroke's widest line;
  - taking a part, it cuts each stroke it crosses where the circle of its radius, widened by half the stroke's widest line, crosses the stroke's points' line, so that no ink of a piece is left under its path: each piece a new stroke with spec's `of`, the stroke's pointer and style, a run of its points and at most one point of its own at each end, at the place, time and pressure between its neighbours. The crossings are computed exactly, segment by segment, by the circles and strips of the eraser's path, not by samples. A stretch shorter than 0.1 unit, the least step of a stroke's points, leaves no piece. While it is down the strokes it crossed are drawn as the pieces they would leave; when it lifts, the pieces take the next IDs, in the order of the strokes and along each, and the cut is one action and one event `cut`: one undo takes the pieces off and puts the strokes back at their places;
  - a piece takes its stroke's place in the sheet's order, so the drawing order holds; the crop draws by IDs, as spec's rule has it. A piece of the tracing paper's stroke is the paper's. A mark holds on to the strokes the model saw and to the pieces cut of them, however many times.
- **The popovers** are dialogs beside the bar, at the button that opened them; in an element narrower than 600 CSS px, a sheet along its bottom. A press on the sheet closes one, and the press writes or erases as it would. Escape closes one and puts the focus back on its button; so do a press on another button of the bar and the focus leaving it. Enter or Space on the chosen tool opens its popover with the focus on its first choice. The choices are toggle buttons in named groups, the opacity a slider, "More colours" a disclosure button; every target is 44 × 44 CSS px at least; the words are `canvas`'s own, in `src/element/labels.ts`, since no other package shows them.
- **`pens`** is spec's `PenSettings`, frozen, canvas's as the element comes; another value is checked as spec's type has it, a TypeError naming the field, `undefined` changes nothing, and setting it sends no event. `penchange` tells each change of the learner's, at once, the slider's each step too, with the new settings frozen. `app` keeps them for a visit and gives them to each new element, stored nowhere.
- **The hover** of a pen — a `pointermove` with no button held — shows a ring at its point: the pen's width on the screen, 4 CSS px at least, in its colour at its opacity, 35 % at least; for the eraser, its circle, white with a dark edge. It takes no pointer and is out of the accessibility tree, and goes when the pen touches or leaves.
- **The crop for checking** draws by spec's rules: each stroke at its style's width at the crop's scale, 1 px at least, the margin and a group's frame widened by the widest line, by IDs ascending, each laid as one layer — a pen or a liner over what lies under it, a marker multiplied with it —, in RGB when a stroke has a style and in grey, as before, when none has. `src/core/raster.ts` draws both, with its own arithmetic alone.
- **The picture of a work** draws each stroke in its style, in colour, as the screen does with no theme; it is grey, as before, when every stroke is the palette's black or a grey, and RGB otherwise, scaled down so that its rows, three bytes a pixel, hold no more than the page's grey rows: the bound of a stored work holds.
- **The samples page** writes no style: the attribute `unstyled`, the element's own, gives strokes no style, opens no popover and keeps the eraser taking whole strokes at its old reach. spec's texts of a measurement's notice and form do not yet name a stroke's style, and a sample holds only what its writer consented to (Д299 spec). The sample file writes a style and a cut when a history holds them, and the page opens such a file.

— *Why:* a learner who draws a figure needs a colour and a line of another width, and one who corrects a digit needs less than a whole stroke erased; the ways are those a tablet's notes have taught.
- **The widths and colours are `canvas`'s:** spec keeps a width in units and any colour, so the steps and the palette change no format.
- **The pen starts at the fourth width:** a child writes with the pen as it comes, and the third, 3 units, the line the sheet drew before strokes had a style, is thin under a child's hand on a tablet. No stroke without a style takes the pen's width, so nothing drawn before changes.
- **The eraser's floor** keeps what the reach in CSS px was for: a phone's sheet is three times smaller on the screen. A part is cut by the size alone: what it cuts is what the learner chose and sees.
- **Half the line in the cut:** cutting at the points' line alone would leave a wide marker's band under the eraser, the piece's round end reaching into its path.
- **Exact crossings:** an own point lies where the edge crosses, on the stroke's line, and two engines cut alike, so a history replays as it was written.
- **The picture's grey:** a picture of black ink keeps its pixel a unit; RGB at that scale would pass the bound of a stored work.

— *Rejected:*
- **erasing by pixels**, and **an event of the eraser's path** — a mask with no strokes to group or mark, and every reader cutting by geometry of its own;
- **the eraser's size in CSS px** — spec keeps it in units, and the settings go from element to element;
- **a pressure made from the speed into `p`** — a history would say what no pointer reported;
- **every crop and picture in RGB** — a crop of strokes without a style would change for no reason, and a picture of black ink would lose its scale;
- **the settings kept by `canvas`** — it keeps no data; `app` keeps them for a visit;
- **the popovers as menus of `role="menu"`** — their choices are toggles, a slider and a disclosure, which a menu does not hold;
- **styles on the samples page now** — its texts do not name them yet.

— *Consequence:* `src/core/style.ts`, `src/core/cut.ts`, `src/core/eraser.ts`, `src/core/outline.ts`, `src/core/raster.ts`, `src/core/sheet.ts`, `src/element/pens.ts`, `src/element/index.ts`, `src/eval/sample.ts`, `page/open.ts`; [architecture.md](architecture.md) — the drawing engine and the layers, the input, the work on the sheet and its history.

**R91. The element tells app's debug view what its drawing holds and costs, and shows what a frame paints: `paintStats`, a new frozen reading each time — the strokes and their points, the frames painted and of them those that painted all in sight, the strokes filled, the last frame's fills, share of the view and time, the times of the last 120 frames and the canvases it holds —, and `paintFlash`, false as it comes, under which each rectangle a frame paints shows red and fades in 300 ms.**
- **The counting** is the drawing's own: a frame that paints anything adds two readings of `performance.now()` around its painting and a slot of a ring of 120; a rectangle painted adds its area, and a painting of all in sight makes the share 1. The strokes, their points and the canvases are read when `paintStats` is, not kept. A frame that paints nothing counts for nothing.
- **The flash** is a canvas of its own, class `flash`, after the ink's and of its size, there only while `paintFlash` is on: it takes no pointer, is out of the accessibility tree and no export reads it, for the exports draw the strokes anew. Off, it goes at once with what it showed. Anything but a boolean is a TypeError.

— *Why:* a sheet full of ink once heated an iPad and lagged, and `app`'s debug view shows its load there: Safari gives a page no CPU load and no memory, so what the element paints, how long that takes and what it holds stand in for them, read where they are counted. The flash shows which frames paint all in sight and which a rectangle alone.

— *Rejected:*
- **marks of User Timing** for each frame, which `app` would observe: a contract all the same, by names and details, and a buffer of entries that grows unless someone clears it;
- **an event for each frame**: a dispatch and an object a frame, while the reading costs nothing until `app` asks, twice a second at most;
- **the flash drawn on the ink's canvas**, which the next frame would have to take off and a pixel of the ink would hold.

— *Consequence:* `src/element/index.ts` — `paintStats`, `paintFlash`, `#draw` and the rectangles it paints; `src/element/flash.ts`; `src/element/interface.check.ts`; `src/element/stats.test.ts`; [architecture.md](architecture.md) — the drawing engine and the layers.

## Select

**R92. Select is a tool of the element on every sheet the learner writes on, as the hand: its shape — a lasso, or by its popover a rectangle — takes the strokes of the layer its press began on, the sheet's or the tracing paper's, that it holds four points in five of; a dashed box shows them, a drag inside it moves them, a drag of a grip at its corner scales them from the corner across, and a bar over it copies them just below or deletes them. A move, a copy and a scale are new events of the history, `move`, `copy` and `scale`, each one undo; a deletion is the erasing.**
- **The tool** is `"select"` of spec's `Tool`, no tool of the format (`SELECT`, `#allows` in `src/core/task.ts` and `src/element/index.ts`); its button stands between the eraser and the hand, its icon `lasso-select` or `select` by its shape, filled while chosen, and a second press opens its popover of the two shapes. The shape is `pens.select`, `"lasso"` as the element comes and for settings that do not name it.
- **What it takes** (`src/core/select.ts`): a stroke of the layer whose points the shape holds four in five of, even–odd, so that a stroke whose ends stray out is taken and one that only reaches in is not; a shape of fewer than three points or of no area takes nothing. The lasso is the pointer's path closed, the rectangle its corners from the press to the pointer.
- **A drag** begins inside the box, widened by 10 CSS px; any other press lets the strokes go and begins a new shape. The strokes go with the pointer, painted in their rectangles alone, kept so that every point stays on the sheet (`keptOffset`), and land in one action when it lifts; a drag that went nowhere writes nothing. The bar and the grips go while they move.
- **A scale** begins on a grip, a round target of 44 CSS px at each corner of the box, as the tracing paper's corners: the strokes scale from the corner across, their shape kept, by how far the pointer takes the grip's corner along the line from the corner across, to a thousandth, from a quarter to four times, never below 24 units on the longer side of their box — none smaller for a box already smaller —, kept so that every point stays on the sheet (`scaleRange` in `src/core/select.ts`); the bar shows the share in percent, in the element's language, in place of Copy and Delete. They land in one action when the pointer lifts, still taken; a change below 2 %, a cancelled drag and a lost capture write nothing. A stroke's width scales with it, to a tenth within a style's bounds; a stroke of no style keeps none.
- **Copy** writes the strokes again just below themselves, 12 units past their own height, and takes the copies; **Delete**, and Delete or Backspace on the sheet, erase them; Escape lets them go. Another tool, the tracing paper hidden, or the strokes gone let the selection go.
- **The events** `move` and `copy` hold the IDs taken and the strokes written, under new IDs above every ID, in the order of the sheet, each moved by one offset with its pointer, style, times and pressure as they were, and `on: "tracing"` on the paper; a move takes the strokes off and puts the new ones at the end, a copy only puts them. A `scale` is a move's but for its points, each `at` + (point − `at`) × `factor`, and its width scaled; it holds its `factor` and `at`, the corner across in the layer's units. The history checks every one of these (`selectOf` in `src/core/history.ts`), and the work replays and undoes them as it does the tutor's act (`src/core/work.ts`).
- **A sample** spells a move and a scale as an erasing and writes and a copy as writes (`historyInk` in `src/eval/sample.ts`): spec's protocol of samples has no event of Select, and they replay to the same sheet.
- **Its marks** are an SVG layer over the marks, in sheet units, that says nothing to a screen reader, and its grips a layer of the stage, hidden from it too; its bar is a group of plain buttons on glass, named in the element's language (`src/element/selection.ts`).

— *Why:* a learner runs out of room in the middle of a solution, or writes the same thing again, and had to erase and write anew.
- **New IDs for a move and a scale:** a stroke keeps one place and one set of points under its ID, so the crop, the marks and the groups that read a stroke by ID never see it change; the undo is the tutor's act's, whole.
- **Four in five:** a stroke wholly inside is rare by hand — the lasso is drawn round writing, and its ends touch it.
- **The layer where the press began:** the sheet and the tracing paper are two units and two layers, as a stroke is one or the other.
- **An event of its own for a scale**, with its factor and its point: a move keeps its meaning — one offset —, and the history checks a scale by its own two numbers rather than guessing them from the points.
- **The width with the scale:** a word scaled looks as a photo of it would; a style's width is a number to a tenth, so the scaled stroke stays a stroke of the pens.

— *Rejected:*
- **moving strokes under their IDs** — a stroke would change its points under one ID, and what read it before would read another;
- **an event of Select in spec's protocol of samples** — it changes a contract for a spelling that replays to the same sheet;
- **a `move` with a factor** — every reader of a move would learn a second meaning of it;
- **a width kept as the pen's** — the lines of a word scaled down would stay as thick as before, and blot it;
- **strokes that only touch the shape** — a lasso round a word would take the line under it;
- **both layers at once** — the paper's strokes move with the paper, the sheet's do not.

— *Consequence:* `src/core/select.ts`, `src/core/history.ts`, `src/core/work.ts`, `src/core/style.ts`, `src/eval/sample.ts`, `src/element/selection.ts`, `src/element/pens.ts`, `src/element/index.ts`; [architecture.md](architecture.md) — the input, the work on the sheet and its history.

## Module format

**R93. The element reads one version of the module format, the current one, `FORMAT` of `src/core/manifest.ts`, and only it: a manifest of another version is a `TypeError`. The samples — the page's build and the generators — read the files of a release of `modules` of that version and, while the copies in `tasks/` are of a release of an earlier version, of that one too, `RELEASE_FORMATS`; the page gives the element a manifest of such a copy as moved to the current one. A move of the element to a version raises the release line.**
- **The element.** While the format is v0, "the platform reads only the current version", and a reader "MUST refuse, with a reason, a module that names a version it does not read" (`spec/format/README.md`). A task's open field `widget` — the kind, the major version of its scene's schema and the scene — and the binding `widget`, the widget's state as the answer, `taskOf` of `src/core/task.ts` checks as the schema does, and the element draws nothing by them: `app` hosts the widget through the element's own property `widget`, and the strokes beside a widget's state are no answer.
- **The release files.** `openViewsOf` and `moduleTasksOf` of `src/eval/tasks.ts` take the versions of `RELEASE_FORMATS`, the current one and that of the copies, and none between them, since nothing here reads a file of one, and `packagesOf` of `scripts/modules.ts` the newest version of the one format `module-kit` at `module_kit_tag` reads, `MODULE_FORMAT` of `scripts/open-views.ts`. A task the index withdraws from a version that stays, `withdrawn_tasks` of 0.12, `module-kit open` leaves out, so nothing here reads it. A file of open views, its modules and their manifests are of one version, or the file is refused, and so are a package's inventory and the manifest of its canonical view. By the format's rule on moving a module, one moved to a later version "gets the same verdicts, numbers and open view", so a task's digest is the same in both, and moving a manifest changes its version alone.
- **The window closes** with the copies: once `module-kit` and `modules` have released files of the current version and the copies in `tasks/` are of them, the version of the old copies leaves `RELEASE_FORMATS` and `MODULE_FORMAT` is the current one (Д28 in [run/DEBT.md](../run/DEBT.md)).
- **The specimen package** is `check-board`'s at `module_version`: sheets of one answer slot `anywhere`, of each of which `ci-licenses` writes a sample. The tests write packages as `module-kit build` would (`src/eval/packages.fixture.ts`), one of the current version with a task on a widget among them.
- **The release.** The element stops reading what the releases of the line before read, so `RELEASE_LINE` of `release.yml` goes up with `FORMAT`. Closing the window changes nothing a consumer calls, so it stays in the line.

— *Why:* `modules`' CI on its packages of a new version waits for this generator, and this repository's CI, were it to read the new version alone, for releases of it of `modules`. So a move of the format opens the window in the readers of the release files only until those releases come.

— *Rejected:*
- **only the new version in the readers of the release files as soon as the element reads it** — the page's build, `ci-licenses` and the tests of the generator and the samples would refuse every copy of `tasks/`, and `modules` cannot release without this generator: a circle;
- **a window kept once the releases are of the new version** — an old copy hides what a module of the new version might break on the page;
- **two versions in the element** — against the format's rule, and `app` moves together with `api`'s modules;
- **`MODULE_FORMAT` raised with `FORMAT`** — `module-kit` at `module_kit_tag` opens its own version alone, so `just modules-open` would take no package of the index;
- **the task's widget hosted by the element from the task** — the widget's seed, its state to go on from and its mode come with the attempt, not with the task;
- **a module of olympiad tasks as the specimen** — its package carries the media of all its tasks, and the tree would hold it;
- **copies made from clones rather than releases** — a file enters CI only once `release-verify` has accepted it.

— *Consequence:* `src/core/manifest.ts`, `src/core/task.ts`, `src/eval/tasks.ts`, `scripts/open-views.ts`, `scripts/modules.ts`, `justfile`, `tasks/`, `.github/workflows/release.yml`; [architecture.md](architecture.md) — the task's fields, publication and release, the sample file.

## The widget host

**R94. The element hosts a module's widget by spec's widget protocol, in one panel of the tracing paper of a task of a module or of a step of a lesson: an iframe sandboxed by `allow-scripts` alone, laid out once at the width the paper has on the screen as the widget comes and scaled with the paper from then on; every message read by the protocol's JSON Schemas with a reader of the host's own, no validator compiled at run time; the input by the step, `widgetActive`; 10 s for `ready`; spec's cases of the host run in the three engines against a second origin of the tests' own.**
- **The panel** (`src/element/tracing.ts`, `src/element/widget.ts`) is a part of the paper between its picture and its options, as wide as the paper and as high as `size` asks, which the paper grows to hold; it moves, scales and hides with it, and its opaque ground leaves the panel a hole. It is first placed once the element has laid the paper by a sheet with a height (rejected: at the paper's first frame — a picture read before the sheet's first size was laid at the least scale, and the widget kept that width, twice as tall). `paper-hidden` hides both by `opacity` while the consumer lays them (rejected: `visibility` — a browser stops the frames of an iframe hidden so, and the widget would never tell its size; a property — it holds nothing to read back). Its parts go to the paper's units by one factor from the panel's corner (`partsOnPaper` of `src/core/widget.ts`).
- **The reader of the schemas** (`src/core/widgetschema.ts`) reads the keywords of JSON Schema 2020-12 that the protocol's schemas use and refuses, as it is built, a schema with any other; the tests hold it to Ajv on every message a widget may send and on hundreds broken from them. The host checks what it receives by `envelope` and `to-host`, and what the consumer gives — `init`, a view, a call — by `to-widget`, as a `TypeError` before anything is sent.
- **The session** (`WidgetSession` of `src/core/widget.ts`) keeps the protocol's order and versions with no DOM; the element owns the iframe, the port and the clock. A widget fails at its `failed`, a later load, a refused message or no `ready` within `READY_WITHIN`; `closeWidget()` closes it at once for a withdrawn bundle.
- **The settings** go in `init` and to a ready widget by `mode` and `settings` as they change: the mode, the element's `lang`, the reduced motion, whether the learner makes moves, to a bundle of 1.4 or later, and the manifest's explanation language, which `app` gives as the text language, as `text_language` to one of 1.5 or later, so that the widget lays its own words in its scene's language. A manifest taken away tells nothing: the protocol cannot take a language back, and the scene's words stay.
- **The input** goes by the step: `widgetActive` cuts a hole in the drawing surface where the panel stands — a `clip-path` by the panel's box, which the element writes on the sheet as `--panel-*` each time it places the panel — and lets the widget's layer, of no box of its own, inherit the element's pointer, so every pointer over the panel, the pen's too, is the widget's and every other the sheet's, where the pen writes scratch beside the widget; the ink under the panel is out of sight while the step lasts, and the layers over the paper — a hint's outline, the rings, the program's marks — stay where they stand. Otherwise every pointer is the sheet's.
- **The tests** (`src/element/widget.test.ts`, `scripts/widgets.ts`): spec's six cases of the host on spec's documents, and a test widget, `probe`, served by Vitest's global setup from 127.0.0.1 under a bundle's policy, the test page naming that origin alone in `frame-src`; the host's clock faked only to run its time for `ready` past.

— *Why:*
- **One panel on the paper, laid out once:** spec's product puts the widget under the paper's picture with the learner's strokes over it, and the reading of marks compares strokes in the paper's units with the parts: a panel that laid out anew at each zoom would move its parts under strokes already drawn. The options are a part of the paper for the same reason.
- **A reader of our own:** Ajv and every validator that compiles a schema build a function with `new Function`, which a policy without `unsafe-eval` forbids, and app's has none; the protocol's schemas use about twenty keywords, and a reader that knows no other fails loudly when a new version of the schemas brings one.
- **The input by the step:** a browser sends a press to the frame on top before it tells the pointer's type, so a cross-origin iframe cannot be given a finger while the sheet keeps the pen without a message of the protocol; a step waits on one of the two, marks or the widget. Off the panel nothing is the widget's, so the sheet keeps every pointer there, and the pen stays on every step for scratch, as the lesson on the sheet has it.
- **10 s:** the protocol asks five at least, and a phone that opens a lesson while it loads other things needs more; the skeleton stands meanwhile.
- **A second origin in the tests:** a sandboxed iframe of the page's own origin would test nothing of `frame-src` or of a navigation out, which the cases `inside` and `outside` need.

— *Rejected:*
- **Ajv at run time** — it needs `unsafe-eval`;
- **Ajv's standalone code, built ahead** — a generated module of thousands of lines in the package, rebuilt with every version of the schemas, for a check the reader does in three hundred;
- **an iframe in the screen's pixels, laid out anew at each zoom** — the parts would move under the strokes, and the widget would lay out at every pinch;
- **an iframe 800 CSS px wide, the paper's units** — its letters and targets would be a third of their size on a phone, where the paper is narrower than 800 px;
- **a finger to the widget and the pen to the sheet in one step** — it needs a message the protocol does not have;
- **the widget's layer as large as the sheet, taking every pointer** — a step that waits on the widget is left with no pen anywhere on the sheet;
- **the widget's layer lifted over the drawing surface** — it would lift the panel over the paper's overlay too, and the rings and the program's marks on its parts would go under it;
- **a widget tool on the bar** — a switch which a first-grader would have to learn;
- **the cases of the host through Playwright's routes in Node** — a runner of its own beside Vitest's browser projects, when a server in the global setup gives the same second origin to the tests the element already runs in.

— *Consequence:* [architecture.md](architecture.md) — the widget host; `src/core/widget.ts`, `src/core/widgetschema.ts`, `src/element/widget.ts`, `src/element/tracing.ts`, `src/element/index.ts`, `src/element/labels.ts`, `src/element/probe.ts`, `scripts/widgets.ts`, `vitest.config.ts`, `tsconfig.build.json`.

## The reading of marks

**R95. On a step of a lesson the element reads the learner's strokes on the tracing paper as marks on the statement's words alone, by spec's module format and its vectors, takes the marks of the widget's parts from the history — the program's, put by taps or laid —, and judges both by the step's check `marks`, at once and on the device: `checkMarks` gives "empty", "right" or "not_yet" with the step's words, and rings the places that hold a wrong mark, never one that only lacks its mark; `showHint` sends the step's hint, whose part the widget alone marks. A word that a stroke marks lies under the marker at once, before any verdict. On a step of a tap, `tapMark` set, a tap on a part — a press that lifts within 10 CSS px of where it came down, over a part that holds no other — that `tapOn`, the step's `tap_on`, admits puts the program's mark on it, and on any other part does nothing, a cross or a ring, or takes it off, and a tap of "tick" goes round in a cell, ✓, ✗, none; the pen's strokes on the parts are scratch on every step, read by no Check; a "right" of a step with `lays` lays the program's loops. As a step moves on, `keepStep` takes its strokes on words off the paper, keeps the words it expects marked under the marker and fixes the program's marks put on it, an action undo does not take back. The step's paper is `app`'s picture of its statement, `source` "lesson", with the boxes of its words.**
- **The reader** (`src/core/places.ts`) is the format's reading of marks in TypeScript with no DOM, `+ − × ÷` and comparisons alone: the words a stroke lies on, none for a speck or a stroke on more than three words, each word marked once; spec's vectors from the package hold it in Node and in the three engines, each also with every threshold 1 percent off. **The verdict** (`src/core/markcheck.ts`) is the format's check `marks`, each place one mark: `others`, the first entry of `wrong` that matches.
- **The places**: the paper's `words`, from the picture's pixels into the paper's units, which the strokes are read against; and the host's parts, which take marks by taps alone and give the boxes of the rings.
- **The paper of a step** has no sign and no "Recognise", is opaque, hosts the widget as a module's does, and keeps its place, its scale and the picture shown till the next is read when a step's next picture comes.
- **A step moved on** (`src/core/work.ts`, `src/core/history.ts`): `keep`, an event of the history with the strokes on words it took off, the words it kept and the parts whose marks of the program it fixed, which empties the stacks of undo and redo; the words kept are read from the history, so a stage opened again lays them, and Check reads them as marked, as the lesson's later steps still expect them.
- **The program's marks** (`src/core/work.ts`, `src/core/widget.ts`): `mark`, an event of the history, a part's ID, "cross_out", "loop", "tick" or "cross", and whether it goes on or off; a part holds one, drawn on the part of its ID whatever scene a step's view lays, so that a stage's marks stay where a later step's scene reports the same parts, and a tap of "tick" on ✓ takes ✓ off and puts ✗ on, two events, ✓ and ✗ drawn at the cell's middle, green and red, and one a `keep` fixed takes no tap. A tap lands on the part that holds it and the middle of no smaller part, the least of them, by its outline if it has one, and after a "right" no part takes one till the next Check — the step is done, and Next fixes its marks as judged; a press that strays is a stroke. A tap of the pen that came down on a line marker is the marker's, before any part's, and on any sheet. Check adds each mark of the program to the words marked, but the very marks the step's own `lays` lays, its result.
- **The overlay** (`src/element/rings.ts`), a group of the paper's layer over the picture and the panel and under the strokes: the marker under each word that the strokes mark, or that a step moved on keeps, read by the words alone at every change of the strokes and once a picture is read; the program's marks, a part crossed out faded under an even red cross and a loop a green rounded frame hugging the part, inside the verdict's ring where there is room for both, wherever the step — on a part with an outline along it: the veil fills its polygons, the cross stands at their point farthest from their edges, and the loop and a verdict's ring, wider, over the veils and under the program's other marks, are strokes along them, two such rings of parts that touch meeting along their side, and a hop on a frame of four corners turned round a dial an arc from its last side's middle to its second's, bowed outwards by an eighth of its depth —; a ring round each place marked wrong, 5 units out of it or less, within half the room to the nearest place beside it — one that neither holds it nor it holds, nor overlaps it — less its stroke's half and a unit's half of air, so that round cells of a table that touch it goes inside the cell and two rings never meet, gone at the pen's touch, at any change of the strokes, with a new picture or view, or once the parts change or move. A hint has nothing on it.

— *Why:*
- **On the device and by the format**: a program reads exactly the marks drawn on places, at once and free, and the strokes of a step need not leave the device; one reader for every kind, held by spec's vectors, reads alike on every device, which the three engines' runs check.
- **The marker at once, the verdict at Check**: a first-grader marks a word any way, and the marker shows at once that the text is what is marked and that the stroke counted, while the step's verdict still waits for Check. Read by the words alone: a stroke on the statement lies on no part, and the element keeps no step's check between checks.
- **Strokes on words go, the words stay marked**: a first-grader's waves and rings over the question covered it on the next step, while the marker alone says which words are the signs; the crossings on the parts stay, as they show the sifting. One event of the history, so the stage `app` keeps holds it with no store of its own, and moving on is not undone.
- **Taps for the program's marks, the pen's strokes on the parts scratch on every step**: a step is either judged by the program at once, its answer taps and choices, or its answer is a drawing checked by AI; a tap on a card says exactly which card, where a first-grader's cross, loop or tick can miss it or be read as another, and a crossed card faded under an even cross reads at a glance. So the reader knows no loop, cell, gap or outline, and one rule reads every stroke. The pen stays as scratch: a child thinks with it, and nothing it draws on a part is judged, nor makes a sheet with no other mark more than "empty". A stroke on a word still marks it, as the words carry no tap.
- **A second tap takes a tap back, and undo does not**: undo's event names the strokes it takes off and brings back, and a tap has none; a toggle under the finger is what a child expects of a button, and a cell of a table goes round as a paper one is filled in, ✓, then ✗, then empty. Marks fixed by moving on stay, as a stage's crossings stay.
- **A step's laid marks left out of its own judging**: they are what the step came to, not the learner's marks on a place it does not name; a later step that expects them reads them.
- **No ring on a place that only lacks its mark**: the ring would show the answer — a child who circled nothing would see the ring on the very card to circle —, while the step's words say what is missing.
- **`app`'s picture with the words' boxes**: the module's statement is already `app`'s picture on a task's paper, so a step looks like a task, one program lays the statement's print, and the element needs neither a second layout of text nor letters of its own; `app` keeps a stage's pictures of one size, so the panel stays under the strokes from step to step.
- **Marks by the part's ID, whatever the scene**: a later step of a stage may lay another scene with the same parts, and the kinds derive a part's ID from the scene, one ID one thing through a segment; marks kept by scene would drop a stage's rings that its later steps expect.
- **Marks along a part's outline**: a cube half hidden has a box that takes in its neighbours', and a mark on the box would veil and cross them; a gap turned round a dial has a box that takes in its neighbours too, and an arc over its top would lie flat across them, not from one hour to the next; the outline is the part as the widget says it, and a tap lands by it already.
- **A hint's part marked by the widget alone**: the widget outlines what its handle shows by the part's own shape and knows the captions it has written, so its tag «Hint» stands clear of them; the element knows the parts' boxes and no caption, and its outline and label doubled the widget's, the one word smudged over the other.

— *Rejected:*
- **the statement as the element's own text** — a second layout of the statement, its letters and the paper's width with no picture in the element, while `app` draws the same statement as a task's picture;
- **a ring on every wrong place, a missing mark's too** — it shows the answer;
- **the outline offset outwards for the rings, the cross at its centroid** — an L's offset needs clipping at its inner corner, where a wider stroke under the ring shows the same band, and an L's centroid falls on its neighbour;
- **a loop as an ellipse through the part's corners** — round a card it stands out onto the cards beside it and crosses their marks;
- **every ring 5 units out of its place** — round cells of a table that touch, two rings cross each other; **a ring on the cell's edge alone** — two neighbours marked wrong share one line, and which cell it rings is lost;
- **the marker only at Check, or `app` laying it in its picture** — no sign that a stroke counted till the verdict; a new picture for each stroke, from words whose marks only the element reads;
- **a tap on every part that holds no other** — the cards shown as a clue are crossed out too, and the child learns it only from the verdict; **the parts that take a tap read from the places the step expects** — a rule the lesson's author does not see, and `app` would hand the element its check twice;
- **a tap as an action of undo** — undo's event names strokes, and a tap has none; **a tap changing the widget's state** — the widget protocol knows no lesson's marks, and each kind would need a move of its own; **the pen's strokes on the parts read beside the taps, or on a step with no tap** — two answers to one step, a scribble would undo a tap, and a loop, a cross or a tick drawn by a first-grader is read wrongly where a tap is not;
- **the reader in `app`** — the strokes and the paper's units are the element's, and the parts are the host's; `app` would need both;
- **an outline of a hint's parts by the element, over the widget's** — two outlines and two labels of one part, and a label laid blind over the part's caption; **the element's outline alone, the widget's taken away** — boxes where the widget draws a figure's sides or a row as one, and a second way to show a part beside the tutor's `highlight`;
- **a new picture laying the paper at the start again, as another crop does** — the strokes of a stage would jump under the learner's eyes at each step;
- **the words kept as a property of the element beside the history, the strokes taken off by an erasing** — a second thing for `app` to keep and give back in order, and undo would bring the strokes back over the question; **kept words unread by Check** — the lesson's later steps expect the signs still marked, and none could be passed.

— *Consequence:* [architecture.md](architecture.md) — the reading of marks; `src/core/places.ts`, `src/core/markcheck.ts`, `src/core/tracing.ts`, `src/core/history.ts`, `src/core/work.ts`, `src/core/widget.ts`, `src/eval/sample.ts`, `src/element/rings.ts`, `src/element/index.ts`, `src/element/tracing.ts`, `src/element/widget.ts`, `src/element/labels.ts`, `src/element/interface.check.ts`.

**R96. On the last answer of a task of a module with options the consumer gives the options left as other options of the same statement, which stay open, and how the band stands, `optionTries`: "last" — the band `#EEF4FF` under its hairline `#CFE0FA`, each option not judged nor chosen white in a ring of the accent, inset 1.5 px, its words `#0058B8`, every one taking a tap —, or "spent" — the band `#F5F5F7`, every option at 0.4, the one judged "not_yet" orange and struck out, none taking a tap. Over the options, while they are open, a line of a pip for each answer, `tries` — the first used `#FF9500`, the second left a ring of the accent; all `#C7C7CC` on "spent" — and the consumer's words, `line`, `#0058B8` or `#636366`, 600, at 14/17 of the chips' letters; the paper grows by the line.**
- **What the consumer holds:** the options left, their order and the words are `app`'s, from the answer of `api`, which takes the wrong option out and shuffles the others; the element keeps no state of the last answer of its own, as it keeps no choice. Other options of the same statement drop the choice and the verdicts and keep the band open, a statement of its own drops `optionTries` too, and "spent" ends a check of the option chosen.
- **For a screen reader** the pips are hidden and the words describe the group of options, `aria-describedby`; on "spent" every option is `aria-disabled`.
- **In forced colours** the line is CanvasText on Canvas, its pips rings of CanvasText, the used one filled; on "spent" the words, the pips and the options GrayText, the struck-out one dashed as any "not_yet".

— *Why:* a wrong option leaves the row and the others move, so that a second tap aims at no remembered place, and the band says at a glance that one answer is left, then none. The words are the consumer's, as the goal's item on the sign is: they belong to the screen's language and to its card beside them, which the consumer words too. The pips and the words take a line of their own over the chips, so that no chip moves to make room for them across the band.

— *Rejected:* the element taking the wrong option out and shuffling the others itself — the order is the attempt's, the same on every device and at every read, and the consumer has it from `api`; words of the element's own labels — a second home for the words of the card beside them; the line inside the group of radio buttons — a child that is no option among the options, which the arrows walk; fading the band on "spent" by `data-solved` — that names a correct one, which a band used up has not.

— *Consequence:* `src/core/tracing.ts`, `src/element/index.ts`, `src/element/tracing.ts`, `src/element/interface.check.ts`; [architecture.md](architecture.md) — the task from paper.

## The samples page's languages

**R97. The samples page speaks English and Russian, the language of the device: the first of `navigator.languages` that its tables have, looked up by truncating the tag, and English for any other, chosen once as the page loads. Every word of the page is `page/texts.ts`'s, a table for each language with the same places, by the rules of translations the UI packages share; the page, its title and the element take the language as their `lang`. The notice stays the English text in force, under its gist in the page's language.**
- **The tables** — `WORDS` of `page/texts.ts`, `en` and `ru`: the template's words, what a form and the start lack, the notes of a closed purpose, the statements, where the file goes, the screen's words and those of an opened sample file. A phrase with a value is a function of named places; a count stands after a label and a colon, "strokes: 3", so no word takes a plural form. `wordsFor` looks the device's languages up in their order, and the modules of the page import the words of its language, `LANG` with them.
- **The template** — `page/index.html` holds the English words, `lang="en"`, for a reader of the template, and the words for a device where the script does not run in both languages, the Russian with its own `lang`. The script writes every word of the template again in the page's language, by an ID each has, and sets the page's `lang` and title.
- **The gist** — `LegalSet.gist` holds the passport's gist in English and in Russian, and the page shows the one of its language.
- **The emulators** — their devices are in English, so the drivers find the page and its buttons by the English words: the title, "Save the sample" and the row's "Pen", "Eraser" and "Undo".

— *Why:* spec's rules of translations of the UI packages — each package carries each interface language, `lang` on the element itself, lookup by truncating the tag with English the fallback —, and a volunteer whose device is in English reads the page in English. The device's language is the one the page knows of a person: the page keeps nothing, and asking for a language is one more step before the writing.

— *Rejected:*
- **a switch of language on the page** — one more step at the start, and the page remembers nothing to keep it;
- **the template in Russian, translated by the script for another device** — the fallback, English, would then be the template's second language, and a device where the script does not run would see Russian alone;
- **the words passed to the modules of the page as an argument** — every function of the markup, the start and the opened file would take the table, for one language that does not change while the page is open.

— *Consequence:* `page/texts.ts`, `page/index.html`, `page/main.ts`, `page/sets.ts`, `emulators/watch.ts`; [architecture.md](architecture.md) — the samples page's steps.

## The line marker of the first mistake

**R98. The line marker, `LineMarkerMark`, is the mark of the first mistake that the hint mode "Show where" brings: a yellow band under the whole line of the learner's strokes that the model's box lands on, under the ink, on a sheet and on a task from paper. A tap of the pen on it, or Enter and Space, sends `markpress`, and the element opens nothing itself: `app` opens the rung's words there.**
- **Its line.** It comes at a box alone; at a group it is a `TypeError`. The strokes its box takes by the snapping of marks give the line's band of height, and every stroke of the crop whose own height lies at least half within the band joins them; these are its `stroke_ids` (`lineOf` in `src/core/marks.ts`). With none taken it stands under the box itself: on a task from paper the mistake may be the photo's ink.
- **On a task from paper** its box is laid on the sheet by the crop's `sheetBox`. On a task of a module the model gives the box on the crop of the strokes alone, and `app` lays it on the crop of the work by `strokesBox`, which the work gives beside it, before it gives the marks.
- **The look.** From the line's leftmost stroke to its rightmost, never narrowed to a part of it, 8 CSS px past each side, 6 above and below, 44 high at least about its middle, its corners rounded, an edge at its foot that holds 3:1 against the sheet and any page's photo — all at any zoom. It lies on a layer of its own over the tracing paper and under the ink, its yellow multiplied, so that a print under it shows; under the ink, it does not fade under a stroke. The yellow is `--novatrail-canvas-line-marker`, `#ffeb99` by default, a lesson's marked word's, which `app` darkens while its pop-over is open. In forced colours it is an outline of `Highlight`, with no fill.
- **The press** is the drawing surface's, as a lesson's tap on a part, and the pen's alone: a press of the pen that came down on the marker and keeps within 10 CSS px writes no stroke and sends `markpress` from the host, bubbling and composed, its frozen detail the marker's index in `marks` and its rectangle in the viewport's CSS px; one that strays farther writes over the marker. Under the eraser, Select or the hand a press on it does what that tool does.
- **For a screen reader and the keyboard** it is a `<g role="button" tabindex="0">` by the name `app` gives, which Enter and Space press under any tool, on a layer of `role="none"`; the ring of its focus is the accent, `CanvasText` in forced colours.
- **A wavy line is no mark:** `api` sends none, and a `wavy_line` is a `TypeError` of its kind.

— *Why:* a model's box lands on the line of the first mistake, but which digit of it is wrong is not measured: so the marker covers the whole line, made of the strokes, says no more than is known, and opens the words where the child looks. The marker takes no pointer, so a consumer's `pointer-events: none` on the element still reaches every press. The pen's tap alone presses it, for a learner erases or selects the very strokes the marker lies under.

— *Rejected:*
- **a mark at the digit** — the box is no surer than the line;
- **the marker at the model's box alone** — a box drifts by up to half a line, and a marker under the strokes of its line stays under the mistake; the box is kept only where no stroke is;
- **the marker taking the pointer itself** — the consumer's `none` on the element would not stop its press, and a stroke begun on it would not write;
- **a tap of any tool pressing it** — a tap of the eraser on a dot of the marked line would open the hint and erase nothing;
- **the marker over the ink, as a frame is** — it would cover the line it asks the learner to read.

— *Revisit:* when `tutor`'s measurement tells the place of a mistake within a line — a mark narrower than the line.

— *Consequence:* `src/core/marks.ts`, `src/element/index.ts`, `src/element/marker.test.ts`; [architecture.md](architecture.md) — the work on the sheet and its history, accessibility.

## A task of a module on the tracing paper

**R99. A task of a module lies on the sheet as a task from paper does: a tracing paper whose picture is the module's statement, opaque, and on it, under the picture, the options of its choice, `options`, behind one button till pressed. A tap on an option tells `optiontap`, and the element shows as chosen, checked and judged what the consumer sets, `chosen`, `optionChecking` and `optionVerdicts`. Its work gives the crop of the strokes alone too, `strokes`, with its place on the crop of the work, `strokesBox`.**
- **The paper** is one whose `source` is `"module"`: its picture is the module's statement, which the consumer drew as text with the task's picture under it, and is the work's as a photo's crop is. It lies on white, never multiplied. Its sign says that it is a task of the module, and Recognise is out of sight whatever `reading` holds: the text is the module's already. A `source` absent is `"photo"`, and any other value a TypeError.
- **The goal's item:** a task the engine chose toward the learner's goal comes with `goal`, the item as the consumer words it in the element's language — "Goal 1 · Logic and reasoning", or the item alone once the goal holds it no more —, drawn on the sign after its words and a "·", in `#0058B8`, 6.07 to the sign's `#F2F2F2`: the sign one line no wider than the paper, or than its own words where the paper is narrower, the item alone giving way, cut short with "…". The sign is out of the accessibility tree, so the paper's grip is described by the item, `aria-describedby`. The consumer words it, not the element: the item's number and name are the profile's, which the element does not know, and a phone takes the item's short name. The same crop with another goal changes the sign alone, so a goal changed while the task is open neither moves the paper nor shuts its options. A goal on a photo's task, blank or not a text, is a TypeError.
- **The options** of a task whose answer slot is bound `choice` are `options`, their texts in the open view's order, on a paper whose `source` is `"module"` alone: buttons on the paper under its picture — a grey band at the paper's bottom, and in it white chips, their letters the statement's, centred, wrapping, the chosen one white on the accent —, a long text wrapping within its chip. The paper has the band's room from the start, its edge and its frame round both, and they move, scale and hide with it. They are laid out at the paper's own size, a CSS pixel a unit, their letters the consumer's `--novatrail-canvas-paper-letters` 400ths of its width, a number above 0, 15 by default and for any other value, read once a picture, as it is read, so that the paper's size and their layout agree till the next, each chip no smaller than 44 × 44 CSS px, but within the band's width, on the paper as it came — laid at the start or given by the consumer — at the sheet's own zoom, by a least size in the paper's units, so that a finger takes it whatever the consumer's letters, and the band is as tall whatever the learner zoomed or scaled first, and scaled to the screen with it: how they wrap, and how tall the band is, is the same at every zoom and scale of the learner's. The size is counted at once, before the paper is laid, and again where the element lays the paper smaller, the consumer gives it a scale or the window's width gives the sheet another size; but where the band would then reach over what the learner has written on the sheet under it, as in a window halved or a paper made smaller and opened again, the chips are as much smaller as leaves it in sight, in eighths of that size, down to what their letters take: a child misses their own working more than a few pixels of a chip. The band lies over the ink, so that no press in it writes, on an option or beside one, open or shut, and a stroke begun above it is kept to its edge; the tutor's drawing has it grey in its crop and no free room; the eraser, Select and the fingers' scroll work there as elsewhere. They are a group of radio buttons: one stop of Tab, at the chosen one, or the first, the arrow keys, Home and End moving the focus among them and choosing nothing, as the tool bar's tools, and the element scrolling as little as brings the one they come to into the paper's room; a press, Enter or Space sends `optiontap`, its detail `{ option }`, the index, frozen, the chosen one's too. The element shows as chosen only `chosen`, the index the consumer sets, `undefined` as a paper comes; a new crop, or other texts, drop it, the same texts again keep it. Options on a photo's task, fewer than two, a text empty or of white space alone, and an index outside them, or without them, are a TypeError. In forced colours they are buttons of the system's colours, the chosen one Highlight on a fill of Canvas.
- **Behind their button:** the band comes empty, as tall as it is open, but for a small round button in the middle of its last row at the right, 32 px at least, its icon a list alone; a press shows them in its place, tells nothing, moves neither the paper nor the sheet and takes its focus to them, with no scroll of the browser's: the element scrolls for the keyboard's press alone, to the option in focus where it is out of sight. They are laid out in the empty band unseen, `visibility: hidden`, out of the tab order and of the accessibility tree. The line of the last answer alone makes the band higher, open or shut. A new crop shuts them again. With `optionsOpen` they open once the paper is placed, with no button, for a learner who answers by a tap alone.
- **The verdicts**, `optionVerdicts`, the consumer's, one per option or empty: "correct" green with a tick, "not_yet" orange and struck out, the rest faded once one is correct; a judged option, and all once one is correct, are `aria-disabled`, named with the verdict, and tell no `optiontap`. In forced colours: Highlight, a dashed border, GrayText.
- **The check:** `optionChecking`, the consumer's, while it checks the option chosen by the key: that option, with no verdict yet, stays as chosen, in a ring of the accent 3 px wide, 3 px off it, in the option's units, whose opacity goes 0 to 1 and back in 1.2 s, ease-in-out, under `prefers-reduced-motion: no-preference`, and stands whole otherwise, 3:1 to the band at its fullest, in forced colours Highlight, whole and still; it is `aria-busy`, and no option tells `optiontap`, though none looks disabled. Its verdict, or a correct one, ends the wait though the consumer leaves it set; other options or a new paper come with it `false`.
- **The strokes alone:** `exportWork()` gives beside `png`, the crop with the paper's picture, `strokes`: the crop the screen's strokes make as a sheet's crop is made, the paper's among them while it is shown, with no picture and no options — the work a program checks by its key —, and `strokesBox`, that crop's place on the crop of the work: [ymin, xmin, ymax, xmax] in whole thousandths of its height and width, rounded outward and kept to 0–1000 with min < max (`boxWithin` of `src/core/crop.ts`). The two crops scale and pad each by its own strokes — the median height of their bundles, margins and the least side in px —, so the crop of the strokes may reach past the crop of the work, most where the paper is hidden and its strokes are out of it: what reaches past is cut. A box the model gives on the crop of the strokes lands on the crop of the work by it. A task from a photo has neither.
- **What `canvas` keeps:** nothing: the choice of an option is the consumer's, which sends it as the tapped option.

— *Why:* one sheet for every task: what a learner knows of a task from paper — the paper's moves, its scale, its hiding, the writing on it — holds for a module's too, and is written once. On the tracing paper the options keep the statement and its answers in one place, and as a part of it their moves, scale and hiding are not copied. They are laid out at the paper's own size because that size keeps the paper's strokes and counts in the work's context: one that changed with the zoom would move both. They wait behind a button so that the answers do not stand before the work, and the consumer judges a tap by the module's key with no model's call. Their room is there from the start, because a learner writes right under the paper, and a band that grew down as it opened covered what they had written. It is grey, for on white paper it would read as a place to write. The paper is opaque: its picture is text on white, the grid through it noise. A program checks the answer by its key on the strokes alone, so the picture stays out of their crop.

— *Rejected:*
- **a task of a module as the module's text laid out by `canvas`**, in place of a picture — the Check takes a picture of the statement, which the consumer would draw all the same, and two ways of drawing one statement could differ between the screen and the model;
- **the paper grown down as the options open**, and scaled down where it then ran past the room — it covered the work under it, moved the statement under the learner's eyes, and hung the chips' least size on when they opened;
- **the work moved down as the options open** — the strokes are where the learner put them, and the marks and the reading hang on their place;
- **the options' room left white** — a learner would write in it, and the options would lie over that;
- **the browser's own scroll to the option it gives the focus to** — it takes an option past the sheet's edge to the middle, so that the statement's beginning leaves, and knows nothing of the consumer's bars;
- **the options as `app`'s pop-over over the row** — away from the statement they answer; **as a component of `canvas` beside the tracing paper** — a second component of one picture, which would copy its moves, scale and hiding; **as a list over the sheet** — the same, and off the paper the learner moves;
- **the options laid out on the screen at its zoom** — how they wrap would change with the zoom, and the paper's size with it; **under the ink** — the canvas takes every press over it, and a press on an option would write;
- **the options shown as they come**, or **behind a tab at the side, cards face down, a drawer or a folded corner** — more to find, or to move out of the way, than one button; **a pill with words**, **a pop-over**, **a list** or **a grid** — a row more, off the paper, taller; **a module's paper multiplied** — the grid shows through its print;
- **the choice kept by `canvas`** — it holds no data, and the consumer sends the choice;
- **the check's wait as a card of reading, a spinner or no sign at all** — no model reads the option, a spinner is no wait of the interface, and a second of nothing looks like a tap lost; **the other options shown disabled** — the wait is short, and grey would flash on each tap; **the option itself pulsing faded** — its white words on the faded accent fall under the 4.5:1 of WCAG 1.4.3; **the ring in screen pixels** — small, it would cover the next options;
- **the goal's item on a second line, or a sign as wide as its words** — either hangs over the ink beside the paper.

— *Consequence:* `src/core/tracing.ts`, `src/core/submission.ts`, `src/core/crop.ts`, `src/element/tracing.ts`, `src/element/index.ts`, `src/element/labels.ts`; [architecture.md](architecture.md) — the task from paper.
