import { describe, expect, it } from "vitest";
import { getChecklist } from "@/lib/checklist/templates";
import type { Scenario } from "@/lib/classification/rules";

const SCENARIOS: Scenario[] = ["A", "B", "C", "D", "E", "F"];

describe("getChecklist", () => {
  it.each(SCENARIOS)("시나리오 %s에 대해 결과를 반환한다", (scenario) => {
    const result = getChecklist(scenario);
    expect(result.scenario).toBe(scenario);
    expect(result.title).toBeTruthy();
    expect(result.explanation).toBeTruthy();
  });

  it("F는 체크리스트 대신 안내 문구를 반환한다", () => {
    const result = getChecklist("F");
    expect(result.scenario).toBe("F");
    if (result.scenario === "F") {
      expect(result.guidance.length).toBeGreaterThan(0);
    }
  });

  it("A~E는 최소 1개 이상의 체크리스트 항목을 가진다", () => {
    for (const scenario of ["A", "B", "C", "D", "E"] as const) {
      const result = getChecklist(scenario);
      if (result.scenario !== "F") {
        expect(result.items.length).toBeGreaterThan(0);
      }
    }
  });

  it("E는 A/B/C/D의 체크리스트 항목과 절대 섞이지 않는다 (독립 분기)", () => {
    const e = getChecklist("E");
    const others = ["A", "B", "C", "D"] as const;
    if (e.scenario !== "F") {
      const eTexts = new Set(e.items.map((item) => item.text));
      for (const scenario of others) {
        const result = getChecklist(scenario);
        if (result.scenario !== "F") {
          for (const item of result.items) {
            expect(eTexts.has(item.text)).toBe(false);
          }
        }
      }
    }
  });
});
