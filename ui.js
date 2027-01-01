(function () {
  'use strict';
  const G = Game, D = G.DATA, T = GameContent, $ = id => document.getElementById(id), KEY = 'rentday_v1';
  const won = n => { const t = G.fmt(n).split(' '); return '₩' + (t[0].endsWith('만') ? t[0] : t.join(' ')); }, ic = (k, c = 'ic') => `<svg class="${c} k-${k}" aria-hidden="true"><use href="#i-${k}"/></svg>`;
  const won2 = n => { const t = won(n).split(' '); return t[0].replace(/[^\d]/g, '').length >= 4 ? t[0] : t.join(' '); }; // 좁은 단추용: 큰 자리가 네 자리면 뒤는 생략
  const W = c => c.replace(/</g, '&lt;');
  let s, D0 = 0, tab = null, qty = 1, hist = D.districts.map(() => [100]), html = {}, queue = [], modal = null, muted = false, offline0 = 0, lastMonth = null, holding = false;
  const now = () => Date.now();
  // 받침에 맞춰 조사 고르기
  const j = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };

  /* ---------- 저장 ---------- */
  const store = { get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }, del(k) { try { localStorage.removeItem(k); } catch (_) {} } };
  let wiped = false;
  const save = () => { if (!wiped && s && s.intro) store.set(KEY, G.save(s)); };

  /* ---------- 소리 ---------- */
  let ac;
  function beep(list, type = 'sine', vol = 0.06) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      list.forEach(([f, at, len]) => {
        const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
        o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + len);
      });
    } catch (_) {}
  }
  /* 배경 음악: 동네마다 다른 느린 반복 연주를 그 자리에서 만든다 */
  let music = store.get('rentday_bgm') !== '0', bgmT = 0, bgmN = 0, bgmG = null;
  const SONG = [
    { bpm: 92, ch: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], mel: [7, -1, 9, 11, -1, 7, 4, -1, 12, -1, 11, 9, -1, 7, -1, -1], root: 60 },
    { bpm: 104, ch: [[0, 4, 7, 10], [5, 9, 12, 15], [2, 5, 9, 12], [7, 11, 14, 17]], mel: [12, -1, 10, 7, -1, 9, -1, 7, 5, -1, 7, 9, 10, -1, -1, 7], root: 58 },
    { bpm: 84, ch: [[0, 3, 7, 10], [8, 12, 15, 19], [5, 8, 12, 15], [7, 10, 14, 17]], mel: [12, -1, -1, 10, -1, 7, -1, 8, -1, -1, 7, -1, 3, -1, 5, -1], root: 57 },
    { bpm: 96, ch: [[0, 4, 7, 9], [7, 11, 14, 16], [5, 9, 12, 14], [0, 4, 7, 9]], mel: [9, -1, 7, -1, 4, 7, -1, 9, 12, -1, -1, 9, 7, -1, 4, -1], root: 62 },
    { bpm: 70, ch: [[0, 7, 11, 16], [9, 16, 19, 24], [4, 11, 14, 19], [5, 12, 16, 21]], mel: [16, -1, -1, -1, 19, -1, -1, 14, -1, -1, 11, -1, -1, 12, -1, -1], root: 57 },
    { bpm: 78, ch: [[0, 3, 7, 14], [5, 8, 12, 19], [8, 12, 15, 19], [10, 14, 17, 21]], mel: [14, -1, 12, -1, -1, 7, -1, 10, -1, -1, 12, -1, 7, -1, -1, -1], root: 60 }];
  function note(m, t, len, vol, type) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0004, t + len); o.connect(g); g.connect(bgmG); o.start(t); o.stop(t + len + 0.02);
  }
  function bgm() {
    if (!ac) return; const on = music && !muted && started && !document.hidden;
    if (!bgmG) { bgmG = ac.createGain(); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2100; bgmG.connect(f); f.connect(ac.destination); bgmG.gain.value = 0; }
    bgmG.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, 0.25); if (!on) { bgmT = 0; return; }
    if (ac.state === 'suspended') ac.resume();
    if (bgmT < ac.currentTime) bgmT = ac.currentTime + 0.08;
    while (bgmT < ac.currentTime + 0.6) { // 조금 앞까지만 미리 예약
      const S = SONG[D0] || SONG[0], st = 30 / S.bpm, i = bgmN % 16, bar = Math.floor(bgmN / 16), c = S.ch[Math.floor(bgmN / 8) % 4];
      if (bgmN % 8 === 0) { note(S.root - 24 + c[0], bgmT, st * 7, 0.05, 'triangle'); c.slice(1).forEach(x => note(S.root - 12 + x, bgmT, st * 7.5, 0.012, 'sine')); }
      if (i % 2 === 0) note(S.root + c[(i / 2) % 4], bgmT, st * 1.6, 0.013, 'triangle');
      if (bar % 4 !== 3 && S.mel[i] >= 0 && (bar % 2 === 0 || i % 4 !== 2)) note(S.root + 12 + S.mel[i], bgmT, st * 2.4, 0.02, 'sine');
      bgmN++; bgmT += st;
    }
  }
  const snd = {
    coin: () => beep([[988, 0, 0.07], [1319, 0.06, 0.16]], 'square', 0.022), tap: () => beep([[520 + Math.random() * 80, 0, 0.05]], 'triangle', 0.05),
    buy: () => beep([[392, 0, 0.09], [523, 0.07, 0.09], [659, 0.14, 0.2]], 'triangle', 0.08), up: () => beep([[523, 0, 0.08], [784, 0.08, 0.2]], 'triangle', 0.08),
    no: () => beep([[190, 0, 0.12]], 'sawtooth', 0.03), ding: () => beep([[784, 0, 0.1], [1047, 0.1, 0.25]], 'sine', 0.08),
    win: () => beep([[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.14], [1047, 0.39, 0.45]], 'triangle', 0.1), lose: () => beep([[392, 0, 0.2], [311, 0.2, 0.2], [262, 0.4, 0.4]], 'triangle', 0.08)
  };

  /* ---------- 작은 도구 ---------- */
  function set(el, t) { t = String(t); if (el._t !== t) { el._t = t; el.textContent = t; } }
  function setH(el, t) { if (el._h !== t) { el._h = t; el.innerHTML = t; } }
  const cls = (el, c, on) => { if (el.classList.contains(c) !== !!on) el.classList.toggle(c, !!on); };
  function toast(t) { if (['duel', 'auction', 'scene', 'title'].includes(modal)) return; const d = document.createElement('div'); d.textContent = t; $('toast').append(d); while ($('toast').children.length > 3) $('toast').firstChild.remove(); setTimeout(() => d.remove(), 2600); }
  function fly(x, y, t, big) {
    const a = $('app').getBoundingClientRect(), d = document.createElement('div');
    if (document.querySelectorAll('.fly').length > 24) return;
    d.className = 'fly' + (big ? ' big' : ''); d.textContent = t; d.style.left = x - a.left + 'px'; d.style.top = y - a.top + 'px';
    $('app').append(d); setTimeout(() => d.remove(), 950);
  }
  const flyLot = (b, t, big) => { const el = document.querySelector(`.lot[data-b="${b}"]`); if (!el) return; const r = el.getBoundingClientRect(); fly(r.left + r.width / 2, r.top + r.height * 0.25, t, big); };
  function does(r, ok, sound) { if (r.ok) { if (ok) toast(ok); (snd[sound] || snd.up)(); } else { toast(r.reason); snd.no(); } draw(true); return r.ok; }
  const hired = id => s.staff[id].lv > 0;
  const speech = id => { const h = T.staff[id].hello; return h[Math.floor(now() / 9000) % h.length]; };
  const rv = d => d === 4 ? 'cboss' : 'r' + d;
  const face = w => { const i = D.staff.findIndex(x => x.name === w); return i >= 0 ? `c${i}` : T.rivals.findIndex(x => x.name === w) >= 0 ? rv(T.rivals.findIndex(x => x.name === w)) : null; }, pic = id => 'c' + id.slice(1);
  if (!Array.isArray(T.talks)) return;

  /* ---------- 미션 ---------- */
  const mtext = m => {
    const g = m.goal, b = D.buildings[m.a].name, dn = (D.districts[m.a] || {}).name;
    return { own: m.a === 0 ? '할머니의 해바라기 빌라 물려받기' : `${b} ${g}채 갖기`, total: `건물 모두 합쳐 ${g}채 모으기`, remodel: `건물 하나를 ${g}단계로 리모델링`, collect: `월세 ${g}번 받기`, tap: `전단지 ${g}번 돌리기`,
      repair: `수리 요청 ${g}번 해결하기`, talk: `세입자 고민 ${g}번 들어주기`, hire: `직원 ${g}명 뽑기`, staffLv: `직원 한 명을 ${g}레벨로 키우기`, income: `1초에 ${won(g)} 벌기`,
      auctionWin: `경매에서 ${g}번 낙찰받기`, duelWin: `${dn} 구역 대결에서 이기기`, fame: `평판 ${g} 만들기`, ability: `능력을 모두 합쳐 ${g}번 강화하기`,
      sell: '건물 한 채 팔아 보기', loanRepay: '은행에서 빌린 돈 갚아 보기', more: `건물 ${g}채 더 사기`, fameUp: `평판 ${g} 더 올리기`, event: `동네 사건 ${g}번 겪기` }[m.type];
  };
  const mhint = m => ({ own: '건물 메뉴에서 살 수 있어요', total: '건물 메뉴에서 더 사 보세요', remodel: '건물 메뉴의 리모델링 단추', collect: '건물 위 동전 말풍선을 누르세요', tap: '오른쪽 아래 전단지를 누르세요',
    repair: '빨간 공구 말풍선이 뜨면 누르세요', talk: '파란 말풍선이 뜨면 누르세요', hire: '직원 메뉴에서 영입', staffLv: '직원 메뉴에서 얼굴을 누르세요', income: '건물을 사고 리모델링하세요', auctionWin: '경매 단추가 반짝일 때 도전',
    duelWin: '황금탑 단추를 누르세요', fame: '수리·상담·구매로 오릅니다', ability: '능력 메뉴에서 보석으로 강화', sell: '건물 메뉴의 팔기 단추', loanRepay: '은행 메뉴에서 빌리고 갚기', more: '건물 메뉴에서 더 사 보세요', fameUp: '수리·상담·구매로 오릅니다', event: '몇 분마다 저절로 찾아와요' }[m.type]);
  const mgo = m => ({ own: 'b', total: 'b', remodel: 'b', sell: 'b', income: 'b', hire: 's', staffLv: 's', ability: 'a', loanRepay: 'f', more: 'b' }[m.type]);
  /* 목표를 누르면 나오는 자세한 설명 */
  const mguide = m => {
    const b = D.buildings[m.a] || {}, d = D.districts[m.type === 'own' ? b.d : m.a] || {};
    return { own: ['건물을 사면 시간이 지날 때마다 월세가 들어와요.', ['아래 <b>건물</b> 메뉴를 열어요.', `<b>${d.name}</b> 목록에서 <b>${b.name}</b>을 찾아요.`, '돈이 모자라면 월세와 전단지로 더 모은 뒤 <b>사기</b>를 눌러요.']],
      total: ['모든 동네의 건물 수를 합친 숫자예요.', ['아래 <b>건물</b> 메뉴를 열어요.', '값이 싼 건물을 여러 채 사는 게 가장 빨라요. 오른쪽 위에서 한 번에 10채씩 살 수도 있어요.', '같은 건물이 10채, 25채, 50채, 100채가 되면 월세가 2배가 돼요.']],
      remodel: ['리모델링을 하면 건물 단계가 올라 월세가 늘어요.', ['아래 <b>건물</b> 메뉴를 열어요.', '가진 건물의 초록색 <b>리모델링</b> 단추를 눌러요.', `한 건물을 <b>${m.goal}단계</b>까지 올리면 돼요. 여러 건물에 나누지 말고 한 곳에 모으세요.`]],
      collect: ['건물에 모인 월세를 직접 받아 보는 목표예요.', ['건물 위에 <b>동전 말풍선</b>이 뜨기를 기다려요.', '말풍선을 누르면 한 번으로 세어요.', '수금 담당 한서윤과 함께 일하면 저절로 받아 줘요.']],
      tap: ['전단지를 돌리면 바로 돈을 벌 수 있어요.', ['지도 오른쪽 아래 둥근 <b>전단지</b> 단추를 눌러요.', '누를 때마다 한 번으로 세어요.']],
      repair: ['고장 난 곳을 고치면 세입자 만족도와 평판이 올라요.', ['건물 옆에 <b>빨간 공구 말풍선</b>이 뜨면 눌러요.', '수리비가 조금 들어요. 오래 두면 만족도가 떨어져요.', '시설 담당 오민재와 함께 일하면 저절로 고쳐 줘요.']],
      talk: ['세입자의 고민을 들어주면 평판이나 만족도가 바뀌어요.', ['건물 옆에 <b>파란 말풍선</b>이 뜨면 눌러요.', '이야기를 읽고 대답을 하나 골라요. 대답마다 얻는 것이 달라요.']],
      hire: ['직원은 월세 받기, 수리, 할인 같은 일을 도와줘요.', ['아래 <b>직원</b> 메뉴를 열어요.', '<b>영입 가능</b>이라고 적힌 얼굴을 눌러 영입해요. 보석이 필요한 직원도 있어요.', '아직 못 만난 직원은 얼굴을 누르면 만나는 방법이 나와요.']],
      staffLv: ['직원 레벨이 오르면 도와주는 힘이 커져요.', ['아래 <b>직원</b> 메뉴에서 얼굴을 눌러요.', '보석으로 <b>레벨 올리기</b>를 눌러요.', `한 사람을 <b>${m.goal}레벨</b>까지 올리면 돼요.`]],
      income: ['화면 위쪽 초록 글씨가 1초에 버는 돈이에요.', ['새 건물을 사고, 가진 건물을 리모델링해요.', '같은 건물을 10채, 25채 모으면 월세가 2배가 돼요.', '만족도가 낮은 건물은 월세가 적으니 수리를 미루지 마세요.']],
      auctionWin: ['경매에서는 건물을 싸게 얻을 수 있어요.', ['오른쪽 <b>경매</b> 단추가 반짝일 때 눌러요.', '다른 사람보다 높은 값을 부르고, 시간이 끝날 때까지 1등이면 낙찰이에요.', '돈을 넉넉히 모아 두고 들어가세요.']],
      duelWin: [`이기면 다음 동네로 갈 수 있어요.`, [`<b>${d.name}</b> 건물 6가지를 모두 한 채 이상 사요.`, `평판을 <b>${d.fameReq}</b>까지 올려요. 지금은 ${G.fmt(s.fame)}이에요.`, '<b>황금탑</b> 단추를 눌러 20초 동안 상대보다 손님을 많이 모아요. 화면을 빠르게 누르고 기술도 쓰세요.']],
      fame: ['평판이 오르면 새 직원을 만나고 은행에서 더 빌릴 수 있어요.', ['빨간 공구 말풍선을 눌러 수리해요.', '파란 말풍선을 눌러 고민을 들어줘요.', '새 건물을 사도 조금씩 올라요.']],
      ability: ['능력은 한 번 올리면 계속 효과가 있어요.', ['아래 <b>능력</b> 메뉴를 열어요.', '보석으로 원하는 능력을 올려요. 어떤 능력이든 올린 횟수를 모두 합쳐 세어요.', '처음에는 <b>월세+</b>를 추천해요.']],
      more: ['이 목표를 받은 뒤에 새로 산 건물만 세어요.', ['아래 <b>건물</b> 메뉴를 열어요.', '오른쪽 위에서 <b>10채</b>나 <b>최대</b>를 고르면 한꺼번에 살 수 있어요.']],
      fameUp: ['이 목표를 받은 뒤에 오른 평판만 세어요.', ['빨간 공구와 파란 말풍선을 부지런히 눌러요.', '건물을 사도 조금씩 올라요. <b>방송 촬영</b> 사건이 오면 세 배로 올라요.']],
      event: ['비, 축제, 정전 같은 일이 몇 분마다 동네에 찾아와요.', ['게임을 켜 두면 저절로 시작돼요.', '정전과 수도관 파열은 위쪽 사건 칸을 여러 번 눌러 해결해야 세어요.']],
      sell: ['건물은 필요할 때 다시 팔 수 있어요.', ['아래 <b>건물</b> 메뉴를 열어요.', '가진 건물의 <b>팔기</b>를 누르고 한 채만 골라요.', '여러 채 가진 싼 건물을 파는 게 좋아요.']],
      loanRepay: ['급할 때 은행에서 돈을 빌릴 수 있어요. 대신 이자가 붙어요.', ['아래 <b>은행</b> 메뉴를 열어 돈을 조금 빌려요.', '같은 화면에서 바로 <b>갚기</b>를 눌러요.']] }[m.type];
  };
  function missionModal(m) {
    const M = G.missionDef(s, m.i), [why, how] = mguide(M), pc = Math.min(100, m.now / m.goal * 100), go = mgo(M) || M.type === 'duelWin';
    open('mission', box(`<h2>${mtext(M)}</h2><p style="text-align:center">${why}</p>
      <div><div class="row" style="justify-content:space-between;font-weight:800"><span>${M.quest ? `도전 목표 ${M.quest}번째` : `목표 ${m.i + 1} / ${D.missions.length}`}</span><span>${G.fmt(Math.min(m.now, m.goal))} / ${G.fmt(m.goal)}</span></div><div class="pb"><i style="width:${pc}%"></i></div></div>
      <ol class="how">${how.map(x => `<li>${x}</li>`).join('')}</ol>
      <div class="note" style="text-align:center">다 하면 <b>${won(m.cash)}</b>과 ${ic('gem')} <b>${m.gem}개</b>를 받아요</div>
      <div class="acts"><button class="btn w wide" data-act="close">닫기</button>${go ? '<button class="btn wide" data-act="missiongo">바로 가기</button>' : ''}</div>`));
  }
  const atext = a => ({ total: `건물 ${a.goal}채 달성`, tap: `전단지 ${G.fmt(a.goal)}번`, collect: `월세 ${a.goal}번 받기`, repair: `수리 ${a.goal}번`, talk: `상담 ${a.goal}번`, hire: `직원 ${a.goal}명`, staffLv: `직원 ${a.goal}레벨`,
    remodel: `리모델링 ${a.goal}단계`, auctionWin: `경매 ${a.goal}번 낙찰`, income: `초당 ${won(a.goal)}`, fame: `평판 ${G.fmt(a.goal)}`, ability: `능력 ${a.goal}번 강화`, stars: '첫 재개발' }[a.type]);
  function aprog(a) { // 업적 진행도
    const v = { total: s.buildings.reduce((n, x) => n + x.count, 0), hire: D.staff.filter(x => hired(x.id)).length, staffLv: Math.max(...D.staff.map(x => s.staff[x.id].lv)), remodel: Math.max(...s.buildings.map(x => x.count ? x.lv : 0)),
      income: G.perSec(s), fame: s.fame, stars: s.stars, ability: Object.values(s.abilities).reduce((p, q) => p + q, 0) }[a.type];
    return v === undefined ? s.stats[a.type] || 0 : v;
  }

  /* ---------- 주간 도전·순위·꾸미기 ---------- */
  const wk = () => G.weekInfo(s, now()), weekOn = () => s.missionIndex >= 6 || s.stars > 0 || s.district > 0;
  const span = x => { const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60; return h ? `${h}시간 ${m}분` : m ? `${m}분` : `${Math.floor(x)}초`; };
  const left = ms => { const h = ms / 36e5; return h >= 24 ? `${Math.floor(h / 24)}일 남음` : h >= 1 ? `${Math.floor(h)}시간 남음` : '곧 바뀌어요'; };
  const wkWhat = { collect: '월세 받기', tap: '전단지 돌리기', repair: '수리하기', talk: '고민 들어주기', buy: '건물 사기', remodel: '리모델링하기', auctionWin: '경매 낙찰받기', event: '동네 사건 겪거나 해결하기', staffUp: '직원 레벨 올리기' };
  const wkPerk = { rent: '모든 월세 +10%', tap: '전단지 수입 +30%', happy: '고장 나도 덜 속상해함', talk: '고민 상담 보상 +30%', buy: '건물 값 3% 할인', remodel: '리모델링 10% 할인', auction: '경매가 쉬워지고 보석 더 받기', fame: '평판 +20%', offline: '쉬는 동안 수입 더 받기', rent0: '골목 월세 +30%', rent1: '역 앞 월세 +30%', rent2: '도심 월세 +30%', rent3: '바다 월세 +30%' };
  const wkPerkOf = () => wkPerk[['rent', 'tap', 'happy', 'talk', 'buy', 'remodel', 'auction', 'fame', 'rent0', 'rent1', 'rent2', 'rent3', 'offline'][wk().no % 13]];
  const wkName = q => q.key[0] === 'c' && q.key.length === 2 ? D.districts[+q.key[1]].name + ' 월세 받기' : wkWhat[q.key];
  function weekCard(q) {
    const t = T.weeks[q.no];
    return `<div class="card wkc" style="grid-template-columns:1fr"><div><h3>${ic('mission')} 이번 주 도전 <small>${left(q.left)}</small></h3><h2>${t[0]}</h2><p>${t[1]}</p>
      <p><b>${wkName(q)}</b> ${G.fmt(Math.min(q.have, q.goal))} / ${G.fmt(q.goal)}</p><div class="pb"><i style="width:${Math.min(100, q.have / q.goal * 100).toFixed(0)}%"></i></div>
      <div class="tiers">${[1, 2, 3].map(i => `<span class="${q.all || i <= q.tier ? 'got' : i === q.tier + 1 ? 'now' : ''}">${i}단계${q.all || i <= q.tier ? ' 완료' : ''}</span>`).join('')}</div>
      <p>이번 주 특별 효과: <b>${wkPerkOf()}</b></p>
      <button class="btn wide" style="width:100%;margin-top:6px" data-act="wclaim" ${q.can ? '' : 'disabled'}>${q.all ? '이번 주 도전을 모두 끝냈어요' : `${q.tier + 1}단계 보상 ${ic('gem')} ${q.gem} · 훈장 ${q.token}개`}</button></div></div>`;
  }
  function rankModal() {
    const L = G.ranking(s, now());
    open('rank', box(`<h2>주간 순위</h2><p style="text-align:center">게임 속 사장들과 겨루는 순위예요. ${left(wk().left)}</p><div class="rk">${L.map(x => `<div class="${x.me ? 'me' : ''}"><b>${x.rank}</b><span>${W(x.name)}</span><i>${G.fmt(x.pts)}점</i><em>${ic('gem')}${x.gem}</em></div>`).join('')}</div>
      <p class="note">월세 받기, 수리, 상담, 리모델링, 경매, 사건 해결로 점수가 쌓여요. 주간 도전 한 단계마다 150점을 더 받아요. 월요일마다 새로 시작하고, 상대는 내 지난주 실력에 맞춰 나와요.</p>
      ${s.rec.hist.some(x => x) ? `<p style="text-align:center">지난 여섯 주 내 점수</p><div class="hst">${s.rec.hist.map(x => `<span><i style="height:${Math.max(3, x / Math.max(...s.rec.hist, 1) * 46).toFixed(0)}px"></i>${x ? G.fmt(x).split(' ')[0] : '-'}</span>`).join('')}</div>` : ''}<button class="btn w" data-act="close">닫기</button>`));
  }
  function skinModal() {
    open('skins', box(`<h2>동네 꾸미기</h2><p style="text-align:center">내 훈장 <b>${s.token}개</b> · 한 번 사면 계속 쓸 수 있어요</p><div class="sks">${D.skins.map(k => { const has = s.skins[k.id], on = s.skin === k.i; return `<button data-act="skin" data-i="${k.i}" class="${on ? 'on' : ''} ${has || s.token >= k.cost ? '' : 'no'}"><span class="sw"><i class="sk-l ${k.id}"></i></span><b>${k.name}</b><small>${on ? '쓰는 중 (누르면 끄기)' : has ? '쓰기' : `훈장 ${k.cost}개`}</small></button>`; }).join('')}</div><button class="btn w" data-act="close">닫기</button>`));
  }
  function weekCheck() {
    if (modal) return; if (s.won[4] && !(s.seen || {}).mars) return acts.mars(); if (!weekOn()) return; const r = G.weekSync(s, now()); if (s.seenWeek === s.week.w) return;
    s.seenWeek = s.week.w; save(); const q = wk(), t = T.weeks[q.no];
    if (r) snd.win();
    open('newweek', box(`${r ? `<h2>지난주 순위 ${r.rank}등!</h2><p style="text-align:center">${G.fmt(r.pts)}점으로 ${ic('gem')} <b>${r.gem}개</b>를 받았어요</p>` : ''}<h2>이번 주 도전<br>${t[0]}</h2><p style="text-align:center">${t[1]}</p><p class="note" style="text-align:center">${wkName(q)} ${G.fmt(q.goal)}번부터 시작해요<br>이번 주 특별 효과: <b>${wkPerkOf()}</b></p><p style="text-align:center">세 단계를 깨면 보석과 훈장을 받고, 훈장으로 동네를 꾸밀 수 있어요. 도전은 월요일마다 바뀌어요.</p><div class="acts"><button class="btn w wide" data-act="close">시작하기</button><button class="btn wide" data-act="week">자세히</button></div>`));
  }

  /* ---------- 지도 ---------- */
  const POS = [[27, 21], [73, 21], [27, 52], [73, 52], [27, 82], [73, 82]];
  function buildMap() {
    $('stage').style.backgroundImage = `url(assets/map${D0}.webp)`;
    $('field').innerHTML = D.buildings.filter(b => b.d === D0).map((b, i) => `<div class="lot" data-b="${b.id}" data-act="lot" role="button" style="left:${POS[i][0]}%;top:${POS[i][1]}%">
      <img class="pic" alt=""><button class="bub rent" data-act="rent" data-b="${b.id}">${ic('coin')}<span></span></button><button class="bub fix" data-act="fix" data-b="${b.id}" aria-label="수리">${ic('fix')}</button>
      <button class="bub talk" data-act="talk" data-b="${b.id}" aria-label="상담">${ic('talk')}</button><div class="tag"><span></span><div class="bar"><i></i></div></div></div>`).join('');
    drawMap();
  }
  function drawMap() {
    document.querySelectorAll('.lot').forEach(el => {
      const b = +el.dataset.b, x = s.buildings[b], B = D.buildings[b], has = x.count > 0, img = el.firstElementChild, src = `assets/${has ? 'b' + b : 'lot' + (B.d || '')}.webp`;
      if (img._s !== src) { img._s = src; img.src = src; }
      cls(el, 'empty', !has); cls(el, 'l1', has && x.lv >= 4); cls(el, 'l2', has && x.lv >= 8); const z = has ? (1 + x.lv * 0.012).toFixed(3) : 1; if (img._z !== z) { img._z = z; img.style.scale = z; }
      const cost = has ? 0 : G.buyCost(s, b, 1);
      cls(el, 'can', !has && cost <= s.cash);
      setH(el.querySelector('.tag span'), has ? `${x.lv ? `<u>★${x.lv}</u> ` : ''}${B.name} <b>${x.count}채</b>` : `${B.name}<br>${won(cost)}`);
      el.querySelector('.bar').style.display = has ? '' : 'none';
      if (has) el.querySelector('.bar i').style.transform = `scaleX(${Math.min(1, x.elapsed / B.period).toFixed(2)})`;
      const r = el.querySelector('.rent'); cls(r, 'on', x.stack > 0); cls(r, 'full', x.stack >= 3);
      if (x.stack) set(r.querySelector('span'), G.fmt(x.pending).split(' ')[0]);
      cls(el.querySelector('.fix'), 'on', x.repair >= 0); cls(el.querySelector('.talk'), 'on', x.talk);
    });
  }

  /* ---------- 위쪽·버튼 ---------- */
  function drawHud() {
    const big = innerWidth >= 1200, slim = innerWidth < 600;
    set($('cash'), slim ? won2(s.cash) : won(s.cash)); set($('sec'), `+${(slim ? won2 : won)(G.perSec(s)).split(slim ? ' ' : '\n')[0]}/초`);
    set($('gem'), G.fmt(s.gem)); set($('fame'), !big ? G.fmt(s.fame).split(' ')[0] : `${G.title(s)} ${G.fmt(s.fame)}`);
    set($('date'), `${slim ? '' : Math.floor(s.days / 360) + 1 + '년 '}${Math.floor(s.days / 30) % 12 + 1}월 ${Math.floor(s.days % 30) + 1}일`);
    set($('speed'), `${s.speed}${slim ? '배' : '배속'}`);
    const tr = $('trow'); tr.classList.remove('t1', 't2'); if (tr.scrollWidth > tr.clientWidth) { tr.classList.add('t1'); if (tr.scrollWidth > tr.clientWidth) tr.classList.add('t2'); }
    const m = G.mission(s);
    if (m) { const M = G.missionDef(s, m.i); cls($('mission'), 'done', m.done); set($('mt'), mtext(M)); set($('md'), m.done ? `눌러서 ${won(m.cash)}과 보석 ${m.gem}개 받기` : `${mhint(M)} · ${G.fmt(Math.min(m.now, m.goal))}/${G.fmt(m.goal)}`); set($('mg'), m.done ? '받기' : '자세히'); }
    else { set($('mt'), '모든 목표를 이뤘습니다!'); set($('md'), '이제 재개발로 더 큰 도시를 만들어 보세요'); set($('mg'), '완료'); cls($('mission'), 'done', false); }
    drawEvent();
    const a = s.auction; cls($('bAuc'), 'hot', a.phase === 1); set($('aucT'), a.phase === 1 ? `${Math.ceil(a.timer)}초` : a.phase === 2 ? '진행 중' : '경매');
    const c = G.canDuel(s, D0); $('bDuel').style.display = s.won[D0] ? 'none' : ''; cls($('bDuel'), 'hot', c.ok && G.perSec(s) > duelRate() * 0.55);
    cls($('all'), 'on', s.abilities.a5 > 0 && !(s.staff.s0.assigned) && s.buildings.some(x => x.stack));
    const crew = D.staff.filter(x => s.staff[x.id].assigned), slots = G.slots(s);
    const more = crew.length > 6 ? crew.length - 5 : 0; cls($('crew'), 'many', crew.length > 4); setH($('crew'), (more ? crew.slice(0, 5) : crew).map(x => `<button class="p-${x.id}" data-act="crew" data-id="${x.id}" aria-label="${x.name}"><img src="assets/${pic(x.id)}.webp" alt=""></button>`).join('') + (more ? `<button class="mr" data-act="tab" data-t="s" aria-label="직원 모두 보기">+${more}</button>` : crew.length < slots && D.staff.some(x => hired(x.id) && !s.staff[x.id].assigned) ? '<button data-act="tab" data-t="s" aria-label="직원 배치">+</button>' : ''));
    cls($('ds'), 'on', D.staff.some(x => canHire(x) || newStory(x.id)));
    { const q = wk(); cls($('bWeek'), 'hot', q.can); $('bWeek').style.display = weekOn() ? '' : 'none'; set($('wkT'), q.can ? '받기' : '도전'); const S = s.skin < 0 ? '' : D.skins[s.skin].id; if ($('skin').className !== S) $('skin').className = S; }
    cls($('dr'), 'on', wk().can || dailyReady() || D.achievements.some(x => !s.ach[x.id] && aprog(x) >= x.goal));
    setH($('dist'), D.districts.map(d => { const ok = d.id <= s.district; const alert = ok && d.id !== D0 && s.buildings.some((x, b) => D.buildings[b].d === d.id && (x.repair >= 0 || x.talk)); return `<button data-act="dist" data-d="${d.id}" class="${d.id === D0 ? 'on' : ''} ${ok ? '' : 'lock'}">${ok ? '' : ic('lock')}${big ? d.name : ['골목', '역 앞', '도심', '바다', '달', '화성'][d.id]}${alert ? '<em class="al"></em>' : ''}</button>`; }).join(''));
  }
  /* 동네 사건 칸과 날씨 */
  function drawEvent() {
    const E = s.event, q = D.events[E.k], el = $('event'), on = !!q && !(modal === 'scene' || modal === 'title');
    cls(el, 'on', on); const w = q ? (['rain', 'snow', 'blackout', 'meteor'].includes(q.id) && !(E.fixed && q.id === 'blackout') ? q.id : '') : '';
    if ($('sky').className !== w) $('sky').className = w;
    if (!on) return;
    const talk = html.ev && now() - html.evAt < 6000, f = talk && face(html.ev.who);
    cls(el, 'tapme', q.act > 0 && !E.fixed);
    setH(el, `${f ? `<img src="assets/${f}.webp" alt="">` : `<b class="evi">${ic({ rain: 'news', festival: 'gift', blackout: 'bolt', tv: 'star', moving: 'home', market: 'coin', cats: 'heart', snow: 'star', tourist: 'map', sale: 'tag', pipe: 'fix', meteor: 'gem' }[q.id])}</b>`}<span><b>${q.name} <small>${Math.ceil(E.left / Math.max(1, s.speed))}초</small></b><br>${talk ? W(html.ev.text) : E.fixed ? '해결했어요!' : q.desc}</span>${q.act && !E.fixed ? `<em>${E.act}/${q.act}</em>` : ''}`);
  }
  const ready = x => { const u = x.unlock; return u.type === 'building' ? s.buildings[u.v].count > 0 : u.type === 'fame' ? s.fame >= u.v : u.type === 'district' ? s.district >= u.v : s.gem >= u.v; };
  const seenPair = p => (s.seen || {})[p.id];
  const openTabKeep = t => { if (tab !== t) openTab(t); };
  const canHire = x => !hired(x.id) && ready(x) && s.gem >= x.gemCost;
  const seen = id => (s.seen || {})[id] || 0;
  const newStory = id => hired(id) && G.staffTrustStage(s, id) > seen(id);
  const dayNo = () => Math.floor((now() + 9 * 36e5) / 864e5), dailyReady = () => dayNo() > s.lastDaily;
  const need = x => { const u = x.unlock; return u.type === 'building' ? `${j(D.buildings[u.v].name, '을', '를')} 사면 찾아와요` : u.type === 'fame' ? `평판이 ${u.v}까지 오르면 찾아와요` : u.type === 'district' ? `${D.districts[u.v].name}에 가면 만나요` : `보석 ${u.v}개를 모으면 만나요`; };

  /* ---------- 메뉴 창 ---------- */
  const TITLES = { b: '건물', s: '직원', a: '능력', f: '은행과 시세', r: '보상과 기록' };
  const views = {
    b() {
      return D.buildings.filter(b => b.d === D0).map(b => {
        const x = s.buildings[b.id], n = qty === 'max' ? Math.max(1, G.maxBuy(s, b.id)) : qty, c = G.buyCost(s, b.id, n), has = x.count > 0, rc = G.remodelCost(s, b.id), next = [10, 25, 50, 100].find(k => x.count < k);
        const idx = s.market[b.d];
        return `<div class="card"><img class="th" src="assets/b${b.id}.webp" alt=""><div><h3>${b.name} ${has ? `<small>${x.count}채</small>` : ''}</h3>
        ${has ? `<div class="stars" aria-label="${x.lv}단계">${'★'.repeat(x.lv)}<s>${'★'.repeat(10 - x.lv)}</s></div><p>${b.period}초마다 <b>+${won(G.rentOf(s, b.id))}</b> · 만족도 ${Math.round(x.happy)}%</p>${next ? `<p>${next}채 모으면 월세 2배 (${x.count}/${next})</p>` : ''}` : `<p>${b.period}초마다 월세 <b>${won(b.rent)}</b></p>`}
        <div class="acts"><button class="btn wide" data-act="buy" data-b="${b.id}" data-n="${n}" ${c <= s.cash ? '' : 'disabled'}>${n > 1 ? G.fmt(n) + '채 ' : ''}사기${idx < 90 ? ' (할인 중)' : ''}<br><b>${won2(c)}</b></button>
        ${has ? `<button class="btn g wide" data-act="remodel" data-b="${b.id}" ${rc <= s.cash ? '' : 'disabled'}>${isFinite(rc) ? '리모델링<br><b>' + won2(rc) + '</b>' : '최고 단계'}</button><button class="btn w" data-act="sell" data-b="${b.id}">팔기</button>` : ''}</div></div></div>`;
      }).join('');
    },
    s() {
      const slots = G.slots(s), n = D.staff.filter(x => s.staff[x.id].assigned).length, got = D.staff.filter(x => hired(x.id)).length, free = Math.min(slots, got) - n;
      const card = x => { const p = s.staff[x.id], h = p.lv > 0;
        return `<button class="pp ${h ? '' : ready(x) ? 'new' : 'lock'} ${p.assigned ? 'on' : ''}" data-act="crew" data-id="${x.id}">${p.assigned ? '<i>근무 중</i>' : ''}<span class="dot ${canHire(x) || newStory(x.id) ? 'on' : ''}">!</span><span class="por p-${x.id}"><img src="assets/${pic(x.id)}.webp" alt=""></span>${h || ready(x) ? x.name : '???'}<small>${h ? x.role + ' Lv.' + p.lv : ready(x) ? (s.gem >= x.gemCost ? '영입 가능' : `보석 ${x.gemCost}개 필요`) : '아직 못 만남'}</small></button>`; };
      const GR = [['처음 동료', 0, 8], ['햇살 골목', 8, 12], ['역 앞 상가', 12, 16], ['도심 업무지구', 16, 20], ['바다 신도시', 20, 24], ['달 기지', 24, 28]];
      return `<div class="note">함께 일하는 자리 <b>${n}/${slots}</b> · 만난 직원 ${got}/${D.staff.length}<br>자리는 능력 메뉴의 직원 자리에서 늘릴 수 있어요</div>${free > 0 ? `<button class="btn g" style="padding:11px;font-size:14px" data-act="fillstaff">쉬는 직원 ${free}명 모두 일하기</button>` : ''}` +
        GR.map(([t, p, q]) => `<h3 class="sg">${t} <small>${D.staff.slice(p, q).filter(x => hired(x.id)).length}/${q - p}</small></h3><div class="people">${D.staff.slice(p, q).map(card).join('')}</div>`).join('') +
        `<h3 class="sg">단짝 <small>둘이 함께 일하면 힘이 나요 ${D.pairs.filter(p => G.paired(s, p)).length}/${D.pairs.length}</small></h3>` + D.pairs.map(p => { const on = G.paired(s, p), A = D.staff.find(x => x.id === p.a), B = D.staff.find(x => x.id === p.b), met = hired(p.a) && hired(p.b), nm = x => hired(x.id) || ready(x) ? x.name : '???';
          return `<div class="pr ${on ? 'on' : ''}"><span class="por p-${p.a}"><img src="assets/${pic(p.a)}.webp" alt="" class="${hired(p.a) ? '' : 'un'}"></span><span class="por p-${p.b}"><img src="assets/${pic(p.b)}.webp" alt="" class="${hired(p.b) ? '' : 'un'}"></span><div><b>${met ? W(T.pairs[p.id].name) : nm(A) + ' · ' + nm(B)}</b><p>${p.desc}${on ? ' (적용 중)' : ''}</p></div>${met ? `<button class="btn ${seenPair(p) ? 'w' : ''}" data-act="pair" data-id="${p.id}">이야기</button>` : ''}</div>`; }).join('');
    },
    a() {
      const I = ['coin', 'flyer', 'clock', 'tag', 'heart', 'bag', 'staff', 'ff'];
      return `<div class="note">${ic('gem')} 보석은 목표·대결·경매·출석에서 얻어요</div>` + D.abilities.map((a, i) => { const lv = s.abilities[a.id], c = a.cost(lv), mx = lv >= a.max;
        return `<div class="card">${ic(I[i], 'ii')}<div class="row"><div style="flex:1"><h3>${a.name} <small>${lv}/${a.max}</small></h3><p>${a.desc}</p></div><button class="btn" data-act="ab" data-id="${a.id}" ${!mx && c <= s.gem ? '' : 'disabled'}>${mx ? '완료' : ic('gem') + ' ' + c}</button></div></div>`; }).join('');
    },
    f() {
      const lim = G.creditLimit(s), left = Math.max(0, lim - s.debt), g = G.starsGain(s), can = s.district >= 2 && g > 0;
      const line = h => { const w = 100 / Math.max(1, h.length - 1); return `<svg viewBox="0 0 100 30" preserveAspectRatio="none"><polyline fill="none" stroke="#c98a1b" stroke-width="2" vector-effect="non-scaling-stroke" points="${h.map((v, i) => `${(i * w).toFixed(1)},${(30 - (v - 70) / 80 * 30).toFixed(1)}`).join(' ')}"/></svg>`; };
      return `<div class="card" style="grid-template-columns:1fr"><div><h3>${ic('chart')} 동네 시세</h3><p>100보다 낮으면 싸게 사고, 높으면 비싸게 팔 수 있어요</p>${D.districts.slice(0, s.district + 1).map(d => `<div class="mk"><span>${d.name}</span>${line(hist[d.id])}<b class="${s.market[d.id] >= 100 ? 'up' : 'dn'}">${s.market[d.id]}${s.market[d.id] >= 100 ? '▲' : '▼'}</b></div>`).join('')}</div></div>
      <div class="card">${ic('bank', 'ii')}<div><h3>해바라기 은행</h3><p>빌린 돈 <b class="up">${won(s.debt)}</b> · 더 빌릴 수 있는 돈 ${won(left)}</p><p>한 달(30초)마다 이자 2%가 나가요</p><div class="acts"><button class="btn" data-act="loan" data-f=".5" ${left >= 1 ? '' : 'disabled'}>절반 빌리기</button><button class="btn" data-act="loan" data-f="1" ${left >= 1 ? '' : 'disabled'}>모두 빌리기</button><button class="btn g" data-act="repay" ${s.debt > 0 && s.cash > 0 ? '' : 'disabled'}>갚기</button></div></div></div>
      <div class="card">${ic('month', 'ii')}<div><h3>지난달 정산</h3>${lastMonth ? `<p>번 돈 <b>+${won(lastMonth.income)}</b></p><p>세금 ${won(lastMonth.tax)} · 이자 ${won(lastMonth.interest)}</p>` : '<p>첫 달이 지나면 보여 드릴게요</p>'}<p>내 총재산 <b>${won(G.netWorth(s))}</b></p></div></div>
      <div class="card">${ic('crane', 'ii')}<div><h3>도시 재개발 <small>별 ${s.stars}개 (월세 +${s.stars * 5}%)</small></h3><p>처음부터 다시 시작하는 대신, 월세가 영원히 오르는 별을 받아요. 멀리 갈수록 별을 많이 줘요. 직원·능력·보석은 그대로예요.</p><div class="acts"><button class="btn r" data-act="redev" ${can ? '' : 'disabled'}>${s.district < 2 ? '도심 업무지구부터 가능' : `별 ${G.fmt(g)}개 받고 재개발`}</button></div></div></div>`;
    },
    r() {
      const dr = dailyReady(), k = s.dailyIndex, list = D.achievements.slice().sort((a, b) => rank(a) - rank(b));
      const q = wk(), me = G.ranking(s, now()).find(x => x.me);
      return (weekOn() ? weekCard(q) + `<div class="card">${ic('trophy', 'ii')}<div class="row"><div style="flex:1"><h3>주간 순위 ${me.rank}등 <small>${G.fmt(me.pts)}점</small></h3><p>지금 등수를 지키면 월요일에 보석 ${me.gem}개</p></div><button class="btn" data-act="rank">보기</button></div></div>
        <div class="card">${ic('star', 'ii')}<div class="row"><div style="flex:1"><h3>동네 꾸미기 <small>훈장 ${s.token}개</small></h3><p>${s.skin < 0 ? '주간 도전에서 받은 훈장으로 꾸며요' : '지금 꾸밈: ' + D.skins[s.skin].name}</p></div><button class="btn" data-act="skins">보기</button></div></div>
        <div class="card">${ic('month', 'ii')}<div class="row"><div style="flex:1"><h3>내 기록</h3><p>달까지 가장 빨리: <b>${s.rec.best ? span(s.rec.best) : '아직 없어요'}</b><br>${s.rec.ok && !s.won[4] ? `지금 도전 중: ${span(s.rec.run)}째` : '재개발하면 새 기록에 도전할 수 있어요'}<br>주간 최고 점수: <b>${G.fmt(Math.max(s.rec.top, me.pts))}점</b></p></div></div></div>` : '') + `<div class="card" style="grid-template-columns:1fr"><div><h3>${ic('gift')} 매일 출석 선물</h3><div class="days" style="margin:8px 0">${D.daily.map((d, i) => `<div class="${i < k || (!dr && k === 0 && s.lastDaily > 0) ? 'got' : i === k && dr ? 'now' : ''}">${d.day}일${ic('gem')}${d.gem}</div>`).join('')}</div><button class="btn wide" style="width:100%" data-act="daily" ${dr ? '' : 'disabled'}>${dr ? '오늘 선물 받기' : '내일 또 만나요'}</button></div></div>` +
        (D.achievements.filter(a => !s.ach[a.id] && aprog(a) >= a.goal).length > 1 ? `<button class="btn g" style="padding:12px;font-size:14px" data-act="achall">받을 수 있는 보상 한꺼번에 받기</button>` : '') + list.map(a => { const v = aprog(a), ok = v >= a.goal, got = s.ach[a.id]; return `<div class="card ${got ? 'off' : ''}">${ic({ total: 'home', tap: 'flyer', collect: 'coin', repair: 'fix', talk: 'talk', hire: 'staff', staffLv: 'staff', remodel: 'crane', auctionWin: 'hammer', income: 'chart', fame: 'star', ability: 'bolt' }[a.type] || 'trophy', 'ii')}<div class="row"><div style="flex:1"><h3>${atext(a)}</h3><p>${got ? '받았어요' : `${G.fmt(Math.min(v, a.goal))} / ${G.fmt(a.goal)}`}</p><div class="pb"><i style="width:${Math.min(100, v / a.goal * 100).toFixed(0)}%"></i></div></div><button class="btn" data-act="ach" data-id="${a.id}" ${ok && !got ? '' : 'disabled'}>${ic('gem')} ${a.gem}</button></div></div>`; }).join('') +
        `<div class="card" style="grid-template-columns:1fr"><div><h3>${ic('gear')} 설정</h3><div class="acts"><button class="btn w" data-act="mute">소리 ${muted ? '켜기' : '끄기'}</button><button class="btn w" data-act="bgm">음악 ${music ? '끄기' : '켜기'}</button><button class="btn w" data-act="intro">처음 이야기 다시 보기</button><button class="btn w" data-act="reset">처음부터 새로 하기</button></div></div></div>`;
    }
  };
  const rank = a => s.ach[a.id] ? 2 : aprog(a) >= a.goal ? 0 : 1;
  const wide = () => innerWidth >= 900;
  function openTab(t) {
    if (tab === t && !wide()) t = null;
    tab = t || (wide() ? 'b' : null); html.p = null;
    cls($('panel'), 'on', tab); document.querySelectorAll('#nav button').forEach(b => cls(b, 'on', b.dataset.t === tab));
    drawPanel(); if (tab) $('pbody').scrollTop = 0;
  }
  function drawPanel() {
    if (!tab) return;
    set($('ptitle'), tab === 'b' ? D.districts[D0].name : tab === 'r' ? `${TITLES.r} · ${G.title(s)}` : TITLES[tab]);
    setH($('pseg'), tab === 'b' ? [1, 10, 'max'].map(n => `<button data-act="qty" data-n="${n}" class="${qty === n ? 'on' : ''}">${n === 'max' ? '최대' : n + '채'}</button>`).join('') : '');
    $('pseg').style.display = tab === 'b' ? '' : 'none';
    const h = views[tab](); if (h !== html.p && !holding) { html.p = h; $('pbody').innerHTML = h; }
  }

  /* ---------- 큰 창 ---------- */
  function open(kind, h) { if (modal !== kind) $('toast').innerHTML = ''; modal = kind; html.m = h; $('modal').innerHTML = h; cls($('modal'), 'on', true); }
  function close() { modal = null; html.m = null; cls($('modal'), 'on', false); $('modal').innerHTML = ''; nextQueue(); }
  const later = f => { queue.push(f); nextQueue(); };
  function nextQueue() { if (!modal && queue.length) queue.shift()(); }
  const box = h => `<div class="box">${h}</div>`;
  let scene = null;
  function play(lines, opt = {}) { scene = { lines, i: 0, ...opt }; drawScene(); }
  function drawScene() {
    const c = scene, l = c.lines[c.i], me = l.who === '사장님', f = l.face !== undefined ? l.face : me ? c.lines.slice(0, c.i).map(x => face(x.who)).filter(Boolean).pop() || null : face(l.who), last = c.i === c.lines.length - 1;
    open('scene', `<div class="talkbox" data-act="${last && c.choices ? '' : 'next'}"><div class="bgd ${(c.bg || '').startsWith('map') || f ? 'far' : 'near'}" style="background-image:linear-gradient(#0002,#0006),url(assets/${c.bg || 'title'}.webp)"></div>${c.lines.length > 2 ? '<button class="skip" data-act="skip">건너뛰기</button>' : ''}
      ${f ? `<img class="who ${me ? 'dim' : ''} ${c.f === f ? '' : 'in'} ${'cr'.includes(f[0]) ? '' : 'obj'}" src="assets/${f}.webp" alt="">` : '<span></span>'}<div class="say"><b class="n">${W(l.who)}</b><div class="tx">${W(l.text)}</div>${last && c.choices ? `<div class="acts" style="flex-direction:column;margin-top:12px">${c.choices.map((x, i) => `<button class="btn ${i ? 'w' : ''}" style="padding:9px 11px;font-size:14.5px" data-act="choice" data-i="${i}">${x.t ? `${W(x.t)}<small class="ef">${x.h}</small>` : W(x)}</button>`).join('')}</div>` : '<span class="nx">누르면 다음 ▼</span>'}</div></div>`); c.f = f;
  }
  function endScene(i) { const c = scene; scene = null; if (c.end) c.end(i); if (!scene && modal === 'scene') close(); }

  // 같은 고민이 되풀이되지 않게, 다 보고 나서야 다시 나옴
  function pickTalk(R, d) {
    const pool = T.talks.map((t, i) => i).filter(i => (i >= R[0] && i < R[0] + R[1]) || (i >= 18 && i < 24 && d < 4));
    s.told = Array.isArray(s.told) ? s.told : [];
    let left = pool.filter(i => !s.told.includes(i));
    if (!left.length) { s.told = s.told.filter(i => !pool.includes(i)); left = pool; }
    const i = left[Math.floor(Math.random() * left.length)]; s.told.push(i); return T.talks[i];
  }
  function talkModal(b) {
    const R = [[0, 4], [4, 4], [8, 4], [12, 3], [15, 3], [24, 4]][D.buildings[b].d], t = pickTalk(R, D.buildings[b].d), hint = c => { const p = []; if (c.cash > 0) p.push('돈▲'); if (c.cash < 0) p.push('돈▼'); if (c.happy > 0) p.push('만족▲'); if (c.happy < 0) p.push('만족▼'); if (c.fame > 0) p.push('평판▲'); if (c.fame < 0) p.push('평판▼'); if (c.gem) p.push('보석'); return p.map(q => `<i class="${q.endsWith('▼') ? 'dn2' : ''}">${q.replace('▲', ' +').replace('▼', ' −')}</i>`).join(''); };
    later(() => play([{ who: t.who, text: t.text, face: 'b' + b }], { bg: 'map' + D.buildings[b].d, choices: t.choices.map(c => ({ t: c.label, h: hint(c) })), end(i) {
      const c = t.choices[i], r = G.answerTalk(s, b, { cash: c.cash * Math.max(G.perSec(s), 2000), happy: c.happy, fame: c.fame, gem: c.gem });
      if (!r.ok) return; snd.ding();
      play([{ who: '그 뒤', text: `${c.result} ${r.cash ? `(${r.cash > 0 ? '+' : '-'}${won(Math.abs(r.cash))})` : ''}${r.gem ? ` 보석 +${r.gem}` : ''}`, face: 'b' + b }], { bg: 'map' + D.buildings[b].d });
    } }));
  }
  function staffModal(id) {
    const x = D.staff.find(q => q.id === id), p = s.staff[id], h = p.lv > 0, st = G.staffTrustStage(s, id), c = G.staffCost(s, id), nx = [30, 70, 120][st];
    if (!h && !ready(x)) { toast(need(x)); return; }
    open('staff:' + id, box(`<div class="row" style="align-items:flex-start"><span class="por p-${id}" style="width:132px;border-radius:18px;flex:none"><img src="assets/${pic(id)}.webp" alt=""></span><div style="flex:1"><h2 style="text-align:left">${x.name}</h2><p>${x.role}${h ? ` · Lv.${p.lv}` : ''}</p><p style="margin-top:6px;color:#a86400">${x.desc}</p></div></div>
      <p style="background:#fff;border-radius:12px;padding:10px 13px">“${W(speech(id))}”</p>
      ${h ? `<div><b>신뢰도 ${Math.floor(p.trust)}${nx ? ` / ${nx}` : ''}</b><div class="pb"><i style="width:${Math.min(100, p.trust / 1.2)}%"></i></div><p style="font-size:12px;margin-top:4px">같이 일하면 저절로 올라요. 오르면 이야기가 열립니다.</p></div>
      <div class="acts">${T.staff[id].stories.map((q, i) => `<button class="btn ${i < st ? 'b' : ''} wide" data-act="story" data-id="${id}" data-i="${i}" ${i < st ? '' : 'disabled'}>${i < st ? W(q.title) + (i >= seen(id) ? '<em class="al"></em>' : '') : `이야기 ${i + 1}`}</button>`).join('')}</div>
      <div class="acts"><button class="btn ${p.assigned ? 'w' : 'g'} wide" data-act="assign" data-id="${id}">${p.assigned ? '쉬게 하기' : '함께 일하기'}</button><button class="btn wide" data-act="slv" data-id="${id}" ${c <= s.gem ? '' : 'disabled'}>${isFinite(c) ? `레벨 올리기<br>${ic('gem')} ${c}` : '최고 레벨'}</button><button class="btn w wide" data-act="gift" data-id="${id}" ${st < 3 && s.gem >= 2 ? '' : 'disabled'}>선물하기<br>${ic('gem')} 2</button></div>` : `<button class="btn g" style="padding:14px;font-size:16px" data-act="hire" data-id="${id}" ${s.gem >= x.gemCost ? '' : 'disabled'}>${x.gemCost ? `영입하기 ${ic('gem')} ${x.gemCost}` : '함께 일하기로 하기'}</button>`}
      <button class="btn w" data-act="close">닫기</button>`));
  }
  function sellModal(b, n = 1) {
    const x = s.buildings[b]; if (!x.count) return close(); n = Math.min(n, x.count);
    open('sell', box(`<h2>${D.buildings[b].name} 팔기</h2><img src="assets/b${b}.webp" alt="" style="width:130px;margin:auto"><p style="text-align:center">가진 ${x.count}채 가운데 몇 채를 파시겠어요?<br>지금 시세 ${s.market[D.buildings[b].d]} (100이 보통)</p>
      <div class="acts">${[...new Set([1, Math.min(10, x.count), x.count])].map(k => `<button class="btn wide" data-act="dosell" data-b="${b}" data-n="${k}">${k}채 팔기</button>`).join('')}</div><button class="btn w" data-act="close">그만두기</button>`));
  }
  function confirmBox(t, d, act) { open('confirm', box(`<h2>${t}</h2><p style="text-align:center">${d}</p><div class="acts"><button class="btn w wide" data-act="close">아니요</button><button class="btn r wide" data-act="${act}">네</button></div>`)); }

  /* 경매 */
  function auctionView() {
    const a = s.auction, B = D.buildings[a.b], me = a.leader === 3, names = ['남색 모자 신사', '진주 목걸이 사모님', '선글라스 청년'];
    return `<div class="scene" style="background-image:url(assets/auction.webp)"><h2>오늘의 경매</h2><div style="text-align:center"><img src="assets/b${a.b}.webp" alt="" style="width:min(46vw,210px);margin:auto;filter:drop-shadow(0 8px 14px #000)"><h2>${B.name} 1채</h2><p>평소 값은 ${won(a.base)}쯤 합니다</p></div>
      <div style="text-align:center"><p>지금 부른 값</p><div style="font-size:33px;font-weight:900;color:var(--gold2);text-shadow:0 2px 6px #000">${won(a.price)}</div><p style="font-weight:900;font-size:16px">${a.phase === 1 ? '곧 시작합니다' : a.leader < 0 ? '아직 아무도 손들지 않았어요' : me ? ic('crown') + ' 사장님이 가장 높아요!' : `${j(names[a.leader], '이', '가')} 가장 높아요`}</p></div>
      <div style="display:grid;gap:9px">${a.phase === 1 ? '<button class="hit" data-act="astart">경매 시작하기</button>' : `<button class="hit" data-act="abid" ${me ? 'disabled style="opacity:.55"' : ''}>${me ? '기다리는 중…' : '손들기! (조금 더 비싸게)'}</button>`}<button class="btn w" data-act="apass">${a.phase === 1 ? '이번엔 안 할래요' : '포기하기'}</button></div></div>`;
  }
  /* 대결 */
  const duelRate = () => D.buildings.filter(b => b.d === D0).reduce((v, b) => v + b.rent / b.period, 0) * G.C.DUEL_RATE[D0];
  function duelStart() {
    const r = T.rivals[D0], c = G.canDuel(s, D0), d = D.districts[D0], miss = D.buildings.filter(b => b.d === D0 && !s.buildings[b.id].count);
    if (s.duel.active) return;
    const rate = duelRate(), gap = G.perSec(s) / rate;
    open('duel0', box(`<div class="row"><img src="assets/${rv(D0)}.webp" alt="" style="width:112px;border-radius:14px"><div><h2 style="text-align:left">${W(r.name)}</h2><p>${W(r.title)}</p></div></div><p style="background:#fff;border-radius:12px;padding:11px 14px">“${W(r.taunt)}”</p>
      <p><b>20초 동안 월세 벌기 대결!</b> 이기면 ${D0 < 5 ? j(D.districts[D0 + 1].name, '이', '가') + ' 열려요' : '두 번째 결말이 열려요'}.</p>
      <p>${ic(miss.length ? 'x' : 'check')} 이 구역 건물 6가지 모두 갖기${miss.length ? ` (남은 것: ${miss.map(b => b.name).join(', ')})` : ''}<br>${ic(s.fame >= d.fameReq ? 'check' : 'x')} 평판 ${G.fmt(s.fame)} / ${d.fameReq}<br>${ic('chart')} 1초에 버는 돈<br><span class="cmp"><span>상대 <b>${won(rate)}</b></span><span>나 <b>${won(G.perSec(s))}</b></span></span><b>${gap > 1 ? '충분히 이길 수 있어요!' : gap > 0.55 ? '열심히 두드리면 이길 만해요' : '아직 힘들어요. 건물을 더 키우고 오세요'}</b></p>
      <div class="acts"><button class="btn w wide" data-act="close">나중에</button><button class="btn r wide" data-act="dgo" ${c.ok ? '' : 'disabled'}>대결 시작!</button></div>`));
  }
  function duelView() {
    const d = s.duel, sk = [['홍보전', '4초간 2배'], ['깜짝 할인', '5초치 한 번에'], ['단골 총출동', '상대 3초 정지']], r = T.rivals[d.d], p = d.me / Math.max(1, d.me + d.enemy) * 100;
    return `<div class="scene" style="background-image:url(assets/duel.webp)"><h2>${Math.ceil(d.left)}초 남았어요!</h2><div class="vs"><figure><img src="assets/c0.webp" alt="">우리 회사<br>${won(d.me)}</figure><figure><img src="assets/${rv(d.d)}.webp" alt="" ${d.stop > 0 ? 'style="filter:grayscale(1)"' : ''}>${W(r.name)}<br>${won(d.enemy)}</figure></div>
      <div><div class="tug"><i style="width:${p.toFixed(1)}%"></i></div></div><div class="sk">${sk.map((x, i) => `<button data-act="dsk" data-i="${i}" ${d.cd[i] > 0 ? 'disabled' : ''}>${d.cd[i] > 0 ? Math.ceil(d.cd[i]) + '초' : x[0]}<small>${x[1]}</small></button>`).join('')}</div><button class="hit" data-act="dtap">두드려서 손님 부르기! ${d.boost > 0 ? '2배!' : ''}</button></div>`;
  }
  // 빠르게 바뀌는 창은 누르는 중에 갈아 끼우지 않음
  function drawModal() {
    if (modal === 'auction') { if (!s.auction.phase) return close(); const h = auctionView(); if (h !== html.m && !holding) { html.m = h; $('modal').innerHTML = h; } }
    if (modal === 'duel' && s.duel.active) { const h = duelView(); if (h !== html.m) { html.m = h; if (!holding || now() - holding > 300) $('modal').innerHTML = h; } }
  }

  /* ---------- 이벤트 ---------- */
  function handle(ev) {
    let got = 0;
    for (const e of ev) {
      const vis = e.b !== undefined && D.buildings[e.b].d === D0;
      if (e.type === 'collected') { got += e.cash; if (vis && !modal) flyLot(e.b, '+' + G.fmt(e.cash).split(' ')[0]); }
      else if (e.type === 'repairLate' && vis) toast(`${D.buildings[e.b].name} 수리가 늦어 세입자가 서운해해요`);
      else if (e.type === 'repair' && e.auto && vis) flyLot(e.b, '수리 완료!');
      else if (e.type === 'market') {
        let nws = null;
        if (Math.random() < 0.35) { nws = T.news.filter(n => n.d <= s.district)[Math.floor(Math.random() * T.news.filter(n => n.d <= s.district).length)]; s.market = s.market.map((v, i) => nws.d < 0 || nws.d === i ? Math.max(70, Math.min(150, v + nws.idx)) : v); }
        s.market.forEach((v, i) => { hist[i].push(v); if (hist[i].length > 24) hist[i].shift(); });
        if (nws) { set($('nt'), nws.text); cls($('news'), 'on', true); clearTimeout(html.nt); html.nt = setTimeout(() => cls($('news'), 'on', false), 4000); }
      }
      else if (e.type === 'auctionOffer') { toast(`경매가 열렸어요! ${D.buildings[e.b].name}`); snd.ding(); }
      else if (e.type === 'auctionTick' && modal === 'auction') snd.tap();
      else if (e.type === 'auctionEnd') { if (e.won) { const f = () => open('won', box(`<h2>낙찰받았어요!</h2><img src="assets/b${e.b}.webp" alt="" style="width:170px;margin:auto"><p style="text-align:center">${D.buildings[e.b].name} 1채를 ${won(e.price)}에 샀습니다.<br>덤으로 ${e.gem ? `보석 ${e.gem}개` : '리모델링 1단계'}까지!</p><button class="btn" data-act="close">좋았어</button>`)); snd.win(); if (modal === 'auction') f(); else later(f); buildMap(); } else if (modal === 'auction') { toast('다른 사람이 가져갔어요. 다음 기회에!'); snd.lose(); close(); } }
      else if (e.type === 'month') { lastMonth = e; set($('nt'), `${(e.month - 1) % 12 + 1}월 정산 · 번 돈 ${won(e.income)}, 세금과 이자 ${won(e.paid)}`); }
      else if (e.type === 'eventStart') { const q = D.events[e.k], all = T.events[q.id].say, met = all.filter(l => D.staff.some(x => x.name === l.who && hired(x.id))), t = met.length ? met : all; html.ev = t[Math.floor(Math.random() * t.length)]; html.evAt = now(); snd.ding(); }
      else if (e.type === 'eventEnd') { const q = D.events[e.k], t = T.events[q.id].end; toast(e.miss ? (q.id === 'pipe' ? '물난리로 세입자들이 속상해해요' : '한참 만에 불이 들어왔어요') : t[Math.floor(Math.random() * t.length)]); }
      else if (e.type === 'year') toast(`한 해를 잘 보낸 선물로 보석 ${e.gem}개를 받았어요`);
      else if (e.type === 'duelEnd') duelEnd(e);
      else if (e.type === 'staffReady') { const x = D.staff.find(q => q.id === e.id); toast(e.stage ? `${x.name}의 새 이야기가 열렸어요` : `${x.name} 님이 함께 일하고 싶어 해요`); snd.ding(); }
      else if (e.type === 'missionDone') snd.ding();
    }
  }
  function duelEnd(e) {
    const r = T.rivals[e.d], bg = 'duel', f = rv(e.d); e.won ? snd.win() : snd.lose(); save();
    play([{ who: r.name, text: e.won ? r.win : r.lose, face: f }], { bg, end() {
      if (!e.won) { toast('건물을 더 키워서 다시 도전해 보세요'); return; }
      if (e.d === 4) { play(T.ending, { bg: 'title', end() { open('end', box(`<img class="hero" src="assets/map4.webp" alt=""><h2>오늘도 입금 완료, 달까지 해냈어요!</h2><p style="text-align:center">${s.rec.ok && s.rec.run ? `여기까지 <b>${span(s.rec.run)}</b> 걸렸어요.<br>` : ''}그런데 아직 끝이 아니에요.</p><button class="btn" data-act="mars">창밖을 본다</button>`)); } }); return; }
      if (e.d === 5) { play(T.ending2, { bg: 'map5', end() { open('end', box(`<img class="hero" src="assets/map5.webp" alt=""><h2>지구, 달, 화성 모두 입금 완료!</h2><p style="text-align:center">이야기는 여기까지지만 할 일은 남아 있어요.<br>매주 바뀌는 도전과 주간 순위, 재개발 기록 깨기에 도전해 보세요.</p><div class="acts"><button class="btn w wide" data-act="close">계속하기</button><button class="btn wide" data-act="week">이번 주 도전 보기</button></div>`)); } }); return; }
      open('open', box(`<h2>${D.districts[e.d + 1].name} 진출!</h2><img class="hero" src="assets/map${e.d + 1}.webp" alt=""><p style="text-align:center">새 건물 6가지를 살 수 있어요. 보석 ${e.gem}개도 받았습니다.</p><button class="btn g" data-act="godist" data-d="${e.d + 1}">바로 가 보기</button>`));
    } });
  }

  /* ---------- 누르기 ---------- */
  const collect = b => { const r = G.collect(s, b); if (r.ok) { flyLot(b, '+' + G.fmt(r.cash).split(' ')[0], r.stack >= 3); snd.coin(); drawMap(); } };
  function flyerTap(e) { const r = G.tap(s, now()), a = $('flyer').getBoundingClientRect(); fly(a.left + a.width / 2 - 14 - Math.random() * 34, a.top - 6 - Math.random() * 26, `+${G.fmt(r.cash).split(' ')[0]}${r.crit ? ' 대박!' : ''}`, r.crit); r.crit ? snd.coin() : snd.tap(); }
  const goDist = d => { if (d > s.district) { toast(`${D.districts[d - 1].name} 대결에서 이기면 열려요`); snd.no(); return; } D0 = d; buildMap(); html.p = null; draw(true); };
  const acts = {
    mars() { (s.seen = s.seen || {}).mars = 1; play(T.marsOpen, { bg: 'map4', end() { open('open', box(`<h2>${D.districts[5].name} 진출!</h2><img class="hero" src="assets/map5.webp" alt=""><p style="text-align:center">새 건물 6가지를 살 수 있어요.</p><button class="btn g" data-act="godist" data-d="5">바로 가 보기</button>`)); } }); },
    week() { close(); if (tab !== 'r') openTab('r'); else $('pbody').scrollTop = 0; }, rank() { rankModal(); }, skins() { skinModal(); },
    wclaim() { const r = G.claimWeek(s, now()); does(r, r.ok ? `보석 ${r.gem}개와 훈장 ${r.token}개를 받았어요!` : '', 'win'); html.p = null; drawPanel(); },
    skin(e, d) { const i = +d.i, k = D.skins[i]; if (s.skins[k.id]) { G.setSkin(s, s.skin === i ? -1 : i); snd.tap(); } else if (!does(G.buySkin(s, i), `${k.name}, 꾸몄어요!`, 'win')) return; drawHud(); skinModal(); },
    lot(e, d) { const b = +d.b, x = s.buildings[b]; if (x.stack) return collect(b); if (!x.count) { does(G.buy(s, b, 1), `${D.buildings[b].name}의 주인이 됐어요!`, 'buy'); drawMap(); return; } if (tab !== 'b') openTab('b'); },
    rent(e, d) { collect(+d.b); }, fix(e, d) { const b = +d.b, r = G.repair(s, b); if (r.ok) { flyLot(b, '고쳤어요! 평판▲', true); snd.up(); drawMap(); } else { toast(r.reason); snd.no(); } }, talk(e, d) { if (!modal) talkModal(+d.b); },
    dist(e, d) { goDist(+d.d); }, godist(e, d) { close(); goDist(+d.d); openTab(wide() ? 'b' : null); },
    tab(e, d) { openTab(d.t); }, xtab() { openTab(null); }, qty(e, d) { qty = d.n === 'max' ? 'max' : +d.n; html.p = null; drawPanel(); },
    buy(e, d) { const first = !s.buildings[+d.b].count; does(G.buy(s, +d.b, +d.n), first ? `${D.buildings[+d.b].name}의 주인이 됐어요!` : '', 'buy'); }, remodel(e, d) { const b = +d.b; if (does(G.remodel(s, b), `${j(D.buildings[b].name, '이', '가')} 더 멋져졌어요`)) flyLot(b, '리모델링!', true); },
    sell(e, d) { sellModal(+d.b); }, dosell(e, d) { const r = G.sell(s, +d.b, +d.n); close(); does(r, r.ok ? `${won(r.cash)}에 팔았어요` : '', 'coin'); },
    crew(e, d) { staffModal(d.id); }, hire(e, d) { if (does(G.hire(s, d.id), '', 'win')) { G.assign(s, d.id); const x = D.staff.find(q => q.id === d.id); close(); play([{ who: x.name, text: T.staff[d.id].hello[0] }, { who: x.name, text: `앞으로 잘 부탁드려요. ${x.desc}` }], { bg: 'map' + D0 }); } },
    evtap(e) { const r = G.eventTap(s); if (!r.ok) return; html.evAt = 0; snd.tap(); if (r.gem) fly(e.clientX || 200, (e.clientY || 200) - 10, `보석 +${r.gem}`, r.done); if (r.done) snd.win(); drawHud(); },
    pair(e, d) { const p = D.pairs.find(x => x.id === d.id); (s.seen = s.seen || {})[p.id] = 1; close(); play(T.pairs[p.id].lines.map(l => ({ ...l })), { bg: 'map' + D0, end() { openTabKeep('s'); } }); },
    bgm() { music = !music; store.set('rentday_bgm', music ? '' : '0'); bgm(); html.p = null; drawPanel(); },
    fillstaff() { let k = 0; D.staff.filter(x => hired(x.id) && !s.staff[x.id].assigned).forEach(x => { if (G.assign(s, x.id).ok) k++; }); if (k) { toast(`${k}명이 함께 일하기 시작했어요`); snd.up(); } draw(true); },
    assign(e, d) { does(s.staff[d.id].assigned ? G.unassign(s, d.id) : G.assign(s, d.id)); staffModal(d.id); }, slv(e, d) { does(G.levelStaff(s, d.id)); staffModal(d.id); }, gift(e, d) { does(G.gift(s, d.id), '고마워해요! 신뢰도가 올랐어요'); staffModal(d.id); },
    story(e, d) { const i = +d.i, q = T.staff[d.id].stories[i]; s.seen = s.seen || {}; s.seen[d.id] = Math.max(seen(d.id), i + 1); play(q.lines, { bg: 'map' + Math.min(4, D.staff.findIndex(x => x.id === d.id) % 5) }); },
    ab(e, d) { does(G.upAbility(s, d.id), '능력이 좋아졌어요'); }, loan(e, d) { const left = Math.floor((G.creditLimit(s) - s.debt) * +d.f * 0.999); does(G.loan(s, left), `${won(left)}을 빌렸어요`, 'coin'); }, repay() { does(G.repay(s, Math.min(s.debt, s.cash)), '빌린 돈을 갚았어요', 'coin'); },
    redev() { confirmBox('재개발할까요?', `지금 건물과 현금은 사라지고, 별 ${G.fmt(G.starsGain(s))}개를 받아요.`, 'doredev'); }, doredev() { const r = G.redevelop(s); close(); if (does(r, r.ok ? `별 ${G.fmt(r.gain)}개를 받았어요!` : '', 'win')) goDist(0); },
    daily() { const r = G.claimDaily(s, now()); does(r, r.ok ? `보석 ${r.gem}개와 ${won(r.cash)}을 받았어요` : '', 'win'); }, ach(e, d) { const r = G.claimAch(s, d.id); does(r, r.ok ? `보석 ${r.gem}개!` : '', 'win'); },
    achall() { let g = 0; D.achievements.forEach(a => { if (!s.ach[a.id] && aprog(a) >= a.goal) { const r = G.claimAch(s, a.id); if (r.ok) g += r.gem; } }); if (g) { toast(`보석 ${G.fmt(g)}개를 받았어요!`); snd.win(); draw(true); } },
    mission() { const m = G.mission(s); if (!m) return; if (m.done) { const r = G.claimMission(s); does(r, `${won(r.cash)}과 보석 ${r.gem}개를 받았어요`, 'win'); return; } missionModal(m); },
    missiongo() { const m = G.mission(s); close(); if (!m) return; const M = G.missionDef(s, m.i), t = mgo(M); if (M.type === 'own' || M.type === 'duelWin') { const d = M.type === 'own' ? D.buildings[M.a].d : M.a; if (d <= s.district && d !== D0) goDist(d); } if (M.type === 'duelWin') return duelStart(); if (t) { if (tab !== t) openTab(t); } else toast(mhint(M)); },
    flyer: flyerTap, all() { const r = G.collectAll(s); if (r.ok) { toast(`모두 ${won(r.cash)} 받았어요`); snd.coin(); drawMap(); } },
    speed() { const n = s.speed % (1 + s.abilities.a7) + 1; if (!s.abilities.a7) { toast('능력 메뉴의 빨리 감기를 배우면 빨라져요'); return; } G.setSpeed(s, n); snd.tap(); drawHud(); },
    auction() { if (!s.auction.phase) { toast(`다음 경매까지 ${Math.max(1, Math.ceil((G.C.AUCTION_INTERVAL - s.auctionTimer) / s.speed))}초쯤 남았어요`); return; } open('auction', auctionView()); }, astart() { G.startAuction(s); drawModal(); }, abid() { const r = G.bid(s); if (r.ok) snd.up(); else { toast(r.reason); snd.no(); } holding = false; drawModal(); }, apass() { G.passAuction(s); close(); },
    duel() { duelStart(); }, dgo() { const r = G.startDuel(s, D0); if (r.ok) { open('duel', duelView()); snd.win(); } else toast(r.reason); }, dtap(e) { G.duelTap(s); snd.tap(); fly(e.clientX, e.clientY - 20, '손님 왔어요!'); }, dsk(e, d) { if (G.duelSkill(s, +d.i).ok) snd.up(); },
    next() { if (scene.i < scene.lines.length - 1) { scene.i++; snd.tap(); drawScene(); } else endScene(); }, skip() { endScene(); }, choice(e, d) { endScene(+d.i); }, close() { close(); },
    mute() { muted = !muted; store.set('rentday_mute', muted ? '1' : ''); html.p = null; drawPanel(); }, intro() { play(T.intro, { bg: 'title' }); },
    reset() { confirmBox('정말 처음부터 할까요?', '지금까지 키운 건물과 직원이 모두 사라지고, 되돌릴 수 없어요.', 'doreset'); }, doreset() { wiped = true; store.del(KEY); location.reload(); },
    start() { if (started) return; started = true; t0 = now(); snd.win(); close(); if (!s.intro) { s.intro = 1; play(T.intro, { bg: 'title', end: welcome }); } else welcome(); },
    tnew() { open('confirm', box('<h2>처음부터 새로 할까요?</h2><p style="text-align:center">지금까지 키운 건물과 직원이 모두 사라지고, 되돌릴 수 없어요.</p><div class="acts"><button class="btn w wide" data-act="totitle">아니요</button><button class="btn r wide" data-act="doreset">네, 새로 할래요</button></div>')); }, totitle() { showTitle(); }, tmute() { acts.mute(); showTitle(); },
    offline() { const r = G.claimOffline(s); close(); if (r.ok) { toast(`${won(r.cash)}을 받았어요`); snd.win(); } }
  };
  function welcome() {
    if (offline0 > 60) { const q = G.offline(s, now()); offline0 = 0; if (q.cash > 0) later(() => open('off', box(`<img class="hero" src="assets/title.webp" alt=""><h2>다녀오셨어요?</h2><p style="text-align:center">${q.seconds >= 3600 ? Math.floor(q.seconds / 3600) + '시간 ' : ''}${Math.floor(q.seconds / 60) % 60}분 동안 직원들이 월세를 모아 뒀어요.</p><div class="big">+${won(q.cash)}</div><button class="btn" style="padding:14px;font-size:16px" data-act="offline">받기</button>`))); }
    if (gift) { gift = false; s.gem += 10; later(() => open('g', box(`<img class="hero" src="assets/title.webp" alt=""><h2>새 게임으로 바뀌었어요</h2><p style="text-align:center">예전에 해 주신 분께 감사 선물로 <b>보석 10개</b>를 드려요. 예전 기록은 새 게임과 달라서 이어지지 않아요.</p><button class="btn" data-act="close">고마워요</button>`))); }
  }
  document.addEventListener('pointerdown', () => { holding = now(); }, true);
  ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => setTimeout(() => { holding = false; }, 60), true));
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act]');
    if (t && !t.disabled && t.dataset.act && acts[t.dataset.act]) { e.stopPropagation(); if (s) acts[t.dataset.act](e, t.dataset); return; }
    if (!t && e.target.closest('#stage') && !tab) flyerTap(e); else if (!t && e.target.closest('#stage') && tab && !wide()) openTab(null);
  });
  document.addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); if (modal === 'scene' && !(scene.choices && scene.i === scene.lines.length - 1)) acts.next(); else if (!modal) flyerTap({}); } if (e.code === 'Escape' && modal && !['scene', 'duel', 'auction', 'title', 'off'].includes(modal)) close(); });

  /* ---------- 돌리기 ---------- */
  function draw(all) { drawHud(); drawMap(); if (all) drawPanel(); }
  let t0 = now(), n = 0, saveAt = 0;
  function loop() {
    const t = now(), dt = (t - t0) / 1000; t0 = t;
    if (n % 2 === 0) bgm();
    if (!started) return;                                       // 첫 화면에서는 시간이 가지 않음
    if (dt > 60) { offline0 = dt; welcome(); return; }           // 오래 쉬었다 온 경우
    if (modal === 'off') return;
    if (!(modal === 'scene' || modal === 'confirm')) handle(G.tick(s, dt, t)); else s.last = t; // 이야기를 읽는 동안은 멈춤
    drawModal();
    if (modal !== 'duel' && modal !== 'auction' && modal !== 'scene') { if (n % 2 === 0) draw(false); if (n % 5 === 0) drawPanel(); }
    if (n % 10 === 0) weekCheck();
    n++; if (t > saveAt) { saveAt = t + 5000; save(); }
  }
  let gift = false, started = false;
  /* 첫 화면: 내가 마지막으로 키우던 동네와 건물이 그대로 보임 */
  function showTitle() {
    const old = !!s.intro, d = s.district; let k = 0;
    const logo = ['오늘도', '입금 완료'].map(w => '<span>' + [...w].map(c => c === ' ' ? '<i class="gap"></i>' : `<i data-c="${c}" style="animation-delay:${k++ * 0.07}s">${c}</i>`).join('') + '</span>').join('');
    open('title', `<div class="home key"><div class="glow"></div><div class="coins">${[...Array(9)].map((_, i) => `<i style="left:${6 + i * 11}%;animation-delay:${-i * 1.7}s;animation-duration:${7 + i % 4 * 1.5}s;font-size:${15 + i % 3 * 7}px">${ic('coin')}</i>`).join('')}</div>
      <h1 class="hl" aria-label="오늘도 입금 완료">${logo}<small>${old ? '다시 오셨군요, 사장님!' : '골목 빌라에서 화성까지'}</small></h1>
      <div></div>
      <div class="hp">${old ? `<div class="hs"><span>${ic('map')}${D.districts[d].name}</span><span>${ic('home')}건물 ${G.fmt(s.buildings.reduce((n, x) => n + x.count, 0))}채</span><span>${ic('coin')}${won(s.cash)}</span></div>` : '<p>할머니가 물려주신 작은 빌라 한 채.<br>세상에서 제일 다정한 건물주가 되어 보세요!</p>'}
        <button class="go1" data-act="start">${old ? '이어서 하기' : '시작하기'}</button>
        <div class="hr">${old ? '<button data-act="tnew">처음부터 하기</button>' : ''}<button data-act="tmute">소리 ${muted ? '켜기' : '끄기'}</button></div></div></div>`);
  }
  function boot() {
    const raw = store.get(KEY); muted = store.get('rentday_mute') === '1';
    s = raw ? G.load(raw, now()) : G.newState(now());
    if (raw) { try { const o = JSON.parse(raw); s.seen = o.seen && typeof o.seen === 'object' ? o.seen : {}; s.intro = o.intro ? 1 : 0; s.told = o.told; } catch (_) {} offline0 = (now() - s.last) / 1000; }
    else gift = !!store.get('daegunmulju_tycoon_clean_v11');
    D0 = s.district; buildMap(); openTab(null); draw(true); showTitle();
    ['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', rv(D0)].forEach(i => { new Image().src = `assets/${i}.webp`; }); // 말할 때 그림이 늦게 뜨지 않게
    setInterval(loop, 100); addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); bgm(); });
    let w = wide(); addEventListener('resize', () => { if (wide() !== w) { w = wide(); openTab(null); } });
  }
  window.RentDay = { get s() { return s; }, open: acts };
  boot();
})();
