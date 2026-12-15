# Example: GBIF names and links (a tree with a CSV of GBIF matches)

A Newick tree whose tips are not GBIF names, and a CSV that matches them: the tree shown with the library's public API. The same data with a map of the occurrences of the selected clades is [`examples/gbif-map-view`](../gbif-map-view).

The matching itself (label to taxon key) is assumed done earlier, when the tree was ingested, as GBIF does for occurrences. The CSV is
its result: `taxonKey`, `scientificName` (the name GBIF interprets the label as) and `nameInTree` (the tip label or node name, the ID column). The tree and the CSV are in
[`data/gbif-map`](../../data/gbif-map) (11 tips, invented tree, one tip with no match, and the root `Acacia` with a row of its own).

| What you see                                       | API                                                                                                          |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| The tree and the CSV, kept apart                   | `parseNewick`, `parseSidecar(csv, { idColumn: 'nameInTree' }).bind(tree)` from `@canopy/io`                                              |
| GBIF name, name in the tree, or both on the tips   | `formatLabel(label, node)` through `viewer.setOptions`: the name is read from the sidecar by node, also for the named root       |
| A popup on a tip or the root with links to gbif.org | `viewer.on('click')` with `preventDefault()`, and `Overlay`                                                  |
| A tree file and a GBIF CSV of your own             | the two file inputs in the bar: Newick or NEXUS (gzipped or not) through `parseTree`, the CSV bound with `idColumn` `label` (GBIF's annotation CSV) or `nameInTree`, then `viewer.setTree`. A file that does not parse changes nothing |
| A dataset of GBIF's phylogeny API                   | "From GBIF" in the side panel: `GET /v1/experimental/dataset/<key>/phylogeny` lists the files and trees; the tree file (`<file>/<n>`) and the tree's `interpretedUrl` CSV (fetched as https) are shown as an upload would be. `gbifId` is the occurrence with the sequence, linked on the card. The API is `api.gbif-test.org`; the browser check answers it with a fixture |
| Tips with no row, rows with no tip                 | `binding.report` (`tipsWithoutRow`, `unmatchedIds`)                                                          |

The page can also load a tree and its interpreted CSV from your own files (the two file inputs in the bar) or from a dataset of GBIF's phylogeny API ("From GBIF" in the side panel, which uses `api.gbif-test.org`).

```
npm run dev -w examples/gbif-map     # http://127.0.0.1:5311 (?cpu=1 for a CPU canvas)
```

The browser check is `tests/browser/scripts/check-gbif-map.mjs`.
