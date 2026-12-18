// Run with: node test/i18n.cjs
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const read = file => readFileSync(`${__dirname}/../web/${file}`, "utf8");
const context = vm.createContext({
  document: { title: "我的用量", documentElement: {} },
  navigator: { language: "es-PE" },
  window: {}, parent: { document: { documentElement: {} } },
});
const catalog = vm.runInContext(read("i18n.js") + "\nmessages;", context);
const slots = text => (text.match(/\{\d+\}/g) || []).sort();
for (const [key, pair] of Object.entries(catalog)) {
  assert.equal(pair.length, 2, key);
  for (const text of pair) {
    assert.ok(text.trim(), key);
    assert.deepEqual(slots(text), slots(key), key);
  }
}
for (const file of ["admin.html", "me.html"]) {
  const html = read(file);
  assert.ok(html.includes('<script src="i18n.js"></script>'));
  for (const [, literal] of html.matchAll(/\btxt\(("(?:[^"\\]|\\.)*")/g)) {
    assert.ok(Object.hasOwn(catalog, JSON.parse(literal)), `${file}: ${literal}`);
  }
}
assert.equal(context.document.title, "Mi consumo");
assert.equal(context.txt("编辑用户：{0}", "用户{1}"), "Editar usuario: 用户{1}");
assert.equal(context.errorText("API Key 无效"), "Clave API no válida.");
context.parent.document.documentElement.lang = "en-GB";
context.setLanguage();
assert.equal(context.document.title, "My usage");
context.parent.document.documentElement.lang = "zh-CN";
context.setLanguage();
assert.equal(context.document.title, "我的用量");
