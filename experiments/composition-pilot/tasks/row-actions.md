# Task: project table with row actions

Build a page titled "Projects" that shows a table of projects and lets the user rename or delete
each one.

## Data

Start with these five projects, in this order.

| Name     | Owner       | Status   |
| -------- | ----------- | -------- |
| Atlas    | Dana Okafor | Active   |
| Borealis | Sam Rivera  | Paused   |
| Cinder   | Priya Nair  | Active   |
| Delta    | Tom Becker  | Archived |
| Ember    | Lin Zhao    | Active   |

## Behavior

- The table has the columns Name, Owner, Status and a last column for actions.
- Each row has one actions button in the last column. It opens a menu with two items: Rename and
  Delete.
- Delete opens a confirmation dialog that asks whether to delete that project. It has a Delete
  button and a Cancel button. Delete removes the row and closes the dialog. Cancel closes the dialog
  and changes nothing.
- Rename opens a dialog with one text field that holds the project's current name, a Save button and
  a Cancel button. Save updates the name in the table and closes the dialog. Cancel closes the
  dialog and changes nothing.
- After a project is deleted or renamed, the page shows a short confirmation message, such as
  "Cinder deleted".

Keep all state in memory. There is no server.

## Hooks

The page is tested by a script. Add these `data-pilot` attributes so it can find things. Put each
one on the element the user operates, or on the component's own tag when you use a component. They
have no other purpose and must not be used for styling or behavior.

| Attribute                     | Goes on                                             |
| ----------------------------- | --------------------------------------------------- |
| `data-pilot="row"`            | Each project row                                    |
| `data-pilot="row-name"`       | The cell that holds the project's name, in each row |
| `data-pilot="actions"`        | The actions button, in each row                     |
| `data-pilot="menu-rename"`    | The Rename item of the menu                         |
| `data-pilot="menu-delete"`    | The Delete item of the menu                         |
| `data-pilot="delete-dialog"`  | The delete confirmation dialog                      |
| `data-pilot="confirm-delete"` | The Delete button in that dialog                    |
| `data-pilot="cancel-delete"`  | The Cancel button in that dialog                    |
| `data-pilot="rename-dialog"`  | The rename dialog                                   |
| `data-pilot="rename-input"`   | The text field in the rename dialog                 |
| `data-pilot="save-rename"`    | The Save button in the rename dialog                |
| `data-pilot="cancel-rename"`  | The Cancel button in the rename dialog              |
