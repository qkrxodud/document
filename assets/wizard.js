/* ============================================
   내용증명 작성 마법사 — 전 과정이 브라우저에서만 동작 (서버 전송 없음)
   ============================================ */
(function () {
  "use strict";

  /* ---------- 유틸 ---------- */

  // 1234567 → "1,234,567"
  function comma(n) {
    return Number(n).toLocaleString("ko-KR");
  }

  // 숫자 → 한글 금액 (위변조 방지를 위해 '일'을 생략하지 않는 관행을 따름)
  function moneyToKorean(num) {
    num = Math.floor(Number(num));
    if (!num || num <= 0) return "";
    var digits = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
    var small = ["", "십", "백", "천"];
    var big = ["", "만", "억", "조", "경"];
    var str = String(num);
    var groups = [];
    while (str.length > 0) {
      groups.unshift(str.slice(-4));
      str = str.slice(0, -4);
    }
    var result = "";
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      var part = "";
      for (var j = 0; j < g.length; j++) {
        var d = Number(g[j]);
        if (d === 0) continue;
        part += digits[d] + small[g.length - 1 - j];
      }
      if (part !== "") result += part + big[groups.length - 1 - i];
    }
    return result;
  }

  // "2026-06-11" → "2026년 6월 11일"
  function fmtDate(iso) {
    if (!iso) return "";
    var p = iso.split("-");
    return p[0] + "년 " + Number(p[1]) + "월 " + Number(p[2]) + "일";
  }

  // 금액을 "금 일천만 원(₩10,000,000)" 형식으로
  function fmtMoney(num) {
    if (!num) return "";
    return "금 " + moneyToKorean(num) + " 원(₩" + comma(num) + ")";
  }

  function todayKorean() {
    var d = new Date();
    return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일";
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* ---------- 내용증명 사유별 템플릿 정의 ---------- */
  // 각 사유: label(이름), cat(분류), sub(설명), subject(제목), fields(세부 입력), build(본문 생성)
  // 내용증명(naeyong) 문서 종류의 reasons로 등록된다. (DOC_TYPES 참조)
  var NAEYONG_REASONS = {
    jeonse: {
      label: "전세보증금 반환",
      cat: "주거",
      sub: "보증금을 돌려주지 않을 때",
      subject: "임대차보증금 반환 청구의 건",
      fields: [
        { key: "propertyAddr", label: "임차 주택 주소", type: "text", required: true, placeholder: "서울특별시 ○○구 ○○로 12, 101동 1001호", full: true },
        { key: "contractDate", label: "임대차계약 체결일", type: "date", required: true },
        { key: "endDate", label: "임대차계약 만료일", type: "date", required: true },
        { key: "deposit", label: "임대차보증금", type: "money", required: true, placeholder: "300000000" },
        { key: "deadline", label: "반환 요청 기한", type: "date", required: true },
        { key: "refundAccount", label: "반환받을 계좌", type: "text", required: false, placeholder: "○○은행 000-0000-0000 (예금주: 홍길동)", full: true },
        { key: "extra", label: "추가로 적을 내용", type: "textarea", required: false, placeholder: "갱신 거절 통지를 한 날짜, 집주인과의 연락 시도 내역 등이 있으면 적어 주세요.", full: true }
      ],
      build: function (d) {
        var ps = [];
        ps.push("1. 귀하의 무궁한 발전을 기원합니다.");
        ps.push("2. 발신인은 " + fmtDate(d.contractDate) + " 수신인과 사이에 「" + d.propertyAddr + "」 소재 주택에 관하여 임대차보증금 " + fmtMoney(d.deposit) + ", 임대차기간 만료일 " + fmtDate(d.endDate) + "로 하는 임대차계약을 체결하고, 위 보증금을 전액 지급한 후 현재까지 위 주택에 거주하고 있는 임차인입니다.");
        ps.push("3. 위 임대차계약은 " + fmtDate(d.endDate) + "자로 기간 만료로 종료되었거나 종료될 예정이며, 발신인은 수신인에게 계약을 갱신할 의사가 없음을 분명히 밝힌 바 있습니다. 따라서 수신인은 임대차계약 종료와 동시에 발신인에게 위 임대차보증금 전액을 반환할 의무가 있습니다.");
        var demand = "4. 이에 발신인은 수신인에게 " + fmtDate(d.deadline) + "까지 임대차보증금 " + fmtMoney(d.deposit) + "을 반환하여 줄 것을 정식으로 청구합니다.";
        if (d.refundAccount) demand += " 보증금은 아래 계좌로 입금하여 주시기 바랍니다.\n※ 반환 계좌: " + d.refundAccount;
        ps.push(demand);
        if (d.extra) ps.push("5. " + d.extra);
        ps.push((d.extra ? "6" : "5") + ". 만일 위 기한까지 보증금이 반환되지 아니할 경우, 발신인은 부득이 임차권등기명령 신청, 임대차보증금 반환청구 소송 제기 및 이에 따른 지연손해금(소송촉진 등에 관한 특례법 소정의 연 12%)과 소송비용 일체의 청구 등 법적 절차를 진행할 예정임을 알려드리니, 부디 원만히 해결되기를 바랍니다.");
        return ps;
      }
    },

    fraud: {
      label: "중고거래 사기 대금 반환",
      cat: "거래",
      sub: "돈만 받고 물건을 보내지 않을 때",
      subject: "물품대금 반환 청구의 건",
      fields: [
        { key: "dealDate", label: "거래(송금)일", type: "date", required: true },
        { key: "platform", label: "거래 플랫폼", type: "select", required: true, options: ["당근마켓", "중고나라", "번개장터", "기타(직거래 등)"] },
        { key: "item", label: "구매 물품명", type: "text", required: true, placeholder: "아이폰 15 Pro 256GB", full: true },
        { key: "amount", label: "송금 금액", type: "money", required: true, placeholder: "800000" },
        { key: "deadline", label: "반환 요청 기한", type: "date", required: true },
        { key: "account", label: "송금한 상대방 계좌", type: "text", required: false, placeholder: "○○은행 000-0000-0000 (예금주: 김○○)", full: true },
        { key: "extra", label: "사건 경위 보충", type: "textarea", required: false, placeholder: "연락 두절 시점, 차단 여부, 대화 내용 요지 등을 적으면 더 구체적인 문서가 됩니다.", full: true }
      ],
      build: function (d) {
        var ps = [];
        ps.push("1. 귀하의 안녕을 기원합니다.");
        var p2 = "2. 발신인은 " + fmtDate(d.dealDate) + " " + d.platform + "을(를) 통하여 수신인으로부터 「" + d.item + "」을(를) 구매하기로 하고, 같은 날 수신인이 지정한 계좌로 물품대금 " + fmtMoney(d.amount) + "을 송금하였습니다.";
        if (d.account) p2 += "\n※ 송금 계좌: " + d.account;
        ps.push(p2);
        ps.push("3. 그러나 수신인은 대금을 수령하고도 현재까지 물품을 인도하지 아니하였으며, 발신인의 거듭된 연락에도 응하지 않고 있습니다." + (d.extra ? " " + d.extra : ""));
        ps.push("4. 이에 발신인은 수신인에게 " + fmtDate(d.deadline) + "까지 위 물품대금 " + fmtMoney(d.amount) + " 전액을 반환하거나, 약정한 물품을 즉시 인도하여 줄 것을 최고합니다.");
        ps.push("5. 만일 위 기한까지 아무런 조치가 없을 경우, 발신인은 수신인을 사기죄(형법 제347조)로 형사 고소하는 한편, 민사상 부당이득반환 청구 소송 및 지급명령 신청 등 가능한 모든 법적 조치를 취할 예정임을 엄중히 통지합니다.");
        return ps;
      }
    },

    loan: {
      label: "빌려준 돈(대여금) 반환",
      cat: "금전",
      sub: "빌려준 돈을 갚지 않을 때",
      subject: "대여금 변제 최고의 건",
      fields: [
        { key: "loanDate", label: "돈을 빌려준 날", type: "date", required: true },
        { key: "amount", label: "대여 금액", type: "money", required: true, placeholder: "5000000" },
        { key: "dueDate", label: "갚기로 한 날", type: "date", required: false, hint: "약정이 없었다면 비워 두세요." },
        { key: "deadline", label: "변제 요청 기한", type: "date", required: true },
        { key: "account", label: "변제받을 계좌", type: "text", required: false, placeholder: "○○은행 000-0000-0000 (예금주: 홍길동)", full: true },
        { key: "extra", label: "추가로 적을 내용", type: "textarea", required: false, placeholder: "이자 약정, 일부 변제받은 내역, 차용증 유무 등을 적어 주세요.", full: true }
      ],
      build: function (d) {
        var ps = [];
        ps.push("1. 귀하의 건승을 기원합니다.");
        var p2 = "2. 발신인은 " + fmtDate(d.loanDate) + " 수신인에게 " + fmtMoney(d.amount) + "을 대여하였습니다.";
        if (d.dueDate) p2 += " 당시 수신인은 위 금원을 " + fmtDate(d.dueDate) + "까지 변제하기로 약정하였습니다.";
        ps.push(p2);
        ps.push("3. 그러나 수신인은 " + (d.dueDate ? "위 변제기일이 지난 현재까지" : "발신인의 거듭된 변제 요청에도 불구하고 현재까지") + " 위 대여금을 변제하지 아니하고 있습니다." + (d.extra ? " " + d.extra : ""));
        var p4 = "4. 이에 발신인은 수신인에게 " + fmtDate(d.deadline) + "까지 위 대여금 " + fmtMoney(d.amount) + " 및 이에 대한 이자를 변제하여 줄 것을 최고합니다.";
        if (d.account) p4 += "\n※ 변제 계좌: " + d.account;
        ps.push(p4);
        ps.push("5. 만일 위 기한까지 변제가 이루어지지 아니할 경우, 발신인은 지급명령 신청 또는 대여금 반환청구 소송을 제기할 것이며, 이 경우 지연손해금 및 소송비용 일체를 함께 청구할 예정임을 알려드립니다.");
        return ps;
      }
    },

    terminate: {
      label: "계약 해지 통지",
      cat: "계약",
      sub: "계약을 해지하고 정산을 요구할 때",
      subject: "계약 해지 통지의 건",
      fields: [
        { key: "contractName", label: "계약명", type: "text", required: true, placeholder: "인테리어 공사 도급계약, 헬스장 이용계약 등", full: true },
        { key: "contractDate", label: "계약 체결일", type: "date", required: true },
        { key: "paidAmount", label: "이미 지급한 금액", type: "money", required: false },
        { key: "reason", label: "해지 사유", type: "textarea", required: true, placeholder: "예) 약정한 착공일이 한 달 이상 지나도록 공사가 시작되지 않았고, 수차례 연락에도 일정 회신이 없었습니다.", full: true },
        { key: "deadline", label: "정산(환불) 요청 기한", type: "date", required: true }
      ],
      build: function (d) {
        var ps = [];
        ps.push("1. 귀사의(귀하의) 무궁한 발전을 기원합니다.");
        ps.push("2. 발신인은 " + fmtDate(d.contractDate) + " 수신인과 사이에 「" + d.contractName + "」(이하 '본 계약')을 체결하였습니다" + (d.paidAmount ? " 그리고 본 계약에 따라 " + fmtMoney(d.paidAmount) + "을 지급하였습니다." : "."));
        ps.push("3. 그러나 다음과 같은 사유가 발생하였습니다.\n" + d.reason);
        ps.push("4. 위와 같은 사유로 본 계약의 목적을 더 이상 달성할 수 없게 되었으므로, 발신인은 본 통지서로써 본 계약을 해지함을 통지합니다. 본 계약은 이 통지서가 수신인에게 도달한 날에 해지의 효력이 발생합니다.");
        ps.push("5. 이에 발신인은 수신인에게 " + fmtDate(d.deadline) + "까지 " + (d.paidAmount ? "기지급한 " + fmtMoney(d.paidAmount) + "의 반환 등 " : "") + "계약 해지에 따른 정산 및 원상회복을 이행하여 줄 것을 요구합니다.");
        ps.push("6. 만일 위 기한까지 정산이 이루어지지 아니할 경우, 발신인은 민사소송 제기 등 법적 절차를 통하여 권리를 행사할 예정이며, 이로 인하여 발생하는 모든 비용은 수신인이 부담하게 될 것임을 알려드립니다.");
        return ps;
      }
    },

    noise: {
      label: "층간소음 자제 요청",
      cat: "생활",
      sub: "반복되는 소음 피해를 알릴 때",
      subject: "층간소음 피해에 따른 자제 요청의 건",
      fields: [
        { key: "myUnit", label: "발신인 거주 호수", type: "text", required: true, placeholder: "101동 901호" },
        { key: "since", label: "소음이 시작된 시기", type: "date", required: true },
        { key: "timeRange", label: "주로 발생하는 시간대", type: "text", required: true, placeholder: "밤 10시 ~ 새벽 1시" },
        { key: "noiseType", label: "소음 유형", type: "text", required: true, placeholder: "아이들이 뛰는 소리, 가구 끄는 소리 등" },
        { key: "extra", label: "피해 내용 보충", type: "textarea", required: false, placeholder: "수면 방해, 관리사무소 중재 요청 내역 등 구체적인 피해 사실을 적어 주세요.", full: true }
      ],
      build: function (d) {
        var ps = [];
        ps.push("1. 안녕하십니까. 발신인은 귀하와 같은 공동주택 " + d.myUnit + "에 거주하는 입주민입니다.");
        ps.push("2. " + fmtDate(d.since) + " 무렵부터 현재까지 귀하의 세대에서 발생하는 소음(" + d.noiseType + ")으로 인하여 발신인 가족은 일상생활에 심각한 고통을 겪고 있습니다. 특히 " + d.timeRange + " 사이에 소음이 집중되어 정상적인 휴식과 수면이 어려운 상황입니다." + (d.extra ? " " + d.extra : ""));
        ps.push("3. 공동주택의 입주자는 공동주택관리법 제20조에 따라 층간소음으로 다른 입주자에게 피해를 주지 아니하도록 노력할 의무가 있습니다. 이에 발신인은 귀하께 위 시간대의 소음 발생을 자제하여 주실 것을 정중히 요청드립니다.");
        ps.push("4. 본 통지에도 불구하고 소음이 개선되지 아니할 경우, 발신인은 부득이 관리주체를 통한 조치 요청, 공동주택관리 분쟁조정위원회 및 환경분쟁조정위원회에 대한 조정 신청, 나아가 민사상 손해배상 청구 등의 절차를 검토할 수밖에 없음을 알려드립니다.");
        ps.push("5. 같은 건물에서 생활하는 이웃으로서 원만하게 해결되기를 진심으로 바랍니다.");
        return ps;
      }
    },

    wage: {
      label: "임금(급여) 체불 청구",
      cat: "노동",
      sub: "급여·퇴직금을 받지 못했을 때",
      subject: "체불임금 지급 청구의 건",
      fields: [
        { key: "company", label: "회사(사업장)명", type: "text", required: true, placeholder: "주식회사 ○○", full: true },
        { key: "workStart", label: "근무 시작일", type: "date", required: true },
        { key: "workEnd", label: "근무 종료일(퇴사일)", type: "date", required: false, hint: "재직 중이면 비워 두세요." },
        { key: "amount", label: "체불 금액 합계", type: "money", required: true, placeholder: "4500000" },
        { key: "detail", label: "체불 내역", type: "textarea", required: true, placeholder: "예) 2026년 3월분 급여 250만 원, 4월분 급여 200만 원", full: true },
        { key: "deadline", label: "지급 요청 기한", type: "date", required: true },
        { key: "account", label: "지급받을 계좌", type: "text", required: false, placeholder: "○○은행 000-0000-0000 (예금주: 홍길동)", full: true }
      ],
      build: function (d) {
        var ps = [];
        ps.push("1. 귀사의 무궁한 발전을 기원합니다.");
        ps.push("2. 발신인은 " + fmtDate(d.workStart) + "부터 " + (d.workEnd ? fmtDate(d.workEnd) + "까지" : "현재까지") + " 수신인이 운영하는 「" + d.company + "」에서 근무" + (d.workEnd ? "한 근로자입니다." : "하고 있는 근로자입니다."));
        ps.push("3. 그러나 수신인은 발신인에게 아래와 같이 합계 " + fmtMoney(d.amount) + "의 임금을 지급하지 아니하고 있습니다.\n※ 체불 내역: " + d.detail);
        ps.push("4. 근로기준법 제36조에 따라 사용자는 근로자가 퇴직한 경우 그 지급 사유가 발생한 때부터 14일 이내에 임금, 보상금, 그 밖의 모든 금품을 지급하여야 하며, 이를 위반할 경우 같은 법 제109조에 따라 형사처벌의 대상이 됩니다.");
        var p5 = "5. 이에 발신인은 수신인에게 " + fmtDate(d.deadline) + "까지 위 체불임금 " + fmtMoney(d.amount) + " 전액을 지급하여 줄 것을 청구합니다.";
        if (d.account) p5 += "\n※ 지급 계좌: " + d.account;
        ps.push(p5);
        ps.push("6. 만일 위 기한까지 지급되지 아니할 경우, 발신인은 관할 고용노동지청에 진정 및 고소를 제기하고, 민사상 임금 청구 소송(퇴직일로부터 14일 경과 시 근로기준법 제37조 소정의 연 20% 지연이자 포함)을 진행할 예정임을 알려드립니다.");
        return ps;
      }
    },

    renewal: {
      label: "계약갱신요구권 행사",
      cat: "주거",
      sub: "전월세 계약을 연장하고 싶을 때",
      subject: "임대차계약 갱신요구권 행사 통지의 건",
      fields: [
        { key: "propertyAddr", label: "임차 주택 주소", type: "text", required: true, placeholder: "서울특별시 ○○구 ○○로 12, 101동 1001호", full: true },
        { key: "contractDate", label: "임대차계약 체결일", type: "date", required: true },
        { key: "endDate", label: "임대차계약 만료일", type: "date", required: true },
        { key: "deposit", label: "현재 보증금", type: "money", required: false },
        { key: "monthlyRent", label: "현재 월 차임(월세)", type: "money", required: false, hint: "전세라면 비워 두세요." },
        { key: "extra", label: "추가로 적을 내용", type: "textarea", required: false, placeholder: "이전에 구두나 문자로 갱신 의사를 전달한 내역이 있으면 적어 주세요.", full: true }
      ],
      build: function (d) {
        var ps = [];
        var terms = [];
        if (d.deposit) terms.push("보증금 " + fmtMoney(d.deposit));
        if (d.monthlyRent) terms.push("월 차임 " + fmtMoney(d.monthlyRent));
        ps.push("1. 귀하의 평안을 기원합니다.");
        ps.push("2. 발신인은 " + fmtDate(d.contractDate) + " 수신인과 사이에 「" + d.propertyAddr + "」 소재 주택에 관하여 " + (terms.length ? terms.join(", ") + ", " : "") + "임대차기간 만료일 " + fmtDate(d.endDate) + "로 하는 임대차계약을 체결하고 현재까지 거주하고 있는 임차인입니다.");
        ps.push("3. 발신인은 본 통지서로써 주택임대차보호법 제6조의3에 따른 계약갱신요구권을 행사하여, 위 임대차계약을 종전과 동일한 조건으로 갱신할 것을 요구합니다. 본 통지는 임대차기간 만료 6개월 전부터 2개월 전까지 사이에 이루어지는 적법한 갱신요구입니다." + (d.extra ? " " + d.extra : ""));
        ps.push("4. 주택임대차보호법 제6조의3 제1항에 따라 임대인은 같은 항 각 호의 정당한 사유(임대인 본인의 실거주 등)가 없는 한 임차인의 갱신요구를 거절할 수 없으며, 갱신되는 임대차의 차임과 보증금 증액은 같은 법 제7조에 따라 약정 차임 등의 20분의 1(5%)을 초과할 수 없습니다.");
        ps.push("5. 본 통지서는 갱신요구권 행사 사실과 그 시점을 증명하기 위한 것이니, 갱신 조건에 관하여 협의할 사항이 있으시면 발신인에게 연락하여 주시기 바랍니다.");
        return ps;
      }
    },

    rent: {
      label: "월세 미납 독촉 (임대인용)",
      cat: "임대",
      sub: "임차인이 월세를 연체할 때",
      subject: "연체 차임 지급 청구 및 계약 해지 예고의 건",
      fields: [
        { key: "propertyAddr", label: "임대 주택(상가) 주소", type: "text", required: true, placeholder: "서울특별시 ○○구 ○○로 12, 101동 1001호", full: true },
        { key: "contractDate", label: "임대차계약 체결일", type: "date", required: true },
        { key: "monthlyRent", label: "월 차임(월세)", type: "money", required: true, placeholder: "800000" },
        { key: "overdueDetail", label: "연체 내역", type: "textarea", required: true, placeholder: "예) 2026년 4월분, 5월분 차임 합계 2개월분 연체", full: true },
        { key: "overdueAmount", label: "연체 차임 합계", type: "money", required: true },
        { key: "deadline", label: "지급 요청 기한", type: "date", required: true },
        { key: "account", label: "지급받을 계좌", type: "text", required: false, placeholder: "○○은행 000-0000-0000 (예금주: 홍길동)", full: true }
      ],
      build: function (d) {
        var ps = [];
        ps.push("1. 귀하의 평안을 기원합니다.");
        ps.push("2. 발신인은 " + fmtDate(d.contractDate) + " 수신인과 사이에 「" + d.propertyAddr + "」에 관하여 월 차임 " + fmtMoney(d.monthlyRent) + "으로 하는 임대차계약을 체결한 임대인입니다.");
        ps.push("3. 그러나 수신인은 아래와 같이 차임 합계 " + fmtMoney(d.overdueAmount) + "을 연체하고 있습니다.\n※ 연체 내역: " + d.overdueDetail);
        var p4 = "4. 이에 발신인은 수신인에게 " + fmtDate(d.deadline) + "까지 위 연체 차임 전액을 지급하여 줄 것을 최고합니다.";
        if (d.account) p4 += "\n※ 지급 계좌: " + d.account;
        ps.push(p4);
        ps.push("5. 민법 제640조에 따라 임차인의 차임 연체액이 2기의 차임액에 달하는 때에는 임대인은 임대차계약을 해지할 수 있습니다. 위 기한까지 연체 차임이 지급되지 아니할 경우 발신인은 별도의 통지로 임대차계약을 해지하고, 건물 명도 청구 및 연체 차임·손해배상 청구 등 법적 절차를 진행할 예정임을 알려드립니다.");
        return ps;
      }
    },

    invoice: {
      label: "용역대금(외주비) 청구",
      cat: "용역",
      sub: "작업을 끝냈는데 대금을 못 받을 때",
      subject: "용역대금 지급 청구의 건",
      fields: [
        { key: "workName", label: "용역(작업) 내용", type: "text", required: true, placeholder: "홈페이지 디자인 및 개발, 영상 편집 등", full: true },
        { key: "contractDate", label: "계약(의뢰)일", type: "date", required: true },
        { key: "doneDate", label: "용역 완료(납품)일", type: "date", required: true },
        { key: "amount", label: "미지급 대금", type: "money", required: true },
        { key: "deadline", label: "지급 요청 기한", type: "date", required: true },
        { key: "account", label: "지급받을 계좌", type: "text", required: false, placeholder: "○○은행 000-0000-0000 (예금주: 홍길동)", full: true },
        { key: "extra", label: "추가로 적을 내용", type: "textarea", required: false, placeholder: "계약금 수령 여부, 지급 약속을 미룬 경위 등을 적어 주세요.", full: true }
      ],
      build: function (d) {
        var ps = [];
        ps.push("1. 귀사의(귀하의) 무궁한 발전을 기원합니다.");
        ps.push("2. 발신인은 " + fmtDate(d.contractDate) + " 수신인으로부터 「" + d.workName + "」 용역을 의뢰받아 " + fmtDate(d.doneDate) + " 이를 완료하여 납품하였습니다.");
        ps.push("3. 그러나 수신인은 용역이 완료되었음에도 현재까지 그 대금 " + fmtMoney(d.amount) + "을 지급하지 아니하고 있습니다." + (d.extra ? " " + d.extra : ""));
        var p4 = "4. 이에 발신인은 수신인에게 " + fmtDate(d.deadline) + "까지 위 용역대금 " + fmtMoney(d.amount) + " 전액을 지급하여 줄 것을 청구합니다.";
        if (d.account) p4 += "\n※ 지급 계좌: " + d.account;
        ps.push(p4);
        ps.push("5. 만일 위 기한까지 지급되지 아니할 경우, 발신인은 지급명령 신청 또는 용역대금 청구 소송을 제기할 것이며, 이 경우 상법 소정의 지연이자 및 소송비용 일체를 함께 청구할 예정임을 알려드립니다.");
        return ps;
      }
    },

    refund: {
      label: "환불 청구",
      cat: "소비자",
      sub: "학원·헬스장 등 환불을 거부당할 때",
      subject: "계약 해지에 따른 환불 청구의 건",
      fields: [
        { key: "serviceName", label: "서비스(상품)명", type: "text", required: true, placeholder: "○○헬스장 12개월 회원권, ○○학원 3개월 수강권 등", full: true },
        { key: "payDate", label: "결제일", type: "date", required: true },
        { key: "paidAmount", label: "결제 금액", type: "money", required: true },
        { key: "reason", label: "해지·환불 사유", type: "textarea", required: true, placeholder: "예) 이사로 인해 더 이상 이용이 불가능하여 5월 1일 해지를 요청했으나 환불을 거부당했습니다.", full: true },
        { key: "refundAmount", label: "요구 환불액", type: "money", required: false, hint: "이용 일수 공제 후 금액을 알면 적어 주세요." },
        { key: "deadline", label: "환불 요청 기한", type: "date", required: true },
        { key: "account", label: "환불받을 계좌", type: "text", required: false, placeholder: "○○은행 000-0000-0000 (예금주: 홍길동)", full: true }
      ],
      build: function (d) {
        var ps = [];
        ps.push("1. 귀사의 무궁한 발전을 기원합니다.");
        ps.push("2. 발신인은 " + fmtDate(d.payDate) + " 수신인에게 「" + d.serviceName + "」 대금으로 " + fmtMoney(d.paidAmount) + "을 결제한 소비자입니다.");
        ps.push("3. 발신인은 다음과 같은 사유로 위 계약의 해지와 환불을 요청하였으나 정당한 처리가 이루어지지 않고 있습니다.\n" + d.reason);
        ps.push("4. 방문판매 등에 관한 법률, 할부거래에 관한 법률 및 공정거래위원회 고시 「소비자분쟁해결기준」에 따라 소비자는 계속거래 계약을 중도에 해지할 수 있고, 사업자는 이용 일수에 해당하는 금액과 법정 위약금을 공제한 잔액을 환급할 의무가 있습니다.");
        var p5 = "5. 이에 발신인은 수신인에게 " + fmtDate(d.deadline) + "까지 " + (d.refundAmount ? "환불금 " + fmtMoney(d.refundAmount) : "관련 기준에 따라 정산한 환불금") + "을 지급하여 줄 것을 청구합니다.";
        if (d.account) p5 += "\n※ 환불 계좌: " + d.account;
        ps.push(p5);
        ps.push("6. 만일 위 기한까지 환불이 이루어지지 아니할 경우, 발신인은 한국소비자원 피해구제 신청, 관할 지방자치단체 신고 및 민사소송 제기 등 가능한 모든 조치를 취할 예정임을 알려드립니다.");
        return ps;
      }
    },

    defame: {
      label: "명예훼손 게시물 삭제 요청",
      cat: "명예",
      sub: "허위 게시글·악성 후기에 대응할 때",
      subject: "명예훼손 게시물 삭제 및 게시 중단 요청의 건",
      fields: [
        { key: "postLocation", label: "게시물 위치(URL 등)", type: "text", required: true, placeholder: "https://cafe.naver.com/... 또는 ○○ 카페 자유게시판", full: true },
        { key: "postDate", label: "게시일", type: "date", required: true },
        { key: "postContent", label: "게시물 내용 요지", type: "textarea", required: true, placeholder: "예) 발신인이 운영하는 가게에 대하여 사실과 다른 위생 문제를 단정적으로 적시한 글", full: true },
        { key: "deadline", label: "삭제 요청 기한", type: "date", required: true },
        { key: "extra", label: "추가 요구사항", type: "textarea", required: false, placeholder: "정정문 게시, 재발 방지 약속 등 추가로 요구할 사항이 있으면 적어 주세요.", full: true }
      ],
      build: function (d) {
        var ps = [];
        ps.push("1. 귀하의 안녕을 기원합니다.");
        ps.push("2. 수신인은 " + fmtDate(d.postDate) + " 「" + d.postLocation + "」에 발신인에 관한 게시물을 게시하였습니다.\n※ 게시물 요지: " + d.postContent);
        ps.push("3. 위 게시물은 사실과 다르거나 발신인의 사회적 평가를 저하시키는 내용으로서, 발신인의 명예를 훼손하고 업무를 방해하는 것입니다. 이러한 행위는 형법 제307조(명예훼손) 및 정보통신망 이용촉진 및 정보보호 등에 관한 법률 제70조(허위사실 적시 시 7년 이하의 징역 등)에 해당할 수 있습니다.");
        ps.push("4. 이에 발신인은 수신인에게 " + fmtDate(d.deadline) + "까지 위 게시물을 삭제하고 동일·유사한 내용의 게시를 중단하여 줄 것을 요청합니다." + (d.extra ? "\n※ 추가 요구사항: " + d.extra : ""));
        ps.push("5. 만일 위 기한까지 조치가 이루어지지 아니할 경우, 발신인은 정보통신서비스 제공자에 대한 임시조치 요청(정보통신망법 제44조의2), 형사 고소 및 민사상 손해배상 청구 등 법적 절차를 진행할 예정임을 엄중히 통지합니다.");
        return ps;
      }
    },

    mistransfer: {
      label: "착오송금 반환 청구",
      cat: "금전",
      sub: "잘못 보낸 돈을 돌려받아야 할 때",
      subject: "착오송금액 반환 청구의 건",
      fields: [
        { key: "transferDate", label: "송금일", type: "date", required: true },
        { key: "amount", label: "착오 송금액", type: "money", required: true },
        { key: "bankInfo", label: "잘못 송금한 계좌", type: "text", required: true, placeholder: "○○은행 000-0000-0000 (예금주: 수신인)", full: true },
        { key: "deadline", label: "반환 요청 기한", type: "date", required: true },
        { key: "myAccount", label: "반환받을 계좌", type: "text", required: false, placeholder: "○○은행 000-0000-0000 (예금주: 홍길동)", full: true },
        { key: "extra", label: "경위 보충", type: "textarea", required: false, placeholder: "은행을 통한 반환 요청 내역, 상대방과의 통화 내용 등이 있으면 적어 주세요.", full: true }
      ],
      build: function (d) {
        var ps = [];
        ps.push("1. 귀하의 안녕을 기원합니다.");
        ps.push("2. 발신인은 " + fmtDate(d.transferDate) + " 착오로 인하여 수신인 명의의 계좌(" + d.bankInfo + ")로 " + fmtMoney(d.amount) + "을 잘못 송금하였습니다." + (d.extra ? " " + d.extra : ""));
        ps.push("3. 수신인이 수령한 위 금원은 법률상 원인 없이 취득한 부당이득으로서, 민법 제741조에 따라 수신인은 이를 발신인에게 반환할 의무가 있습니다. 또한 판례는 착오로 송금된 돈임을 알면서 이를 임의로 소비하는 행위를 횡령죄로 처벌하고 있습니다.");
        var p4 = "4. 이에 발신인은 수신인에게 " + fmtDate(d.deadline) + "까지 위 " + fmtMoney(d.amount) + "을 반환하여 줄 것을 청구합니다.";
        if (d.myAccount) p4 += "\n※ 반환 계좌: " + d.myAccount;
        ps.push(p4);
        ps.push("5. 만일 위 기한까지 반환되지 아니할 경우, 발신인은 예금보험공사 착오송금 반환지원제도 이용, 부당이득반환 청구 소송 및 횡령죄 고소 등 법적 절차를 진행할 예정임을 알려드립니다.");
        return ps;
      }
    }
  };

  /* ---------- 공통(발신인/수신인) 필드 ---------- */
  var SENDER_FIELDS = [
    { key: "senderName", label: "이름", type: "text", required: true, placeholder: "홍길동" },
    { key: "senderPhone", label: "연락처", type: "text", required: false, placeholder: "010-0000-0000" },
    { key: "senderAddr", label: "주소", type: "text", required: true, placeholder: "서울특별시 ○○구 ○○로 12, 101동 1001호", full: true }
  ];

  var RECEIVER_FIELDS = [
    { key: "receiverName", label: "이름(상호)", type: "text", required: true, placeholder: "김철수 / 주식회사 ○○" },
    { key: "receiverPhone", label: "연락처", type: "text", required: false, placeholder: "아는 경우에만" },
    { key: "receiverAddr", label: "주소", type: "text", required: true, placeholder: "수신인의 주소 (내용증명은 주소로 발송됩니다)", full: true }
  ];

  /* ---------- 문서 종류 레지스트리 ---------- */
  // 내용증명(naeyong)은 사유(reasons) 12종을 가진다.
  // 신규 문서(차용증·합의서·위임장·사직서)는 layout과 함께 여기에 추가한다.
  var DOC_TYPES = {
    naeyong: {
      label: "내용증명",
      cat: "증명",
      sub: "보낸 사실을 우체국이 공적으로 증명",
      layout: "naeyong",
      reasons: NAEYONG_REASONS
    },

    // 차용증 — 금전소비대차(돈을 빌려주고 빌리는) 증서
    chayong: {
      label: "차용증",
      cat: "금전",
      sub: "돈을 빌려주거나 갚기로 약속할 때",
      layout: "agreement",
      docTitle: "차 용 증",
      preface: "아래 당사자는 다음과 같이 금전소비대차계약을 체결하고, 그 증거로 본 차용증을 작성한다.",
      parties: [
        {
          key: "creditor", roleLabel: "채권자", navLabel: "채권자(빌려주는 분)",
          role: "채권자(빌려주는 분) 정보",
          desc: "돈을 빌려주는 분, 즉 변제받을 권리가 있는 분입니다.",
          nameKey: "creditorName", addrKey: "creditorAddr", phoneKey: "creditorPhone",
          fields: [
            { key: "creditorName", label: "이름", type: "text", required: true, placeholder: "홍길동" },
            { key: "creditorPhone", label: "연락처", type: "text", required: false, placeholder: "010-0000-0000" },
            { key: "creditorAddr", label: "주소", type: "text", required: true, placeholder: "서울특별시 ○○구 ○○로 12", full: true }
          ]
        },
        {
          key: "debtor", roleLabel: "채무자", navLabel: "채무자(빌리는 분)",
          role: "채무자(빌리는 분) 정보",
          desc: "돈을 빌리는 분, 즉 변제할 의무가 있는 분입니다.",
          nameKey: "debtorName", addrKey: "debtorAddr", phoneKey: "debtorPhone",
          fields: [
            { key: "debtorName", label: "이름", type: "text", required: true, placeholder: "김철수" },
            { key: "debtorPhone", label: "연락처", type: "text", required: false, placeholder: "010-0000-0000" },
            { key: "debtorAddr", label: "주소", type: "text", required: true, placeholder: "서울특별시 ○○구 ○○로 34", full: true }
          ]
        }
      ],
      fields: [
        { key: "principal", label: "대여 원금", type: "money", required: true, placeholder: "5000000" },
        { key: "lendDate", label: "빌려준 날(대여일)", type: "date", required: true },
        { key: "dueDate", label: "갚기로 한 날(변제기)", type: "date", required: true },
        { key: "interestRate", label: "이자율 (연 %)", type: "text", required: false, placeholder: "예: 5", hint: "이자제한법상 최고이자율은 연 20%입니다. 약정이 없으면 비워 두세요." },
        { key: "repayMethod", label: "변제 방법", type: "select", required: false, options: ["변제기에 일시 상환", "매월 분할 상환", "기타(특약에 기재)"] },
        { key: "repayAccount", label: "입금받을 계좌 (채권자)", type: "text", required: false, placeholder: "○○은행 000-0000-0000 (예금주: 홍길동)", full: true },
        { key: "special", label: "특약 사항", type: "textarea", required: false, placeholder: "분할 상환 일정, 연대보증인, 공정증서 작성 합의 등 추가로 정할 내용을 적어 주세요.", full: true }
      ],
      guide: [
        "<b>2부를 출력</b>해 채권자·채무자가 각각 서명·날인(가급적 인감도장)하고 <b>1부씩 보관</b>하세요. 도장이 없으면 자필 서명과 지장도 가능합니다.",
        "금액이 크다면 <b>공증사무소에서 공정증서(금전소비대차계약 공정증서)</b>로 작성하면, 채무자가 갚지 않을 때 소송 없이 바로 강제집행을 할 수 있습니다.",
        "송금 영수증·이체 내역 등 <b>실제로 돈이 오간 증거</b>를 함께 보관하면 분쟁 시 큰 도움이 됩니다."
      ],
      build: function (d) {
        var arts = [];
        arts.push({ title: "대여금", body: "채권자는 " + fmtDate(d.lendDate) + " 채무자에게 " + fmtMoney(d.principal) + "을 대여하였고, 채무자는 위 금액을 차용하였음을 확인한다." });
        var repay = "채무자는 위 차용금을 " + fmtDate(d.dueDate) + "까지 채권자에게 변제한다.";
        if (d.repayMethod) repay += " 변제 방법은 「" + d.repayMethod + "」으로 한다.";
        if (d.repayAccount) repay += "\n※ 입금 계좌: " + d.repayAccount;
        arts.push({ title: "변제기 및 변제 방법", body: repay });
        if (d.interestRate) arts.push({ title: "이자", body: "이 차용금에 대한 이자는 연 " + d.interestRate + "%로 하며, 채무자는 원금과 함께 이를 지급한다. (이자제한법상 최고이자율 연 20% 이내)" });
        arts.push({ title: "지연손해금", body: "채무자가 변제기까지 차용금을 변제하지 아니한 경우, 변제기 다음 날부터 다 갚는 날까지 미상환 원금에 대하여 연 12%의 비율로 계산한 지연손해금을 가산하여 지급한다." });
        if (d.special) arts.push({ title: "특약", body: d.special });
        arts.push({ title: "기한이익의 상실", body: "채무자가 분할 상환을 1회라도 지체하거나 다른 채권자로부터 강제집행·가압류를 받는 등 신용을 잃은 경우, 채무자는 기한의 이익을 상실하고 채권자의 청구에 따라 잔여 채무 전액을 즉시 변제한다." });
        return arts;
      }
    },

    // 지불각서 — 이미 발생한 채무의 변제 약속(채무자 단독 서명)
    jibul: {
      label: "지불각서",
      cat: "금전",
      sub: "갚아야 할 돈의 지급을 약속할 때",
      layout: "simple",
      docTitle: "지 불 각 서",
      parties: [
        {
          key: "debtor", roleLabel: "채무자", navLabel: "작성자(채무자)",
          role: "작성자(채무자) 정보",
          desc: "돈을 갚을 의무가 있는 분, 즉 본 각서를 작성·서명하는 분입니다.",
          nameKey: "jbDebtorName", addrKey: "jbDebtorAddr", phoneKey: "jbDebtorPhone",
          fields: [
            { key: "jbDebtorName", label: "이름", type: "text", required: true, placeholder: "김철수" },
            { key: "jbDebtorPhone", label: "연락처", type: "text", required: false, placeholder: "010-0000-0000" },
            { key: "jbDebtorAddr", label: "주소", type: "text", required: true, placeholder: "서울특별시 ○○구 ○○로 34", full: true }
          ]
        }
      ],
      fields: [
        { key: "jbCreditor", label: "채권자(받는 분) 이름", type: "text", required: true, placeholder: "홍길동" },
        { key: "jbAmount", label: "지급할 금액", type: "money", required: true, placeholder: "3000000" },
        { key: "jbReason", label: "채무 발생 사유", type: "text", required: false, placeholder: "예: 2026년 3월 빌린 대여금, 물품대금 등", full: true },
        { key: "jbDueDate", label: "지급 기한", type: "date", required: true },
        { key: "jbAccount", label: "입금 계좌 (채권자)", type: "text", required: false, placeholder: "○○은행 000-0000-0000 (예금주: 홍길동)", full: true },
        { key: "jbSpecial", label: "특약 사항", type: "textarea", required: false, placeholder: "분할 지급 일정, 지연 시 이자 등을 적어 주세요.", full: true }
      ],
      guide: [
        "작성한 지불각서는 <b>채권자에게 교부</b>하고, 채무자도 사본을 보관하세요.",
        "금액이 크다면 <b>공증</b>을 받아 두면 미지급 시 소송 없이 강제집행이 가능합니다.",
        "지급이 이루어지면 <b>영수증이나 '완제(完濟) 확인서'</b>를 받아 분쟁을 예방하세요."
      ],
      build: function (d) {
        var ps = [];
        ps.push("채권자 " + d.jbCreditor + " 귀하");
        ps.push("본인(채무자)은 귀하에게 " + (d.jbReason ? d.jbReason + " 관련하여 " : "") + fmtMoney(d.jbAmount) + "의 채무가 있음을 확인합니다.");
        var pay = "본인은 위 채무금 " + fmtMoney(d.jbAmount) + "을 " + fmtDate(d.jbDueDate) + "까지 채권자에게 틀림없이 지급할 것을 확약합니다.";
        if (d.jbAccount) pay += "\n※ 입금 계좌: " + d.jbAccount;
        ps.push(pay);
        if (d.jbSpecial) ps.push(d.jbSpecial);
        ps.push("만일 위 기한까지 지급하지 못할 경우, 본인은 이로 인한 모든 민·형사상 책임을 부담할 것을 각서합니다.");
        return ps;
      }
    },

    // 합의서 — 분쟁 종결 합의(갑·을 양 당사자 서명)
    hapui: {
      label: "합의서",
      cat: "분쟁",
      sub: "분쟁을 원만히 마무리할 때",
      layout: "agreement",
      docTitle: "합 의 서",
      preface: "아래 당사자(갑, 을)는 아래 사건에 관하여 다음과 같이 원만히 합의한다.",
      parties: [
        {
          key: "gap", roleLabel: "갑", navLabel: "갑(당사자 1)",
          role: "갑(당사자 1) 정보",
          desc: "합의 당사자 한쪽입니다. 보통 합의금을 지급하는 쪽을 갑으로 적습니다.",
          nameKey: "gapName", addrKey: "gapAddr", phoneKey: "gapPhone",
          fields: [
            { key: "gapName", label: "이름", type: "text", required: true, placeholder: "홍길동" },
            { key: "gapPhone", label: "연락처", type: "text", required: false, placeholder: "010-0000-0000" },
            { key: "gapAddr", label: "주소", type: "text", required: true, placeholder: "서울특별시 ○○구 ○○로 12", full: true }
          ]
        },
        {
          key: "eul", roleLabel: "을", navLabel: "을(당사자 2)",
          role: "을(당사자 2) 정보",
          desc: "합의 당사자 다른 한쪽입니다. 보통 합의금을 받는 쪽을 을로 적습니다.",
          nameKey: "eulName", addrKey: "eulAddr", phoneKey: "eulPhone",
          fields: [
            { key: "eulName", label: "이름", type: "text", required: true, placeholder: "김철수" },
            { key: "eulPhone", label: "연락처", type: "text", required: false, placeholder: "010-0000-0000" },
            { key: "eulAddr", label: "주소", type: "text", required: true, placeholder: "서울특별시 ○○구 ○○로 34", full: true }
          ]
        }
      ],
      fields: [
        { key: "hpCase", label: "사건 경위(합의 대상)", type: "textarea", required: true, placeholder: "예) 2026년 5월 1일 ○○ 앞에서 발생한 교통사고 / 금전 거래 분쟁 등 합의 대상을 적어 주세요.", full: true },
        { key: "hpAmount", label: "합의금", type: "money", required: false, hint: "합의금이 없으면 비워 두세요." },
        { key: "hpPayDate", label: "합의금 지급 기한", type: "date", required: false },
        { key: "hpAccount", label: "입금 계좌(받는 쪽)", type: "text", required: false, placeholder: "○○은행 000-0000-0000 (예금주: 김철수)", full: true },
        { key: "hpSpecial", label: "특약 사항", type: "textarea", required: false, placeholder: "이행 방법, 추가 조건 등을 적어 주세요.", full: true }
      ],
      guide: [
        "<b>2부를 출력</b>해 갑·을이 각각 서명·날인하고 1부씩 보관하세요.",
        "<b>부제소 합의</b>가 포함되어 있어, 합의 후에는 같은 사건으로 다시 청구·고소하기 어렵습니다. 내용을 충분히 확인하고 서명하세요.",
        "합의금은 <b>지급이 확인된 뒤</b> 처리하고, 지급·수령 사실을 증빙으로 남기세요."
      ],
      build: function (d) {
        var arts = [];
        arts.push({ title: "합의의 대상", body: d.hpCase });
        if (d.hpAmount) {
          var pay = "갑은 을에게 위 사건에 관한 합의금으로 " + fmtMoney(d.hpAmount) + "을 " + (d.hpPayDate ? fmtDate(d.hpPayDate) + "까지 " : "") + "지급한다.";
          if (d.hpAccount) pay += "\n※ 입금 계좌: " + d.hpAccount;
          arts.push({ title: "합의금", body: pay });
        }
        arts.push({ title: "부제소 합의", body: "갑과 을은 본 합의로써 위 사건에 관한 모든 분쟁이 종결되었음을 확인하고, 향후 위 사건과 관련하여 민사상·형사상 일체의 이의나 청구(고소·고발 포함)를 제기하지 아니한다." });
        if (d.hpSpecial) arts.push({ title: "특약", body: d.hpSpecial });
        arts.push({ title: "비밀유지", body: "갑과 을은 본 합의의 내용을 정당한 사유 없이 제3자에게 누설하지 아니한다." });
        return arts;
      }
    },

    // 위임장 — 부동산·관공서·계약 등 대리 권한 위임
    wuiim: {
      label: "위임장",
      cat: "위임",
      sub: "일을 대신 맡길 때",
      layout: "delegation",
      docTitle: "위 임 장",
      periodKey: "wiPeriod",
      parties: [
        {
          key: "delegator", roleLabel: "위임인", navLabel: "위임인(맡기는 분)",
          role: "위임인(맡기는 분) 정보",
          desc: "권한을 맡기는 본인입니다. 위임장에 서명·날인하는 분입니다.",
          nameKey: "wiDelegatorName", addrKey: "wiDelegatorAddr", phoneKey: "wiDelegatorPhone",
          fields: [
            { key: "wiDelegatorName", label: "이름", type: "text", required: true, placeholder: "홍길동" },
            { key: "wiDelegatorPhone", label: "연락처", type: "text", required: false, placeholder: "010-0000-0000" },
            { key: "wiDelegatorAddr", label: "주소", type: "text", required: true, placeholder: "서울특별시 ○○구 ○○로 12", full: true }
          ]
        },
        {
          key: "delegatee", roleLabel: "수임인", navLabel: "수임인(맡는 분)",
          role: "수임인(맡는 분) 정보",
          desc: "권한을 위임받아 대신 처리하는 대리인입니다.",
          nameKey: "wiDelegateeName", addrKey: "wiDelegateeAddr", phoneKey: "wiDelegateePhone",
          fields: [
            { key: "wiDelegateeName", label: "이름", type: "text", required: true, placeholder: "김철수" },
            { key: "wiDelegateePhone", label: "연락처", type: "text", required: false, placeholder: "010-0000-0000" },
            { key: "wiDelegateeAddr", label: "주소", type: "text", required: true, placeholder: "서울특별시 ○○구 ○○로 34", full: true }
          ]
        }
      ],
      fields: [
        { key: "wiMatters", label: "위임 사항", type: "textarea", required: true, placeholder: "위임할 사항을 한 줄에 하나씩 적어 주세요.\n예)\n○○ 부동산(서울 ○○구 ○○로 12)의 매매계약 체결에 관한 일체의 권한\n위 부동산의 소유권 이전 등기 신청에 관한 권한", full: true },
        { key: "wiPeriod", label: "위임 기간", type: "text", required: false, placeholder: "예: 2026년 6월 27일 ~ 2026년 12월 31일 (없으면 비워 두세요)", full: true }
      ],
      guide: [
        "위임장에는 위임인의 <b>인감도장을 날인</b>하고, 관공서·금융기관 제출 시 <b>인감증명서</b>를 함께 첨부하는 경우가 많습니다.",
        "위임 사항은 <b>구체적으로</b> 적으세요. '일체의 권한'처럼 막연하면 기관에서 보완을 요구할 수 있습니다.",
        "대리인(수임인)은 위임장 원본과 신분증을 지참해야 합니다."
      ],
      build: function (d) {
        // 위임 사항을 줄 단위로 분리 (빈 줄 제외)
        return d.wiMatters.split("\n").map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 0; });
      }
    },

    // 사직서 — 퇴직 의사 통지(작성자 단독 서명)
    sajik: {
      label: "사직서",
      cat: "직장",
      sub: "퇴사 의사를 밝힐 때",
      layout: "simple",
      docTitle: "사 직 서",
      parties: [
        {
          key: "author", roleLabel: "성명", navLabel: "작성자(본인)",
          role: "작성자(본인) 정보",
          desc: "사직하는 본인입니다. 사직서에 서명하는 분입니다.",
          nameKey: "sjName", addrKey: "sjAddr",
          fields: [
            { key: "sjName", label: "이름", type: "text", required: true, placeholder: "홍길동" },
            { key: "sjAddr", label: "주소", type: "text", required: false, placeholder: "서울특별시 ○○구 ○○로 12", full: true }
          ]
        }
      ],
      fields: [
        { key: "sjCompany", label: "회사(사업장)명", type: "text", required: true, placeholder: "주식회사 ○○", full: true },
        { key: "sjDept", label: "소속 부서", type: "text", required: false, placeholder: "예: 영업팀" },
        { key: "sjPosition", label: "직위", type: "text", required: false, placeholder: "예: 대리" },
        { key: "sjResignDate", label: "사직 예정일", type: "date", required: true },
        { key: "sjReason", label: "사직 사유", type: "select", required: true, options: ["개인 사정", "이직", "건강상의 이유", "기타"] },
        { key: "sjReasonDetail", label: "사유 보충(선택)", type: "text", required: false, placeholder: "구체적인 사유를 적고 싶으면 적어 주세요.", full: true },
        { key: "sjHandover", label: "인수인계 계획", type: "textarea", required: false, placeholder: "담당 업무 인수인계 일정·내용을 적으면 됩니다.", full: true }
      ],
      guide: [
        "사직서를 제출해도, 회사가 수리하지 않으면 민법 제660조에 따라 <b>통고 후 일정 기간(통상 1개월)</b>이 지나야 퇴직 효력이 생기는 경우가 있습니다.",
        "제출 사실을 남기려면 <b>이메일·내용증명 등 기록이 남는 방법</b>으로 제출하고 사본을 보관하세요.",
        "인수인계를 성실히 마무리하면 분쟁(손해배상 주장 등)을 예방할 수 있습니다."
      ],
      build: function (d) {
        var ps = [];
        var soksok = [];
        if (d.sjDept) soksok.push("소속: " + d.sjDept);
        if (d.sjPosition) soksok.push("직위: " + d.sjPosition);
        ps.push("수신: " + d.sjCompany + " 대표이사 귀하");
        if (soksok.length) ps.push(soksok.join("  /  "));
        var reason = d.sjReason + (d.sjReasonDetail ? " (" + d.sjReasonDetail + ")" : "");
        ps.push("본인은 " + reason + "(으)로 인하여 " + fmtDate(d.sjResignDate) + "자로 사직하고자 본 사직서를 제출합니다.");
        if (d.sjHandover) ps.push("인수인계: " + d.sjHandover);
        return ps;
      }
    },

    // 표준근로계약서 — 사용자·근로자 근로조건 명시
    geunro: {
      label: "근로계약서",
      cat: "직장",
      sub: "근로조건을 서면으로 정할 때",
      layout: "agreement",
      docTitle: "표준근로계약서",
      preface: "아래 사용자(이하 '갑')와 근로자(이하 '을')는 다음과 같이 근로계약을 체결한다.",
      parties: [
        {
          key: "employer", roleLabel: "사용자(갑)", navLabel: "사용자",
          role: "사용자(갑) 정보",
          desc: "근로자를 고용하는 사업주(회사)입니다.",
          nameKey: "grEmployerName", addrKey: "grEmployerAddr", phoneKey: "grEmployerPhone",
          fields: [
            { key: "grEmployerName", label: "사업체명(대표자)", type: "text", required: true, placeholder: "주식회사 ○○ (대표 홍길동)", full: true },
            { key: "grEmployerPhone", label: "연락처", type: "text", required: false, placeholder: "02-0000-0000" },
            { key: "grEmployerAddr", label: "사업장 주소", type: "text", required: true, placeholder: "서울특별시 ○○구 ○○로 12", full: true }
          ]
        },
        {
          key: "employee", roleLabel: "근로자(을)", navLabel: "근로자",
          role: "근로자(을) 정보",
          desc: "근로를 제공하는 분입니다.",
          nameKey: "grEmployeeName", addrKey: "grEmployeeAddr", phoneKey: "grEmployeePhone",
          fields: [
            { key: "grEmployeeName", label: "이름", type: "text", required: true, placeholder: "김철수" },
            { key: "grEmployeePhone", label: "연락처", type: "text", required: false, placeholder: "010-0000-0000" },
            { key: "grEmployeeAddr", label: "주소", type: "text", required: true, placeholder: "서울특별시 ○○구 ○○로 34", full: true }
          ]
        }
      ],
      fields: [
        { key: "grStart", label: "근로 시작일", type: "date", required: true },
        { key: "grTerm", label: "계약 기간", type: "select", required: true, options: ["기간의 정함이 없음(정규직)", "기간의 정함이 있음(계약직)"] },
        { key: "grEnd", label: "계약 종료일", type: "date", required: false, hint: "계약직인 경우에만 입력하세요." },
        { key: "grWorkplace", label: "근무 장소", type: "text", required: true, placeholder: "예: 본사 사무실", full: true },
        { key: "grJob", label: "업무 내용", type: "text", required: true, placeholder: "예: 영업 및 고객 관리", full: true },
        { key: "grHours", label: "근로시간", type: "text", required: true, placeholder: "예: 09:00 ~ 18:00 (휴게 12:00~13:00)", full: true },
        { key: "grDays", label: "근무일 / 휴일", type: "text", required: true, placeholder: "예: 주 5일(월~금) 근무, 주휴일 일요일", full: true },
        { key: "grWage", label: "임금(월급 또는 시급)", type: "money", required: true, placeholder: "2500000" },
        { key: "grPayDay", label: "임금 지급일", type: "text", required: true, placeholder: "예: 매월 25일" }
      ],
      guide: [
        "근로기준법 제17조에 따라 <b>사용자는 근로조건을 서면으로 명시하고 근로자에게 교부</b>해야 합니다. 2부를 작성해 사용자·근로자가 1부씩 보관하세요.",
        "임금은 <b>최저임금 이상</b>이어야 하며, 4대 보험 가입·연차휴가 등은 법정 기준에 따릅니다.",
        "기간제·단시간 근로라면 추가로 명시할 사항(근로일별 근로시간 등)이 있을 수 있습니다."
      ],
      build: function (d) {
        var arts = [];
        var term = d.grTerm.indexOf("없음") !== -1
          ? "근로개시일은 " + fmtDate(d.grStart) + "이며, 계약기간은 기간의 정함이 없는 것으로 한다."
          : "근로계약기간은 " + fmtDate(d.grStart) + "부터 " + (d.grEnd ? fmtDate(d.grEnd) : "(종료일 별도 합의)") + "까지로 한다.";
        arts.push({ title: "근로계약기간", body: term });
        arts.push({ title: "근무 장소", body: d.grWorkplace });
        arts.push({ title: "업무 내용", body: d.grJob });
        arts.push({ title: "근로시간 및 휴게", body: "근로시간은 " + d.grHours + "로 한다." });
        arts.push({ title: "근무일 및 휴일", body: d.grDays + ". 유급 주휴일을 부여한다." });
        arts.push({ title: "임금", body: "임금은 " + fmtMoney(d.grWage) + "으로 하고, " + d.grPayDay + "에 근로자가 지정한 계좌로 지급한다. 임금은 최저임금 이상으로 한다." });
        arts.push({ title: "연차유급휴가", body: "연차유급휴가는 근로기준법이 정하는 바에 따라 부여한다." });
        arts.push({ title: "사회보험 및 근로계약서 교부", body: "갑은 고용·산재·국민연금·건강보험을 법령에 따라 적용하고, 근로기준법 제17조에 따라 본 계약서를 작성하여 을에게 교부한다." });
        return arts;
      }
    }
  };

  /* ---------- 단계 흐름 정의 (layout별) ---------- */
  // 각 흐름은 단계 id 배열. render()가 id로 분기한다.
  var FLOWS = {
    naeyong: [
      { id: "reason", label: "사유 선택" },
      { id: "sender", label: "보내는 분" },
      { id: "receiver", label: "받는 분" },
      { id: "detail", label: "세부 내용" },
      { id: "preview", label: "미리보기" }
    ]
    // agreement / delegation / simple 흐름은 신규 문서 추가 시 정의
  };

  /* ---------- 상태 ---------- */
  var state = {
    docKey: null,  // 문서 종류 (null이면 '어떤 문서?' 선택 화면)
    caseKey: null, // 내용증명 사유 (naeyong 전용)
    step: 0,
    data: {}
  };

  /* ---------- 현재 문서/흐름/템플릿 해석 ---------- */
  function currentDoc() { return DOC_TYPES[state.docKey]; }
  function currentFlow() {
    var doc = currentDoc();
    if (doc.layout === "naeyong") return FLOWS.naeyong;
    // 그 외 layout: 당사자 단계(parties) + 세부 + 미리보기 를 동적 구성
    var flow = doc.parties.map(function (p) {
      return { id: "party:" + p.key, label: p.navLabel || p.roleLabel };
    });
    flow.push({ id: "detail", label: "세부 내용" });
    flow.push({ id: "preview", label: "미리보기" });
    return flow;
  }
  function currentReason() { return currentDoc().reasons[state.caseKey]; }
  // 본문 생성·제목의 출처: 내용증명은 사유, 그 외 문서는 문서 정의 자체
  function activeTemplate() {
    var doc = currentDoc();
    return doc.layout === "naeyong" ? currentReason() : doc;
  }

  var $panel = document.getElementById("wizardPanel");
  var $progress = document.getElementById("progress");
  var $toast = document.getElementById("toast");

  /* ---------- 진행 표시 렌더 ---------- */
  function renderProgress() {
    if (!state.docKey) { $progress.innerHTML = ""; return; }
    var flow = currentFlow();
    var html = "";
    for (var i = 0; i < flow.length; i++) {
      var cls = i < state.step ? "done" : i === state.step ? "active" : "";
      html += '<div class="p-step ' + cls + '">' +
        '<span class="p-dot">' + (i < state.step ? "✓" : i + 1) + "</span>" +
        '<span class="p-label">' + flow[i].label + "</span></div>";
      if (i < flow.length - 1) html += '<div class="p-bar"></div>';
    }
    $progress.innerHTML = html;
  }

  /* ---------- 필드 렌더 ---------- */
  function renderField(f) {
    var val = state.data[f.key] != null ? state.data[f.key] : "";
    var reqMark = f.required
      ? '<span class="req">*</span>'
      : '<span class="opt">(선택)</span>';
    var html = '<div class="field' + (f.full ? " full" : "") + '">';
    html += "<label for=\"f_" + f.key + '">' + esc(f.label) + reqMark + "</label>";

    if (f.type === "textarea") {
      html += '<textarea id="f_' + f.key + '" data-key="' + f.key + '" placeholder="' + esc(f.placeholder || "") + '">' + esc(val) + "</textarea>";
    } else if (f.type === "select") {
      html += '<select id="f_' + f.key + '" data-key="' + f.key + '">';
      html += '<option value="">선택해 주세요</option>';
      f.options.forEach(function (o) {
        html += '<option value="' + esc(o) + '"' + (val === o ? " selected" : "") + ">" + esc(o) + "</option>";
      });
      html += "</select>";
    } else if (f.type === "money") {
      html += '<input type="text" inputmode="numeric" id="f_' + f.key + '" data-key="' + f.key + '" data-money="1" placeholder="' + esc(f.placeholder || "숫자만 입력") + '" value="' + (val ? comma(val) : "") + '">';
      html += '<div class="money-korean" id="k_' + f.key + '">' + (val ? "금 " + moneyToKorean(val) + " 원" : "") + "</div>";
    } else if (f.type === "date") {
      html += '<input type="date" id="f_' + f.key + '" data-key="' + f.key + '" value="' + esc(val) + '">';
    } else {
      html += '<input type="text" id="f_' + f.key + '" data-key="' + f.key + '" placeholder="' + esc(f.placeholder || "") + '" value="' + esc(val) + '">';
    }

    if (f.hint) html += '<div class="hint">' + esc(f.hint) + "</div>";
    html += '<div class="error-msg">필수 입력 항목입니다.</div>';
    html += "</div>";
    return html;
  }

  function bindFieldEvents() {
    $panel.querySelectorAll("[data-key]").forEach(function (el) {
      el.addEventListener("input", function () {
        var key = el.getAttribute("data-key");
        if (el.getAttribute("data-money")) {
          var raw = el.value.replace(/[^0-9]/g, "");
          state.data[key] = raw;
          el.value = raw ? comma(raw) : "";
          var kEl = document.getElementById("k_" + key);
          if (kEl) kEl.textContent = raw ? "금 " + moneyToKorean(raw) + " 원" : "";
        } else {
          state.data[key] = el.value;
        }
        el.classList.remove("error");
      });
      el.addEventListener("change", function () {
        state.data[el.getAttribute("data-key")] = el.getAttribute("data-money")
          ? el.value.replace(/[^0-9]/g, "")
          : el.value;
      });
    });
  }

  /* ---------- 검증 ---------- */
  function validate(fields) {
    var ok = true;
    fields.forEach(function (f) {
      if (!f.required) return;
      var v = (state.data[f.key] || "").trim();
      var el = document.getElementById("f_" + f.key);
      if (!v) {
        ok = false;
        if (el) el.classList.add("error");
      }
    });
    if (!ok) {
      var firstErr = $panel.querySelector(".error");
      if (firstErr) firstErr.focus();
    }
    return ok;
  }

  /* ---------- 단계 렌더 ---------- */
  function render() {
    renderProgress();
    window.scrollTo({ top: 0 });
    // 문서 종류가 선택되지 않았으면 '어떤 문서?' 선택 화면을 먼저 보여준다.
    if (!state.docKey) return renderDocTypePicker();
    var stepId = currentFlow()[state.step].id;
    if (stepId.indexOf("party:") === 0) return renderStepGenericParty(stepId.slice(6));
    switch (stepId) {
      case "reason": return renderStepReason();
      case "sender": return renderStepParty("보내는 분(발신인) 정보", "작성하시는 분의 정보입니다. 문서 상단과 서명란에 들어갑니다.", SENDER_FIELDS);
      case "receiver": return renderStepParty("받는 분(수신인) 정보", "내용증명을 받을 상대방의 정보입니다. 주소가 정확해야 우편이 도달합니다.", RECEIVER_FIELDS);
      case "detail": return renderStepDetail();
      case "preview": return renderStepPreview();
    }
  }

  // 0단계: 어떤 문서를 작성할지 선택 (write.html 직접 진입 시)
  function renderDocTypePicker() {
    var html = "<h2>어떤 문서를 작성하시나요?</h2>";
    html += '<p class="panel-desc">필요한 문서를 선택하면 그에 맞는 질문으로 작성을 도와드립니다.</p>';
    html += '<div class="case-select">';
    Object.keys(DOC_TYPES).forEach(function (key) {
      var d = DOC_TYPES[key];
      html += '<button class="case-option" data-doc="' + key + '">' +
        '<span class="cat">' + (d.cat || "문서") + "</span>" +
        "<span>" + d.label + "<small>" + (d.sub || "") + "</small></span></button>";
    });
    html += "</div>";
    $panel.innerHTML = html;
    $panel.querySelectorAll(".case-option").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.docKey = btn.getAttribute("data-doc");
        state.caseKey = null;
        state.step = 0;
        state.data = {};
        render();
      });
    });
  }

  function navButtons(opts) {
    var html = '<div class="wizard-nav">';
    html += opts.back
      ? '<button class="btn btn-ghost" id="btnBack">← 이전</button>'
      : "<span></span>";
    html += '<span class="spacer"></span>';
    if (opts.next) html += '<button class="btn btn-primary" id="btnNext">' + opts.next + "</button>";
    html += "</div>";
    return html;
  }

  function bindNav(onNext) {
    var back = document.getElementById("btnBack");
    var next = document.getElementById("btnNext");
    if (back) back.addEventListener("click", function () {
      // 첫 단계에서 '이전'을 누르면 문서 종류 선택 화면으로 돌아간다.
      if (state.step === 0) { state.docKey = null; state.caseKey = null; }
      else { state.step--; }
      render();
    });
    if (next) next.addEventListener("click", onNext);
  }

  // reason 단계: 내용증명 사유 선택
  function renderStepReason() {
    var reasons = currentDoc().reasons;
    var html = "<h2>어떤 일로 내용증명을 보내시나요?</h2>";
    html += '<p class="panel-desc">상황에 맞는 사유를 선택하면 그에 맞는 질문과 문구로 문서를 만들어 드립니다.</p>';
    html += '<div class="case-select">';
    Object.keys(reasons).forEach(function (key) {
      var t = reasons[key];
      html += '<button class="case-option' + (state.caseKey === key ? " selected" : "") + '" data-case="' + key + '">' +
        '<span class="cat">' + t.cat + "</span>" +
        "<span>" + t.label + "<small>" + t.sub + "</small></span></button>";
    });
    html += "</div>";
    html += navButtons({ back: true, next: "다음 →" });
    $panel.innerHTML = html;

    $panel.querySelectorAll(".case-option").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.caseKey = btn.getAttribute("data-case");
        $panel.querySelectorAll(".case-option").forEach(function (b) { b.classList.remove("selected"); });
        btn.classList.add("selected");
      });
    });

    bindNav(function () {
      if (!state.caseKey) {
        showToast("사유를 먼저 선택해 주세요");
        return;
      }
      state.step++;
      render();
    });
  }

  // 1·2단계: 발신인/수신인 (내용증명)
  function renderStepParty(title, desc, fields) {
    var html = "<h2>" + title + "</h2>";
    html += '<p class="panel-desc">' + desc + "</p>";
    html += '<div class="form-grid">';
    fields.forEach(function (f) { html += renderField(f); });
    html += "</div>";
    html += navButtons({ back: true, next: "다음 →" });
    $panel.innerHTML = html;
    bindFieldEvents();
    bindNav(function () {
      if (!validate(fields)) return;
      state.step++;
      render();
    });
  }

  // 신규 문서 당사자 단계 (채권자/채무자, 갑/을, 위임인/수임인 등)
  function renderStepGenericParty(partyKey) {
    var parties = currentDoc().parties;
    var party = parties.filter(function (p) { return p.key === partyKey; })[0];
    var html = "<h2>" + esc(party.role) + "</h2>";
    html += '<p class="panel-desc">' + esc(party.desc || "") + "</p>";
    html += '<div class="form-grid">';
    party.fields.forEach(function (f) { html += renderField(f); });
    html += "</div>";
    html += navButtons({ back: true, next: "다음 →" });
    $panel.innerHTML = html;
    bindFieldEvents();
    bindNav(function () {
      if (!validate(party.fields)) return;
      state.step++;
      render();
    });
  }

  // 3단계: 사유별 세부 내용
  function renderStepDetail() {
    var t = activeTemplate();
    var html = "<h2>" + t.label + " — 세부 내용</h2>";
    html += '<p class="panel-desc">아래 내용을 바탕으로 본문이 자동으로 작성됩니다. 날짜와 금액은 정확하게 입력해 주세요.</p>';
    html += '<div class="form-grid">';
    t.fields.forEach(function (f) { html += renderField(f); });
    html += "</div>";
    html += navButtons({ back: true, next: "문서 만들기 →" });
    $panel.innerHTML = html;
    bindFieldEvents();
    bindNav(function () {
      if (!validate(t.fields)) return;
      state.step++;
      render();
    });
  }

  /* ---------- 문서 생성 (layout별 분기) ---------- */
  function buildDocHtml() {
    switch (currentDoc().layout) {
      case "naeyong": return buildNaeyongHtml();
      case "agreement": return buildAgreementHtml();
      case "delegation": return buildDelegationHtml();
      case "simple": return buildSimpleHtml();
      default: return buildNaeyongHtml();
    }
  }

  function buildDocText() {
    switch (currentDoc().layout) {
      case "naeyong": return buildNaeyongText();
      case "agreement": return buildAgreementText();
      case "delegation": return buildDelegationText();
      case "simple": return buildSimpleText();
      default: return buildNaeyongText();
    }
  }

  /* 내용증명(naeyong) HTML 렌더 */
  function buildNaeyongHtml() {
    var t = activeTemplate();
    var d = state.data;
    var paragraphs = t.build(d);

    var html = '<div class="doc-title">내 용 증 명</div>';

    html += '<div class="doc-parties"><table>';
    html += "<tr><td class=\"role\" rowspan=\"" + (d.senderPhone ? 3 : 2) + '">발신인</td><td class="key">성  명</td><td>' + esc(d.senderName) + "</td></tr>";
    html += '<tr><td class="key">주  소</td><td>' + esc(d.senderAddr) + "</td></tr>";
    if (d.senderPhone) html += '<tr><td class="key">연락처</td><td>' + esc(d.senderPhone) + "</td></tr>";
    html += "<tr><td colspan=\"3\" style=\"height:8px\"></td></tr>";
    html += "<tr><td class=\"role\" rowspan=\"" + (d.receiverPhone ? 3 : 2) + '">수신인</td><td class="key">성  명</td><td>' + esc(d.receiverName) + "</td></tr>";
    html += '<tr><td class="key">주  소</td><td>' + esc(d.receiverAddr) + "</td></tr>";
    if (d.receiverPhone) html += '<tr><td class="key">연락처</td><td>' + esc(d.receiverPhone) + "</td></tr>";
    html += "</table></div>";

    html += '<div class="doc-subject">제 목 : ' + esc(t.subject) + "</div>";

    html += '<div class="doc-body">';
    paragraphs.forEach(function (p) {
      html += "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>";
    });
    html += "</div>";

    html += '<div class="doc-date">' + todayKorean() + "</div>";
    html += '<div class="doc-sign">발신인  ' + esc(d.senderName) + ' <span class="in">(인)</span></div>';
    return html;
  }

  /* 내용증명(naeyong) 텍스트 렌더 */
  function buildNaeyongText() {
    var t = activeTemplate();
    var d = state.data;
    var lines = [];
    lines.push("내 용 증 명");
    lines.push("");
    lines.push("발신인");
    lines.push("  성  명 : " + d.senderName);
    lines.push("  주  소 : " + d.senderAddr);
    if (d.senderPhone) lines.push("  연락처 : " + d.senderPhone);
    lines.push("");
    lines.push("수신인");
    lines.push("  성  명 : " + d.receiverName);
    lines.push("  주  소 : " + d.receiverAddr);
    if (d.receiverPhone) lines.push("  연락처 : " + d.receiverPhone);
    lines.push("");
    lines.push("제 목 : " + t.subject);
    lines.push("");
    t.build(d).forEach(function (p) {
      lines.push(p);
      lines.push("");
    });
    lines.push(todayKorean());
    lines.push("발신인  " + d.senderName + " (인)");
    return lines.join("\n");
  }

  /* 합의·계약형(agreement) HTML 렌더 — 차용증·합의서·각서·근로계약서 */
  function buildAgreementHtml() {
    var doc = currentDoc();
    var d = state.data;
    var articles = doc.build(d);

    var html = '<div class="doc-title">' + esc(doc.docTitle || doc.label) + "</div>";
    if (doc.preface) html += '<div class="doc-body"><p>' + esc(doc.preface) + "</p></div>";

    // 당사자 표
    html += '<div class="doc-parties"><table>';
    doc.parties.forEach(function (p) {
      var hasPhone = p.phoneKey && d[p.phoneKey];
      html += '<tr><td class="role" rowspan="' + (hasPhone ? 3 : 2) + '">' + esc(p.roleLabel) + '</td><td class="key">성  명</td><td>' + esc(d[p.nameKey]) + "</td></tr>";
      html += '<tr><td class="key">주  소</td><td>' + esc(d[p.addrKey]) + "</td></tr>";
      if (hasPhone) html += '<tr><td class="key">연락처</td><td>' + esc(d[p.phoneKey]) + "</td></tr>";
      html += '<tr><td colspan="3" style="height:8px"></td></tr>';
    });
    html += "</table></div>";

    // 조항 (제N조)
    html += '<div class="doc-body">';
    articles.forEach(function (a, i) {
      html += "<p><b>제" + (i + 1) + "조 (" + esc(a.title) + ")</b><br>" + esc(a.body).replace(/\n/g, "<br>") + "</p>";
    });
    html += "</div>";

    html += '<div class="doc-date">' + todayKorean() + "</div>";

    // 양 당사자 서명란
    doc.parties.forEach(function (p) {
      html += '<div class="doc-sign">' + esc(p.roleLabel) + "  " + esc(d[p.nameKey]) + ' <span class="in">(인)</span></div>';
    });
    return html;
  }

  /* 합의·계약형(agreement) 텍스트 렌더 */
  function buildAgreementText() {
    var doc = currentDoc();
    var d = state.data;
    var lines = [];
    lines.push(doc.docTitle || doc.label);
    lines.push("");
    if (doc.preface) { lines.push(doc.preface); lines.push(""); }
    doc.parties.forEach(function (p) {
      lines.push(p.roleLabel);
      lines.push("  성  명 : " + d[p.nameKey]);
      lines.push("  주  소 : " + d[p.addrKey]);
      if (p.phoneKey && d[p.phoneKey]) lines.push("  연락처 : " + d[p.phoneKey]);
      lines.push("");
    });
    doc.build(d).forEach(function (a, i) {
      lines.push("제" + (i + 1) + "조 (" + a.title + ")");
      lines.push(a.body);
      lines.push("");
    });
    lines.push(todayKorean());
    lines.push("");
    doc.parties.forEach(function (p) {
      lines.push(p.roleLabel + "  " + d[p.nameKey] + " (인)");
    });
    return lines.join("\n");
  }

  /* 위임장(delegation) HTML 렌더 — 위임인/수임인, 위임사항, 위임인 단독 서명 */
  function buildDelegationHtml() {
    var doc = currentDoc();
    var d = state.data;
    var items = doc.build(d); // 위임사항 문자열 배열

    var html = '<div class="doc-title">' + esc(doc.docTitle || doc.label) + "</div>";

    html += '<div class="doc-parties"><table>';
    doc.parties.forEach(function (p) {
      var hasPhone = p.phoneKey && d[p.phoneKey];
      html += '<tr><td class="role" rowspan="' + (hasPhone ? 3 : 2) + '">' + esc(p.roleLabel) + '</td><td class="key">성  명</td><td>' + esc(d[p.nameKey]) + "</td></tr>";
      html += '<tr><td class="key">주  소</td><td>' + esc(d[p.addrKey]) + "</td></tr>";
      if (hasPhone) html += '<tr><td class="key">연락처</td><td>' + esc(d[p.phoneKey]) + "</td></tr>";
      html += '<tr><td colspan="3" style="height:8px"></td></tr>';
    });
    html += "</table></div>";

    html += '<div class="doc-body">';
    html += "<p>위임인은 위 수임인을 대리인으로 정하고, 아래 사항에 관한 일체의 권한을 위임합니다.</p>";
    items.forEach(function (it, i) {
      html += "<p>" + (i + 1) + ". " + esc(it).replace(/\n/g, "<br>") + "</p>";
    });
    if (doc.periodKey && d[doc.periodKey]) html += "<p>※ 위임 기간: " + esc(d[doc.periodKey]) + "</p>";
    html += "<p>위 위임 내용이 사실임을 증명하기 위하여 본 위임장을 작성하여 교부합니다.</p>";
    html += "</div>";

    html += '<div class="doc-date">' + todayKorean() + "</div>";
    var delegator = doc.parties[0];
    html += '<div class="doc-sign">위임인  ' + esc(d[delegator.nameKey]) + ' <span class="in">(인)</span></div>';
    return html;
  }

  /* 위임장(delegation) 텍스트 렌더 */
  function buildDelegationText() {
    var doc = currentDoc();
    var d = state.data;
    var lines = [];
    lines.push(doc.docTitle || doc.label);
    lines.push("");
    doc.parties.forEach(function (p) {
      lines.push(p.roleLabel);
      lines.push("  성  명 : " + d[p.nameKey]);
      lines.push("  주  소 : " + d[p.addrKey]);
      if (p.phoneKey && d[p.phoneKey]) lines.push("  연락처 : " + d[p.phoneKey]);
      lines.push("");
    });
    lines.push("위임인은 위 수임인을 대리인으로 정하고, 아래 사항에 관한 일체의 권한을 위임합니다.");
    doc.build(d).forEach(function (it, i) { lines.push((i + 1) + ". " + it); });
    if (doc.periodKey && d[doc.periodKey]) lines.push("※ 위임 기간: " + d[doc.periodKey]);
    lines.push("");
    lines.push("위 위임 내용이 사실임을 증명하기 위하여 본 위임장을 작성하여 교부합니다.");
    lines.push("");
    lines.push(todayKorean());
    lines.push("위임인  " + d[doc.parties[0].nameKey] + " (인)");
    return lines.join("\n");
  }

  /* 단독형(simple) HTML 렌더 — 사직서·지불각서·각서 등 작성자 1인 서명 */
  function buildSimpleHtml() {
    var doc = currentDoc();
    var d = state.data;
    var paragraphs = doc.build(d);
    var author = doc.parties[0];

    var html = '<div class="doc-title">' + esc(doc.docTitle || doc.label) + "</div>";
    html += '<div class="doc-body">';
    paragraphs.forEach(function (p) {
      html += "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>";
    });
    html += "</div>";
    html += '<div class="doc-date">' + todayKorean() + "</div>";
    html += '<div class="doc-sign">' + esc(author.roleLabel) + "  " + esc(d[author.nameKey]) + ' <span class="in">(인)</span></div>';
    return html;
  }

  /* 단독형(simple) 텍스트 렌더 */
  function buildSimpleText() {
    var doc = currentDoc();
    var d = state.data;
    var lines = [];
    lines.push(doc.docTitle || doc.label);
    lines.push("");
    doc.build(d).forEach(function (p) { lines.push(p); lines.push(""); });
    lines.push(todayKorean());
    var author = doc.parties[0];
    lines.push(author.roleLabel + "  " + d[author.nameKey] + " (인)");
    return lines.join("\n");
  }

  // 문서 종류별 "다음 단계" 안내
  function previewGuideHtml() {
    var doc = currentDoc();
    if (doc.guide) {
      var items = doc.guide.map(function (g) { return "<li>" + g + "</li>"; }).join("");
      return '<div class="next-steps"><strong>다음 단계 — 이렇게 활용하세요</strong><ol>' + items + "</ol></div>";
    }
    // 내용증명 기본 안내 (우체국 발송)
    return '<div class="next-steps"><strong>다음 단계 — 이렇게 발송하세요</strong><ol>' +
      "<li><b>우체국 방문</b> — 같은 문서를 3부 출력해 가져가면 1부는 발송, 1부는 우체국 보관, 1부는 본인 보관용으로 처리됩니다.</li>" +
      "<li><b>인터넷우체국</b> — epost.go.kr에서 '전 문 복사' 버튼으로 복사한 내용을 붙여넣으면 방문 없이 발송됩니다.</li>" +
      "<li>발송 후 받는 <b>등기번호</b>로 배달 여부를 꼭 확인하고, 영수증과 등본은 보관하세요.</li>" +
      "</ol></div>";
  }

  // 4단계: 미리보기
  function renderStepPreview() {
    var isNaeyong = currentDoc().layout === "naeyong";
    var html = "<h2>완성된 " + esc(currentDoc().label) + "</h2>";
    html += '<p class="panel-desc">내용을 확인하고 PDF로 저장하세요. 수정이 필요하면 이전 단계로 돌아갈 수 있습니다.</p>';
    html += '<div class="preview-toolbar">' +
      '<button class="btn btn-primary" id="btnPdf">PDF로 저장 / 인쇄</button>' +
      '<button class="btn btn-ghost" id="btnCopy">' + (isNaeyong ? "전문 복사 (인터넷우체국용)" : "전문 복사") + "</button>" +
      '<button class="btn btn-ghost" id="btnTxt">텍스트 파일</button>' +
      "</div>";
    html += '<div class="doc-sheet" id="docSheet">' + buildDocHtml() + "</div>";
    html += previewGuideHtml();
    html += '<div class="disclaimer" style="margin-top:20px"><b class="d-label">안내</b><span>본 문서는 법률 자문이 아닌 <b>참고용 양식</b>입니다. 사안이 복잡하거나 금액이 크다면 변호사 등 전문가의 검토를 받으시길 권합니다.</span></div>';
    html += navButtons({ back: true, next: null });
    $panel.innerHTML = html;

    document.getElementById("btnPdf").addEventListener("click", function () {
      window.print();
    });

    document.getElementById("btnCopy").addEventListener("click", function () {
      var text = buildDocText();
      navigator.clipboard.writeText(text).then(function () {
        showToast("전문이 복사되었습니다. 인터넷우체국에 붙여넣으세요!");
      }).catch(function () {
        // 클립보드 API를 못 쓰는 환경에서는 임시 textarea 방식으로 대체
        var ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        showToast("전문이 복사되었습니다!");
      });
    });

    document.getElementById("btnTxt").addEventListener("click", function () {
      var blob = new Blob([buildDocText()], { type: "text/plain;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = currentDoc().label + "_" + activeTemplate().label + ".txt";
      a.click();
      URL.revokeObjectURL(a.href);
    });

    bindNav(function () {});
  }

  /* ---------- 토스트 ---------- */
  var toastTimer = null;
  function showToast(msg) {
    $toast.textContent = msg;
    $toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $toast.classList.remove("show"); }, 2600);
  }

  /* ---------- 시작 ---------- */
  // URL 쿼리로 문서 종류 사전 선택 지원 (예: write.html?doc=chayong)
  var docParam = (location.search.match(/[?&]doc=([^&]+)/) || [])[1];
  if (docParam) docParam = decodeURIComponent(docParam);
  if (docParam && DOC_TYPES[docParam]) state.docKey = docParam;

  // URL 해시로 내용증명 사유 사전 선택 지원 (예: write.html#jeonse)
  var hashCase = location.hash.replace("#", "");
  if (DOC_TYPES.naeyong.reasons[hashCase]) {
    state.docKey = "naeyong";
    state.caseKey = hashCase;
  }

  render();
})();
