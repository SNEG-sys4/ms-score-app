// ===========================================================================
// 初期サンプルデータ（動作確認・デモ用）
// ===========================================================================
import type { DBShape, Property, Staff } from "./types";

const now = "2026-04-01T00:00:00.000Z";

function prop(
  id: string,
  staffId: string,
  values: Record<string, string | number>
): Property {
  return {
    id,
    staffId,
    values: { staffId, ...values },
    createdAt: now,
    updatedAt: now,
    history: [{ at: now, by: "system", action: "初期登録" }],
  };
}

export function seedDB(): DBShape {
  const staff: Staff[] = [
    { id: "stf_a", name: "田中 一郎", department: "管理一課", areas: "福岡市中央区・博多区" },
    { id: "stf_b", name: "佐藤 花子", department: "管理一課", areas: "福岡市早良区・西区" },
    { id: "stf_c", name: "鈴木 健太", department: "管理二課", areas: "福岡市南区・城南区" },
    { id: "stf_d", name: "山本 美咲", department: "管理二課", areas: "春日市・大野城市" },
  ];

  const properties: Property[] = [
    prop("prop_1", "stf_a", {
      name: "大名グランドレジデンス", address: "福岡市中央区大名2-1-1", units: 120, buildingAge: 8,
      managementStart: "2018-04", managementType: "全部委託",
      generalMeetingMonth: "6月", settlementMonth: "3月", annualBoardMeetings: "10回以上",
      extraBoardMeetings: "年3回以上", docPrepLoad: "高",
      ongoingCaseCount: "6件以上", caseStatus: "長期化", caseWeight: "非常に重い", longStagnant: "あり",
      arrears: "重大", noise: "継続中", accident: "軽微", litigation: "あり", otherProblem: "管理規約改正で紛糾",
      repairProposalCount: "6件以上", largeScaleRepair: "進行中", longTermPlanReview: "進行中", reserveRevision: "難航中",
      travelTime: "15分未満", visitFreq: "月4回以上", nightHoliday: "頻繁にあり",
      boardAtmosphere: "重大", chairCooperation: "低い", decisionSpeed: "遅い", trustLevel: "低い", minutesRevisionFreq: "多い",
    }),
    prop("prop_2", "stf_a", {
      name: "天神セントラルタワー", address: "福岡市中央区天神3-2-1", units: 200, buildingAge: 25,
      managementStart: "2010-09", managementType: "全部委託",
      generalMeetingMonth: "5月", settlementMonth: "3月", annualBoardMeetings: "7〜9回",
      extraBoardMeetings: "年1〜2回", docPrepLoad: "高",
      ongoingCaseCount: "3〜5件", caseStatus: "対応中", caseWeight: "重い", longStagnant: "なし",
      arrears: "継続中", noise: "軽微", accident: "なし", litigation: "なし", otherProblem: "",
      repairProposalCount: "3〜5件", largeScaleRepair: "1〜2年以内", longTermPlanReview: "予定あり", reserveRevision: "提案中",
      travelTime: "15〜30分", visitFreq: "月2〜3回", nightHoliday: "まれにあり",
      boardAtmosphere: "やや難", chairCooperation: "やや低い", decisionSpeed: "普通", trustLevel: "普通", minutesRevisionFreq: "普通",
    }),
    prop("prop_3", "stf_b", {
      name: "百道浜オーシャンビュー", address: "福岡市早良区百道浜2-3-4", units: 85, buildingAge: 15,
      managementStart: "2015-04", managementType: "一部委託",
      generalMeetingMonth: "6月", settlementMonth: "3月", annualBoardMeetings: "4〜6回",
      extraBoardMeetings: "なし", docPrepLoad: "普通",
      ongoingCaseCount: "1〜2件", caseStatus: "提案中", caseWeight: "通常", longStagnant: "なし",
      arrears: "軽微", noise: "なし", accident: "なし", litigation: "なし", otherProblem: "",
      repairProposalCount: "1〜2件", largeScaleRepair: "3年以上先", longTermPlanReview: "なし", reserveRevision: "予定あり",
      travelTime: "30〜60分", visitFreq: "月1回", nightHoliday: "なし",
      boardAtmosphere: "普通", chairCooperation: "普通", decisionSpeed: "普通", trustLevel: "高い", minutesRevisionFreq: "少ない",
    }),
    prop("prop_4", "stf_b", {
      name: "西新ハイツ", address: "福岡市早良区西新4-5-6", units: 42, buildingAge: 35,
      managementStart: "2008-04", managementType: "全部委託",
      generalMeetingMonth: "11月", settlementMonth: "9月", annualBoardMeetings: "4〜6回",
      extraBoardMeetings: "年1〜2回", docPrepLoad: "普通",
      ongoingCaseCount: "3〜5件", caseStatus: "未対応", caseWeight: "重い", longStagnant: "あり",
      arrears: "継続中", noise: "継続中", accident: "軽微", litigation: "なし", otherProblem: "",
      repairProposalCount: "3〜5件", largeScaleRepair: "1〜2年以内", longTermPlanReview: "予定あり", reserveRevision: "難航中",
      travelTime: "30〜60分", visitFreq: "月2〜3回", nightHoliday: "まれにあり",
      boardAtmosphere: "難", chairCooperation: "低い", decisionSpeed: "遅い", trustLevel: "低い", minutesRevisionFreq: "多い",
    }),
    prop("prop_5", "stf_c", {
      name: "高宮ガーデンコート", address: "福岡市南区高宮1-2-3", units: 60, buildingAge: 20,
      managementStart: "2012-04", managementType: "一部委託",
      generalMeetingMonth: "5月", settlementMonth: "3月", annualBoardMeetings: "1〜3回",
      extraBoardMeetings: "なし", docPrepLoad: "低",
      ongoingCaseCount: "なし", caseStatus: "解決に向かう", caseWeight: "軽微", longStagnant: "なし",
      arrears: "なし", noise: "なし", accident: "なし", litigation: "なし", otherProblem: "",
      repairProposalCount: "なし", largeScaleRepair: "3年以上先", longTermPlanReview: "なし", reserveRevision: "なし",
      travelTime: "15〜30分", visitFreq: "月1回", nightHoliday: "なし",
      boardAtmosphere: "良好", chairCooperation: "高い", decisionSpeed: "早い", trustLevel: "高い", minutesRevisionFreq: "少ない",
    }),
    prop("prop_6", "stf_c", {
      name: "大橋ステーションプラザ", address: "福岡市南区大橋2-1-1", units: 150, buildingAge: 12,
      managementStart: "2016-10", managementType: "全部委託",
      generalMeetingMonth: "6月", settlementMonth: "12月", annualBoardMeetings: "7〜9回",
      extraBoardMeetings: "年1〜2回", docPrepLoad: "普通",
      ongoingCaseCount: "1〜2件", caseStatus: "対応中", caseWeight: "通常", longStagnant: "なし",
      arrears: "軽微", noise: "軽微", accident: "なし", litigation: "なし", otherProblem: "",
      repairProposalCount: "1〜2件", largeScaleRepair: "3年以上先", longTermPlanReview: "予定あり", reserveRevision: "なし",
      travelTime: "15〜30分", visitFreq: "月2〜3回", nightHoliday: "なし",
      boardAtmosphere: "普通", chairCooperation: "普通", decisionSpeed: "普通", trustLevel: "普通", minutesRevisionFreq: "普通",
    }),
    prop("prop_7", "stf_d", {
      name: "春日ファミールガーデン", address: "春日市春日1-1-1", units: 30, buildingAge: 5,
      managementStart: "2020-04", managementType: "全部委託",
      generalMeetingMonth: "7月", settlementMonth: "3月", annualBoardMeetings: "1〜3回",
      extraBoardMeetings: "なし", docPrepLoad: "低",
      ongoingCaseCount: "なし", caseStatus: "解決に向かう", caseWeight: "軽微", longStagnant: "なし",
      arrears: "なし", noise: "なし", accident: "なし", litigation: "なし", otherProblem: "",
      repairProposalCount: "なし", largeScaleRepair: "なし", longTermPlanReview: "なし", reserveRevision: "なし",
      travelTime: "60分以上", visitFreq: "月1回", nightHoliday: "なし",
      boardAtmosphere: "良好", chairCooperation: "高い", decisionSpeed: "早い", trustLevel: "高い", minutesRevisionFreq: "少ない",
    }),
    prop("prop_8", "stf_d", {
      name: "大野城セントラルマンション", address: "大野城市白木原3-4-5", units: 95, buildingAge: 28,
      managementStart: "2011-04", managementType: "一部委託",
      generalMeetingMonth: "5月", settlementMonth: "3月", annualBoardMeetings: "4〜6回",
      extraBoardMeetings: "年1〜2回", docPrepLoad: "普通",
      ongoingCaseCount: "3〜5件", caseStatus: "提案中", caseWeight: "通常", longStagnant: "なし",
      arrears: "軽微", noise: "継続中", accident: "なし", litigation: "なし", otherProblem: "",
      repairProposalCount: "3〜5件", largeScaleRepair: "1〜2年以内", longTermPlanReview: "進行中", reserveRevision: "提案中",
      travelTime: "60分以上", visitFreq: "月2〜3回", nightHoliday: "まれにあり",
      boardAtmosphere: "やや難", chairCooperation: "やや低い", decisionSpeed: "遅い", trustLevel: "普通", minutesRevisionFreq: "普通",
    }),
  ];

  return {
    staff,
    properties,
    settings: { scoreOverrides: {} },
  };
}
