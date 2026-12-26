# Pilot scores

Written by `pnpm score`. Do not edit by hand.

Counts are per page. A seam probe is any probe that is not primitive level (P). Blocked probes
could not be judged and are not failures. Probes that do not pass on the reference page for the
same task and condition are left out of every count and listed at the end.

| Model | Condition | Task | Pages | Seam fails, mean | Seam fails, range | Seam blocked, mean | P fails, mean | axe rules, mean | Pages with refused requests |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| claude-opus-5-6 | html | filter-panel | 5 | 0.0 | 0 to 0 | 0.0 | 0.0 | 0.0 | 0 |
| claude-opus-5-6 | html | invite-form | 5 | 0.0 | 0 to 0 | 0.0 | 0.0 | 0.0 | 0 |
| claude-opus-5-6 | html | row-actions | 5 | 0.0 | 0 to 0 | 0.0 | 0.0 | 1.0 | 0 |
| claude-opus-5-6 | shoelace | filter-panel | 5 | 0.0 | 0 to 0 | 0.0 | 0.0 | 0.0 | 0 |
| claude-opus-5-6 | shoelace | invite-form | 5 | 0.0 | 0 to 0 | 0.0 | 0.0 | 0.0 | 0 |
| claude-opus-5-6 | shoelace | row-actions | 5 | 0.6 | 0 to 1 | 0.0 | 0.0 | 0.8 | 0 |

## Failures by seam class

Share of judged probes that failed. Blocked probes are left out of both numbers.

| Model | Condition | Class | Failed | Judged |
| --- | --- | --- | --- | --- |
| claude-opus-5-6 | html | P | 0 | 15 |
| claude-opus-5-6 | html | S1 | 0 | 60 |
| claude-opus-5-6 | html | S2 | 0 | 50 |
| claude-opus-5-6 | html | S3 | 0 | 35 |
| claude-opus-5-6 | html | S4 | 0 | 40 |
| claude-opus-5-6 | html | S5 | 0 | 25 |
| claude-opus-5-6 | shoelace | P | 0 | 15 |
| claude-opus-5-6 | shoelace | S1 | 3 | 60 |
| claude-opus-5-6 | shoelace | S2 | 0 | 50 |
| claude-opus-5-6 | shoelace | S3 | 0 | 35 |
| claude-opus-5-6 | shoelace | S4 | 0 | 40 |
| claude-opus-5-6 | shoelace | S5 | 0 | 20 |

## Probes that failed most

| Model | Condition | Task | Probe | Seam | Failed | Pages |
| --- | --- | --- | --- | --- | --- | --- |
| claude-opus-5-6 | shoelace | row-actions | dialog-says-which | S1.6 | 3 | 5 |

## Left out as reference baselines

| Task | Condition | Probe | On the reference page |
| --- | --- | --- | --- |
| row-actions | shoelace | dialog-hides-page | fail: 11 table nodes still exposed |
