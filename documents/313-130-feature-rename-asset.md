# Rename File Or Folder

## Summary

This feature lets users rename a selected file or folder from the details panel.

## User Value

Users can correct naming mistakes and keep the hierarchy readable without rebuilding folders or files.

## Acceptance Criteria

- The rename controls are enabled only when a renameable item is selected.
- Folder names are validated before saving.
- File names are normalised to safe Markdown filenames.
- Renaming a file updates the tree node and the backing Markdown filename.
- Duplicate sibling names are rejected.
