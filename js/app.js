(function (global) {
  'use strict';

  const Ieum = (global.Ieum = global.Ieum || {});

  function getSession() {
    const cfg = Ieum.Config.get();
    try {
      const raw = global.localStorage.getItem(cfg.SESSION_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function updateSession(patch) {
    const cfg = Ieum.Config.get();
    const next = Object.assign({}, getSession(), patch);
    try {
      global.localStorage.setItem(cfg.SESSION_KEY, JSON.stringify(next));
    } catch (e) {
      // ignore
    }
    return next;
  }

  function openModal(innerHtml) {
    const root = document.getElementById('modalRoot');
    if (!root) return;
    root.innerHTML =
      '<div class="modal-backdrop" id="activeModalBackdrop">' +
      '  <div class="modal-panel">' + innerHtml + '</div>' +
      '</div>';

    root.querySelector('#activeModalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'activeModalBackdrop') closeModal();
    });
    root.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', closeModal);
    });
  }

  function closeModal() {
    const root = document.getElementById('modalRoot');
    if (root) root.innerHTML = '';
  }

  function toast(msg) {
    const root = document.getElementById('toastRoot');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast-item';
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function renderLanding(root) {
    document.body.className = 'theme-adult min-h-screen';
    const db = Ieum.Store.getDb();
    const approvedCount = Ieum.Store.getApprovedPeople().length;
    const today = new Date();
    const yearZodiac = Ieum.AgeZodiac.getYearZodiac(today.getFullYear(), db.zodiac);

    root.innerHTML =
      '<div class="min-h-screen flex flex-col justify-between max-w-4xl mx-auto px-4 py-10">' +
      '  <div>' +
      '    <div class="text-center mb-8">' +
      '      <span class="badge-pill badge-adult-mint mb-3">우리 가족 관계 · 기념일 · 연대기</span>' +
      '      <h1 class="text-3xl sm:text-4xl font-bold text-[#006241] mb-2">우리가족 이음</h1>' +
      '      <p class="text-sm sm:text-base text-[rgba(0,0,0,0.62)]">아이는 가족의 호칭과 촌수를 배우고, 어른은 소중한 기념일과 이야기를 쌓는 우리 가족 웹앱</p>' +
      '    </div>' +
      '    <div class="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">' +
      '      <!-- Kids Entry Card -->' +
      '      <button type="button" id="btnEnterKids" class="kids-card p-6 text-left hover:border-[#30a83c] transition flex flex-col justify-between gap-4 cursor-pointer">' +
      '        <div>' +
      '          <div class="flex items-center justify-between mb-3">' +
      '            <span class="badge-pill badge-kids-chon">어린이용 · 읽기 전용</span>' +
      '            <div class="w-11 h-11">' + Ieum.Art.getZodiacSvg(yearZodiac ? yearZodiac.animal : '말') + '</div>' +
      '          </div>' +
      '          <h2 class="text-2xl font-bold text-black mb-1">어린이용으로 들어가기</h2>' +
      '          <p class="text-sm text-[#6b6d70]">큰 사진과 쉬운 설명으로 고모·외삼촌·사촌 호칭과 촌수, 나이 이름, 12지 띠, 호칭 퀴즈를 즐겨요.</p>' +
      '        </div>' +
      '        <div class="pill-btn pill-btn-kids w-full text-base">가족 코드(PIN)로 열기 →</div>' +
      '      </button>' +
      '      <!-- Adult Entry Card -->' +
      '      <button type="button" id="btnEnterAdult" class="adult-card p-6 text-left hover:translate-y-[-2px] transition flex flex-col justify-between gap-4 cursor-pointer">' +
      '        <div>' +
      '          <div class="flex items-center justify-between mb-3">' +
      '            <span class="badge-pill badge-adult-gold">어른용 · 기록 및 관리</span>' +
      '            <span class="text-xs text-[#006241] font-semibold">가족 ' + approvedCount + '명 등록됨</span>' +
      '          </div>' +
      '          <h2 class="text-2xl font-bold text-[#006241] mb-1">어른용으로 들어가기</h2>' +
      '          <p class="text-sm text-[rgba(0,0,0,0.62)]">양력·음력 기념일과 구글 캘린더, 집안 대소사·여행 연대기, 소소한 이야기 카톡 알림, 우리 가족 지도를 사용해요.</p>' +
      '        </div>' +
      '        <div class="pill-btn pill-btn-adult w-full text-base">가족 계정으로 입장 →</div>' +
      '      </button>' +
      '    </div>' +
      '    <!-- F7 Intake Link Banner -->' +
      '    <div class="adult-house-band rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">' +
      '      <div>' +
      '        <div class="text-xs text-[#d4e9e2] font-semibold">단톡방 공유용 입력 링크 (F7)</div>' +
      '        <div class="text-lg font-bold text-white">내 정보·아이 정보를 직접 입력하거나 수정할까요?</div>' +
      '      </div>' +
      '      <a href="intake.html" class="pill-btn bg-white text-[#1E3932] px-5 py-2.5 text-sm font-bold flex-shrink-0">가족 정보 입력 링크 열기 ↗</a>' +
      '    </div>' +
      '  </div>' +
      '  <footer class="text-center text-xs text-[rgba(0,0,0,0.48)] mt-8">' +
      '    체험 기본 PIN: <strong>1234</strong> · 관리자 이메일: <strong>haneul@family.example</strong>' +
      '  </footer>' +
      '</div>';

    root.querySelector('#btnEnterKids').addEventListener('click', () => goMode('kids'));
    root.querySelector('#btnEnterAdult').addEventListener('click', () => goMode('adult'));
  }

  function goMode(mode, opts) {
    const root = document.getElementById('appRoot');
    updateSession({ lastMode: mode });
    if (mode === 'kids') {
      Ieum.KidsUI.render(root);
    } else if (mode === 'adult') {
      Ieum.AdultUI.render(root, opts);
    } else {
      renderLanding(root);
    }
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const proto = global.location.protocol;
    const host = global.location.hostname;
    if (proto === 'https:' || host === 'localhost' || host === '127.0.0.1') {
      navigator.serviceWorker.register('sw.js').catch(() => null);
    }
  }

  Ieum.UI = {
    openModal: openModal,
    closeModal: closeModal,
    toast: toast
  };

  Ieum.App = {
    getSession: getSession,
    updateSession: updateSession,
    goMode: goMode
  };

  document.addEventListener('DOMContentLoaded', async () => {
    registerServiceWorker();
    await Ieum.Store.loadAll();

    const params = new URLSearchParams(global.location.search);
    const storyId = params.get('story');
    const modeParam = params.get('mode');

    if (storyId) {
      goMode('adult', { tab: 'stories', highlightStoryId: storyId });
    } else if (modeParam === 'kids' || modeParam === 'adult') {
      goMode(modeParam);
    } else {
      goMode('landing');
    }
  });
})(window);
