# CineTrack

TMDB/OMDb 데이터를 기반으로 영화 트렌딩, 검색, 상세, OTT, 리뷰, 시상 경력을 제공하는 Next.js 앱입니다.

## 기술 스택

- Next.js 16 (App Router), React 19, TypeScript
- Zustand (클라이언트 상태 저장)
- Prisma (SQLite)
- ioredis + 메모리 캐시 폴백
- Playwright (상영관 스케줄 수집)

## 프로젝트 구조

- 루트(`film_guide`)는 npm workspace 런처 역할
- 실제 앱은 `cinetrack` 디렉터리에서 동작

## 실행 방법

루트 디렉터리 기준:

```bash
npm install
npm run dev
```

앱은 [http://localhost:3000](http://localhost:3000) 에서 확인할 수 있습니다.

## 주요 스크립트

루트 기준:

- `npm run dev` - 개발 서버 실행
- `npm run build` - 프로덕션 빌드
- `npm run start` - 프로덕션 서버 실행
- `npm run lint` - ESLint 실행
- `npm run test` - Vitest 실행

`cinetrack` 기준:

- `npm run typecheck` - TypeScript 타입 검사

## 환경 변수

`cinetrack/.env.local`:

- `TMDB_API_KEY`
- `OMDB_API_KEY`
- `DATABASE_URL` (예: `file:./dev.db`)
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

- Prisma 모델 기반 영속 워치리스트 API 추가
- API별 E2E 테스트 확장
- 배포 환경(모니터링, 알림, 롤백) 문서화
