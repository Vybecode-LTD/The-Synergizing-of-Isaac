---
feature: "Which should I take?" in the builder
status: done         # built in PR #27; merged and live 2026-12-11 (`b004563`), checked live
approved: 2026-12-11 # the assessment's #7, which needs no owner decision; the owner said "keep working here" after #24 and #25
plan: this file (one PR)
pr: 27
---

# Contract: "Which should I take?"

## 1. Goal
Mid-run, a player faces a choice: two items on Devil Room pedestals, a choice pedestal, a shop. In the
builder they add the pickups they could take (one to four), and for each one they see what it would add to
the build on screen: the synergies it completes, best first; the transformation progress it brings; its own
stat changes, quality and devil price. When one choice stands out by known synergies it gets a **Best
fit** sticker that says why. **Take it** adds that choice to the build and clears the choices.
(`dev plans/assessment-2026-12-10-whats-next.md`, #7.)

## 2. Interfaces
`web/src/engine/choices.ts` (new; pure, no React):
- `interface Pick { kind: PickupKind; id: number }`
- `interface ChoiceTransformation { id: string; name: string; after: TransformationProgress; completes: boolean; completesInPlus: boolean }`:
  `after` is the build's progress with the choice taken; `completes` means Repentance's count reaches
  `needs` with it and did not without it, and `completesInPlus` the same for Repentance+.
- `interface Choice extends Pick { gains: Synergy[]; best: Rating | null; transformations: ChoiceTransformation[]; stats: StatLine[] }`:
  `gains` are the synergies `findSynergies` finds with the choice added and not without it, best first.
- `compareChoices(build: Build, data: GameData, picks: readonly Pick[], synergies?: Synergy[]): Choice[]`:
  one per pick, in the order given. The character's starting items count, as everywhere in the builder.
- `bestFit(choices: readonly Choice[]): number | null`: the index of the one choice that leads on, in turn,
  the best rating among its gains, then the number of gains, then the number of transformations it
  completes (Repentance's count). `null` with fewer than two choices, when two or more tie at the top, or
  when the leader gains nothing and completes nothing.
- `fitReason(choice: Choice, data: GameData): string`: why it leads, e.g. "S synergy with Brimstone" or
  "Completes Guppy".
- `MAX_CHOICES = 4`.

`web/src/hooks/BuildStore.tsx`: the store also holds `choices: Pick[]` and `setChoices`, kept in
`sessionStorage` (`isaac-toys:choices:v1`): they survive opening an item's page and a reload, and end with
the tab. `hooks/storage.ts` gains a `session` flag on `readStored` and `writeStored`.

React: `components/builder/Choices.tsx` (new), a section titled "Which should I take?" in the builder's
results, after the synergies: its own `EntityPicker` ("Add a pickup you could take"), which leaves out what
is in the build and what is already a choice; one card per choice with its sprite, name (a link to its
page), quality or Trinket tag, effect line, devil price, the first three gains with "and N more", the
transformation rows, its stat chips, a remove button, and **Take it** (unavailable when the build has no
room for that kind). `BuilderPage` wires it; **Clear all** clears the choices too.

## 3. Data
None. Everything shown is in `data/` already.

## 4. Files
`web/src/engine/choices.ts` and `choices.test.ts`; `web/src/hooks/BuildStore.tsx`, `storage.ts`;
`web/src/components/builder/Choices.tsx`; `web/src/components/builder/Suggestions.tsx` (its `partners`
wording moves to `engine/choices.ts` so both say "with Brimstone" the same way); `web/src/pages/BuilderPage.tsx`;
`web/src/styles/components/builder.css`; `web/src/app.test.tsx`; `web/e2e/site.e2e.ts`; `docs/TESTING.md`;
`dev plans/README.md`.

## 5. Conventions this follows
`CLAUDE.md` rule 4 (tokens, `design:audit`, `check_roles.py`, the rendered-contrast gate in every state);
the builder's tile and sticker styles (`.suggestion`, `.transformation`); the `verify-real-pass` skill.

## 6. Non-goals
1. Not in the address bar: there, the address is the build, and Tag Manager counts each history change as
   a page view (decision 0009). A choice can't be shared by link.
2. No server change, no crawler HTML and so no parity: the panel exists only in the browser.
3. Best fit weighs only the curated and the visitor's own synergies and transformations, never quality,
   stats or price: those are shown, and the player weighs them. The note under the cards says so.
4. No AI read of the choices: that is a paid call, and the owner decides the AI budget.
5. Greed mode, shop prices and Repentance+ pools are out.

## 7. Acceptance
- `choices.test.ts`: gains leave out what the build already has; a character's own synergy counts only for
  that character; a trinket choice; a choice that finishes Guppy completes it, and one past `needs` does not;
  a Repentance+ only count; stats are the choice's own; `bestFit` picks the best rating, then the count, then
  a transformation, and gives `null` for one choice, a tie, or nothing gained; `fitReason`'s two forms.
- `app.test.tsx`: with Brimstone in the build, two choices show their gains and the Best fit sticker on the
  right one; removing one drops the sticker; Take it adds it to the address and clears the choices; the
  choices survive a visit to an item page; Clear all clears them.
- `web/e2e/site.e2e.ts`: the same comparison in a real browser, against the server's CSP.
- The rendered-contrast gate passes with choices on screen, in light and dark, at 1440 and 390.

## Changes after approval
- A pickup's synergy that needs nothing else reads "on its own"; "for this character" is kept for a
  character's (both in `partnersText`, which the One pickup away tiles share).
- `bestFit` has no separate "the leader adds nothing" check: such choices all score the worst, so they can
  only tie. The behaviour in section 2 is unchanged.
- The full panel's search box says "Remove a choice to add one" (the longer text was cut off at 390px).
- The panel shows on an empty builder too, after the examples (Codex on PR #27): the first choice of a run
  comes before anything is in the build, and removing the last pickup no longer hides the choices.
- `EntityPicker` writes its "Nothing called" row only when something was typed: with two pickers on the
  builder, the empty one's hidden row made two.
