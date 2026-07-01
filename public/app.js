const treeEl = document.querySelector("#tree");
const selectedPathEl = document.querySelector("#selectedPath");
const selectedTitleEl = document.querySelector("#selectedTitle");
const previewEl = document.querySelector("#preview");
const messageEl = document.querySelector("#message");
const folderNameEl = document.querySelector("#folderName");
const destinationSelectEl = document.querySelector("#destinationSelect");
const moveButtonEl = document.querySelector("#moveButton");

let tree = null;
let selectedNode = null;
let folderOptions = [];

document.querySelector("#refreshButton").addEventListener("click", () => loadTree("Refreshed."));
document.querySelector("#createFolderButton").addEventListener("click", createFolder);
moveButtonEl.addEventListener("click", moveSelectedNode);

loadTree();

async function loadTree(successMessage = "") {
  clearMessage();
  tree = await requestJson("/api/tree");
  folderOptions = collectFolders(tree);
  if (selectedNode) selectedNode = findNode(tree, selectedNode.id);
  renderTree();
  renderFolderOptions();
  renderSelection();
  if (successMessage) showMessage(successMessage, "success");
}

function renderTree() {
  treeEl.replaceChildren(renderNodeList([tree], []));
}

function renderNodeList(nodes, parents) {
  const list = document.createElement("ul");
  list.className = "tree-list";

  for (const node of nodes) {
    const item = document.createElement("li");
    item.className = "tree-node";

    const button = document.createElement("button");
    button.className = "node-button";
    button.type = "button";
    button.draggable = node.id !== "root";
    button.dataset.nodeId = node.id;
    button.setAttribute("aria-label", `${node.type}: ${node.name}`);
    button.innerHTML = `<span class="node-icon" aria-hidden="true">${node.type === "folder" ? "▸" : "•"}</span><span class="node-name"></span>`;
    button.querySelector(".node-name").textContent = node.name;

    if (selectedNode?.id === node.id) button.classList.add("is-selected");

    button.addEventListener("click", () => selectNode(node, [...parents, node.name]));
    button.addEventListener("dragstart", (event) => {
      event.dataTransfer.setData("text/plain", node.id);
      event.dataTransfer.effectAllowed = "move";
    });

    if (node.type === "folder") {
      button.addEventListener("dragover", (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        button.classList.add("is-drop-target");
      });
      button.addEventListener("dragleave", () => button.classList.remove("is-drop-target"));
      button.addEventListener("drop", async (event) => {
        event.preventDefault();
        button.classList.remove("is-drop-target");
        await moveNode(event.dataTransfer.getData("text/plain"), node.id);
      });
    }

    item.append(button);
    if (node.type === "folder" && node.children.length) {
      item.append(renderNodeList(node.children, [...parents, node.name]));
    }
    list.append(item);
  }

  return list;
}

async function selectNode(node, pathParts) {
  selectedNode = node;
  selectedPathEl.textContent = pathParts.join(" / ");
  selectedTitleEl.textContent = node.name;
  renderTree();
  renderFolderOptions();

  if (node.type === "file") {
    const doc = await requestJson(`/api/documents/${encodeURIComponent(node.filename)}`);
    previewEl.className = "preview";
    previewEl.innerHTML = markdownToHtml(doc.content);
  } else {
    previewEl.className = "preview empty";
    previewEl.innerHTML = `<h3>${escapeHtml(node.name)}</h3><p>${node.children.length} item${node.children.length === 1 ? "" : "s"} in this folder.</p>`;
  }
}

function renderSelection() {
  if (!selectedNode) {
    selectedPathEl.textContent = "Select a file or folder";
    selectedTitleEl.textContent = "Nothing selected";
    moveButtonEl.disabled = true;
    return;
  }

  const freshNode = findNode(tree, selectedNode.id);
  if (!freshNode) {
    selectedNode = null;
    renderSelection();
  }
}

function renderFolderOptions() {
  destinationSelectEl.replaceChildren(
    ...folderOptions.map((folder) => {
      const option = document.createElement("option");
      option.value = folder.id;
      option.textContent = folder.path;
      return option;
    })
  );

  moveButtonEl.disabled = !selectedNode || selectedNode.id === "root";
}

async function createFolder() {
  if (!tree) return;

  const parentId = selectedNode?.type === "folder" ? selectedNode.id : "root";
  const name = folderNameEl.value.trim();
  if (!name) {
    showMessage("Enter a folder name first.");
    return;
  }

  try {
    const result = await requestJson("/api/folders", {
      method: "POST",
      body: JSON.stringify({ parentId, name })
    });

    folderNameEl.value = "";
    tree = result.tree;
    selectedNode = result.folder;
    folderOptions = collectFolders(tree);
    renderTree();
    renderFolderOptions();
    await selectNode(result.folder, pathForNode(tree, result.folder.id));
    showMessage("Folder created.", "success");
  } catch (error) {
    showMessage(error.message);
  }
}

async function moveSelectedNode() {
  if (!selectedNode) return;
  await moveNode(selectedNode.id, destinationSelectEl.value);
}

async function moveNode(nodeId, destinationId) {
  if (!nodeId || nodeId === destinationId) return;

  try {
    const result = await requestJson("/api/move", {
      method: "POST",
      body: JSON.stringify({ nodeId, destinationId })
    });
    tree = result.tree;
    selectedNode = findNode(tree, nodeId);
    folderOptions = collectFolders(tree);
    renderTree();
    renderFolderOptions();
    selectedPathEl.textContent = pathForNode(tree, nodeId).join(" / ");
    showMessage("Moved successfully.", "success");
  } catch (error) {
    showMessage(error.message);
  }
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }

  return data;
}

function collectFolders(node, parents = []) {
  if (node.type !== "folder") return [];
  const current = { id: node.id, path: [...parents, node.name].join(" / ") };
  return [current, ...node.children.flatMap((child) => collectFolders(child, [...parents, node.name]))];
}

function findNode(node, id) {
  if (node.id === id) return node;
  if (node.type !== "folder") return null;

  for (const child of node.children) {
    const found = findNode(child, id);
    if (found) return found;
  }

  return null;
}

function pathForNode(node, id, parents = []) {
  if (node.id === id) return [...parents, node.name];
  if (node.type !== "folder") return [];

  for (const child of node.children) {
    const path = pathForNode(child, id, [...parents, node.name]);
    if (path.length) return path;
  }

  return [];
}

function markdownToHtml(markdown) {
  const lines = markdown.split(/\r?\n/);
  const html = [];
  let inList = false;

  for (const line of lines) {
    if (line.startsWith("- ")) {
      if (!inList) {
        html.push("<ul>");
        inList = true;
      }
      html.push(`<li>${escapeHtml(line.slice(2))}</li>`);
      continue;
    }

    if (inList) {
      html.push("</ul>");
      inList = false;
    }

    if (line.startsWith("# ")) html.push(`<h1>${escapeHtml(line.slice(2))}</h1>`);
    else if (line.startsWith("## ")) html.push(`<h2>${escapeHtml(line.slice(3))}</h2>`);
    else if (line.startsWith("### ")) html.push(`<h3>${escapeHtml(line.slice(4))}</h3>`);
    else if (line.trim()) html.push(`<p>${escapeHtml(line)}</p>`);
  }

  if (inList) html.push("</ul>");
  return html.join("");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showMessage(message, tone = "error") {
  messageEl.textContent = message;
  messageEl.className = `message ${tone === "success" ? "success" : ""}`;
}

function clearMessage() {
  messageEl.textContent = "";
  messageEl.className = "message";
}
