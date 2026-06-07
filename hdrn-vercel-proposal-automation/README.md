# HDRN Vercel Proposal Automation

Notion `Proposal Input Queue`에 고객요청서를 넣고 `Status = Ready to Generate`로 바꾸면, Vercel Function이 Notion API를 통해 `Proposal Library`에 제안서 초안을 생성합니다.

## 핵심 흐름

```text
Notion Proposal Input Queue
→ Status = Ready to Generate
→ Notion Database Automation Webhook 또는 Vercel Cron
→ /api/proposal/run
→ Proposal Library에 제안서 생성
→ Proposal Status = Human Review
```

## 1. 로컬 manifest에서 Vercel 환경변수 추출

기존 PC 폴더의 `output/hdrn_notion_manifest.json`을 이 프로젝트의 `scripts/` 폴더 안에 복사하거나, 아래 명령 실행 시 파일 경로를 인자로 넘깁니다.

```bash
node scripts/export-env-from-manifest.mjs C:\Users\MYCOM\Motion_HDRN\notion-api-seed\output\hdrn_notion_manifest.json
```

출력된 값을 Vercel Project Settings → Environment Variables에 넣으세요.

## 2. Vercel 배포

1. 이 폴더를 GitHub 새 저장소에 업로드
2. Vercel → Add New Project → 해당 GitHub repo 선택
3. Environment Variables 입력
4. Deploy

## 3. Notion 자동화 연결

`Proposal Input Queue` DB에서 Database Automation을 만듭니다.

- Trigger: `Status`가 `Ready to Generate`로 변경될 때
- Action: Webhook POST
- URL: `https://YOUR-VERCEL-DOMAIN.vercel.app/api/proposal/run`
- Header: `x-proposal-secret: PROPOSAL_WEBHOOK_SECRET값`

이 설정이 완료되면 PC가 꺼져 있어도 자동 생성됩니다.

## 4. 수동 테스트

배포 후 브라우저 또는 PowerShell에서:

```powershell
curl -X POST "https://YOUR-VERCEL-DOMAIN.vercel.app/api/proposal/run" -H "x-proposal-secret: YOUR_SECRET"
```

## 5. Cron fallback

`vercel.json`에 10분 주기 cron이 설정되어 있습니다. 단, Vercel Hobby 플랜은 cron이 하루 1회만 가능합니다. 빠른 주기 자동화가 필요하면 Notion Webhook 방식을 우선 사용하거나 Vercel Pro를 사용하세요.
