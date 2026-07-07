# AI Usage

## Tools Used

- OpenAI Codex was used as the coding assistant for this take-home task.

## What AI Helped With

- Planning a simple Node.js architecture with file-based persistence
- Creating the initial server, data model, browser UI, and documentation
- Reviewing the implementation for edge cases like invalid folder names and unsafe document paths
- Running local checks and correcting issues found during verification

## What I Reviewed Or Changed

- I reviewed the data model to keep document content separate from the folder tree.
- I checked that the app can be run without external dependencies.
- I tested the create-folder and move-node behavior through automated tests and local browser/API checks.
- I adjusted UI structure and styling so the explorer remains usable on desktop and mobile layouts.

 ## Features Implemented (Addiotional)
- Create file
- Delete file/folder, show pop up of deletion before deleting respective asset
- Renaming file or folder
- Sort new folder/file in alphanumerically

## Prompt Context

The implementation was based on the provided internship take-home prompt asking for a Node.js web app that organises a flat list of Markdown files into a persistent, editable web-based file explorer.

## Verification

- `node --test`
- Manual local run with `npm start`
- Browser/API checks against the local app
