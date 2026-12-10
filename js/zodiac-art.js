(function (global) {
  'use strict';

  const Ieum = (global.Ieum = global.Ieum || {});

  // 12지 맞춤 일러스트 SVG (따뜻한 가족 앱 톤)
  const ZODIAC_SVGS = {
    쥐: '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#eef4ff"/><circle cx="28" cy="34" r="13" fill="#b7c6e6"/><circle cx="68" cy="34" r="13" fill="#b7c6e6"/><circle cx="28" cy="34" r="7" fill="#f7c8d0"/><circle cx="68" cy="34" r="7" fill="#f7c8d0"/><ellipse cx="48" cy="54" rx="22" ry="18" fill="#c7d4ef"/><circle cx="40" cy="50" r="3" fill="#1e293b"/><circle cx="56" cy="50" r="3" fill="#1e293b"/><ellipse cx="48" cy="57" rx="4" ry="3" fill="#f472b6"/><path d="M26 57h10M27 61h9M60 57h10M60 61h9" stroke="#64748b" stroke-width="2" stroke-linecap="round"/></svg>',
    소: '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#fef5e7"/><path d="M24 36c-6-10 0-18 8-14M72 36c6-10 0-18-8-14" stroke="#d4a373" stroke-width="6" stroke-linecap="round"/><ellipse cx="48" cy="50" rx="22" ry="20" fill="#8d6e63"/><ellipse cx="48" cy="60" rx="16" ry="11" fill="#f8d7c4"/><circle cx="40" cy="44" r="3" fill="#1e293b"/><circle cx="56" cy="44" r="3" fill="#1e293b"/><circle cx="42" cy="60" r="2.5" fill="#7f4f24"/><circle cx="54" cy="60" r="2.5" fill="#7f4f24"/></svg>',
    호랑이: '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#fff3e0"/><circle cx="28" cy="30" r="9" fill="#f59e0b"/><circle cx="68" cy="30" r="9" fill="#f59e0b"/><circle cx="48" cy="52" r="23" fill="#fb923c"/><path d="M48 31v9M41 34l3 6M55 34l-3 6M28 50h8M60 50h8" stroke="#7c2d12" stroke-width="3" stroke-linecap="round"/><ellipse cx="48" cy="59" rx="12" ry="9" fill="#fff7ed"/><circle cx="40" cy="48" r="3" fill="#1e293b"/><circle cx="56" cy="48" r="3" fill="#1e293b"/><polygon points="48,55 44,60 52,60" fill="#ea580c"/></svg>',
    토끼: '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#fdf2f8"/><ellipse cx="37" cy="30" rx="7" ry="18" fill="#ffffff" stroke="#f9a8d4" stroke-width="2"/><ellipse cx="59" cy="30" rx="7" ry="18" fill="#ffffff" stroke="#f9a8d4" stroke-width="2"/><ellipse cx="37" cy="30" rx="3.5" ry="12" fill="#fbcfe8"/><ellipse cx="59" cy="30" rx="3.5" ry="12" fill="#fbcfe8"/><circle cx="48" cy="56" r="20" fill="#ffffff" stroke="#f9a8d4" stroke-width="2"/><circle cx="41" cy="53" r="3" fill="#1e293b"/><circle cx="55" cy="53" r="3" fill="#1e293b"/><ellipse cx="48" cy="59" rx="3.5" ry="2.5" fill="#ec4899"/><circle cx="35" cy="60" r="4" fill="#fbcfe8"/><circle cx="61" cy="60" r="4" fill="#fbcfe8"/></svg>',
    용: '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#e6f7ef"/><path d="M32 32l-6-12 12 6M64 32l6-12-12 6" stroke="#cba258" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="52" r="21" fill="#10b981"/><ellipse cx="48" cy="61" rx="15" ry="10" fill="#a7f3d0"/><circle cx="40" cy="47" r="3" fill="#1e293b"/><circle cx="56" cy="47" r="3" fill="#1e293b"/><circle cx="43" cy="60" r="2" fill="#047857"/><circle cx="53" cy="60" r="2" fill="#047857"/></svg>',
    뱀: '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#ecfdf5"/><path d="M30 68c0-10 36-10 36-20 0-8-18-10-18-20" stroke="#34d399" stroke-width="14" stroke-linecap="round"/><circle cx="48" cy="33" r="13" fill="#059669"/><circle cx="43" cy="31" r="2.5" fill="#fff"/><circle cx="53" cy="31" r="2.5" fill="#fff"/><path d="M48 45v6l-3 3M48 51l3 3" stroke="#ef4444" stroke-width="2" stroke-linecap="round"/></svg>',
    말: '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#fff7ed"/><path d="M34 26l6 10M62 26l-6 10" stroke="#92400e" stroke-width="6" stroke-linecap="round"/><ellipse cx="48" cy="51" rx="18" ry="23" fill="#b45309"/><path d="M44 26c6 0 10 8 8 16" stroke="#451a03" stroke-width="6" stroke-linecap="round"/><ellipse cx="48" cy="62" rx="12" ry="9" fill="#fde68a"/><circle cx="40" cy="46" r="3" fill="#1e293b"/><circle cx="56" cy="46" r="3" fill="#1e293b"/><circle cx="44" cy="62" r="2" fill="#78350f"/><circle cx="52" cy="62" r="2" fill="#78350f"/></svg>',
    양: '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#f5f3ff"/><circle cx="36" cy="36" r="12" fill="#ffffff"/><circle cx="48" cy="31" r="13" fill="#ffffff"/><circle cx="60" cy="36" r="12" fill="#ffffff"/><circle cx="30" cy="48" r="11" fill="#ffffff"/><circle cx="66" cy="48" r="11" fill="#ffffff"/><ellipse cx="48" cy="56" rx="16" ry="15" fill="#fde6d8"/><circle cx="42" cy="54" r="2.8" fill="#1e293b"/><circle cx="54" cy="54" r="2.8" fill="#1e293b"/><path d="M44 61q4 4 8 0" stroke="#9d7b6b" stroke-width="2.5" stroke-linecap="round"/></svg>',
    원숭이: '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#fefce8"/><circle cx="24" cy="50" r="10" fill="#a16207"/><circle cx="72" cy="50" r="10" fill="#a16207"/><circle cx="24" cy="50" r="5.5" fill="#fed7aa"/><circle cx="72" cy="50" r="5.5" fill="#fed7aa"/><circle cx="48" cy="52" r="22" fill="#a16207"/><ellipse cx="48" cy="57" rx="16" ry="13" fill="#fed7aa"/><circle cx="41" cy="49" r="3" fill="#1e293b"/><circle cx="55" cy="49" r="3" fill="#1e293b"/><path d="M42 60q6 5 12 0" stroke="#7c2d12" stroke-width="2.5" stroke-linecap="round"/></svg>',
    닭: '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#fef2f2"/><path d="M42 26c2-7 8-7 10 0 4-5 9-3 8 4H38c-1-5 2-7 4-4z" fill="#ef4444"/><circle cx="48" cy="52" r="20" fill="#ffffff" stroke="#e5e7eb" stroke-width="2"/><circle cx="41" cy="49" r="2.8" fill="#1e293b"/><circle cx="55" cy="49" r="2.8" fill="#1e293b"/><polygon points="48,54 43,60 53,60" fill="#f59e0b"/><ellipse cx="48" cy="65" rx="4" ry="5" fill="#ef4444"/></svg>',
    개: '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#f0fdfa"/><ellipse cx="26" cy="49" rx="8" ry="16" fill="#9a6b43"/><ellipse cx="70" cy="49" rx="8" ry="16" fill="#9a6b43"/><circle cx="48" cy="52" r="21" fill="#d9a066"/><ellipse cx="48" cy="59" rx="12" ry="9" fill="#fef3c7"/><circle cx="40" cy="48" r="3" fill="#1e293b"/><circle cx="56" cy="48" r="3" fill="#1e293b"/><ellipse cx="48" cy="56" rx="4.5" ry="3.5" fill="#1e293b"/><path d="M44 63q4 4 8 0" stroke="#78350f" stroke-width="2.2" stroke-linecap="round"/></svg>',
    돼지: '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#fff1f2"/><polygon points="27,36 33,22 41,32" fill="#f9a8d4"/><polygon points="69,36 63,22 55,32" fill="#f9a8d4"/><circle cx="48" cy="54" r="22" fill="#fbcfe8"/><ellipse cx="48" cy="59" rx="10" ry="7" fill="#f472b6"/><circle cx="44" cy="59" r="2" fill="#831843"/><circle cx="52" cy="59" r="2" fill="#831843"/><circle cx="38" cy="49" r="3" fill="#1e293b"/><circle cx="58" cy="49" r="3" fill="#1e293b"/></svg>'
  };

  function getZodiacSvg(animal) {
    return ZODIAC_SVGS[animal] || ZODIAC_SVGS['말'];
  }

  const AVATAR_BG = ['#d4e9e2', '#defde4', '#fde68a', '#e0e7ff', '#fce7f3', '#ffedd5', '#e0f2fe', '#f3e8ff'];

  function getAvatarSvgDataUrl(person) {
    const name = (person && person.name) ? String(person.name).trim() : '가족';
    const shortName = name.length >= 2 ? name.slice(-2) : name;
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = (hash * 31 + name.charCodeAt(i)) & 0xffff;
    }
    const bg = AVATAR_BG[hash % AVATAR_BG.length];
    const fg = person && person.gender === 'F' ? '#006241' : '#1E3932';
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
      '<rect width="120" height="120" rx="60" fill="' + bg + '"/>' +
      '<circle cx="60" cy="46" r="20" fill="#ffffff" opacity="0.82"/>' +
      '<path d="M26 104c4-20 18-30 34-30s30 10 34 30" fill="#ffffff" opacity="0.82"/>' +
      '<text x="60" y="69" text-anchor="middle" font-size="24" font-weight="700" fill="' + fg + '" font-family="sans-serif">' +
      shortName.replace(/[<>&"]/g, '') +
      '</text></svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }

  function getPersonPhotoUrl(person) {
    if (person && person.photoUrl && person.photoUrl.trim()) {
      return person.photoUrl.trim();
    }
    return getAvatarSvgDataUrl(person);
  }

  Ieum.Art = {
    getZodiacSvg: getZodiacSvg,
    getAvatarSvgDataUrl: getAvatarSvgDataUrl,
    getPersonPhotoUrl: getPersonPhotoUrl
  };
})(window);
