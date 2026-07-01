import assert from "node:assert/strict";
import test from "node:test";
import { createFolder, moveNode } from "../src/store.js";

const file = (id, name) => ({ id, name, type: "file", filename: name });
const folder = (id, name, children = []) => ({ id, name, type: "folder", children });

test("createFolder adds a normalised folder under the selected parent", () => {
  const tree = folder("root", "300-product", [folder("product-a", "310-product-a")]);

  const created = createFolder(tree, "product-a", "313 epic c");

  assert.equal(created.name, "313-epic-c");
  assert.equal(tree.children[0].children[0], created);
});

test("moveNode moves files between folders", () => {
  const tree = folder("root", "300-product", [
    folder("source", "source", [file("doc", "doc.md")]),
    folder("destination", "destination")
  ]);

  moveNode(tree, "doc", "destination");

  assert.equal(tree.children[0].children.length, 0);
  assert.equal(tree.children[1].children[0].name, "doc.md");
});

test("moveNode prevents moving a folder into its own descendant", () => {
  const tree = folder("root", "300-product", [
    folder("parent", "parent", [folder("child", "child")])
  ]);

  assert.throws(() => moveNode(tree, "parent", "child"), /descendants/);
  assert.equal(tree.children[0].id, "parent");
});
