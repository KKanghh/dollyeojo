import { NextResponse } from "next/server";
import { generateStructuredOutput } from "@/lib/ai/claude";
import { ExtractedFieldsSchema } from "@/lib/ai/schemas";

const SYSTEM_PROMPT = `당신은 보이스피싱 피해 상담 서비스의 정보 추출 도우미입니다.
사용자가 자유롭게 작성한 상황 설명에서 아래 필드만 정확히 추출하세요.

규칙:
- 텍스트에 명시적으로 드러나지 않은 내용은 "불명"으로 표시하고, 절대 추측하지 마세요.
- 계좌번호, 주민등록번호 등 민감정보는 추출 대상이 아니므로 무시하세요.`;

export async function POST(request: Request) {
  const body = await request.json();
  const text = typeof body?.text === "string" ? body.text : "";

  if (!text.trim()) {
    return NextResponse.json({ error: "상황 설명을 입력해주세요." }, { status: 400 });
  }

  try {
    const fields = await generateStructuredOutput({
      systemPrompt: SYSTEM_PROMPT,
      userPrompt: text,
      schema: ExtractedFieldsSchema,
    });
    return NextResponse.json({ fields });
  } catch (err) {
    console.error("[/api/extract]", err);
    return NextResponse.json(
      { error: "일시적으로 응답이 지연되고 있습니다. 다시 시도해주세요." },
      { status: 502 },
    );
  }
}
