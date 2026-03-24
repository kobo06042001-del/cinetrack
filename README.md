# CineTrack

TMDB/OMDb 데이터를 기반으로 영화 트렌딩, 검색, 상세, OTT, 리뷰, 시상 경력을 제공하는 Next.js 앱입니다.

## 기술 스택

- Next.js 16 (App Router), React 19, TypeScript
- Zustand (클라이언트 상태 저장)
- Prisma 7 + **PostgreSQL** (`pg` + `@prisma/adapter-pg`, Neon 등 호스팅 DB와 호환)
- ioredis + 메모리 캐시 폴백
- Playwright (로컬·비 Vercel에서만 상영관 스케줄 수집)

## 프로젝트 구조

- 루트(`film_guide`)는 npm workspace 런처 역할
- 실제 앱은 `cinetrack` 디렉터리에서 동작

## 실행 방법

1. [Neon](https://neon.tech) 등에서 Postgres 인스턴스를 만들고 연결 문자열을 복사합니다.
2. `cinetrack/.env.local`에 `DATABASE_URL`(및 아래 환경 변수)을 넣습니다.
3. 루트에서:

```bash
npm install
cd cinetrack
npx prisma migrate deploy
npm run db:seed
cd ..
npm run dev
```

앱은 [http://localhost:3000](http://localhost:3000) 에서 확인할 수 있습니다.

## Vercel 배포 (무료 티어 조합)

1. GitHub 저장소를 Vercel에 연결합니다.
2. **Root Directory**가 `cinetrack`인 경우(모노레포): 프로젝트 설정 → Root Directory → `cinetrack`.
3. **Environment Variables**에 다음을 설정합니다.
   - `DATABASE_URL` — Neon 대시보드의 연결 문자열(보통 `sslmode=require` 포함)
   - `TMDB_API_KEY`, `OMDB_API_KEY`
   - (선택) `REDIS_URL`
4. 첫 배포 전에 Neon DB에 스키마를 적용합니다. Vercel 빌드 시 `npm run build`가 **`prisma migrate deploy`**를 실행하므로, `DATABASE_URL`만 맞으면 마이그레이션이 자동 적용됩니다.
5. 촬영지 시드가 필요하면 로컬에서 `DATABASE_URL`을 동일하게 두고 `npm run db:seed -w cinetrack`을 한 번 실행합니다.

**참고:** Vercel(`VERCEL=1`)에서는 Playwright 기반 **극장 실시간 크롤링이 비활성화**됩니다. TMDB 기준 국내 상영 여부 등은 그대로 표시됩니다.

## 주요 스크립트

루트 기준:

- `npm run dev` - 개발 서버 실행
- `npm run build` - 프로덕션 빌드 (`prisma migrate deploy` 포함)
- `npm run start` - 프로덕션 서버 실행
- `npm run lint` - ESLint 실행
- `npm run test` - Vitest 실행

`cinetrack` 기준:

- `npm run typecheck` - TypeScript 타입 검사

## 환경 변수

`cinetrack/.env.example` 참고. `cinetrack/.env.local`:

- `TMDB_API_KEY`
- `OMDB_API_KEY`
- `DATABASE_URL` — Postgres 연결 문자열 (Neon 권장)
- `REDIS_URL` (선택, production에서 권장)

## 안정성/운영 포인트

- API 라우트 입력 검증 및 요청 레이트 리밋 적용
- 캐시 우선 조회 후 외부 API 호출
- 크롤러 장애 시 서킷 브레이커 방식으로 과도한 재시도 방지
- 상세 페이지 오류 처리(`not-found`, `error`) 분리

## 테스트

현재는 핵심 입력 검증 유틸 단위 테스트가 포함되어 있습니다.

```bash
npm run test
```

## 다음 개선 과제

- API별 E2E 테스트 확장
- 배포 환경(모니터링, 알림, 롤백) 문서화
