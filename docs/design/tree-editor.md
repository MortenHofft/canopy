# A tree editor in the library (design, #188)

**Status: a proposal, not built.** The issue is [#188](https://github.com/MortenHofft/canopy/issues/188): the explorer holds the logic that makes a
tree editable, so every app that wants reroot, collapse or "show only" rewrites it (gbif-web: about 400 lines, as the issue reports; **unverified**
here). Sources for what follows: `examples/explorer/src/Explorer.tsx` (the `Step` history, `apply`, `back`, `navigate`, the `view` memo and `treeMap`,
read on 2026-12-18) and `packages/tree-ops/src/index.ts` (what is exported).

## What the explorer keeps, and why it is fiddly

Three sets of node ids at once, each a different tree:

| Name        | What                                                                 | Changes when                         |
| ----------- | -------------------------------------------------------------------- | ------------------------------------ |
| `published` | the tree the app passed in, and that its data (a sidecar) is bound to | never, until the app passes another  |
| `tree`      | `published` after the edits (reroot, ladderize, midpoint root)        | an edit, Undo, Reset                 |
| `shown`     | `tree` seen through the focus ("Show only"), what the viewer draws    | navigation (Show only, Up, Back)     |

Around them: the colours (`clades`) and the collapsed clades, which are node ids of `tree` and must follow their tips through an edit
(`followClades`); the focus, which navigation keeps through edits (`remapFocus`); the history of steps with the node map of each edit, trimmed to
a memory budget (`trimHistory`, `treeBytes`); and the map the viewer is given so it keeps the view (`treeMap`, composed over up to three legs).
None of this touches React except the `useState` that holds it, and it is a large part of `Explorer.tsx` (not counted).

The gap the issue names: **no function maps a node of `tree` back to a node of `published`**. The explorer needs none (its sidecar is not bound
to ids), but an app with a sidecar does. The history already holds the maps: `toPublished` is `invertMap` composed over `history[k].map` for k from
the last step down to 1, as `back` does for Undo. An edit that adds a node has none to send back, so `toPublished` would give -1 for it (`back` says the same of an edit that added nodes; which ops do, if any, I
have not checked). **Unverified:** that every op's map is invertible this way; `back` relies on it for Undo, and the
explorer's check covers Undo and Reset, not every op.

## Proposed split

Following "headless first" (CLAUDE.md): the logic is a plain class in a package with no DOM, the hook a thin wrapper.

1. **`@canopy/tree-ops`: `TreeEditor`** (no React, no DOM). Constructed with `published` and `{ undoBudget }`. State: the history, `clades`,
   `collapsed`, `focus`. Methods: `apply(op)`, `undo()`, `reset()`, `navigate(focus)`, `collapseTo(n)`, `expandAll()`, `expandInPlace(node)`,
   `showOnly(node)`, `up()`, `setClades()`. Read: `tree`, `shown`, `toPublished(node)`, `toTree(shownNode)`, `shownClades`, `shownCollapsed`,
   `treeMap` (what to pass to the viewer after the last change), `canUndo`, `notes` (what an edit removed: "2 colours removed"). It emits a change
   event; it holds the logic now in `apply`, `back`, `navigate`, `view`, `treeMap`, `trimHistory`.
2. **`@canopy/react`: `useTreeEditor(published, options)`** returning that state and methods, through `useSyncExternalStore`, with a stable identity for
   unchanged parts (the package already has `useShallowStable` in `hooks.ts`).
3. **`useTreeSearch(tree, viewer)`** (the second hook of the issue): a thin hook over `createSearchIndex` (already in `@canopy/viewer`), keeping the
   matches, the current one and next and previous. Small; independent of the editor.
4. **The explorer** becomes a consumer of both, so the example and the library cannot drift. Its browser check
   (`check-explorer.mjs`, which drives every control) is the regression test for the move.

## Open questions

- **Is the editor one class or several?** Undo history, focus and collapsed state are independent enough to split; keeping them in one object is
  what makes the id maps consistent (an edit remaps all three). Leaning to one class with the pieces as methods.
- **Search state in the editor?** The explorer builds its search index per tree and invalidates it on edits (`searchIndex` ref). A hook that takes
  `tree` handles that without the editor knowing about search.
- **Where do the ops live?** The editor takes an op as `(tree) => OpResult`, so any tree-ops function (or an app's own) fits. The explorer's menu
  items stay in the explorer.
- **Size.** Moving this is the largest of the five issues of 2026-12-18 and changes the explorer's state handling throughout; it should be its own branch and
  go through `check-explorer.mjs` unchanged.
