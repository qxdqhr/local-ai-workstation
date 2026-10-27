# Section 7.3 progress

## 2026-10-27 — continuation blocked during baseline validation

Previous implementation commits: `054b4f9`, `b73d361`, `62f3880`,
`b91d30a`, `df8aa55`, `9df4fd6`.

No UI or plugin implementation changes were made in this continuation. Existing
uncommitted changes were left intact.

Validation from `D:\Local_AI\workstation`:

- `npm run check:boundaries`: passed (159 modules, 643 dependencies).
- `npm test`: the first 13 test files passed; the final
  `tests/live2d-project.test.ts` failed with `ERR_MODULE_NOT_FOUND` for
  `packages/core/src/live2d/logic.ts`. The working tree already contains deletions
  of the Live2D core implementation, while the root test script still invokes
  its test.
- `npx tsc --noEmit --incremental false`: failed before any changes. Errors
  include incompatible generation modes in core comic compile/runner, missing
  `GraphOptions` in core runners, settings contract mismatches, and missing
  Live2D modules. UI errors also include undefined `className` assignments in
  `dub-project.tsx` at the speaker value and preview title expressions.

The complete baseline validation cannot pass within the authorized scope:
restoring deleted core modules or changing the root test script is outside
`packages/ui`, `packages/plugin`, and docs. Core logic must not be changed.
This is a validation blocker, not a claim that section 7.3 is complete.

Conservative decision: preserve the unrelated working tree and record the
baseline failures rather than change core contracts, remove a failing test, or
commit pre-existing implementation changes as part of a UI refactor.

Remaining section 7.3 work:

1. Finish shared list/workspace layouts, primitives, feedback, tabs, progress,
   and explicit legacy style containment across remaining pages.
2. Extract shared WorkstationApp, route rendering, and models management;
   keep host theme/window/conversation capabilities behind adapters.
3. Incrementally extract comic project state, subscriptions, save/generation
   actions, editor reducer, and focused workspace sections.
4. Introduce typed domain clients, common error/cancellation/invalidation
   conventions, active-aware subscriptions, and independent draft retention.
5. Add current-project context and script/comic/dub/animate navigation.
6. Define and aggregate a shared task presentation contract without changing
   executor queues or GPU scheduling.
7. Add URL/history/direct-link restoration, draft recovery, and explicit
   cross-window conflict detection or notification.
8. Clean exports/comments/dictionary sources and validate the specified real
   interaction scenarios after the baseline validation blocker is resolved.

## 2026-10-27 - authorized UI-only continuation

The baseline-blocker conclusion above is superseded by the updated gate rules.
Missing Live2D implementation and unrelated core GraphOptions/settings errors
remain pre-existing and out of scope. Neither `npm test` nor repo-wide `tsc` was
run in this continuation. No core file was changed or committed.

Implementation commits after `982f58f`:

- `5687108`: shared tab keyboard navigation and unique IDs.
- `f9cc32c`: shared WorkstationApp, section rendering, models page, host adapter.
- `52efd8b`: explicit legacy compatibility scope and shared model tabs.
- `244ad2a`: comic contracts, project hook, subscription, editor reducer, service guard.
- `ff1a6e4`: typed request/error/cancellation/invalidation conventions and comic actions.
- `87b0e18`: active-aware comic refresh/subscription and stale-view response guard.
- `bf183aa`: hash routes, query preservation, history restoration and real link targets.
- `3a1fc38`: current-project context and available script/comic/dub/animate links.
- `acb8eca`: shared task presentation and aggregate task drawer.
- `e55bf83`: independent comic/script drafts and cross-window notifications.
- `a7026f7`: serialized refresh, stable draft baseline, save/edit race handling.
- `f8c6e61`: shared page frames/progress and active typed project detail loaders.
- `01511a9`: public shared-app export; plugin uses the UI adapter surface.
- `273909f`: typed route rendering table and comic task links retaining run identity.
- `d557625`: typed model client and invalidation of comic options.
- `82785ac`: active-aware model reads and cross-window model refresh.
- `ccb6f42`: last-project restoration when a fresh standalone window has no direct link.

### Item-by-item handoff

1. **Partial.** Shared list/workspace framing now covers application project routes;
   script/dub/animate detail pages share feedback/loading and data loading. Shared
   tabs have arrow/Home/End navigation; task progress uses a common primitive.
   Legacy element styles are explicitly contained by `ws-legacy` on compatibility
   frames. Remaining old list/form/feedback implementations (especially cloud,
   settings, model files and LoRA subpages) still need incremental migration.
2. **Implemented.** UI owns WorkstationApp, typed route renderers and models page.
   Plugin owns DSH theme collection, window opening and conversation callback.
   The runtime remains shared across the application. Section labels/roots still
   come from the existing SECTION_DEFS source.
3. **Incremental decomposition implemented.** Project reads, contracts, SSE,
   save/generate actions, polling, service guard and panel editor reducer are
   separate modules. Existing panel/page/run/queue components remain in use.
   The large residual workspace JSX can be split into more focused sections in
   a later pass; this was not replaced wholesale.
4. **Partial.** Typed comic/script/dub/animate detail clients and model client use
   common errors/signals/invalidation. Comic and model reads plus project detail
   loaders respect section activity. Models invalidate comic options. Remaining
   direct fetches and internal polling in dub/animate/cloud/catalog/LoRA/settings
   have not all migrated; do not claim that all hidden polling is paused.
5. **Implemented.** The current-project header persists across resource sections.
   Links are enabled from actual script/comic availability, rather than assuming
   every comic has a script. Cloud and single generation remain independent tools.
6. **Implemented presentation contract.** Namespaced domain IDs, normalized and
   raw status, phase, progress, errors, optional cancel and artifact links feed
   the drawer. It combines generic/animation jobs, comic jobs, cloud jobs and
   observed dub tasks. Dub has no list endpoint in the current UI API, so only
   tasks observed by the mounted dub editor are published. No executor queue,
   scheduling or persistence semantics were changed.
7. **Partial.** `#/ws/...` routes support encoded names, query parameters, unknown
   route fallback, browser history, refresh, modified-click/new-tab links, and
   fresh-window last-project restoration. Comic run/tab/panel state follows the
   section route. Comic and script drafts survive remount/reload, preserve their
   original server baseline, and report cross-window edits; recovery writes pause
   after a foreign write. Animate configuration/cloud form and other unsaved
   editors still need the same draft adapter. Notifications are not atomic
   server-side conflict prevention.
8. Real-interaction validation remains explicitly outside this task.

### Validation and workspace preservation

- Every implementation step passed `npm run check:boundaries`; latest result:
  **182 modules, 768 dependencies, 0 violations**.
- All touched TS/TSX/CSS files parsed with esbuild. A TypeScript API check rooted
  only in the touched UI/plugin files reported **0 diagnostics in those files**;
  unrelated transitive/core diagnostics were excluded from this scoped check.
- Memory-only browser bundling of the plugin root passed; no dist files were
  generated or staged.
- Focused in-memory assertions passed for encoded/malformed/unknown routes,
  query-preserving route state, draft recovery and baseline conflicts, unknown
  task statuses, comic run task links, API errors and AbortSignal forwarding.
- These are static/logic checks, not a claim of browser interaction validation.
- Existing unrelated changes remain unstaged. For heavily modified tracked files,
  only this continuation's structural changes were written to the index; existing
  user changes were retained in the working tree. The two invalid className
  assignments in the local dub editor were corrected without staging its other
  pre-existing edits. The pre-existing inline legacy CSS layout was preserved;
  its compatibility selector follows the committed legacy-scope change.
- The untracked animate list was restored to its exact starting contents after
  the route-level shared layout took over; no pre-existing untracked page was
  added wholesale. No build output or core changes were included in commits.

Section 7.3 items 1-7 are **not all complete**. Continue the remaining portions
of items 1, 4 and 7 in the next context, with the same UI-only gates. There is no
new core blocker and no approval is needed to continue the authorized work.

## 2026-10-27 - remaining migrations, pass 2

- Dub list/role library now use a typed shared client, common errors, accepted-
  mutation invalidation, cancellable active-aware reads and cross-window refresh.
  Refreshed speaker props update the library without resetting its input fields.
- Gate: boundaries passed (183 modules, 771 dependencies, 0 violations);
  esbuild and scoped TypeScript checks passed for the three changed TS/TSX files.
- Existing style edits in dub-index/dub-library remain unstaged; only this pass's
  client/resource/feedback changes were added to the index.

- Script creation now retains a validated form draft, reports recovery/foreign
  writes, uses shared mutation/error/invalidation and feedback conventions.
  The reusable flat-form adapter clears only the accepted unchanged snapshot;
  newer edits and foreign drafts survive a successful request. Returning all
  fields to defaults clears stale recovery data.
- Gate: boundaries passed (185 modules, 777 dependencies, 0 violations); three
  touched files passed esbuild/scoped TypeScript. In-memory hook checks passed
  for recovery, submit/edit race, reset, clear and foreign-write persistence pause.

- Speaker registration now uses the shared form recovery/conflict adapter, including
  model choices. Accepted requests reset identity fields only when no newer edit
  or foreign write arrived during the request. Refreshed library data remains
  independent from the registration draft.
- Gate: boundaries passed (185 modules, 779 dependencies, 0 violations); two
  touched files passed esbuild/scoped TypeScript; draft hook checks still pass.

- Comic/script lists now use typed shared clients and active-aware cancellable
  resources. Shared invalidation refreshes lists locally/across windows; hidden
  sections stop reads and refresh on reactivation. Comic list uses shared feedback.
- Gate: boundaries passed (186 modules, 781 dependencies, 0 violations); all
  three touched files passed esbuild and scoped TypeScript checks.

- Comic creation now recovers all seven form fields and reports cross-window
  conflicts. Options use a typed, active-aware cancellable resource; refreshed
  options fill empty defaults without replacing recovered choices. Creation uses
  shared mutation/error/invalidation and clears only the accepted draft snapshot.
- Gate: boundaries passed (187 modules, 787 dependencies, 0 violations); both
  touched files passed esbuild and scoped TypeScript checks.

- Script/comic creation forms now use shared Card/Input/Select/Button primitives
  and explicit grid spacing; removed their legacy create-form/create-form-inline
  hooks. Existing user utility/color changes are still working-tree-only changes.
- Gate: boundaries passed (187 modules, 789 dependencies, 0 violations); both
  touched TSX files passed esbuild and scoped TypeScript checks.

- Models management now uses the shared PageFrame rather than duplicating the
  compatibility frame. Settings receives the same explicit route-level workspace
  frame and legacy scope without adding its pre-existing untracked implementation.
- Gate: boundaries passed (187 modules, 790 dependencies, 0 violations); both
  touched route/layout files passed esbuild and scoped TypeScript checks.

- LoRA catalog reads now use a typed shared client with common errors, active-aware
  abort/refresh subscriptions and shared feedback. Model invalidation refreshes
  the visible catalog across windows; stale aborted reads cannot replace items.
  Existing uncommitted LoRA import/polling features were not included in the commit
  and their polling still requires a separate migration.
- Gate: boundaries passed (188 modules, 795 dependencies, 0 violations); both
  touched files passed esbuild and scoped TypeScript checks.

- Script editor save/confirmation now uses a typed shared mutation client. Failed
  HTTP responses retain the editor/draft; accepted handoff invalidates script and
  comic views. Cross-window conflict notices remain visible during save feedback;
  successful saves cannot clear a foreign draft. A recovered baseline conflict
  now pauses automatic recovery writes instead of silently rebasing the draft.
- Gate: boundaries passed (189 modules, 798 dependencies, 0 violations); both
  touched files passed esbuild/scoped TypeScript. In-memory action checks passed
  for encoded names, no invalidation on failure and script/comic handoff refresh.

### Pass 2 commit handoff and exact remaining scope

Implementation commits: `c282cd5`, `6bd10f6`, `45748a2`, `d8839f0`,
`c6ca992`, `8852238`, `7b6074c`, `c6b1992`, `64042ef`.

This pass stops at the context handoff point; items 1, 4 and 7 are still partial:

1. Shared creation primitives, model/settings frames and catalog feedback are
   migrated. Cloud/settings/model-files internal forms, feedback and remaining
   legacy classes in resource/workspace subpages still need review/migration.
   A route frame alone does not complete the child page's primitive migration.
4. Comic/script/dub project lists, comic creation options, speaker registration,
   script save/confirm and LoRA catalog reads now follow shared conventions.
   Remaining: dub project actions/job polling/BGM, animate actions/job polling/BGM,
   cloud health/submit/job polling, model-file/catalog download polling, settings
   config/doctor/actions, and the uncommitted LoRA import/job polling features.
   Do not claim all hidden polling is paused. Existing model reads also still
   warrant a concurrent-refresh/stale-response audit.
7. Script/comic creation and speaker registration recover drafts and report
   conflicts. Existing script editor now protects foreign drafts during saves.
   Remaining: animate configuration, cloud form, settings edits, dub BGM and any
   other unsaved editor state not yet using the recovery adapter. LoRA's existing
   session job ID restoration does not recover its unsent import URL. Existing
   comic draft save/clear paths still warrant the same foreign-write audit.

Cloud/animate/settings/model-files implementations are pre-existing untracked
files; they were left untouched and were not added wholesale. Their current
status is a workspace-preservation constraint, not a core blocker or a request
for approval. Future work must continue to isolate authorized changes from those
baselines. No new task in this pass required a core change.

Final integration check: shared WorkstationApp browser bundle passed with
esbuild, entirely in memory. No build output was generated. Latest boundaries:
189 modules, 798 dependencies, 0 violations. Per-step scoped type checks passed.
No npm test, repo-wide tsc or browser interaction validation was run. The commit
path audit contains only packages/ui and this progress document. Pre-existing
style changes remain unstaged, and no core/plugin build artifacts were committed.

Post-handoff verification note: a redundant boundary rerun after the documentation
update failed with native Node allocation errors (Zone Allocation/AlignedAlloc),
including a retry with a 512 MB heap limit. It produced no dependency diagnostics.
The last successful gate for the final implementation commit remains 189 modules,
798 dependencies, 0 violations; no implementation changed after that pass. Treat
these final rerun attempts as environment resource failures, not passing runs.
