# Animation Plans — Nimbus marketing site

Audited with `improve-animations` against commit `734eb69`. All plans are self-contained: an executor with zero context can apply each one.

## Execution order

Apply in this order to avoid conflicting edits (plans 002 and 005 both touch `comparison-content.tsx`; 002 must land first):

| Order | Plan | Severity | Category | Status |
| --- | --- | --- | --- | --- |
| 1 | [001 — Scope the Button press transition and soften the press](001-button-press-transition.md) | MEDIUM | Perf / Physicality | DONE |
| 2 | [003 — Extract the shared EASE curve token](003-shared-ease-token.md) | LOW | Cohesion / tokens | DONE |
| 3 | [004 — Use transform strings for infinite motion loops](004-infinite-loop-transform-strings.md) | LOW | Performance | DONE |
| 4 | [002 — Unify the marketing card grids with accent identity](002-unify-marketing-cards.md) | MEDIUM | Cohesion | DONE |
| 5 | [005 — Animate the comparison-page FAQ with the landing accordion](005-comparison-faq-accordion.md) | LOW | Missed opportunity | DONE |

## Dependencies

- 005 depends on 002 (same file, disjoint regions — 002 first).
- 001 touches `packages/ui`, none of the others do — fully independent.
- 003 and 004 both touch `landing/` motion components but disjoint files (`003`: reveal/hero/faq-item/product-window/how-it-works; `004`: kanban-board/float/footer) — safe in either order.

## After each plan

Run the verification section in the plan (`turbo lint --filter=web`, `turbo check-types --filter=web`, `turbo build --filter=web`; add `--filter=ui` for 001). Then flip the plan's `Status` to `DONE` and update the table above. Run `improve-animations reconcile` to re-check stale line references.
