import assert from "node:assert/strict";
import test from "node:test";
import { createFile, createFolder, deleteNode, moveNode, renameNode } from "../src/store.js";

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

test("createFile adds .md and sorts files alphanumerically", async () => {
  const tree = folder("root", "300-product", [
    folder("docs", "docs", [file("b", "b-10.md"), file("a", "b-2.md")])
  ]);

  const created = await createFile(tree, "docs", "b-1", "", { docsDir: null });

  assert.equal(created.name, "b-1.md");
  assert.deepEqual(
    tree.children[0].children.map((child) => child.name),
    ["b-1.md", "b-2.md", "b-10.md"]
  );
});

test("renameNode updates file names and keeps siblings sorted", async () => {
  const tree = folder("root", "300-product", [
    folder("docs", "docs", [file("file-a", "300-z.md"), file("file-b", "300-b.md")])
  ]);

  const renamed = await renameNode(tree, "file-a", "300-a", { docsDir: null });

  assert.equal(renamed.filename, "300-a.md");
  assert.deepEqual(
    tree.children[0].children.map((child) => child.name),
    ["300-a.md", "300-b.md"]
  );
});

test("deleteNode removes folders and their children from the tree", async () => {
  const tree = folder("root", "300-product", [
    folder("docs", "docs", [folder("nested", "nested", [file("doc", "doc.md")])])
  ]);

  const deleted = await deleteNode(tree, "docs", { docsDir: null });

  assert.equal(deleted.name, "docs");
  assert.equal(tree.children.length, 0);
});
