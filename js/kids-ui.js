(function (global) {
  'use strict';

  const Ieum = (global.Ieum = global.Ieum || {});

  const state = {
    pinBuffer: '',
    pinError: '',
    tab: 'cards', // 'cards' | 'tree' | 'agenames' | 'zodiac' | 'quiz'
    filterSide: 'all', // 'all' | 'paternal' | 'maternal' | 'nuclear'
    searchQuery: '',
    selectedZodiacOrder: null,
    quizMode: 'title', // 'title' | 'agename'
    quizQuestion: null,
    quizAnswered: null,
    quizScore: 0,
    quizTotal: 0
  };

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function speakKorean(text) {
    if (!global.speechSynthesis || !text) {
      Ieum.UI.toast(text);
      return;
    }
    try {
      global.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ko-KR';
      utter.rate = 0.92;
      global.speechSynthesis.speak(utter);
    } catch (e) {
      Ieum.UI.toast(text);
    }
  }

  function isPinUnlocked() {
    const db = Ieum.Store.getDb();
    const sess = Ieum.App.getSession();
    return Boolean(sess.kidsPinUnlocked && sess.kidsPinVersion === (db.settings.pinVersion || 1));
  }

  function render(container) {
    document.body.className = 'theme-kids min-h-screen';
    if (!isPinUnlocked()) {
      renderPinGate(container);
      return;
    }
    const sess = Ieum.App.getSession();
    const me = sess.kidsMeId ? Ieum.Store.getPersonById(sess.kidsMeId) : null;
    if (!me || me.status !== 'approved') {
      renderWhoAmI(container);
      return;
    }
    renderKidsMain(container, me);
  }

  function renderPinGate(container) {
    const dots = [0, 1, 2, 3]
      .map((i) => '<div class="pin-dot ' + (state.pinBuffer.length > i ? 'filled' : '') + '"></div>')
      .join('');

    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '취소', '0', '←'];

    container.innerHTML =
      '<div class="min-h-screen flex flex-col items-center justify-center px-4 py-8">' +
      '  <div class="kids-card w-full max-w-sm p-6 text-center">' +
      '    <div class="text-xs font-bold text-[#197e25] bg-[#defde4] inline-block px-3 py-1 rounded-full mb-3">어린이용 들어가기</div>' +
      '    <h1 class="text-2xl font-bold mb-1">가족 코드 4자리</h1>' +
      '    <p class="text-sm text-[#6b6d70] mb-5">우리 가족만 아는 숫자 4자리를 눌러 주세요 (기본: 1234)</p>' +
      '    <div class="flex justify-center gap-4 mb-3">' + dots + '</div>' +
      '    <div class="h-6 text-sm font-bold text-[#ce1736] mb-3">' + esc(state.pinError) + '</div>' +
      '    <div class="grid grid-cols-3 gap-2.5">' +
      keys
        .map((k) => {
          if (k === '취소') {
            return '<button type="button" class="pin-key text-sm text-[#6b6d70]" data-pin-action="back">첫 화면</button>';
          }
          if (k === '←') {
            return '<button type="button" class="pin-key" data-pin-action="del">←</button>';
          }
          return '<button type="button" class="pin-key" data-pin-digit="' + k + '">' + k + '</button>';
        })
        .join('') +
      '    </div>' +
      '  </div>' +
      '</div>';

    container.querySelectorAll('[data-pin-digit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.pinBuffer.length >= 4) return;
        state.pinError = '';
        state.pinBuffer += btn.getAttribute('data-pin-digit');
        if (state.pinBuffer.length === 4) {
          if (Ieum.Store.verifyPin(state.pinBuffer)) {
            const db = Ieum.Store.getDb();
            Ieum.App.updateSession({
              kidsPinUnlocked: true,
              kidsPinVersion: db.settings.pinVersion || 1
            });
            state.pinBuffer = '';
            render(container);
            return;
          } else {
            state.pinError = '가족 코드가 맞지 않아요. 다시 눌러 보세요!';
            state.pinBuffer = '';
          }
        }
        renderPinGate(container);
      });
    });

    const delBtn = container.querySelector('[data-pin-action="del"]');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        state.pinBuffer = state.pinBuffer.slice(0, -1);
        renderPinGate(container);
      });
    }

    const backBtn = container.querySelector('[data-pin-action="back"]');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        state.pinBuffer = '';
        Ieum.App.goMode('landing');
      });
    }
  }

  function renderWhoAmI(container) {
    const people = Ieum.Store.getApprovedPeople()
      .filter((p) => !p.isDeceased)
      .map(Ieum.Store.toKidsSafePerson)
      .sort((a, b) => (b.solarBirth || '').localeCompare(a.solarBirth || '')); // youngest first for kids!

    container.innerHTML =
      '<div class="max-w-4xl mx-auto px-4 py-8">' +
      '  <div class="flex items-center justify-between mb-6">' +
      '    <button type="button" id="btnKidsLanding" class="pill-btn pill-btn-kids-outline text-sm">← 첫 화면</button>' +
      '    <span class="badge-pill badge-kids-chon">어린이용</span>' +
      '  </div>' +
      '  <div class="text-center mb-6">' +
      '    <h1 class="text-3xl font-bold mb-2">나는 누구인가요?</h1>' +
      '    <p class="text-base text-[#6b6d70]">내 얼굴을 누르면 나에게 맞는 호칭과 촌수로 바뀌어요!</p>' +
      '  </div>' +
      '  <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">' +
      people
        .map((p) => {
          const y = Ieum.Kinship.birthYear(p);
          return (
            '<button type="button" class="kids-card p-4 flex flex-col items-center text-center hover:border-[#30a83c] transition cursor-pointer pick-me-btn" data-person-id="' + p.id + '">' +
            '  <img src="' + Ieum.Art.getPersonPhotoUrl(p) + '" alt="' + esc(p.name) + '" class="w-20 h-20 avatar-circle border-2 border-white mb-2">' +
            '  <div class="text-lg font-bold">' + esc(p.name) + '</div>' +
            '  <div class="text-xs text-[#6b6d70]">' + (y ? y + '년생' : '') + (p.city ? ' · ' + esc(p.city) : '') + '</div>' +
            '</button>'
          );
        })
        .join('') +
      '  </div>' +
      '</div>';

    container.querySelector('#btnKidsLanding').addEventListener('click', () => Ieum.App.goMode('landing'));
    container.querySelectorAll('.pick-me-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-person-id');
        Ieum.App.updateSession({ kidsMeId: pid });
        state.tab = 'cards';
        render(container);
      });
    });
  }

  function renderKidsMain(container, me) {
    const db = Ieum.Store.getDb();
    const today = new Date();
    const yearZodiac = Ieum.AgeZodiac.getYearZodiac(today.getFullYear(), db.zodiac);

    const tabs = [
      { id: 'cards', label: '가족 카드' },
      { id: 'tree', label: '가계도' },
      { id: 'agenames', label: '나이 이름' },
      { id: 'zodiac', label: '12지 띠' },
      { id: 'quiz', label: '호칭 퀴즈' }
    ];

    container.innerHTML =
      '<div class="max-w-5xl mx-auto px-4 pb-12 pt-4">' +
      '  <!-- Top Bar -->' +
      '  <div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
      '    <div class="flex items-center gap-2">' +
      '      <button type="button" id="btnBackMode" class="pill-btn pill-btn-kids-outline text-sm px-4">← 모드 선택</button>' +
      '      <button type="button" id="btnSwitchMe" class="pill-btn pill-btn-kids-outline text-sm px-4">' +
      '        <img src="' + Ieum.Art.getPersonPhotoUrl(me) + '" class="w-6 h-6 avatar-circle" alt="">' +
      '        <span>나는 <strong>' + esc(me.name) + '</strong> (바꾸기)</span>' +
      '      </button>' +
      '    </div>' +
      '    <button type="button" id="btnGoAdultFromKids" class="text-sm font-bold text-[#6b6d70] underline">어른용으로 가기</button>' +
      '  </div>' +
      '  <!-- Year Zodiac Banner -->' +
      (yearZodiac
        ? '<div class="kids-card p-3.5 mb-4 flex items-center gap-3 bg-white">' +
          '  <div class="w-14 h-14 flex-shrink-0">' + Ieum.Art.getZodiacSvg(yearZodiac.animal) + '</div>' +
          '  <div class="flex-1 min-w-0">' +
          '    <div class="text-xs font-bold text-[#197e25]">올해의 띠 · ' + today.getFullYear() + '년</div>' +
          '    <div class="text-base font-bold">' + today.getFullYear() + '년은 ' + esc(yearZodiac.animal) + '의 해(' + esc(yearZodiac.branch) + ')예요!</div>' +
          '    <div class="text-xs text-[#6b6d70]">' + esc(yearZodiac.desc) + '</div>' +
          '  </div>' +
          '</div>'
        : '') +
      '  <!-- Pill Tabs -->' +
      '  <div class="flex gap-2 overflow-x-auto no-scrollbar pb-2 mb-4">' +
      tabs
        .map((t) => {
          const active = state.tab === t.id;
          return (
            '<button type="button" class="pill-btn flex-shrink-0 ' +
            (active ? 'pill-btn-kids' : 'pill-btn-kids-outline') +
            '" data-kids-tab="' + t.id + '">' +
            t.label +
            '</button>'
          );
        })
        .join('') +
      '  </div>' +
      '  <div id="kidsTabBody"></div>' +
      '</div>';

    container.querySelector('#btnBackMode').addEventListener('click', () => Ieum.App.goMode('landing'));
    container.querySelector('#btnGoAdultFromKids').addEventListener('click', () => Ieum.App.goMode('adult'));
    container.querySelector('#btnSwitchMe').addEventListener('click', () => {
      Ieum.App.updateSession({ kidsMeId: '' });
      render(container);
    });
    container.querySelectorAll('[data-kids-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tab = btn.getAttribute('data-kids-tab');
        renderKidsMain(container, me);
      });
    });

    const body = container.querySelector('#kidsTabBody');
    if (state.tab === 'cards') renderCardsTab(body, me);
    else if (state.tab === 'tree') renderTreeTab(body, me, container);
    else if (state.tab === 'agenames') renderAgeNamesTab(body, me);
    else if (state.tab === 'zodiac') renderZodiacTab(body, me);
    else if (state.tab === 'quiz') renderQuizTab(body, me);
  }

  function renderTreeTab(body, me, container) {
    if (!Ieum.FamilyTree) return;
    Ieum.FamilyTree.render(body, me, {
      speak: speakKorean,
      onDetail: (pid) => openKidsDetailModal(pid, me),
      onReroot: (pid) => {
        Ieum.App.updateSession({ kidsMeId: pid });
        state.tab = 'tree';
        render(container);
        global.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  function renderCardsTab(container, me) {
    const db = Ieum.Store.getDb();
    const today = new Date();
    const allPeople = Ieum.Store.getApprovedPeople().map(Ieum.Store.toKidsSafePerson);

    const enriched = allPeople
      .filter((p) => p.id !== me.id)
      .map((p) => {
        const kin = Ieum.Kinship.calculateKinship(me.id, p.id, allPeople, db.titles, today);
        const zodiac = Ieum.AgeZodiac.getPersonZodiac(p, db.zodiac);
        const zodiacRel = Ieum.AgeZodiac.getZodiacRelationBadge(me, p, db.zodiac);
        const ageNameStatus = Ieum.AgeZodiac.getPersonAgeNameStatus(p, db.ageNames, db.settings, today);
        const bday = Ieum.Lunar.getUpcomingBirthday(p, today);
        return { person: p, kin: kin, zodiac: zodiac, zodiacRel: zodiacRel, ageNameStatus: ageNameStatus, bday: bday };
      });

    const filtered = enriched.filter((item) => {
      if (state.filterSide !== 'all' && item.kin.side !== state.filterSide) return false;
      if (state.searchQuery) {
        const q = state.searchQuery.toLowerCase();
        const hay = (item.person.name + ' ' + item.kin.title + ' ' + item.kin.description + ' ' + item.person.city).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      const ca = a.kin.chon === null ? 99 : a.kin.chon;
      const cb = b.kin.chon === null ? 99 : b.kin.chon;
      if (ca !== cb) return ca - cb;
      return (b.kin.ageDiff || 0) - (a.kin.ageDiff || 0);
    });

    const filters = [
      { id: 'all', label: '전체 (' + enriched.length + ')' },
      { id: 'nuclear', label: '우리 집' },
      { id: 'paternal', label: '아빠 쪽' },
      { id: 'maternal', label: '엄마 쪽' }
    ];
    if (enriched.some((it) => it.kin.side === 'saddon')) filters.push({ id: 'saddon', label: '사돈' });

    container.innerHTML =
      '<div class="mb-4 space-y-3">' +
      '  <div class="flex flex-wrap gap-2 items-center justify-between">' +
      '    <div class="flex flex-wrap gap-2">' +
      filters
        .map(
          (f) =>
            '<button type="button" class="pill-btn text-sm px-4 ' +
            (state.filterSide === f.id ? 'bg-[#30a83c] text-white' : 'bg-white text-[#000000] border border-[#dfe1e4]') +
            '" style="min-height:42px" data-side="' + f.id + '">' +
            f.label +
            '</button>'
        )
        .join('') +
      '    </div>' +
      '    <input type="search" id="kidsSearchInput" value="' + esc(state.searchQuery) + '" placeholder="이름이나 호칭 찾기..." class="ieum-input max-w-xs">' +
      '  </div>' +
      '</div>' +
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
      (filtered.length
        ? filtered
            .map((item) => {
              const p = item.person;
              const k = item.kin;
              const sideBadgeClass =
                k.side === 'paternal'
                  ? 'badge-kids-paternal'
                  : k.side === 'maternal'
                  ? 'badge-kids-maternal'
                  : 'badge-kids-neutral';
              const bdaySoon = item.bday && item.bday.dDay >= 0 && item.bday.dDay <= 14;
              const deceasedPrefix =
                p.isDeceased && db.settings.deceasedStyle && db.settings.deceasedStyle !== 'plain'
                  ? db.settings.deceasedStyle + ' '
                  : '';

              return (
                '<div class="kids-card p-4 flex flex-col justify-between gap-3 hover:border-[#30a83c] transition">' +
                '  <div class="flex items-start gap-3.5 cursor-pointer kids-open-detail" data-person-id="' + p.id + '">' +
                '    <img src="' + Ieum.Art.getPersonPhotoUrl(p) + '" alt="' + esc(p.name) + '" class="w-20 h-20 avatar-circle border-4 border-white">' +
                '    <div class="flex-1 min-w-0">' +
                '      <div class="flex items-baseline gap-2 flex-wrap">' +
                '        <span class="text-2xl font-bold leading-tight">' + esc(k.title) + '</span>' +
                '        <span class="text-base text-[#6b6d70] font-medium">' + esc(deceasedPrefix + p.name) + '</span>' +
                '      </div>' +
                '      <div class="flex flex-wrap gap-1.5 mt-2">' +
                '        <span class="badge-pill badge-kids-chon">' + esc(k.chonLabel) + '</span>' +
                '        <span class="badge-pill ' + sideBadgeClass + '">' + esc(k.sideLabel) + '</span>' +
                (k.ageDiffLabel ? '<span class="badge-pill badge-kids-neutral">' + esc(k.ageDiffLabel) + '</span>' : '') +
                (item.zodiac ? '<span class="badge-pill badge-kids-neutral">' + esc(item.zodiac.animal) + '띠</span>' : '') +
                (item.zodiacRel ? '<span class="badge-pill badge-kids-chon">' + esc(item.zodiacRel) + '</span>' : '') +
                (item.ageNameStatus ? '<span class="badge-pill badge-kids-bday">' + esc(item.ageNameStatus.badge) + '</span>' : '') +
                (bdaySoon ? '<span class="badge-pill badge-kids-bday">생일 D-' + item.bday.dDay + '</span>' : '') +
                (p.city ? '<span class="badge-pill badge-kids-neutral">' + esc(p.city) + '에 살아요</span>' : '') +
                '      </div>' +
                '      <p class="text-sm text-[#6b6d70] mt-2">' + esc(k.kidsSentence) + '</p>' +
                '    </div>' +
                '  </div>' +
                '  <div class="flex gap-2">' +
                '    <button type="button" class="pill-btn pill-btn-kids flex-1 text-base kids-speak-btn" data-speak="' + esc(k.title + '! ' + k.kidsSentence) + '">🔊 불러보기</button>' +
                '    <button type="button" class="pill-btn pill-btn-kids-outline text-sm px-4 kids-open-detail" data-person-id="' + p.id + '">더 보기</button>' +
                '  </div>' +
                '</div>'
              );
            })
            .join('')
        : '<div class="kids-card p-8 text-center col-span-full text-[#6b6d70]">조건에 맞는 가족이 없어요.</div>') +
      '</div>';

    container.querySelectorAll('[data-side]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filterSide = btn.getAttribute('data-side');
        renderCardsTab(container, me);
      });
    });

    const searchInput = container.querySelector('#kidsSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderCardsTab(container, me);
        const again = container.querySelector('#kidsSearchInput');
        if (again) {
          again.focus();
          again.setSelectionRange(again.value.length, again.value.length);
        }
      });
    }

    container.querySelectorAll('.kids-speak-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        speakKorean(btn.getAttribute('data-speak'));
      });
    });

    container.querySelectorAll('.kids-open-detail').forEach((el) => {
      el.addEventListener('click', () => {
        openKidsDetailModal(el.getAttribute('data-person-id'), me);
      });
    });
  }

  function formatBirthdayForDisplay(person, bdayInfo) {
    const solar = Ieum.Lunar.parseYMD(person.solarBirth);
    const lunar = Ieum.Lunar.parseYMD(person.lunarBirth);
    if (person.celebrateCalendar === 'lunar' && lunar) {
      const main = '음력 ' + lunar.month + '월 ' + lunar.day + '일 (음력으로 챙겨요)';
      const subParts = [];
      if (bdayInfo && bdayInfo.thisYearSolarForLunar) {
        const sp = Ieum.Lunar.parseYMD(bdayInfo.thisYearSolarForLunar);
        if (sp) subParts.push('올해는 양력 ' + sp.month + '월 ' + sp.day + '일');
      }
      if (solar) subParts.push('태어난 날 양력 ' + solar.month + '월 ' + solar.day + '일');
      return { main: main, sub: subParts.join(' · ') };
    }
    if (solar) {
      const main = '양력 ' + solar.month + '월 ' + solar.day + '일 (양력으로 챙겨요)';
      const sub = lunar ? '음력 ' + lunar.month + '월 ' + lunar.day + '일' : '';
      return { main: main, sub: sub };
    }
    return { main: '생일 정보 없음', sub: '' };
  }

  function openKidsDetailModal(personId, me) {
    const db = Ieum.Store.getDb();
    const allSafe = Ieum.Store.getApprovedPeople().map(Ieum.Store.toKidsSafePerson);
    const p = allSafe.find((x) => x.id === personId);
    if (!p) return;

    const today = new Date();
    const kin = Ieum.Kinship.calculateKinship(me.id, p.id, allSafe, db.titles, today);
    const zodiac = Ieum.AgeZodiac.getPersonZodiac(p, db.zodiac);
    const ageNameStatus = Ieum.AgeZodiac.getPersonAgeNameStatus(p, db.ageNames, db.settings, today);
    const bdayInfo = Ieum.Lunar.getUpcomingBirthday(p, today);
    const bdayText = formatBirthdayForDisplay(p, bdayInfo);
    const prof = Ieum.Store.getProfile(p.id);
    const deceasedPrefix =
      p.isDeceased && db.settings.deceasedStyle && db.settings.deceasedStyle !== 'plain'
        ? db.settings.deceasedStyle + ' '
        : '';

    const favItems = [];
    if (prof.favoriteColorName || prof.favoriteColor) {
      favItems.push(
        '<div class="flex items-center gap-2">' +
        '  <span class="w-5 h-5 rounded-full border border-gray-300 inline-block" style="background:' + esc(prof.favoriteColor || '#30a83c') + '"></span>' +
        '  <span><strong>' + esc(kin.title) + '</strong>이(가) 좋아하는 색은 <strong>' + esc(prof.favoriteColorName || prof.favoriteColor) + '</strong>이에요</span>' +
        '</div>'
      );
    }
    if (prof.favoriteFood) favItems.push('<div>🍽️ 좋아하는 음식: <strong>' + esc(prof.favoriteFood) + '</strong></div>');
    if (prof.dreamTrip) favItems.push('<div>✈️ 가고 싶은 여행지: <strong>' + esc(prof.dreamTrip) + '</strong></div>');
    if (prof.hobby) favItems.push('<div>🎨 취미: <strong>' + esc(prof.hobby) + '</strong></div>');
    if (prof.mbti) favItems.push('<div>✨ MBTI: <strong>' + esc(prof.mbti) + '</strong> <span class="text-xs text-[#6b6d70]">(재미로 보는 참고용)</span></div>');

    const html =
      '<div class="p-6 theme-kids">' +
      '  <div class="flex items-start justify-between gap-3 mb-4">' +
      '    <div class="flex items-center gap-4">' +
      '      <img src="' + Ieum.Art.getPersonPhotoUrl(p) + '" alt="' + esc(p.name) + '" class="w-24 h-24 avatar-circle border-4 border-[#f3f5f7]">' +
      '      <div>' +
      '        <div class="text-3xl font-bold">' + esc(kin.title) + '</div>' +
      '        <div class="text-lg text-[#6b6d70]">' + esc(deceasedPrefix + p.name) + '</div>' +
      '        <div class="flex flex-wrap gap-1.5 mt-2">' +
      '          <span class="badge-pill badge-kids-chon">' + esc(kin.chonLabel) + '</span>' +
      (kin.ageDiffLabel ? '<span class="badge-pill badge-kids-neutral">' + esc(kin.ageDiffLabel) + '</span>' : '') +
      (p.city ? '<span class="badge-pill badge-kids-neutral">' + esc(p.city) + '에 살아요</span>' : '') +
      '        </div>' +
      '      </div>' +
      '    </div>' +
      '    <button type="button" data-close-modal class="text-2xl text-gray-400 hover:text-gray-700">&times;</button>' +
      '  </div>' +
      '  <div class="kids-card p-4 mb-4 bg-[#f3f5f7]">' +
      '    <p class="text-base font-bold mb-2">' + esc(kin.kidsSentence) + '</p>' +
      '    <button type="button" id="btnSpeakDetail" class="pill-btn pill-btn-kids w-full">🔊 크게 불러보기</button>' +
      '  </div>' +
      '  <div class="space-y-3">' +
      '    <div class="kids-card p-3.5">' +
      '      <div class="text-xs text-[#6b6d70] font-bold mb-1">생일</div>' +
      '      <div class="text-base font-bold">' + esc(bdayText.main) + '</div>' +
      (bdayText.sub ? '<div class="text-xs text-[#6b6d70] mt-0.5">' + esc(bdayText.sub) + '</div>' : '') +
      '    </div>' +
      (zodiac
        ? '<div class="kids-card p-3.5 flex items-center gap-3">' +
          '  <div class="w-12 h-12 flex-shrink-0">' + Ieum.Art.getZodiacSvg(zodiac.animal) + '</div>' +
          '  <div>' +
          '    <div class="font-bold">' + esc(kin.title) + '은(는) ' + esc(zodiac.animal) + '띠예요</div>' +
          '    <div class="text-xs text-[#6b6d70]">' + esc(zodiac.desc) + '</div>' +
          '  </div>' +
          '</div>'
        : '') +
      (ageNameStatus
        ? '<div class="kids-card p-3.5 bg-[#fff7ed]">' +
          '  <div class="font-bold text-[#fb6001]">' + esc(ageNameStatus.badge) + '</div>' +
          '  <div class="text-xs text-[#6b6d70] mt-0.5">' + esc(ageNameStatus.ageName.name) + ' (' + ageNameStatus.ageName.age + '세): ' + esc(ageNameStatus.ageName.desc) + '</div>' +
          '</div>'
        : '') +
      (favItems.length
        ? '<div class="kids-card p-3.5 space-y-2 text-sm">' +
          '  <div class="text-xs text-[#6b6d70] font-bold">좋아하는 것 더 알기</div>' +
          favItems.join('') +
          '</div>'
        : '') +
      '  </div>' +
      '</div>';

    Ieum.UI.openModal(html);
    const spBtn = document.getElementById('btnSpeakDetail');
    if (spBtn) spBtn.addEventListener('click', () => speakKorean(kin.title + '! ' + kin.kidsSentence));
  }

  function renderAgeNamesTab(container, me) {
    const db = Ieum.Store.getDb();
    const today = new Date();
    const allPeople = Ieum.Store.getApprovedPeople().map(Ieum.Store.toKidsSafePerson);

    container.innerHTML =
      '<div class="kids-card p-4 mb-4">' +
      '  <h2 class="text-xl font-bold mb-1">나이 이름 배우기</h2>' +
      '  <p class="text-sm text-[#6b6d70]">옛날부터 나이에 붙여 부르던 특별한 이름이에요. 우리 가족 중 해당되는 분도 함께 볼 수 있어요! (기준: ' +
      (db.settings.ageNameMode === 'full' ? '만 나이' : '세는 나이') +
      ')</p>' +
      '</div>' +
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-3">' +
      db.ageNames
        .map((an) => {
          const matchedPeople = allPeople.filter((p) => {
            const st = Ieum.AgeZodiac.getPersonAgeNameStatus(p, [an], db.settings, today);
            return Boolean(st);
          });
          return (
            '<div class="kids-card p-4">' +
            '  <div class="flex items-center justify-between gap-2 mb-1">' +
            '    <span class="text-xl font-bold">' + esc(an.name) + '</span>' +
            '    <span class="badge-pill badge-kids-chon">' + an.age + '세</span>' +
            '  </div>' +
            '  <p class="text-sm text-[#6b6d70] mb-3">' + esc(an.desc) + '</p>' +
            (matchedPeople.length
              ? '<div class="flex flex-wrap gap-2 pt-2 border-t border-[#dfe1e4]">' +
                matchedPeople
                  .map((mp) => {
                    const st = Ieum.AgeZodiac.getPersonAgeNameStatus(mp, [an], db.settings, today);
                    const kin = Ieum.Kinship.calculateKinship(me.id, mp.id, allPeople, db.titles, today);
                    return (
                      '<div class="flex items-center gap-2 bg-[#fff7ed] rounded-full pr-3 pl-1 py-1">' +
                      '  <img src="' + Ieum.Art.getPersonPhotoUrl(mp) + '" class="w-7 h-7 avatar-circle" alt="">' +
                      '  <span class="text-xs font-bold text-[#fb6001]">' + esc(kin.title || mp.name) + '(' + esc(mp.name) + ') · ' + esc(st.badge) + '</span>' +
                      '</div>'
                    );
                  })
                  .join('') +
                '</div>'
              : '') +
            '</div>'
          );
        })
        .join('') +
      '</div>';
  }

  function renderZodiacTab(container, me) {
    const db = Ieum.Store.getDb();
    const allPeople = Ieum.Store.getApprovedPeople().map(Ieum.Store.toKidsSafePerson);
    const today = new Date();
    const selOrder = state.selectedZodiacOrder || 7; // Default to 2026 Horse
    const selectedZ = db.zodiac.find((z) => Number(z.order) === Number(selOrder)) || db.zodiac[0];

    const matchingPeople = allPeople.filter((p) => {
      const pz = Ieum.AgeZodiac.getPersonZodiac(p, db.zodiac);
      return pz && Number(pz.order) === Number(selectedZ.order);
    });

    container.innerHTML =
      '<div class="kids-card p-4 mb-4">' +
      '  <h2 class="text-xl font-bold mb-1">우리 가족 12지 띠 알아보기</h2>' +
      '  <p class="text-sm text-[#6b6d70]">동물 카드를 누르면 그 띠인 우리 가족이 모여 나와요! (설날 기준 음력 해로 계산해요)</p>' +
      '</div>' +
      '<div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 mb-4">' +
      db.zodiac
        .map((z) => {
          const active = Number(z.order) === Number(selectedZ.order);
          const count = allPeople.filter((p) => {
            const pz = Ieum.AgeZodiac.getPersonZodiac(p, db.zodiac);
            return pz && Number(pz.order) === Number(z.order);
          }).length;
          return (
            '<button type="button" class="kids-card p-2.5 flex flex-col items-center text-center cursor-pointer zodiac-card-btn ' +
            (active ? 'border-2 border-[#30a83c] bg-[#defde4]/40' : '') +
            '" data-order="' + z.order + '">' +
            '  <div class="w-14 h-14 mb-1">' + Ieum.Art.getZodiacSvg(z.animal) + '</div>' +
            '  <div class="text-sm font-bold">' + esc(z.animal) + '</div>' +
            '  <div class="text-[11px] text-[#6b6d70]">' + esc(z.branch) + ' · ' + count + '명</div>' +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      '<div class="kids-card p-5">' +
      '  <div class="flex items-center gap-4 mb-4">' +
      '    <div class="w-16 h-16 flex-shrink-0">' + Ieum.Art.getZodiacSvg(selectedZ.animal) + '</div>' +
      '    <div>' +
      '      <div class="text-2xl font-bold">' + esc(selectedZ.animal) + '띠 · ' + esc(selectedZ.branch) + '</div>' +
      '      <div class="text-sm text-[#6b6d70]">' + esc(selectedZ.desc) + ' (최근 해: ' + selectedZ.recentYear + '년)</div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="text-xs font-bold text-[#6b6d70] mb-2">이 띠인 우리 가족 (' + matchingPeople.length + '명)</div>' +
      (matchingPeople.length
        ? '<div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">' +
          matchingPeople
            .map((mp) => {
              const kin = Ieum.Kinship.calculateKinship(me.id, mp.id, allPeople, db.titles, today);
              const lYear = Ieum.AgeZodiac.getLunarBirthYear(mp);
              return (
                '<div class="kids-card p-3 flex items-center gap-2.5">' +
                '  <img src="' + Ieum.Art.getPersonPhotoUrl(mp) + '" class="w-12 h-12 avatar-circle" alt="">' +
                '  <div>' +
                '    <div class="font-bold text-sm">' + esc(kin.title) + '</div>' +
                '    <div class="text-xs text-[#6b6d70]">' + esc(mp.name) + ' (' + (lYear || '') + '년생)</div>' +
                '  </div>' +
                '</div>'
              );
            })
            .join('') +
          '</div>'
        : '<p class="text-sm text-[#6b6d70]">아직 ' + esc(selectedZ.animal) + '띠 가족이 없어요.</p>') +
      '</div>';

    container.querySelectorAll('.zodiac-card-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedZodiacOrder = parseInt(btn.getAttribute('data-order'), 10);
        renderZodiacTab(container, me);
      });
    });
  }

  function generateQuizQuestion(me) {
    const db = Ieum.Store.getDb();
    const allPeople = Ieum.Store.getApprovedPeople().map(Ieum.Store.toKidsSafePerson);
    const today = new Date();

    if (state.quizMode === 'agename') {
      const pool = db.ageNames;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const distractors = pool
        .filter((x) => x.name !== pick.name)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      const options = [pick].concat(distractors).sort(() => Math.random() - 0.5);
      return {
        prompt: pick.age + '세를 부르는 나이 이름은 무엇일까요?',
        hint: pick.desc,
        correctAnswer: pick.name,
        options: options.map((o) => o.name),
        person: null
      };
    }

    const candidates = allPeople.filter((p) => p.id !== me.id);
    const target = candidates[Math.floor(Math.random() * candidates.length)];
    const kin = Ieum.Kinship.calculateKinship(me.id, target.id, allPeople, db.titles, today);
    const otherTitles = [];
    allPeople.forEach((p) => {
      if (p.id === me.id || p.id === target.id) return;
      const k = Ieum.Kinship.calculateKinship(me.id, p.id, allPeople, db.titles, today);
      if (k && k.title && k.title !== kin.title && otherTitles.indexOf(k.title) < 0) {
        otherTitles.push(k.title);
      }
    });
    const fallbackPool = ['고모', '외삼촌', '이모', '큰아버지', '할아버지', '외할머니', '사촌 동생', '삼촌'];
    fallbackPool.forEach((t) => {
      if (t !== kin.title && otherTitles.indexOf(t) < 0) otherTitles.push(t);
    });
    const choices = [kin.title].concat(otherTitles.sort(() => Math.random() - 0.5).slice(0, 3)).sort(() => Math.random() - 0.5);
    return {
      prompt: target.name + ' 님은 ' + me.name + '이(가) 뭐라고 부를까요?',
      hint: kin.description + ' (' + kin.chonLabel + ')',
      correctAnswer: kin.title,
      options: choices,
      person: target
    };
  }

  function renderQuizTab(container, me) {
    if (!state.quizQuestion) {
      state.quizQuestion = generateQuizQuestion(me);
      state.quizAnswered = null;
    }
    const q = state.quizQuestion;

    container.innerHTML =
      '<div class="kids-card p-5 max-w-xl mx-auto">' +
      '  <div class="flex flex-wrap items-center justify-between gap-2 mb-4">' +
      '    <div class="flex gap-2">' +
      '      <button type="button" class="pill-btn text-sm px-4 ' + (state.quizMode === 'title' ? 'bg-[#30a83c] text-white' : 'bg-[#f3f5f7] text-black') + '" style="min-height:42px" data-qmode="title">호칭 퀴즈</button>' +
      '      <button type="button" class="pill-btn text-sm px-4 ' + (state.quizMode === 'agename' ? 'bg-[#30a83c] text-white' : 'bg-[#f3f5f7] text-black') + '" style="min-height:42px" data-qmode="agename">나이 이름 퀴즈</button>' +
      '    </div>' +
      '    <span class="badge-pill badge-kids-chon">맞힌 개수: ' + state.quizScore + ' / ' + state.quizTotal + '</span>' +
      '  </div>' +
      '  <div class="text-center py-3">' +
      (q.person ? '<img src="' + Ieum.Art.getPersonPhotoUrl(q.person) + '" class="w-24 h-24 avatar-circle mx-auto mb-3 border-4 border-[#f3f5f7]" alt="">' : '') +
      '    <h2 class="text-xl font-bold mb-1">' + esc(q.prompt) + '</h2>' +
      '    <p class="text-sm text-[#6b6d70] mb-3">힌트: ' + esc(q.hint) + '</p>' +
      '    <button type="button" id="btnSpeakQuiz" class="pill-btn pill-btn-kids-outline text-sm px-4 mb-4" style="min-height:40px">🔊 문제 읽어주기</button>' +
      '  </div>' +
      '  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
      q.options
        .map((opt) => {
          let cls = 'pill-btn-kids-outline';
          if (state.quizAnswered !== null) {
            if (opt === q.correctAnswer) cls = 'bg-[#30a83c] text-white border-[#30a83c]';
            else if (opt === state.quizAnswered) cls = 'bg-[#ce1736] text-white border-[#ce1736]';
          }
          return (
            '<button type="button" class="pill-btn ' + cls + ' text-lg" data-quiz-opt="' + esc(opt) + '" ' + (state.quizAnswered !== null ? 'disabled' : '') + '>' +
            esc(opt) +
            '</button>'
          );
        })
        .join('') +
      '  </div>' +
      (state.quizAnswered !== null
        ? '<div class="mt-5 text-center">' +
          '  <div class="text-base font-bold mb-3 ' + (state.quizAnswered === q.correctAnswer ? 'text-[#197e25]' : 'text-[#ce1736]') + '">' +
          (state.quizAnswered === q.correctAnswer ? '정답이에요! 참 잘했어요 🎉' : '아쉬워요! 정답은 "' + esc(q.correctAnswer) + '"이에요.') +
          '  </div>' +
          '  <button type="button" id="btnNextQuiz" class="pill-btn pill-btn-kids w-full">다음 문제 풀기 →</button>' +
          '</div>'
        : '') +
      '</div>';

    container.querySelectorAll('[data-qmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.quizMode = btn.getAttribute('data-qmode');
        state.quizQuestion = generateQuizQuestion(me);
        state.quizAnswered = null;
        renderQuizTab(container, me);
      });
    });

    const spBtn = container.querySelector('#btnSpeakQuiz');
    if (spBtn) spBtn.addEventListener('click', () => speakKorean(q.prompt));

    container.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.quizAnswered !== null) return;
        const chosen = btn.getAttribute('data-quiz-opt');
        state.quizAnswered = chosen;
        state.quizTotal++;
        if (chosen === q.correctAnswer) {
          state.quizScore++;
          speakKorean('정답이에요! ' + q.correctAnswer);
        } else {
          speakKorean('정답은 ' + q.correctAnswer + '이에요');
        }
        renderQuizTab(container, me);
      });
    });

    const nextBtn = container.querySelector('#btnNextQuiz');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        state.quizQuestion = generateQuizQuestion(me);
        state.quizAnswered = null;
        renderQuizTab(container, me);
      });
    }
  }

  Ieum.KidsUI = {
    render: render
  };
})(window);
