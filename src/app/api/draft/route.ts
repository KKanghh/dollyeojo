import { NextResponse } from "next/server";
import { generateStructuredOutput } from "@/lib/ai/claude";
import { VictimReliefDraftSchema, ObjectionDraftSchema } from "@/lib/ai/schemas";

// 시나리오 A(계좌이체형)와 E(대포통장 명의도용)만 지원 — 별지 제1호서식·별지 제4호서식 필드가
// 100% 확인된 두 케이스다. 다른 시나리오는 서류가 없거나(B/C), 이 서류를 보여주면 오히려
// 오안내가 되거나(D), 아직 서식을 확보하지 못했다 — 설계문서 6장 참조.
const VICTIM_RELIEF_SYSTEM_PROMPT = `당신은 보이스피싱 피해구제신청서(시행령 별지 제1호서식) 초안 작성 도우미입니다.
사용자가 자유롭게 작성한 상황 설명을 "피해구제 신청사유"란에 들어갈 공식 문서체 1인칭 진술로
정리하세요.

규칙:
- 사용자가 명시적으로 말하지 않은 사실(날짜, 정확한 금액, 은행명 등)은 절대 추측해서 지어내지 마세요.
- 계좌번호, 보안카드번호, 주민등록번호 등 민감정보가 텍스트에 있더라도 절대 포함하지 마세요.
- 감정적이거나 구어체인 표현은 "본인은 ~하였습니다" 같은 담백한 진술체로 다듬되, 사실관계는 바꾸지 마세요.`;

const OBJECTION_SYSTEM_PROMPT = `당신은 대포통장 명의인의 이의제기신청서(시행령 별지 제4호서식) 초안 작성 도우미입니다.
사용자가 자유롭게 작성한 상황 설명을 "이의제기 사유"란에 들어갈 공식 문서체 1인칭 진술로 정리하세요.

규칙:
- 이의제기 사유는 통상 "본인은 해당 계좌가 사기에 이용될 것을 알지 못했다(몰랐다)"는 취지를 중심으로,
  통장·카드를 넘기게 된 경위(예: 채용 제안 등)를 담백하게 서술하세요.
- 사용자가 명시적으로 말하지 않은 사실(날짜, 정확한 금액, 상대방 신원 등)은 절대 추측해서 지어내지 마세요.
- 계좌번호, 보안카드번호, 주민등록번호 등 민감정보가 텍스트에 있더라도 절대 포함하지 마세요.
- 감정적이거나 구어체인 표현은 "본인은 ~하였습니다" 같은 담백한 진술체로 다듬되, 사실관계는 바꾸지 마세요.`;

export async function POST(request: Request) {
  const body = await request.json();
  const scenario = body?.scenario;
  const text = typeof body?.text === "string" ? body.text : "";

  if (scenario !== "A" && scenario !== "E") {
    return NextResponse.json(
      { error: "이 시나리오는 아직 서류 초안 생성을 지원하지 않습니다." },
      { status: 400 },
    );
  }
  if (!text.trim()) {
    return NextResponse.json({ error: "상황 설명이 필요합니다." }, { status: 400 });
  }

  try {
    if (scenario === "A") {
      const draft = await generateStructuredOutput({
        systemPrompt: VICTIM_RELIEF_SYSTEM_PROMPT,
        userPrompt: text,
        schema: VictimReliefDraftSchema,
      });
      return NextResponse.json({ draft: { reason: draft.피해구제_신청사유 } });
    }

    const draft = await generateStructuredOutput({
      systemPrompt: OBJECTION_SYSTEM_PROMPT,
      userPrompt: text,
      schema: ObjectionDraftSchema,
    });
    return NextResponse.json({ draft: { reason: draft.이의제기_사유 } });
  } catch (err) {
    console.error("[/api/draft]", err);
    return NextResponse.json(
      { error: "일시적으로 응답이 지연되고 있습니다. 다시 시도해주세요." },
      { status: 502 },
    );
  }
}
