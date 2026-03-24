import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";

const defaultSqliteUrl = "file:./prisma/dev.db";
const configuredUrl = process.env.DATABASE_URL;
const sqliteUrl = configuredUrl?.startsWith("file:") ? configuredUrl : defaultSqliteUrl;
const adapter = new PrismaBetterSqlite3({ url: sqliteUrl });
const prisma = new PrismaClient({ adapter });

const filmingLocations: Array<{
  movieId: number;
  movieTitle: string;
  placeName: string;
  address: string;
  lat: number;
  lng: number;
  description: string;
  sceneHint?: string;
  spoilerLevel: number;
}> = [
  {
    movieId: 496243,
    movieTitle: "기생충",
    placeName: "자하문 터널 계단",
    address: "서울 종로구 청운동",
    lat: 37.5929,
    lng: 126.9695,
    description: "폭우 장면의 실제 계단으로 알려진 촬영지.",
    sceneHint: "폭우 이후 귀가 장면",
    spoilerLevel: 1,
  },
  {
    movieId: 496243,
    movieTitle: "기생충",
    placeName: "스카이피자",
    address: "서울 마포구 손기정로32",
    lat: 37.5554,
    lng: 126.9681,
    description: "초반 피자박스 접기 아르바이트 장면에 등장한 공간.",
    spoilerLevel: 0,
  },
  {
    movieId: 496243,
    movieTitle: "기생충",
    placeName: "우리슈퍼",
    address: "서울 마포구 아현동 613-11",
    lat: 37.5565,
    lng: 126.9569,
    description: "반지하 동네 분위기를 보여주는 골목 촬영지.",
    spoilerLevel: 0,
  },
  {
    movieId: 122,
    movieTitle: "반지의 제왕: 왕의 귀환",
    placeName: "마운트 선데이",
    address: "Canterbury, New Zealand",
    lat: -43.5485,
    lng: 170.3149,
    description: "에도라스 세트가 만들어졌던 대표 촬영지.",
    spoilerLevel: 0,
  },
  {
    movieId: 122,
    movieTitle: "반지의 제왕: 왕의 귀환",
    placeName: "푸투랑이 피나클스",
    address: "Wellington, New Zealand",
    lat: -41.3646,
    lng: 174.8704,
    description: "죽은 자의 길 장면에 사용된 바위 지형.",
    spoilerLevel: 0,
  },
  {
    movieId: 122,
    movieTitle: "반지의 제왕: 왕의 귀환",
    placeName: "트웰브 마일 델타",
    address: "Queenstown, New Zealand",
    lat: -45.0955,
    lng: 168.5144,
    description: "강과 산 능선 배경의 전경 촬영지.",
    spoilerLevel: 0,
  },
  {
    movieId: 238,
    movieTitle: "대부",
    placeName: "세인트 패트릭 올드 카테드럴",
    address: "263 Mulberry St, New York, USA",
    lat: 40.7236,
    lng: -73.9973,
    description: "세례식 장면 촬영지로 유명한 성당.",
    sceneHint: "후반부 몽타주",
    spoilerLevel: 1,
  },
  {
    movieId: 238,
    movieTitle: "대부",
    placeName: "바르 비탈리",
    address: "Savoca, Sicily, Italy",
    lat: 37.9546,
    lng: 15.3386,
    description: "시칠리아 장면에 등장하는 전통 바.",
    spoilerLevel: 0,
  },
  {
    movieId: 238,
    movieTitle: "대부",
    placeName: "스태튼 아일랜드 맨션 촬영지",
    address: "Staten Island, New York, USA",
    lat: 40.5845,
    lng: -74.1496,
    description: "코를레오네 저택 외부 촬영에 사용된 지역.",
    spoilerLevel: 0,
  },
  {
    movieId: 550,
    movieTitle: "파이트 클럽",
    placeName: "Paper Street House",
    address: "Los Angeles, California, USA",
    lat: 34.0522,
    lng: -118.2437,
    description: "주인공이 머물던 폐가 콘셉트 촬영지 주변.",
    spoilerLevel: 0,
  },
  {
    movieId: 550,
    movieTitle: "파이트 클럽",
    placeName: "클리프턴스 카페테리아",
    address: "648 S Broadway, Los Angeles, USA",
    lat: 34.0468,
    lng: -118.2542,
    description: "도심 시퀀스 촬영에 활용된 로케이션.",
    spoilerLevel: 0,
  },
  {
    movieId: 550,
    movieTitle: "파이트 클럽",
    placeName: "브래드버리 빌딩",
    address: "304 S Broadway, Los Angeles, USA",
    lat: 34.0505,
    lng: -118.2479,
    description: "상징적 빌딩 내부 컷이 촬영된 장소.",
    spoilerLevel: 0,
  },
  {
    movieId: 680,
    movieTitle: "펄프 픽션",
    placeName: "잭 래빗 슬림스 세트 위치",
    address: "Los Angeles, California, USA",
    lat: 34.0407,
    lng: -118.2468,
    description: "댄스 장면으로 유명한 다이너 콘셉트 세트 지역.",
    spoilerLevel: 0,
  },
  {
    movieId: 680,
    movieTitle: "펄프 픽션",
    placeName: "하우손 그릴",
    address: "13763 Hawthorne Blvd, Hawthorne, USA",
    lat: 33.9076,
    lng: -118.3526,
    description: "영화 속 식당 장면의 실제 촬영지.",
    spoilerLevel: 0,
  },
  {
    movieId: 680,
    movieTitle: "펄프 픽션",
    placeName: "더 빅 카후나 버거 촬영 지역",
    address: "Inglewood, California, USA",
    lat: 33.9617,
    lng: -118.3531,
    description: "대사 장면이 촬영된 주택가 주변.",
    spoilerLevel: 0,
  },
  {
    movieId: 13,
    movieTitle: "포레스트 검프",
    placeName: "Chippewa Square",
    address: "Savannah, Georgia, USA",
    lat: 32.0772,
    lng: -81.0929,
    description: "벤치 장면으로 가장 유명한 광장.",
    spoilerLevel: 0,
  },
  {
    movieId: 13,
    movieTitle: "포레스트 검프",
    placeName: "Bubba Gump Shrimp Co. 배경지",
    address: "Beaufort, South Carolina, USA",
    lat: 32.4316,
    lng: -80.6698,
    description: "해안가 시퀀스 촬영지.",
    spoilerLevel: 0,
  },
  {
    movieId: 13,
    movieTitle: "포레스트 검프",
    placeName: "Monument Valley",
    address: "Arizona, USA",
    lat: 36.998,
    lng: -110.0986,
    description: "러닝 장면의 상징적인 사막 도로.",
    spoilerLevel: 0,
  },
  {
    movieId: 278,
    movieTitle: "쇼생크 탈출",
    placeName: "Ohio State Reformatory",
    address: "100 Reformatory Rd, Mansfield, USA",
    lat: 40.7899,
    lng: -82.5154,
    description: "쇼생크 교도소 외부/내부 촬영지.",
    spoilerLevel: 0,
  },
  {
    movieId: 278,
    movieTitle: "쇼생크 탈출",
    placeName: "Brooks Hatlen 도서관 촬영지",
    address: "Mansfield, Ohio, USA",
    lat: 40.7584,
    lng: -82.5154,
    description: "교도소 도서관 관련 장면 촬영지 근처.",
    spoilerLevel: 0,
  },
  {
    movieId: 278,
    movieTitle: "쇼생크 탈출",
    placeName: "Buxton Oak",
    address: "Malabar Farm State Park, Ohio, USA",
    lat: 40.6542,
    lng: -82.4052,
    description: "엔딩 단서 장면으로 유명한 참나무 지점.",
    spoilerLevel: 1,
  },
  {
    movieId: 155,
    movieTitle: "다크 나이트",
    placeName: "Lower Wacker Drive",
    address: "Chicago, Illinois, USA",
    lat: 41.8882,
    lng: -87.6359,
    description: "도심 추격전 장면의 핵심 도로 구간.",
    spoilerLevel: 0,
  },
  {
    movieId: 155,
    movieTitle: "다크 나이트",
    placeName: "Navy Pier",
    address: "600 E Grand Ave, Chicago, USA",
    lat: 41.8917,
    lng: -87.6078,
    description: "고담 배경의 야경 장면 촬영지.",
    spoilerLevel: 0,
  },
  {
    movieId: 155,
    movieTitle: "다크 나이트",
    placeName: "Trump International Hotel & Tower Chicago",
    address: "401 N Wabash Ave, Chicago, USA",
    lat: 41.8889,
    lng: -87.6262,
    description: "브루스 웨인 관련 고층 빌딩 장면 배경.",
    spoilerLevel: 0,
  },
  {
    movieId: 27205,
    movieTitle: "인셉션",
    placeName: "Pont de Bir-Hakeim",
    address: "Bir-Hakeim Bridge, Paris, France",
    lat: 48.8554,
    lng: 2.2872,
    description: "파리 거리 왜곡 연출 장면의 실제 다리.",
    spoilerLevel: 0,
  },
  {
    movieId: 27205,
    movieTitle: "인셉션",
    placeName: "University College London",
    address: "Gower St, London, UK",
    lat: 51.5246,
    lng: -0.134,
    description: "꿈 설계 수업 장면 촬영지.",
    spoilerLevel: 0,
  },
  {
    movieId: 27205,
    movieTitle: "인셉션",
    placeName: "Fortress Mountain",
    address: "Alberta, Canada",
    lat: 51.1775,
    lng: -115.727,
    description: "설산 요새 시퀀스 배경.",
    spoilerLevel: 1,
  },
  {
    movieId: 603,
    movieTitle: "매트릭스",
    placeName: "Martin Place",
    address: "Sydney NSW, Australia",
    lat: -33.8679,
    lng: 151.2093,
    description: "오프닝 추격전이 촬영된 시드니 도심.",
    spoilerLevel: 0,
  },
  {
    movieId: 603,
    movieTitle: "매트릭스",
    placeName: "AON Tower Sydney",
    address: "1 Market St, Sydney, Australia",
    lat: -33.8702,
    lng: 151.2068,
    description: "사무실 탈출 장면의 외부 배경.",
    spoilerLevel: 0,
  },
  {
    movieId: 603,
    movieTitle: "매트릭스",
    placeName: "Shelley Street",
    address: "Shelley St, Sydney, Australia",
    lat: -33.8671,
    lng: 151.2018,
    description: "도심 총격전 연출에 사용된 거리.",
    spoilerLevel: 1,
  },
];

async function main(): Promise<void> {
  for (const location of filmingLocations) {
    await prisma.filmingLocation.upsert({
      where: {
        movieId_placeName_address: {
          movieId: location.movieId,
          placeName: location.placeName,
          address: location.address,
        },
      },
      update: {
        movieTitle: location.movieTitle,
        lat: location.lat,
        lng: location.lng,
        description: location.description,
        sceneHint: location.sceneHint ?? null,
        spoilerLevel: location.spoilerLevel,
        isApproved: true,
      },
      create: {
        ...location,
        isApproved: true,
      },
    });
  }
}

main()
  .catch((error) => {
    console.error("시드 실행 실패:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
