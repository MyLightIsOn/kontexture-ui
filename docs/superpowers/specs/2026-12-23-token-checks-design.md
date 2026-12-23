# Token validation checks (issue #6)

## Intent

The structural checks that passed when the v0.1 tokens were generated now run in the repo, in
TypeScript, on every pull request. Decisions D13 and D14.

## Design

A checker in `packages/tokens/src`. It checks two sets, light and dark: every `*.tokens.json` file
except the other mode's file.

| Check | Fails when |
| --- | --- |
| Aliases | a target is missing, or aliases form a loop |
| Types | an alias points to a different type, or a written value has the wrong shape |
| CSS names | two paths become the same `--kx-` name |
| Modes | the two mode files differ in paths or types |
| Duplicates | two files loaded together define the same path |
| Unknown input | anything the checker does not understand, such as `$ref` or an unknown type |

Each check has a test with a deliberately broken fixture. One test runs the real files. Another
loads files and keys in a different order and expects identical output. `pnpm test` runs them all.

## Approaches

- **Our own checker (chosen).** Works whichever build tool wins #8.
- **On Terrazzo's parser.** Less code, but Terrazzo is still Proposed (D21).

## Not in scope

Contrast ratios (#7), building CSS (#8, #9), a command-line tool.
