(function (global) {
  'use strict';

  const Ieum = (global.Ieum = global.Ieum || {});

  function getLunarBirthYear(person) {
    if (!person) return null;
    if (person.lunarBirth) {
      const p = Ieum.Lunar.parseYMD(person.lunarBirth);
      if (p) return p.year;
    }
    if (person.solarBirth) {
      const p = Ieum.Lunar.parseYMD(person.solarBirth);
      if (p) {
        const l = Ieum.Lunar.solarToLunar(p.year, p.month, p.day);
        if (l) return l.year;
        return p.year;
      }
    }
    return null;
  }

  function getZodiacByYear(lunarYear, zodiacList) {
    if (!lunarYear || !zodiacList || !zodiacList.length) return null;
    const idx = ((lunarYear - 4) % 12 + 12) % 12; // 0=쥐, 1=소 ... 11=돼지
    return zodiacList.find((z) => Number(z.order) === idx + 1) || zodiacList[idx] || null;
  }

  function getPersonZodiac(person, zodiacList) {
    const lYear = getLunarBirthYear(person);
    if (!lYear) return null;
    return getZodiacByYear(lYear, zodiacList);
  }

  function getYearZodiac(year, zodiacList) {
    return getZodiacByYear(year, zodiacList);
  }

  function getZodiacRelationBadge(me, target, zodiacList) {
    if (!me || !target || me.id === target.id) return null;
    const myY = getLunarBirthYear(me);
    const targetY = getLunarBirthYear(target);
    if (!myY || !targetY) return null;
    const myZ = getZodiacByYear(myY, zodiacList);
    const targetZ = getZodiacByYear(targetY, zodiacList);
    if (!myZ || !targetZ) return null;
    if (myZ.animal === targetZ.animal) {
      const diff = Math.abs(myY - targetY);
      if (diff >= 12 && diff % 12 === 0) {
        return '띠동갑이에요';
      }
      return '나랑 같은 띠!';
    }
    return null;
  }

  function getEffectiveAgeForAgeNames(person, settings, todayInput) {
    if (!person || person.isDeceased) return null;
    const mode = (settings && settings.ageNameMode) || 'korean';
    if (mode === 'full') {
      return Ieum.Kinship.computeFullAge(person, todayInput);
    }
    return Ieum.Kinship.computeKoreanAge(person, todayInput);
  }

  function getPersonAgeNameStatus(person, ageNamesList, settings, todayInput) {
    if (!person || person.isDeceased || !ageNamesList || !ageNamesList.length) return null;
    const age = getEffectiveAgeForAgeNames(person, settings, todayInput);
    if (age === null) return null;

    // Exact match this year
    const exact = ageNamesList.find((a) => Number(a.age) === age);
    if (exact) {
      return {
        ageName: exact,
        yearsUntil: 0,
        badge: '올해 ' + exact.name + '이에요'
      };
    }

    // Upcoming within 1~3 years (prefer major milestones like 환갑/칠순/팔순/구순/이순/불혹)
    for (let delta = 1; delta <= 3; delta++) {
      const match = ageNamesList.find((a) => Number(a.age) === age + delta);
      if (match) {
        return {
          ageName: match,
          yearsUntil: delta,
          badge: delta + '년 뒤 ' + match.name + '이에요'
        };
      }
    }

    return null;
  }

  function getMilestoneSuggestions(people, ageNamesList, settings, todayInput) {
    const today = todayInput ? new Date(todayInput) : new Date();
    const list = [];
    (people || []).forEach((person) => {
      if (person.isDeceased || person.status !== 'approved') return;
      const status = getPersonAgeNameStatus(person, ageNamesList, settings, today);
      if (!status || status.yearsUntil !== 0) return;
      const bday = Ieum.Lunar.getUpcomingBirthday(person, today);
      if (!bday) return;
      if (bday.dDay >= 0 && bday.dDay <= 31) {
        list.push({
          person: person,
          ageName: status.ageName,
          birthday: bday,
          suggestionText: person.name + '님 올해 ' + status.ageName.name + ' 생일이 ' + (bday.dDay === 0 ? '오늘' : bday.dDay + '일 뒤') + '예요'
        });
      }
    });
    return list;
  }

  Ieum.AgeZodiac = {
    getLunarBirthYear: getLunarBirthYear,
    getPersonZodiac: getPersonZodiac,
    getYearZodiac: getYearZodiac,
    getZodiacRelationBadge: getZodiacRelationBadge,
    getEffectiveAgeForAgeNames: getEffectiveAgeForAgeNames,
    getPersonAgeNameStatus: getPersonAgeNameStatus,
    getMilestoneSuggestions: getMilestoneSuggestions
  };
})(window);
