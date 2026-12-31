// What "Find tools for me" suggests. Run with: node tests/tools.mjs
import assert from "node:assert/strict";
import { Tools } from "../sennit/modules/Tools.sys.mjs";

const ids = (answers, made) => Tools.suggest(answers, made).map(({ tool }) => tool.id);
const known = Object.values(Tools.QUESTIONS).flatMap(({ answers }) => Object.keys(answers));

assert.deepEqual(ids({}), [], "no answer, no suggestion");
assert.deepEqual(ids({ goals: ["compare"], interests: ["music"], roles: ["development"] }), ["split", "space", "timer"], "what helps today, then what they enjoy, then what they do");
assert.deepEqual(Tools.suggest({ goals: ["later"], roles: ["study"] })[0].why, ["Come back later", "Study"], "the reason names every answer once");
assert.deepEqual(ids({ interests: ["travel"] }, { refused: ["split"] }), ["until", "zones"], "a refused one stays away");
assert.deepEqual(ids({ roles: ["design"] }, { placed: ["timer"] }), ["timer", "split", "collections"], "what was placed stays when the answers change");
assert.equal(ids(Object.fromEntries(Object.entries(Tools.QUESTIONS).map(([name, { answers }]) => [name, Object.keys(answers)]))).length, 3);
for (const answer of known) {
  assert.ok(Tools.TOOLS.some(tool => tool.for.includes(answer)), `${answer} leads to a tool`);
}
for (const tool of Tools.TOOLS) {
  assert.ok(tool.for.every(answer => known.includes(answer)), `${tool.id} fits only answers that can be given`);
}
console.log("PASS tools: reasons, order, three at most, refused and placed ones");
