import { describe, expect, it } from "vitest";
import { classify } from "@/lib/classification/rules";
import type { ExtractedFields } from "@/lib/ai/schemas";

// 설계문서 6장 각 시나리오의 "추출 필드" 줄을 그대로 테스트 케이스로 옮긴다
// (아키텍처문서 7장 "규칙엔진 테스트 전략" — 문서와 코드가 어긋나지 않게 유지).
function fields(overrides: Partial<ExtractedFields>): ExtractedFields {
  return {
    이체여부: "N",
    대면전달여부: "N",
    피해발생여부: "N",
    이체실행주체: "불명",
    접촉경로: "불명",
    접근매체양도여부: "N",
    본인인지여부: "불명",
    ...overrides,
  };
}

describe("classify", () => {
  it("A. 계좌이체형 — 이체 Y, 대면 N, 피해 Y, 기관사칭", () => {
    const scenario = classify(
      fields({ 이체여부: "Y", 피해발생여부: "Y", 접촉경로: "기관사칭" }),
    );
    expect(scenario).toBe("A");
  });

  it("B. 대면편취형 — 이체 N, 대면 Y, 피해 Y", () => {
    const scenario = classify(fields({ 대면전달여부: "Y", 피해발생여부: "Y" }));
    expect(scenario).toBe("B");
  });

  it("C. 예방적 개입 — 이체 N, 대면 N, 피해 N", () => {
    const scenario = classify(fields({}));
    expect(scenario).toBe("C");
  });

  it("D. 투자리딩방·로맨스스캠형 — 이체 Y, 대면 N, 피해 Y, 투자관계", () => {
    const scenario = classify(
      fields({ 이체여부: "Y", 피해발생여부: "Y", 접촉경로: "투자리딩방" }),
    );
    expect(scenario).toBe("D");
  });

  it("E. 대포통장 명의도용 — 접근매체 양도는 다른 조건과 무관하게 최우선 분기", () => {
    const scenario = classify(
      fields({ 이체여부: "Y", 피해발생여부: "Y", 접촉경로: "기관사칭", 접근매체양도여부: "Y" }),
    );
    expect(scenario).toBe("E");
  });

  it("F. 확인 필요 — 이체와 대면이 동시에 발생한 애매한 케이스", () => {
    const scenario = classify(
      fields({ 이체여부: "Y", 대면전달여부: "Y", 피해발생여부: "Y" }),
    );
    expect(scenario).toBe("F");
  });

  it("F. 접촉경로가 불명이면 A/D를 함부로 확정하지 않는다", () => {
    const scenario = classify(fields({ 이체여부: "Y", 피해발생여부: "Y" }));
    expect(scenario).toBe("F");
  });
});
