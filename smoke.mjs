import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { build } from "esbuild";
await import("./build.mjs");
const html = readFileSync("dist/index.html", "utf8");
const { window } = new JSDOM(html, {
  url: "https://example.org/residents/",
  runScripts: "outside-only",
});
Object.assign(window, {
  fetch,
  Headers,
  Request,
  Response,
  TextEncoder,
  TextDecoder,
  structuredClone,
});
window.eval(readFileSync("dist/app.js", "utf8"));
await new Promise((r) => setTimeout(r, 100));
assert.ok(
  window.document.querySelector("form input[autocomplete=username]"),
  window.document.body.textContent,
);
window.close();
const built = await build({
  entryPoints: ["main.mjs"],
  bundle: true,
  write: false,
  plugins: [
    {
      name: "fake",
      setup(b) {
        b.onResolve({ filter: /^@supabase/ }, () => ({
          path: "mock",
          namespace: "mock",
        }));
        b.onLoad({ filter: /.*/, namespace: "mock" }, () => ({
          contents: "export const createClient=()=>window.mock",
        }));
      },
    },
  ],
});
for (const role of ["office", "manager", "supplier"]) {
  const { window: w } = new JSDOM(html, {
    url: "https://example.org/residents/",
    runScripts: "outside-only",
  });
  w.mock = {
    auth: {
      getSession: () => ({ data: { session: {} } }),
      onAuthStateChange() {},
    },
    storage: { from: () => ({}) },
    rpc: (name, args) => ({
      data:
        name === "kupa_access"
          ? role
          : name === "bartler_month"
            ? { role, events: [], status: "preparing" }
            : {
                history: ["5787-05"],
                read: { rows: [{ last: "בדיקה" }], rev: 1 },
                search: [{ key:"test-resident", full: "בדיקה", first:"תושב", last:"בדיקה", tel:"0500000010", address:"דוגמה 1"}],
                beneficiary_status:{active:false},
                beneficiary_list:[],
              }[args.op],
    }),
  };
  w.eval(built.outputFiles[0].text);
  await new Promise((r) => setTimeout(r, 30));
  const body = w.document.body.textContent;
  if (
    role === "supplier" ||
    (role === "manager" && w.document.title.includes("תושבי"))
  )
    assert.match(body, /אין לחשבון/);
  else {
    assert.match(body, /בדיקה/);
    assert.match(body,/פרטים חסרים/);
    const edit=[...w.document.querySelectorAll("button")].find(b=>b.textContent==="פרטים ועריכה");
    edit.click();
    assert.match(w.document.body.textContent,/עריכת תושב/);
    await new Promise(r=>setTimeout(r,20));
    assert.ok([...w.document.querySelectorAll("button")].some(b=>b.textContent==="שיוך כנתמך"));
    assert.ok([...w.document.querySelectorAll("input")].some(i=>i.value==="תושב"));

    if (w.document.title.includes("נתמכים")) assert.match(body, /שבט תשפ״ז/);
  }
  w.close();
}
console.log("Built login and role screens passed");
