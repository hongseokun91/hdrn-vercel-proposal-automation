import { appendBlocks, mdToBlocks, notionRequest, propText, querySource, readPageText, richTextProp, rt, sourceParent, titleProp } from "./notion.js"

function clean(text = "") {
  return String(text || "").replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").trim()
}
function compact(text = "") {
  return String(text || "").replace(/\s+/g, " ").trim()
}
function shorten(text, max = 1800) {
  const s = compact(text)
  return s.length > max ? s.slice(0, max - 1) + "…" : s
}
function extract(regex, text, fallback = "") {
  const m = String(text || "").match(regex)
  return m ? (m[1] || m[0]).trim() : fallback
}
function includesAny(text, words) {
  const t = String(text || "").toLowerCase()
  return words.some((w) => t.includes(String(w).toLowerCase()))
}
function countSignals(text, words) {
  const t = String(text || "").toLowerCase()
  return words.reduce((acc, w) => acc + (t.includes(String(w).toLowerCase()) ? 1 : 0), 0)
}

function detectProjectTitle(requestText, requestTitle) {
  const t = clean(requestText)
  return compact(
    extract(/\[프로젝트 개요\]\s*-\s*([^\[]+)/, t,
      extract(/프로젝트\s*개요\s*[:：-]\s*([^\n]+)/, t,
        requestTitle || "고객 요청 기반 제안서"))
  )
}

function analyzeRequest(requestText, requestTitle) {
  const text = clean(requestText)
  const title = detectProjectTitle(text, requestTitle)
  const signals = {
    aiVoice: countSignals(text, ["STT", "TTS", "음성", "음성인식", "음성 인식", "텍스트-음성", "음성-텍스트", "AI 상담", "상담사", "질문", "답변 생성", "자연어"]),
    modelhouse: countSignals(text, ["모델하우스", "분양", "청약", "방문객", "아파트 안내"]),
    smartCare: countSignals(text, ["스마트케어", "의료", "돌봄", "복지", "어르신", "고령", "노인", "통증", "병원", "진료", "취약계층", "보건"]),
    websiteRenewal: countSignals(text, ["ASP.NET", "aspx", "Master Page", "MSSQL", "리뉴얼", "퍼블리싱", "HTML5", "CSS3", "웹사이트", "홈페이지"]),
    platform: countSignals(text, ["플랫폼", "예약", "신청", "매칭", "결제", "정산", "회원", "관리자"]),
    marketing: countSignals(text, ["마케팅", "블로그", "SEO", "AEO", "GEO", "콘텐츠", "네이버"]),
    kiosk: countSignals(text, ["키오스크", "터치스크린", "디스플레이", "웹뷰", "앱 설치", "APK", "EXE"]),
  }

  let type = "맞춤형 웹/소프트웨어 개발"
  if (signals.aiVoice >= 3 && (signals.modelhouse >= 1 || signals.kiosk >= 1)) type = "AI 음성 상담 키오스크"
  else if (signals.smartCare >= 2 && signals.kiosk >= 1) type = "스마트케어/의료돌봄 키오스크 앱"
  else if (signals.websiteRenewal >= 3) type = "웹사이트 리뉴얼 / 퍼블리싱"
  else if (signals.platform >= 3) type = "플랫폼 / 신청·예약 시스템"
  else if (signals.marketing >= 2) type = "마케팅 자동화 / 콘텐츠 시스템"
  else if (signals.kiosk >= 1) type = "키오스크 소프트웨어 / 현장 운영 앱"

  const scopeItems = []
  if (includesAny(text, ["기획", "시나리오", "화면 설계", "IA", "PRD"])) scopeItems.push("요구사항 정리, IA/PRD, 사용자·관리자 화면 흐름 구체화")
  if (includesAny(text, ["디자인", "UI", "UX", "Figma", "Adobe XD"])) scopeItems.push("사용자 화면과 관리자 화면의 UI/UX 설계 및 디자인")
  if (includesAny(text, ["반응형", "퍼블리싱", "HTML", "CSS", "JavaScript", "aspx", "ASP.NET"])) scopeItems.push("기존 환경을 고려한 프론트엔드/퍼블리싱 적용")
  if (includesAny(text, ["키오스크", "터치", "앱", "웹뷰", "APK", "EXE", "디스플레이"])) scopeItems.push("키오스크 사용 환경에 맞춘 화면·동선·설치 구조 설계")
  if (includesAny(text, ["관리자", "대시보드", "이용 기록", "엑셀", "다운로드", "통계", "조회"])) scopeItems.push("관리자 페이지, 데이터 조회, 통계, 엑셀 다운로드 등 운영 기능 구성")
  if (includesAny(text, ["DB", "데이터베이스", "MSSQL", "PostgreSQL", "MySQL", "데이터"])) scopeItems.push("데이터 저장·조회·관리 구조 설계")
  if (includesAny(text, ["API", "공공 데이터", "외부 연동", "알림톡", "문자", "지도"])) scopeItems.push("필요 시 외부 API 또는 공공 데이터 연동 구조 검토")
  if (includesAny(text, ["STT", "TTS", "음성", "AI", "자연어", "생성형"])) scopeItems.push("요청 범위 내 AI/STT/TTS 또는 자연어 처리 연동 가능성 검토")
  if (!scopeItems.length) scopeItems.push("요구사항 정리, 화면 설계, 개발, 테스트, 납품 지원")

  const constraints = []
  if (includesAny(text, ["기존", "유지", "변경하지", "수정하지", "레거시"])) constraints.push("기존 시스템과 데이터 구조를 불필요하게 흔들지 않는 적용 방식")
  if (includesAny(text, ["하드웨어", "별도 준비", "렌탈", "키오스크 기기"])) constraints.push("하드웨어/설치 환경과 소프트웨어 납품 범위 분리")
  if (includesAny(text, ["10월", "7월", "오픈", "납품", "착수", "즉시"])) constraints.push("희망 착수·오픈 일정에 맞춘 우선순위 기반 단계적 진행")
  if (includesAny(text, ["예산", "견적", "협의"])) constraints.push("최종 화면 수와 연동 범위 확정 후 견적 산정")

  const deliverables = []
  if (includesAny(text, ["화면 설계서"])) deliverables.push("화면 설계서")
  if (includesAny(text, ["디자인 원본", "Figma", "XD"])) deliverables.push("디자인 원본 파일")
  if (includesAny(text, ["소스 코드", "소스코드"])) deliverables.push("소스코드 원본")
  if (includesAny(text, ["DB 설계서", "데이터베이스 설계서"])) deliverables.push("데이터베이스 설계서")
  if (includesAny(text, ["매뉴얼", "관리 매뉴얼", "사용자 매뉴얼"])) deliverables.push("운영/사용 매뉴얼")

  return { title, type, signals, scopeItems, constraints, deliverables, rawText: text }
}

function buildProjectSpecificSlot(analysis) {
  const { title, type, scopeItems, constraints, deliverables } = analysis
  const lines = []
  lines.push("[■요청사항 기반 제안 보강■]")
  lines.push("")
  lines.push(`이번 요청은 ${type} 성격의 프로젝트로 이해했습니다. 단순히 화면을 제작하는 것보다, 고객님께서 정리해주신 요구사항을 실제 운영 흐름으로 바꾸고 사용자 화면, 관리자 운영, 데이터 처리, 검수 기준을 함께 정리하는 것이 중요하다고 판단했습니다.`)
  lines.push("")
  lines.push("특히 이번 제안에서는 아래 항목을 우선적으로 고려하겠습니다.")
  scopeItems.slice(0, 7).forEach((x) => lines.push(`- ${x}`))
  if (constraints.length) {
    lines.push("")
    lines.push("진행 시 유의해야 할 조건은 아래와 같이 보고 있습니다.")
    constraints.slice(0, 5).forEach((x) => lines.push(`- ${x}`))
  }
  if (deliverables.length) {
    lines.push("")
    lines.push(`요청서상 산출물은 ${deliverables.join(", ")} 중심으로 정리되며, 실제 계약 단계에서 최종 범위와 납품 기준을 다시 명확히 확정하겠습니다.`)
  }
  lines.push("")
  lines.push("따라서 계약 이후에는 현재 데모 타입을 기준으로 실제 운영에 필요한 IA, PRD, 화면 흐름, 데이터 구조, 관리자 기능, 테스트 기준을 다시 정교화한 뒤 개발을 진행하는 방향을 제안드립니다.")
  return lines.join("\n")
}

function buildDemoBlock({ demoUrl, demoPassword, adminCode }) {
  return `아래 링크에서 요청 내용을 기반으로 제작한 데모 타입을 확인하실 수 있습니다.


[■데모 타입 확인 링크■]


아래 링크에서 제안 내용을 먼저 확인하신 뒤,
페이지 안의 [데모타입 확인] 버튼을 누르면 비밀번호 입력 후 실제 데모를 확인하실 수 있습니다.

링크:
${demoUrl || "[데모 링크 입력 필요]"}

비밀번호:
${demoPassword || "[비밀번호 입력 필요]"}

${adminCode ? `데모타입 중간에 운영 관리자 인증은 ${adminCode}입니다.\n\n` : ""}※ 해당 링크는 위시켓 내에서 귀사의 데모 타입을 확인하실 수 있도록 제공되는 사전 검토용 링크입니다.
※ 링크 내에는 위시켓을 제외한 개인 연락처, 외부 연락 수단, 직접 거래를 유도하는 정보가 포함되어 있지 않습니다.
※ 계약 전까지 모든 문의와 커뮤니케이션은 위시켓 메시지를 통해 진행 부탁드립니다.
※ 해당 링크는 소멸성 링크이니 위시켓 담당자 검수시에도 1회 이상의 세션 확인을 금지합니다.

확인 후 궁금하신 점이나 보완이 필요한 부분이 있다면 위시켓 메시지로 편하게 말씀 부탁드립니다.`
}

function buildCommonIntro() {
  return `안녕하세요.
위시켓에서 활동 중인 개발 파트너입니다.

외주 개발을 의뢰하실 때 가장 큰 고민은 단순히 “이 기능을 만들 수 있는가”가 아니라,
“믿고 맡겼는데 기대와 다른 결과물이 나오면 어떻게 하나”에 대한 불안이라고 생각합니다.

실제로 저희가 기존 고객님들을 대상으로 확인한 결과, 응답자의 95%가 개발 의뢰 전
가장 큰 걱정으로 “생각과 다른 결과물에 대한 두려움”을 말씀해주셨습니다.

이 불안을 줄이는 것에서부터 프로젝트가 시작되어야 한다고 생각합니다.

많은 개발사와 프리랜서가 포트폴리오, 경력, 기술 스택을 바탕으로 역량을 설명하지만,
고객님 입장에서는 그것만으로 “우리 프로젝트도 잘 이해하고 구현할 수 있을지” 판단하기 어렵습니다.

그래서 저희는 계약 전, 고객님께서 정리해주신 요청 내용을 바탕으로
간단한 데모 타입을 먼저 제작해드리고 있습니다.

이 방식은 단순히 보기 좋은 샘플을 보여드리기 위한 것이 아닙니다.
고객님의 요청사항을 실제 화면과 기능 흐름으로 해석할 수 있는지,
제한된 정보만으로도 핵심 구조를 파악하고 구현 방향을 제시할 수 있는지,
그리고 어느 정도의 제작 역량을 갖추고 있는지를 직접 확인하실 수 있도록 하기 위한 과정입니다.

자사는 대기업 출신 백엔드 개발자, 프론트엔드 개발자, PM, 기획·디자인 인력이 함께 구성된 TF형 개발팀입니다.

저희는 단순히 기능을 구현하는 개발사가 아니라, 서비스의 목적, 사용자 경험, 관리자 운영 방식,
데이터 구조, 보안, 확장성, 유지보수 가능성까지 함께 고려하여 프로젝트를 설계합니다.

특히 백엔드와 데이터 관리 경험을 바탕으로, 단순 화면 제작을 넘어
실제 운영 가능한 구조를 만드는 데 강점을 가지고 있습니다.
사용자가 서비스를 어떻게 이용하는지, 관리자가 데이터를 어떻게 확인하고 운영하는지,
향후 기능이 추가될 때 구조적으로 무리가 없는지까지 고려합니다.

계약 전 제공되는 데모 타입은 최종 결과물이 아닙니다.

현재 단계에서는 고객님께서 제공해주신 정보만을 기반으로 제작되기 때문에,
실제 프로젝트가 진행되면 정보구조 설계(IA), 요구사항 정의(PRD), 화면 흐름,
데이터 구조, 관리자 기능, 권한 구조, 운영 방식 등을 다시 정교하게 설계하게 됩니다.

따라서 데모 타입과 최종 결과물은 달라질 수 있습니다.

다만, 저희가 이 데모 타입을 먼저 제공드리는 이유는 명확합니다.
말로만 “가능하다”고 설명드리는 것이 아니라, 고객님의 요청사항을 실제로 이해하고
데모 수준까지 구현할 수 있다는 점을 먼저 보여드리기 위함입니다.

자사는 프로젝트 진행 시 아래 원칙을 기준으로 움직입니다.

1. 요청사항을 기능 단위가 아니라 실제 서비스 구조로 해석합니다.
2. 사용자 화면과 관리자 운영 화면을 함께 고려합니다.
3. 디자인, 프론트엔드, 백엔드, 데이터 구조가 분리되지 않도록 통합적으로 설계합니다.
4. 개발 전 요구사항과 작업 범위를 명확히 정리합니다.
5. 진행 중 일정, 검수, 수정 기준을 투명하게 공유합니다.
6. 단기 납품이 아니라 실제 운영과 확장까지 고려합니다.

외주 개발에서 가장 중요한 것은 단순한 가격 비교가 아니라, 개발사가
고객님의 요청을 얼마나 정확히 이해하고 끝까지 완성도 있게 구현할 수 있는지라고 생각합니다.

자사는 고객님께서 계약 전에도 저희의 방향성과 제작 역량을 직접 판단하실 수 있도록
데모 타입을 제공드리고 있으며, 계약 이후에는 더 정교한 기획과 개발 프로세스를 통해
안정적인 결과물을 만들어드리겠습니다.`
}

function buildCommonTail() {
  return `[■일정 안내■]

프로젝트 일정은 최종 요구사항, 화면 수, 기능 범위, 연동 범위, 검수 일정에 따라 달라질 수 있습니다.

다만 자사는 프로젝트를 안정적으로 진행하기 위해 단순히 “개발 기간”만 산정하지 않고,
기획 정리, 화면 설계, 디자인, 개발, 테스트, 검수, 안정화 기간까지 포함하여 일정을 산정합니다.

일반적인 진행 단계는 아래와 같습니다.

1. 요구사항 확인 및 범위 정리
- 고객님께서 요청하신 내용을 기준으로 핵심 기능, 화면 구성, 관리자 기능, 데이터 구조, 연동 필요 여부를 정리합니다.
- 이 단계에서 작업 범위와 우선순위를 명확히 하여 프로젝트 진행 중 불필요한 혼선을 줄입니다.

2. IA / PRD / 화면 흐름 고도화
- 계약 전 데모 타입을 기반으로 실제 서비스에 적합한 정보구조(IA), 요구사항 정의서(PRD), 사용자 흐름,
관리자 흐름을 구체화합니다.
- 데모 타입은 사전 검토용이기 때문에, 실제 계약 이후에는 서비스 운영에 적합하도록 구조를 다시 정리하고 고도화합니다.
- 직접 작성이 어려우신 경우 내부 프로세스를 통해 원활하게 작성될 수 있도록 도움을 드리고 있습니다.

3. UI/UX 디자인
- 사용자 화면과 관리자 화면의 사용성을 고려하여 화면을 설계합니다.
- 단순히 보기 좋은 화면이 아니라, 실제 사용자가 편하게 이용하고 관리자가 효율적으로 운영할 수 있는 구조를 목표로 합니다.

4. 프론트엔드 / 백엔드 개발
- 확정된 기획과 디자인을 기준으로 실제 개발을 진행합니다.
- 사용자 화면, 관리자 기능, 데이터베이스, API, 권한 구조, 외부 연동 등을 프로젝트 범위에 맞게 구현합니다.

5. 내부 테스트 및 오류 수정
- 기능 정상 작동 여부, 화면 반응형, 데이터 저장 및 조회, 관리자 기능, 권한 처리, 주요 사용 흐름을 점검합니다.
- 발견된 오류는 내부 검수 후 수정합니다.

6. 고객 검수 및 안정화
- 고객님께서 실제 결과물을 확인하실 수 있도록 검수 환경을 제공합니다.
- 검수 과정에서 확인된 수정사항은 사전에 합의된 범위 내에서 반영합니다.

7. 최종 납품 및 운영 전환
- 최종 결과물을 배포하거나 고객님께 납품합니다.
- 필요 시 운영 초기 안정화 및 유지보수 방향까지 함께 안내드립니다.

예상 일정은 아래와 같은 기준으로 산정됩니다.

- 소규모 웹사이트 / 랜딩페이지: 약 [2~4주]
- 일반 기업 홈페이지 / 관리자 포함 웹사이트: 약 [4~8주]
- 플랫폼 / 예약·신청·매칭 시스템: 약 [8~12주 이상]
- 복잡한 데이터 구조, 결제, 외부 API, 권한 구조가 포함된 서비스: 별도 협의

정확한 일정은 최종 요구사항과 화면 수, 기능 범위가 확정된 이후 상세하게 안내드릴 수 있습니다.

※ 의뢰인 검수 및 피드백 일정, 추가 요청사항, 외부 API 심사, 결제사 심사, 도메인·서버·자료 전달 지연 등에 따라
전체 일정은 변동될 수 있습니다.

[■기술 스택 안내■]

자사는 프로젝트의 성격, 운영 환경, 확장 가능성, 유지보수 편의성, 보안 요구사항을 고려하여
적합한 기술 스택을 제안드립니다. 특정 기술을 무조건 고정하여 사용하는 방식이 아니라,
고객님의 서비스 목적과 향후 운영 방향에 맞는 구조를 선택하는 것을 원칙으로 합니다.

일반적으로 아래와 같은 기술 스택을 기준으로 프로젝트를 구성할 수 있습니다.

1. 프론트엔드
- React
- Next.js
- TypeScript
- JavaScript
- HTML / CSS
- Tailwind CSS
- 반응형 웹 UI 구성

프론트엔드는 사용자 경험, 페이지 속도, 유지보수성, SEO 대응 가능성을 고려하여 구성합니다.
특히 웹사이트나 플랫폼의 경우, 단순 화면 구현이 아니라 사용자가 실제로 편하게 이용할 수 있는
화면 흐름과 인터랙션을 함께 고려합니다.

2. 백엔드
- Node.js
- NestJS
- Express
- Java / Spring Boot
- Python 기반 서버 구성
- REST API 설계
- 관리자 기능 개발
- 인증 / 권한 구조 설계

백엔드는 안정적인 데이터 처리, 보안, 확장성, 관리자 운영 편의성을 기준으로 설계합니다.
단순히 기능을 구현하는 것이 아니라, 향후 기능 추가와 유지보수가 가능한 구조를 고려합니다.

3. 데이터베이스
- PostgreSQL
- MySQL
- MongoDB
- Redis
- 데이터 모델링
- 데이터 저장 / 조회 / 관리 구조 설계

데이터베이스는 서비스의 핵심 구조와 운영 방식에 맞춰 설계합니다.
사용자 정보, 신청 내역, 예약 정보, 결제 내역, 관리자 데이터 등 중요한 정보가 안정적으로 관리될 수 있도록 구성합니다.

4. 인프라 및 배포
- AWS
- Naver Cloud
- Vercel
- Docker
- GitHub
- CI/CD 구성
- 도메인 및 SSL 설정
- 운영 서버 / 테스트 서버 분리 가능

인프라는 프로젝트 규모와 운영 예산에 맞게 제안드립니다.
초기에는 효율적인 비용 구조로 시작하고, 서비스 성장에 따라 확장 가능한 방향으로 설계할 수 있습니다.

5. 외부 연동
- 결제 연동
- 문자 / 알림톡 연동
- 이메일 발송
- 지도 API
- 소셜 로그인
- CRM / 마케팅 도구 연동
- 관리자 알림 시스템
- 기타 외부 API 연동

외부 연동은 API 제공사 정책, 심사 기간, 이용 요금, 기술 문서 제공 여부에 따라 일정과 비용이 달라질 수 있습니다.

6. SEO / AEO / GEO 대응
- 메타 태그 구조 설계
- 검색엔진 친화적 페이지 구조
- FAQ 구조화
- 콘텐츠 구조 설계
- 페이지 속도 최적화
- 사이트맵 / robots.txt 구성
- AI 검색 환경을 고려한 정보 구조 설계

최근 웹사이트와 플랫폼은 단순히 제작만 하는 것으로는 충분하지 않습니다.
검색엔진과 AI 검색 환경에서 서비스 내용을 잘 이해할 수 있도록, 초기 설계 단계부터 콘텐츠 구조와 페이지 구조를 함께 고려합니다.

최종 기술 스택은 프로젝트 범위, 예산, 유지보수 방식, 고객사의 기존 시스템, 보안 정책 등을 종합적으로 검토한 뒤 확정됩니다.

[■비용에 포함되는 항목■]

기본 견적에는 일반적으로 아래 항목이 포함됩니다.

- 요구사항 정리
- 화면 및 기능 구조 정리
- UI/UX 디자인
- 프론트엔드 개발
- 백엔드 개발
- 관리자 페이지 개발
- 데이터베이스 설계
- 기본 반응형 대응
- 기본 보안 처리
- 내부 기능 테스트
- 고객 검수 반영
- 최종 배포 또는 납품 지원

단, 프로젝트 범위에 따라 포함 항목은 달라질 수 있으며, 계약 전 최종 견적서에서 명확히 정리드립니다.

[■수정 및 추가 요청 기준■]

프로젝트 진행 중 수정 요청은 사전에 합의된 작업 범위 내에서 진행됩니다.

수정은 일반적으로 아래 기준에 따라 구분됩니다.

1. 기본 수정
- 오탈자 수정
- 간단한 문구 변경
- 색상 또는 여백 조정
- 버튼명 변경
- 기존 기능 내 표시 방식 조정
- 검수 과정에서 발견된 오류 수정

2. 추가 개발로 구분되는 요청
- 기존에 없던 신규 기능 추가
- 새로운 화면 추가
- 관리자 기능 추가
- 데이터 구조 변경
- 외부 API 추가 연동
- 결제 / 알림 / 권한 구조 변경
- 최초 합의 범위를 벗어난 디자인 전면 변경
- 기획 방향 자체가 변경되는 요청

기본 수정은 계약 범위 내에서 진행되며, 추가 개발에 해당하는 요청은 별도 견적 및 일정 협의 후 진행됩니다.
이 기준을 사전에 명확히 정리하여 프로젝트 진행 중 범위 혼선이 발생하지 않도록 관리합니다.

[■유지보수 안내■]

프로젝트 오픈 이후 안정적인 운영을 위해 유지보수 서비스를 별도로 제공할 수 있습니다.
유지보수는 단순 오류 대응뿐 아니라, 실제 운영 과정에서 발생하는 개선사항과 추가 요청을 관리하기 위한 목적입니다.
유지보수 항목은 아래와 같이 구성될 수 있습니다.

- 오픈 이후 오류 확인 및 수정
- 서버 및 배포 환경 점검
- 관리자 사용 관련 안내
- 간단한 문구 및 콘텐츠 수정
- 기능 개선 요청 검토
- 추가 개발 범위 산정
- 보안 및 안정성 점검
- 운영 중 발생하는 기술 이슈 대응

유지보수 비용은 프로젝트 규모와 운영 지원 범위에 따라 별도 협의됩니다.

예상 유지보수 방식은 아래와 같습니다.

- 오픈 후 초기 안정화 기간: [예: 2주~1개월]
- 월 유지보수 계약: [금액] / 월
- 건별 유지보수: 요청사항 확인 후 별도 견적
- 추가 기능 개발: 별도 견적 및 일정 협의

※ 유지보수는 계약 범위에 따라 제공 내용이 달라질 수 있으며, 서버 비용, 외부 솔루션 비용, API 이용료 등은 별도입니다.

감사합니다.
파트너 드림`
}

function validateNoTemplateLeak(analysis, body) {
  const req = analysis.rawText
  const forbiddenIfAbsent = [
    { token: "모델하우스", guards: ["모델하우스", "분양", "청약"] },
    { token: "청약", guards: ["청약", "분양"] },
    { token: "분양", guards: ["분양", "청약", "모델하우스"] },
    { token: "STT", guards: ["STT", "음성", "음성인식", "음성 인식"] },
    { token: "TTS", guards: ["TTS", "음성", "텍스트-음성"] },
    { token: "AI 음성 상담사", guards: ["AI 음성", "음성 상담", "상담사", "STT", "TTS"] },
  ]
  for (const rule of forbiddenIfAbsent) {
    if (body.includes(rule.token) && !includesAny(req, rule.guards)) {
      throw new Error(`템플릿 누수 감지: 요청서 근거 없이 '${rule.token}' 문구가 생성되었습니다.`)
    }
  }
}

function buildProposal({ requestText, requestTitle, demoUrl, demoPassword, adminCode }) {
  const analysis = analyzeRequest(requestText, requestTitle)
  const body = [
    buildCommonIntro(),
    buildDemoBlock({ demoUrl, demoPassword, adminCode }),
    buildProjectSpecificSlot(analysis),
    buildCommonTail(),
  ].join("\n\n")
  validateNoTemplateLeak(analysis, body)
  return {
    proposal_title: `${analysis.title} 제안서 초안`,
    client_problem_summary: shorten(`${analysis.title} 요청은 ${analysis.type} 성격의 프로젝트로, 고객 요청사항을 실제 운영 가능한 화면·기능·데이터 흐름으로 정리하는 것이 핵심입니다.`, 450),
    solution_angle: shorten(`공통 제안서 서식은 유지하되, 요청서 근거를 바탕으로 ${analysis.type}에 필요한 구현 방향만 보강해 제안합니다.`, 450),
    scope: shorten(analysis.scopeItems.join(" / "), 450),
    timeline: "정확한 일정은 최종 화면 수, 기능 범위, 연동 범위, 검수 기준 확정 후 산정합니다.",
    price_strategy: "정확한 견적은 화면 수, API/연동 범위, 관리자 기능 범위, 검수 기준 확정 후 산정합니다.",
    proof_portfolio: "계약 전 요청사항 기반 데모 타입을 제공하여 프로젝트 이해도와 구현 방향을 먼저 검증하는 방식으로 신뢰를 확보합니다.",
    proposal_body: body,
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
      const generated = buildProposal({ requestText, requestTitle, demoUrl, demoPassword, adminCode })

      const props = {
        "Proposal Title": titleProp(generated.proposal_title || `${requestTitle} 제안서 초안`),
        "Proposal Status": { status: { name: "Human Review" } },
        "Client Problem Summary": richTextProp(shorten(generated.client_problem_summary, 1800)),
        "Solution Angle": richTextProp(shorten(generated.solution_angle, 1800)),
        "Scope": richTextProp(shorten(generated.scope, 1800)),
        "Timeline": richTextProp(shorten(generated.timeline, 1800)),
        "Price Strategy": richTextProp(shorten(generated.price_strategy, 1800)),
        "Proof / Portfolio": richTextProp(shorten(generated.proof_portfolio, 1800)),
        "Proposal Body": richTextProp("본문은 페이지 상세에 전체 제안서로 저장되어 있습니다. 업로드 전 전체 내용을 검수하세요."),
      }
      const originalUrl = propText(page, "Original URL")
      if (originalUrl) props["Related Project URL"] = { url: originalUrl }

      const proposalPage = await notionRequest("POST", "/pages", {
        parent: sourceParent(proposalSource),
        icon: { type: "emoji", emoji: "📄" },
        properties: props,
        children: [
          { object: "block", type: "callout", callout: { icon: { type: "emoji", emoji: "🟡" }, rich_text: rt("자동 생성된 제안서 초안입니다. 공통 서식은 유지하고, 요청사항 기반 보강 영역·데모 링크·일정·비용·외부 연락처/직거래 유도 문구 포함 여부만 검수하세요.") } },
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
