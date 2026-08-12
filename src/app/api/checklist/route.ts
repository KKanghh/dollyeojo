import { NextResponse } from "next/server";
import { getChecklist } from "@/lib/checklist/templates";
import type { Scenario } from "@/lib/classification/rules";

const VALID_SCENARIOS: Scenario[] = ["A", "B", "C", "D", "E", "F"];

export async function POST(request: Request) {
  const body = await request.json();
  const scenario = body?.scenario;

  if (typeof scenario !== "string" || !VALID_SCENARIOS.includes(scenario as Scenario)) {
    return NextResponse.json({ error: "시나리오 값이 올바르지 않습니다." }, { status: 400 });
  }

  const checklist = getChecklist(scenario as Scenario);
  return NextResponse.json({ checklist });
}
