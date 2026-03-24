import { describe, expect, it } from "vitest";

import { parseLanguage, parseMovieId, parseSearchQuery } from "./validators";

describe("parseMovieId", () => {
  it("양의 정수 문자열을 숫자로 변환한다", () => {
    expect(parseMovieId("123")).toBe(123);
  });

  it("유효하지 않은 값은 null을 반환한다", () => {
    expect(parseMovieId("0")).toBeNull();
    expect(parseMovieId("-10")).toBeNull();
    expect(parseMovieId("abc")).toBeNull();
  });
});

describe("parseLanguage", () => {
  it("허용된 언어 코드는 그대로 통과한다", () => {
    expect(parseLanguage("ko-KR", "en-US")).toBe("ko-KR");
  });

  it("허용되지 않은 언어 코드는 fallback으로 대체한다", () => {
    expect(parseLanguage("ko", "en-US")).toBe("en-US");
    expect(parseLanguage("pt-BR", "ko-KR")).toBe("ko-KR");
  });
});

describe("parseSearchQuery", () => {
  it("앞뒤 공백을 제거한다", () => {
    expect(parseSearchQuery("  인터스텔라  ")).toBe("인터스텔라");
  });

  it("빈 입력은 빈 문자열을 반환한다", () => {
    expect(parseSearchQuery("   ")).toBe("");
    expect(parseSearchQuery(null)).toBe("");
  });

  it("최대 길이 80자로 제한한다", () => {
    const longText = "a".repeat(120);
    expect(parseSearchQuery(longText)).toHaveLength(80);
  });
});
