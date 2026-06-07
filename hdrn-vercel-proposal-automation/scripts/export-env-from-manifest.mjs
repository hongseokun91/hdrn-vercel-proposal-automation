import fs from "node:fs"
import path from "node:path"

const input = process.argv[2] || path.join(process.cwd(), "output", "hdrn_notion_manifest.json")
if (!fs.existsSync(input)) {
  console.error(`Manifest 파일을 찾지 못했습니다: ${input}`)
  process.exit(1)
}
const manifest = JSON.parse(fs.readFileSync(input, "utf8"))
const d = manifest.databases || {}
function pick(key) {
  return d[key]?.dataSourceId || d[key]?.databaseId || ""
}
console.log("# Vercel Environment Variables")
console.log(`NOTION_VERSION=2026-03-11`)
console.log(`NOTION_PROPOSAL_INPUT_SOURCE_ID=${pick("proposalInputQueue")}`)
console.log(`NOTION_PROPOSAL_LIBRARY_SOURCE_ID=${pick("proposals")}`)
console.log(`NOTION_AUTOMATION_RUNS_SOURCE_ID=${pick("automationRuns")}`)
console.log(`PROPOSAL_WEBHOOK_SECRET=${cryptoRandom()}`)
console.log("ALLOW_VERCEL_CRON=true")
console.log("USE_OPENAI=false")

function cryptoRandom() {
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + Date.now().toString(36)
}
