# SECU Push 관리자

삼성전자노동조합(SECU) 안드로이드 앱에 FCM 푸시를 발송하기 위한 관리자 웹.
Next.js(App Router) + Tailwind CSS + firebase-admin, Vercel 무료 플랜(Hobby)에 배포.

부록 F(FR-6xx) — Firebase 콘솔 대신 비개발자 관리자가 쓰기 쉬운 발송 화면을 제공한다.
비용 0원 원칙(CON-04)에 따라 별도 DB 없이 동작한다(발송 이력은 Firebase 콘솔에서 확인).

## 기능

- 공유 비밀번호 로그인 (관리자 2~3명, 별도 계정 DB 없음)
- 토픽 선택(`notice` / `urgent` / `general`) 후 제목·본문·딥링크 URL 입력해 즉시 발송
- 부록 C 페이로드 규격에 맞춰 FCM `messaging().send()` 호출 (`android.notification.channel_id`, `data.url`, `data.msg_id` 포함)

## 개발 환경 설정

```bash
npm install
cp .env.example .env.local   # 값 채우기 (아래 참고)
npm run dev
```

### 환경 변수

| 변수 | 설명 |
|---|---|
| `FIREBASE_PROJECT_ID` | Firebase 프로젝트 ID |
| `FIREBASE_CLIENT_EMAIL` | 서비스 계정 이메일 |
| `FIREBASE_PRIVATE_KEY` | 서비스 계정 PEM 키 (`\n` 이스케이프 유지) |
| `ADMIN_PASSWORD` | 관리자 로그인 공용 비밀번호 |
| `ADMIN_SESSION_SECRET` | 세션 쿠키 서명용 랜덤 문자열 (`openssl rand -hex 32`) |

서비스 계정 키는 Firebase 콘솔 > 프로젝트 설정 > 서비스 계정 > **새 비공개 키 생성**에서 발급한다.
키는 절대 저장소에 커밋하지 않는다(NFR-304).

## 배포 (Vercel)

```bash
vercel link
vercel env add FIREBASE_PROJECT_ID
vercel env add FIREBASE_CLIENT_EMAIL
vercel env add FIREBASE_PRIVATE_KEY
vercel env add ADMIN_PASSWORD
vercel env add ADMIN_SESSION_SECRET
vercel deploy --prod
```

Hobby(무료) 플랜 + Node.js 런타임으로 충분하다. Edge 런타임은 사용하지 않는다.

## 구조

```
src/
  app/
    login/page.tsx        로그인 화면
    dashboard/page.tsx     발송 화면 (미들웨어로 보호)
    api/auth/login,logout  세션 쿠키 발급/삭제
    api/push               FCM 발송 API
  components/               PushForm, LogoutButton (클라이언트 컴포넌트)
  lib/
    firebase-admin.ts       firebase-admin 싱글턴 초기화
    session.ts              Web Crypto 기반 서명 세션 쿠키
  middleware.ts              /dashboard, /api/push 인증 가드
```
