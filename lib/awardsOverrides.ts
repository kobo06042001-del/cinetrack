import type { MajorAwards } from "@/types/movie";

type MajorAwardsWithoutRaw = Omit<MajorAwards, "rawAwards">;

// 외부 데이터 소스 누락 시 품질을 보완하기 위한 수동 큐레이션 맵
// key: IMDb ID
export const AWARD_OVERRIDES: Record<string, MajorAwardsWithoutRaw> = {
  tt0120338: {
    academy: "작품상, 감독상, 촬영상, 편집상",
    cannes: null,
    venice: null,
    berlinale: null,
    goldenGlobe: "드라마 작품상, 감독상, 음악상",
    bafta: null,
    criticsChoice: null,
  },
  tt0120737: {
    academy: "촬영상, 음악상, 시각효과상, 분장상",
    cannes: null,
    venice: null,
    berlinale: null,
    goldenGlobe: null,
    bafta: "작품상",
    criticsChoice: null,
  },
  tt0133093: {
    academy: "편집상, 음향상, 시각효과상, 음향편집상",
    cannes: null,
    venice: null,
    berlinale: null,
    goldenGlobe: null,
    bafta: "음향상, 시각효과상",
    criticsChoice: null,
  },
};
