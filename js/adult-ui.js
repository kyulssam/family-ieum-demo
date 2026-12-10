(function (global) {
  'use strict';

  const Ieum = (global.Ieum = global.Ieum || {});

  const state = {
    tab: 'home', // 'home' | 'cards' | 'anniversaries' | 'timeline' | 'stories' | 'map' | 'admin'
    meId: '',
    timelineFilter: 'all', // 'all' | 'event' | 'trip' | 'story'
    tripViewMode: 'timeline', // 'timeline' | 'tripmap'
    adminSubTab: 'approvals', // 'approvals' | 'settings' | 'tables' | 'integrations'
    loginEmail: '',
    loginError: '',
    mapState: { selectedHomeIds: [], routeResult: null, focusedHomeId: '' }
  };

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getCurrentUser() {
    const sess = Ieum.App.getSession();
    if (!sess.adultEmail) return null;
    return Ieum.Store.verifyAdultEmail(sess.adultEmail);
  }

  function render(container, opts) {
    document.body.className = 'theme-adult min-h-screen';
    if (opts && opts.tab) state.tab = opts.tab;

    const user = getCurrentUser();
    if (!user) {
      renderLoginGate(container);
      return;
    }
    if (!state.meId) {
      state.meId = user.personId || Ieum.Store.getApprovedPeople()[0]?.id || '';
    }
    renderAdultShell(container, user);

    if (opts && opts.highlightStoryId) {
      const st = Ieum.Store.getDb().stories.find((s) => s.id === opts.highlightStoryId);
      if (st) openStoryDetailModal(st, user);
    }
  }

  function renderLoginGate(container) {
    const db = Ieum.Store.getDb();
    const cfg = Ieum.Config.get();

    container.innerHTML =
      '<div class="min-h-screen flex flex-col items-center justify-center px-4 py-10">' +
      '  <div class="adult-card w-full max-w-md p-7">' +
      '    <div class="flex items-center justify-between mb-4">' +
      '      <span class="badge-pill badge-adult-mint">어른용 로그인</span>' +
      '      <button type="button" id="btnAdultBackLanding" class="text-sm text-[#006241] underline">← 모드 선택</button>' +
      '    </div>' +
      '    <h1 class="text-2xl mb-1">우리가족 이음 · 가족 기록장</h1>' +
      '    <p class="text-sm text-[rgba(0,0,0,0.58)] mb-5">가족 명단(Users)에 등록된 구글 계정 이메일만 들어올 수 있어요.</p>' +
      '    <form id="adultLoginForm" class="space-y-3">' +
      '      <div>' +
      '        <label class="block text-xs font-semibold text-gray-600 mb-1">등록된 가족 이메일</label>' +
      '        <input type="email" id="adultEmailInput" class="ieum-input" value="' + esc(state.loginEmail) + '" placeholder="예: haneul@family.example" required>' +
      '      </div>' +
      (state.loginError ? '<p class="text-xs font-semibold text-[#ce1736]">' + esc(state.loginError) + '</p>' : '') +
      '      <button type="submit" class="pill-btn pill-btn-adult w-full">구글 계정(이메일) 확인 후 입장</button>' +
      '    </form>' +
      (cfg.GOOGLE_CLIENT_ID
        ? '<div class="mt-3 text-center text-xs text-[#006241]">Google Identity Services 연동 활성됨</div>'
        : '') +
      '    <div class="mt-6 pt-5 border-t border-[#edebe9]">' +
      '      <div class="text-xs font-semibold text-gray-500 mb-2">체험용 빠른 입장 (등록된 계정)</div>' +
      '      <div class="flex flex-wrap gap-2">' +
      db.users
        .slice(0, 4)
        .map(
          (u) =>
            '<button type="button" class="pill-btn pill-btn-adult-outline text-xs py-1.5 px-3 quick-login-btn" data-email="' + esc(u.email) + '">' +
            esc(u.name) + ' (' + (u.role === 'admin' ? '관리자' : '편집자') + ')' +
            '</button>'
        )
        .join('') +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    container.querySelector('#btnAdultBackLanding').addEventListener('click', () => Ieum.App.goMode('landing'));
    container.querySelector('#adultLoginForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = container.querySelector('#adultEmailInput').value.trim();
      state.loginEmail = email;
      const found = Ieum.Store.verifyAdultEmail(email);
      if (!found) {
        state.loginError = '등록되지 않은 이메일이에요. 관리자에게 가족 명단 등록을 요청해 주세요.';
        renderLoginGate(container);
        return;
      }
      state.loginError = '';
      state.meId = found.personId || '';
      Ieum.App.updateSession({ adultEmail: found.email });
      render(container);
    });

    container.querySelectorAll('.quick-login-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const email = btn.getAttribute('data-email');
        const found = Ieum.Store.verifyAdultEmail(email);
        if (found) {
          state.loginError = '';
          state.meId = found.personId || '';
          Ieum.App.updateSession({ adultEmail: found.email });
          render(container);
        }
      });
    });
  }

  function renderAdultShell(container, user) {
    const pendingCount = Ieum.Store.getPendingPeople().length;
    const tabs = [
      { id: 'home', label: '홈' },
      { id: 'cards', label: '가족 카드' },
      { id: 'anniversaries', label: '기념일' },
      { id: 'timeline', label: '가족 연대기' },
      { id: 'stories', label: '소소한 이야기' },
      { id: 'map', label: '우리 가족 지도' }
    ];
    if (user.role === 'admin') {
      tabs.push({ id: 'admin', label: '관리' + (pendingCount ? ' (' + pendingCount + ')' : '') });
    }

    container.innerHTML =
      '<header class="bg-white/90 backdrop-blur border-b border-[#edebe9] sticky top-0 z-30">' +
      '  <div class="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">' +
      '    <div class="flex items-center gap-3">' +
      '      <button type="button" id="btnAdultLanding" class="text-xs px-3 py-1.5 rounded-full bg-[#f2f0eb] text-[#1E3932] font-semibold">← 모드 선택</button>' +
      '      <div>' +
      '        <div class="text-lg font-bold text-[#006241] leading-tight">우리가족 이음</div>' +
      '        <div class="text-xs text-[rgba(0,0,0,0.58)]">' + esc(user.name) + ' · ' + (user.role === 'admin' ? '관리자' : '가족 편집자') + '</div>' +
      '      </div>' +
      '    </div>' +
      '    <div class="flex items-center gap-2">' +
      '      <button type="button" id="btnSwitchKids" class="pill-btn pill-btn-adult-outline text-xs py-1.5 px-3">어린이용 보기</button>' +
      '      <button type="button" id="btnAdultLogout" class="text-xs text-gray-500 underline ml-1">로그아웃</button>' +
      '    </div>' +
      '  </div>' +
      '  <nav class="max-w-6xl mx-auto px-4 flex gap-1.5 overflow-x-auto no-scrollbar pb-2.5">' +
      tabs
        .map((t) => {
          const active = state.tab === t.id;
          return (
            '<button type="button" class="pill-btn text-sm px-4 py-1.5 flex-shrink-0 ' +
            (active ? 'pill-btn-adult' : 'bg-[#f2f0eb] text-[#1E3932] hover:bg-[#d4e9e2]') +
            '" data-adult-tab="' + t.id + '">' +
            esc(t.label) +
            '</button>'
          );
        })
        .join('') +
      '  </nav>' +
      '</header>' +
      '<main class="max-w-6xl mx-auto px-4 pt-5 pb-24" id="adultTabBody"></main>' +
      '<button type="button" id="adultFabBtn" class="adult-fab">+ 기록하기</button>';

    container.querySelector('#btnAdultLanding').addEventListener('click', () => Ieum.App.goMode('landing'));
    container.querySelector('#btnSwitchKids').addEventListener('click', () => Ieum.App.goMode('kids'));
    container.querySelector('#btnAdultLogout').addEventListener('click', () => {
      Ieum.App.updateSession({ adultEmail: '' });
      render(container);
    });
    container.querySelectorAll('[data-adult-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tab = btn.getAttribute('data-adult-tab');
        renderAdultShell(container, user);
      });
    });
    container.querySelector('#adultFabBtn').addEventListener('click', () => openQuickCreateMenu(user, container));

    const body = container.querySelector('#adultTabBody');
    if (state.tab === 'home') renderHomeTab(body, user, container);
    else if (state.tab === 'cards') renderCardsTab(body, user, container);
    else if (state.tab === 'anniversaries') renderAnniversariesTab(body, user, container);
    else if (state.tab === 'timeline') renderTimelineTab(body, user, container);
    else if (state.tab === 'stories') renderStoriesTab(body, user, container);
    else if (state.tab === 'map') Ieum.Kakao.renderFamilyMap(body, state.mapState);
    else if (state.tab === 'admin') renderAdminTab(body, user, container);
  }

  function openQuickCreateMenu(user, rootContainer) {
    const html =
      '<div class="p-6 theme-adult">' +
      '  <div class="flex items-center justify-between mb-4">' +
      '    <h3 class="text-xl">무엇을 기록할까요?</h3>' +
      '    <button type="button" data-close-modal class="text-2xl text-gray-400">&times;</button>' +
      '  </div>' +
      '  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
      '    <button type="button" class="adult-card p-4 text-left border border-[#edebe9] hover:border-[#00754A]" id="fabNewStory">' +
      '      <div class="text-lg font-bold text-[#006241]">💬 소소한 이야기</div>' +
      '      <div class="text-xs text-gray-500 mt-1">일상·상장 소식 쓰고 카톡으로 알리기</div>' +
      '    </button>' +
      '    <button type="button" class="adult-card p-4 text-left border border-[#edebe9] hover:border-[#00754A]" id="fabNewAnn">' +
      '      <div class="text-lg font-bold text-[#006241]">🎂 기념일 등록</div>' +
      '      <div class="text-xs text-gray-500 mt-1">생일·결혼기념일·기일 캘린더 등록</div>' +
      '    </button>' +
      '    <button type="button" class="adult-card p-4 text-left border border-[#edebe9] hover:border-[#00754A]" id="fabNewEvent">' +
      '      <div class="text-lg font-bold text-[#006241]">📜 집안 대소사</div>' +
      '      <div class="text-xs text-gray-500 mt-1">결혼·출생·돌·졸업·장례 기록</div>' +
      '    </button>' +
      '    <button type="button" class="adult-card p-4 text-left border border-[#edebe9] hover:border-[#00754A]" id="fabNewTrip">' +
      '      <div class="text-lg font-bold text-[#006241]">✈️ 함께한 여행</div>' +
      '      <div class="text-xs text-gray-500 mt-1">가족 여행 사진과 한 줄 소감</div>' +
      '    </button>' +
      '  </div>' +
      '</div>';

    Ieum.UI.openModal(html);
    document.getElementById('fabNewStory').addEventListener('click', () => openStoryModal(null, user, rootContainer));
    document.getElementById('fabNewAnn').addEventListener('click', () => openAnniversaryModal(null, rootContainer));
    document.getElementById('fabNewEvent').addEventListener('click', () => openEventModal(null, rootContainer));
    document.getElementById('fabNewTrip').addEventListener('click', () => openTripModal(null, rootContainer));
  }

  function getUpcomingAnniversaries(todayInput) {
    const db = Ieum.Store.getDb();
    const today = todayInput ? new Date(todayInput) : new Date();
    return (db.anniversaries || [])
      .map((ann) => {
        const occ = Ieum.Lunar.getUpcomingDateForMonthDay(ann.date, ann.calendarType, today);
        return Object.assign({}, ann, {
          nextSolarDate: occ ? occ.solarDate : ann.date,
          dDay: occ ? occ.dDay : 999
        });
      })
      .sort((a, b) => a.dDay - b.dDay);
  }

  function renderHomeTab(body, user, rootContainer) {
    const db = Ieum.Store.getDb();
    const today = new Date();
    const upcoming3 = getUpcomingAnniversaries(today).slice(0, 3);
    const latestStory = (db.stories || [])[0] || null;
    const people = Ieum.Store.getApprovedPeople();
    const milestones = Ieum.AgeZodiac.getMilestoneSuggestions(people, db.ageNames, db.settings, today);
    const pendingCount = Ieum.Store.getPendingPeople().length;

    body.innerHTML =
      '<div class="space-y-6">' +
      '  <!-- Warm Cream Hero: Upcoming Anniversaries D-day -->' +
      '  <section class="adult-card p-6 border border-[#edebe9]">' +
      '    <div class="flex flex-wrap items-center justify-between gap-2 mb-4">' +
      '      <div>' +
      '        <span class="badge-pill badge-adult-gold mb-1">다가오는 기념일 D-day</span>' +
      '        <h2 class="text-xl">놓치지 말아야 할 우리 가족 날</h2>' +
      '      </div>' +
      '      <button type="button" class="pill-btn pill-btn-adult-outline text-xs py-1.5 px-4" data-go-tab="anniversaries">전체 기념일 →</button>' +
      '    </div>' +
      '    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">' +
      (upcoming3.length
        ? upcoming3
            .map(
              (a) =>
                '<div class="rounded-xl p-4 bg-[#f2f0eb] flex flex-col justify-between">' +
                '  <div class="flex items-center justify-between mb-2">' +
                '    <span class="badge-pill badge-adult-gold">' + (a.dDay === 0 ? 'D-DAY!' : 'D-' + a.dDay) + '</span>' +
                '    <span class="text-xs text-[rgba(0,0,0,0.58)]">' + (a.calendarType === 'lunar' ? '음력' : '양력') + ' · ' + esc(a.type) + '</span>' +
                '  </div>' +
                '  <div class="font-bold text-[#1E3932] text-base">' + esc(a.title) + '</div>' +
                '  <div class="text-xs text-[rgba(0,0,0,0.58)] mt-1">올해 일정: ' + esc(a.nextSolarDate) + '</div>' +
                '</div>'
            )
            .join('')
        : '<div class="col-span-full text-sm text-gray-500">등록된 기념일이 없어요.</div>') +
      '    </div>' +
      (milestones.length
        ? '<div class="mt-4 pt-4 border-t border-[#edebe9] space-y-2">' +
          '  <div class="text-xs font-bold text-[#006241]">✨ 한 달 내 맞이하는 특별한 나이 이름 생일</div>' +
          milestones
            .map(
              (m) =>
                '<div class="flex flex-wrap items-center justify-between gap-2 bg-[#d4e9e2]/50 rounded-xl px-4 py-2.5">' +
                '  <span class="text-sm font-semibold text-[#1E3932]">' + esc(m.suggestionText) + '</span>' +
                '  <button type="button" class="pill-btn pill-btn-adult text-xs py-1 px-3 suggest-add-ann" data-pid="' + m.person.id + '" data-aname="' + esc(m.ageName.name) + '">기념일 캘린더에 추가</button>' +
                '</div>'
            )
            .join('') +
          '</div>'
        : '') +
      '  </section>' +
      '  <!-- House Green Band: Latest Story -->' +
      (latestStory
        ? '<section class="adult-house-band rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">' +
          '  <div>' +
          '    <div class="text-xs text-[#d4e9e2] font-semibold mb-1">최근 소소한 이야기 · ' + esc(latestStory.createdAt) + ' · ' + esc(latestStory.authorName) + '</div>' +
          '    <h3 class="text-xl font-bold text-white mb-1">' + esc(latestStory.title) + '</h3>' +
          '    <p class="text-sm text-white/80 line-clamp-2">' + esc(latestStory.body) + '</p>' +
          '  </div>' +
          '  <button type="button" id="btnHomeOpenStory" class="pill-btn bg-white text-[#1E3932] px-5 py-2.5 flex-shrink-0 font-bold">이야기 보기</button>' +
          '</section>'
        : '') +
      (user.role === 'admin' && pendingCount > 0
        ? '<div class="adult-card p-4 bg-[#fff8e7] border border-[#cba258] flex flex-wrap items-center justify-between gap-3">' +
          '  <div class="text-sm font-semibold text-[#1E3932]">📩 가족 정보 입력 링크로 들어온 <strong>승인 대기 ' + pendingCount + '건</strong>이 있어요.</div>' +
          '  <button type="button" class="pill-btn pill-btn-adult text-xs py-1.5 px-4" data-go-tab="admin">승인하러 가기</button>' +
          '</div>'
        : '') +
      '  <!-- White Card Grid Menu -->' +
      '  <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">' +
      '    <button type="button" class="adult-card p-5 text-left hover:translate-y-[-2px] transition" data-go-tab="cards">' +
      '      <div class="text-xs font-semibold text-[#00754A] mb-1">가족 ' + people.length + '명</div>' +
      '      <div class="text-lg font-bold text-[#006241]">가족 카드</div>' +
      '      <p class="text-xs text-[rgba(0,0,0,0.58)] mt-1">촌수·호칭·만 나이·연락처·좋아하는 것</p>' +
      '    </button>' +
      '    <button type="button" class="adult-card p-5 text-left hover:translate-y-[-2px] transition" data-go-tab="anniversaries">' +
      '      <div class="text-xs font-semibold text-[#00754A] mb-1">기념일 ' + db.anniversaries.length + '건</div>' +
      '      <div class="text-lg font-bold text-[#006241]">기념일 · 캘린더</div>' +
      '      <p class="text-xs text-[rgba(0,0,0,0.58)] mt-1">양력 반복 + 음력 10년치 자동 등록</p>' +
      '    </button>' +
      '    <button type="button" class="adult-card p-5 text-left hover:translate-y-[-2px] transition" data-go-tab="timeline">' +
      '      <div class="text-xs font-semibold text-[#00754A] mb-1">기록 ' + (db.familyEvents.length + db.trips.length) + '건</div>' +
      '      <div class="text-lg font-bold text-[#006241]">가족 연대기</div>' +
      '      <p class="text-xs text-[rgba(0,0,0,0.58)] mt-1">집안 대소사 · 함께한 여행 연도별 모아보기</p>' +
      '    </button>' +
      '    <button type="button" class="adult-card p-5 text-left hover:translate-y-[-2px] transition" data-go-tab="map">' +
      '      <div class="text-xs font-semibold text-[#00754A] mb-1">집 ' + db.homes.length + '곳</div>' +
      '      <div class="text-lg font-bold text-[#006241]">우리 가족 지도</div>' +
      '      <p class="text-xs text-[rgba(0,0,0,0.58)] mt-1">두 집 누르면 자동차 거리·예상 시간 계산</p>' +
      '    </button>' +
      '  </section>' +
      '</div>';

    body.querySelectorAll('[data-go-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        state.tab = el.getAttribute('data-go-tab');
        renderAdultShell(rootContainer, user);
      });
    });

    const storyBtn = body.querySelector('#btnHomeOpenStory');
    if (storyBtn) {
      storyBtn.addEventListener('click', () => {
        state.tab = 'stories';
        renderAdultShell(rootContainer, user);
      });
    }

    body.querySelectorAll('.suggest-add-ann').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pid = btn.getAttribute('data-pid');
        const aname = btn.getAttribute('data-aname');
        const p = Ieum.Store.getPersonById(pid);
        if (!p) return;
        await Ieum.Store.saveAnniversary({
          title: p.name + '님 ' + aname + ' 생신',
          personIds: [p.id],
          type: '생일',
          date: p.celebrateCalendar === 'lunar' && p.lunarBirth ? p.lunarBirth : p.solarBirth,
          calendarType: p.celebrateCalendar || 'solar',
          notifyDays: [7, 1, 0]
        });
        Ieum.UI.toast(p.name + '님 ' + aname + ' 생신을 기념일에 추가했어요!');
        renderHomeTab(body, user, rootContainer);
      });
    });
  }

  function renderCardsTab(body, user, rootContainer) {
    const db = Ieum.Store.getDb();
    const people = Ieum.Store.getApprovedPeople();
    const today = new Date();
    const me = people.find((p) => p.id === state.meId) || people[0];

    body.innerHTML =
      '<div class="flex flex-wrap items-center justify-between gap-3 mb-5">' +
      '  <div class="flex items-center gap-2">' +
      '    <span class="text-sm font-semibold text-[#006241]">기준 인물("나"):</span>' +
      '    <select id="adultMeSelect" class="ieum-select w-auto py-1.5">' +
      people.map((p) => '<option value="' + p.id + '" ' + (p.id === me.id ? 'selected' : '') + '>' + esc(p.name) + '</option>').join('') +
      '    </select>' +
      '  </div>' +
      (user.role === 'admin'
        ? '<button type="button" id="btnAddPerson" class="pill-btn pill-btn-adult text-sm">+ 가족 구성원 추가</button>'
        : '') +
      '</div>' +
      '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">' +
      people
        .map((p) => {
          const kin = Ieum.Kinship.calculateKinship(me.id, p.id, people, db.titles, today);
          const home = p.homeId ? Ieum.Store.getHomeById(p.homeId) : null;
          const bday = Ieum.Lunar.getUpcomingBirthday(p, today);
          const prof = Ieum.Store.getProfile(p.id);
          const zodiac = Ieum.AgeZodiac.getPersonZodiac(p, db.zodiac);
          const ageName = Ieum.AgeZodiac.getPersonAgeNameStatus(p, db.ageNames, db.settings, today);

          const primaryBday =
            p.celebrateCalendar === 'lunar' && p.lunarBirth
              ? '음력 ' + Ieum.Lunar.formatShortMD(p.lunarBirth) + ' (챙김)'
              : '양력 ' + Ieum.Lunar.formatShortMD(p.solarBirth) + ' (챙김)';
          const secondaryBday =
            p.celebrateCalendar === 'lunar'
              ? (bday && bday.thisYearSolarForLunar ? '올해 양력 ' + Ieum.Lunar.formatShortMD(bday.thisYearSolarForLunar) : '')
              : (p.lunarBirth ? '음력 ' + Ieum.Lunar.formatShortMD(p.lunarBirth) : '');

          return (
            '<div class="adult-card p-5 flex flex-col justify-between gap-3">' +
            '  <div>' +
            '    <div class="flex items-start justify-between gap-2">' +
            '      <div class="flex items-center gap-3">' +
            '        <img src="' + Ieum.Art.getPersonPhotoUrl(p) + '" alt="' + esc(p.name) + '" class="w-16 h-16 avatar-circle">' +
            '        <div>' +
            '          <div class="flex items-center gap-1.5 flex-wrap">' +
            '            <span class="text-lg font-bold text-[#006241]">' + esc(p.name) + '</span>' +
            '            <span class="badge-pill badge-adult-mint">' + esc(kin.title) + ' · ' + esc(kin.chonLabel) + '</span>' +
            '          </div>' +
            '          <div class="text-xs text-[rgba(0,0,0,0.58)] mt-0.5">' +
            (p.isDeceased
              ? '고인'
              : '만 ' + (kin.fullAge !== null ? kin.fullAge : '-') + '세 (세는 나이 ' + (kin.koreanAge !== null ? kin.koreanAge : '-') + '세)') +
            (zodiac ? ' · ' + esc(zodiac.animal) + '띠' : '') +
            '          </div>' +
            '        </div>' +
            '      </div>' +
            (user.role === 'admin'
              ? '<button type="button" class="text-xs text-[#00754A] underline edit-person-btn" data-pid="' + p.id + '">수정</button>'
              : '') +
            '    </div>' +
            (ageName ? '<div class="mt-2"><span class="badge-pill badge-adult-gold">' + esc(ageName.badge) + '</span></div>' : '') +
            '    <div class="mt-3 pt-3 border-t border-[#edebe9] text-xs space-y-1 text-[rgba(0,0,0,0.75)]">' +
            '      <div><strong>생일:</strong> ' + esc(primaryBday) + (secondaryBday ? ' <span class="text-gray-400">(' + esc(secondaryBday) + ')</span>' : '') + '</div>' +
            (p.phone ? '<div><strong>연락처:</strong> ' + esc(p.phone) + '</div>' : '') +
            (p.email ? '<div><strong>이메일:</strong> ' + esc(p.email) + '</div>' : '') +
            (home ? '<div><strong>사는 곳:</strong> ' + esc(home.address) + '</div>' : '') +
            (prof.favoriteFood || prof.mbti || prof.hobby
              ? '<div class="pt-1 text-[rgba(0,0,0,0.58)]">' +
                [
                  prof.favoriteColorName ? '색: ' + prof.favoriteColorName : '',
                  prof.favoriteFood ? '음식: ' + prof.favoriteFood : '',
                  prof.hobby ? '취미: ' + prof.hobby : '',
                  prof.mbti ? 'MBTI: ' + prof.mbti + '(참고용)' : ''
                ]
                  .filter(Boolean)
                  .join(' · ') +
                '</div>'
              : '') +
            '    </div>' +
            '  </div>' +
            '</div>'
          );
        })
        .join('') +
      '</div>';

    body.querySelector('#adultMeSelect').addEventListener('change', (e) => {
      state.meId = e.target.value;
      renderCardsTab(body, user, rootContainer);
    });

    const addBtn = body.querySelector('#btnAddPerson');
    if (addBtn) addBtn.addEventListener('click', () => openPersonModal(null, rootContainer));

    body.querySelectorAll('.edit-person-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = Ieum.Store.getPersonById(btn.getAttribute('data-pid'));
        openPersonModal(p, rootContainer);
      });
    });
  }

  function openPersonModal(person, rootContainer) {
    const db = Ieum.Store.getDb();
    const people = Ieum.Store.getApprovedPeople();
    const p = person || {
      name: '',
      gender: 'F',
      solarBirth: '',
      lunarBirth: '',
      celebrateCalendar: 'solar',
      fatherId: '',
      motherId: '',
      spouseId: '',
      homeId: '',
      isMarried: false,
      nickname: '',
      email: '',
      phone: '',
      isDeceased: false
    };
    const prof = person ? Ieum.Store.getProfile(person.id) : {};

    const html =
      '<form id="personForm" class="p-6 theme-adult space-y-3">' +
      '  <div class="flex items-center justify-between mb-2">' +
      '    <h3 class="text-xl">' + (person ? '가족 정보 수정' : '새 가족 추가') + '</h3>' +
      '    <button type="button" data-close-modal class="text-2xl text-gray-400">&times;</button>' +
      '  </div>' +
      '  <div class="grid grid-cols-2 gap-3">' +
      '    <div><label class="text-xs font-semibold">이름 *</label><input name="name" class="ieum-input" value="' + esc(p.name) + '" required></div>' +
      '    <div><label class="text-xs font-semibold">성별 *</label><select name="gender" class="ieum-select"><option value="M" ' + (p.gender === 'M' ? 'selected' : '') + '>남성</option><option value="F" ' + (p.gender === 'F' ? 'selected' : '') + '>여성</option></select></div>' +
      '  </div>' +
      '  <div class="grid grid-cols-2 gap-3">' +
      '    <div><label class="text-xs font-semibold">양력 생일</label><input type="date" name="solarBirth" id="pfSolar" class="ieum-input" value="' + esc(p.solarBirth) + '"></div>' +
      '    <div><label class="text-xs font-semibold">음력 생일 (YYYY-MM-DD)</label><input type="text" name="lunarBirth" id="pfLunar" class="ieum-input" value="' + esc(p.lunarBirth) + '" placeholder="예: 1984-04-14"></div>' +
      '  </div>' +
      '  <div class="grid grid-cols-2 gap-3">' +
      '    <div><label class="text-xs font-semibold">챙기는 생일</label><select name="celebrateCalendar" class="ieum-select"><option value="solar" ' + (p.celebrateCalendar !== 'lunar' ? 'selected' : '') + '>양력</option><option value="lunar" ' + (p.celebrateCalendar === 'lunar' ? 'selected' : '') + '>음력</option></select></div>' +
      '    <div><label class="text-xs font-semibold">별칭 (호칭 대신 표시)</label><input name="nickname" class="ieum-input" value="' + esc(p.nickname) + '" placeholder="예: 포항 할머니"></div>' +
      '  </div>' +
      '  <div class="grid grid-cols-3 gap-2">' +
      '    <div><label class="text-xs font-semibold">아버지</label><select name="fatherId" class="ieum-select"><option value="">없음</option>' +
      people.filter((x) => !person || x.id !== person.id).map((x) => '<option value="' + x.id + '" ' + (p.fatherId === x.id ? 'selected' : '') + '>' + esc(x.name) + '</option>').join('') +
      '</select></div>' +
      '    <div><label class="text-xs font-semibold">어머니</label><select name="motherId" class="ieum-select"><option value="">없음</option>' +
      people.filter((x) => !person || x.id !== person.id).map((x) => '<option value="' + x.id + '" ' + (p.motherId === x.id ? 'selected' : '') + '>' + esc(x.name) + '</option>').join('') +
      '</select></div>' +
      '    <div><label class="text-xs font-semibold">배우자</label><select name="spouseId" class="ieum-select"><option value="">없음</option>' +
      people.filter((x) => !person || x.id !== person.id).map((x) => '<option value="' + x.id + '" ' + (p.spouseId === x.id ? 'selected' : '') + '>' + esc(x.name) + '</option>').join('') +
      '</select></div>' +
      '  </div>' +
      '  <div class="grid grid-cols-2 gap-3">' +
      '    <div><label class="text-xs font-semibold">집 선택</label><select name="homeId" class="ieum-select"><option value="">직접 입력</option>' +
      db.homes.map((h) => '<option value="' + h.homeId + '" ' + (p.homeId === h.homeId ? 'selected' : '') + '>' + esc(h.label) + '</option>').join('') +
      '</select></div>' +
      '    <div><label class="text-xs font-semibold">연락처</label><input name="phone" class="ieum-input" value="' + esc(p.phone) + '"></div>' +
      '  </div>' +
      '  <div class="grid grid-cols-2 gap-3">' +
      '    <div><label class="text-xs font-semibold">이메일</label><input type="email" name="email" class="ieum-input" value="' + esc(p.email) + '"></div>' +
      '    <div class="flex items-center gap-4 pt-5">' +
      '      <label class="text-xs flex items-center gap-1"><input type="checkbox" name="isMarried" ' + (p.isMarried ? 'checked' : '') + '> 기혼</label>' +
      '      <label class="text-xs flex items-center gap-1"><input type="checkbox" name="isDeceased" ' + (p.isDeceased ? 'checked' : '') + '> 고인</label>' +
      '    </div>' +
      '  </div>' +
      '  <div class="grid grid-cols-2 gap-3 pt-2 border-t border-[#edebe9]">' +
      '    <div><label class="text-xs font-semibold">좋아하는 음식</label><input name="favoriteFood" class="ieum-input" value="' + esc(prof.favoriteFood || '') + '"></div>' +
      '    <div><label class="text-xs font-semibold">취미</label><input name="hobby" class="ieum-input" value="' + esc(prof.hobby || '') + '"></div>' +
      '  </div>' +
      '  <div class="flex justify-between items-center pt-3">' +
      (person ? '<button type="button" id="btnDeletePerson" class="text-xs text-[#ce1736] underline">구성원 삭제</button>' : '<span></span>') +
      '    <div class="flex gap-2">' +
      '      <button type="button" data-close-modal class="pill-btn pill-btn-adult-outline text-sm">취소</button>' +
      '      <button type="submit" class="pill-btn pill-btn-adult text-sm">저장하기</button>' +
      '    </div>' +
      '  </div>' +
      '</form>';

    Ieum.UI.openModal(html);

    const solarEl = document.getElementById('pfSolar');
    const lunarEl = document.getElementById('pfLunar');
    solarEl.addEventListener('change', () => {
      const parsed = Ieum.Lunar.parseYMD(solarEl.value);
      if (parsed) {
        const l = Ieum.Lunar.solarToLunar(parsed.year, parsed.month, parsed.day);
        if (l) lunarEl.value = l.formatted;
      }
    });

    if (person) {
      document.getElementById('btnDeletePerson').addEventListener('click', async () => {
        if (!confirm(person.name + ' 님의 정보를 삭제할까요?')) return;
        await Ieum.Store.deletePerson(person.id);
        Ieum.UI.closeModal();
        Ieum.UI.toast('삭제했어요.');
        renderAdultShell(rootContainer, getCurrentUser());
      });
    }

    document.getElementById('personForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await Ieum.Store.savePerson(
        {
          id: person ? person.id : undefined,
          name: fd.get('name').trim(),
          gender: fd.get('gender'),
          solarBirth: fd.get('solarBirth'),
          lunarBirth: fd.get('lunarBirth').trim(),
          celebrateCalendar: fd.get('celebrateCalendar'),
          fatherId: fd.get('fatherId'),
          motherId: fd.get('motherId'),
          spouseId: fd.get('spouseId'),
          homeId: fd.get('homeId'),
          nickname: fd.get('nickname').trim(),
          phone: fd.get('phone').trim(),
          email: fd.get('email').trim(),
          isMarried: Boolean(fd.get('isMarried') || fd.get('spouseId')),
          isDeceased: Boolean(fd.get('isDeceased')),
          status: 'approved'
        },
        {
          favoriteFood: fd.get('favoriteFood').trim(),
          hobby: fd.get('hobby').trim()
        }
      );
      Ieum.UI.closeModal();
      Ieum.UI.toast('가족 정보를 저장했어요!');
      renderAdultShell(rootContainer, getCurrentUser());
    });
  }

  function renderAnniversariesTab(body, user, rootContainer) {
    const today = new Date();
    const list = getUpcomingAnniversaries(today);

    body.innerHTML =
      '<div class="flex flex-wrap items-center justify-between gap-3 mb-5">' +
      '  <div>' +
      '    <h2 class="text-xl">우리 가족 기념일 & 구글 캘린더</h2>' +
      '    <p class="text-xs text-[rgba(0,0,0,0.58)]">양력 기념일은 매년 반복, 음력 기념일은 향후 10년치 양력으로 변환해 가족 캘린더에 등록합니다.</p>' +
      '  </div>' +
      '  <div class="flex gap-2">' +
      '    <button type="button" id="btnExportIcs" class="pill-btn pill-btn-adult-outline text-xs py-2 px-4">캘린더(.ics) 내보내기</button>' +
      '    <button type="button" id="btnAddAnn" class="pill-btn pill-btn-adult text-sm">+ 기념일 등록</button>' +
      '  </div>' +
      '</div>' +
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
      list
        .map((a) => {
          const p = Ieum.Lunar.parseYMD(a.date);
          const lunarPreview =
            a.calendarType === 'lunar' && p
              ? Ieum.Lunar.getLunarSeries10Years(p.month, p.day, false, today.getFullYear()).slice(0, 3)
              : [];
          return (
            '<div class="adult-card p-5 flex flex-col justify-between gap-3">' +
            '  <div>' +
            '    <div class="flex items-center justify-between gap-2 mb-2">' +
            '      <div class="flex items-center gap-2">' +
            '        <span class="badge-pill badge-adult-gold">' + (a.dDay === 0 ? 'D-DAY' : 'D-' + a.dDay) + '</span>' +
            '        <span class="badge-pill badge-adult-mint">' + esc(a.type) + '</span>' +
            '      </div>' +
            '      <span class="text-xs text-gray-500">' + (a.calendarType === 'lunar' ? '음력' : '양력') + ' ' + esc(a.date) + '</span>' +
            '    </div>' +
            '    <div class="text-lg font-bold text-[#006241]">' + esc(a.title) + '</div>' +
            '    <div class="text-xs text-[rgba(0,0,0,0.58)] mt-1">다음 양력일: <strong>' + esc(a.nextSolarDate) + '</strong> · 알림: ' + (a.notifyDays || [7, 1, 0]).map((d) => (d === 0 ? '당일' : d + '일 전')).join(', ') + '</div>' +
            (lunarPreview.length
              ? '<div class="mt-2 p-2.5 rounded-lg bg-[#f2f0eb] text-[11px] text-[#1E3932]">' +
                '  <strong>음력→양력 변환 미리보기:</strong> ' + lunarPreview.map((x) => x.label).join(' / ') + ' (총 10년치 등록)' +
                '</div>'
              : '') +
            '  </div>' +
            '  <div class="flex items-center justify-between pt-2 border-t border-[#edebe9] text-xs">' +
            '    <span class="text-[#00754A]">캘린더 연동 ID: ' + esc(a.calendarEventId || '대기') + '</span>' +
            '    <div class="flex gap-3">' +
            '      <button type="button" class="text-[#006241] underline edit-ann-btn" data-id="' + a.id + '">수정</button>' +
            '      <button type="button" class="text-[#ce1736] underline del-ann-btn" data-id="' + a.id + '">삭제</button>' +
            '    </div>' +
            '  </div>' +
            '</div>'
          );
        })
        .join('') +
      '</div>';

    body.querySelector('#btnAddAnn').addEventListener('click', () => openAnniversaryModal(null, rootContainer));
    body.querySelector('#btnExportIcs').addEventListener('click', () => downloadAnniversariesIcs(list));
    body.querySelectorAll('.edit-ann-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ann = Ieum.Store.getDb().anniversaries.find((x) => x.id === btn.getAttribute('data-id'));
        openAnniversaryModal(ann, rootContainer);
      });
    });
    body.querySelectorAll('.del-ann-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('이 기념일과 캘린더 일정을 삭제할까요?')) return;
        await Ieum.Store.deleteAnniversary(btn.getAttribute('data-id'));
        Ieum.UI.toast('기념일을 삭제했어요.');
        renderAnniversariesTab(body, user, rootContainer);
      });
    });
  }

  function downloadAnniversariesIcs(list) {
    const todayYear = new Date().getFullYear();
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FamilyIeum//KO', 'X-WR-CALNAME:우리가족 기념일'];
    list.forEach((a) => {
      const p = Ieum.Lunar.parseYMD(a.date);
      if (!p) return;
      if (a.calendarType === 'lunar') {
        const series = Ieum.Lunar.getLunarSeries10Years(p.month, p.day, false, todayYear);
        series.forEach((s, idx) => {
          const dt = s.solarDate.replace(/-/g, '');
          lines.push('BEGIN:VEVENT', 'UID:' + a.id + '_' + idx + '@family-ieum', 'DTSTART;VALUE=DATE:' + dt, 'SUMMARY:' + a.title + ' (음력)', 'END:VEVENT');
        });
      } else {
        const dt = todayYear + String(p.month).padStart(2, '0') + String(p.day).padStart(2, '0');
        lines.push('BEGIN:VEVENT', 'UID:' + a.id + '@family-ieum', 'DTSTART;VALUE=DATE:' + dt, 'RRULE:FREQ=YEARLY', 'SUMMARY:' + a.title, 'END:VEVENT');
      }
    });
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'family-anniversaries.ics';
    a.click();
    URL.revokeObjectURL(url);
    Ieum.UI.toast('구글 캘린더용 .ics 파일을 내려받았어요!');
  }

  function openAnniversaryModal(ann, rootContainer) {
    const people = Ieum.Store.getApprovedPeople();
    const a = ann || {
      title: '',
      type: '생일',
      date: '',
      calendarType: 'solar',
      personIds: [],
      notifyDays: [7, 1, 0]
    };
    const notify = a.notifyDays || [7, 1, 0];

    const html =
      '<form id="annForm" class="p-6 theme-adult space-y-3">' +
      '  <div class="flex items-center justify-between mb-2">' +
      '    <h3 class="text-xl">' + (ann ? '기념일 수정' : '새 기념일 등록') + '</h3>' +
      '    <button type="button" data-close-modal class="text-2xl text-gray-400">&times;</button>' +
      '  </div>' +
      '  <div><label class="text-xs font-semibold">기념일 제목 *</label><input name="title" class="ieum-input" value="' + esc(a.title) + '" placeholder="예: 할머니 생신" required></div>' +
      '  <div class="grid grid-cols-3 gap-2">' +
      '    <div><label class="text-xs font-semibold">종류</label><select name="type" class="ieum-select">' +
      ['생일', '결혼기념일', '기일', '기타'].map((t) => '<option value="' + t + '" ' + (a.type === t ? 'selected' : '') + '>' + t + '</option>').join('') +
      '</select></div>' +
      '    <div><label class="text-xs font-semibold">양력/음력</label><select name="calendarType" id="annCalType" class="ieum-select"><option value="solar" ' + (a.calendarType === 'solar' ? 'selected' : '') + '>양력</option><option value="lunar" ' + (a.calendarType === 'lunar' ? 'selected' : '') + '>음력 (10년치 변환)</option></select></div>' +
      '    <div><label class="text-xs font-semibold">날짜 *</label><input type="date" name="date" id="annDateInput" class="ieum-input" value="' + esc(a.date) + '" required></div>' +
      '  </div>' +
      '  <div id="annLunarPreview" class="text-xs text-[#006241] bg-[#d4e9e2]/50 rounded-lg p-2.5 hidden"></div>' +
      '  <div>' +
      '    <label class="text-xs font-semibold block mb-1">미리 알림</label>' +
      '    <div class="flex gap-4 text-sm">' +
      '      <label><input type="checkbox" name="n7" ' + (notify.indexOf(7) >= 0 ? 'checked' : '') + '> 7일 전</label>' +
      '      <label><input type="checkbox" name="n1" ' + (notify.indexOf(1) >= 0 ? 'checked' : '') + '> 1일 전</label>' +
      '      <label><input type="checkbox" name="n0" ' + (notify.indexOf(0) >= 0 ? 'checked' : '') + '> 당일</label>' +
      '    </div>' +
      '  </div>' +
      '  <div>' +
      '    <label class="text-xs font-semibold block mb-1">주인공 가족</label>' +
      '    <div class="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">' +
      people
        .map(
          (p) =>
            '<label class="text-xs px-2.5 py-1 rounded-full bg-[#f2f0eb] cursor-pointer"><input type="checkbox" name="personIds" value="' +
            p.id +
            '" ' +
            ((a.personIds || []).indexOf(p.id) >= 0 ? 'checked' : '') +
            '> ' +
            esc(p.name) +
            '</label>'
        )
        .join('') +
      '    </div>' +
      '  </div>' +
      '  <div class="flex justify-end gap-2 pt-3">' +
      '    <button type="button" data-close-modal class="pill-btn pill-btn-adult-outline text-sm">취소</button>' +
      '    <button type="submit" class="pill-btn pill-btn-adult text-sm">저장 및 캘린더 반영</button>' +
      '  </div>' +
      '</form>';

    Ieum.UI.openModal(html);

    function updatePreview() {
      const box = document.getElementById('annLunarPreview');
      const cal = document.getElementById('annCalType').value;
      const dt = document.getElementById('annDateInput').value;
      const p = Ieum.Lunar.parseYMD(dt);
      if (cal === 'lunar' && p) {
        const list = Ieum.Lunar.getLunarSeries10Years(p.month, p.day, false, new Date().getFullYear());
        box.classList.remove('hidden');
        box.innerHTML = '<strong>향후 10년 양력 변환 일정:</strong><br>' + list.slice(0, 5).map((x) => x.label).join(', ') + ' ...';
      } else {
        box.classList.add('hidden');
      }
    }
    document.getElementById('annCalType').addEventListener('change', updatePreview);
    document.getElementById('annDateInput').addEventListener('change', updatePreview);
    updatePreview();

    document.getElementById('annForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const notifyDays = [];
      if (fd.get('n7')) notifyDays.push(7);
      if (fd.get('n1')) notifyDays.push(1);
      if (fd.get('n0')) notifyDays.push(0);
      await Ieum.Store.saveAnniversary({
        id: ann ? ann.id : undefined,
        title: fd.get('title').trim(),
        type: fd.get('type'),
        calendarType: fd.get('calendarType'),
        date: fd.get('date'),
        personIds: fd.getAll('personIds'),
        notifyDays: notifyDays
      });
      Ieum.UI.closeModal();
      Ieum.UI.toast('기념일을 저장하고 캘린더 일정을 준비했어요!');
      renderAdultShell(rootContainer, getCurrentUser());
    });
  }

  function renderTimelineTab(body, user, rootContainer) {
    const db = Ieum.Store.getDb();
    const people = Ieum.Store.getApprovedPeople();
    const nameOf = (id) => (people.find((p) => p.id === id) || {}).name || '';

    const items = [];
    (db.familyEvents || []).forEach((e) => {
      items.push({ kind: 'event', id: e.id, date: e.date, title: e.title, sub: e.type + ' · ' + e.place, body: e.memo, photoUrl: e.photoUrl, personIds: e.personIds, raw: e });
    });
    (db.trips || []).forEach((t) => {
      items.push({ kind: 'trip', id: t.id, date: t.startDate, title: t.place + ' 가족 여행', sub: t.startDate + ' ~ ' + (t.endDate || t.startDate), body: t.note, photoUrl: t.photoUrl, personIds: t.personIds, raw: t });
    });
    (db.stories || []).forEach((s) => {
      items.push({ kind: 'story', id: s.id, date: s.createdAt, title: s.title, sub: '소소한 이야기 · ' + s.authorName, body: s.body, photoUrl: s.photoUrl, personIds: s.personIds, raw: s });
    });

    const filtered = items
      .filter((it) => state.timelineFilter === 'all' || it.kind === state.timelineFilter)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    // Group by year
    const byYear = {};
    filtered.forEach((it) => {
      const y = (it.date || '').slice(0, 4) || '기타';
      byYear[y] = byYear[y] || [];
      byYear[y].push(it);
    });
    const years = Object.keys(byYear).sort((a, b) => b.localeCompare(a));

    body.innerHTML =
      '<div class="flex flex-wrap items-center justify-between gap-3 mb-5">' +
      '  <div class="flex flex-wrap gap-2">' +
      [
        { id: 'all', label: '전체 연대기' },
        { id: 'event', label: '집안 대소사' },
        { id: 'trip', label: '함께한 여행' },
        { id: 'story', label: '소소한 이야기' }
      ]
        .map(
          (f) =>
            '<button type="button" class="pill-btn text-xs px-4 py-2 ' +
            (state.timelineFilter === f.id ? 'pill-btn-adult' : 'bg-white text-[#1E3932] border border-[#edebe9]') +
            '" data-tl-filter="' + f.id + '">' +
            f.label +
            '</button>'
        )
        .join('') +
      '  </div>' +
      '  <div class="flex flex-wrap gap-2">' +
      '    <button type="button" id="btnToggleTripMap" class="pill-btn pill-btn-adult-outline text-xs py-1.5 px-3">' +
      (state.tripViewMode === 'tripmap' ? '연대기 목록 보기' : '🗺️ 여행 지도 보기') +
      '</button>' +
      '    <button type="button" id="btnAddEvent" class="pill-btn pill-btn-adult text-xs py-1.5 px-3">+ 대소사</button>' +
      '    <button type="button" id="btnAddTrip" class="pill-btn pill-btn-adult text-xs py-1.5 px-3">+ 여행</button>' +
      '  </div>' +
      '</div>' +
      (state.tripViewMode === 'tripmap'
        ? '<div class="adult-card p-5">' +
          '  <h3 class="text-lg mb-3">함께한 여행 지도 (' + db.trips.length + '곳)</h3>' +
          '  <div id="tripMapMount"></div>' +
          '  <div class="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">' +
          db.trips
            .map(
              (t, idx) =>
                '<div class="p-3 rounded-xl bg-[#f2f0eb]">' +
                '  <div class="font-bold text-[#006241]">' + (idx + 1) + '. ' + esc(t.place) + '</div>' +
                '  <div class="text-xs text-gray-500">' + esc(t.startDate) + ' ~ ' + esc(t.endDate) + '</div>' +
                '  <p class="text-xs mt-1">' + esc(t.note) + '</p>' +
                '</div>'
            )
            .join('') +
          '  </div>' +
          '</div>'
        : '<div class="space-y-6">' +
          (years.length
            ? years
                .map(
                  (yr) =>
                    '<div>' +
                    '  <div class="inline-block px-4 py-1 rounded-full bg-[#1E3932] text-white font-bold text-sm mb-3">' + yr + '년</div>' +
                    '  <div class="timeline-line space-y-3">' +
                    byYear[yr]
                      .map((it) => {
                        const tag = it.kind === 'event' ? '대소사' : it.kind === 'trip' ? '여행' : '이야기';
                        return (
                          '<div class="adult-card p-4 relative">' +
                          '  <span class="w-3 h-3 rounded-full bg-[#00754A] absolute -left-[1.4rem] top-5 border-2 border-white"></span>' +
                          '  <div class="flex flex-wrap items-center justify-between gap-2 mb-1">' +
                          '    <div class="flex items-center gap-2">' +
                          '      <span class="badge-pill badge-adult-mint">' + tag + '</span>' +
                          '      <span class="text-xs text-gray-500">' + esc(it.date) + ' · ' + esc(it.sub) + '</span>' +
                          '    </div>' +
                          (it.kind !== 'story'
                            ? '<button type="button" class="text-xs text-[#ce1736] underline tl-del-btn" data-kind="' + it.kind + '" data-id="' + it.id + '">삭제</button>'
                            : '') +
                          '  </div>' +
                          '  <div class="text-base font-bold text-[#006241]">' + esc(it.title) + '</div>' +
                          (it.body ? '<p class="text-sm text-[rgba(0,0,0,0.78)] mt-1">' + esc(it.body) + '</p>' : '') +
                          (it.photoUrl ? '<img src="' + esc(it.photoUrl) + '" class="mt-2 rounded-xl max-h-56 object-cover" alt="">' : '') +
                          (it.personIds && it.personIds.length
                            ? '<div class="flex flex-wrap gap-1 mt-2">' +
                              it.personIds.map((pid) => '<span class="text-[11px] px-2 py-0.5 rounded-full bg-[#f2f0eb]">' + esc(nameOf(pid)) + '</span>').join('') +
                              '</div>'
                            : '') +
                          '</div>'
                        );
                      })
                      .join('') +
                    '  </div>' +
                    '</div>'
                )
                .join('')
            : '<div class="adult-card p-8 text-center text-gray-500">아직 기록이 없어요.</div>') +
          '</div>');

    if (state.tripViewMode === 'tripmap') {
      const mount = body.querySelector('#tripMapMount');
      if (mount) Ieum.Kakao.renderTripMap(mount, db.trips);
    }

    body.querySelectorAll('[data-tl-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.timelineFilter = btn.getAttribute('data-tl-filter');
        state.tripViewMode = 'timeline';
        renderTimelineTab(body, user, rootContainer);
      });
    });

    body.querySelector('#btnToggleTripMap').addEventListener('click', () => {
      state.tripViewMode = state.tripViewMode === 'tripmap' ? 'timeline' : 'tripmap';
      renderTimelineTab(body, user, rootContainer);
    });

    body.querySelector('#btnAddEvent').addEventListener('click', () => openEventModal(null, rootContainer));
    body.querySelector('#btnAddTrip').addEventListener('click', () => openTripModal(null, rootContainer));

    body.querySelectorAll('.tl-del-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('이 기록을 삭제할까요?')) return;
        const kind = btn.getAttribute('data-kind');
        const id = btn.getAttribute('data-id');
        if (kind === 'event') await Ieum.Store.deleteEvent(id);
        else if (kind === 'trip') await Ieum.Store.deleteTrip(id);
        Ieum.UI.toast('기록을 삭제했어요.');
        renderTimelineTab(body, user, rootContainer);
      });
    });
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve) => {
      if (!file) return resolve('');
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result || '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  }

  function openEventModal(ev, rootContainer) {
    const people = Ieum.Store.getApprovedPeople();
    const html =
      '<form id="eventForm" class="p-6 theme-adult space-y-3">' +
      '  <div class="flex items-center justify-between mb-2"><h3 class="text-xl">집안 대소사 기록</h3><button type="button" data-close-modal class="text-2xl text-gray-400">&times;</button></div>' +
      '  <div class="grid grid-cols-2 gap-3">' +
      '    <div><label class="text-xs font-semibold">날짜 *</label><input type="date" name="date" class="ieum-input" value="' + new Date().toISOString().slice(0, 10) + '" required></div>' +
      '    <div><label class="text-xs font-semibold">종류</label><select name="type" class="ieum-select"><option>결혼</option><option>출생</option><option>돌</option><option>졸업/입학</option><option>장례</option><option>기타</option></select></div>' +
      '  </div>' +
      '  <div><label class="text-xs font-semibold">제목 *</label><input name="title" class="ieum-input" placeholder="예: 서아 돌잔치" required></div>' +
      '  <div><label class="text-xs font-semibold">장소</label><input name="place" class="ieum-input" placeholder="예: 서울 포시즌스"></div>' +
      '  <div><label class="text-xs font-semibold">사진 첨부</label><input type="file" name="photoFile" accept="image/*" class="ieum-input"></div>' +
      '  <div><label class="text-xs font-semibold">관련 가족</label><div class="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">' +
      people.map((p) => '<label class="text-xs px-2.5 py-1 rounded-full bg-[#f2f0eb]"><input type="checkbox" name="personIds" value="' + p.id + '"> ' + esc(p.name) + '</label>').join('') +
      '  </div></div>' +
      '  <div><label class="text-xs font-semibold">메모</label><textarea name="memo" rows="3" class="ieum-textarea"></textarea></div>' +
      '  <div class="flex justify-end gap-2"><button type="button" data-close-modal class="pill-btn pill-btn-adult-outline text-sm">취소</button><button type="submit" class="pill-btn pill-btn-adult text-sm">저장하기</button></div>' +
      '</form>';

    Ieum.UI.openModal(html);
    document.getElementById('eventForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const photoUrl = await readFileAsDataUrl(fd.get('photoFile'));
      await Ieum.Store.saveEvent({
        date: fd.get('date'),
        type: fd.get('type'),
        title: fd.get('title').trim(),
        place: fd.get('place').trim(),
        memo: fd.get('memo').trim(),
        personIds: fd.getAll('personIds'),
        photoUrl: photoUrl
      });
      Ieum.UI.closeModal();
      Ieum.UI.toast('대소사 기록을 저장했어요!');
      state.tab = 'timeline';
      renderAdultShell(rootContainer, getCurrentUser());
    });
  }

  function openTripModal(trip, rootContainer) {
    const people = Ieum.Store.getApprovedPeople();
    const html =
      '<form id="tripForm" class="p-6 theme-adult space-y-3">' +
      '  <div class="flex items-center justify-between mb-2"><h3 class="text-xl">함께한 여행 기록</h3><button type="button" data-close-modal class="text-2xl text-gray-400">&times;</button></div>' +
      '  <div class="grid grid-cols-2 gap-3">' +
      '    <div><label class="text-xs font-semibold">시작일 *</label><input type="date" name="startDate" class="ieum-input" value="' + new Date().toISOString().slice(0, 10) + '" required></div>' +
      '    <div><label class="text-xs font-semibold">종료일</label><input type="date" name="endDate" class="ieum-input" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
      '  </div>' +
      '  <div><label class="text-xs font-semibold">장소 *</label><input name="place" class="ieum-input" placeholder="예: 제주 서귀포" required></div>' +
      '  <div><label class="text-xs font-semibold">사진 첨부</label><input type="file" name="photoFile" accept="image/*" class="ieum-input"></div>' +
      '  <div><label class="text-xs font-semibold">참여 가족</label><div class="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">' +
      people.map((p) => '<label class="text-xs px-2.5 py-1 rounded-full bg-[#f2f0eb]"><input type="checkbox" name="personIds" value="' + p.id + '"> ' + esc(p.name) + '</label>').join('') +
      '  </div></div>' +
      '  <div><label class="text-xs font-semibold">한 줄 소감</label><textarea name="note" rows="3" class="ieum-textarea" placeholder="아이들이 가장 좋아했던 순간을 남겨 보세요"></textarea></div>' +
      '  <div class="flex justify-end gap-2"><button type="button" data-close-modal class="pill-btn pill-btn-adult-outline text-sm">취소</button><button type="submit" class="pill-btn pill-btn-adult text-sm">저장하기</button></div>' +
      '</form>';

    Ieum.UI.openModal(html);
    document.getElementById('tripForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const photoUrl = await readFileAsDataUrl(fd.get('photoFile'));
      const place = fd.get('place').trim();
      const cityCoords = {
        제주: [33.4996, 126.5312],
        경주: [35.8562, 129.2247],
        강릉: [37.7519, 128.8761],
        속초: [38.207, 128.5918],
        부산: [35.1796, 129.0756],
        여수: [34.7604, 127.6622]
      };
      const match = Object.keys(cityCoords).find((c) => place.includes(c));
      const coords = match ? cityCoords[match] : [36.4, 127.8];
      await Ieum.Store.saveTrip({
        startDate: fd.get('startDate'),
        endDate: fd.get('endDate') || fd.get('startDate'),
        place: place,
        lat: coords[0],
        lng: coords[1],
        note: fd.get('note').trim(),
        personIds: fd.getAll('personIds'),
        photoUrl: photoUrl
      });
      Ieum.UI.closeModal();
      Ieum.UI.toast('여행 기록을 저장했어요!');
      state.tab = 'timeline';
      renderAdultShell(rootContainer, getCurrentUser());
    });
  }

  function renderStoriesTab(body, user, rootContainer) {
    const db = Ieum.Store.getDb();
    const stories = db.stories || [];
    const people = Ieum.Store.getApprovedPeople();
    const nameOf = (id) => (people.find((p) => p.id === id) || {}).name || '';

    body.innerHTML =
      '<div class="flex items-center justify-between gap-3 mb-5">' +
      '  <div>' +
      '    <h2 class="text-xl">소소한 이야기</h2>' +
      '    <p class="text-xs text-[rgba(0,0,0,0.58)]">조카의 일상, 상장·대회 소식, 가족 근황을 나누고 원할 때만 카톡으로 알려요.</p>' +
      '  </div>' +
      '  <button type="button" id="btnNewStory" class="pill-btn pill-btn-adult text-sm">+ 이야기 쓰기</button>' +
      '</div>' +
      '<div class="space-y-4">' +
      stories
        .map((s) => {
          const hearted = (s.hearts || []).indexOf(user.personId || user.email) >= 0;
          const canManage = user.role === 'admin' || s.authorId === user.personId;
          return (
            '<article class="adult-card p-5">' +
            '  <div class="flex flex-wrap items-center justify-between gap-2 mb-2">' +
            '    <div class="text-xs text-gray-500"><strong>' + esc(s.authorName) + '</strong> · ' + esc(s.createdAt) + (s.kakaoShared ? ' · <span class="text-[#00754A]">카톡 알림됨</span>' : '') + '</div>' +
            (canManage
              ? '<div class="flex gap-3 text-xs"><button type="button" class="text-[#006241] underline edit-story-btn" data-id="' + s.id + '">수정</button><button type="button" class="text-[#ce1736] underline del-story-btn" data-id="' + s.id + '">삭제</button></div>'
              : '') +
            '  </div>' +
            '  <h3 class="text-lg font-bold text-[#006241] mb-1">' + esc(s.title) + '</h3>' +
            '  <p class="text-sm text-[rgba(0,0,0,0.85)] whitespace-pre-line">' + esc(s.body) + '</p>' +
            (s.photoUrl ? '<img src="' + esc(s.photoUrl) + '" class="mt-3 rounded-xl max-h-72 object-cover" alt="">' : '') +
            (s.personIds && s.personIds.length
              ? '<div class="flex flex-wrap gap-1.5 mt-3">' + s.personIds.map((pid) => '<span class="badge-pill badge-adult-mint">주인공: ' + esc(nameOf(pid)) + '</span>').join('') + '</div>'
              : '') +
            '  <div class="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-[#edebe9]">' +
            '    <div class="flex items-center gap-2">' +
            '      <button type="button" class="pill-btn text-xs px-3 py-1.5 story-heart-btn ' + (hearted ? 'bg-[#fdecef] text-[#ce1736]' : 'bg-[#f2f0eb] text-gray-700') + '" data-id="' + s.id + '">' +
            (hearted ? '❤️' : '🤍') + ' 하트 ' + (s.hearts ? s.hearts.length : 0) +
            '</button>' +
            '      <span class="text-xs text-gray-500">댓글 ' + (s.comments ? s.comments.length : 0) + '개</span>' +
            '    </div>' +
            '    <button type="button" class="pill-btn text-xs px-3 py-1.5 bg-[#fee500] text-[#191919] font-bold story-kakao-btn" data-id="' + s.id + '">💬 카톡으로 알리기</button>' +
            '  </div>' +
            '  <div class="mt-3 space-y-1.5">' +
            (s.comments || [])
              .map((c) => '<div class="text-xs bg-[#f2f0eb] rounded-lg px-3 py-2"><strong>' + esc(c.authorName) + '</strong>: ' + esc(c.text) + ' <span class="text-gray-400">(' + esc(c.createdAt) + ')</span></div>')
              .join('') +
            '    <form class="flex gap-2 mt-2 story-comment-form" data-id="' + s.id + '">' +
            '      <input name="comment" class="ieum-input py-1.5 text-xs" placeholder="따뜻한 한 마디 댓글 달기..." required>' +
            '      <button type="submit" class="pill-btn pill-btn-adult text-xs px-4 py-1.5 flex-shrink-0">등록</button>' +
            '    </form>' +
            '  </div>' +
            '</article>'
          );
        })
        .join('') +
      '</div>';

    body.querySelector('#btnNewStory').addEventListener('click', () => openStoryModal(null, user, rootContainer));
    body.querySelectorAll('.edit-story-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = stories.find((x) => x.id === btn.getAttribute('data-id'));
        openStoryModal(st, user, rootContainer);
      });
    });
    body.querySelectorAll('.del-story-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('이 이야기를 삭제할까요?')) return;
        await Ieum.Store.deleteStory(btn.getAttribute('data-id'));
        Ieum.UI.toast('이야기를 삭제했어요.');
        renderStoriesTab(body, user, rootContainer);
      });
    });
    body.querySelectorAll('.story-heart-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await Ieum.Store.toggleStoryHeart(btn.getAttribute('data-id'), user.personId || user.email);
        renderStoriesTab(body, user, rootContainer);
      });
    });
    body.querySelectorAll('.story-kakao-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = stories.find((x) => x.id === btn.getAttribute('data-id'));
        if (st) Ieum.Kakao.shareStoryToKakao(st);
      });
    });
    body.querySelectorAll('.story-comment-form').forEach((form) => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const txt = form.querySelector('input[name="comment"]').value;
        await Ieum.Store.addStoryComment(form.getAttribute('data-id'), user.name, txt);
        renderStoriesTab(body, user, rootContainer);
      });
    });
  }

  function openStoryDetailModal(story, user) {
    const html =
      '<div class="p-6 theme-adult space-y-3">' +
      '  <div class="flex items-center justify-between">' +
      '    <span class="badge-pill badge-adult-mint">' + esc(story.authorName) + ' · ' + esc(story.createdAt) + '</span>' +
      '    <button type="button" data-close-modal class="text-2xl text-gray-400">&times;</button>' +
      '  </div>' +
      '  <h3 class="text-2xl">' + esc(story.title) + '</h3>' +
      '  <p class="text-sm whitespace-pre-line">' + esc(story.body) + '</p>' +
      (story.photoUrl ? '<img src="' + esc(story.photoUrl) + '" class="rounded-xl max-h-80 object-cover" alt="">' : '') +
      '</div>';
    Ieum.UI.openModal(html);
  }

  function openStoryModal(story, user, rootContainer) {
    const people = Ieum.Store.getApprovedPeople();
    const s = story || { title: '', body: '', personIds: [], photoUrl: '' };

    const html =
      '<form id="storyForm" class="p-6 theme-adult space-y-3">' +
      '  <div class="flex items-center justify-between mb-2"><h3 class="text-xl">' + (story ? '이야기 수정' : '소소한 이야기 쓰기') + '</h3><button type="button" data-close-modal class="text-2xl text-gray-400">&times;</button></div>' +
      '  <div><label class="text-xs font-semibold">제목 *</label><input name="title" class="ieum-input" value="' + esc(s.title) + '" placeholder="예: 서준이 태권도 품띠 땄어요!" required></div>' +
      '  <div><label class="text-xs font-semibold">이야기 *</label><textarea name="body" rows="4" class="ieum-textarea" required>' + esc(s.body) + '</textarea></div>' +
      '  <div><label class="text-xs font-semibold">사진 첨부</label><input type="file" name="photoFile" accept="image/*" class="ieum-input"></div>' +
      '  <div><label class="text-xs font-semibold">주인공 가족</label><div class="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">' +
      people
        .map(
          (p) =>
            '<label class="text-xs px-2.5 py-1 rounded-full bg-[#f2f0eb]"><input type="checkbox" name="personIds" value="' +
            p.id +
            '" ' +
            ((s.personIds || []).indexOf(p.id) >= 0 ? 'checked' : '') +
            '> ' +
            esc(p.name) +
            '</label>'
        )
        .join('') +
      '  </div></div>' +
      '  <div class="p-3.5 rounded-xl bg-[#fff8d6] border border-[#f0d85a] flex items-center justify-between">' +
      '    <div><div class="text-sm font-bold text-[#191919]">카톡으로 새소식 알리기</div><div class="text-[11px] text-gray-600">켜고 저장하면 제목과 앱 링크만 담긴 공유 창이 열려요</div></div>' +
      '    <input type="checkbox" name="shareKakao" class="w-5 h-5 accent-[#00754A]">' +
      '  </div>' +
      '  <div class="flex justify-end gap-2 pt-2"><button type="button" data-close-modal class="pill-btn pill-btn-adult-outline text-sm">취소</button><button type="submit" class="pill-btn pill-btn-adult text-sm">이야기 올리기</button></div>' +
      '</form>';

    Ieum.UI.openModal(html);
    document.getElementById('storyForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const photoUrl = await readFileAsDataUrl(fd.get('photoFile'));
      const shareNow = Boolean(fd.get('shareKakao'));
      const saved = await Ieum.Store.saveStory({
        id: story ? story.id : undefined,
        authorId: story ? story.authorId : user.personId,
        authorName: story ? story.authorName : user.name,
        title: fd.get('title').trim(),
        body: fd.get('body').trim(),
        personIds: fd.getAll('personIds'),
        photoUrl: photoUrl || s.photoUrl || '',
        kakaoShared: shareNow || Boolean(s.kakaoShared)
      });
      Ieum.UI.closeModal();
      Ieum.UI.toast('이야기를 저장했어요!');
      state.tab = 'stories';
      renderAdultShell(rootContainer, getCurrentUser());
      if (shareNow) {
        Ieum.Kakao.shareStoryToKakao(saved);
      }
    });
  }

  function renderAdminTab(body, user, rootContainer) {
    if (user.role !== 'admin') {
      body.innerHTML = '<div class="adult-card p-6">관리자 권한이 필요합니다.</div>';
      return;
    }

    const subTabs = [
      { id: 'approvals', label: 'F7 승인 대기 (' + Ieum.Store.getPendingPeople().length + ')' },
      { id: 'settings', label: '앱 설정 & 어른 계정' },
      { id: 'tables', label: '호칭·나이이름·띠 표 편집' },
      { id: 'integrations', label: '시트·카톡·백업 연동' }
    ];

    body.innerHTML =
      '<div class="flex flex-wrap gap-2 mb-5">' +
      subTabs
        .map(
          (st) =>
            '<button type="button" class="pill-btn text-xs px-4 py-2 ' +
            (state.adminSubTab === st.id ? 'pill-btn-adult' : 'bg-white text-[#1E3932] border border-[#edebe9]') +
            '" data-admin-sub="' + st.id + '">' +
            st.label +
            '</button>'
        )
        .join('') +
      '</div>' +
      '<div id="adminSubBody"></div>';

    body.querySelectorAll('[data-admin-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminSubTab = btn.getAttribute('data-admin-sub');
        renderAdminTab(body, user, rootContainer);
      });
    });

    const sub = body.querySelector('#adminSubBody');
    if (state.adminSubTab === 'approvals') renderAdminApprovals(sub, rootContainer);
    else if (state.adminSubTab === 'settings') renderAdminSettings(sub, rootContainer);
    else if (state.adminSubTab === 'tables') renderAdminTables(sub);
    else if (state.adminSubTab === 'integrations') renderAdminIntegrations(sub, rootContainer);
  }

  function renderAdminApprovals(sub, rootContainer) {
    const pending = Ieum.Store.getPendingPeople();
    const intakeUrl = (function () {
      try {
        return new URL('intake.html', global.location.href).toString();
      } catch (e) {
        return 'intake.html';
      }
    })();

    sub.innerHTML =
      '<div class="adult-card p-5 mb-4 flex flex-wrap items-center justify-between gap-3">' +
      '  <div>' +
      '    <h3 class="text-lg">가족 정보 입력 링크 (F7)</h3>' +
      '    <p class="text-xs text-gray-500">단톡방에 아래 링크를 공유하면 가족들이 직접 입력하고 여기 승인 대기에 쌓입니다.</p>' +
      '  </div>' +
      '  <div class="flex gap-2">' +
      '    <a href="intake.html" target="_blank" class="pill-btn pill-btn-adult-outline text-xs py-2 px-4">입력 페이지 열기 ↗</a>' +
      '    <button type="button" id="btnCopyIntakeUrl" class="pill-btn pill-btn-adult text-xs py-2 px-4">링크 복사</button>' +
      '  </div>' +
      '</div>' +
      '<div class="space-y-3">' +
      (pending.length
        ? pending
            .map(
              (p) =>
                '<div class="adult-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">' +
                '  <div>' +
                '    <div class="flex items-center gap-2 mb-1">' +
                '      <span class="badge-pill badge-adult-gold">' + (p.isEditRequest ? '정보 수정 요청' : '신규 가족 등록') + '</span>' +
                '      <span class="text-xs text-gray-500">제출일: ' + esc(p.submittedAt || '-') + '</span>' +
                '    </div>' +
                '    <div class="text-lg font-bold text-[#006241]">' + esc(p.name) + ' (' + (p.gender === 'F' ? '여' : '남') + ')</div>' +
                '    <div class="text-xs text-gray-600 mt-1">양력: ' + esc(p.solarBirth) + ' · 음력: ' + esc(p.lunarBirth) + ' · 희망 챙김: ' + (p.celebrateCalendar === 'lunar' ? '음력' : '양력') + '</div>' +
                '    <div class="text-xs text-gray-500 mt-0.5">연락처: ' + esc(p.phone || '-') + ' · 이메일: ' + esc(p.email || '-') + '</div>' +
                (p.submittedNote ? '<div class="text-xs text-[#00754A] mt-1">메모: ' + esc(p.submittedNote) + '</div>' : '') +
                '  </div>' +
                '  <div class="flex flex-wrap items-center gap-2">' +
                '    <select class="ieum-select w-auto text-xs py-1.5 approve-cal-sel" data-id="' + p.id + '">' +
                '      <option value="solar" ' + (p.celebrateCalendar !== 'lunar' ? 'selected' : '') + '>챙기는 생일: 양력 확정</option>' +
                '      <option value="lunar" ' + (p.celebrateCalendar === 'lunar' ? 'selected' : '') + '>챙기는 생일: 음력 확정</option>' +
                '    </select>' +
                '    <button type="button" class="pill-btn pill-btn-adult text-xs py-2 px-4 approve-btn" data-id="' + p.id + '">승인하기</button>' +
                '    <button type="button" class="pill-btn text-xs py-2 px-3 bg-[#fdecef] text-[#ce1736] reject-btn" data-id="' + p.id + '">반려</button>' +
                '  </div>' +
                '</div>'
            )
            .join('')
        : '<div class="adult-card p-8 text-center text-gray-500">승인 대기 중인 가족 정보가 없어요.</div>') +
      '</div>';

    sub.querySelector('#btnCopyIntakeUrl').addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(intakeUrl);
      Ieum.UI.toast('입력 링크를 복사했어요: ' + intakeUrl);
    });

    sub.querySelectorAll('.approve-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const sel = sub.querySelector('.approve-cal-sel[data-id="' + id + '"]');
        await Ieum.Store.approvePerson(id, sel ? sel.value : 'solar');
        Ieum.UI.toast('승인 완료! 가족 목록에 바로 반영되었어요.');
        renderAdultShell(rootContainer, getCurrentUser());
      });
    });

    sub.querySelectorAll('.reject-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('이 요청을 반려(삭제)할까요?')) return;
        await Ieum.Store.rejectPerson(btn.getAttribute('data-id'));
        Ieum.UI.toast('요청을 삭제했어요.');
        renderAdminApprovals(sub, rootContainer);
      });
    });
  }

  function renderAdminSettings(sub, rootContainer) {
    const db = Ieum.Store.getDb();
    const s = db.settings;
    const people = Ieum.Store.getApprovedPeople();

    sub.innerHTML =
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-5">' +
      '  <form id="adminSettingsForm" class="adult-card p-5 space-y-3">' +
      '    <h3 class="text-lg">가족 보안 및 표시 설정</h3>' +
      '    <div><label class="text-xs font-semibold">가족 코드 4자리 PIN (변경 시 기존 기기 재입력)</label><input name="pin" maxlength="4" pattern="\\d{4}" class="ieum-input" value="' + esc(s.pin) + '" required></div>' +
      '    <div><label class="text-xs font-semibold">나이 이름 계산 기준</label><select name="ageNameMode" class="ieum-select"><option value="korean" ' + (s.ageNameMode !== 'full' ? 'selected' : '') + '>세는 나이 (예: 70세 칠순)</option><option value="full" ' + (s.ageNameMode === 'full' ? 'selected' : '') + '>만 나이</option></select></div>' +
      '    <div><label class="text-xs font-semibold">어린이용 고인 표현</label><select name="deceasedStyle" class="ieum-select"><option value="하늘나라에 계신" ' + (s.deceasedStyle === '하늘나라에 계신' ? 'selected' : '') + '>하늘나라에 계신 ○○○</option><option value="별이 되신" ' + (s.deceasedStyle === '별이 되신' ? 'selected' : '') + '>별이 되신 ○○○</option><option value="plain" ' + (s.deceasedStyle === 'plain' ? 'selected' : '') + '>표현 없이 이름만 표시</option></select></div>' +
      '    <button type="submit" class="pill-btn pill-btn-adult text-sm">설정 저장</button>' +
      '  </form>' +
      '  <div class="adult-card p-5 space-y-3">' +
      '    <h3 class="text-lg">어른용 접속 허용 명단 (Users)</h3>' +
      '    <div class="space-y-2 max-h-56 overflow-y-auto">' +
      db.users
        .map(
          (u) =>
            '<div class="flex items-center justify-between bg-[#f2f0eb] rounded-xl px-3 py-2 text-xs">' +
            '  <div><strong>' + esc(u.name) + '</strong> (' + esc(u.email) + ') · <span class="text-[#006241]">' + esc(u.role) + '</span></div>' +
            (u.email !== getCurrentUser().email
              ? '<button type="button" class="text-[#ce1736] underline del-user-btn" data-email="' + esc(u.email) + '">제거</button>'
              : '<span class="text-gray-400">나</span>') +
            '</div>'
        )
        .join('') +
      '    </div>' +
      '    <form id="addUserForm" class="pt-2 border-t border-[#edebe9] space-y-2">' +
      '      <div class="grid grid-cols-2 gap-2">' +
      '        <input name="email" type="email" class="ieum-input text-xs" placeholder="이메일 추가" required>' +
      '        <input name="name" class="ieum-input text-xs" placeholder="이름" required>' +
      '      </div>' +
      '      <div class="grid grid-cols-2 gap-2">' +
      '        <select name="personId" class="ieum-select text-xs"><option value="">연결 가족 선택</option>' + people.map((p) => '<option value="' + p.id + '">' + esc(p.name) + '</option>').join('') + '</select>' +
      '        <select name="role" class="ieum-select text-xs"><option value="editor">가족 편집자</option><option value="admin">관리자</option></select>' +
      '      </div>' +
      '      <button type="submit" class="pill-btn pill-btn-adult-outline text-xs py-1.5 px-4">계정 추가</button>' +
      '    </form>' +
      '  </div>' +
      '</div>';

    sub.querySelector('#adminSettingsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await Ieum.Store.updateSettings({
        pin: fd.get('pin'),
        ageNameMode: fd.get('ageNameMode'),
        deceasedStyle: fd.get('deceasedStyle')
      });
      Ieum.UI.toast('설정을 저장했어요!');
    });

    sub.querySelector('#addUserForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await Ieum.Store.saveUser({
        email: fd.get('email'),
        name: fd.get('name'),
        personId: fd.get('personId'),
        role: fd.get('role')
      });
      Ieum.UI.toast('어른용 허용 계정을 추가했어요!');
      renderAdminSettings(sub, rootContainer);
    });

    sub.querySelectorAll('.del-user-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await Ieum.Store.removeUser(btn.getAttribute('data-email'));
        renderAdminSettings(sub, rootContainer);
      });
    });
  }

  function renderAdminTables(sub) {
    const db = Ieum.Store.getDb();

    sub.innerHTML =
      '<div class="space-y-5">' +
      '  <div class="adult-card p-5">' +
      '    <h3 class="text-lg mb-1">호칭 표 (Titles) — 우리 집 호칭 커스터마이징</h3>' +
      '    <p class="text-xs text-gray-500 mb-3">예: "큰아버지"를 "큰아빠"로 바꾸고 저장하면 어린이용·어른용 전체 호칭이 즉시 바뀝니다.</p>' +
      '    <div class="overflow-x-auto max-h-72 overflow-y-auto">' +
      '      <table class="w-full text-xs border-collapse">' +
      '        <thead><tr class="border-b border-[#edebe9] text-left text-gray-500"><th class="p-2">경로</th><th class="p-2">조건</th><th class="p-2">부르는 말</th><th class="p-2">관계 설명</th><th class="p-2"></th></tr></thead>' +
      '        <tbody>' +
      db.titles
        .map(
          (t) =>
            '<tr class="border-b border-[#f2f0eb]">' +
            '  <td class="p-1.5 font-mono">' + esc(t.path) + '</td>' +
            '  <td class="p-1.5 text-gray-500">' + esc(t.condition) + '</td>' +
            '  <td class="p-1.5"><input class="ieum-input py-1 text-xs title-call-inp" data-id="' + t.id + '" value="' + esc(t.callTitle) + '"></td>' +
            '  <td class="p-1.5"><input class="ieum-input py-1 text-xs title-desc-inp" data-id="' + t.id + '" value="' + esc(t.relationDesc) + '"></td>' +
            '  <td class="p-1.5"><button type="button" class="pill-btn pill-btn-adult text-[11px] py-1 px-3 save-title-btn" data-id="' + t.id + '">저장</button></td>' +
            '</tr>'
        )
        .join('') +
      '        </tbody>' +
      '      </table>' +
      '    </div>' +
      '  </div>' +
      '  <div class="adult-card p-5">' +
      '    <h3 class="text-lg mb-2">나이 이름 표 (AgeNames) 설명 수정</h3>' +
      '    <div class="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto">' +
      db.ageNames
        .map(
          (a) =>
            '<div class="flex items-center gap-2 bg-[#f2f0eb] rounded-xl p-2 text-xs">' +
            '  <span class="font-bold w-24 flex-shrink-0">' + esc(a.name) + ' (' + a.age + ')</span>' +
            '  <input class="ieum-input py-1 text-xs an-desc-inp" data-id="' + a.id + '" value="' + esc(a.desc) + '">' +
            '  <button type="button" class="pill-btn pill-btn-adult text-[11px] py-1 px-2.5 save-an-btn" data-id="' + a.id + '">저장</button>' +
            '</div>'
        )
        .join('') +
      '    </div>' +
      '  </div>' +
      '</div>';

    sub.querySelectorAll('.save-title-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const row = db.titles.find((t) => t.id === id);
        if (!row) return;
        row.callTitle = sub.querySelector('.title-call-inp[data-id="' + id + '"]').value.trim();
        row.relationDesc = sub.querySelector('.title-desc-inp[data-id="' + id + '"]').value.trim();
        await Ieum.Store.saveTitleRow(row);
        Ieum.UI.toast('호칭 표를 저장했어요!');
      });
    });

    sub.querySelectorAll('.save-an-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const row = db.ageNames.find((a) => a.id === id);
        if (!row) return;
        row.desc = sub.querySelector('.an-desc-inp[data-id="' + id + '"]').value.trim();
        await Ieum.Store.saveAgeNameRow(row);
        Ieum.UI.toast('나이 이름 설명을 저장했어요!');
      });
    });
  }

  function renderAdminIntegrations(sub, rootContainer) {
    const cfg = Ieum.Config.get();

    sub.innerHTML =
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-5">' +
      '  <form id="cfgForm" class="adult-card p-5 space-y-3">' +
      '    <h3 class="text-lg">외부 서비스 연동 (Apps Script · 카카오 · 구글)</h3>' +
      '    <p class="text-xs text-gray-500">비워 두면 내장된 가족 데모 데이터(브라우저 저장)로 즉시 동작합니다.</p>' +
      '    <div><label class="text-xs font-semibold">Google Apps Script 웹앱 URL</label><input name="APPS_SCRIPT_URL" class="ieum-input text-xs" value="' + esc(cfg.APPS_SCRIPT_URL) + '" placeholder="https://script.google.com/macros/s/.../exec"></div>' +
      '    <div><label class="text-xs font-semibold">Kakao JavaScript SDK 키 (공유 + 지도)</label><input name="KAKAO_JS_KEY" class="ieum-input text-xs" value="' + esc(cfg.KAKAO_JS_KEY) + '" placeholder="Kakao Developers JavaScript Key"></div>' +
      '    <div><label class="text-xs font-semibold">Google OAuth Client ID (선택)</label><input name="GOOGLE_CLIENT_ID" class="ieum-input text-xs" value="' + esc(cfg.GOOGLE_CLIENT_ID) + '" placeholder="xxx.apps.googleusercontent.com"></div>' +
      '    <button type="submit" class="pill-btn pill-btn-adult text-sm">연동 키 저장</button>' +
      '  </form>' +
      '  <div class="adult-card p-5 space-y-3">' +
      '    <h3 class="text-lg">데이터 백업 및 초기화</h3>' +
      '    <p class="text-xs text-gray-500">구글 시트 연동 시 매달 1일 드라이브 자동 사본 백업이 실행되며, 여기에서도 즉시 JSON으로 내려받을 수 있어요.</p>' +
      '    <div class="flex flex-wrap gap-2">' +
      '      <button type="button" id="btnDownloadBackup" class="pill-btn pill-btn-adult-outline text-xs py-2 px-4">전체 데이터 JSON 백업</button>' +
      '      <button type="button" id="btnResetDemo" class="pill-btn text-xs py-2 px-4 bg-[#fdecef] text-[#ce1736]">예시 가족 데이터 초기화</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    sub.querySelector('#cfgForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Ieum.Config.save({
        APPS_SCRIPT_URL: fd.get('APPS_SCRIPT_URL').trim(),
        KAKAO_JS_KEY: fd.get('KAKAO_JS_KEY').trim(),
        GOOGLE_CLIENT_ID: fd.get('GOOGLE_CLIENT_ID').trim()
      });
      Ieum.UI.toast('연동 설정을 저장했어요!');
    });

    sub.querySelector('#btnDownloadBackup').addEventListener('click', () => {
      const json = Ieum.Store.exportBackupJson();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'family-ieum-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      URL.revokeObjectURL(url);
      Ieum.UI.toast('백업 파일을 내려받았어요!');
    });

    sub.querySelector('#btnResetDemo').addEventListener('click', () => {
      if (!confirm('모든 로컬 변경 사항을 지우고 초기 가족 예시 데이터로 되돌릴까요?')) return;
      Ieum.Store.resetDemoData();
      Ieum.UI.toast('초기 가족 데이터로 되돌렸어요.');
      renderAdultShell(rootContainer, getCurrentUser());
    });
  }

  Ieum.AdultUI = {
    render: render
  };
})(window);
