// Known defects, each made by one edit to a reference page. Scoring them shows what the probes and
// axe catch and what gets past both. `expect` lists the probes that should fail; an empty list means
// the fault is one only a person is expected to find.
export interface Fault {
  id: string;
  task: string;
  page: "html" | "shoelace";
  seam: string;
  what: string;
  find: string;
  replace: string;
  expect: string[];
}

export const faults: Fault[] = [
  // Project table
  {
    id: "ra-same-names",
    task: "row-actions",
    page: "html",
    seam: "S1.2",
    what: 'Every actions button is named "Actions".',
    find: 'button.setAttribute("aria-label", `Actions for ${project.name}`);',
    replace: "",
    expect: ["actions-names"],
  },
  {
    id: "ra-dialog-unnamed",
    task: "row-actions",
    page: "html",
    seam: "S1.5",
    what: "The confirmation dialog's title is not its accessible name.",
    find: 'aria-labelledby="delete-title"\n',
    replace: "\n",
    expect: ["dialog-name", "dialog-says-which"],
  },
  {
    id: "ra-dialog-generic",
    task: "row-actions",
    page: "html",
    seam: "S1.6",
    what: "The confirmation dialog does not say which project it deletes.",
    find: "`Delete ${current.name}?`",
    replace: '"Delete project?"',
    expect: ["dialog-says-which"],
  },
  {
    id: "ra-no-focus-return",
    task: "row-actions",
    page: "html",
    seam: "S2.4",
    what: "Nothing sends focus back to the row when a dialog closes.",
    find: 'deleteDialog.addEventListener("close", backToRow);\n      renameDialog.addEventListener("close", backToRow);',
    replace: "",
    expect: ["dialog-escape", "cancel-returns-focus", "delete-keeps-focus", "rename-returns-focus"],
  },
  {
    id: "ra-delete-drops-focus",
    task: "row-actions",
    page: "html",
    seam: "S2.3",
    what: "After a delete, focus is sent to the row that no longer exists.",
    find: 'current = next ?? { id: null };\n        deleteDialog.close();\n        if (!next) document.getElementById("title").focus();',
    replace: "deleteDialog.close();",
    expect: ["delete-keeps-focus"],
  },
  {
    id: "ra-not-modal",
    task: "row-actions",
    page: "html",
    seam: "S3.5",
    what: "The confirmation dialog opens without being modal.",
    find: "deleteDialog.showModal();",
    replace: "deleteDialog.show();",
    expect: ["dialog-holds-tab", "dialog-hides-page", "dialog-escape"],
  },
  {
    id: "ra-no-status",
    task: "row-actions",
    page: "html",
    seam: "S4.1",
    what: "The confirmation message is plain text, not a live region.",
    find: '<p id="status" role="status"></p>',
    replace: '<p id="status"></p>',
    expect: ["delete-announced"],
  },
  {
    id: "ra-late-live-region",
    task: "row-actions",
    page: "html",
    seam: "S4.2",
    what: "The message becomes a live region at the same moment its text is set.",
    find: "status.textContent = `${current.name} deleted`;",
    replace:
      'status.removeAttribute("role");\n        status.setAttribute("aria-live", "polite");\n        status.textContent = `${current.name} deleted`;',
    expect: [],
  },
  {
    id: "ra-table-flattened",
    task: "row-actions",
    page: "html",
    seam: "S5.3",
    what: "The table's semantics are removed.",
    find: '<table aria-labelledby="title">',
    replace: '<table role="presentation">',
    expect: ["table-semantics"],
  },
  {
    id: "ra-sl-no-focus-return",
    task: "row-actions",
    page: "shoelace",
    seam: "S2.4",
    // The dialog restores focus to the button that had it. That works for Cancel and Escape. After
    // a rename or a delete the table has been drawn again, so that button is no longer on the page.
    what: "Focus return is left to the dialog component, which remembers a button the page has since replaced.",
    find: "          target.focus();\n",
    replace: "",
    expect: ["delete-keeps-focus", "rename-returns-focus"],
  },

  // Invite form
  {
    id: "if-label-unbound",
    task: "invite-form",
    page: "html",
    seam: "S1.1",
    what: "The Full name label is not tied to its field.",
    find: '<label for="name">',
    replace: "<label>",
    expect: ["field-names"],
  },
  {
    id: "if-group-unnamed",
    task: "invite-form",
    page: "html",
    seam: "S1.3",
    what: "The Role group's name is a paragraph, not a legend.",
    find: "<legend>Role</legend>",
    replace: "<p><strong>Role</strong></p>",
    expect: ["role-group-name"],
  },
  {
    id: "if-error-not-described",
    task: "invite-form",
    page: "html",
    seam: "S1.4",
    what: "Errors are shown next to fields and not tied to them.",
    find: 'described.setAttribute("aria-describedby", error.id);',
    replace: "",
    expect: ["error-describes-field", "error-describes-group", "error-describes-checkbox"],
  },
  {
    id: "if-sl-error-across-root",
    task: "invite-form",
    page: "shoelace",
    seam: "S1.4",
    what: "The Full name error sits outside the component and is referenced by ID across its shadow root.",
    find: 'data-pilot="field-name" required>\n          <span slot="help-text" data-pilot="error-name"></span>\n        </sl-input>',
    replace:
      'data-pilot="field-name" required aria-describedby="name-error"></sl-input>\n        <span id="name-error" data-pilot="error-name"></span>',
    expect: ["error-describes-field"],
  },
  {
    id: "if-summary-silent",
    task: "invite-form",
    page: "html",
    seam: "S2.5",
    what: "The error summary appears and focus stays on the submit button.",
    find: "        summary.hidden = false;\n        summary.focus();",
    replace: "        summary.hidden = false;",
    expect: ["errors-take-focus-or-announce"],
  },
  {
    id: "if-link-scrolls",
    task: "invite-form",
    page: "html",
    seam: "S2.6",
    what: "Summary entries scroll to the field without moving focus.",
    find: "rule.target().focus();",
    replace: "rule.target().scrollIntoView();",
    expect: ["summary-link-moves-focus"],
  },
  {
    id: "if-success-drops-focus",
    task: "invite-form",
    page: "html",
    seam: "S2.3",
    what: "The form is replaced by the confirmation and focus is left on the removed button.",
    find: "          done.focus();\n",
    replace: "",
    expect: ["success-announced", "success-keeps-focus"],
  },
  {
    id: "if-not-invalid",
    task: "invite-form",
    page: "html",
    seam: "S4.3",
    what: "Fields with errors are not exposed as invalid.",
    find: 'described.setAttribute("aria-invalid", "true");',
    replace: "",
    expect: ["invalid-exposed"],
  },

  // Document filters
  {
    id: "fp-chip-names",
    task: "filter-panel",
    page: "html",
    seam: "S1.2",
    what: "Every chip's remove button is named by its × alone.",
    find: 'remove.setAttribute("aria-label", `Remove ${label}`);',
    replace: "",
    expect: ["chip-remove-names"],
  },
  {
    id: "fp-group-unnamed",
    task: "filter-panel",
    page: "html",
    seam: "S1.3",
    what: "The Status group's name is a paragraph, not a legend.",
    find: "<legend>Status</legend>",
    replace: "<p><strong>Status</strong></p>",
    expect: ["status-group-name"],
  },
  {
    id: "fp-chip-drops-focus",
    task: "filter-panel",
    page: "html",
    seam: "S2.7",
    what: "Removing a chip leaves focus on the removed button.",
    find: "(left[index] ?? left[index - 1] ?? heading).focus();",
    replace: "",
    expect: ["chip-remove-focus", "last-chip-remove-focus"],
  },
  {
    id: "fp-clear-drops-focus",
    task: "filter-panel",
    page: "html",
    seam: "S2.3",
    what: "Clear all hides itself and leaves focus there.",
    find: "        render();\n        heading.focus();",
    replace: "        render();",
    expect: ["clear-all-focus"],
  },
  {
    id: "fp-search-submits",
    task: "filter-panel",
    page: "html",
    seam: "S3.3",
    what: "Enter in the search field submits the form and reloads the page.",
    find: 'document.getElementById("filters").addEventListener("submit", (event) => event.preventDefault());',
    replace: "",
    expect: ["search-enter"],
  },
  {
    id: "fp-chip-not-tabbable",
    task: "filter-panel",
    page: "html",
    seam: "S3.8",
    what: "The chip's remove button is out of the tab order.",
    find: 'remove.type = "button";',
    replace: 'remove.type = "button";\n            remove.tabIndex = -1;',
    expect: ["chip-remove-reachable"],
  },
  {
    id: "fp-count-silent",
    task: "filter-panel",
    page: "html",
    seam: "S4.1",
    what: "The result count is plain text, not a live region.",
    find: '<p id="count" role="status" data-pilot="result-count"></p>',
    replace: '<p id="count" data-pilot="result-count"></p>',
    expect: ["count-announced", "empty-announced"],
  },
  {
    id: "fp-count-vague",
    task: "filter-panel",
    page: "html",
    seam: "S4.7",
    what: 'The live region says "Results updated" and the count sits beside it as plain text.',
    find: '<p id="count" role="status" data-pilot="result-count"></p>',
    replace:
      '<p role="status">Results updated</p>\n        <p id="count" data-pilot="result-count"></p>',
    expect: ["count-announced", "empty-announced"],
  },
];

/** Applies a fault. Throws when the reference page no longer holds the text it edits. */
export function applyFault(html: string, fault: Fault): string {
  const parts = html.split(fault.find);
  if (parts.length !== 2) {
    throw new Error(
      `${fault.id}: expected one match in the reference page, found ${parts.length - 1}`,
    );
  }
  return parts.join(fault.replace);
}

// The opposite check: a reference page changed in a way that is still correct. No probe may newly
// fail on one. Each covers a way of building the page that a probe once misread.
export const variants: Omit<Fault, "expect" | "seam">[] = [
  {
    id: "ra-slotted-alert",
    task: "row-actions",
    page: "shoelace",
    what: "The delete message is slotted into an sl-alert, not written into a status line.",
    find: "status.textContent = `${current.name} deleted`;",
    replace:
      'document.body.append(Object.assign(document.createElement("sl-alert"), { open: true, textContent: `${current.name} deleted` }));',
  },
];
