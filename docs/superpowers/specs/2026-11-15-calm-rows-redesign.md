# Calm rows redesign (app first, website after)

Date: 2026-11-15. Branch: `redesign/calm-rows` (worktree `worktrees/App-redesign`). Nothing pushed.

## What the owner asked for

"Redesign the entire website and iOS app." Asked what bothers them most, the owner ticked all four:
too much on each screen, hard to find things, too many steps, does not feel like a real iPhone app.

## Decisions (all owner picks, 2026-11-15)

| Question | Pick |
|---|---|
| Look | Direction A "Calm rows" plus some tortoise green. Same brand, serif headings, white pages. |
| Colour rule | Green means trust and where you are. Blue is the one main button on a screen. |
| Order | iPhone app first. The phone web build shares the screens. Desktop website after. |
| Structure | Four tabs: People, Help, Messages, Profile. Family has three (no Help). The owner picked "Me"; it reads Profile because the help, legal and store review texts name Profile. |
| Rows | Show stage, a green progress line and the score. Supersedes name-only rows (2026-08-26). |
| Middle button | Removed. Ask Help is the one filled button at the top of the elder's Help tab. Supersedes the raised centre button. |
| Top bar | Wordmark left, trust number and bell right. Add friends / Add parent is the last row of the list. Supersedes the centred wordmark and captioned buttons (2026-08-19 to 08-26). |
| Ask AI | Stays floating where it is. The owner did not tick moving it. |

Feature freeze (Rule 0b) holds: no feature is added or removed. Things only move.

Sample page shown to the owner: https://claude.ai/artifact/4HdyuxsFz2EA6HhCw5nTf4

## Phases

1. **Shell (done on this branch).** Four-tab bar, simpler top bar, richer hub rows, Add row, green trust ladder, Ask Help button on the Help tab.
2. **Profile tab (done).** The long list is four named groups: My trust, My people, Help and guide, Settings. My boxes sits in My people, since a one-row group is noise. Also done: the role choice page as three cards with icons.
3. **Lists as rows.** Add Friends and Offer Help drop their outlined boxes for rows with hairlines (design direction 2026-07-12).
4. **Crowded pages.** My Family (two stacked segment bars and a wall of text), Updates (full blue wash), family home news feed, What I pass on.
5. **Remaining pages.** Trust Score, check-in, chat, person page, sign-in pages: apply the colour rule and spacing.
6. **Motion and HCI walk.** Emil rules on every transition, then the ten heuristics screen by screen.
7. **Desktop website.** Port the finished look to `Projects/ToWin` on its own branch.

Each phase ends with jest green, lint clean, and a look by the owner before the next starts.

## Phase 1 file map

- `src/lib/roles.js`: `homeTabFor()`, `helpTabFor(role)`; `secondTabFor` removed.
- `app/(tabs)/_layout.jsx`: four slots, no `CenterActionButton`, green active tint, `backBehavior="history"`.
- `app/(tabs)/posted-help.jsx`: Ask Help button beside the heading.
- `app/(tabs)/action.jsx`: the elder's form gets a back arrow.
- `src/components/ui/NavRow.jsx`: two doors only.
- `src/components/ui/AddRow.jsx` (new), `src/components/trust/StageLine.jsx` (new).
- `src/components/trust/MyHelpersPanel.jsx`, `MyEldersPanel.jsx`, `src/components/family/FamilyHomePanel.jsx`: richer rows, Add row.
- `src/components/trust/TrustLadder.jsx`, `HelperSeatDetail.jsx`, `ElderSeatDetail.jsx`: trust is green.
- `__tests__/redesign-shell.test.js` (new) plus the pinned tests that named the old shape.

## Not yet checked

Verified by jest and lint only. No simulator or phone look yet. Two things to watch on a device:
the back arrow on the Ask Help form (it relies on tab history), and the tab bar height, which still
carries the room the raised button needed.
