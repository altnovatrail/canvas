import { expect, test } from "vitest";
import { hash } from "./csp.ts";
import { bundlePolicy, documents, listen } from "./widgets.ts";

test("serves spec's documents of the host's cases and the tests' own widget", () => {
  const served = documents();
  expect([...served.keys()]).toEqual([
    "/conformance/chatter.html",
    "/conformance/inside.html",
    "/conformance/landing.html",
    "/conformance/late.html",
    "/conformance/malformed.html",
    "/conformance/outside.html",
    "/conformance/silent.html",
    "/probe.html",
  ]);
  for (const { html, policy } of served.values()) {
    expect(html.match(/<script>/gi)?.length).toBe(1);
    expect(policy).toMatch(/^default-src 'none'; script-src 'sha256-/);
  }
});

test("gives each document the protocol's policy of a bundle, by its one script and its one look", () => {
  expect(bundlePolicy("<style>a{}</style><script>go()</script>")).toBe(
    `default-src 'none'; script-src ${hash("go()")}; style-src ${hash("a{}")}; base-uri 'none'; form-action 'none'`,
  );
  expect(bundlePolicy("<script></script>")).toBe(
    `default-src 'none'; script-src ${hash("")}; style-src 'none'; base-uri 'none'; form-action 'none'`,
  );
  expect(bundlePolicy("<p></p>")).toContain("script-src 'none'");
});

test("answers on an origin of its own a document under its policy, and nothing else", async () => {
  const { server, origin } = await listen();
  try {
    expect(origin).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    const page = await fetch(`${origin}/conformance/silent.html`);
    expect(page.status).toBe(200);
    expect(page.headers.get("content-security-policy")).toBe(
      documents().get("/conformance/silent.html")?.policy,
    );
    expect(await page.text()).toContain("<title>silent</title>");
    expect((await fetch(`${origin}/conformance/../package.json`)).status).toBe(404);
    expect((await fetch(`${origin}/probe.html`, { method: "POST" })).status).toBe(404);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
