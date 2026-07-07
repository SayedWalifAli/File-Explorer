# Delete File Or Folder

## Summary

This feature lets users delete a selected file or folder from the explorer.

## User Value

Users can remove outdated or accidental documents without manually editing persisted data.

## Acceptance Criteria

- The delete action is disabled until a deletable item is selected.
- The root folder cannot be deleted.
- A confirmation popup appears before deletion.
- Deleting a folder removes its child files and folders from the tree.
- Deleted Markdown files are removed from `documents/`.
