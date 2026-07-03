import http from "node:http";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createFile,
  createFolder,
  deleteNode,
  ensureStore,
  findNode,
  moveNode,
  readDocument,
  readTree,
  renameNode,
  writeTree
} from "./store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../public");
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";

await ensureStore();

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (url.pathname === "/api/tree" && req.method === "GET") {
      return sendJson(res, await readTree());
    }

    if (url.pathname === "/api/folders" && req.method === "POST") {
      const body = await readJson(req);
      const tree = await readTree();
      const folder = createFolder(tree, body.parentId, body.name);
      await writeTree(tree);
      return sendJson(res, { folder, tree }, 201);
    }

    if (url.pathname === "/api/files" && req.method === "POST") {
      const body = await readJson(req);
      const tree = await readTree();
      const file = await createFile(tree, body.parentId, body.name, body.content);
      await writeTree(tree);
      return sendJson(res, { file, tree }, 201);
    }

    if (url.pathname === "/api/move" && req.method === "POST") {
      const body = await readJson(req);
      const tree = await readTree();
      const node = moveNode(tree, body.nodeId, body.destinationId);
      await writeTree(tree);
      return sendJson(res, { node, tree });
    }

    if (url.pathname.startsWith("/api/nodes/") && req.method === "PATCH") {
      const body = await readJson(req);
      const tree = await readTree();
      const node = await renameNode(tree, decodeURIComponent(url.pathname.replace("/api/nodes/", "")), body.name);
      await writeTree(tree);
      return sendJson(res, { node, tree });
    }

    if (url.pathname.startsWith("/api/nodes/") && req.method === "DELETE") {
      const tree = await readTree();
      const node = await deleteNode(tree, decodeURIComponent(url.pathname.replace("/api/nodes/", "")));
      await writeTree(tree);
      return sendJson(res, { node, tree });
    }

    if (url.pathname.startsWith("/api/documents/") && req.method === "GET") {
      const filename = decodeURIComponent(url.pathname.replace("/api/documents/", ""));
      const content = await readDocument(filename);
      return sendJson(res, { filename, content });
    }

    if (url.pathname.startsWith("/api/nodes/") && req.method === "GET") {
      const tree = await readTree();
      const node = findNode(tree, decodeURIComponent(url.pathname.replace("/api/nodes/", "")));
      if (!node) return sendJson(res, { error: "Node not found" }, 404);
      return sendJson(res, node);
    }

    return serveStatic(url.pathname, res);
  } catch (error) {
    const statusCode = error.statusCode || 500;
    sendJson(res, { error: statusCode === 500 ? "Unexpected server error" : error.message }, statusCode);
    if (statusCode === 500) console.error(error);
  }
});

server.listen(port, host, () => {
  console.log(`File explorer running at http://${host}:${port}`);
});

async function serveStatic(pathname, res) {
  const cleanPath = pathname === "/" ? "/index.html" : pathname;
  const target = path.resolve(publicDir, `.${decodeURIComponent(cleanPath)}`);

  if (!target.startsWith(publicDir)) {
    return sendText(res, "Not found", 404);
  }

  try {
    const body = await fs.readFile(target);
    sendBuffer(res, body, contentType(target));
  } catch {
    sendText(res, "Not found", 404);
  }
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");

  try {
    return JSON.parse(raw || "{}");
  } catch {
    const error = new Error("Request body must be valid JSON");
    error.statusCode = 400;
    throw error;
  }
}

function sendJson(res, body, statusCode = 200) {
  sendText(res, JSON.stringify(body), statusCode, "application/json; charset=utf-8");
}

function sendText(res, body, statusCode = 200, type = "text/plain; charset=utf-8") {
  res.writeHead(statusCode, {
    "Content-Type": type,
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function sendBuffer(res, body, type) {
  res.writeHead(200, {
    "Content-Type": type,
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function contentType(filePath) {
  const extension = path.extname(filePath);
  const types = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml"
  };

  return types[extension] || "application/octet-stream";
}
