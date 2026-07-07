# Create File Story

## User Story

As a user, I want to create a Markdown file in the explorer so that I can add new documentation where it belongs.

## Acceptance Criteria

- The UI provides a clear create-file action.
- Empty file names are rejected.
- New files are created with starter Markdown content.
- The new file is selected after creation so the user can preview it immediately.

## Notes

Creating a file should update both the persisted tree and the backing `documents/` folder.
