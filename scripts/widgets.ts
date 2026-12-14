// The widgets' domain of the element's tests in the three engines: an origin of its own on this
// machine, beside the runner's page, that serves spec's conformance documents of the host's cases
// and the tests' own widget, each under the policy the protocol gives a bundle — its one script and
// its one look by their hashes, nothing to load. Vitest starts it before the browser projects as a
// global setup, and gives its origin to the tests, which put it into the page's frame-src: the
// sandboxed iframe's origin is opaque, so the element tells its widget by the port alone, as it
// must on the widgets' real domain.

import { readdirSync, readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { hash } from "./csp.ts";

/** Where the package of spec's types keeps the documents of the host's cases. */
const SPEC_DOCUMENTS = fileURLToPath(
  new URL(
    "../node_modules/@altnovatrail/spec/widget-protocol/conformance/documents/",
    import.meta.url,
  ),
);

/**
 * The tests' own widget, of the kind `probe`: a widget that speaks every message the host takes —
 * ready with one part, a state for each press on its document and each view, parts and size at a
 * call, and its part "a" at the box `a` of the scene a view's step lays, where it gives one — and
 * answers the calls `echo`, what it was told, `move`, a move of the tutor, `grow`, a new
 * size and parts, `row`, three beads with a gap between each two and, with `under`, a second row
 * of two beads under the first two, `hold`, its parts moving till another call lays them, and
 * `refuse`; any other handle
 * is an error of JSON-RPC.
 */
const PROBE_STYLE = "html, body { margin: 0; height: 100%; background: #cde; }";
const PROBE_SCRIPT = `let port;
let version = 0;
let told = {};
let moves = 0;
const send = (message) => port.postMessage({ jsonrpc: "2.0", ...message });
const state = (event) => {
  version += 1;
  send({ method: "state", params: { version, state: { moves, view: told.view ?? null }, event } });
};
addEventListener("pointerdown", (event) => {
  if (port === undefined) return;
  moves += 1;
  state({ by: "learner", move: { x: Math.round(event.clientX), y: Math.round(event.clientY), type: event.pointerType } });
});
addEventListener("message", (event) => {
  if (event.source !== parent || event.data?.method !== "connect" || port !== undefined) return;
  port = event.ports[0];
  port.onmessage = ({ data }) => {
    const { id, method, params } = data;
    if (method === "init") {
      told = { ...params };
      version = params.resume?.version ?? 0;
      const parts = [{ id: "a", label: "Cell A", box: { x: 10, y: 20, width: 30, height: 40 }, changed: 0 }];
      send({ id, result: { protocol: params.protocol, kind: "probe", kind_version: "1.0", version, parts, size: { ratio: 2 } } });
    } else if (method === "mode" || method === "settings") {
      told = { ...told, ...params };
    } else if (method === "view") {
      told = { ...told, view: params };
      state({ by: "walkthrough", ...params });
      const segment = told.segment ?? {};
      const box = segment.scenes?.[segment.steps?.[params.step]?.scene]?.a;
      if (box !== undefined) {
        send({ method: "parts", params: { version, moving: true } });
        send({ method: "parts", params: { version, parts: [{ id: "a", label: "Cell A", box, changed: version }] } });
      }
    } else if (method === "call") {
      const done = (value) => send({ id, result: { outcome: "done", version, ...(value === undefined ? {} : { value }) } });
      if (params.handle === "echo") done({ told, batch: params.batch, version: params.version });
      else if (params.handle === "move") {
        moves += 1;
        state({ by: "tutor", move: params.arguments });
        done();
      } else if (params.handle === "grow") {
        send({ method: "parts", params: { version, moving: true } });
        send({ method: "size", params: { version, size: { width: 400, height: 400 } } });
        send({ method: "parts", params: { version, parts: [{ id: "b", label: "Cell B", box: { x: 0, y: 0, width: 400, height: 400 }, outline: [[{ x: 0, y: 0 }, { x: 400, y: 0 }, { x: 0, y: 400 }]], changed: version }] } });
        done();
      } else if (params.handle === "row") {
        const at = (id, label, x, width) => ({ id, label, box: { x, y: 20, width, height: 30 }, changed: version });
        const row = [at("b1", "Bead 1", 10, 30), at("g12", "Gap", 40, 6), at("b2", "Bead 2", 46, 30), at("g23", "Gap", 76, 6), at("b3", "Bead 3", 82, 30)];
        if (params.arguments?.under) row.push(...[at("c1", "Bead 4", 10, 30), at("c2", "Bead 5", 46, 30)].map((part) => ({ ...part, box: { ...part.box, y: 70 } })));
        send({ method: "parts", params: { version, moving: true } });
        send({ method: "parts", params: { version, parts: row } });
        done();
      } else if (params.handle === "hold") {
        send({ method: "parts", params: { version, moving: true } });
        done();
      } else if (params.handle === "refuse") {
        send({ id, result: { outcome: "refused", version, reason: "no-part" } });
      } else {
        send({ id, error: { code: -32601, message: "no such handle" } });
      }
    }
  };
});`;
const PROBE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>probe</title>
<style>${PROBE_STYLE}</style>
</head>
<body>
<script>${PROBE_SCRIPT}</script>
</body>
</html>
`;

/** A document the domain serves, and the policy it goes out under. */
export interface Served {
  readonly html: string;
  readonly policy: string;
}

/** The text of a document's one element of a tag, or none. */
function textOf(html: string, tag: "script" | "style"): string | undefined {
  return new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(html)?.[1];
}

/** The protocol's policy of a bundle, by its one script and its one look, or none of the latter. */
export function bundlePolicy(html: string): string {
  const script = textOf(html, "script");
  const style = textOf(html, "style");
  return [
    "default-src 'none'",
    `script-src ${script === undefined ? "'none'" : hash(script)}`,
    `style-src ${style === undefined ? "'none'" : hash(style)}`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

/** What the domain serves, by path: spec's documents under /conformance/, and /probe.html. */
export function documents(folder = SPEC_DOCUMENTS): ReadonlyMap<string, Served> {
  const served = new Map<string, Served>();
  for (const name of readdirSync(folder)
    .filter((each) => each.endsWith(".html"))
    .sort()) {
    const html = readFileSync(`${folder}${name}`, "utf8");
    served.set(`/conformance/${name}`, { html, policy: bundlePolicy(html) });
  }
  served.set("/probe.html", { html: PROBE, policy: bundlePolicy(PROBE) });
  return served;
}

/** The domain on 127.0.0.1, at a port the system gives: its server and its origin. */
export async function listen(
  served: ReadonlyMap<string, Served> = documents(),
): Promise<{ readonly server: Server; readonly origin: string }> {
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
    const document = served.get(path);
    if (request.method !== "GET" || document === undefined) {
      response.writeHead(404, { "Content-Type": "text/plain" }).end("not found");
      return;
    }
    response
      .writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": document.policy,
        "Cache-Control": "no-store",
      })
      .end(document.html);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return { server, origin: `http://127.0.0.1:${port}` };
}

declare module "vitest" {
  export interface ProvidedContext {
    /** The origin of the widgets' domain of the tests. */
    widgets: string;
  }
}

/** Vitest's global setup: the domain up before the tests, its origin given them, down after. */
export default async function setup({
  provide,
}: {
  provide: (key: "widgets", value: string) => void;
}): Promise<() => Promise<void>> {
  const { server, origin } = await listen();
  provide("widgets", origin);
  return () => new Promise<void>((resolve) => server.close(() => resolve()));
}
