# Document File Explorer

A lightweight Node.js web app for organising a flat list of Markdown documents into a useful folder structure.

## Features

- Seeds the provided Markdown files into the expected `300-product/310-product-a` hierarchy
- Displays folders and files in a web-based explorer
- Previews Markdown document content
- Creates folders inside the selected folder
- Creates Markdown files inside the selected folder
- Moves files or folders by drag-and-drop or with the explicit "Move to" controls
- Renames files and folders
- Deletes files and folders after a confirmation popup
- Persists structural changes in `data/tree.json`
- Stores Markdown document bodies in `documents/`

## Requirements

- Node.js 18 or newer

No npm packages are required; the app uses Node's built-in HTTP and filesystem modules.

## Run Locally

```bash
npm start
```

Then open:

```text
http://localhost:3000
```

For development with automatic server restarts:

```bash
npm run dev
```

## Test

```bash
node --test
```

## Persistence Model

On first run, the server creates:

- `data/tree.json`: the persisted folder/file tree, including generated folders and moved nodes
- `documents/*.md`: seeded Markdown files from the task prompt

The tree stores stable node IDs, node type, display name, and file references. Moving files or folders updates only `data/tree.json`, which keeps document content separate from explorer organisation.

Creating a file adds a Markdown file to `documents/` and inserts a file node into the tree. Renaming a file renames both the tree node and the backing Markdown file. Deleting a folder recursively removes file nodes below it and deletes their backing Markdown files.

## Project Structure

```text
public/       Browser UI
src/          Node server, seed data, and tree operations
test/         Node test runner coverage for tree mutations
data/         Runtime persistence, created on first run
documents/    Seeded Markdown documents, created on first run
```

## GitHub Submission Notes

This workspace is ready to push as a GitHub repository:

```bash
git init
git add .
git commit -m "Build document file explorer"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```
