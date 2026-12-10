(function (global) {
  'use strict';

  const Ieum = (global.Ieum = global.Ieum || {});

  // 1900~2050 음력 데이터 테이블 (각 원소는 16진수 20비트: 윤달(0~3비트), 1~12월 대소(4~15비트), 윤달 대소(16비트))
  const LUNAR_INFO = [
    0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2, // 1900-1909
    0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977, // 1910-1919
    0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970, // 1920-1929
    0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950, // 1930-1939
    0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557, // 1940-1949
    0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0, // 1950-1959
    0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0, // 1960-1969
    0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6, // 1970-1979
    0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570, // 1980-1989
    0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x055c0, 0x0ab60, 0x096d5, 0x092e0, // 1990-1999
    0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5, // 2000-2009
    0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930, // 2010-2019
    0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530, // 2020-2029
    0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45, // 2030-2039
    0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0, // 2040-2049
    0x14b63 // 2050
  ];

  const MIN_YEAR = 1900;
  const MAX_YEAR = 2050;
  // Base UTC day number for 1900-01-31 (Lunar 1900-01-01)
  const BASE_UTC_DAYS = Math.floor(Date.UTC(1900, 0, 31) / 86400000);

  function leapMonth(y) {
    return LUNAR_INFO[y - MIN_YEAR] & 0xf;
  }

  function leapDays(y) {
    if (!leapMonth(y)) return 0;
    return (LUNAR_INFO[y - MIN_YEAR] & 0x10000) ? 30 : 29;
  }

  function monthDays(y, m) {
    return (LUNAR_INFO[y - MIN_YEAR] & (0x10000 >> m)) ? 30 : 29;
  }

  function lYearDays(y) {
    let sum = 348;
    const info = LUNAR_INFO[y - MIN_YEAR];
    for (let i = 0x8000; i > 0x8; i >>= 1) {
      sum += (info & i) ? 1 : 0;
    }
    return sum + leapDays(y);
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function toYMD(y, m, d) {
    return y + '-' + pad2(m) + '-' + pad2(d);
  }

  function parseYMD(str) {
    if (!str || typeof str !== 'string') return null;
    const m = str.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (!m) return null;
    return {
      year: parseInt(m[1], 10),
      month: parseInt(m[2], 10),
      day: parseInt(m[3], 10)
    };
  }

  function solarToLunar(y, m, d) {
    if (y < MIN_YEAR || y > MAX_YEAR) return null;
    const targetDays = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    let offset = targetDays - BASE_UTC_DAYS;
    if (offset < 0) return null;

    let lunarYear = MIN_YEAR;
    let temp = 0;
    while (lunarYear <= MAX_YEAR) {
      temp = lYearDays(lunarYear);
      if (offset < temp) break;
      offset -= temp;
      lunarYear++;
    }
    if (lunarYear > MAX_YEAR) return null;

    const leap = leapMonth(lunarYear);
    let isLeap = false;
    let lunarMonth = 1;

    while (lunarMonth <= 12) {
      if (leap > 0 && lunarMonth === leap + 1 && !isLeap) {
        --lunarMonth;
        isLeap = true;
        temp = leapDays(lunarYear);
      } else {
        temp = monthDays(lunarYear, lunarMonth);
      }

      if (offset < temp) break;
      offset -= temp;

      if (isLeap && lunarMonth === leap) {
        isLeap = false;
      }
      lunarMonth++;
    }

    const lunarDay = offset + 1;
    return {
      year: lunarYear,
      month: lunarMonth,
      day: lunarDay,
      isLeap: isLeap,
      formatted: toYMD(lunarYear, lunarMonth, lunarDay)
    };
  }

  function lunarToSolar(y, m, d, isLeap) {
    if (y < MIN_YEAR || y > MAX_YEAR) return null;
    if (m < 1 || m > 12 || d < 1 || d > 30) return null;

    let offset = 0;
    for (let yr = MIN_YEAR; yr < y; yr++) {
      offset += lYearDays(yr);
    }

    const leap = leapMonth(y);
    for (let mo = 1; mo < m; mo++) {
      offset += monthDays(y, mo);
      if (leap === mo) {
        offset += leapDays(y);
      }
    }

    if (isLeap && leap === m) {
      offset += monthDays(y, m);
    }

    const maxD = (isLeap && leap === m) ? leapDays(y) : monthDays(y, m);
    const clampedDay = Math.min(d, maxD);
    offset += clampedDay - 1;

    const utcMs = (BASE_UTC_DAYS + offset) * 86400000;
    const dt = new Date(utcMs);
    return {
      year: dt.getUTCFullYear(),
      month: dt.getUTCMonth() + 1,
      day: dt.getUTCDate(),
      formatted: toYMD(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())
    };
  }

  function formatKoreanDate(str, prefix) {
    const p = parseYMD(str);
    if (!p) return '';
    return (prefix ? prefix + ' ' : '') + p.year + '년 ' + p.month + '월 ' + p.day + '일';
  }

  function formatShortMD(str) {
    const p = parseYMD(str);
    if (!p) return '';
    return p.month + '월 ' + p.day + '일';
  }

  function dayDiff(fromDate, toDate) {
    const d1 = Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    const d2 = Date.UTC(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
    return Math.round((d2 - d1) / 86400000);
  }

  function getLunarSeries10Years(lunarMonth, lunarDay, isLeap, startYear) {
    const baseYear = startYear || new Date().getFullYear();
    const list = [];
    for (let i = 0; i < 10; i++) {
      const yr = baseYear + i;
      if (yr > MAX_YEAR) break;
      const leap = leapMonth(yr);
      const useLeap = Boolean(isLeap && leap === lunarMonth);
      const converted = lunarToSolar(yr, lunarMonth, lunarDay, useLeap);
      if (converted) {
        list.push({
          lunarYear: yr,
          solarDate: converted.formatted,
          label: yr + '년 → 양력 ' + converted.month + '월 ' + converted.day + '일'
        });
      }
    }
    return list;
  }

  function getUpcomingBirthday(person, todayInput) {
    if (!person) return null;
    const today = todayInput ? new Date(todayInput) : new Date();
    const todayYear = today.getFullYear();
    const pref = person.celebrateCalendar === 'lunar' ? 'lunar' : 'solar';

    let targetThisYear = null;
    let targetNextYear = null;
    let thisYearSolarForLunar = null;

    const lunarParsed = parseYMD(person.lunarBirth);
    const solarParsed = parseYMD(person.solarBirth);

    if (lunarParsed) {
      const conv = lunarToSolar(todayYear, lunarParsed.month, lunarParsed.day, Boolean(person.lunarIsLeap && leapMonth(todayYear) === lunarParsed.month));
      if (conv) {
        thisYearSolarForLunar = conv.formatted;
      }
    } else if (solarParsed) {
      const l = solarToLunar(solarParsed.year, solarParsed.month, solarParsed.day);
      if (l) {
        const conv = lunarToSolar(todayYear, l.month, l.day, false);
        if (conv) thisYearSolarForLunar = conv.formatted;
      }
    }

    if (pref === 'lunar' && lunarParsed) {
      const c1 = lunarToSolar(todayYear, lunarParsed.month, lunarParsed.day, false);
      const c2 = lunarToSolar(todayYear + 1, lunarParsed.month, lunarParsed.day, false);
      if (c1) targetThisYear = new Date(c1.year, c1.month - 1, c1.day);
      if (c2) targetNextYear = new Date(c2.year, c2.month - 1, c2.day);
    } else if (solarParsed) {
      targetThisYear = new Date(todayYear, solarParsed.month - 1, solarParsed.day);
      targetNextYear = new Date(todayYear + 1, solarParsed.month - 1, solarParsed.day);
    }

    if (!targetThisYear) return null;

    let nextOccur = targetThisYear;
    let dDay = dayDiff(today, targetThisYear);
    if (dDay < 0 && targetNextYear) {
      nextOccur = targetNextYear;
      dDay = dayDiff(today, targetNextYear);
    }

    return {
      date: toYMD(nextOccur.getFullYear(), nextOccur.getMonth() + 1, nextOccur.getDate()),
      month: nextOccur.getMonth() + 1,
      day: nextOccur.getDate(),
      dDay: dDay,
      thisYearSolarForLunar: thisYearSolarForLunar,
      celebrateCalendar: pref
    };
  }

  function getUpcomingDateForMonthDay(dateStr, calendarType, todayInput) {
    const today = todayInput ? new Date(todayInput) : new Date();
    const todayYear = today.getFullYear();
    const p = parseYMD(dateStr);
    if (!p) return null;

    let c1, c2;
    if (calendarType === 'lunar') {
      const s1 = lunarToSolar(todayYear, p.month, p.day, false);
      const s2 = lunarToSolar(todayYear + 1, p.month, p.day, false);
      if (s1) c1 = new Date(s1.year, s1.month - 1, s1.day);
      if (s2) c2 = new Date(s2.year, s2.month - 1, s2.day);
    } else {
      c1 = new Date(todayYear, p.month - 1, p.day);
      c2 = new Date(todayYear + 1, p.month - 1, p.day);
    }
    if (!c1) return null;
    let target = c1;
    let dDay = dayDiff(today, c1);
    if (dDay < 0 && c2) {
      target = c2;
      dDay = dayDiff(today, c2);
    }
    return {
      solarDate: toYMD(target.getFullYear(), target.getMonth() + 1, target.getDate()),
      dDay: dDay
    };
  }

  Ieum.Lunar = {
    solarToLunar: solarToLunar,
    lunarToSolar: lunarToSolar,
    parseYMD: parseYMD,
    toYMD: toYMD,
    formatKoreanDate: formatKoreanDate,
    formatShortMD: formatShortMD,
    dayDiff: dayDiff,
    getLunarSeries10Years: getLunarSeries10Years,
    getUpcomingBirthday: getUpcomingBirthday,
    getUpcomingDateForMonthDay: getUpcomingDateForMonthDay
  };
})(window);
