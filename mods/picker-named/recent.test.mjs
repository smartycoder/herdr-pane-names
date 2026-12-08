// Tests for recent.js (pure, no Herdr runtime):
//   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test recent.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { recentAgents, recentTitle, ago } from "./recent.js";

const agent = (address, since) => ({ address, since });
const live = [agent("t1", 1000), agent("t2", 4000), agent("t3", 3000), agent("t4", 2000)];
const addrs = (list) => list.map((a) => a.address);

test("agents come newest activity first, not in the agents list order", () => {
  assert.deepEqual(addrs(recentAgents(live, null)), ["t2", "t3", "t4", "t1"]);
});

test("the agent you are on is left out", () => {
  assert.deepEqual(addrs(recentAgents(live, "t2")), ["t3", "t4", "t1"]);
});

test("agents whose activity time is unknown are left out", () => {
  const some = [agent("t1", 1000), agent("t2", null), { address: "t3" }];
  assert.deepEqual(addrs(recentAgents(some, null)), ["t1"]);
});

test("at most n agents are returned", () => {
  assert.deepEqual(addrs(recentAgents(live, null, 2)), ["t2", "t3"]);
});

test("n counts only shown agents, after leaving out the current one", () => {
  assert.deepEqual(addrs(recentAgents(live, "t2", 2)), ["t3", "t4"]);
});

test("up to 10 agents by default", () => {
  const many = Array.from({ length: 12 }, (_, i) => agent(`t${i}`, i));
  assert.equal(recentAgents(many, null).length, 10);
});

test("the agents list itself is not reordered", () => {
  const list = [...live];
  recentAgents(list, null);
  assert.deepEqual(addrs(list), ["t1", "t2", "t3", "t4"]);
});

test("a missing agents list gives no recent agents", () => {
  assert.deepEqual(recentAgents(undefined, null), []);
});

test("the agent objects themselves are returned, for the rows to read", () => {
  assert.equal(recentAgents(live, null)[0], live[1]);
});

const MIN = 60_000;
const NOW = 1_800_000_000_000;

test("under a minute ago is now", () => {
  assert.equal(ago(NOW - 59_000, NOW), "now");
});

test("minutes under an hour", () => {
  assert.equal(ago(NOW - MIN, NOW), "1 min");
  assert.equal(ago(NOW - 59 * MIN - 59_000, NOW), "59 min");
});

test("hours under a day", () => {
  assert.equal(ago(NOW - 60 * MIN, NOW), "1 h");
  assert.equal(ago(NOW - 24 * 60 * MIN + 1, NOW), "23 h");
});

test("days from a day on", () => {
  assert.equal(ago(NOW - 24 * 60 * MIN, NOW), "1 d");
  assert.equal(ago(NOW - 9 * 24 * 60 * MIN, NOW), "9 d");
});

test("a time ahead of the clock (another machine's clock) is now", () => {
  assert.equal(ago(NOW + 5 * MIN, NOW), "now");
});

test("an unknown time gives no text", () => {
  assert.equal(ago(null, NOW), "");
});

const shown = { space_name: "Shop", tab_name: "checkout", title: "Retry failed payments" };

test("a recent row is titled space / tab / pane name", () => {
  assert.equal(recentTitle(shown, "retries"), "Shop / checkout / retries");
});

test("without a pane name the terminal title (the Claude session's name) stands in", () => {
  assert.equal(recentTitle(shown, ""), "Shop / checkout / Retry failed payments");
});

test("with neither name nor title only space / tab is left", () => {
  assert.equal(recentTitle({ ...shown, title: "  " }, null), "Shop / checkout");
});

test("names are trimmed", () => {
  assert.equal(recentTitle(shown, "  retries "), "Shop / checkout / retries");
});
