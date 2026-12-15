// Browser check of the GBIF names and links example (examples/gbif-map): a Newick tree with a CSV sidecar of GBIF matches, shown with the library
// as it is. The tip names follow the toggle (GBIF name, name in the tree, both), a tip with no match keeps its own name and is listed
// in the match report, and a click on a tip opens a card with the links to gbif.org. No page errors.
//   node tests/browser/scripts/check-gbif-map.mjs [--url http://127.0.0.1:5311/]   (dev server: npm run dev in examples/gbif-map)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromiumPath } from './chromium.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const url = args.url || 'http://127.0.0.1:5311/';
let failures = 0;
const ok = (c, m) => {
  console.log((c ? '  ok   ' : '  FAIL ') + m);
  if (!c) failures++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ executablePath: chromiumPath(), headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1300, height: 800 } });
page.setDefaultTimeout(10000);
page.on('pageerror', (e) => {
  console.log('PAGEERR', e.message);
  failures++;
});
await page.goto(`${url}${url.includes('?') ? '&' : '?'}cpu=1`);
await page.waitForFunction(() => window.__example?.viewer.getStats().frames > 0, null, { timeout: 60000 });
await sleep(300);
const ev = (fn, arg) => page.evaluate(fn, arg);

// ---- the match report
const tips = await ev(() => window.__example.viewer.getTree().tipLabels.slice());
ok(tips.length === 11, `the tree has 11 tips (${tips.length})`);
ok(
  /10 of 11 tips matched/.test(await page.locator('#summary').innerText()),
  `the summary counts the matched tips ("${await page.locator('#summary').innerText()}")`,
);
ok((await page.locator('#unmatched li').allInnerTexts()).join() === 'Wattle_sp_nov', 'the tip without a row is listed');
ok((await page.locator('#unused li').allInnerTexts()).join() === 'none', 'every row has a tip');

// ---- the names follow the toggle (the DOM anchors of the labels carry the text)
const labels = () =>
  ev(() => Object.fromEntries([...document.querySelectorAll('.phylo-tree [data-tip-id]')].map((a) => [a.dataset.tipId, a.textContent.trim()])));
let l = await labels();
ok(l.Australian_Blackwood === 'Acacia melanoxylon R.Br.', `GBIF name by default (${l.Australian_Blackwood})`);
ok(l.Acacia_salinga === 'Acacia saligna (Labill.) H.L.Wendl.', `a misspelt label shows the name GBIF interprets it as (${l.Acacia_salinga})`);
ok(l.Wattle_sp_nov === 'Wattle sp nov', `a tip with no match keeps its own name (${l.Wattle_sp_nov})`);
await page.locator('input[name=names][value=original]').check();
await sleep(300);
l = await labels();
ok(
  l.Australian_Blackwood === 'Australian Blackwood' && l.Acacia_salinga === 'Acacia salinga',
  `"Name in the tree" shows the labels as they are (${l.Australian_Blackwood}, ${l.Acacia_salinga})`,
);
await page.locator('input[name=names][value=both]').check();
await sleep(300);
l = await labels();
ok(l.Blue_Wattle === 'Acacia dealbata Link (Blue Wattle)', `"Both" shows the two (${l.Blue_Wattle})`);

// ---- a click on a tip opens the card, with the links; a tip with no match has only the search
const click = async (label) => {
  const at = await ev((t) => {
    const v = window.__example.viewer;
    const p = v.nodePosition(v.tipNode(t));
    const r = v.element.getBoundingClientRect();
    return p && { x: r.left + p.x, y: r.top + p.y };
  }, label);
  await page.mouse.click(at.x, at.y);
  await sleep(250);
};
await click('Australian_Blackwood');
let hrefs = await page.locator('.tip-card a').evaluateAll((as) => as.map((a) => a.href));
ok((await page.locator('.tip-card').getAttribute('data-tip-id')) === 'Australian_Blackwood', 'a click on a tip opens its card');
ok(hrefs[0] === 'https://www.gbif.org/taxon/8PN2', `the card links to the taxon (${hrefs[0]})`);
ok(
  hrefs[1] === 'https://www.gbif.org/occurrence/search?verbatimScientificName=Australian_Blackwood',
  `and to a search on the name in the tree (${hrefs[1]})`,
);
await click('Wattle_sp_nov');
hrefs = await page.locator('.tip-card a').evaluateAll((as) => as.map((a) => a.href));
ok(hrefs.length === 1 && hrefs[0].includes('verbatimScientificName=Wattle_sp_nov'), 'a tip with no match has no taxon link, only the search');
ok((await page.locator('.tip-card dd').allInnerTexts()).includes('no match'), 'and says so');

// ---- the root is a named node with a row of its own (Acacia, LV7): a card on its marker, and it is found by its GBIF name
await page.locator('input[name=names][value=interpreted]').check();
await sleep(300);
await page.mouse.click(5, 5); // off the card
const root = await ev(() => {
  const v = window.__example.viewer;
  const p = v.nodePosition(0);
  const r = v.element.getBoundingClientRect();
  return p && { x: r.left + p.x, y: r.top + p.y };
});
ok(!!root, 'the root has a position');
await page.mouse.click(root.x, root.y);
await sleep(250);
hrefs = await page.locator('.tip-card a').evaluateAll((as) => as.map((a) => a.href));
ok(
  (await page.locator('.tip-card h3').innerText()) === 'Acacia Mill.',
  `a click on the root marker opens its card, headed by the GBIF name (${await page.locator('.tip-card h3').innerText()})`,
);
ok(hrefs[0] === 'https://www.gbif.org/taxon/LV7', `the root card links to the taxon (${hrefs[0]})`);
ok((await page.locator('.tip-card dd').allInnerTexts()).includes('11'), 'and says how many tips it holds');
await page.locator('.phylo-search input').fill('acacia mill');
await sleep(300);
ok(
  (await page.locator('.phylo-search [role=option]').allInnerTexts()).some((t) => t.includes('Acacia Mill.')),
  'search finds the root by its GBIF name',
);

// ---- a tree and a CSV of one's own, as GBIF writes the CSV (label is the ID, a row for every node, a match to the order)
await page.locator('#tree-file').setInputFiles(fileURLToPath(new URL('../../../data/gbif-map/annotated.nwk', import.meta.url)));
await page.locator('#csv-file').setInputFiles(fileURLToPath(new URL('../../../data/gbif-map/annotated.taxa.csv', import.meta.url)));
await page.waitForFunction(() => window.__example.viewer.getTree().tipCount === 4);
await page.waitForFunction(() => /3 of 4 tips matched/.test(document.getElementById('summary').textContent));
ok((await page.locator('#unmatched li').allInnerTexts()).join() === 'Unknown_barcode_BOLD-AAY9497', 'the tip GBIF could not match is listed');
ok((await page.locator('#unused li').allInnerTexts()).join() === 'none', 'the rows of inner nodes (no label) are not reported as rows without a tip');
await sleep(300);
l = await labels();
ok(l.Pinales_Pinaceae_Pinus_jeffreyi === 'Pinales Gorozh.', `the tip shows the name GBIF interpreted it as (${l.Pinales_Pinaceae_Pinus_jeffreyi})`);
await click('Pinales_Pinaceae_Pinus_jeffreyi');
hrefs = await page.locator('.tip-card a').evaluateAll((as) => as.map((a) => a.href));
ok(hrefs[0] === 'https://www.gbif.org/taxon/C7ZVH', `its card links to the taxon (${hrefs[0]})`);
await click('Unknown_barcode_BOLD-AAY9497');
ok((await page.locator('.tip-card dd').allInnerTexts()).includes('TAXON_MATCH_NONE'), 'a tip GBIF could not match shows its match issue');
await page.locator('#tree-file').setInputFiles({ name: 'bad.nwk', mimeType: 'text/plain', buffer: Buffer.from('(((') });
await sleep(300);
ok((await ev(() => window.__example.viewer.getTree().tipCount)) === 4, 'a tree file that does not parse leaves the tree as it was');
ok(/bad\.nwk/.test(await page.locator('#status').innerText()), 'and says which file failed');

// ---- from the GBIF API (answered here by the fixture: the check does not need the network)
const fx = (f) => readFileSync(fileURLToPath(new URL(`../../../data/gbif-map/${f}`, import.meta.url)), 'utf8');
const KEY = '507aebc3-40da-4381-83be-53efb8ef092a';
const API = `https://api.gbif-test.org/v1/experimental/dataset/${KEY}/phylogeny`;
const interpretedUrl = `${API.replace('https', 'http')}/mini.tree/0/interpreted`; // the API gives http
const seen = [];
await page.route('https://api.gbif-test.org/**', (route) => {
  const u = route.request().url();
  seen.push(u);
  const cors = { 'access-control-allow-origin': '*' };
  if (u === API) {
    const tree = { index: 0, externalNodeCount: 3, interpretedUrl };
    return route.fulfill({ headers: cors, json: [{ fileName: 'mini.tree', format: 'NEWICK', trees: [tree], treesTruncated: false }] });
  }
  if (u === `${API}/mini.tree/0`) return route.fulfill({ headers: cors, contentType: 'text/plain', body: fx('carabidae-mini.nwk') });
  if (u === `${API}/mini.tree/0/interpreted`) return route.fulfill({ headers: cors, contentType: 'text/csv', body: fx('carabidae-mini.taxa.csv') });
  return route.fulfill({ status: 404, headers: cors, body: '' });
});
await page.locator('#dataset').fill(`https://www.gbif.org/dataset/${KEY}`);
await page.locator('#api-form button').click();
await page.waitForFunction(() => window.__example.viewer.getTree().tipCount === 3);
ok(
  seen.every((u) => u.startsWith('https://')),
  `every request is https, though the API names its interpreted URL with http (${seen.length})`,
);
await page.waitForFunction(() => /3 of 3 tips matched/.test(document.getElementById('summary').textContent));
await sleep(300);
l = await labels();
ok(l.ID6201 === 'Hygrobia hermanni (Fabricius, 1775)', `the tips show the names GBIF interpreted (${l.ID6201})`);
await click('ID6208');
hrefs = await page.locator('.tip-card a').evaluateAll((as) => as.map((a) => a.href));
ok(hrefs[0] === 'https://www.gbif.org/taxon/Q7V45', `the card links to the taxon (${hrefs[0]})`);
ok(hrefs.includes('https://www.gbif.org/occurrence/1252047350'), 'and to the occurrence that holds the sequence (gbifId)');
ok((await page.locator('.tip-card dd').allInnerTexts()).includes('TAXON_MATCH_HIGHERRANK'), 'and shows the match issue');
ok(/mini\.tree, from GBIF/.test(await page.locator('#status').innerText()), 'the status names the tree loaded');

await browser.close();
console.log(failures ? `FAILED (${failures})` : 'OK');
process.exit(failures ? 1 : 0);
