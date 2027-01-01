(function (root) {
  'use strict';

  const C = {
    START: 300000, MAX: 1e38, DAY: 1, MONTH: 30,
    PRICE: 1000000, GROW: 5.6, MULT: 1.13, PAY0: 45, PAYG: 1.18,
    PERIOD: [4, 6, 8, 10, 14, 20], FAME_REQ: [15, 120, 350, 800, 1500, 2600],
    REMODEL_MAX: 10, REMODEL_MULT: 1.5, REMODEL_COST: 3, REMODEL_GROW: 2.6,
    MILESTONES: [10, 25, 50, 100], MILESTONE_MULT: 2, STACK: 3,
    HAPPY: 80, HAPPY_MIN: 0.5, HAPPY_MAX: 1.25,
    REPAIR_INTERVAL: 40, REPAIR_TIMEOUT: 25, REPAIR_LOSS: 15, REPAIR_GAIN: 5,
    REPAIR_COST: 0.25, TALK_INTERVAL: 70, REPAIR_FAME: 1, BUY_FAME: 0.5,
    TAP_BASE: 10000, TAP_RATE: 0.06, CRIT: 0.08, CRIT_MULT: 5,
    COMBO_MS: 650, COMBO_STEP: 0.05, COMBO_MAX: 2,
    MARKET_MIN: 70, MARKET_MAX: 150, MARKET_INTERVAL: 15, MARKET_STEP: 9,
    SELL: 0.8, CREDIT: 0.4, FAME_CREDIT: 100000, INTEREST: 0.02, TAX: 0.04,
    AUCTION_INTERVAL: 150, AUCTION_OFFER: 30, AUCTION_STEP: 1.2,
    AUCTION_START: 0.4, AUCTION_RISE: 1.06, RIVAL_MIN: 0.5, RIVAL_MAX: 1.02,
    AUCTION_GEM: 5, AUCTION_REMODEL: 0.5, AUCTION_FAME: 3,
    DUEL_TIME: 20, DUEL_CD: 8, DUEL_BOOST: 4, DUEL_BURST: 5, DUEL_STOP: 3,
    DUEL_TAP: 0.12, DUEL_GEM: 25, DUEL_FAME: 10, DUEL_RATE: [6, 26, 45, 70, 110, 150],
    STAR_UNIT: 1e12, STAR_BONUS: 0.05, STAR_RATE: 1.75, EVENT_INTERVAL: 170, YEAR_GEM: 5, REDEV_DISTRICT: 2,
    OFFLINE_RATE: 0.5, OFFLINE_HOURS: 4, OFFLINE_ADD: 2,
    TRUST: [30, 70, 120], TRUST_RATE: 1 / 60, GIFT_TRUST: 10, GIFT_COST: 2,
    STAFF_MAX: 10, STAFF_GROW: 0.12, STAFF_LEVEL_COST: 1, SLOTS: 8, SLOT_ADD: 2,
    STAFF_EFFECT: [1, 1, 0.2, 0.2, 0.05, 0.15, 0.2, 0.2],
    AUTO_COLLECT: 3, AUTO_REPAIR: 3, PERIOD_CUT: 0.1, DISCOUNT_CAP: 0.19,
    AB_RENT: 0.1, AB_TAP: 0.25, AB_BUY: 0.02, AB_HAPPY: 0.1,
    DAILY_MS: 86400000, DAILY_OFFSET: 9 * 3600000, MAX_TICK: 86400,
    MISSION_CASH: 30, MISSION_GEM: 4, ACH_GEM: 6
  };
  const G = { rng: Math.random, C };
  const min = Math.min, max = Math.max, floor = Math.floor, pow = Math.pow;
  const clamp = (x, a, b) => min(b, max(a, x));
  const num = (x, fallback = 0) => Number.isFinite(x) ? x : fallback;
  const money = x => clamp(Number.isNaN(x) ? 0 : x, 0, C.MAX);
  const time = t => max(0, num(t, Date.now()));
  const rand = () => clamp(num(G.rng()), 0, 0.9999999999999999);
  const pick = a => a[floor(rand() * a.length)];
  const ok = (x = {}) => ({ ok: true, reason: '', ...x });
  const fail = reason => ({ ok: false, reason });
  const valid = (i, n = 36) => Number.isInteger(i) && i >= 0 && i < n;
  const positive = n => Number.isFinite(n) && n > 0;
  const districts = ['햇살 골목', '역 앞 상가', '도심 업무지구', '바다 신도시', '달 기지', '화성 정착지']
    .map((name, id) => ({ id, name, fameReq: C.FAME_REQ[id] }));
  const buildings = [
    '해바라기 빌라', '골목 분식집', '동네 편의점', '옥탑방 하숙집', '24시 빨래방', '벽돌 상가주택',
    '로스터리 카페', '소금빵 베이커리', '헬스장 건물', '동네 병원', '학원 빌딩', '멀티플렉스 극장',
    '공유 오피스', '스타트업 사옥', '비즈니스 호텔', '방송국', '백화점', '유리 타워',
    '해변 펜션', '요트 클럽', '수족관', '대관람차', '리조트 호텔', '등대 전망 타워',
    '달 온실', '우주 정거장 여관', '로봇 공장', '월면 돔 쇼핑몰', '지구 전망 호텔', '달의 궁전',
    '화성 첫 빵집', '모래바람 여관', '붉은 온천', '얼음 광산 사택', '협곡 열차역', '해바라기 돔 시티'
  ].map((name, id) => {
    const raw = C.PRICE * pow(C.GROW, id), unit = pow(10, floor(Math.log10(raw)) - 1), list = Math.round(raw / unit) * unit, price = id > 27 ? list * (id > 28 ? 0.2 : 0.5) : list, period = C.PERIOD[id % 6];
    return { id, d: floor(id / 6), name, price, rent: Math.round(list / (C.PAY0 * pow(C.PAYG, id)) * period), period };
  });
  const staff = [
    ['한서윤', '수금 담당', '미수금을 자동으로 수금합니다.', 'building', 1, 0],
    ['오민재', '시설 담당', '현금이 충분하면 자동으로 수리합니다.', 'building', 2, 2],
    ['윤다온', '홍보 담당', '평판과 알바 수입이 증가합니다.', 'fame', 10, 3],
    ['최이든', '회계 담당', '대출 이자와 세금을 절감합니다.', 'fame', 25, 4],
    ['강하루', '매입 담당', '건물 구매 가격을 할인합니다.', 'district', 1, 5],
    ['문가람', '설계 담당', '리모델링 비용을 줄이고 효과를 높입니다.', 'district', 2, 6],
    ['장세아', '협상 담당', '경매 한도와 상담 보상을 개선합니다.', 'district', 3, 8],
    ['삐삐', '관리 로봇', '오프라인 수입이 늘고 월세 주기가 짧아집니다.', 'gem', 15, 15],
    ['박순자', '반찬 담당', '햇살 골목의 월세가 10% 늘어납니다.', 'building', 3, 3, 'rent0', 0.1],
    ['정태오', '배달 담당', '전단지로 버는 돈이 20% 늘어납니다.', 'fame', 20, 4, 'tap', 0.2],
    ['고은별', '정원 담당', '수리가 늦어도 만족도가 덜 떨어집니다.', 'building', 4, 4, 'happy', 0.2],
    ['백두식', '경비 담당', '자리를 비운 동안 버는 돈이 늘어납니다.', 'building', 5, 5, 'offline', 0.08],
    ['임하준', '카페 담당', '역 앞 상가의 월세가 10% 늘어납니다.', 'building', 6, 5, 'rent1', 0.1],
    ['서지안', '사진 담당', '평판이 20% 더 오릅니다.', 'fame', 40, 6, 'fame', 0.2],
    ['치즈', '손님맞이 담당', '전단지 대박이 더 자주 터집니다.', 'building', 8, 6, 'crit', 0.03],
    ['나도현', '법률 담당', '세금과 이자를 10% 아껴 줍니다.', 'building', 10, 7, 'tax', 0.1],
    ['유세린', '디자인 담당', '리모델링 비용을 8% 줄여 줍니다.', 'building', 12, 7, 'remodel', 0.08],
    ['강태건', '보안 담당', '도심 업무지구의 월세가 10% 늘어납니다.', 'building', 14, 8, 'rent2', 0.1],
    ['홍미래', '데이터 담당', '모든 월세가 4% 늘어납니다.', 'building', 16, 9, 'rent', 0.04],
    ['천우진', '요리 담당', '세입자 상담 보상이 20% 늘어납니다.', 'fame', 150, 9, 'talk', 0.2],
    ['오바다', '바다 담당', '바다 신도시의 월세가 10% 늘어납니다.', 'building', 18, 10, 'rent3', 0.1],
    ['이선율', '음악 담당', '전단지로 버는 돈이 20% 늘어납니다.', 'building', 20, 10, 'tap', 0.2],
    ['김만복', '선박 담당', '건물을 3% 싸게 삽니다.', 'building', 22, 11, 'buy', 0.03],
    ['차예린', '행사 담당', '월세가 들어오는 간격이 짧아집니다.', 'fame', 400, 12, 'period', 0.03],
    ['뚜뚜', '달 배달 로봇', '달 기지의 월세가 10% 늘어납니다.', 'building', 24, 12, 'rent4', 0.1],
    ['은하영', '우주 비행 담당', '자리를 비운 동안 버는 돈이 늘어납니다.', 'building', 26, 13, 'offline', 0.08],
    ['문도진', '연구 담당', '모든 월세가 6% 늘어납니다.', 'building', 28, 15, 'rent', 0.06],
    ['금나래', '투자 담당', '경매 상대가 약해지고 보석을 더 받습니다.', 'building', 29, 18, 'auction', 0.2]
  ].map(([name, role, desc, type, v, gemCost, kind, amt], i) => ({ id: 's' + i, name, role, desc, unlock: { type, v }, gemCost, kind, amt }));
  // 같이 일하면 힘이 나는 짝꿍: [누구, 누구, 도움, 크기, 설명]
  const pairs = [
    [8, 19, 'rent', .08, '모든 월세 +8%'], [7, 24, 'offline', .10, '자리 비운 동안 수입 +10%'], [9, 14, 'tap', .25, '전단지 수입 +25%'],
    [10, 26, 'rent4', .15, '달 기지 월세 +15%'], [11, 17, 'fame', .20, '평판 +20%'], [13, 21, 'rent1', .15, '역 앞 상가 월세 +15%'],
    [22, 25, 'period', .03, '월세 간격 -3%'], [0, 3, 'tax', .15, '세금과 이자 -15%'], [1, 5, 'remodel', .08, '리모델링 비용 -8%'],
    [4, 27, 'buy', .03, '건물 값 -3%'], [2, 23, 'rent0', .15, '햇살 골목 월세 +15%'], [18, 15, 'auction', .15, '경매 상대 약화, 보석 더 받기'],
    [6, 16, 'rent2', .15, '도심 업무지구 월세 +15%'], [12, 20, 'rent3', .15, '바다 신도시 월세 +15%']
  ].map(([a, b, kind, amt, desc], i) => ({ id: 'p' + i, a: 's' + a, b: 's' + b, kind, amt, desc }));
  // 동네 사건: act 는 눌러서 해결하는 횟수
  const events = [
    ['rain', '비 오는 날', 60, 0, '월세 +20%, 전단지 -30%', { rent: .2, tap: -.3 }], ['festival', '골목 축제', 60, 0, '전단지 수입 2배', { tap: 1 }],
    ['blackout', '정전', 45, 6, '월세 절반! 두꺼비집을 누르세요', { rent: -.5 }], ['tv', '방송 촬영', 60, 0, '평판 3배', { fame: 2 }],
    ['moving', '이사철', 60, 0, '건물 값 -12%', { buy: .12 }], ['market', '벼룩시장', 60, 0, '모든 월세 +30%', { rent: .3 }],
    ['cats', '고양이 대소동', 60, 0, '전단지 대박이 자주 터져요', { crit: .25 }], ['snow', '첫눈', 60, 0, '월세가 더 빨리 들어와요', { period: .15 }],
    ['tourist', '관광버스 도착', 60, 0, '모든 월세 +50%', { rent: .5 }], ['sale', '자재 할인', 60, 0, '리모델링 비용 -30%', { remodel: .3 }],
    ['pipe', '수도관 파열', 40, 6, '빨리 눌러서 잠그세요', { rent: -.2 }], ['meteor', '별똥별 밤', 30, 6, '별똥별을 눌러 보석 받기', {}]
  ].map(([id, name, time, act, desc, fx], i) => ({ i, id, name, time, act, desc, fx }));
  const perks = staff.map((x, i) => [x, i]).filter(([x]) => x.kind);
  const abilities = [
    ['월세+', '모든 월세가 증가합니다.', 20, 2], ['알바+', '알바 수입이 증가합니다.', 15, 1],
    ['오프라인 시간', '오프라인 수입 인정 시간이 늘어납니다.', 10, 2],
    ['구매 할인', '건물 구매 가격이 낮아집니다.', 5, 3],
    ['만족도 유지', '수리 지연에 따른 만족도 하락이 줄어듭니다.', 10, 2],
    ['전체 수금 버튼', '모든 건물의 미수금을 한 번에 받습니다.', 1, 3],
    ['직원 자리', '함께 일하는 자리가 두 칸씩 늘어납니다.', Math.ceil((staff.length - C.SLOTS) / C.SLOT_ADD), 5],
    ['빨리 감기', '1단계는 2배속, 2단계는 3배속을 쓸 수 있습니다.', 2, 5]
  ].map(([name, desc, cap, base], i) => ({ id: 'a' + i, name, desc, max: cap, cost: lv => base * (lv + 1) }));
  const missionRows = [
    ['own', 1, 0], ['tap', 5], ['collect', 1], ['total', 2], ['remodel', 2], ['own', 1, 1],
    ['hire', 1], ['repair', 1], ['ability', 1], ['talk', 1], ['collect', 10], ['total', 10],
    ['own', 1, 2], ['fame', 15], ['staffLv', 2], ['collect', 60], ['loanRepay', 1], ['tap', 50],
    ['own', 1, 3], ['remodel', 4], ['own', 1, 4], ['auctionWin', 1], ['own', 1, 5], ['duelWin', 1, 0],
    ['own', 1, 6], ['hire', 4], ['income', 1e10], ['total', 30], ['ability', 5], ['own', 1, 11],
    ['duelWin', 1, 1], ['own', 1, 12], ['staffLv', 5], ['repair', 20], ['remodel', 7], ['own', 1, 17],
    ['duelWin', 1, 2], ['own', 1, 18], ['auctionWin', 5], ['talk', 20], ['total', 100], ['own', 1, 23],
    ['duelWin', 1, 3], ['own', 1, 24], ['remodel', 10], ['hire', 8], ['own', 1, 29], ['duelWin', 1, 4],
    ['own', 1, 30], ['own', 1, 31], ['staffLv', 6], ['own', 1, 32], ['own', 1, 33], ['own', 1, 34], ['own', 1, 35], ['duelWin', 1, 5]
  ];
  const labels = { total: '총 보유 채수', remodel: '최고 리모델링 레벨', collect: '수금 횟수',
    tap: '알바 횟수', repair: '수리 횟수', talk: '상담 횟수', hire: '직원 수', staffLv: '최고 직원 레벨',
    income: '초당 수입', auctionWin: '경매 낙찰 횟수', fame: '평판', ability: '능력 레벨 합계',
    sell: '매각 채수', loanRepay: '대출 상환 횟수', stars: '누적 별', earned: '누적 수입' };
  const missions = missionRows.map(([type, goal, a = 0], i) => ({
    text: type === 'own' ? `${buildings[a].name} ${goal}채 보유` :
      type === 'duelWin' ? `${districts[a].name} 대결 승리` : `${labels[type]} ${fmt(goal)} 달성`,
    type, a, goal, cash: C.MISSION_CASH + floor(i / 6) * 5, gem: C.MISSION_GEM + floor(i / 12)
  }));
  const achievements = [
    ['total', 1], ['total', 10], ['total', 50], ['total', 100], ['total', 300], ['tap', 100],
    ['tap', 1000], ['collect', 50], ['collect', 500], ['repair', 10], ['repair', 100], ['talk', 30],
    ['hire', 4], ['hire', 8], ['staffLv', 10], ['remodel', 5], ['remodel', 10], ['auctionWin', 10],
    ['income', 1e9], ['income', 1e18], ['income', 1e25], ['fame', 1000], ['ability', 30], ['stars', 1],
    ['hire', 16], ['hire', 28]
  ].map(([type, goal], i) => ({ id: 'h' + i, text: `${labels[type]} ${fmt(goal)} 달성`, type, goal, gem: C.ACH_GEM + floor(i / 6) }));
  const daily = [1, 2, 2, 3, 3, 5, 10].map((gem, i) => ({ day: i + 1, gem, cash: 60 * (i + 1) }));
  const titles = ['초보 임대인', '골목 주인', '동네 유지', '상가 부자', '건물주', '부동산 거물', '도시 설계자', '신도시 회장', '우주 투자자', '별들의 주인']
    .map((name, i) => ({ name, fameReq: [0, 5, 15, 40, 80, 150, 300, 600, 1000, 2000][i] }));
  const skins = [['gold', '금빛 테두리', 3], ['petal', '벚꽃 날리는 동네', 3], ['neon', '네온 밤거리', 4], ['fire', '반딧불 저녁', 5], ['xmas', '크리스마스 불빛', 5],
    ['leaf', '단풍 드는 동네', 6], ['bubble', '비눗방울 놀이터', 7], ['star', '별빛 산책', 8], ['rainbow', '무지개 동네', 10], ['royal', '황금 도시', 12]].map(([id, name, cost], i) => ({ i, id, name, cost }));
  G.DATA = { districts, buildings, staff, abilities, missions, achievements, daily, titles, pairs, events, skins };

  function fmt(n) {
    if (!Number.isFinite(n)) return '0';
    const sign = n < 0 ? '-' : '', units = ['', '만', '억', '조', '경', '해', '자', '양', '구', '간'];
    let x = floor(min(C.MAX, Math.abs(n))), i = 0, parts = [];
    while (x >= 10000 && i < units.length - 1) { x /= 10000; i++; }
    for (let k = 0; k < 2 && i >= 0; k++, i--) {
      const v = floor(x + 1e-9);
      if (v > 0) parts.push(String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + units[i]);
      x = (x - v) * 10000;
    }
    return sign + (parts.join(' ') || '0');
  }
  const mapIds = (list, fn) => Object.fromEntries(list.map(x => [x.id, fn(x)]));
  const freshBuilding = () => ({ count: 0, lv: 1, elapsed: 0, stack: 0, pending: 0, happy: C.HAPPY, repair: -1, talk: false });
  const freshAuction = () => ({ phase: 0, b: 0, price: 0, base: 0, timer: 0, leader: -1, limits: [0, 0, 0] });
  const freshDuel = () => ({ active: false, d: 0, left: 0, me: 0, enemy: 0, rate: 0, boost: 0, stop: 0, cd: [0, 0, 0] });
  /* ---------- 매주 저절로 바뀌는 도전 ---------- */
  const WEEK = [['collect', 3000, 'rent', .1], ['tap', 400, 'tap', .3], ['repair', 50, 'happy', .2], ['talk', 25, 'talk', .3], ['buy', 80, 'buy', .03], ['remodel', 12, 'remodel', .1],
    ['auctionWin', 1, 'auction', .2], ['event', 5, 'fame', .2], ['c0', 1500, 'rent0', .3], ['c1', 1500, 'rent1', .3], ['c2', 1500, 'rent2', .3], ['c3', 1500, 'rent3', .3], ['staffUp', 1, 'offline', .1]];
  const TIERS = [[1, 15, 1], [4, 25, 1], [10, 40, 2]];            // 목표 배수, 보석, 훈장
  const RIVALS = [['금태산 회장', 1.25], ['골디', 1], ['백은결', .82], ['진해성', .66], ['송재빠름', .5], ['나기준', .36], ['골목 상인회', .24], ['새내기 건물주', .12]];
  const RANK_GEM = [60, 40, 30, 20, 15, 10, 8, 6, 5];
  const COUNT = ['collect', 'tap', 'repair', 'talk', 'buy', 'remodel', 'auctionWin', 'event', 'staffUp', 'c0', 'c1', 'c2', 'c3', 'c4', 'c5'];
  const SCORE = { collect: .02, tap: .3, repair: 3, talk: 12, buy: 2, remodel: 10, auctionWin: 40, event: 25, staffUp: 15 };
  const WEEK_MS = 604800000, weekOf = now => floor((time(now) + 9 * 3600000 + 3 * 86400000) / WEEK_MS); // 월요일 0시(한국 시각)에 바뀜
  const freshWeek = (w, base) => ({ w, base, got: 0, c: Object.fromEntries(COUNT.map(k => [k, 0])) });
  const bump = (s, k, n = 1) => { s.week.c[k] += n; };
  const weekKind = s => WEEK[(s.week.w + 33) % 52 % 13];
  function weekInfo(s, now) {
    let [key, g] = weekKind(s), swap = null;
    if (key[0] === 'c' && key.length === 2 && +key[1] > s.district) { key = 'c' + s.district; swap = districts[s.district].name; }
    if (key === 'staffUp' && Object.values(s.staff).every(x => x.lv >= C.STAFF_MAX)) { key = 'talk'; g = 25; }
    const have = s.week.c[key], i = min(s.week.got, TIERS.length - 1), t = TIERS[i], end = (s.week.w + 1) * WEEK_MS - 9 * 3600000 - 3 * 86400000;
    return { no: (s.week.w + 33) % 52, key, swap, have, tier: i, all: s.week.got >= TIERS.length, goal: g * t[0], gem: t[1], token: t[2], can: s.week.got < TIERS.length && have >= g * t[0], left: max(0, end - time(now)) };
  }
  function claimWeek(s, now) {
    const q = weekInfo(s, now); if (!q.can) return fail('아직 다 못 했어요');
    s.week.got++; s.gem = money(s.gem + q.gem); s.token = money(s.token + q.token); return ok(q);
  }
  const weekScore = s => floor(Object.keys(SCORE).reduce((v, k) => v + s.week.c[k] * SCORE[k], 0) + s.week.got * 150);
  const jitter = (w, i) => { const x = Math.sin(w * 127.1 + i * 311.7) * 43758.5453; return 0.88 + (x - floor(x)) * 0.24; };
  function ranking(s, now, final) {
    const part = final ? 1 : clamp(1 - weekInfo(s, now).left / WEEK_MS, 0.01, 1);
    const list = RIVALS.map(([name, f], i) => ({ name, pts: floor(s.week.base * f * jitter(s.week.w, i) * pow(part, 0.9)) })).concat({ name: '우리 회사', me: true, pts: weekScore(s) });
    return list.sort((a, b) => b.pts - a.pts || (b.me ? 1 : -1)).map((x, i) => ({ ...x, rank: i + 1, gem: RANK_GEM[i] }));
  }
  // 주가 바뀌면 순위를 정하고 새 도전을 연다
  function weekSync(s, now) {
    const w = weekOf(now); if (w <= s.week.w) return null;
    let out = null; const pts = weekScore(s);
    if (s.week.w > 0 && pts > 0) {
      const me = ranking(s, now, true).find(x => x.me); s.gem = money(s.gem + me.gem); s.rec.top = max(s.rec.top, pts);
      s.rec.hist = s.rec.hist.slice(1).concat(pts); s.lastWeek = { rank: me.rank, pts, gem: me.gem }; out = { ...s.lastWeek };
    }
    s.week = freshWeek(w, s.rec.hist[5] ? max(1500, s.rec.hist[5] * 0.95) : 5000); return out;
  }
  function buySkin(s, i) {
    const k = skins[i]; if (!k || s.skins[k.id]) return fail('이미 있어요');
    if (s.token < k.cost) return fail('훈장이 모자라요');
    s.token -= k.cost; s.skins[k.id] = true; s.skin = i; return ok({ i });
  }
  const setSkin = (s, i) => { s.skin = i >= 0 && skins[i] && s.skins[skins[i].id] ? i : -1; return ok(); };
  const freshEvent = () => ({ k: -1, left: 0, act: 0, fixed: false });
  function newState(now) {
    const bs = buildings.map(freshBuilding); bs[0].count = 1; // 할머니가 물려준 빌라
    return { version: 3, week: freshWeek(0, 0), token: 0, skin: -1, skins: mapIds(skins, () => false), rec: { best: 0, run: 0, ok: true, top: 0, hist: [0, 0, 0, 0, 0, 0] }, lastWeek: { rank: 0, pts: 0, gem: 0 }, seenWeek: 0, event: freshEvent(), eventTimer: 0, lastEvent: -1, quest: { n: -1, base: 0 }, last: time(now), cash: C.START, gem: 0, fame: 0, debt: 0, earned: 0, monthIncome: 0,
      days: 0, district: 0, stars: 0, speed: 1, buildings: bs, market: districts.map(() => 100),
      staff: mapIds(staff, () => ({ lv: 0, trust: 0, assigned: false, ready: false })), abilities: mapIds(abilities, () => 0),
      won: districts.map(() => false), ach: mapIds(achievements, () => false), missionIndex: 0, missionReady: false,
      stats: { collect: 0, tap: 0, repair: 0, talk: 0, auctionWin: 0, sell: 0, loanRepay: 0, event: 0 },
      lastTap: -1, combo: 0, lastDaily: -1, dailyIndex: 0, marketTimer: 0, auctionTimer: 0,
      collectTimer: 0, repairTimer: 0, auction: freshAuction(), duel: freshDuel() };
  }
  function restore(base, v) {
    if (typeof base === 'number') return clamp(num(v, base), base < 0 ? -1 : 0, C.MAX);
    if (typeof base === 'boolean') return typeof v === 'boolean' ? v : base;
    if (!v || typeof v !== 'object') return base;
    for (const k of Object.keys(base)) if (Object.prototype.hasOwnProperty.call(v, k)) base[k] = restore(base[k], v[k]);
    return base;
  }
  function load(json, now) {
    const t = time(now);
    try {
      const s = restore(newState(t), typeof json === 'string' ? JSON.parse(json) : json);
      s.last = min(t, s.last); s.district = min(5, floor(s.district)); if (s.won[4]) s.district = 5; s.missionIndex = min(1e6, floor(s.missionIndex));
      if (s.version < 2) { s.stars = s.stars > 30 ? max(30, floor(Math.log10(s.stars) * 5.25)) : s.stars; s.version = 2; } // 예전 별은 새 기준으로
      if (s.version < 3) { s.version = 3; s.rec.ok = s.district === 0; if (s.missionIndex >= 48) s.missionIndex = 48; }
      s.skin = skins[s.skin] && s.skins[skins[s.skin].id] ? s.skin : -1; s.week.w = floor(s.week.w); s.week.got = min(3, floor(s.week.got));
      if (!events[s.event.k] || !(s.event.left > 0)) s.event = freshEvent();
      s.dailyIndex = floor(s.dailyIndex) % 7; s.lastDaily = floor(s.lastDaily); s.gem = floor(s.gem); s.stars = floor(s.stars);
      abilities.forEach(a => s.abilities[a.id] = min(a.max, floor(s.abilities[a.id])));
      s.speed = clamp(floor(s.speed), 1, 1 + s.abilities.a7);
      let slots = slotsOf(s);
      Object.values(s.staff).forEach(x => {
        x.lv = min(C.STAFF_MAX, floor(x.lv)); x.trust = min(C.TRUST[2], x.trust);
        x.assigned = !!(x.lv && x.assigned && slots-- > 0);
      });
      s.market = s.market.map(x => clamp(x, C.MARKET_MIN, C.MARKET_MAX));
      s.buildings.forEach((x, i) => {
        x.count = min(10000, floor(x.count)); x.lv = clamp(floor(x.lv), 1, C.REMODEL_MAX);
        x.happy = min(100, x.happy); x.stack = min(C.STACK, floor(x.stack)); x.elapsed %= period(s, i);
        if (!x.count) s.buildings[i] = freshBuilding();
        else { if (!x.stack) x.pending = 0; x.repair = x.repair < 0 ? -1 : min(C.REPAIR_TIMEOUT, x.repair); }
      });
      const a = s.auction, d = s.duel;
      if (![1, 2].includes(a.phase) || !valid(a.b) || !a.price || !a.base || !Number.isInteger(a.leader) ||
          a.leader < -1 || a.leader > 3 || buildings[a.b].d > s.district) s.auction = freshAuction();
      else a.timer = min(a.timer, a.phase === 1 ? C.AUCTION_OFFER : C.AUCTION_STEP);
      if (!d.active || !valid(d.d, 6) || !d.left || !d.rate || d.d > s.district) s.duel = freshDuel();
      else { d.left = min(C.DUEL_TIME, d.left); d.cd = d.cd.map(x => min(C.DUEL_CD, x)); d.boost = min(C.DUEL_BOOST, d.boost); d.stop = min(C.DUEL_STOP, d.stop); }
      s.marketTimer %= C.MARKET_INTERVAL; s.auctionTimer %= C.AUCTION_INTERVAL;
      return s;
    } catch (_) { return newState(t); }
  }
  const save = s => JSON.stringify(s);
  const slotsOf = s => C.SLOTS + C.SLOT_ADD * s.abilities.a6;
  const staffDef = id => staff.find(x => x.id === id);
  const effect = (s, i) => { const x = s.staff['s' + i]; return x.assigned && x.lv ? C.STAFF_EFFECT[i] * (1 + (x.lv - 1) * C.STAFF_GROW) : 0; };
  // 새 직원들의 도움: 같은 종류끼리 더한다
  const paired = (s, p) => s.staff[p.a].assigned && s.staff[p.b].assigned;
  const perk = (s, kind) => perks.reduce((v, [d]) => { const x = s.staff[d.id]; return d.kind === kind && x.assigned && x.lv ? v + d.amt * (1 + (x.lv - 1) * C.STAFF_GROW) : v; }, 0) +
    pairs.reduce((v, p) => p.kind === kind && paired(s, p) ? v + p.amt : v, 0) + (s.event && s.event.k >= 0 && !s.event.fixed ? events[s.event.k].fx[kind] || 0 : 0) + (s.week && s.week.w && weekKind(s)[2] === kind ? weekKind(s)[3] : 0);
  const period = (s, b) => buildings[b].period * (1 - min(0.8, effect(s, 7) * C.PERIOD_CUT / C.STAFF_EFFECT[7] + perk(s, 'period')));
  const fameAdd = (s, n) => s.fame = money(s.fame + n * (n > 0 ? 1 + effect(s, 2) + perk(s, 'fame') : 1));
  function earn(s, n) {
    n = money(n); s.cash = money(s.cash + n); s.earned = money(s.earned + n); s.monthIncome = money(s.monthIncome + n);
    return n;
  }
  const reserved = s => s.auction.phase === 2 && s.auction.leader === 3 ? s.auction.price : 0;
  const available = s => max(0, s.cash - reserved(s));
  const owned = (s, b) => valid(b) && s.buildings[b].count > 0;
  const marketPrice = (s, b) => buildings[b].price * s.market[buildings[b].d] / 100;
  const series = (s, b, start, n) => marketPrice(s, b) * pow(C.MULT, start) * (pow(C.MULT, n) - 1) / (C.MULT - 1);
  function buyCost(s, b, n = 1) {
    if (!valid(b) || !Number.isSafeInteger(n) || n < 1) return Infinity;
    return Math.ceil(series(s, b, s.buildings[b].count, n) * (1 - min(C.DISCOUNT_CAP + (s.event && s.event.k === 4 ? 0.12 : 0), effect(s, 4) + perk(s, 'buy') + s.abilities.a3 * C.AB_BUY)));
  }
  function maxBuy(s, b) {
    if (!valid(b) || buildings[b].d > s.district) return 0;
    let lo = 0, hi = 1;
    while (buyCost(s, b, hi) <= available(s)) hi *= 2;
    while (hi - lo > 1) { const m = floor((lo + hi) / 2); if (buyCost(s, b, m) <= available(s)) lo = m; else hi = m; }
    return lo;
  }
  function rentOf(s, b) {
    if (!owned(s, b)) return 0;
    const x = s.buildings[b], mult = pow(C.MILESTONE_MULT, C.MILESTONES.filter(n => x.count >= n).length);
    return money(buildings[b].rent * x.count * mult * pow(C.REMODEL_MULT + effect(s, 5), x.lv - 1) *
      (C.HAPPY_MIN + (C.HAPPY_MAX - C.HAPPY_MIN) * x.happy / 100) * (1 + s.abilities.a0 * C.AB_RENT) * max(0.2, 1 + perk(s, 'rent') + perk(s, 'rent' + buildings[b].d)) * (1 + s.stars * C.STAR_BONUS));
  }
  const perSec = s => money(buildings.reduce((v, b) => v + rentOf(s, b.id) / period(s, b.id), 0));
  const remodelCost = (s, b) => !owned(s, b) || s.buildings[b].lv >= C.REMODEL_MAX ? Infinity :
    Math.ceil(buildings[b].price * C.REMODEL_COST * pow(C.REMODEL_GROW, s.buildings[b].lv - 1) * (1 - min(0.8, effect(s, 5) + perk(s, 'remodel'))));
  const netWorth = s => money(s.cash + s.buildings.reduce((v, x, i) => v + (x.count ? series(s, i, 0, x.count) * C.SELL : 0), 0) - s.debt);
  const creditLimit = s => money(netWorth(s) * C.CREDIT + s.fame * C.FAME_CREDIT);
  const title = s => titles.filter(x => s.fame >= x.fameReq).pop().name;
  const starsGain = s => s.earned > C.STAR_UNIT ? max(0, floor((Math.log10(s.earned) - 12) * C.STAR_RATE)) : 0;
  function buy(s, b, n = 1) {
    if (!valid(b) || buildings[b].d > s.district) return fail('미해금 건물');
    if (n === 'max') n = maxBuy(s, b);
    const cost = buyCost(s, b, n);
    if (cost > available(s)) return fail('현금 부족 또는 잘못된 수량');
    s.cash -= cost; s.buildings[b].count += n; bump(s, 'buy', n); fameAdd(s, n * C.BUY_FAME); return ok({ b, n, cost });
  }
  function sell(s, b, n = 1) {
    if (!owned(s, b) || !Number.isSafeInteger(n) || n < 1 || n > s.buildings[b].count) return fail('보유 수량 부족');
    const x = s.buildings[b], cash = money(floor(series(s, b, x.count - n, n) * C.SELL));
    x.count -= n; s.cash = money(s.cash + cash); s.stats.sell += n;
    if (!x.count) s.buildings[b] = freshBuilding();
    return ok({ b, n, cash });
  }
  function remodel(s, b) {
    const cost = remodelCost(s, b);
    if (!Number.isFinite(cost)) return fail('리모델링 불가');
    if (available(s) < cost) return fail('현금 부족');
    s.cash -= cost; bump(s, 'remodel'); return ok({ b, cost, lv: ++s.buildings[b].lv });
  }
  function collect(s, b) {
    if (!owned(s, b) || !s.buildings[b].stack) return fail('미수금 없음');
    const x = s.buildings[b], cash = earn(s, x.pending), stack = x.stack;
    x.pending = x.stack = 0; s.stats.collect++; bump(s, 'collect'); bump(s, 'c' + buildings[b].d); return ok({ b, cash, stack });
  }
  function collectAll(s) {
    if (!s.abilities.a5) return fail('능력 미해금');
    const items = buildings.map(b => collect(s, b.id)).filter(x => x.ok);
    return items.length ? ok({ items, cash: money(items.reduce((v, x) => v + x.cash, 0)) }) : fail('미수금 없음');
  }
  function repair(s, b) {
    if (!owned(s, b) || s.buildings[b].repair < 0) return fail('수리 요청 없음');
    const x = s.buildings[b], cost = Math.ceil(rentOf(s, b) * C.REPAIR_COST);
    if (available(s) < cost) return fail('현금 부족');
    s.cash -= cost; x.repair = -1; x.happy = min(100, x.happy + C.REPAIR_GAIN);
    fameAdd(s, C.REPAIR_FAME); s.stats.repair++; bump(s, 'repair'); return ok({ b, cost, happy: x.happy });
  }
  function answerTalk(s, b, result) {
    if (!owned(s, b) || !s.buildings[b].talk || !result || typeof result !== 'object') return fail('상담 불가');
    const boost = v => num(v) * (v > 0 ? 1 + effect(s, 6) + perk(s, 'talk') : 1), x = s.buildings[b];
    const cash = clamp(boost(result.cash), -available(s), C.MAX), gem = max(-s.gem, Math.trunc(boost(result.gem)));
    if (cash > 0) earn(s, cash); else s.cash += cash;
    x.happy = clamp(x.happy + boost(result.happy), 0, 100); fameAdd(s, boost(result.fame));
    s.gem = money(s.gem + gem); x.talk = false; s.stats.talk++; bump(s, 'talk'); return ok({ b, cash, gem, happy: x.happy, fame: s.fame });
  }
  function tap(s, now) {
    const t = time(now), crit = rand() < C.CRIT + perk(s, 'crit');
    s.combo = s.lastTap >= 0 && t >= s.lastTap && t - s.lastTap <= C.COMBO_MS ? min(C.COMBO_MAX, s.combo + C.COMBO_STEP) : 1;
    s.lastTap = t; s.stats.tap++; bump(s, 'tap');
    const cash = earn(s, (perSec(s) * C.TAP_RATE + C.TAP_BASE * (1 + s.stars * C.STAR_BONUS)) *
      (1 + s.abilities.a1 * C.AB_TAP) * (1 + effect(s, 2) + perk(s, 'tap')) * s.combo * (crit ? C.CRIT_MULT : 1));
    return ok({ cash, crit, combo: s.combo });
  }
  function loan(s, amt) {
    if (!positive(amt) || amt > creditLimit(s) - s.debt || amt > C.MAX - s.cash) return fail('대출 한도 초과');
    s.debt += amt; s.cash += amt; return ok({ amt, debt: s.debt });
  }
  function repay(s, amt) {
    if (!positive(amt) || !s.debt) return fail('상환 불가');
    amt = min(amt, s.debt); if (amt > available(s)) return fail('현금 부족');
    s.cash -= amt; s.debt -= amt; s.stats.loanRepay++; return ok({ amt, debt: s.debt });
  }
  function startAuction(s) {
    const a = s.auction; if (a.phase !== 1) return fail('경매 제안 없음');
    a.phase = 2; a.timer = C.AUCTION_STEP; return ok({ b: a.b, price: a.price });
  }
  function bid(s) {
    const a = s.auction;
    if (a.phase !== 2 || a.leader === 3) return fail('입찰 불가');
    const price = a.leader < 0 ? a.price : Math.ceil(a.price * C.AUCTION_RISE);
    if (price > s.cash) return fail('현금 부족');
    a.price = price; a.leader = 3; return ok({ price });
  }
  function passAuction(s) {
    if (!s.auction.phase) return fail('경매 없음');
    s.auction = freshAuction(); return ok({ won: false });
  }
  function auctionStep(s, ev) {
    const a = s.auction, price = a.leader < 0 ? a.price : Math.ceil(a.price * C.AUCTION_RISE);
    const rivals = [0, 1, 2].filter(i => i !== a.leader && a.limits[i] >= price);
    if (a.phase === 2 && rivals.length) {
      a.leader = pick(rivals); a.price = price; a.timer += C.AUCTION_STEP;
      ev.push({ type: 'auctionTick', b: a.b, price, leader: a.leader }); return;
    }
    const won = a.phase === 2 && a.leader === 3 && s.cash >= a.price;
    let gem = 0, remodel = 0;
    if (won) {
      s.cash -= a.price; const x = s.buildings[a.b]; x.count++; s.stats.auctionWin++; bump(s, 'auctionWin'); fameAdd(s, C.AUCTION_FAME);
      if (x.lv < C.REMODEL_MAX && rand() < C.AUCTION_REMODEL) { x.lv++; remodel = 1; }
      else { gem = Math.round(C.AUCTION_GEM * (1 + effect(s, 6) + perk(s, 'auction'))); s.gem = money(s.gem + gem); }
    }
    ev.push({ type: 'auctionEnd', b: a.b, price: a.price, won, gem, remodel }); s.auction = freshAuction();
  }
  function canDuel(s, d) {
    if (!valid(d, 6) || d > s.district || s.won[d] || s.duel.active) return fail('대결 불가');
    if (s.fame < districts[d].fameReq) return fail('평판 부족');
    if (!buildings.filter(b => b.d === d).every(b => owned(s, b.id))) return fail('구역 건물 6종 필요');
    return ok();
  }
  function startDuel(s, d) {
    const check = canDuel(s, d); if (!check.ok) return check;
    const rate = buildings.filter(b => b.d === d).reduce((v, b) => v + b.rent / b.period, 0) * C.DUEL_RATE[d];
    s.duel = { ...freshDuel(), active: true, d, left: C.DUEL_TIME, rate }; return ok({ d, rate });
  }
  function duelTap(s) {
    const d = s.duel; if (!d.active) return fail('대결 없음');
    const score = perSec(s) * C.DUEL_TAP * (d.boost > 0 ? 2 : 1); d.me += score; return ok({ score });
  }
  function duelSkill(s, i) {
    const d = s.duel; if (!d.active || !valid(i, 3) || d.cd[i] > 0) return fail('기술 사용 불가');
    d.cd[i] = C.DUEL_CD;
    if (i === 0) d.boost = C.DUEL_BOOST;
    if (i === 1) d.me += perSec(s) * C.DUEL_BURST;
    if (i === 2) d.stop = C.DUEL_STOP;
    return ok({ i, cd: d.cd[i] });
  }
  function unlocked(s, def) {
    const { type, v } = def.unlock;
    return type === 'building' ? owned(s, v) : type === 'fame' ? s.fame >= v : type === 'district' ? s.district >= v : s.gem >= v;
  }
  const staffCost = (s, id) => !staffDef(id) || s.staff[id].lv >= C.STAFF_MAX ? Infinity :
    s.staff[id].lv ? C.STAFF_LEVEL_COST * s.staff[id].lv : staffDef(id).gemCost;
  const staffTrustStage = (s, id) => staffDef(id) ? C.TRUST.filter(v => s.staff[id].trust >= v).length : 0;
  function hire(s, id) {
    const def = staffDef(id);
    if (!def || s.staff[id].lv || !unlocked(s, def)) return fail('고용 불가');
    if (s.gem < def.gemCost) return fail('보석 부족');
    s.gem -= def.gemCost; s.staff[id].lv = 1; return ok({ id, cost: def.gemCost });
  }
  function levelStaff(s, id) {
    const cost = staffCost(s, id);
    if (!staffDef(id) || !s.staff[id].lv || s.gem < cost) return fail('직원 레벨 상승 불가');
    s.gem -= cost; bump(s, 'staffUp'); return ok({ id, cost, lv: ++s.staff[id].lv });
  }
  function gift(s, id) {
    if (!staffDef(id) || !s.staff[id].lv || s.gem < C.GIFT_COST || staffTrustStage(s, id) === 3) return fail('선물 불가');
    s.gem -= C.GIFT_COST; s.staff[id].trust = min(C.TRUST[2], s.staff[id].trust + C.GIFT_TRUST);
    return ok({ id, stage: staffTrustStage(s, id), trust: s.staff[id].trust });
  }
  function assign(s, id) {
    if (!staffDef(id) || !s.staff[id].lv || s.staff[id].assigned) return fail('배치 불가');
    if (Object.values(s.staff).filter(x => x.assigned).length >= slotsOf(s)) return fail('자리 부족');
    s.staff[id].assigned = true; return ok({ id });
  }
  function unassign(s, id) {
    if (!staffDef(id) || !s.staff[id].assigned) return fail('배치된 직원 없음');
    s.staff[id].assigned = false; return ok({ id });
  }
  function upAbility(s, id) {
    const a = abilities.find(x => x.id === id); if (!a || s.abilities[id] >= a.max) return fail('능력 강화 불가');
    const cost = a.cost(s.abilities[id]); if (s.gem < cost) return fail('보석 부족');
    s.gem -= cost; return ok({ id, cost, lv: ++s.abilities[id] });
  }
  function progress(s, m) {
    switch (m.type) {
      case 'own': return s.buildings[m.a].count;
      case 'total': return s.buildings.reduce((v, x) => v + x.count, 0);
      case 'remodel': return max(0, ...s.buildings.map(x => x.count ? x.lv : 0));
      case 'hire': return Object.values(s.staff).filter(x => x.lv).length;
      case 'staffLv': return max(...Object.values(s.staff).map(x => x.lv));
      case 'income': return perSec(s);
      case 'duelWin': return +s.won[m.a];
      case 'ability': return Object.values(s.abilities).reduce((a, b) => a + b, 0);
      case 'fame': case 'stars': case 'earned': return s[m.type];
      default: return s.stats[m.type] || 0;
    }
  }
  const rewardCash = (s, seconds) => money(max(C.TAP_BASE, perSec(s)) * seconds);
  // 정해진 목표를 마친 뒤에는 도전 목표가 끝없이 이어진다
  const QUESTS = [['collect', 150], ['more', 20], ['repair', 15], ['auctionWin', 1], ['fameUp', 80], ['tap', 150], ['talk', 10], ['event', 2]];
  function missionDef(s, i) {
    if (i < missions.length) return missions[i];
    const n = i - missions.length, [type, g] = QUESTS[n % QUESTS.length];
    return { type, a: 0, goal: Math.ceil(g * (1 + min(3, floor(n / QUESTS.length) * 0.25))), quest: n + 1, text: '도전 목표', cash: 60, gem: 8 };
  }
  const questNow = (s, t) => t === 'more' ? s.buildings.reduce((v, x) => v + x.count, 0) : t === 'fameUp' ? floor(s.fame) : s.stats[t] || 0;
  function mission(s) {
    const i = s.missionIndex, m = missionDef(s, i);
    if (m.quest && s.quest.n !== i) s.quest = { n: i, base: questNow(s, m.type) };
    const now = m.quest ? max(0, questNow(s, m.type) - s.quest.base) : progress(s, m); return { i, text: m.text, now, goal: m.goal, done: now >= m.goal, cash: rewardCash(s, m.cash), gem: m.gem };
  }
  function claimMission(s) {
    const m = mission(s); if (!m || !m.done) return fail('미션 미완료');
    earn(s, m.cash); s.gem = money(s.gem + m.gem); s.missionIndex++; s.missionReady = false; return ok(m);
  }
  function claimAch(s, id) {
    const a = achievements.find(x => x.id === id);
    if (!a || s.ach[id] || progress(s, a) < a.goal) return fail('업적 보상 수령 불가');
    s.ach[id] = true; s.gem = money(s.gem + a.gem); return ok({ id, gem: a.gem });
  }
  function claimDaily(s, now) {
    const day = floor((time(now) + C.DAILY_OFFSET) / C.DAILY_MS);
    if (day <= s.lastDaily) return fail('오늘 보상 수령 완료');
    if (day > s.lastDaily + 1) s.dailyIndex = 0;
    const r = daily[s.dailyIndex], cash = earn(s, rewardCash(s, r.cash));
    s.lastDaily = day; s.dailyIndex = (s.dailyIndex + 1) % 7; s.gem = money(s.gem + r.gem); return ok({ ...r, cash });
  }
  const offlineQuotes = new WeakMap();
  function offline(s, now) {
    const t = time(now), limit = (C.OFFLINE_HOURS + C.OFFLINE_ADD * s.abilities.a2) * 3600;
    const seconds = clamp((t - s.last) / 1000, 0, limit), rate = min(1, C.OFFLINE_RATE + effect(s, 7) + perk(s, 'offline'));
    const cash = money(perSec(s) * seconds * rate);
    offlineQuotes.set(s, { last: s.last, t, seconds, cash }); return ok({ seconds, cash, rate, limit });
  }
  function claimOffline(s) {
    const q = offlineQuotes.get(s);
    if (!q || q.last !== s.last || !q.seconds) return fail('오프라인 보상 없음');
    offlineQuotes.delete(s); s.last = q.t; earn(s, q.cash); return ok({ seconds: q.seconds, cash: q.cash });
  }
  function redevelop(s) {
    const gain = starsGain(s);
    if (s.district < C.REDEV_DISTRICT || !gain || s.duel.active || s.auction.phase === 2) return fail('재개발 불가');
    const keep = { stars: money(s.stars + gain), staff: s.staff, abilities: s.abilities, ach: s.ach,
      gem: s.gem, lastDaily: s.lastDaily, dailyIndex: s.dailyIndex, speed: s.speed, week: s.week, token: s.token, skin: s.skin, skins: s.skins,
      lastWeek: s.lastWeek, seenWeek: s.seenWeek, rec: { ...s.rec, run: 0, ok: true } };
    offlineQuotes.delete(s); Object.assign(s, newState(s.last), keep); return ok({ gain, stars: s.stars });
  }
  function setSpeed(s, n) {
    if (![1, 2, 3].includes(n) || n > 1 + s.abilities.a7) return fail('배속 사용 불가');
    s.speed = n; return ok({ speed: n });
  }
  function tick(s, dt, now) {
    const ev = []; let remaining = clamp(num(dt), 0, C.MAX_TICK) * s.speed;
    s.last = max(s.last, time(now));
    while (remaining > 1e-9) {
      const a = s.auction, d = s.duel, monthLeft = (C.MONTH - s.days % C.MONTH) * C.DAY;
      const h = min(remaining, 1, monthLeft, a.phase && a.timer > 0 ? a.timer : Infinity, d.active ? d.left : Infinity);
      remaining -= h; s.days += h / C.DAY; if (!s.won[4]) s.rec.run += h / max(1, s.speed);
      const autoC = effect(s, 0), autoR = effect(s, 1);
      s.collectTimer += h; s.repairTimer += h;
      const doC = autoC && s.collectTimer >= C.AUTO_COLLECT / autoC, doR = autoR && s.repairTimer >= C.AUTO_REPAIR / autoR;
      if (doC || !autoC) s.collectTimer = 0;
      if (doR || !autoR) s.repairTimer = 0;
      const held = [];
      s.buildings.forEach((x, b) => {
        if (!x.count) return;
        held.push(b); x.elapsed += h; const p = period(s, b);
        while (x.elapsed + 1e-9 >= p) {
          x.elapsed = max(0, x.elapsed - p);
          if (x.stack < C.STACK) {
            x.stack++; x.pending = money(x.pending + rentOf(s, b));
            ev.push({ type: 'rentReady', b, stack: x.stack, cash: x.pending });
          }
        }
        if (doC && x.stack) ev.push({ type: 'collected', ...collect(s, b), auto: true });
        if (x.repair >= 0) {
          x.repair += h;
          if (doR) { const r = repair(s, b); if (r.ok) ev.push({ type: 'repair', ...r, auto: true }); }
          if (x.repair >= C.REPAIR_TIMEOUT) {
            x.repair = -1; x.happy = max(0, x.happy - C.REPAIR_LOSS * max(0, 1 - C.AB_HAPPY * s.abilities.a4 - perk(s, 'happy')));
            ev.push({ type: 'repairLate', b, happy: x.happy });
          }
        }
      });
      for (const type of ['repair', 'talk']) {
        const repairEvent = type === 'repair', interval = repairEvent ? C.REPAIR_INTERVAL : C.TALK_INTERVAL;
        if (!held.length || rand() >= 1 - Math.exp(-h / interval)) continue;
        const pool = held.filter(b => repairEvent ? s.buildings[b].repair < 0 : !s.buildings[b].talk);
        if (pool.length) { const b = pick(pool); s.buildings[b][type] = repairEvent ? 0 : true; ev.push({ type, b }); }
      }
      s.marketTimer += h;
      if (s.marketTimer >= C.MARKET_INTERVAL - 1e-9) {
        s.marketTimer = max(0, s.marketTimer - C.MARKET_INTERVAL);
        s.market = s.market.map(v => clamp(v + floor(rand() * (2 * C.MARKET_STEP + 1)) - C.MARKET_STEP, C.MARKET_MIN, C.MARKET_MAX));
        ev.push({ type: 'market', market: s.market.slice() });
      }
      if (a.phase) { a.timer -= h; if (a.timer <= 1e-9) auctionStep(s, ev); }
      s.auctionTimer += h;
      // 경매 목표를 받았으면 오래 기다리지 않게
      if (missionDef(s, s.missionIndex).type === 'auctionWin') s.auctionTimer = max(s.auctionTimer, C.AUCTION_INTERVAL * 0.7);
      if (s.auctionTimer >= C.AUCTION_INTERVAL && !s.auction.phase) {
        s.auctionTimer = 0; const purse = max(available(s), perSec(s) * 240, C.PRICE);
        const here = buildings.filter(x => x.d <= s.district && x.d >= s.district - 1 && marketPrice(s, x.id) * pow(C.MULT, s.buildings[x.id].count) * 0.7 <= purse).slice(-4);
        const can = here.length ? here : buildings.filter(x => x.d <= s.district && x.price * 0.7 <= purse).slice(-3), b = pick(can).id, base = marketPrice(s, b) * pow(C.MULT, s.buildings[b].count);
        s.auction = { ...freshAuction(), phase: 1, b, base, price: Math.ceil(base * C.AUCTION_START), timer: C.AUCTION_OFFER,
          limits: [0, 1, 2].map(() => base * (s.stats.auctionWin ? C.RIVAL_MIN + rand() * (C.RIVAL_MAX - C.RIVAL_MIN) : 0.45 + rand() * 0.25) / (1 + effect(s, 6) + perk(s, 'auction'))) };
        ev.push({ type: 'auctionOffer', b, price: s.auction.price });
      }
      if (d.active) {
        d.me += perSec(s) * (h + min(h, d.boost)); d.enemy += d.rate * max(0, h - d.stop);
        d.boost = max(0, d.boost - h); d.stop = max(0, d.stop - h); d.cd = d.cd.map(v => max(0, v - h)); d.left -= h;
        if (d.left <= 1e-9) {
          const won = d.me > d.enemy; d.active = false; d.left = 0;
          if (won) { s.won[d.d] = true; if (d.d === 4 && s.rec.ok && (!s.rec.best || s.rec.run < s.rec.best)) s.rec.best = s.rec.run; s.district = max(s.district, min(5, d.d + 1)); s.gem = money(s.gem + C.DUEL_GEM); fameAdd(s, C.DUEL_FAME); }
          ev.push({ type: 'duelEnd', d: d.d, won, me: d.me, enemy: d.enemy, gem: won ? C.DUEL_GEM : 0 });
        }
      }
      if (s.event.k >= 0) {
        s.event.left -= h;
        if (s.event.left <= 1e-9) { const q = events[s.event.k], miss = q.act && !s.event.fixed; if (!q.act) { s.stats.event++; bump(s, 'event'); }
          if (miss && q.id === 'pipe') s.buildings.forEach(x => { if (x.count) x.happy = max(0, x.happy - 10); });
          s.event = freshEvent(); ev.push({ type: 'eventEnd', k: q.i, miss: !!miss && q.id !== 'meteor' }); }
      } else if (s.missionIndex >= 6 && !d.active) {
        s.eventTimer += h / max(1, s.speed);
        if (s.eventTimer >= C.EVENT_INTERVAL) {
          s.eventTimer = 0; let k = floor(rand() * events.length); if (k === s.lastEvent) k = (k + 1) % events.length;
          s.lastEvent = k; s.event = { k, left: events[k].time * max(1, s.speed), act: 0, fixed: false }; ev.push({ type: 'eventStart', k });
        }
      }
      if (h + 1e-9 >= monthLeft) {
        s.days = Math.round(s.days / C.MONTH) * C.MONTH;
        const rate = 1 - min(0.8, effect(s, 3) + perk(s, 'tax')), tax = s.monthIncome * C.TAX * rate, interest = s.debt * C.INTEREST * rate;
        const paid = min(available(s), tax + interest); s.cash = max(0, s.cash - paid);
        ev.push({ type: 'month', month: s.days / C.MONTH, income: s.monthIncome, tax, interest, paid }); s.monthIncome = 0;
        if (Math.round(s.days) % 360 === 0) { s.gem = money(s.gem + C.YEAR_GEM); ev.push({ type: 'year', gem: C.YEAR_GEM }); }
      }
      for (const def of staff) {
        const id = def.id, x = s.staff[id];
        if (!x.lv && !x.ready && unlocked(s, def)) { x.ready = true; ev.push({ type: 'staffReady', id, stage: 0 }); }
        if (x.assigned) {
          const before = staffTrustStage(s, id); x.trust = min(C.TRUST[2], x.trust + h * C.TRUST_RATE);
          const stage = staffTrustStage(s, id); if (stage > before) ev.push({ type: 'staffReady', id, stage });
        }
      }
      const m = mission(s);
      if (m && m.done && !s.missionReady) { s.missionReady = true; ev.push({ type: 'missionDone', ...m }); }
      if (!m || !m.done) s.missionReady = false;
    }
    return ev;
  }
  // 정전·수도관·별똥별 누르기
  function eventTap(s) {
    const q = events[s.event.k]; if (!q || !q.act || s.event.fixed) return fail('지금은 누를 일이 없어요');
    s.event.act++; let gem = 0;
    if (q.id === 'meteor') { gem = 1; s.gem = money(s.gem + 1); }
    const done = s.event.act >= q.act;
    if (done) { s.event.fixed = true; s.event.left = min(s.event.left, 2.5); s.stats.event++; bump(s, 'event'); if (q.id !== 'meteor') { gem = 3; s.gem = money(s.gem + 3); fameAdd(s, 3); } }
    return ok({ done, gem, act: s.event.act });
  }
  Object.assign(G, { weekInfo, claimWeek, weekScore, ranking, weekSync, buySkin, setSkin, eventTap, missionDef, paired, newState, load, save, tick, buy, sell, remodel, collect, collectAll, repair, answerTalk, tap,
    loan, repay, startAuction, bid, passAuction, startDuel, duelTap, duelSkill, hire, levelStaff, gift, assign, unassign,
    upAbility, claimMission, claimAch, claimDaily, offline, claimOffline, redevelop, setSpeed, buyCost, maxBuy,
    rentOf, perSec, remodelCost, staffCost, slots: slotsOf, netWorth, creditLimit, title, mission, canDuel, starsGain, staffTrustStage, fmt });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
  else root.Game = G;
})(typeof globalThis !== 'undefined' ? globalThis : this);
