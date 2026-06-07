export const NOTION_VERSION = process.env.NOTION_VERSION || "2026-03-11"

export function requireEnv(name) {
  const value = process.env[name]
  if (!value) throw new Error(`${name} 환경변수가 없습니다.`)
  return value
}

export function normalizeId(value) {
  const raw = String(value || "").trim()
  if (!raw) return ""
  const match = raw.replace(/-/g, "").match(/[0-9a-fA-F]{32}/)
  return match ? match[0] : raw
}

export function rt(content) {
  const text = String(content || "")
  if (!text) return []
  const chunks = []
  for (let i = 0; i < text.length; i += 1800) {
    chunks.push({ type: "text", text: { content: text.slice(i, i + 1800) } })
  }
  return chunks
}

export function titleProp(content) { return { title: rt(content) } }
export function richTextProp(content) { return { rich_text: rt(content) } }
export function plainTextFromRichText(arr) { return (arr || []).map((x) => x.plain_text || x.text?.content || "").join("") }

export function propText(page, name) {
  const p = page.properties?.[name]
  if (!p) return ""
  if (p.type === "title") return plainTextFromRichText(p.title)
  if (p.type === "rich_text") return plainTextFromRichText(p.rich_text)
  if (p.type === "url") return p.url || ""
  if (p.type === "select") return p.select?.name || ""
  if (p.type === "status") return p.status?.name || ""
  return ""
}

export async function notionRequest(method, endpoint, body) {
  const token = requireEnv("NOTION_API_KEY")
  const response = await fetch(`https://api.notion.com/v1${endpoint}`, {
    method,
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
      "Notion-Version": NOTION_VERSION,
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await response.text()
  let json = null
  try { json = text ? JSON.parse(text) : null } catch { json = { raw: text } }
  if (!response.ok) {
    const detail = json?.message || text || response.statusText
    throw new Error(`${method} ${endpoint} failed: ${response.status} ${detail}`)
  }
  return json
}

export async function querySource(sourceId, queryBody) {
  const id = normalizeId(sourceId)
  try {
    return await notionRequest("POST", `/data_sources/${id}/query`, queryBody)
  } catch (error) {
    if (!String(error.message).includes("404") && !String(error.message).includes("400")) throw error
    return notionRequest("POST", `/databases/${id}/query`, queryBody)
  }
}

export function sourceParent(sourceId) {
  return { type: "data_source_id", data_source_id: normalizeId(sourceId) }
}

export async function getBlockChildren(blockId) {
  const all = []
  let cursor = undefined
  do {
    const endpoint = `/blocks/${normalizeId(blockId)}/children?page_size=100${cursor ? `&start_cursor=${cursor}` : ""}`
    const page = await notionRequest("GET", endpoint)
    all.push(...(page.results || []))
    cursor = page.has_more ? page.next_cursor : undefined
  } while (cursor)
  return all
}

export function blockPlainText(block) {
  const type = block.type
  const value = block[type]
  if (!value) return ""
  if (value.rich_text) return plainTextFromRichText(value.rich_text)
  if (type === "code") return plainTextFromRichText(value.rich_text)
  return ""
}

export async function readPageText(pageId) {
  const children = await getBlockChildren(pageId)
  const lines = []
  for (const block of children) {
    const text = blockPlainText(block).trim()
    if (text) lines.push(text)
  }
  return lines.join("\n\n").trim()
}

export async function appendBlocks(pageId, blocks) {
  for (let i = 0; i < blocks.length; i += 90) {
    await notionRequest("PATCH", `/blocks/${normalizeId(pageId)}/children`, { children: blocks.slice(i, i + 90) })
  }
}

export function mdToBlocks(markdown) {
  const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n")
  const blocks = []
  let paragraph = []
  const flush = () => {
    const text = paragraph.join("\n").trim()
    paragraph = []
    if (!text) return
    for (let i = 0; i < text.length; i += 1800) {
      blocks.push({ object: "block", type: "paragraph", paragraph: { rich_text: rt(text.slice(i, i + 1800)) } })
    }
  }
  for (const raw of lines) {
    const line = raw.trimEnd()
    const trimmed = line.trim()
    if (!trimmed) { flush(); continue }
    if (/^---+$/.test(trimmed)) { flush(); blocks.push({ object: "block", type: "divider", divider: {} }); continue }
    const h = trimmed.match(/^(#{1,3})\s+(.+)$/)
    if (h) {
      flush()
      const type = h[1].length === 1 ? "heading_1" : h[1].length === 2 ? "heading_2" : "heading_3"
      blocks.push({ object: "block", type, [type]: { rich_text: rt(h[2]) } })
      continue
    }
    if (/^\[■.+■\]$/.test(trimmed) || /^★{3,}/.test(trimmed)) {
      flush(); blocks.push({ object: "block", type: "heading_2", heading_2: { rich_text: rt(trimmed) } }); continue
    }
    const bullet = trimmed.match(/^-\s+(.+)$/)
    if (bullet) { flush(); blocks.push({ object: "block", type: "bulleted_list_item", bulleted_list_item: { rich_text: rt(bullet[1]) } }); continue }
    const numbered = trimmed.match(/^(\d+)\.\s+(.+)$/)
    if (numbered) { flush(); blocks.push({ object: "block", type: "numbered_list_item", numbered_list_item: { rich_text: rt(numbered[2]) } }); continue }
    paragraph.push(line)
  }
  flush()
  return blocks
}
