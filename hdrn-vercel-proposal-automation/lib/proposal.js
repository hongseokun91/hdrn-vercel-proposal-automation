import { appendBlocks, mdToBlocks, notionRequest, propText, querySource, readPageText, richTextProp, rt, sourceParent, titleProp } from "./notion.js"

function shorten(text, max = 1800) {
  const s = String(text || "").replace(/\s+/g, " ").trim()
  return s.length > max ? s.slice(0, max - 1) + "…" : s
}
function extract(regex, text, fallback = "") {
  const m = String(text || "").match(regex)
  return m ? (m[1] || m[0]).trim() : fallback
}
function detectProjectTitle(requestText, requestTitle) {
  return extract(/\[프로젝트 개요\]\s*-\s*([^\[]+)/, requestText, requestTitle || "고객 요청 기반 제안서").replace(/\s+/g, " ").trim()
}
function detectCategory(requestText) {
  const t = requestText
  if (/키오스크|음성|STT|TTS|모델하우스|상담사/.test(t)) return "AI 음성 상담 키오스크"
  if (/ASP\.NET|aspx|리뉴얼|퍼블리싱|HTML5|CSS3/.test(t)) return "웹사이트 리뉴얼 / 퍼블리싱"
  if (/예약|신청|매칭|플랫폼/.test(t)) return "플랫폼 / 신청·예약 시스템"
  if (/홈페이지|웹사이트|랜딩/.test(t)) return "웹사이트 / 관리자 포함 웹"
  if (/마케팅|블로그|SEO|AEO|GEO/.test(t)) return "마케팅 자동화 / 콘텐츠 시스템"
  return "맞춤형 웹/소프트웨어 개발"
}
function detectScope(requestText) {
  const items = []
  if (/기획|시나리오|화면/.test(requestText)) items.push("상세 기획, IA/PRD, 사용자·관리자 화면 흐름 정리")
  if (/디자인|UI|UX|Figma|Adobe XD/.test(requestText)) items.push("주요 화면 UI/UX 디자인 및 화면 설계")
  if (/퍼블리싱|HTML5|CSS3|JavaScript|반응형/.test(requestText)) items.push("HTML5/CSS3/JavaScript 기반 반응형 퍼블리싱")
  if (/ASP\.NET|aspx|Master Page|MSSQL/.test(requestText)) items.push("기존 ASP.NET/aspx 구조와 연동 가능한 프론트 영역 반영")
  if (/프런트|프론트|Client|클라이언트|키오스크/.test(requestText)) items.push("사용자 화면 및 클라이언트 개발")
  if (/백엔드|서버|DB|데이터베이스|관리자/.test(requestText)) items.push("백엔드 API, DB 설계, 관리자 페이지, 데이터 조회/다운로드 기능 개발")
  if (/음성|STT|TTS|자연어|AI|생성형/.test(requestText)) items.push("STT/TTS 및 생성형 AI 연동, 질문 의도 분류, 답변 생성 로직 구현")
  if (/통계|대시보드|엑셀|다운로드/.test(requestText)) items.push("이용 내역, 방문객 정보, 질문 키워드 통계, 엑셀 다운로드 기능 구현")
  return items.length ? items : ["요구사항 정리", "UI/UX 설계", "프론트엔드/백엔드 개발", "관리자 기능 개발", "테스트 및 납품 지원"]
}

function buildDemoBlock({ demoUrl, demoPassword, adminCode }) {
  return `아래 링크에서 요청 내용을 기반으로 제작한 데모 타입을 확인하실 수 있습니다.

[■데모 타입 확인 링크■]

아래 링크에서 제안 내용을 먼저 확인하신 뒤, 페이지 안의 [데모타입 확인] 버튼을 누르면 비밀번호 입력 후 실제 데모를 확인하실 수 있습니다.

링크: ${demoUrl || "[데모 링크 입력 필요]"}
비밀번호: ${demoPassword || "[비밀번호 입력 필요]"}
데모타입 중간에 운영 관리자 인증은 ${adminCode || "[관리자 인증 코드 입력 필요]"}입니다.

※ 해당 링크는 위시켓 내에서 귀사의 데모 타입을 확인하실 수 있도록 제공되는 사전 검토용 링크입니다.
※ 링크 내에는 위시켓을 제외한 개인 연락처, 외부 연락 수단, 직접 거래를 유도하는 정보가 포함되어 있지 않습니다.
※ 계약 전까지 모든 문의와 커뮤니케이션은 위시켓 메시지를 통해 진행 부탁드립니다.

확인 후 궁금하신 점이나 보완이 필요한 부분이 있다면 위시켓 메시지로 편하게 말씀 부탁드립니다.`
}

function buildImplementationPlan(requestText, projectTitle, category, scopeItems) {
  if (/키오스크|음성|STT|TTS|모델하우스|상담사/.test(requestText)) {
    return `[■AI음성상담사 구현 기획안■]

AI 음성 상담사 설계 기획안

복잡한 AI 시스템을 처음부터 과도하게 구축하기보다, 현장에서 반복되는 질문을 빠르게 안내하고 상담사에게 필요한 고객 정보를 자연스럽게 전달하는 데 집중합니다.

1. 기본 상담 흐름
방문객은 키오스크에서 이름과 연락처를 입력한 뒤 관심 내용을 선택하거나 음성으로 질문합니다. 시스템은 질문을 인식한 뒤 사전 등록된 안내 자료를 기준으로 답변하고, 답변은 음성과 화면 카드로 동시에 제공합니다.

2. 초기 구현 범위
- 방문객 정보 입력/저장
- STT 기반 질문 텍스트 변환
- 질문 의도 분류 및 FAQ 매칭
- 답변 문장 생성 및 TTS 출력
- 관련 텍스트/이미지 동기화 노출
- 관리자 페이지에서 고객 정보·질문 이력·키워드 통계 확인
- 고객 DB 엑셀 다운로드

3. AI 답변 방식
초기 단계에서는 사전 등록 상담 콘텐츠 + AI 문장 정리 방식으로 설계합니다. 이 구조는 구현 속도가 빠르고 답변 리스크를 줄이며, 고객사가 직접 FAQ를 관리할 수 있습니다.

4. 상담사 연결 기준
계약 조건, 청약 자격, 대출 가능 여부, 세부 금액 확인, 고객이 상담사를 요청한 경우에는 상담사 연결을 안내합니다.

5. 고도화 방향
시범 운영 후 실제 질문 데이터를 바탕으로 질문 유형 자동 분석, 현장별 FAQ 추가, 알림톡/SMS 후속 안내, 여러 키오스크 통합 관리, 내부 자료 기반 RAG 답변 구조로 확장할 수 있습니다.`
  }
  return `[■${category} 구현 기획안■]

${projectTitle} 구현 기획안

본 프로젝트는 단순 기능 개발보다, 고객 요청사항을 실제 운영 가능한 서비스 구조로 정리하고 사용자 화면, 관리자 화면, 데이터 흐름, 유지보수 가능성까지 함께 설계하는 방식으로 접근하는 것이 중요합니다.

1. 기본 구현 방향
초기에는 모든 기능을 과도하게 확장하기보다, 사용자가 가장 먼저 체감할 핵심 흐름과 관리자가 운영에 필요한 최소 기능을 안정적으로 구현하는 것을 우선합니다.

2. 초기 구현 범위
${scopeItems.map((x) => `- ${x}`).join("\n")}

3. 운영 구조
사용자 화면과 관리자 화면을 분리하여 설계하고, 데이터 저장/조회/관리 흐름을 명확히 구성합니다. 향후 기능 추가가 필요한 경우에도 전체 구조가 흔들리지 않도록 UI 구조, 코드 구조, 검수 기준을 함께 고려합니다.

4. 고도화 방향
초기 버전 오픈 후 실제 운영 피드백을 기반으로 기능 개선, 관리자 편의 기능, 자동화 기능, 외부 연동 등을 단계적으로 확장할 수 있도록 설계합니다.`
}

function buildIntro() {
  return `★★★★★★★★★★★데모타입을 지금 바로 직접 확인하실 수 있습니다.★★★★★★★★★★★

안녕하세요. 위시켓에서 활동 중인 개발 파트너입니다.

외주 개발을 의뢰하실 때 가장 큰 고민은 단순히 “이 기능을 만들 수 있는가”가 아니라, “믿고 맡겼는데 기대와 다른 결과물이 나오면 어떻게 하나”에 대한 불안이라고 생각합니다.

많은 개발사와 프리랜서가 포트폴리오, 경력, 기술 스택을 바탕으로 역량을 설명하지만, 고객님 입장에서는 그것만으로 “우리 프로젝트도 잘 이해하고 구현할 수 있을지” 판단하기 어렵습니다. 그래서 저희는 계약 전, 고객님께서 정리해주신 요청 내용을 바탕으로 간단한 데모 타입을 먼저 제작해드리고 있습니다.

이 방식은 단순히 보기 좋은 샘플을 보여드리기 위한 것이 아닙니다. 고객님의 요청사항을 실제 화면과 기능 흐름으로 해석할 수 있는지, 제한된 정보만으로도 핵심 구조를 파악하고 구현 방향을 제시할 수 있는지, 그리고 어느 정도의 제작 역량을 갖추고 있는지를 직접 확인하실 수 있도록 하기 위한 과정입니다.

자사는 대기업 출신 백엔드 개발자, 프론트엔드 개발자, PM, 기획·디자인 인력이 함께 구성된 TF형 개발팀입니다. 단순히 기능을 구현하는 개발사가 아니라, 서비스 목적, 사용자 경험, 관리자 운영 방식, 데이터 구조, 보안, 확장성, 유지보수 가능성까지 함께 고려하여 프로젝트를 설계합니다.

계약 전 제공되는 데모 타입은 최종 결과물이 아닙니다. 실제 프로젝트가 진행되면 정보구조 설계, 요구사항 정의, 화면 흐름, 데이터 구조, 관리자 기능, 권한 구조, 운영 방식 등을 다시 정교하게 설계하게 됩니다.`
}

function buildTail() {
  return `[■일정 안내■]

프로젝트 일정은 최종 요구사항, 화면 수, 기능 범위, 연동 범위, 검수 일정에 따라 달라질 수 있습니다. 일반적인 진행 단계는 요구사항 확인 및 범위 정리, IA/PRD/화면 흐름 고도화, UI/UX 디자인, 프론트엔드/백엔드 개발, 내부 테스트 및 오류 수정, 고객 검수 및 안정화, 최종 납품 및 운영 전환 순서로 진행됩니다.

예상 일정은 아래 기준으로 산정됩니다.

- 소규모 웹사이트 / 랜딩페이지: 약 [2~4주]
- 일반 기업 홈페이지 / 관리자 포함 웹사이트: 약 [4~8주]
- 플랫폼 / 예약·신청·매칭 시스템: 약 [8~12주 이상]
- 복잡한 데이터 구조, 결제, 외부 API, 권한 구조가 포함된 서비스: 별도 협의

[■기술 스택 안내■]

자사는 프로젝트 성격, 운영 환경, 확장 가능성, 유지보수 편의성, 보안 요구사항을 고려하여 적합한 기술 스택을 제안드립니다.

- 프론트엔드: React, Next.js, TypeScript, JavaScript, HTML/CSS, Tailwind CSS
- 백엔드: Node.js, NestJS, Express, Java/Spring Boot, Python 기반 서버 구성
- 데이터베이스: PostgreSQL, MySQL, MongoDB, Redis
- 인프라: AWS, Naver Cloud, Vercel, Docker, GitHub, CI/CD
- 외부 연동: 결제, 문자/알림톡, 이메일, 지도 API, 소셜 로그인, CRM/마케팅 도구

[■비용에 포함되는 항목■]

기본 견적에는 요구사항 정리, 화면 및 기능 구조 정리, UI/UX 디자인, 프론트엔드 개발, 백엔드 개발, 관리자 페이지 개발, 데이터베이스 설계, 기본 반응형 대응, 기본 보안 처리, 내부 기능 테스트, 고객 검수 반영, 최종 배포 또는 납품 지원이 포함될 수 있습니다.

[■수정 및 추가 요청 기준■]

기본 수정은 오탈자, 간단한 문구 변경, 색상/여백 조정, 버튼명 변경, 기존 기능 내 표시 방식 조정, 검수 과정에서 발견된 오류 수정에 해당합니다. 신규 기능 추가, 새로운 화면 추가, 데이터 구조 변경, 외부 API 추가 연동, 최초 합의 범위를 벗어난 디자인 전면 변경은 추가 개발로 구분될 수 있습니다.

[■유지보수 안내■]

오픈 이후 오류 확인 및 수정, 서버 및 배포 환경 점검, 관리자 사용 안내, 간단한 콘텐츠 수정, 기능 개선 요청 검토, 추가 개발 범위 산정, 보안 및 안정성 점검 등을 별도 유지보수 범위로 협의할 수 있습니다.

감사합니다. 파트너 드림`
}

function deterministicProposal({ requestText, requestTitle, demoUrl, demoPassword, adminCode }) {
  const projectTitle = detectProjectTitle(requestText, requestTitle)
  const category = detectCategory(requestText)
  const scopeItems = detectScope(requestText)
  const plan = buildImplementationPlan(requestText, projectTitle, category, scopeItems)
  const proposalBody = [buildIntro(), buildDemoBlock({ demoUrl, demoPassword, adminCode }), plan, buildTail()].join("\n\n")
  return {
    proposal_title: `${projectTitle} 제안서 초안`,
    client_problem_summary: shorten(`${projectTitle} 프로젝트는 고객 요청사항을 실제 서비스 구조로 해석하고, 화면 설계·개발·검수·납품까지 안정적으로 관리해야 하는 건입니다.`, 450),
    solution_angle: shorten(`${category} 관점에서 사용자 화면, 관리자/운영 화면, 데이터 구조, 검수 기준을 통합 설계하는 방식으로 제안합니다.`, 450),
    scope: shorten(scopeItems.join(" / "), 450),
    timeline: "정확한 일정은 최종 화면 수, 기능 범위, 연동 범위, 검수 기준 확정 후 산정합니다.",
    price_strategy: "정확한 견적은 화면 수, API/연동 범위, 관리자 기능 범위, 검수 기준 확정 후 산정합니다.",
    proof_portfolio: "계약 전 요청사항 기반 데모 타입을 제공하여 프로젝트 이해도와 구현 방향을 먼저 검증하는 방식으로 신뢰를 확보합니다.",
    proposal_body: proposalBody,
  }
}

async function generateWithOpenAI(input) {
  const key = process.env.OPENAI_API_KEY
  if (!key || String(process.env.USE_OPENAI || "false").toLowerCase() !== "true") return deterministicProposal(input)
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        response_format: { type: "json_object" },
        temperature: 0.35,
        messages: [
          { role: "system", content: "너는 HDRN의 외주 제안서 자동화 에디터다. 한국어로 위시켓 업로드용 제안서 JSON만 생성한다. 외부 연락 유도 문구는 금지한다." },
          { role: "user", content: `고객요청서:\n${input.requestText}\n\n데모URL:${input.demoUrl}\n비밀번호:${input.demoPassword}\n관리자코드:${input.adminCode}\n\nJSON keys: proposal_title, client_problem_summary, solution_angle, scope, timeline, price_strategy, proof_portfolio, proposal_body` }
        ]
      })
    })
    const json = await response.json()
    if (!response.ok) throw new Error(json?.error?.message || "OpenAI error")
    return JSON.parse(json.choices?.[0]?.message?.content || "{}")
  } catch (error) {
    return deterministicProposal(input)
  }
}

export async function runProposalAutomation() {
  const inputSource = process.env.NOTION_PROPOSAL_INPUT_SOURCE_ID
  const proposalSource = process.env.NOTION_PROPOSAL_LIBRARY_SOURCE_ID
  if (!inputSource) throw new Error("NOTION_PROPOSAL_INPUT_SOURCE_ID 환경변수가 없습니다.")
  if (!proposalSource) throw new Error("NOTION_PROPOSAL_LIBRARY_SOURCE_ID 환경변수가 없습니다.")

  const ready = await querySource(inputSource, {
    page_size: 10,
    filter: { property: "Status", status: { equals: "Ready to Generate" } }
  })
  const pages = ready.results || []
  const results = []
  const errors = []

  for (const page of pages) {
    const requestTitle = propText(page, "Request Title") || "고객요청서"
    try {
      const requestText = await readPageText(page.id)
      if (!requestText || requestText.length < 30) throw new Error("고객요청서 본문이 비어 있습니다.")
      const demoUrl = propText(page, "Demo URL") || process.env.DEFAULT_DEMO_URL || ""
      const demoPassword = propText(page, "Demo Password") || process.env.DEFAULT_DEMO_PASSWORD || ""
      const adminCode = propText(page, "Admin Auth Code") || process.env.DEFAULT_ADMIN_AUTH_CODE || ""
      const generated = await generateWithOpenAI({ requestText, requestTitle, demoUrl, demoPassword, adminCode })

      const props = {
        "Proposal Title": titleProp(generated.proposal_title || `${requestTitle} 제안서 초안`),
        "Proposal Status": { status: { name: "Human Review" } },
        "Client Problem Summary": richTextProp(shorten(generated.client_problem_summary, 1800)),
        "Solution Angle": richTextProp(shorten(generated.solution_angle, 1800)),
        "Scope": richTextProp(shorten(generated.scope, 1800)),
        "Timeline": richTextProp(shorten(generated.timeline, 1800)),
        "Price Strategy": richTextProp(shorten(generated.price_strategy, 1800)),
        "Proof / Portfolio": richTextProp(shorten(generated.proof_portfolio, 1800)),
        "Proposal Body": richTextProp(shorten(generated.proposal_body, 1800)),
      }
      const originalUrl = propText(page, "Original URL")
      if (originalUrl) props["Related Project URL"] = { url: originalUrl }

      const proposalPage = await notionRequest("POST", "/pages", {
        parent: sourceParent(proposalSource),
        icon: { type: "emoji", emoji: "📄" },
        properties: props,
        children: [
          { object: "block", type: "callout", callout: { icon: { type: "emoji", emoji: "🟡" }, rich_text: rt("자동 생성된 제안서 초안입니다. 업로드 전 데모 링크, 비밀번호, 일정, 비용, 외부 연락처/직거래 유도 문구 포함 여부를 반드시 검수하세요.") } },
          { object: "block", type: "heading_1", heading_1: { rich_text: rt("제안서 초안") } }
        ]
      })
      await appendBlocks(proposalPage.id, mdToBlocks(generated.proposal_body || ""))
      await notionRequest("PATCH", `/pages/${page.id}`, { properties: {
        "Status": { status: { name: "Generated" } },
        "Proposal Page URL": { url: proposalPage.url || "" },
        "Generated At": { date: { start: new Date().toISOString() } }
      }})
      results.push({ requestTitle, proposalUrl: proposalPage.url })
    } catch (error) {
      errors.push({ requestTitle, error: error.message })
      try {
        await notionRequest("PATCH", `/pages/${page.id}`, { properties: {
          "Status": { status: { name: "Failed" } },
          "Notes": richTextProp(shorten(error.message, 1800))
        }})
      } catch {}
    }
  }

  await createRunLog({ created: results.length, errors })
  return { processed: pages.length, created: results.length, failed: errors.length, results, errors }
}

async function createRunLog({ created, errors }) {
  const runs = process.env.NOTION_AUTOMATION_RUNS_SOURCE_ID
  if (!runs) return
  const now = new Date().toISOString()
  const status = errors.length ? (created ? "Partial Success" : "Failed") : "Success"
  await notionRequest("POST", "/pages", {
    parent: sourceParent(runs),
    properties: {
      "Run ID": titleProp(`vercel-proposal-auto-${now.replace(/[:.]/g, "-")}`),
      "Job Name": richTextProp("Vercel 제안서 자동 생성"),
      "Business Area": { select: { name: "외주" } },
      "Started At": { date: { start: now } },
      "Ended At": { date: { start: new Date().toISOString() } },
      "Status": { status: { name: status } },
      "Created Items": { number: created },
      "Updated Items": { number: created },
      "Skipped Items": { number: 0 },
      "Needs Human Review": { number: created },
      "Error Log": richTextProp(errors.map((e) => `${e.requestTitle}: ${e.error}`).join("\n")),
      "Retry Needed": { checkbox: errors.length > 0 },
    }
  })
}
