import type { Scenario } from "@/lib/classification/rules";

// 설계문서 6장의 시나리오별 "생성 체크리스트"를 그대로 옮긴 고정 템플릿 — LLM을 쓰지 않는다
// (아키텍처문서 3장: checklist는 "분류별 고정 템플릿 + 기한 계산 결과 삽입"이며 LLM 호출 없음).

export type Urgency = "urgent" | "deadline" | "parallel" | "info" | "warning";

export type ChecklistItem = {
  urgency: Urgency;
  label: string;
  text: string;
  subItems?: string[];
};

export type ChecklistResult =
  | {
      scenario: Exclude<Scenario, "F">;
      title: string;
      explanation: string;
      warning?: string;
      items: ChecklistItem[];
    }
  | {
      scenario: "F";
      title: string;
      explanation: string;
      guidance: string[];
    };

const TEMPLATES: Record<Exclude<Scenario, "F">, ChecklistResult & { scenario: Exclude<Scenario, "F"> }> = {
  A: {
    scenario: "A",
    title: "A. 계좌이체형",
    explanation:
      "기관을 사칭한 상대에게 계좌 이체가 발생했고 피해가 확인된 경우예요. 지급정지·환급 절차의 적용 대상입니다.",
    items: [
      { urgency: "urgent", label: "즉시", text: "송금은행 또는 112/1332 신고 → 지급정지 신청" },
      { urgency: "urgent", label: "즉시", text: "공동인증서 폐기 및 재발급 차단" },
      { urgency: "urgent", label: "24시간 내", text: "경찰서 방문 → 사건사고사실확인원 발급" },
      {
        urgency: "deadline",
        label: "지급정지 후 3영업일 내",
        text: "서면 피해구제신청서 제출 — 기한을 놓치면 절차가 지연될 수 있어요",
      },
      {
        urgency: "parallel",
        label: "병행",
        text: "금감원 개인정보노출자 사고예방시스템(pd.fss.or.kr) 등록",
      },
      {
        urgency: "parallel",
        label: "병행",
        text: "명의도용방지서비스(msafer.or.kr) 휴대폰 개통 여부 확인",
      },
      {
        urgency: "info",
        label: "해당 시",
        text: "원격제어앱(팀뷰어류)으로 본인 인지 없이 자동이체된 경우 추가로 확인할 사항",
        subItems: [
          "원격제어앱 삭제 전 앱 이름·설치일시 스크린샷 확보",
          "통신사에서 이체 시각 전후 통화·데이터 로그 확보",
          "전자금융거래법 제9조에 따른 금융회사 배상책임 문의 (단, 보안카드 전체번호·OTP 노출은 '이용자 중과실'로 판단돼 배상 인정률이 낮을 수 있어요)",
        ],
      },
    ],
  },
  B: {
    scenario: "B",
    title: "B. 대면편취형",
    explanation:
      "현금을 대면으로 직접 전달한 경우예요. 계좌이체형(A)과 달리 본인이 직접 지급정지를 신청할 수 없어요.",
    items: [
      {
        urgency: "urgent",
        label: "즉시",
        text: "112 신고 → 형사사건 접수 — 본인이 직접 지급정지 신청은 불가하지만, 신고가 계좌 특정·지급정지의 유일한 시작점이에요",
      },
      {
        urgency: "urgent",
        label: "즉시",
        text: "수거책 인상착의·차량번호·접촉 전화번호 등 증거 기록 (계좌 특정 수사에 결정적)",
      },
      { urgency: "parallel", label: "병행", text: "피해자 진술서 작성 지원 (경위서와 별도 양식)" },
      {
        urgency: "info",
        label: "안내",
        text: "수사기관이 사기이용계좌를 특정하면 그 계좌에 지급정지·피해구제 절차가 개시될 수 있어요 — 확정 환급이 아니라 신고와 증거 확보가 핵심이에요. 필요 시 민사소송(대한법률구조공단 132)도 함께 안내드려요.",
      },
    ],
  },
  C: {
    scenario: "C",
    title: "C. 예방적 개입",
    explanation:
      "아직 금전 피해나 정보 유출이 발생하지 않은 경우예요. 사후구제 절차는 필요 없고 예방 조치만 안내해 드려요.",
    items: [
      { urgency: "urgent", label: "즉시", text: "비행기모드 전환 → 악성앱 삭제 또는 휴대폰 초기화" },
      { urgency: "urgent", label: "즉시", text: "부여된 접근권한 앱 목록 확인 및 삭제" },
      { urgency: "parallel", label: "권장", text: "통신사 고객센터를 통해 개통 이력·소액결제 이력 확인" },
      { urgency: "info", label: "안내", text: "현재 상태에서는 지급정지·신고 절차는 해당하지 않아요." },
    ],
  },
  D: {
    scenario: "D",
    title: "D. 투자리딩방·로맨스스캠형",
    explanation:
      "투자·연애 관계를 통해 이체한 경우예요. 겉모습은 A와 비슷하지만 법적 보호 여부가 정반대일 수 있어요.",
    warning:
      "계좌이체를 했더라도 A(계좌이체형)와 달리, 은행에 직접 지급정지를 신청할 법적 권리가 원칙적으로 없어요.",
    items: [
      {
        urgency: "urgent",
        label: "즉시",
        text: "상대방과의 대화기록·송금내역·투자앱 화면·프로필 캡처 전량 보존 (형사고소 핵심 증거)",
      },
      {
        urgency: "urgent",
        label: "즉시",
        text: "112 신고 시 \"통신사기피해환급법 적용 가능성 검토\"를 명시적으로 요청하세요 (예외적으로 계좌정지가 가능할 수 있으나 확정은 아니에요)",
      },
      {
        urgency: "parallel",
        label: "병행",
        text: "형사고소장 작성 지원 (사기죄, 형법 제347조) — 특별법 절차와 별개 트랙이에요",
      },
      { urgency: "parallel", label: "병행", text: "민사소송·지급명령 절차 안내 (대한법률구조공단 132)" },
    ],
  },
  E: {
    scenario: "E",
    title: "E. 대포통장 명의도용형",
    explanation:
      "본인 명의 계좌나 카드를 넘긴 경우예요. 피해자이면서 동시에 법적 책임이 발생할 수 있는 상황이라 A/B/C/D와는 완전히 다른 절차가 필요해요.",
    items: [
      {
        urgency: "urgent",
        label: "즉시",
        text: "통장·카드 발송 경위, 채용공고 캡처, 대화기록 등 \"몰랐다\"는 정황 증거 확보 (형사상 고의 판단의 핵심 자료)",
      },
      {
        urgency: "urgent",
        label: "즉시",
        text: "경찰 조사 대비 진술서·의견서 준비 (사기방조 고의 부인 취지) — 변호사 상담을 권해드려요",
      },
      {
        urgency: "deadline",
        label: "해당 시 · 2개월 기한",
        text: "사기이용계좌 관리 금융회사에 이의제기신청서(시행령 별지 제4호서식) 제출 → 대포통장 명의인 등록 해제 신청",
      },
      {
        urgency: "info",
        label: "안내",
        text: "전자금융거래법 위반 시 형사처벌(5년 이하 징역 또는 3천만원 이하 벌금) 가능성과, 피해금 전액에 대한 민사상 공동불법행위 배상책임 리스크가 함께 있을 수 있어요.",
      },
    ],
  },
};

export function getChecklist(scenario: Scenario): ChecklistResult {
  if (scenario === "F") {
    return {
      scenario: "F",
      title: "F. 확인이 필요해요",
      explanation: "말씀해주신 내용만으로는 어떤 절차가 필요한지 정확히 판단하기 어려워요.",
      guidance: [
        "이체 여부, 대면 전달 여부, 실제 피해 발생 여부, 연락 경로 등을 조금 더 구체적으로 알려주시면 다시 판단해 드릴게요.",
        "이 판단은 참고용이며 확정된 것이 아니에요. 상황이 급하다면 112(경찰) 또는 1332(금융감독원)로 직접 확인해 주세요.",
      ],
    };
  }
  return TEMPLATES[scenario];
}
