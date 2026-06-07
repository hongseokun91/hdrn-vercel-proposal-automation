import { runProposalAutomation } from "../../lib/proposal.js"

function isAuthorized(req) {
  const secret = process.env.PROPOSAL_WEBHOOK_SECRET
  if (!secret) return true
  const header = req.headers["x-proposal-secret"] || req.headers["X-Proposal-Secret"]
  const auth = req.headers.authorization || ""
  const querySecret = req.query?.secret
  return header === secret || querySecret === secret || auth === `Bearer ${secret}`
}

export default async function handler(req, res) {
  if (!isAuthorized(req)) return res.status(401).json({ ok: false, error: "unauthorized" })
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).json({ ok: false, error: "method_not_allowed" })
  try {
    const result = await runProposalAutomation()
    return res.status(200).json({ ok: true, result })
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message })
  }
}
