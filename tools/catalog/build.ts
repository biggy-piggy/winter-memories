import { readFileSync, writeFileSync } from 'node:fs'
import { matchEvidence } from './match'
import { prepareCatalog, writeCatalog } from './prepare'
import { catalogReport } from './report'
import { collectEvidence } from './sources'
import { validateCatalog } from './validate'

async function build() {
  const approved = validateCatalog(JSON.parse(readFileSync('catalog/approved.json', 'utf8')))
  const evidence = await collectEvidence(approved.editions.map((e) => e.id))
  const candidates = matchEvidence(evidence)
  const catalog = prepareCatalog(approved, candidates)
  const report = catalogReport(catalog, candidates)
  writeFileSync(
    'catalog/coverage.json',
    JSON.stringify({ version: catalog.version, works: report }, null, 2) + '\n',
  )
  writeCatalog(catalog, 'public/catalog/index.json', candidates)
  console.log(catalog.version, report.length, 'works,', catalog.heroes.length, 'heroes')
}
void build()
