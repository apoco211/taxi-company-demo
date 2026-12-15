/* =========================================================
   주식회사 공정기업 기사·노조 앱 — 공용 데이터와 상태 (시연용)
   기사 앱(index.html)과 관리자 페이지(admin.html)가 같은 데이터를 씁니다.
   개인 매출·요청·확인 기록은 이 브라우저의 localStorage에만 저장되며
   서버로 보내는 코드는 없습니다.
   ========================================================= */
(function () {
  "use strict";

  var DAY = 86400000;
  function pad(n) { return String(n).padStart(2, "0"); }
  var TODAY = (function () { var d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function startOfDay(d) { var x = new Date(d.getTime()); x.setHours(0, 0, 0, 0); return x; }
  function daysFromToday(iso) { return Math.round((TODAY - startOfDay(new Date(iso))) / DAY); }
  function isoAt(daysAgo, hh, mm) {
    var d = addDays(TODAY, -(daysAgo || 0)); d.setHours(hh || 0, mm || 0, 0, 0); return d.toISOString();
  }
  function isoKey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function fmtDate(iso) { var d = new Date(iso); return d.getFullYear() + "." + pad(d.getMonth() + 1) + "." + pad(d.getDate()); }
  function fmtMD(iso) { var d = new Date(iso); return (d.getMonth() + 1) + "/" + d.getDate(); }
  function fmtTime(iso) { var d = new Date(iso); return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function won(n) { return Number(n || 0).toLocaleString("ko-KR") + "원"; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function uid(p) { return (p || "id") + Math.random().toString(36).slice(2, 8); }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ---------------- 회사 기본 정보 ---------------- */
  var COMPANY = {
    name: "주식회사 공정기업",
    short: "공정기업",
    garage: "서울 마포구 성산로 118",
    garageName: "공정기업 차고지",
    tel: "02-302-1100",
    ops: "02-302-1190",
    union: "02-302-1177",
    fleet: 50,
    area: "서울31사"
  };

  /* ---------------- 기사 · 차량 50대 ---------------- */
  var DRIVER_NAMES = [
    "김현수", "박성호", "이재훈", "최영식", "정만수", "강동현", "조성래", "윤태호", "장민석", "임재석",
    "한상우", "오세훈", "서동철", "신현우", "권혁수", "황보근", "안재현", "송길호", "전명호", "홍기태",
    "문상철", "백승현", "허준영", "남궁진", "심재운", "노현철", "하태수", "곽민수", "성기훈", "차영민",
    "주상욱", "우지호", "구영탄", "민경욱", "나재민", "진성호", "지대현", "유하늘", "표승주", "여상호",
    "왕성민", "엄태수", "제갈훈", "편상엽", "국중호", "마석진", "두현우", "방재호", "탁영수", "손경일"
  ];
  var EV_MODELS = ["아이오닉 5", "EV6", "니로 EV", "아이오닉 일렉트릭"];
  var LPG_MODELS = ["그랜저 LPG", "K5 LPG", "쏘나타 LPG", "카니발 LPG"];
  var REGIONS = ["서울31바", "서울31바", "서울32바", "서울70바"];

  var VEHICLES = (function () {
    var rnd = mulberry32(20261215);
    var out = [];
    for (var i = 0; i < 50; i++) {
      var isEV = i % 3 === 0;
      var model = (isEV ? EV_MODELS : LPG_MODELS)[i % 4];
      var cycleDays = isEV ? 180 : 90;
      var daysSince = Math.floor(rnd() * cycleDays * 1.16);
      var r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd();
      out.push({
        id: "v" + pad(i + 1),
        plate: REGIONS[i % 4] + " " + (1000 + (i * 163) % 8900),
        type: isEV ? "전기" : "LPG",
        model: model,
        cycleDays: cycleDays,
        lastService: addDays(TODAY, -daysSince).toISOString(),
        driver: DRIVER_NAMES[i],
        km: 210000 + Math.floor(rnd() * 390000),
        os: r1 < 0.28 ? 0 : r1 < 0.48 ? 1 : r1 < 0.68 ? 2 : r1 < 0.86 ? 3 : 5, // 최근 30일 과속
        pen: r2 < 0.55 ? 0 : r2 < 0.82 ? 1 : 2,                                  // 최근 90일 범칙금
        edu: r3 < 0.58 ? 0 : 1,                                                  // 미이수 필수교육
        streak: 2 + Math.floor(r4 * 26)                                          // 무과속 연속일
      });
    }
    out[0] = Object.assign(out[0], {
      plate: "서울31바 4821", model: "아이오닉 5", type: "전기", cycleDays: 90,
      lastService: addDays(TODAY, -102).toISOString(), driver: "김현수", km: 412380
    });
    return out;
  })();

  /* ---------------- 공지 · 교육 게시판 ---------------- */
  var CATS = {
    all: { label: "전체" },
    urgent: { label: "긴급·공지", cls: "c-urgent" },
    labor: { label: "노무·복지", cls: "c-labor" },
    safety: { label: "안전·교육", cls: "c-safety" },
    vehicle: { label: "차량·정비", cls: "c-vehicle" }
  };

  var POSTS = [
    {
      id: "p1", cat: "urgent", pinned: true, date: isoAt(0, 8, 30), author: "공정기업 총무팀", readBase: 46,
      title: "[긴급] 12/16(수) 04:00~07:00 차고지 전기차 충전기 정기점검",
      body: [
        "12월 16일(수) 04:00 ~ 07:00 사이 차고지 전기차 충전기 6기 정기점검으로 충전이 중단됩니다.",
        "해당 시간에 출고하시는 기사님은 15일 밤 22시 이전까지 충전을 완료해 주시고, 부득이한 경우 도보 3분 거리의 성산 급속충전소를 이용해 주세요.",
        "점검 중 충전기를 임의로 조작하지 마시고, 문의는 총무팀 " + COMPANY.tel + "로 연락 주세요."
      ]
    },
    {
      id: "p2", cat: "labor", pinned: false, date: isoAt(1, 17, 10), author: "공정기업 노동조합", readBase: 42,
      title: "노조 임시총회 소집 공고 (12/19 14:00 · 차고지 휴게실)",
      body: [
        "공정기업 노동조합 임시총회를 아래와 같이 소집합니다.",
        "일시: 12월 19일(토) 14:00 / 장소: 차고지 2층 기사 휴게실",
        "안건: ① 2027년 임금협약 요구안 확정 ② 격일제 근무 개선 TF 구성 ③ 기타 안건",
        "참석이 어려우신 조합원은 18일까지 노조 사무국(" + COMPANY.union + ")으로 위임장을 제출해 주세요. 정족수 미달 시 총회가 연기됩니다."
      ]
    },
    {
      id: "p3", cat: "safety", pinned: false, required: true, date: isoAt(3, 9, 0), author: "안전관리팀", readBase: 43,
      title: "[필수] 겨울철 블랙아이스 대응 안전운전 교육 (12월분)",
      body: [
        "12월분 필수 안전운전 교육입니다. 내용을 확인한 뒤 아래 [확인했습니다]를 눌러 주세요.",
        "① 기온이 0℃ 근처로 떨어지는 새벽·아침에는 교량·터널 출입구·그늘진 커브에서 블랙아이스가 생깁니다. 제한속도보다 20% 이상 감속하세요.",
        "② 미끄러질 때는 급제동 대신 기어를 낮추고, 핸들을 미끄러지는 방향으로 부드럽게 돌립니다.",
        "③ 위험 구간은 이 앱 [홈] 탭의 단속·주의 구간에서 출발 전에 확인할 수 있습니다.",
        "확인 완료 시 안전 운행 점수에 즉시 반영되고, 교육 이수 증빙이 자동 저장됩니다."
      ]
    },
    {
      id: "p4", cat: "safety", pinned: false, required: true, date: isoAt(5, 10, 20), author: "안전관리팀", readBase: 38,
      title: "[필수] 교통사고 발생 시 현장 조치 및 보고 요령",
      body: [
        "사고가 나면 ① 비상등을 켜고 안전한 곳으로 이동 ② 119 신고 및 부상자 확인 ③ 회사 상황실(" + COMPANY.ops + ", 24시간) 즉시 보고 ④ 상대 차량 번호와 보험 접수번호 기록 ⑤ 블랙박스 영상은 임의로 삭제하지 않습니다.",
        "현장에서 임의로 합의하거나 보고를 미루면 보험 처리에 불리할 수 있습니다. 반드시 상황실과 먼저 통화해 주세요."
      ]
    },
    {
      id: "p5", cat: "vehicle", pinned: false, date: isoAt(6, 14, 0), author: "정비반", readBase: 31,
      title: "전기차 배터리 예열·급속충전 요령 (겨울철 주행거리 확보)",
      body: [
        "출발 20~30분 전 충전 케이블을 연결한 상태로 배터리를 예열하면 겨울철 주행거리를 10~15% 되찾을 수 있습니다.",
        "급속충전은 80%까지만, 히터 대신 1단 시트열선을 쓰면 소모가 줄어듭니다. 장기 주차 시에는 배터리를 50% 정도로 맞춰 두세요.",
        "충전기 고장은 정비반(" + COMPANY.tel + " 내선 2)으로 알려 주시면 당일 출동합니다."
      ]
    },
    {
      id: "p6", cat: "labor", pinned: false, date: isoAt(7, 11, 30), author: "공정기업 노조 복지위원회", readBase: 44,
      title: "12월 복지포인트 신청 안내 (~12/23)",
      body: [
        "12월 복지포인트 10만 원 신청을 12월 23일까지 접수합니다. 노조 사무국 방문 또는 전화(" + COMPANY.union + ")로 신청하세요.",
        "사용처: 지정 병원·안경원·문화센터·스포츠센터. 미신청분은 12월 31일 소멸됩니다."
      ]
    },
    {
      id: "p7", cat: "urgent", pinned: true, date: isoAt(8, 16, 40), author: "공정기업 안전관리팀", readBase: 48,
      title: "연말 음주운전 일제단속 대응 — 회사 지침 안내",
      body: [
        "12월 15일부터 1월 15일까지 경찰 음주운전 일제단속이 시행됩니다.",
        "회사는 음주운전 적발 시 즉시 운행 정지 및 위수탁 계약 해지 방침입니다. 전날 늦게까지 드신 경우 숙취 운행도 단속 대상이니 오전 운행을 삼가 주세요.",
        "귀가 지원이 필요하면 노조 복지위(" + COMPANY.union + ")로 연락하시면 대리운전 비용을 지원합니다."
      ]
    },
    {
      id: "p8", cat: "vehicle", pinned: false, date: isoAt(10, 9, 10), author: "정비반", readBase: 27,
      title: "LPG 차량 연료필터 교환 일정 (차량번호별)",
      body: [
        "2024년식 이전 LPG 차량은 12월 중 협력 정비공업사(성산로 42)에서 연료필터를 교환하세요.",
        "예약은 정비반 " + COMPANY.tel + " 내선 2. 교환 소요 시간은 약 40분입니다."
      ]
    },
    {
      id: "p9", cat: "labor", pinned: false, date: isoAt(12, 13, 0), author: "공정기업 총무팀", readBase: 40,
      title: "차고지 1층 기사 휴게실 신설 및 운영 시간 안내",
      body: [
        "차고지 1층에 기사 휴게실을 새로 만들었습니다. 운영 시간은 06:00~24:00입니다.",
        "정수기·전자레인지·안마의자·수면실 4자리를 갖췄습니다. 이용 후 정리 부탁드립니다."
      ]
    },
    {
      id: "p10", cat: "vehicle", pinned: false, date: isoAt(13, 8, 40), author: "정비반", readBase: 36,
      title: "12월 타이어 공기압·체인 점검 주간 (차고지 2번 게이트)",
      body: [
        "12월 15일 ~ 20일 차고지 2번 게이트에서 타이어 공기압과 체인 장착 상태를 무료로 점검합니다. 07:00~11:00, 16:00~20:00.",
        "겨울용 타이어가 없거나 마모가 심한 차량은 정비반에 미리 알려 주시면 교체 순서를 잡아 드립니다."
      ]
    }
  ];

  /* ---------------- 회사 거점 · 충전소 · 편의시설 ---------------- */
  var PLACES = [
    { id: "pl1", cat: "garage", name: "공정기업 차고지", addr: COMPANY.garage, dist: 0, hours: "24시간", open: "24h", tags: ["주차 50면", "세차장", "완속충전 6기", "휴게실"], tel: COMPANY.tel },
    { id: "pl2", cat: "charge", name: "성산 GS차지비 급속충전소", addr: "서울 마포구 월드컵로 32", dist: 0.8, hours: "24시간", open: "24h", tags: ["급속 4기", "100kW 2기", "회원카드"], tel: "" },
    { id: "pl3", cat: "food", name: "성산식당 (기사 할인)", addr: "서울 마포구 성산로 96", dist: 0.6, hours: "06:00~22:00", open: ["06:00", "22:00"], tags: ["기사 10% 할인", "주차 3면", "포장 가능"], tel: "02-302-7788" },
    { id: "pl4", cat: "repair", name: "공정기업 협력 정비공업사", addr: "서울 마포구 성산로 42", dist: 1.2, hours: "평일 08:30~18:30 / 토 09:00~13:00", open: ["08:30", "18:30"], tags: ["LPG·전기차 정비", "예약 필수", "대차 가능"], tel: "02-302-1120" },
    { id: "pl5", cat: "toilet", name: "월드컵공원 공영주차장 화장실", addr: "서울 마포구 월드컵로 108", dist: 1.5, hours: "24시간", open: "24h", tags: ["남녀·장애인", "주차 20면"], tel: "" },
    { id: "pl6", cat: "garage", name: "성산동 공영주차장", addr: "서울 마포구 성산로 210", dist: 2.1, hours: "24시간", open: "24h", tags: ["30면", "10분 300원", "월 정기권"], tel: "" },
    { id: "pl7", cat: "charge", name: "홍대입구 급속충전소", addr: "서울 마포구 양화로 160", dist: 3.4, hours: "24시간", open: "24h", tags: ["급속 2기", "50kW"], tel: "" },
    { id: "pl8", cat: "toilet", name: "망원한강공원 화장실", addr: "서울 마포구 마포나루길 467", dist: 2.8, hours: "05:00~24:00", open: ["05:00", "24:00"], tags: ["남녀", "주차 가능"], tel: "" },
    { id: "pl9", cat: "repair", name: "공정기업 세차장 (차고지 옆)", addr: "서울 마포구 성산로 120", dist: 0.1, hours: "07:00~20:00", open: ["07:00", "20:00"], tags: ["자동세차 8,000원", "실내청소"], tel: "" }
  ];
  var PLACE_CATS = {
    all: { label: "전체" },
    garage: { label: "차고지·주차", icon: "🅿️" },
    charge: { label: "충전소", icon: "⚡" },
    toilet: { label: "화장실", icon: "🚻" },
    food: { label: "식당·휴게", icon: "🍚" },
    repair: { label: "정비·세차", icon: "🔧" }
  };

  /* ---------------- 콜 핫플 · 복귀 거점 · 단속 구간 ---------------- */
  var SLOTS = [
    { k: "commute", label: "출근", range: "06:30~10:30", tip: "오피스·환승역에서 8~9시에 몰립니다" },
    { k: "lunch", label: "점심", range: "10:30~15:00", tip: "11:30~13:00 단거리 외식 이동이 많습니다" },
    { k: "evening", label: "퇴근", range: "15:00~21:00", tip: "18시 이후 오피스 퇴근·회식 이동이 겹칩니다" },
    { k: "night", label: "심야", range: "21:00~06:30", tip: "유동인구 많은 곳과 관외 콜을 같이 보세요" }
  ];

  var HOTSPOTS = {
    commute: [
      { name: "공덕역 · 마포역 오피스", area: "공덕", lat: 37.5443, lng: 126.9515, calls: "시간당 12~15건", why: "4개 노선 환승역, 8~9시 출근 집중" },
      { name: "여의도역 · IFC 앞", area: "여의도", lat: 37.5219, lng: 126.9245, calls: "시간당 10~14건", why: "금융가 출근, 8시 이후 급증" },
      { name: "신촌역 · 세브란스병원", area: "신촌", lat: 37.5551, lng: 126.9368, calls: "시간당 9~12건", why: "대학가·병원 통원 수요" },
      { name: "홍대입구역 9번 출구", area: "홍대", lat: 37.5573, lng: 126.9236, calls: "시간당 8~10건", why: "공항철도 환승·호텔 체크아웃" }
    ],
    lunch: [
      { name: "공덕역 · 마포역 오피스", area: "공덕", lat: 37.5443, lng: 126.9515, calls: "시간당 10~13건", why: "직장인 점심 외식 이동" },
      { name: "여의도 IFC몰", area: "여의도", lat: 37.5252, lng: 126.9255, calls: "시간당 9~11건", why: "11:30~13:00 점심 단거리 다수" },
      { name: "서울역 · 남영역", area: "서울역", lat: 37.5547, lng: 126.9707, calls: "시간당 8~10건", why: "KTX·출장·관광 수요" },
      { name: "망원시장 · 망원역", area: "망원", lat: 37.5560, lng: 126.9010, calls: "시간당 7~9건", why: "시장·관광 수요, 주말 더 많음" }
    ],
    evening: [
      { name: "여의도역 · IFC", area: "여의도", lat: 37.5219, lng: 126.9245, calls: "시간당 15~20건", why: "18시 이후 퇴근 러시·회식 이동" },
      { name: "공덕역 · 마포역", area: "공덕", lat: 37.5443, lng: 126.9515, calls: "시간당 12~16건", why: "오피스 퇴근 + 회식 1차 이동" },
      { name: "홍대입구역", area: "홍대", lat: 37.5573, lng: 126.9236, calls: "시간당 11~14건", why: "저녁 유동인구 최다 구간" },
      { name: "상암 DMC", area: "상암", lat: 37.5766, lng: 126.8948, calls: "시간당 9~12건", why: "방송사·IT 야근 수요" }
    ],
    night: [
      { name: "홍대입구역 · 클럽거리", area: "홍대", lat: 37.5573, lng: 126.9236, calls: "시간당 14~18건", why: "심야 유동인구 1위, 22~01시 정점" },
      { name: "합정역 · 망원 포차골목", area: "합정", lat: 37.5497, lng: 126.9139, calls: "시간당 8~11건", why: "술집·포차 귀가 수요" },
      { name: "강남역 (관외)", area: "강남", lat: 37.4979, lng: 127.0276, calls: "시간당 20건+", why: "관외 심야 콜 최다 — 복귀 판단 필요" },
      { name: "공덕역", area: "공덕", lat: 37.5443, lng: 126.9515, calls: "시간당 6~9건", why: "야근·막차 이후 단거리" }
    ]
  };

  var AREAS = [
    { id: "mapo", name: "마포·합정", lat: 37.5550, lng: 126.9100 },
    { id: "gongdeok", name: "공덕·마포", lat: 37.5443, lng: 126.9515 },
    { id: "yeouido", name: "여의도", lat: 37.5219, lng: 126.9245 },
    { id: "hongdae", name: "홍대·신촌", lat: 37.5573, lng: 126.9236 },
    { id: "sangam", name: "상암·마곡", lat: 37.5766, lng: 126.8948 }
  ];

  var RETURN_POINTS = [
    { name: "합정역 · 홍대입구", lat: 37.5497, lng: 126.9139, why: "관내 복귀 후 콜 밀도 가장 높음", calls: "시간당 8~12건" },
    { name: "공덕역 · 마포역", lat: 37.5443, lng: 126.9515, why: "오피스·환승 수요, 복귀 동선상 유리", calls: "시간당 10~16건" },
    { name: "상암 DMC", lat: 37.5766, lng: 126.8948, why: "서북권 복귀 거점, 야근 수요", calls: "시간당 7~10건" },
    { name: "마곡나루역", lat: 37.5673, lng: 126.8275, why: "공항 방면 복귀 중간 기점", calls: "시간당 6~9건" },
    { name: "용산역", lat: 37.5299, lng: 126.9648, why: "강남·성수에서 돌아올 때 경유", calls: "시간당 8~11건" },
    { name: "영등포역", lat: 37.5156, lng: 126.9075, why: "여의도·김포 방면 복귀 거점", calls: "시간당 7~10건" },
    { name: "양재역 · 강남대로", lat: 37.4844, lng: 127.0343, why: "판교·수원에서 올라올 때 첫 거점", calls: "시간당 9~13건" },
    { name: "사당역", lat: 37.4766, lng: 126.9816, why: "수원·판교 복귀 중간 기점", calls: "시간당 7~10건" }
  ];

  var ZONES = [
    { id: "z1", name: "성산로 (성산초교 → 홍대입구)", risk: "높음", type: "과속·신호위반", time: "평일 07~10시 · 17~20시 집중", desc: "제한 50km/h. 이동식 단속이 주 2~3회, 성산초교 앞 신호위반 카메라가 있습니다." },
    { id: "z2", name: "마포대로 (아현역 → 공덕역)", risk: "높음", type: "버스전용차로", time: "평일 07:00~22:00", desc: "평일 07~22시 버스전용차로 운영. 진입 시 범칙금 6만 원, 토·일은 해제됩니다." },
    { id: "z3", name: "홍대입구역 2번 출구 앞", risk: "높음", type: "승차거부·호객 단속", time: "매일 22:00~02:00", desc: "암행 단속이 잦습니다. 승차거부·호객·부당요금 신고가 많은 지역입니다." },
    { id: "z4", name: "월드컵로 (모래내시장 앞)", risk: "보통", type: "불법주정차", time: "평일 09:00~18:00", desc: "손님 승하차 시 3분 초과 주정차 단속. 시장 앞은 특히 주의하세요." },
    { id: "z5", name: "강변북로 (성산대교 남단)", risk: "보통", type: "과속 (80km/h)", time: "24시간", desc: "고정식 카메라 2대. 내리막에서 속도가 붙기 쉬운 구간입니다." }
  ];

  /* ---------------- 상태 저장 (localStorage 전용) ---------------- */
  var KEY = "gongjeong-taxi-demo.v1";
  var S = null;

  function seed() {
    var mine = VEHICLES[0];
    var reqVehicle = VEHICLES[13];
    var fares = {};
    fares[isoKey(TODAY)] = [
      { id: "f1", amount: 45000, at: isoAt(0, 9, 24) },
      { id: "f2", amount: 62000, at: isoAt(0, 11, 5) },
      { id: "f3", amount: 35000, at: isoAt(0, 13, 41) }
    ];
    fares[isoKey(addDays(TODAY, -1))] = [{ id: "f4", amount: 218000, at: isoAt(1, 20, 10) }];
    fares[isoKey(addDays(TODAY, -2))] = [{ id: "f5", amount: 164000, at: isoAt(2, 19, 40) }];
    fares[isoKey(addDays(TODAY, -3))] = [{ id: "f6", amount: 241000, at: isoAt(3, 21, 5) }];
    fares[isoKey(addDays(TODAY, -5))] = [{ id: "f7", amount: 132000, at: isoAt(5, 18, 30) }];
    var reqs = {};
    reqs[reqVehicle.id] = {
      symptoms: ["브레이크"], memo: "제동할 때 앞쪽에서 '끼익' 소리, 페달이 조금 밀립니다.",
      at: isoAt(0, 13, 40), by: reqVehicle.driver
    };
    return {
      v: 2,
      myVehicleId: mine.id,
      fares: fares,
      reads: ["p1", "p2", "p3", "p5", "p6", "p7", "p8", "p9", "p10"],
      overspeed: [{ id: "os1", at: isoAt(5, 9, 12), speed: 108, src: "GPS" }],
      penalties: [],
      requests: reqs,
      svc: {},
      posts: [],
      favArea: "mapo"
    };
  }

  function migrate(p) {
    var base = seed();
    var out = Object.assign({}, base, p || {});
    out.fares = (p && p.fares) || {};
    out.reads = Array.isArray(p && p.reads) ? p.reads : base.reads;
    out.overspeed = Array.isArray(p && p.overspeed) ? p.overspeed : base.overspeed;
    out.penalties = Array.isArray(p && p.penalties) ? p.penalties : [];
    out.requests = (p && p.requests) || {};
    out.svc = (p && p.svc) || {};
    out.posts = Array.isArray(p && p.posts) ? p.posts : [];
    out.favArea = (p && p.favArea) || "mapo";
    return out;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return migrate(JSON.parse(raw));
    } catch (e) { console.warn("[demo] 저장 데이터를 읽지 못했습니다", e); }
    return seed();
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { console.warn("[demo] 저장 실패", e); }
  }

  S = load();

  /* 다른 탭(기사 앱 ↔ 관리자)에서 바뀌면 다시 그립니다 */
  window.addEventListener("storage", function (e) {
    if (e.key === KEY) {
      S = load();
      document.dispatchEvent(new CustomEvent("app:changed"));
    }
  });

  /* ---------------- 파생 값 ---------------- */
  function myVehicle() {
    var v = VEHICLES.filter(function (x) { return x.id === S.myVehicleId; })[0];
    return v || VEHICLES[0];
  }
  function allPosts() {
    return POSTS.concat(S.posts).slice().sort(function (a, b) {
      if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
      return new Date(b.date) - new Date(a.date);
    });
  }
  function postById(id) {
    return allPosts().filter(function (p) { return p.id === id; })[0];
  }
  function isRead(id) { return S.reads.indexOf(id) >= 0; }
  function requiredPosts() { return allPosts().filter(function (p) { return p.required; }); }
  function readCount(p) {
    var base = Number(p.readBase || 0);
    if (isRead(p.id)) base += 1;
    return Math.max(0, Math.min(COMPANY.fleet, base));
  }

  function vState(v) {
    var req = S.requests[v.id];
    var lastIso = S.svc[v.id] || v.lastService;
    var days = daysFromToday(lastIso);
    var left = v.cycleDays - days;
    var base = { left: left, days: days, lastIso: lastIso, req: req };
    if (req) return Object.assign({ code: "requested", label: "정비 요청", cls: "b-requested" }, base);
    if (left < 0) return Object.assign({ code: "overdue", label: "점검 " + Math.abs(left) + "일 초과", cls: "b-overdue" }, base);
    if (left <= 14) return Object.assign({ code: "due", label: "점검 D-" + left, cls: "b-due" }, base);
    return Object.assign({ code: "normal", label: "정상", cls: "b-normal" }, base);
  }

  function scoreInputs(v) {
    var mine = v.id === S.myVehicleId;
    var os = v.os, pen = v.pen, edu = v.edu, streak = v.streak;
    if (mine) {
      var osList = S.overspeed.filter(function (e) { return daysFromToday(e.at) <= 30; });
      os = osList.length;
      pen = S.penalties.filter(function (p) { return p.vehicleId === v.id && daysFromToday(p.at) <= 90; }).length;
      edu = requiredPosts().filter(function (p) { return !isRead(p.id); }).length;
      if (osList.length) {
        var last = osList.map(function (e) { return new Date(e.at).getTime(); }).sort(function (a, b) { return b - a; })[0];
        streak = Math.max(0, daysFromToday(new Date(last).toISOString()));
      }
    }
    return { os: os, pen: pen, edu: edu, streak: streak, mine: mine };
  }

  function scoreFor(v) {
    var d = scoreInputs(v);
    var dedOs = Math.min(d.os, 5) * 0.1;
    var dedPen = Math.min(d.pen, 3) * 0.15;
    var dedEdu = d.edu * 0.1;
    var bonus = (d.streak >= 30 ? 0.2 : d.streak >= 7 ? 0.1 : 0);
    var s = 5 - dedOs - dedPen - dedEdu + bonus;
    s = Math.max(0, Math.min(5, Math.round((s + 1e-9) * 10) / 10));
    return { score: s, dedOs: dedOs, dedPen: dedPen, dedEdu: dedEdu, bonus: bonus, inputs: d };
  }

  function scoreGrade(s) {
    if (s >= 4.8) return { label: "최우수", cls: "g-top" };
    if (s >= 4.5) return { label: "우수", cls: "g-good" };
    if (s >= 4.0) return { label: "보통", cls: "g-mid" };
    return { label: "주의", cls: "g-low" };
  }

  function guideItems() {
    var d = scoreFor(myVehicle());
    var items = [];
    var unread = requiredPosts().filter(function (p) { return !isRead(p.id); });
    if (unread.length) items.push({ icon: "📘", title: "필수 교육 " + unread.length + "건 확인", sub: "1건 확인할 때마다 +0.1점", gain: "+0.1", postId: unread[0].id });
    if (d.inputs.streak < 7) items.push({ icon: "🚦", title: "무과속 " + (7 - d.inputs.streak) + "일 더", sub: "7일 연속 무과속 달성 시 +0.1점", gain: "+0.1" });
    else if (d.inputs.streak < 30) items.push({ icon: "🚦", title: "무과속 " + (30 - d.inputs.streak) + "일 더", sub: "30일 연속 달성 시 +0.1점", gain: "+0.1" });
    if (d.inputs.os > 0) {
      var osList = S.overspeed.filter(function (e) { return daysFromToday(e.at) <= 30; });
      var remain = osList.length ? 30 - daysFromToday(osList[0].at) : 30;
      items.push({ icon: "⏳", title: "과속 감점 자동 해제", sub: "과속 " + d.inputs.os + "건 · " + Math.max(0, remain) + "일 뒤 해제 (+0.1점)", gain: "+0.1" });
    }
    if (d.inputs.pen > 0) items.push({ icon: "📄", title: "범칙금 처리 확인", sub: "납부·이의신청 확인 시 감점 해제", gain: "+0.15" });
    if (!items.length) items.push({ icon: "🏅", title: "지금은 감점이 없습니다", sub: "무과속·교육 이수를 계속 유지하세요", gain: "" });
    return items.slice(0, 3);
  }

  function todaysFares() { return (S.fares[isoKey(TODAY)] || []).slice(); }
  function todaysTotal() { return todaysFares().reduce(function (a, f) { return a + Number(f.amount || 0); }, 0); }
  function recentDays(n) {
    var out = [];
    for (var i = n - 1; i >= 0; i--) {
      var d = addDays(TODAY, -i);
      var list = S.fares[isoKey(d)] || [];
      out.push({ key: isoKey(d), date: d, total: list.reduce(function (a, f) { return a + Number(f.amount || 0); }, 0), count: list.length });
    }
    return out;
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    var R = 6371, toRad = function (d) { return d * Math.PI / 180; };
    var dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  function currentSlot(force) {
    if (force && force !== "auto") {
      var f = SLOTS.filter(function (s) { return s.k === force; })[0];
      if (f) return f;
    }
    var n = new Date(), m = n.getHours() * 60 + n.getMinutes();
    if (m >= 390 && m < 630) return SLOTS[0];
    if (m >= 630 && m < 900) return SLOTS[1];
    if (m >= 900 && m < 1260) return SLOTS[2];
    return SLOTS[3];
  }
  function isOpenNow(pl) {
    if (pl.open === "24h") return true;
    if (!Array.isArray(pl.open)) return false;
    var oh = Number(pl.open[0].split(":")[0]), om = Number(pl.open[0].split(":")[1]);
    var ch = Number(pl.open[1].split(":")[0]), cm = Number(pl.open[1].split(":")[1]);
    var n = new Date(), mins = n.getHours() * 60 + n.getMinutes();
    var from = oh * 60 + om, to = ch * 60 + cm;
    if (to <= from) to += 24 * 60;
    return mins >= from && mins <= to;
  }

  /* ---------------- 변경 동작 ---------------- */
  function addFare(amount, at) {
    var amountNum = Math.max(0, Math.round(Number(amount) || 0));
    if (!amountNum) return false;
    var k = isoKey(TODAY);
    if (!S.fares[k]) S.fares[k] = [];
    S.fares[k].push({ id: uid("f"), amount: amountNum, at: at || new Date().toISOString() });
    save(); return true;
  }
  function removeFare(id) {
    var k = isoKey(TODAY);
    S.fares[k] = (S.fares[k] || []).filter(function (f) { return f.id !== id; });
    save();
  }
  function addRequest(vehicleId, symptoms, memo) {
    S.requests[vehicleId] = {
      symptoms: symptoms || [], memo: memo || "", at: new Date().toISOString(),
      by: (VEHICLES.filter(function (v) { return v.id === vehicleId; })[0] || {}).driver || ""
    };
    save();
  }
  function cancelRequest(vehicleId) { delete S.requests[vehicleId]; save(); }
  function completeRequest(vehicleId) {
    delete S.requests[vehicleId];
    S.svc[vehicleId] = new Date().toISOString();
    save();
  }
  function undoService(vehicleId) { delete S.svc[vehicleId]; save(); }
  function markRead(id) {
    if (!isRead(id)) { S.reads.push(id); save(); }
  }
  function addPost(p) {
    var post = Object.assign({ id: uid("n"), date: new Date().toISOString(), readBase: 0 }, p);
    S.posts.push(post); save(); return post;
  }
  function removePost(id) {
    S.posts = S.posts.filter(function (p) { return p.id !== id; }); save();
  }
  function resetMaintenance() {
    S.requests = {}; S.svc = {}; save();
  }

  var App = {
    DAY: DAY, COMPANY: COMPANY, VEHICLES: VEHICLES, DRIVER_NAMES: DRIVER_NAMES,
    POSTS: POSTS, PLACES: PLACES, PLACE_CATS: PLACE_CATS, CATS: CATS,
    SLOTS: SLOTS, HOTSPOTS: HOTSPOTS, AREAS: AREAS, RETURN_POINTS: RETURN_POINTS, ZONES: ZONES,
    KEY: KEY, today: TODAY,
    get state() { return S; },
    save: save, reload: function () { S = load(); },
    pad: pad, isoAt: isoAt, isoKey: isoKey, daysFromToday: daysFromToday,
    fmtDate: fmtDate, fmtMD: fmtMD, fmtTime: fmtTime, won: won, esc: esc, uid: uid,
    myVehicle: myVehicle, allPosts: allPosts, postById: postById, isRead: isRead,
    requiredPosts: requiredPosts, readCount: readCount, vState: vState,
    scoreFor: scoreFor, scoreInputs: scoreInputs, scoreGrade: scoreGrade, guideItems: guideItems,
    todaysFares: todaysFares, todaysTotal: todaysTotal, recentDays: recentDays,
    haversineKm: haversineKm, currentSlot: currentSlot, isOpenNow: isOpenNow,
    addFare: addFare, removeFare: removeFare, addRequest: addRequest,
    cancelRequest: cancelRequest, completeRequest: completeRequest, markRead: markRead,
    addPost: addPost, removePost: removePost, resetMaintenance: resetMaintenance, undoService: undoService
  };
  window.App = App;
})();
