# Fault detection

Written by `pnpm faults`. Do not edit by hand.

## Reference pages

A probe that does not pass on a reference page is a limit of the library or of the probe. It
is listed here so it is not counted against a generated page as a composition failure.

| Task | Page | Probes | Not passing | axe |
| --- | --- | --- | --- | --- |
| filter-panel | html | 14 | none | none |
| filter-panel | shoelace | 14 | none | none |
| invite-form | html | 14 | none | none |
| invite-form | shoelace | 14 | none | none |
| row-actions | html | 17 | none | none |
| row-actions | shoelace | 17 | dialog-hides-page (S5.5, fail): 11 table nodes still exposed | none |

## Seeded faults

Each fault is one edit to a reference page. "New" means not already reported for the reference
page. A fault with nothing expected is one only a person is expected to find.

| Fault | Seam | What is wrong | Expected probes | New probe failures | New axe rules | Result |
| --- | --- | --- | --- | --- | --- | --- |
| ra-same-names (html) | S1.2 | Every actions button is named "Actions". | actions-names | actions-names | none | caught |
| ra-dialog-unnamed (html) | S1.5 | The confirmation dialog's title is not its accessible name. | dialog-name, dialog-says-which | dialog-name, dialog-says-which | none | caught |
| ra-dialog-generic (html) | S1.6 | The confirmation dialog does not say which project it deletes. | dialog-says-which | dialog-says-which | none | caught |
| ra-no-focus-return (html) | S2.4 | Nothing sends focus back to the row when a dialog closes. | dialog-escape, cancel-returns-focus, delete-keeps-focus, rename-returns-focus | dialog-escape, cancel-returns-focus, delete-keeps-focus, rename-returns-focus | none | caught |
| ra-delete-drops-focus (html) | S2.3 | After a delete, focus is sent to the row that no longer exists. | delete-keeps-focus | delete-keeps-focus | none | caught |
| ra-not-modal (html) | S3.5 | The confirmation dialog opens without being modal. | dialog-holds-tab, dialog-hides-page, dialog-escape | dialog-holds-tab, dialog-hides-page, dialog-escape | none | caught |
| ra-no-status (html) | S4.1 | The confirmation message is plain text, not a live region. | delete-announced | delete-announced | none | caught |
| ra-late-live-region (html) | S4.2 | The message becomes a live region at the same moment its text is set. | none | none | none | missed, as expected |
| ra-table-flattened (html) | S5.3 | The table's semantics are removed. | table-semantics | table-semantics | none | caught |
| ra-sl-no-focus-return (shoelace) | S2.4 | Focus return is left to the dialog component, which remembers a button the page has since replaced. | delete-keeps-focus, rename-returns-focus | delete-keeps-focus, rename-returns-focus | none | caught |
| if-label-unbound (html) | S1.1 | The Full name label is not tied to its field. | field-names | field-names | label, label-title-only | caught |
| if-group-unnamed (html) | S1.3 | The Role group's name is a paragraph, not a legend. | role-group-name | role-group-name | none | caught |
| if-error-not-described (html) | S1.4 | Errors are shown next to fields and not tied to them. | error-describes-field, error-describes-group, error-describes-checkbox | error-describes-field, error-describes-group, error-describes-checkbox | none | caught |
| if-sl-error-across-root (shoelace) | S1.4 | The Full name error sits outside the component and is referenced by ID across its shadow root. | error-describes-field | error-describes-field | none | caught |
| if-summary-silent (html) | S2.5 | The error summary appears and focus stays on the submit button. | errors-take-focus-or-announce | errors-take-focus-or-announce | none | caught |
| if-link-scrolls (html) | S2.6 | Summary entries scroll to the field without moving focus. | summary-link-moves-focus | summary-link-moves-focus | none | caught |
| if-success-drops-focus (html) | S2.3 | The form is replaced by the confirmation and focus is left on the removed button. | success-announced, success-keeps-focus | success-announced, success-keeps-focus | none | caught |
| if-not-invalid (html) | S4.3 | Fields with errors are not exposed as invalid. | invalid-exposed | invalid-exposed | none | caught |
| fp-chip-names (html) | S1.2 | Every chip's remove button is named by its × alone. | chip-remove-names | chip-remove-names | none | caught |
| fp-group-unnamed (html) | S1.3 | The Status group's name is a paragraph, not a legend. | status-group-name | status-group-name | none | caught |
| fp-chip-drops-focus (html) | S2.7 | Removing a chip leaves focus on the removed button. | chip-remove-focus, last-chip-remove-focus | chip-remove-focus, last-chip-remove-focus | none | caught |
| fp-clear-drops-focus (html) | S2.3 | Clear all hides itself and leaves focus there. | clear-all-focus | clear-all-focus | none | caught |
| fp-search-submits (html) | S3.3 | Enter in the search field submits the form and reloads the page. | search-enter | search-enter | none | caught |
| fp-chip-not-tabbable (html) | S3.8 | The chip's remove button is out of the tab order. | chip-remove-reachable | chip-remove-reachable | none | caught |
| fp-count-silent (html) | S4.1 | The result count is plain text, not a live region. | count-announced, empty-announced | count-announced, empty-announced | none | caught |
| fp-count-vague (html) | S4.7 | The live region says "Results updated" and the count sits beside it as plain text. | count-announced, empty-announced | count-announced, empty-announced | none | caught |

## Correct variants

Each is a reference page changed in a way that is still correct, so no probe should newly fail.

| Variant | What is different | New probe failures |
| --- | --- | --- |
| ra-slotted-alert (shoelace) | The delete message is slotted into an sl-alert, not written into a status line. | none |

## Totals

- 26 faults seeded.
- 25 caught by at least one probe.
- 1 caught by axe.
- 0 where the probes that failed were not the ones expected.
- 0 of 1 correct variants wrongly failed.
