import { describe, expect, it } from "vitest";
import { POST } from "./route";

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/draft", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// 시나리오 A(피해구제신청서)와 E(이의제기신청서)만 지원한다 — 다른 시나리오에 서류를 보여주면
// 오안내가 되므로 LLM을 호출하기 전에 요청 단계에서 반드시 걸러야 한다 (설계문서 6장).
describe("POST /api/draft", () => {
  it("시나리오가 B면 400을 반환한다", async () => {
    const res = await POST(makeRequest({ scenario: "B", text: "무언가 상황 설명" }));
    expect(res.status).toBe(400);
  });

  it("시나리오가 F(확인 필요)면 400을 반환한다", async () => {
    const res = await POST(makeRequest({ scenario: "F", text: "무언가 상황 설명" }));
    expect(res.status).toBe(400);
  });

  it("scenario가 없으면 400을 반환한다", async () => {
    const res = await POST(makeRequest({ text: "무언가 상황 설명" }));
    expect(res.status).toBe(400);
  });

  it("A이지만 텍스트가 비어있으면 400을 반환한다", async () => {
    const res = await POST(makeRequest({ scenario: "A", text: "   " }));
    expect(res.status).toBe(400);
  });

  it("E는 지원 시나리오로 인식된다 (텍스트 누락 사유로만 400)", async () => {
    const res = await POST(makeRequest({ scenario: "E", text: "   " }));
    const body = await res.json();
    expect(res.status).toBe(400);
    expect(body.error).toBe("상황 설명이 필요합니다.");
  });
});
