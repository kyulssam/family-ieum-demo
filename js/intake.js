(function (global) {
  'use strict';

  const Ieum = (global.Ieum = global.Ieum || {});

  const COLOR_CHIPS = [
    { name: '하늘색', hex: '#38bdf8' },
    { name: '초록색', hex: '#00754A' },
    { name: '연두색', hex: '#30a83c' },
    { name: '노란색', hex: '#fbbf24' },
    { name: '주황색', hex: '#fb923c' },
    { name: '빨간색', hex: '#ef4444' },
    { name: '분홍색', hex: '#f472b6' },
    { name: '보라색', hex: '#a855f7' },
    { name: '남색', hex: '#6366f1' },
    { name: '갈색', hex: '#92400e' },
    { name: '하얀색', hex: '#f8fafc' },
    { name: '검정색', hex: '#1e293b' }
  ];

  const state = {
    unlocked: false,
    pinError: '',
    mode: 'new', // 'new' | 'edit'
    selectedTargetId: '',
    submitted: false,
    photoDataUrl: ''
  };

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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

  function renderPinGate(root) {
    root.innerHTML =
      '<div class="adult-card p-7 max-w-md mx-auto mt-10 text-center">' +
      '  <span class="badge-pill badge-adult-mint mb-3">우리가족 이음 · 가족 정보 입력</span>' +
      '  <h1 class="text-2xl mb-1">가족 코드 4자리 입력</h1>' +
      '  <p class="text-sm text-[rgba(0,0,0,0.58)] mb-5">가족 단톡방에서 안내받은 4자리 코드를 입력하면 정보 입력 화면이 열립니다. (기본: 1234)</p>' +
      '  <form id="intakePinForm" class="space-y-3">' +
      '    <input type="password" inputmode="numeric" maxlength="4" id="intakePinInput" class="ieum-input text-center text-2xl tracking-[0.5em]" placeholder="••••" required>' +
      (state.pinError ? '<p class="text-xs font-bold text-[#ce1736]">' + esc(state.pinError) + '</p>' : '') +
      '    <button type="submit" class="pill-btn pill-btn-adult w-full">입력 화면 열기</button>' +
      '  </form>' +
      '  <div class="mt-5"><a href="index.html" class="text-xs text-[#006241] underline">← 메인 앱으로 돌아가기</a></div>' +
      '</div>';

    root.querySelector('#intakePinForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const pin = root.querySelector('#intakePinInput').value.trim();
      if (Ieum.Store.verifyPin(pin)) {
        state.unlocked = true;
        state.pinError = '';
        render(root);
      } else {
        state.pinError = '가족 코드가 맞지 않아요.';
        renderPinGate(root);
      }
    });
  }

  function renderDone(root) {
    root.innerHTML =
      '<div class="adult-card p-8 text-center space-y-4">' +
      '  <div class="text-4xl">✅</div>' +
      '  <h1 class="text-2xl">제출이 완료되었어요!</h1>' +
      '  <p class="text-sm text-[rgba(0,0,0,0.65)]">입력하신 정보는 <strong>승인 대기</strong> 상태로 저장되었고, 관리자가 챙기는 생일을 확인·승인하면 앱에 바로 반영됩니다.</p>' +
      '  <div class="flex flex-wrap justify-center gap-3 pt-2">' +
      '    <button type="button" id="btnAnother" class="pill-btn pill-btn-adult">다른 가족(자녀) 이어서 입력하기</button>' +
      '    <a href="index.html" class="pill-btn pill-btn-adult-outline">우리가족 이음 앱 열기</a>' +
      '  </div>' +
      '</div>';

    root.querySelector('#btnAnother').addEventListener('click', () => {
      state.submitted = false;
      state.selectedTargetId = '';
      state.photoDataUrl = '';
      render(root);
    });
  }

  function render(root) {
    if (!state.unlocked) {
      renderPinGate(root);
      return;
    }
    if (state.submitted) {
      renderDone(root);
      return;
    }

    const approved = Ieum.Store.getApprovedPeople();
    const editingPerson =
      state.mode === 'edit' && state.selectedTargetId
        ? approved.find((p) => p.id === state.selectedTargetId) || null
        : null;
    const editingHome = editingPerson && editingPerson.homeId ? Ieum.Store.getHomeById(editingPerson.homeId) : null;
    const editingProf = editingPerson ? Ieum.Store.getProfile(editingPerson.id) : {};

    const p = editingPerson || {
      name: '',
      gender: 'F',
      solarBirth: '',
      lunarBirth: '',
      celebrateCalendar: 'solar',
      fatherId: '',
      motherId: '',
      spouseId: '',
      email: '',
      phone: '',
      nickname: '',
      isMarried: false
    };

    const selectedColorHex = editingProf.favoriteColor || COLOR_CHIPS[0].hex;
    const selectedColorName = editingProf.favoriteColorName || COLOR_CHIPS[0].name;

    root.innerHTML =
      '<div class="space-y-4">' +
      '  <div class="flex items-center justify-between">' +
      '    <div>' +
      '      <span class="badge-pill badge-adult-mint mb-1">F7 가족 정보 입력 링크</span>' +
      '      <h1 class="text-2xl">우리 가족 정보 입력하기</h1>' +
      '    </div>' +
      '    <a href="index.html" class="text-xs text-[#006241] underline">앱으로 돌아가기</a>' +
      '  </div>' +
      '  <div class="adult-card p-4 flex flex-wrap gap-2 items-center justify-between">' +
      '    <div class="flex gap-2">' +
      '      <button type="button" id="btnModeNew" class="pill-btn text-xs px-4 py-2 ' + (state.mode === 'new' ? 'pill-btn-adult' : 'pill-btn-adult-outline') + '">신규 가족 / 자녀 등록</button>' +
      '      <button type="button" id="btnModeEdit" class="pill-btn text-xs px-4 py-2 ' + (state.mode === 'edit' ? 'pill-btn-adult' : 'pill-btn-adult-outline') + '">기존 가족 정보 수정 요청</button>' +
      '    </div>' +
      (state.mode === 'edit'
        ? '<select id="selEditTarget" class="ieum-select w-auto text-xs">' +
          '<option value="">수정할 가족을 고르세요</option>' +
          approved.map((x) => '<option value="' + x.id + '" ' + (state.selectedTargetId === x.id ? 'selected' : '') + '>' + esc(x.name) + '</option>').join('') +
          '</select>'
        : '') +
      '  </div>' +
      '  <form id="intakeForm" class="adult-card p-6 space-y-4">' +
      '    <h2 class="text-lg border-b border-[#edebe9] pb-2">필수 정보</h2>' +
      '    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
      '      <div><label class="text-xs font-semibold">이름 *</label><input name="name" class="ieum-input" value="' + esc(p.name) + '" required></div>' +
      '      <div><label class="text-xs font-semibold">성별 *</label><select name="gender" class="ieum-select"><option value="M" ' + (p.gender === 'M' ? 'selected' : '') + '>남성</option><option value="F" ' + (p.gender === 'F' ? 'selected' : '') + '>여성</option></select></div>' +
      '    </div>' +
      '    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' +
      '      <div><label class="text-xs font-semibold">양력 생일 *</label><input type="date" name="solarBirth" id="inSolar" class="ieum-input" value="' + esc(p.solarBirth) + '" required></div>' +
      '      <div><label class="text-xs font-semibold">음력 생일 (자동 변환)</label><input type="text" name="lunarBirth" id="inLunar" class="ieum-input" value="' + esc(p.lunarBirth) + '" placeholder="YYYY-MM-DD"></div>' +
      '      <div><label class="text-xs font-semibold">평소 챙기는 생일 *</label><select name="celebrateCalendar" class="ieum-select"><option value="solar" ' + (p.celebrateCalendar !== 'lunar' ? 'selected' : '') + '>양력으로 챙겨요</option><option value="lunar" ' + (p.celebrateCalendar === 'lunar' ? 'selected' : '') + '>음력으로 챙겨요</option></select></div>' +
      '    </div>' +
      '    <p class="text-[11px] text-[#00754A]">※ 양력이나 음력 중 한쪽만 입력해도 반대쪽 날짜가 자동으로 채워집니다.</p>' +
      '    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' +
      '      <div><label class="text-xs font-semibold">아버지 (기존 가족에서 고르기)</label><select name="fatherId" class="ieum-select"><option value="">선택 안 함 / 해당 없음</option>' +
      approved.filter((x) => x.gender === 'M').map((x) => '<option value="' + x.id + '" ' + (p.fatherId === x.id ? 'selected' : '') + '>' + esc(x.name) + '</option>').join('') +
      '</select></div>' +
      '      <div><label class="text-xs font-semibold">어머니 (기존 가족에서 고르기)</label><select name="motherId" class="ieum-select"><option value="">선택 안 함 / 해당 없음</option>' +
      approved.filter((x) => x.gender === 'F').map((x) => '<option value="' + x.id + '" ' + (p.motherId === x.id ? 'selected' : '') + '>' + esc(x.name) + '</option>').join('') +
      '</select></div>' +
      '      <div><label class="text-xs font-semibold">배우자 (기존 가족에서 고르기)</label><select name="spouseId" class="ieum-select"><option value="">미혼 / 선택 안 함</option>' +
      approved.map((x) => '<option value="' + x.id + '" ' + (p.spouseId === x.id ? 'selected' : '') + '>' + esc(x.name) + '</option>').join('') +
      '</select></div>' +
      '    </div>' +
      '    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
      '      <div><label class="text-xs font-semibold">사진 올리기</label><input type="file" id="inPhotoFile" accept="image/*" class="ieum-input"></div>' +
      '      <div><label class="text-xs font-semibold">우리 집 호칭 별칭 (선택)</label><input name="nickname" class="ieum-input" value="' + esc(p.nickname) + '" placeholder="예: 큰아빠, 포항 할머니"></div>' +
      '    </div>' +
      '    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
      '      <div><label class="text-xs font-semibold">주소 * (어린이 화면엔 도시만 표시)</label><input name="address" class="ieum-input" value="' + esc(editingHome ? editingHome.address : '') + '" placeholder="예: 경기도 성남시 분당구 ..." required></div>' +
      '      <div><label class="text-xs font-semibold">도시 이름 *</label><input name="city" class="ieum-input" value="' + esc(editingHome ? editingHome.city : '') + '" placeholder="예: 성남 / 서울 / 포항" required></div>' +
      '    </div>' +
      '    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
      '      <div><label class="text-xs font-semibold">이메일 * (어른용 로그인용)</label><input type="email" name="email" class="ieum-input" value="' + esc(p.email) + '" placeholder="name@gmail.com" required></div>' +
      '      <div><label class="text-xs font-semibold">연락처 * (어른용에만 공개)</label><input type="tel" name="phone" class="ieum-input" value="' + esc(p.phone) + '" placeholder="010-0000-0000" required></div>' +
      '    </div>' +
      '    <h2 class="text-lg border-b border-[#edebe9] pb-2 pt-3">더 알기 (선택 입력 · F9)</h2>' +
      '    <div>' +
      '      <label class="text-xs font-semibold block mb-1.5">좋아하는 색 (색 칩에서 고르기)</label>' +
      '      <input type="hidden" name="favoriteColor" id="inFavColorHex" value="' + esc(selectedColorHex) + '">' +
      '      <input type="hidden" name="favoriteColorName" id="inFavColorName" value="' + esc(selectedColorName) + '">' +
      '      <div class="flex flex-wrap gap-2">' +
      COLOR_CHIPS.map(
        (c) =>
          '<button type="button" class="w-8 h-8 rounded-full border-2 color-chip-btn ' +
          (c.name === selectedColorName ? 'border-[#006241] scale-110' : 'border-gray-300') +
          '" style="background:' + c.hex + '" title="' + c.name + '" data-hex="' + c.hex + '" data-cname="' + c.name + '"></button>'
      ).join('') +
      '        <span id="inFavColorLabel" class="text-xs self-center font-semibold text-[#006241] ml-1">' + esc(selectedColorName) + '</span>' +
      '      </div>' +
      '    </div>' +
      '    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
      '      <div><label class="text-xs font-semibold">좋아하는 음식</label><input name="favoriteFood" class="ieum-input" value="' + esc(editingProf.favoriteFood || '') + '" placeholder="예: 떡볶이, 삼겹살"></div>' +
      '      <div><label class="text-xs font-semibold">가고 싶은 여행지</label><input name="dreamTrip" class="ieum-input" value="' + esc(editingProf.dreamTrip || '') + '" placeholder="예: 제주도, 스위스"></div>' +
      '    </div>' +
      '    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
      '      <div><label class="text-xs font-semibold">취미</label><input name="hobby" class="ieum-input" value="' + esc(editingProf.hobby || '') + '" placeholder="예: 등산, 그림 그리기"></div>' +
      '      <div>' +
      '        <div class="flex items-center justify-between mb-1">' +
      '          <label class="text-xs font-semibold">MBTI <span class="text-[11px] font-normal text-gray-400">(재미로 보는 참고용)</span></label>' +
      '          <a href="https://www.16personalities.com/ko" target="_blank" rel="noopener noreferrer" class="text-[11px] text-[#00754A] underline font-semibold">간편 검사 해 보기 ↗</a>' +
      '        </div>' +
      '        <input name="mbti" maxlength="4" class="ieum-input uppercase" value="' + esc(editingProf.mbti || '') + '" placeholder="예: ENFJ (약 10분 소요)">' +
      '      </div>' +
      '    </div>' +
      '    <div><label class="text-xs font-semibold">관리자에게 남길 메모 (선택)</label><input name="submittedNote" class="ieum-input" placeholder="예: 둘째 아이 정보도 이어서 올릴게요"></div>' +
      '    <button type="submit" class="pill-btn pill-btn-adult w-full py-3 text-base">승인 대기 목록으로 제출하기</button>' +
      '  </form>' +
      '</div>';

    root.querySelector('#btnModeNew').addEventListener('click', () => {
      state.mode = 'new';
      state.selectedTargetId = '';
      render(root);
    });
    root.querySelector('#btnModeEdit').addEventListener('click', () => {
      state.mode = 'edit';
      render(root);
    });
    const editSel = root.querySelector('#selEditTarget');
    if (editSel) {
      editSel.addEventListener('change', (e) => {
        state.selectedTargetId = e.target.value;
        render(root);
      });
    }

    // Real-time Solar <-> Lunar auto conversion
    const solarEl = root.querySelector('#inSolar');
    const lunarEl = root.querySelector('#inLunar');
    solarEl.addEventListener('change', () => {
      const parsed = Ieum.Lunar.parseYMD(solarEl.value);
      if (parsed) {
        const l = Ieum.Lunar.solarToLunar(parsed.year, parsed.month, parsed.day);
        if (l) lunarEl.value = l.formatted;
      }
    });
    lunarEl.addEventListener('change', () => {
      const parsed = Ieum.Lunar.parseYMD(lunarEl.value);
      if (parsed) {
        const s = Ieum.Lunar.lunarToSolar(parsed.year, parsed.month, parsed.day, false);
        if (s) solarEl.value = s.formatted;
      }
    });

    // Color chips
    root.querySelectorAll('.color-chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        root.querySelectorAll('.color-chip-btn').forEach((b) => b.classList.remove('border-[#006241]', 'scale-110'));
        btn.classList.add('border-[#006241]', 'scale-110');
        root.querySelector('#inFavColorHex').value = btn.getAttribute('data-hex');
        root.querySelector('#inFavColorName').value = btn.getAttribute('data-cname');
        root.querySelector('#inFavColorLabel').textContent = btn.getAttribute('data-cname');
      });
    });

    // Photo preview -> DataURL
    root.querySelector('#inPhotoFile').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        state.photoDataUrl = reader.result || '';
        toast('사진이 준비되었어요!');
      };
      reader.readAsDataURL(file);
    });

    root.querySelector('#intakeForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await Ieum.Store.submitIntake({
        targetPersonId: state.mode === 'edit' ? state.selectedTargetId : '',
        name: fd.get('name').trim(),
        gender: fd.get('gender'),
        solarBirth: fd.get('solarBirth'),
        lunarBirth: fd.get('lunarBirth').trim(),
        celebrateCalendar: fd.get('celebrateCalendar'),
        fatherId: fd.get('fatherId'),
        motherId: fd.get('motherId'),
        spouseId: fd.get('spouseId'),
        isMarried: Boolean(fd.get('spouseId')),
        photoUrl: state.photoDataUrl || (editingPerson ? editingPerson.photoUrl : ''),
        nickname: fd.get('nickname').trim(),
        address: fd.get('address').trim(),
        city: fd.get('city').trim(),
        email: fd.get('email').trim(),
        phone: fd.get('phone').trim(),
        submittedNote: fd.get('submittedNote').trim(),
        profile: {
          favoriteColor: fd.get('favoriteColor'),
          favoriteColorName: fd.get('favoriteColorName'),
          favoriteFood: fd.get('favoriteFood').trim(),
          dreamTrip: fd.get('dreamTrip').trim(),
          hobby: fd.get('hobby').trim(),
          mbti: fd.get('mbti').trim().toUpperCase()
        }
      });
      state.submitted = true;
      render(root);
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await Ieum.Store.loadAll();
    const root = document.getElementById('intakeRoot');
    if (root) render(root);
  });
})(window);
