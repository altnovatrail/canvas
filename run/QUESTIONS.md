# QUESTIONS.md — questions to the author of `canvas`

Table 3 of [RUN.md](../RUN.md): the author's open questions that tasks leave (R153 spec, R160 spec).

- Never read whole: take the rows the task and its sections name — `grep -n '^| В80 ' run/QUESTIONS.md`.
- A row is a question a task leaves open (RUN.md rule 9). Record the author's answer where it belongs — the task, a document or [DEBT.md](DEBT.md) — and delete the row.
- A row whose question opens with the mark «For spec's registers» is for `spec`: its session finds it on `main` by `just inbox` (R81 spec; RULES.md, Across repositories). It leaves once `spec` has recorded it and `canvas` has moved to the tag with the answer: the task that rests on it names its number.

## Table 3. Questions to the author

Numbers are not reused: next — В92.

| ID | Question | From | Options | Recommendation |
|---|---|---|---|---|
| В89 | «For spec's registers». `canvas` raised `playwright` to 1.65.1 ahead of spec's template for the kind `typescript`: its `.devcontainer/Dockerfile` copies the browsers from `mcr.microsoft.com/playwright:v1.65.1-noble@sha256:1507cbfc550a63a6b7396791ca4f00df17beb56342d2447b3f106c306f525579` with Chrome Headless Shell 1255, which 1.65.1's `browsers.json` names — WebKit 2388 and Firefox 1572 stay, and `nativeDeps.ts` is 1.65.0's —, while `repo-template/kinds/typescript.Dockerfile` still has v1.65.0 and 1254, so `new-repo-draft` at the next tag would take `canvas` back to a browser its package does not find | Dependabot #148 | (a) spec raises the template's image, digest and revision to these; (b) `canvas` keeps its lines by hand over each move to a tag | (a): the package and the browsers move together only where the template moves them |
