# gbif-map: a small tree with a sidecar of GBIF matches

Test data for `examples/gbif-map`: a Newick tree whose tip labels are not GBIF names, and the CSV that an ingestion step would have
made, matching each label to a GBIF taxon key and the name GBIF interprets it as.

| File             | What                                                                                                                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `acacia.nwk`     | 11 tips: vernacular names with underscores (`Australian_Blackwood`), one misspelt Latin name (`Acacia_salinga`), one correct one (`Acacia_verticillata`), and `Wattle_sp_nov`, which has no row in the CSV, to show an unmatched tip. The root is named `Acacia` |
| `acacia.taxa.csv` | `taxonKey`, `scientificName` (the name GBIF interprets it as) and `nameInTree` (the tip label or node name, the column that holds the ID: read with `idColumn`). The row `Acacia` is the root |
| `annotated.nwk`  | 4 tips with the labels of a GBIF-annotated tree (`Order_Family_Genus_species`) and one barcode label that GBIF could not match. For the upload of a tree and a CSV of one's own |
| `annotated.taxa.csv` | The CSV in the form GBIF writes next to an annotated tree: `nodeId, parentId, label, nodeType, support, gbifId, scientificName, taxonKey, matchIssues`, a row for every node, the `label` column the ID |
| `carabidae-mini.nwk`, `carabidae-mini.taxa.csv` | 3 tips (`ID6208`, `ID31132`, `ID6201`) of the Carabidae tree in GBIF's test registry with their rows of the interpreted CSV (`gbifId` is the occurrence with the sequence). The mock of the API in the browser check |

**Provenance.** The taxon keys, scientific names and vernacular names are taken from GBIF's taxon records for ten _Acacia_ species, as
supplied by Morten Høfft (the GBIF names are CC0). **Unverified:** that each key still resolves to that name today. The tree is
invented: its topology and branch lengths are arbitrary, and it is not a phylogeny of these species. Which label stands for which
species (for example `Acacia_salinga` for _Acacia saligna_) was chosen for the demo. No licence issue: nothing here comes from a third-party tree.

The root, `Acacia`, has key `LV7` (https://www.gbif.org/taxon/LV7) from Morten Høfft. Its name `Acacia Mill.` is taken from the match of the
genus name against GBIF's backbone (`api.gbif.org/v1/species/match?name=Acacia`, key 2978223). **Unverified:** that `LV7` is the same
name: the v1 species API does not take `LV7`.

`annotated.*`: the rows are four of the 9,524 tips of GBIF's test-registry file `global_tree_renamed_fixed.nex` and its annotation CSV
(dataset `f1aa8c50-3c61-4046-acac-9564ee26c323`, supplied by Morten Høfft); the tree is invented (arbitrary topology and lengths). The
match is to the order, not the species (`Ginkgoales_Ginkgoaceae_Ginkgo_biloba` gives `Ginkgoales`, key `39Q`). The last tip and its row
are made up to show `TAXON_MATCH_NONE`. **Unverified:** the licence of that dataset; only four rows are copied here.

`carabidae-mini.*`: three real tips and rows (with their branch lengths) of dataset `507aebc3-40da-4381-83be-53efb8ef092a`, file
`carabidae.tree`, fetched from `api.gbif-test.org` on 2026-12-15; the tree is those tips joined by hand. **Unverified:** the licence of that dataset.
