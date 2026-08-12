import { NextResponse } from "next/server";
import { classify } from "@/lib/classification/rules";
import { ExtractedFieldsSchema } from "@/lib/ai/schemas";

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = ExtractedFieldsSchema.safeParse(body?.fields);

  if (!parsed.success) {
    return NextResponse.json({ error: "필드 형식이 올바르지 않습니다." }, { status: 400 });
  }

  const scenario = classify(parsed.data);
  return NextResponse.json({ scenario });
}
