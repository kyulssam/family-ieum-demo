(function (global) {
  'use strict';

  const Ieum = (global.Ieum = global.Ieum || {});

  function ensureKakaoInit() {
    const cfg = Ieum.Config.get();
    if (!cfg.KAKAO_JS_KEY || !global.Kakao) return false;
    try {
      if (!global.Kakao.isInitialized()) {
        global.Kakao.init(cfg.KAKAO_JS_KEY);
      }
      return global.Kakao.isInitialized();
    } catch (e) {
      return false;
    }
  }

  function buildStoryShareUrl(storyId) {
    try {
      const url = new URL(global.location.href);
      url.search = '?story=' + encodeURIComponent(storyId);
      url.hash = '';
      return url.toString();
    } catch (e) {
      return '?story=' + encodeURIComponent(storyId);
    }
  }

  function shareStoryToKakao(story) {
    const shareUrl = buildStoryShareUrl(story.id);
    // Privacy rule: Kakao message carries ONLY title and app link (no body, no photo)
    if (ensureKakaoInit()) {
      try {
        global.Kakao.Share.sendDefault({
          objectType: 'text',
          text: '[우리가족 이음 새소식]\n' + story.title,
          link: {
            mobileWebUrl: shareUrl,
            webUrl: shareUrl
          },
          buttonTitle: '이야기 보러 가기'
        });
        return;
      } catch (e) {
        console.warn('Kakao share fallback:', e);
      }
    }

    // Fallback preview modal (also explains exact privacy-safe card)
    const html =
      '<div class="p-6">' +
      '  <div class="flex items-center justify-between mb-4">' +
      '    <h3 class="text-lg font-bold text-[#006241]">카카오톡 새소식 공유 미리보기</h3>' +
      '    <button type="button" data-close-modal class="text-gray-400 hover:text-gray-700 text-2xl leading-none">&times;</button>' +
      '  </div>' +
      '  <div class="rounded-2xl p-4 bg-[#bacee0]">' +
      '    <div class="max-w-xs bg-[#fee500] rounded-2xl p-4 shadow-sm text-gray-900">' +
      '      <div class="text-xs font-bold text-gray-600 mb-1">우리가족 이음 · 새소식</div>' +
      '      <div class="font-bold text-base mb-3">' + escapeHtml(story.title) + '</div>' +
      '      <div class="bg-white/90 rounded-xl py-2 text-center text-sm font-semibold text-gray-800">이야기 보러 가기</div>' +
      '    </div>' +
      '  </div>' +
      '  <p class="text-xs text-gray-600 mt-3">개인정보 보호를 위해 카톡 메시지에는 <strong>제목과 앱 링크만</strong> 담기고, 본문과 사진은 로그인 후 앱 안에서만 보입니다.</p>' +
      '  <div class="mt-4 flex flex-wrap gap-2">' +
      '    <button type="button" id="btnCopyShareMsg" class="pill-btn pill-btn-adult text-sm flex-1">공유 문구·링크 복사</button>' +
      '    <button type="button" data-close-modal class="pill-btn pill-btn-adult-outline text-sm">닫기</button>' +
      '  </div>' +
      '  <p class="text-[11px] text-gray-400 mt-3">※ 실제 카카오톡 방 선택 창은 관리자 설정에서 Kakao JavaScript 키와 Vercel 도메인을 등록하면 바로 열립니다.</p>' +
      '</div>';

    Ieum.UI.openModal(html);
    const copyBtn = document.getElementById('btnCopyShareMsg');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const msg = '[우리가족 이음] ' + story.title + '\n' + shareUrl;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(msg).then(() => {
            Ieum.UI.toast('공유 문구와 링크를 복사했어요!');
          });
        } else {
          Ieum.UI.toast('링크: ' + shareUrl);
        }
      });
    }
  }

  // Project lat/lng onto South Korea SVG (viewBox 0 0 360 440)
  // Lng 125.5 ~ 130.2 => x 30 ~ 330
  // Lat 33.0 ~ 38.7 => y 415 ~ 25
  function projectKorea(lat, lng) {
    const minLng = 125.5;
    const maxLng = 130.2;
    const minLat = 33.0;
    const maxLat = 38.7;
    const x = 30 + ((lng - minLng) / (maxLng - minLng)) * 300;
    const y = 415 - ((lat - minLat) / (maxLat - minLat)) * 390;
    return {
      x: Math.max(24, Math.min(336, x)),
      y: Math.max(24, Math.min(416, y))
    };
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDuration(min) {
    const m = Math.round(Number(min) || 0);
    const h = Math.floor(m / 60);
    const r = m % 60;
    if (h === 0) return r + '분';
    if (r === 0) return h + '시간';
    return h + '시간 ' + r + '분';
  }

  function renderFamilyMap(container, state) {
    const db = Ieum.Store.getDb();
    const homes = db.homes || [];
    const people = Ieum.Store.getApprovedPeople();
    const selectedIds = (state && state.selectedHomeIds) || [];
    const routeResult = (state && state.routeResult) || null;
    const focusedHomeId = (state && state.focusedHomeId) || (selectedIds[0] || '');

    const KOREA_OUTLINE =
      'M 118 46 L 160 36 L 210 52 L 246 84 L 270 148 L 288 214 L 298 268 L 280 318 L 238 338 L 194 344 L 146 356 L 106 346 L 94 316 L 104 274 L 94 226 L 102 182 L 88 140 L 104 94 Z';
    const JEJU_OUTLINE = 'M 88 396 Q 110 384 134 396 Q 112 410 88 396 Z';

    let lineSvg = '';
    if (selectedIds.length === 2) {
      const h1 = homes.find((h) => h.homeId === selectedIds[0]);
      const h2 = homes.find((h) => h.homeId === selectedIds[1]);
      if (h1 && h2) {
        const p1 = projectKorea(h1.lat, h1.lng);
        const p2 = projectKorea(h2.lat, h2.lng);
        lineSvg =
          '<line x1="' + p1.x + '" y1="' + p1.y + '" x2="' + p2.x + '" y2="' + p2.y + '" stroke="#cba258" stroke-width="3.5" stroke-dasharray="6 4" />';
      }
    }

    const pinsHtml = homes
      .map((h) => {
        const pt = projectKorea(h.lat, h.lng);
        const isSelected = selectedIds.indexOf(h.homeId) >= 0;
        const selOrder = selectedIds.indexOf(h.homeId) + 1;
        const residents = people.filter((p) => p.homeId === h.homeId);
        const fill = isSelected ? '#cba258' : '#00754A';
        return (
          '<g class="cursor-pointer map-home-pin" data-home-id="' + h.homeId + '">' +
          '  <circle cx="' + pt.x + '" cy="' + pt.y + '" r="' + (isSelected ? 17 : 13) + '" fill="' + fill + '" stroke="#ffffff" stroke-width="3" />' +
          '  <text x="' + pt.x + '" y="' + (pt.y + 4) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">' + (isSelected ? selOrder : residents.length || '집') + '</text>' +
          '  <rect x="' + (pt.x - 28) + '" y="' + (pt.y + 16) + '" width="56" height="18" rx="9" fill="#1E3932" opacity="0.9"/>' +
          '  <text x="' + pt.x + '" y="' + (pt.y + 28) + '" text-anchor="middle" font-size="10" font-weight="600" fill="#ffffff">' + escapeHtml(h.city) + '</text>' +
          '</g>'
        );
      })
      .join('');

    const focusedHome = homes.find((h) => h.homeId === focusedHomeId) || homes[0];
    const focusedResidents = focusedHome ? people.filter((p) => p.homeId === focusedHome.homeId) : [];

    const routeCardHtml = routeResult
      ? (function () {
          const h1 = homes.find((h) => h.homeId === routeResult.fromHomeId);
          const h2 = homes.find((h) => h.homeId === routeResult.toHomeId);
          return (
            '<div class="adult-card p-4 border-l-4 border-[#cba258] bg-[#fffdf7]">' +
            '  <div class="flex items-center justify-between mb-2">' +
            '    <span class="badge-pill badge-adult-gold">길찾기 결과 ' + (routeResult.cached ? '(저장됨)' : '') + '</span>' +
            '    <button type="button" id="btnResetMapPair" class="text-xs text-gray-500 underline">선택 초기화</button>' +
            '  </div>' +
            '  <div class="font-bold text-[#006241] text-base mb-3">' + escapeHtml(h1 ? h1.label : '') + ' ↔ ' + escapeHtml(h2 ? h2.label : '') + '</div>' +
            '  <div class="grid grid-cols-3 gap-2 text-center">' +
            '    <div class="p-2 rounded-lg bg-[#f2f0eb]"><div class="text-xs text-gray-500">직선거리</div><div class="font-bold text-base">' + routeResult.straightKm + ' km</div></div>' +
            '    <div class="p-2 rounded-lg bg-[#f2f0eb]"><div class="text-xs text-gray-500">자동차 도로</div><div class="font-bold text-base text-[#00754A]">' + routeResult.distanceKm + ' km</div></div>' +
            '    <div class="p-2 rounded-lg bg-[#f2f0eb]"><div class="text-xs text-gray-500">예상 소요</div><div class="font-bold text-base text-[#006241]">' + formatDuration(routeResult.durationMin) + '</div></div>' +
            '  </div>' +
            '</div>'
          );
        })()
      : '<div class="adult-card p-4 text-sm text-gray-600">지도에서 <strong>집 두 곳을 차례로 누르면</strong> 직선거리, 자동차 도로 거리, 예상 소요 시간이 나타납니다.</div>';

    const cachedRoutesHtml = (db.routes || [])
      .map((r) => {
        const h1 = homes.find((h) => h.homeId === r.fromHomeId);
        const h2 = homes.find((h) => h.homeId === r.toHomeId);
        if (!h1 || !h2) return '';
        return (
          '<button type="button" class="w-full text-left p-2.5 rounded-xl bg-[#f2f0eb] hover:bg-[#d4e9e2] flex items-center justify-between text-xs cached-route-btn" data-h1="' + h1.homeId + '" data-h2="' + h2.homeId + '">' +
          '  <span class="font-semibold text-[#1E3932]">' + escapeHtml(h1.city) + ' ↔ ' + escapeHtml(h2.city) + '</span>' +
          '  <span class="text-[#006241] font-bold">' + r.distanceKm + 'km · ' + formatDuration(r.durationMin) + '</span>' +
          '</button>'
        );
      })
      .join('');

    container.innerHTML =
      '<div class="grid grid-cols-1 lg:grid-cols-12 gap-5">' +
      '  <div class="lg:col-span-7 adult-card p-4">' +
      '    <div class="flex items-center justify-between mb-2">' +
      '      <h3 class="text-base font-bold text-[#006241]">우리 가족 집 지도</h3>' +
      '      <span class="text-xs text-gray-500">집 ' + homes.length + '곳 · 선택 ' + selectedIds.length + '/2</span>' +
      '    </div>' +
      '    <div class="rounded-xl bg-[#e6f0ec] p-2 flex justify-center">' +
      '      <svg viewBox="0 0 360 440" class="w-full max-w-[380px] h-auto">' +
      '        <path d="' + KOREA_OUTLINE + '" fill="#f9f7f3" stroke="#b8cfc5" stroke-width="2.5" stroke-linejoin="round"/>' +
      '        <path d="' + JEJU_OUTLINE + '" fill="#f9f7f3" stroke="#b8cfc5" stroke-width="2.5"/>' +
      lineSvg +
      pinsHtml +
      '      </svg>' +
      '    </div>' +
      '  </div>' +
      '  <div class="lg:col-span-5 space-y-4">' +
      routeCardHtml +
      (focusedHome
        ? '<div class="adult-card p-4">' +
          '  <div class="text-xs font-semibold text-[#00754A] mb-1">선택한 집 정보</div>' +
          '  <div class="font-bold text-base text-[#1E3932]">' + escapeHtml(focusedHome.label) + '</div>' +
          '  <div class="text-xs text-gray-500 mb-3">' + escapeHtml(focusedHome.address) + '</div>' +
          '  <div class="flex flex-wrap gap-2">' +
          focusedResidents
            .map((p) =>
              '<div class="flex items-center gap-2 bg-[#f2f0eb] rounded-full pr-3 pl-1 py-1">' +
              '  <img src="' + Ieum.Art.getPersonPhotoUrl(p) + '" alt="' + escapeHtml(p.name) + '" class="w-7 h-7 avatar-circle">' +
              '  <span class="text-xs font-semibold">' + escapeHtml(p.name) + '</span>' +
              '</div>'
            )
            .join('') +
          '  </div>' +
          '</div>'
        : '') +
      '    <div class="adult-card p-4">' +
      '      <div class="text-xs font-semibold text-[#006241] mb-2">저장된 가족 집 거리 (' + (db.routes || []).length + ')</div>' +
      '      <div class="space-y-1.5">' + (cachedRoutesHtml || '<p class="text-xs text-gray-400">아직 조회된 경로가 없어요.</p>') + '</div>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    container.querySelectorAll('.map-home-pin').forEach((pin) => {
      pin.addEventListener('click', async () => {
        const hid = pin.getAttribute('data-home-id');
        let nextSel = selectedIds.slice();
        if (nextSel.indexOf(hid) >= 0) {
          nextSel = nextSel.filter((x) => x !== hid);
        } else {
          if (nextSel.length >= 2) nextSel = [nextSel[1], hid];
          else nextSel.push(hid);
        }
        let nextRoute = null;
        if (nextSel.length === 2) {
          nextRoute = await Ieum.Store.getOrComputeRoute(nextSel[0], nextSel[1]);
        }
        renderFamilyMap(container, { selectedHomeIds: nextSel, routeResult: nextRoute, focusedHomeId: hid });
      });
    });

    const resetBtn = container.querySelector('#btnResetMapPair');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        renderFamilyMap(container, { selectedHomeIds: [], routeResult: null, focusedHomeId: '' });
      });
    }

    container.querySelectorAll('.cached-route-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const h1 = btn.getAttribute('data-h1');
        const h2 = btn.getAttribute('data-h2');
        const route = await Ieum.Store.getOrComputeRoute(h1, h2);
        renderFamilyMap(container, { selectedHomeIds: [h1, h2], routeResult: route, focusedHomeId: h1 });
      });
    });
  }

  function renderTripMap(container, trips) {
    const KOREA_OUTLINE =
      'M 118 46 L 160 36 L 210 52 L 246 84 L 270 148 L 288 214 L 298 268 L 280 318 L 238 338 L 194 344 L 146 356 L 106 346 L 94 316 L 104 274 L 94 226 L 102 182 L 88 140 L 104 94 Z';
    const JEJU_OUTLINE = 'M 88 396 Q 110 384 134 396 Q 112 410 88 396 Z';

    const pins = (trips || [])
      .filter((t) => t.lat && t.lng)
      .map((t, i) => {
        const pt = projectKorea(t.lat, t.lng);
        return (
          '<g>' +
          '  <circle cx="' + pt.x + '" cy="' + pt.y + '" r="12" fill="#00754A" stroke="#ffffff" stroke-width="2.5"/>' +
          '  <text x="' + pt.x + '" y="' + (pt.y + 4) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">' + (i + 1) + '</text>' +
          '  <text x="' + pt.x + '" y="' + (pt.y + 24) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#1E3932">' + escapeHtml(t.place.split(' ').slice(0, 2).join(' ')) + '</text>' +
          '</g>'
        );
      })
      .join('');

    container.innerHTML =
      '<div class="rounded-xl bg-[#e6f0ec] p-3 flex justify-center">' +
      '  <svg viewBox="0 0 360 440" class="w-full max-w-[340px] h-auto">' +
      '    <path d="' + KOREA_OUTLINE + '" fill="#f9f7f3" stroke="#b8cfc5" stroke-width="2.5" stroke-linejoin="round"/>' +
      '    <path d="' + JEJU_OUTLINE + '" fill="#f9f7f3" stroke="#b8cfc5" stroke-width="2.5"/>' +
      pins +
      '  </svg>' +
      '</div>';
  }

  Ieum.Kakao = {
    shareStoryToKakao: shareStoryToKakao,
    renderFamilyMap: renderFamilyMap,
    renderTripMap: renderTripMap,
    formatDuration: formatDuration
  };
})(window);
