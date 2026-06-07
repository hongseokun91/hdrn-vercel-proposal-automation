export default function handler(req, res) {
  res.status(200).json({
    ok: true,
    service: "hdrn-vercel-proposal-automation",
    hasNotionKey: Boolean(process.env.NOTION_API_KEY),
    hasInputSource: Boolean(process.env.NOTION_PROPOSAL_INPUT_SOURCE_ID),
    hasProposalSource: Boolean(process.env.NOTION_PROPOSAL_LIBRARY_SOURCE_ID),
    hasRunsSource: Boolean(process.env.NOTION_AUTOMATION_RUNS_SOURCE_ID),
  })
}
