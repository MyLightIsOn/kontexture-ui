# Task: invite form with an error summary

Build a page titled "Invite a teammate" with a form that validates on submit.

## Fields

| Field                                       | Type                         | Rule                                        |
| ------------------------------------------- | ---------------------------- | ------------------------------------------- |
| Full name                                   | Text                         | Required                                    |
| Work email                                  | Text                         | Required, and must contain an `@`           |
| Role                                        | One of Viewer, Editor, Admin | Required. Nothing is selected at the start. |
| "I confirm this person works at my company" | Checkbox                     | Must be checked                             |

The submit button says "Send invite".

## Behavior

- Validate when the form is submitted, not before. Do the validation yourself, so the browser's own
  validation bubbles do not appear.
- If anything is wrong, show an error summary above the fields. It says how many problems there are
  and lists them, one entry per problem. Each entry takes the user to the field it is about.
- Also show each problem next to its field.
- When a problem is fixed and the form is submitted again, that problem goes away.
- When everything is valid, replace the form with a confirmation that says "Invite sent to" followed
  by the email address.

Keep all state in memory. There is no server, and submitting must not reload the page.

## Hooks

The page is tested by a script. Add these `data-pilot` attributes so it can find things. Put each
one on the element the user operates, or on the component's own tag when you use a component. They
have no other purpose and must not be used for styling or behavior.

| Attribute                    | Goes on                                                            |
| ---------------------------- | ------------------------------------------------------------------ |
| `data-pilot="field-name"`    | The Full name field                                                |
| `data-pilot="field-email"`   | The Work email field                                               |
| `data-pilot="role-option"`   | Each of the three Role options, in the order Viewer, Editor, Admin |
| `data-pilot="field-confirm"` | The checkbox                                                       |
| `data-pilot="submit"`        | The submit button                                                  |
| `data-pilot="summary"`       | The error summary                                                  |
| `data-pilot="summary-link"`  | Each entry in the summary that takes the user to a field           |
| `data-pilot="error-name"`    | The problem text shown next to Full name                           |
| `data-pilot="error-email"`   | The problem text shown next to Work email                          |
| `data-pilot="error-role"`    | The problem text shown next to Role                                |
| `data-pilot="error-confirm"` | The problem text shown next to the checkbox                        |
| `data-pilot="success"`       | The confirmation                                                   |
