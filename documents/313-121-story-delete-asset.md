# Delete File Or Folder Story

## User Story

As a user, I want to confirm before deleting a file or folder so that I do not accidentally remove important documents.

## Acceptance Criteria

- Selecting Delete opens a confirmation popup.
- The popup names the selected asset.
- Cancel closes the popup without changing the tree.
- Confirm removes the selected asset and refreshes the explorer.

## Notes

Folder deletion should be recursive because folders can contain many document nodes.
