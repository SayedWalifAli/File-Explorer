import { promises as fs } from "node:fs";
import path from "node:path";
import { initialTree, seedDocuments } from "./seed.js";

const DATA_DIR = path.resolve("data");
const DOCS_DIR = path.resolve("documents");
const TREE_FILE = path.join(DATA_DIR, "tree.json");

export async function ensureStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(DOCS_DIR, { recursive: true });

  try {
    await fs.access(TREE_FILE);
  } catch {
    await writeTree(initialTree);
  }

  await Promise.all(
    seedDocuments.map(async (doc) => {
      const target = path.join(DOCS_DIR, doc.filename);
      try {
        await fs.access(target);
      } catch {
        await fs.writeFile(target, doc.content, "utf8");
      }
    })
  );
}

export async function readTree() {
  const raw = await fs.readFile(TREE_FILE, "utf8");
  return JSON.parse(raw);
}

export async function writeTree(tree) {
  await fs.writeFile(TREE_FILE, `${JSON.stringify(tree, null, 2)}\n`, "utf8");
}

export async function readDocument(filename) {
  if (!isSafeMarkdownFilename(filename)) {
    const error = new Error("Invalid filename");
    error.statusCode = 400;
    throw error;
  }

  return fs.readFile(path.join(DOCS_DIR, filename), "utf8");
}

export async function createFile(tree, parentId, name, content = "", options = {}) {
  const docsDir = options.docsDir === undefined ? DOCS_DIR : options.docsDir;
  const cleanName = normaliseMarkdownFilename(name);
  const parent = findNode(tree, parentId);

  if (!parent || parent.type !== "folder") {
    const error = new Error("Parent folder was not found");
    error.statusCode = 404;
    throw error;
  }

  ensureUniqueSibling(parent, cleanName);
  ensureUniqueFilename(tree, cleanName);

  const node = {
    id: uniqueId("file"),
    name: cleanName,
    type: "file",
    filename: cleanName
  };

  if (docsDir) {
    const target = path.join(docsDir, cleanName);
    await fs.writeFile(target, content || defaultMarkdownContent(cleanName), { encoding: "utf8", flag: "wx" });
  }

  parent.children.push(node);
  sortChildren(parent);
  return node;
}

export function isSafeMarkdownFilename(filename) {
  return (
    typeof filename === "string" &&
    filename.endsWith(".md") &&
    filename === path.basename(filename) &&
    !filename.includes("..")
  );
}

export function createFolder(tree, parentId, name) {
  const cleanName = normaliseFolderName(name);
  const parent = findNode(tree, parentId);

  if (!parent || parent.type !== "folder") {
    const error = new Error("Parent folder was not found");
    error.statusCode = 404;
    throw error;
  }

  ensureUniqueSibling(parent, cleanName);

  const node = {
    id: uniqueId("folder"),
    name: cleanName,
    type: "folder",
    children: []
  };

  parent.children.push(node);
  sortChildren(parent);
  return node;
}

export async function renameNode(tree, nodeId, name, options = {}) {
  const docsDir = options.docsDir === undefined ? DOCS_DIR : options.docsDir;
  const node = findNode(tree, nodeId);

  if (!node) {
    const error = new Error("Node to rename was not found");
    error.statusCode = 404;
    throw error;
  }

  const parent = findParent(tree, nodeId);
  const cleanName = node.type === "file" ? normaliseMarkdownFilename(name) : normaliseFolderName(name);

  if (parent) ensureUniqueSibling(parent, cleanName, nodeId);

  if (node.type === "file") {
    if (node.filename !== cleanName) {
      ensureUniqueFilename(tree, cleanName, nodeId);
      if (docsDir) {
        await fs.rename(path.join(docsDir, node.filename), path.join(docsDir, cleanName));
      }
    }
    node.filename = cleanName;
  }

  node.name = cleanName;
  if (parent) sortChildren(parent);
  return node;
}

export async function deleteNode(tree, nodeId, options = {}) {
  if (nodeId === tree.id) {
    const error = new Error("The root folder cannot be deleted");
    error.statusCode = 400;
    throw error;
  }

  const docsDir = options.docsDir === undefined ? DOCS_DIR : options.docsDir;
  const parent = findParent(tree, nodeId);

  if (!parent) {
    const error = new Error("Node to delete was not found");
    error.statusCode = 404;
    throw error;
  }

  const index = parent.children.findIndex((child) => child.id === nodeId);
  const [node] = parent.children.splice(index, 1);
  const filenames = collectFilenames(node);

  if (docsDir) {
    await Promise.all(
      filenames.map(async (filename) => {
        try {
          await fs.unlink(path.join(docsDir, filename));
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
      })
    );
  }

  return node;
}

export function moveNode(tree, nodeId, destinationId) {
  if (nodeId === tree.id) {
    const error = new Error("The root folder cannot be moved");
    error.statusCode = 400;
    throw error;
  }

  const destination = findNode(tree, destinationId);
  if (!destination || destination.type !== "folder") {
    const error = new Error("Destination folder was not found");
    error.statusCode = 404;
    throw error;
  }

  const sourceParent = findParent(tree, nodeId);
  if (!sourceParent) {
    const error = new Error("Node to move was not found");
    error.statusCode = 404;
    throw error;
  }

  const sourceIndex = sourceParent.children.findIndex((child) => child.id === nodeId);
  const [node] = sourceParent.children.splice(sourceIndex, 1);

  if (node.type === "folder" && containsNode(node, destinationId)) {
    sourceParent.children.splice(sourceIndex, 0, node);
    const error = new Error("A folder cannot be moved into itself or one of its descendants");
    error.statusCode = 400;
    throw error;
  }

  if (destination.children.some((child) => child.id !== node.id && child.name.toLowerCase() === node.name.toLowerCase())) {
    sourceParent.children.splice(sourceIndex, 0, node);
    const error = new Error("The destination already contains an item with this name");
    error.statusCode = 409;
    throw error;
  }

  destination.children.push(node);
  sortChildren(sourceParent);
  sortChildren(destination);
  return node;
}

export function findNode(node, id) {
  if (node.id === id) return node;
  if (node.type !== "folder") return null;

  for (const child of node.children) {
    const found = findNode(child, id);
    if (found) return found;
  }

  return null;
}

function findParent(node, id) {
  if (node.type !== "folder") return null;
  if (node.children.some((child) => child.id === id)) return node;

  for (const child of node.children) {
    const parent = findParent(child, id);
    if (parent) return parent;
  }

  return null;
}

function containsNode(node, id) {
  if (node.id === id) return true;
  if (node.type !== "folder") return false;
  return node.children.some((child) => containsNode(child, id));
}

function sortChildren(folder) {
  folder.children.sort((a, b) => {
    if (a.type !== b.type) return a.type === "folder" ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
  });
}

function collectFilenames(node) {
  if (node.type === "file") return [node.filename];
  return node.children.flatMap(collectFilenames);
}

function ensureUniqueSibling(parent, name, ignoredId = "") {
  if (parent.children.some((child) => child.id !== ignoredId && child.name.toLowerCase() === name.toLowerCase())) {
    const error = new Error("A node with this name already exists in the destination folder");
    error.statusCode = 409;
    throw error;
  }
}

function ensureUniqueFilename(tree, filename, ignoredId = "") {
  const existing = collectFileNodes(tree).find(
    (node) => node.id !== ignoredId && node.filename.toLowerCase() === filename.toLowerCase()
  );

  if (existing) {
    const error = new Error("A Markdown file with this filename already exists");
    error.statusCode = 409;
    throw error;
  }
}

function collectFileNodes(node) {
  if (node.type === "file") return [node];
  return node.children.flatMap(collectFileNodes);
}

function normaliseMarkdownFilename(name) {
  const rawName = String(name ?? "").trim().replace(/\s+/g, "-");
  const cleanName = rawName.endsWith(".md") ? rawName : `${rawName}.md`;

  if (!isSafeMarkdownFilename(cleanName) || cleanName.length > 100) {
    const error = new Error("File names must be safe Markdown filenames ending in .md");
    error.statusCode = 400;
    throw error;
  }

  if (!/^[a-zA-Z0-9._-]+\.md$/.test(cleanName)) {
    const error = new Error("File names can only contain letters, numbers, dots, underscores, and dashes");
    error.statusCode = 400;
    throw error;
  }

  return cleanName;
}

function normaliseFolderName(name) {
  const cleanName = String(name ?? "").trim().replace(/\s+/g, "-");
  if (!cleanName || cleanName.length > 80) {
    const error = new Error("Folder names must be between 1 and 80 characters");
    error.statusCode = 400;
    throw error;
  }

  if (!/^[a-zA-Z0-9._-]+$/.test(cleanName)) {
    const error = new Error("Folder names can only contain letters, numbers, dots, underscores, and dashes");
    error.statusCode = 400;
    throw error;
  }

  return cleanName;
}

function defaultMarkdownContent(filename) {
  const title = filename.replace(/\.md$/i, "").replace(/[-_]+/g, " ");
  return `# ${title}\n\nStart writing ${filename} here.\n`;
}

function uniqueId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
