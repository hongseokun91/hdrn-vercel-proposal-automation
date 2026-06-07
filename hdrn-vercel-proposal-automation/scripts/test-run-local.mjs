import fs from "node:fs"
import path from "node:path"

const envPath = path.join(process.cwd(), ".env.local")
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const idx = trimmed.indexOf("=")
    if (idx > 0) process.env[trimmed.slice(0, idx)] = trimmed.slice(idx + 1)
  }
}
const { runProposalAutomation } = await import("../lib/proposal.js")
console.log(await runProposalAutomation())
