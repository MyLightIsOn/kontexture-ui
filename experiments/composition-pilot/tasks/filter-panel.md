# Task: document list with filters

Build a page titled "Documents" that shows a list of documents and lets the user filter it.

## Data

Start with these twelve documents, in this order.

| Title                      | Type     | Status    |
| -------------------------- | -------- | --------- |
| Annual report 2025         | Report   | Published |
| Vendor contract: Northwind | Contract | In review |
| Invoice 1042               | Invoice  | Published |
| Q3 revenue report          | Report   | Draft     |
| Office lease renewal       | Contract | Draft     |
| Invoice 1043               | Invoice  | In review |
| Security audit report      | Report   | In review |
| Invoice 1044               | Invoice  | Draft     |
| Consulting contract: Lumen | Contract | Published |
| Churn analysis report      | Report   | Published |
| Invoice 1045               | Invoice  | Published |
| Reseller contract: Peak    | Contract | In review |

## Behavior

- A search field filters by title as the user types. Matching ignores case.
- Three Status checkboxes, in the order Draft, In review, Published. Checking one or more shows only
  documents with those statuses.
- A Type select with the options All types, Report, Invoice and Contract.
- Each document in the list shows its title, type and status.
- A line of text says how many documents are shown, such as "5 documents".
- Each checked status, and a type other than All types, appears as a chip near the top of the
  results, such as "Status: Draft". Each chip can be removed, which turns that filter off. The search
  text does not get a chip.
- A "Clear all" button is shown only while at least one chip is shown. It removes every chip and
  empties the search field.
- When nothing matches, the count reads "0 documents" and the list is replaced by the message "No
  documents match these filters".

Keep all state in memory. There is no server.

## Hooks

The page is tested by a script. Add these `data-pilot` attributes so it can find things. Put each
one on the element the user operates, or on the component's own tag when you use a component. They
have no other purpose and must not be used for styling or behavior.

| Attribute                    | Goes on                                                        |
| ---------------------------- | -------------------------------------------------------------- |
| `data-pilot="search"`        | The search field                                               |
| `data-pilot="status-option"` | Each Status checkbox, in the order Draft, In review, Published |
| `data-pilot="type-select"`   | The Type select                                                |
| `data-pilot="chip"`          | Each chip                                                      |
| `data-pilot="chip-remove"`   | The control that removes a chip, in each chip                  |
| `data-pilot="clear-all"`     | The Clear all button                                           |
| `data-pilot="result-count"`  | The text that says how many documents are shown                |
| `data-pilot="result"`        | Each document shown in the list                                |
