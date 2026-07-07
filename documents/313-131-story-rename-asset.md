# Rename File Or Folder Story

## User Story

As a user, I want to rename files and folders so that the explorer reflects the language my team uses.

## Acceptance Criteria

- The current selected item name appears in the rename input.
- Saving a rename updates the tree immediately.
- Renamed files can still be opened and previewed.
- Invalid names show a clear error message.

## Notes

Rename should preserve stable node IDs so existing move and selection behaviour remains predictable.
