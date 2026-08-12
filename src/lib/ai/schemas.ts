import { z } from "zod";

// 설계문서 6장·7장의 "추출 필드" 표를 그대로 옮긴 것 — LLM은 이 필드만 채우고 분류는 하지 않는다.
// (분류는 lib/classification/rules.ts의 규칙 엔진이 결정론적으로 담당)
export const ExtractedFieldsSchema = z.object({
  이체여부: z.enum(["Y", "N", "불명"]),
  대면전달여부: z.enum(["Y", "N", "불명"]),
  피해발생여부: z.enum(["Y", "N", "불명"]),
  이체실행주체: z.enum(["본인", "원격제어앱", "불명"]),
  접촉경로: z.enum([
    "기관사칭",
    "투자리딩방",
    "로맨스스캠",
    "기타",
    "불명",
  ]),
  접근매체양도여부: z.enum(["Y", "N", "불명"]),
  본인인지여부: z.enum(["낮음", "불확실", "높음", "불명"]),
});

export type ExtractedFields = z.infer<typeof ExtractedFieldsSchema>;

// 피해구제신청서(시행령 별지 제1호서식, 시나리오 A 전용) — LLM은 "피해구제 신청사유" 한 필드만 채운다.
// 설계문서 8장: 계좌번호 등 원본 민감정보는 애초에 수집하지 않으므로 인적사항·계좌 정보는 스키마에서
// 아예 제외한다 (LLM 호출 대상이 아님 — 화면에서 항상 빈 입력란으로 렌더링, lib/checklist가 아닌
// app/page.tsx의 MANUAL_ENTRY_FIELDS 참고). 설계문서 10장: 사용자가 명시하지 않은 사실은 추측해서
// 채우지 않는다 — 이 원칙을 시스템 프롬프트로 강제한다 (lib/ai/claude.ts 호출부 참고).
export const VictimReliefDraftSchema = z.object({
  피해구제_신청사유: z.string(),
});

export type VictimReliefDraft = z.infer<typeof VictimReliefDraftSchema>;

// 이의제기신청서(시행령 별지 제4호서식, 시나리오 E 전용) — 위와 같은 이유로 LLM은
// "이의제기 사유" 한 필드만 채운다. 신청인 인적사항·지급정지계좌 정보는 스키마에서 제외.
export const ObjectionDraftSchema = z.object({
  이의제기_사유: z.string(),
});

export type ObjectionDraft = z.infer<typeof ObjectionDraftSchema>;
