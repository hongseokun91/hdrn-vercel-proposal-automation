import { runProposalAutomation } from "../../lib/proposal.js"

export default async function handler(req, res) {
  if (String(process.env.ALLOW_VERCEL_CRON || "true").toLowerCase() !== "true") {
    return res.status(403).json({ ok: false, error: "cron_disabled" })
  }
  try {
    const result = await runProposalAutomation()
    return res.status(200).json({ ok: true, source: "vercel-cron", result })
  } catch (error) {
    return res.status(500).json({ ok: false, source: "vercel-cron", error: error.message })
  }
}
