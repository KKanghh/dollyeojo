"use client";

import { useState } from "react";
import type { Scenario } from "@/lib/classification/rules";
import type { ChecklistItem, ChecklistResult, Urgency } from "@/lib/checklist/templates";

// 설계문서 6장 "입력 예"를 1인칭 대화체로 옮긴 예시 문장 — 시나리오 F(확인 필요)는 fallback이라
// 별도 버튼을 두지 않는다.
const SCENARIO_EXAMPLES: { scenario: Exclude<Scenario, "F">; label: string; text: string }[] = [
  {
    scenario: "A",
    label: "A 예시로 체험하기",
    text: "며칠 전 금융감독원 직원이라며 전화가 와서, 개인정보가 유출됐다고 해서 안내받은 사이트에 계좌번호랑 보안카드 번호를 다 입력했어요. 그 다음에 공동인증서를 재발급받으라고 해서 시키는 대로 했는데, 얼마 뒤에 계좌에서 300만원이 빠져나갔어요.",
  },
  {
    scenario: "B",
    label: "B 예시로 체험하기",
    text: "검찰 수사관이라는 사람한테 전화가 와서 제 계좌가 범죄에 연루됐다고 하더니, 직접 찾아온 사람한테 현금 500만원을 건넸어요. 계좌이체는 하지 않았고 직접 전달했어요.",
  },
  {
    scenario: "C",
    label: "C 예시로 체험하기",
    text: "택배가 왔다는 문자에 링크를 눌렀는데 앱이 하나 설치됐어요. 아직 돈이 빠져나가거나 개인정보를 입력한 적은 없는데 불안해서요.",
  },
  {
    scenario: "D",
    label: "D 예시로 체험하기",
    text: "SNS에서 알게 된 사람이랑 연애하듯 지내다가 투자 플랫폼을 소개해줘서 이것저것 넣다 보니 총 2,000만원을 이체했어요. 그런데 어느 순간부터 연락이 안 되고 출금도 안 돼요.",
  },
  {
    scenario: "E",
    label: "E 예시로 체험하기",
    text: "재택알바를 하겠다고 지원했는데 월급 관리용이라면서 제 명의 통장이랑 체크카드를 택배로 보내라고 했어요. 그렇게 했는데 최근에 경찰서에서 제가 사기이용계좌 명의인이라고 연락이 왔어요.",
  },
];

const URGENCY_STYLE: Record<Urgency, string> = {
  urgent: "border-red-200 bg-red-50 text-red-700",
  deadline: "border-amber-200 bg-amber-50 text-amber-800",
  parallel: "border-border bg-background text-muted-foreground",
  info: "border-blue-200 bg-blue-50 text-blue-700",
  warning: "border-red-300 bg-red-50 text-red-800",
};

// 피해구제신청서(시행령 별지 제1호서식) 레이아웃 — 계좌·인적사항은 절대 LLM이 채우지 않고
// 항상 빈 입력란으로 렌더링한다 (설계문서 8장: 원본 민감정보는 애초에 수집하지 않는다).
const PERSONAL_FIELDS = ["성명", "생년월일", "주소", "전화번호", "휴대전화번호", "전자우편주소"];
const TRANSFER_ACCOUNT_FIELDS = ["금융회사", "개설점포", "예금종별", "계좌번호", "명의인", "송금·이체일시", "금액"];
const FRAUD_ACCOUNT_FIELDS = ["금융회사", "계좌번호", "명의인", "입금일시", "금액"];
const REFUND_ACCOUNT_FIELDS = ["금융회사", "계좌번호", "명의인"];

// 이의제기신청서(시행령 별지 제4호서식) 레이아웃 — 신청인 정보는 PERSONAL_FIELDS를 재사용한다.
const OBJECTION_ACCOUNT_FIELDS = ["금융회사", "개설점포", "예금종별", "계좌번호", "명의인"];

type DraftScenario = "A" | "E";

type Step = "idle" | "extracting" | "classifying" | "building-checklist" | "done" | "error";

const STEP_LABEL: Partial<Record<Step, string>> = {
  extracting: "상황을 분석하는 중...",
  classifying: "케이스를 판별하는 중...",
  "building-checklist": "체크리스트를 만드는 중...",
};

export default function Home() {
  const [text, setText] = useState("");
  const [step, setStep] = useState<Step>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [checklist, setChecklist] = useState<ChecklistResult | null>(null);
  // 완료 체크는 화면 내 상태로만 관리한다 — localStorage 영속화는 아키텍처문서 3장 Should #8(법정 기한
  // 카운트다운)과 함께 이후 라운드에서 다룬다.
  const [completedItems, setCompletedItems] = useState<Set<number>>(new Set());

  const [showDraft, setShowDraft] = useState(false);
  const [draftScenario, setDraftScenario] = useState<DraftScenario | null>(null);
  const [draftReason, setDraftReason] = useState<string | null>(null);
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);

  const isLoading = step === "extracting" || step === "classifying" || step === "building-checklist";

  function toggleCompleted(index: number) {
    setCompletedItems((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  function reset() {
    setText("");
    setStep("idle");
    setErrorMessage(null);
    setChecklist(null);
    setCompletedItems(new Set());
    setShowDraft(false);
    setDraftScenario(null);
    setDraftReason(null);
    setDraftError(null);
  }

  async function handleSubmit() {
    if (!text.trim() || isLoading) return;

    setErrorMessage(null);
    setChecklist(null);
    setStep("extracting");

    try {
      const extractRes = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const extractData = await extractRes.json();
      if (!extractRes.ok) {
        throw new Error(extractData.error ?? "상황 분석에 실패했습니다.");
      }

      setStep("classifying");
      const classifyRes = await fetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: extractData.fields }),
      });
      const classifyData = await classifyRes.json();
      if (!classifyRes.ok) {
        throw new Error(classifyData.error ?? "케이스 분류에 실패했습니다.");
      }

      setStep("building-checklist");
      const checklistRes = await fetch("/api/checklist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario: classifyData.scenario }),
      });
      const checklistData = await checklistRes.json();
      if (!checklistRes.ok) {
        throw new Error(checklistData.error ?? "체크리스트 생성에 실패했습니다.");
      }

      setChecklist(checklistData.checklist);
      setStep("done");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "일시적으로 응답이 지연되고 있습니다. 다시 시도해주세요.",
      );
      setStep("error");
    }
  }

  async function handleGenerateDraft() {
    if (!checklist || (checklist.scenario !== "A" && checklist.scenario !== "E") || isDrafting) return;
    const scenario = checklist.scenario;

    setIsDrafting(true);
    setDraftError(null);

    try {
      const res = await fetch("/api/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario, text }),
      });
      const data = (await res.json()) as { draft?: { reason: string }; error?: string };
      if (!res.ok || !data.draft) {
        throw new Error(data.error ?? "서류 초안 생성에 실패했습니다.");
      }

      setDraftScenario(scenario);
      setDraftReason(data.draft.reason);
      setShowDraft(true);
    } catch (err) {
      setDraftError(
        err instanceof Error ? err.message : "일시적으로 응답이 지연되고 있습니다. 다시 시도해주세요.",
      );
    } finally {
      setIsDrafting(false);
    }
  }

  const showResult = step === "done" && checklist;

  return (
    <div className="flex flex-1 flex-col items-center bg-background font-sans text-foreground">
      <header className="w-full border-b border-border">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-6 py-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand font-bold text-brand-foreground">
            사
          </div>
          <div>
            <p className="font-bold leading-tight">사기 대응 내비게이터</p>
            <p className="text-sm leading-tight text-muted-foreground">
              보이스피싱 사후대응 안내 서비스 (데모)
            </p>
          </div>
        </div>
      </header>

      <main className="w-full max-w-2xl px-6 py-16">
        {showDraft && draftReason !== null && draftScenario !== null ? (
          <DraftScreen
            scenario={draftScenario}
            initialReason={draftReason}
            onBack={() => setShowDraft(false)}
          />
        ) : showResult ? (
          <ResultScreen
            checklist={checklist}
            completedItems={completedItems}
            onToggle={toggleCompleted}
            onReset={reset}
            onGenerateDraft={handleGenerateDraft}
            isDrafting={isDrafting}
            draftError={draftError}
          />
        ) : (
          <>
            <h1 className="text-center text-3xl font-bold leading-snug">
              지금 겪고 있는 상황을
              <br />
              편하게 이야기해 주세요
            </h1>
            <p className="mt-4 text-center text-muted-foreground">
              놀라셨을 텐데, 지금부터 상황에 맞는 대응 순서를 차근차근 안내해 드릴게요.
            </p>

            <label htmlFor="situation" className="sr-only">
              겪고 있는 상황 설명
            </label>
            <textarea
              id="situation"
              className="mt-8 w-full rounded-xl border border-border bg-surface p-4 text-base outline-none focus:border-brand disabled:opacity-60"
              rows={5}
              placeholder="예: 금융감독원을 사칭한 전화를 받고 계좌 정보를 입력했는데, 이후 300만원이 인출됐어요..."
              value={text}
              disabled={isLoading}
              onChange={(e) => setText(e.target.value)}
            />

            <p className="mt-6 text-sm text-muted-foreground">또는, 예시로 먼저 체험해보기</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SCENARIO_EXAMPLES.map((example) => (
                <button
                  key={example.scenario}
                  type="button"
                  disabled={isLoading}
                  onClick={() => setText(example.text)}
                  className="rounded-full border border-border bg-surface px-4 py-2 text-sm transition-colors hover:border-brand disabled:opacity-60"
                >
                  {example.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={!text.trim() || isLoading}
              onClick={handleSubmit}
              className="mt-6 w-full rounded-xl bg-brand py-3.5 font-semibold text-brand-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
            >
              {STEP_LABEL[step] ?? "상황 분석 시작하기"}
            </button>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              계좌번호·보안카드번호·주민등록번호는 입력하지 않아도 됩니다. 이 서비스는 참고용
              안내이며 법적 자문을 대체하지 않습니다.
            </p>

            {step === "error" && errorMessage && (
              <div
                role="alert"
                className="mt-8 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {errorMessage}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function ResultScreen({
  checklist,
  completedItems,
  onToggle,
  onReset,
  onGenerateDraft,
  isDrafting,
  draftError,
}: {
  checklist: ChecklistResult;
  completedItems: Set<number>;
  onToggle: (index: number) => void;
  onReset: () => void;
  onGenerateDraft: () => void;
  isDrafting: boolean;
  draftError: string | null;
}) {
  if (checklist.scenario === "F") {
    return (
      <div>
        <p className="text-sm font-semibold text-amber-700">확인 필요</p>
        <h1 className="mt-2 text-2xl font-bold leading-snug">{checklist.title}</h1>
        <p className="mt-3 text-muted-foreground">{checklist.explanation}</p>

        <ul className="mt-6 space-y-3">
          {checklist.guidance.map((line, i) => (
            <li
              key={i}
              className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
            >
              {line}
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onReset}
          className="mt-8 w-full rounded-xl border border-border bg-surface py-3.5 font-semibold transition-colors hover:border-brand"
        >
          다시 입력하기
        </button>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm font-semibold text-brand">분류 결과</p>
      <h1 className="mt-2 text-2xl font-bold leading-snug">{checklist.title}</h1>
      <p className="mt-3 text-muted-foreground">{checklist.explanation}</p>

      {checklist.warning && (
        <div className="mt-6 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-800">
          ⚠ {checklist.warning}
        </div>
      )}

      <ul className="mt-6 space-y-3">
        {checklist.items.map((item, i) => (
          <ChecklistRow key={i} item={item} checked={completedItems.has(i)} onToggle={() => onToggle(i)} />
        ))}
      </ul>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        AI가 생성한 참고용 안내이며, 실제 제출·신고 전 사실관계를 다시 한번 확인해주세요.
      </p>

      {checklist.scenario === "A" || checklist.scenario === "E" ? (
        <>
          <button
            type="button"
            disabled={isDrafting}
            onClick={onGenerateDraft}
            className="mt-4 w-full rounded-xl bg-brand py-3.5 font-semibold text-brand-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isDrafting ? "서류 초안을 작성하는 중..." : "서류 초안 생성"}
          </button>
          {draftError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {draftError}
            </div>
          )}
        </>
      ) : (
        <p className="mt-4 text-center text-sm text-muted-foreground">
          이 시나리오는 아직 서류 초안 생성을 지원하지 않아요.
        </p>
      )}

      <button
        type="button"
        onClick={onReset}
        className="mt-4 w-full rounded-xl border border-border bg-surface py-3.5 font-semibold transition-colors hover:border-brand"
      >
        다시 입력하기
      </button>
    </div>
  );
}

function ChecklistRow({
  item,
  checked,
  onToggle,
}: {
  item: ChecklistItem;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <li className="rounded-xl border border-border bg-surface p-4">
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="mt-1 h-4 w-4 shrink-0 accent-current"
        />
        <div className="min-w-0 flex-1">
          <span
            className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${URGENCY_STYLE[item.urgency]}`}
          >
            {item.label}
          </span>
          <p className={`mt-2 text-sm ${checked ? "text-muted-foreground line-through" : ""}`}>
            {item.text}
          </p>
          {item.subItems && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {item.subItems.map((sub, i) => (
                <li key={i}>{sub}</li>
              ))}
            </ul>
          )}
        </div>
      </label>
    </li>
  );
}

// 시나리오별 서류 초안 화면 구성 — 별지 제1호서식(A)과 별지 제4호서식(E)은 필드 구성이 다르므로
// 섹션·라벨을 분기한다. reason 자체는 항상 handleGenerateDraft가 넘겨주는 단일 문자열이다.
const DRAFT_TEMPLATES: Record<
  DraftScenario,
  {
    formTitle: string;
    formSubtitle: string;
    sections: { title: string; fields: string[] }[];
    reasonLabel: string;
  }
> = {
  A: {
    formTitle: "피해구제신청서 초안",
    formSubtitle: "시행령 별지 제1호서식이에요. 계좌번호 등 민감정보는 자동으로 채우지 않으니 직접 입력해주세요.",
    sections: [
      { title: "피해자 인적사항", fields: PERSONAL_FIELDS },
      { title: "신청내용 — 피해자 계좌의 송금·이체내역", fields: TRANSFER_ACCOUNT_FIELDS },
      { title: "신청내용 — 사기이용계좌 입금내역", fields: FRAUD_ACCOUNT_FIELDS },
      { title: "신청내용 — 피해환급금 입금계좌", fields: REFUND_ACCOUNT_FIELDS },
    ],
    reasonLabel: "피해구제 신청사유",
  },
  E: {
    formTitle: "이의제기신청서 초안",
    formSubtitle: "시행령 별지 제4호서식이에요. 계좌번호 등 민감정보는 자동으로 채우지 않으니 직접 입력해주세요.",
    sections: [
      { title: "신청인 정보", fields: PERSONAL_FIELDS },
      { title: "지급정지계좌 정보", fields: OBJECTION_ACCOUNT_FIELDS },
    ],
    reasonLabel: "이의제기 사유",
  },
};

function DraftScreen({
  scenario,
  initialReason,
  onBack,
}: {
  scenario: DraftScenario;
  initialReason: string;
  onBack: () => void;
}) {
  const [reason, setReason] = useState(initialReason);
  const template = DRAFT_TEMPLATES[scenario];

  return (
    <div>
      <div className="rounded-xl border-2 border-red-400 bg-red-100 p-4 text-sm font-semibold text-red-900">
        ⚠ AI가 생성한 초안이에요. 제출 전 아래 내용을 반드시 직접 확인·수정해주세요.
      </div>

      <h1 className="mt-6 text-2xl font-bold leading-snug">{template.formTitle}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{template.formSubtitle}</p>

      {template.sections.map((section) => (
        <FormSection key={section.title} title={section.title}>
          <FieldGrid fields={section.fields} />
        </FormSection>
      ))}

      <FormSection title={template.reasonLabel}>
        <textarea
          className="w-full rounded-xl border border-border bg-surface p-4 text-sm outline-none focus:border-brand"
          rows={6}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <p className="mt-2 text-xs text-muted-foreground">
          AI가 상황 설명을 바탕으로 초안을 작성했어요. 사실과 다른 부분이 있다면 직접 수정해주세요.
        </p>
      </FormSection>

      <button
        type="button"
        onClick={onBack}
        className="mt-6 w-full rounded-xl border border-border bg-surface py-3.5 font-semibold transition-colors hover:border-brand"
      >
        체크리스트로 돌아가기
      </button>
    </div>
  );
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      <p className="text-sm font-semibold">{title}</p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function FieldGrid({ fields }: { fields: string[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-4">
      {fields.map((label) => (
        <label key={label} className="text-xs text-muted-foreground">
          {label}
          <input
            type="text"
            placeholder="직접 입력"
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand"
          />
        </label>
      ))}
    </div>
  );
}
