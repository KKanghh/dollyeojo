// 법정 기한 상수 — 반드시 출처 조문을 주석에 남기고, 개정 시 이 파일만 갱신하면 되도록 분리한다
// (설계문서 13장, 아키텍처문서 7장 "상수는 별도 설정 파일로 분리").

// 특별법 시행령 제3조제2항 후단 — 전화·구술로 긴급 신청한 경우 3영업일 이내 서면 제출
export const VICTIM_RELIEF_SUBMIT_BUSINESS_DAYS = 3;

// 특별법 제9조제1항 — 채권소멸절차 2개월
export const DEBT_EXTINCTION_MONTHS = 2;

// 특별법 제7조제1항 — 대포통장 명의인 이의제기 신청기한(채권소멸절차 개시 공고일 기준 2개월 경과 전까지)
export const SCENARIO_F_OBJECTION_DEADLINE_MONTHS = 2;

// TODO: 공휴일은 고려하지 않는 잠정 구현이다 (주말만 제외). 실제 서비스 배포 전 공휴일 캘린더 연동 필요.
export function addBusinessDays(from: Date, days: number): Date {
  const result = new Date(from);
  let added = 0;
  while (added < days) {
    result.setDate(result.getDate() + 1);
    const dayOfWeek = result.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      added += 1;
    }
  }
  return result;
}

export function addMonths(from: Date, months: number): Date {
  const result = new Date(from);
  result.setMonth(result.getMonth() + months);
  return result;
}
