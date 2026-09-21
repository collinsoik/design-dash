import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { createGame, getGame, getDesigns, submitDesign, advanceGame } from "../apps/web/lib/api";

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });

test("game submission and statistics use the website origin and base path", async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return Response.json({});
  };

  await createGame();
  await getGame("1234");
  await submitDesign("1234", "roblox", [], "Test Studio");
  await advanceGame("1234", "test-presenter-token");
  await getDesigns("1234");

  assert.deepEqual(calls.map((call) => call.url), [
    "/games/design-dash/api/games",
    "/games/design-dash/api/games/1234",
    "/games/design-dash/api/games/1234/submit",
    "/games/design-dash/api/games/1234/advance",
    "/games/design-dash/api/games/1234/designs",
  ]);
  assert.ok(calls.every((call) => call.init?.cache === "no-store"));
  assert.equal(calls[2].init?.method, "POST");
  assert.deepEqual(JSON.parse(String(calls[2].init?.body)), {
    caseStudyId: "roblox", decisions: [], teamName: "Test Studio",
  });
});

test("a connection failure gives a retry message without retrying a submission", async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new TypeError("Failed to fetch"); };
  await assert.rejects(submitDesign("1234", "roblox", []), /Could not reach the game server/);
  assert.equal(calls, 1);
});

test("HTML gateway errors give a readable message instead of a JSON parsing error", async () => {
  globalThis.fetch = async () => new Response("<html>Bad gateway</html>", { status: 502 });
  await assert.rejects(getDesigns("1234"), /Could not reach the game server/);
});

test("game validation errors retain the server's explanation", async () => {
  globalThis.fetch = async () => Response.json({ error: "Game not found" }, { status: 404 });
  await assert.rejects(getGame("1234"), /Game not found/);
});
