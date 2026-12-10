/**
 * 우리가족 이음 — Google Apps Script 메인 웹앱 (doGet / doPost JSON API)
 * Script Properties에 아래 키를 설정할 수 있습니다:
 * - KAKAO_REST_KEY: 카카오모빌리티 자동차 길찾기 REST API 키
 * - FAMILY_DRIVE_FOLDER_ID: 가족 사진 저장용 구글 드라이브 폴더 ID
 * - ADMIN_EMAIL: F7 신규 입력 알림 받을 관리자 이메일
 */
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || 'getAll';
  if (action === 'getAll') {
    return jsonOut_(readAllData_());
  }
  return jsonOut_({ ok: true, service: 'family-ieum' });
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    var action = body.action;
    var payload = body.payload || {};

    switch (action) {
      case 'submitIntake':
        return jsonOut_(handleSubmitIntake_(payload));
      case 'approvePerson':
        return jsonOut_(handleApprovePerson_(payload));
      case 'rejectPerson':
        return jsonOut_(deleteRowById_('People', 'id', payload.id));
      case 'savePerson':
        return jsonOut_(handleSavePerson_(payload));
      case 'deletePerson':
        return jsonOut_(deleteRowById_('People', 'id', payload.id));
      case 'saveAnniversary':
        return jsonOut_(handleSaveAnniversary_(payload));
      case 'deleteAnniversary':
        return jsonOut_(handleDeleteAnniversary_(payload));
      case 'saveEvent':
        return jsonOut_(upsertJsonRow_('FamilyEvents', 'id', payload, ['personIds']));
      case 'deleteEvent':
        return jsonOut_(deleteRowById_('FamilyEvents', 'id', payload.id));
      case 'saveTrip':
        return jsonOut_(upsertJsonRow_('Trips', 'id', payload, ['personIds']));
      case 'deleteTrip':
        return jsonOut_(deleteRowById_('Trips', 'id', payload.id));
      case 'saveStory':
        return jsonOut_(upsertJsonRow_('Stories', 'id', payload, ['personIds', 'hearts', 'comments']));
      case 'deleteStory':
        return jsonOut_(deleteRowById_('Stories', 'id', payload.id));
      case 'getDirections':
        return jsonOut_(handleGetDirections_(payload));
      case 'uploadPhoto':
        return jsonOut_(handleUploadPhoto_(payload));
      case 'updateSettings':
        return jsonOut_(handleUpdateSettings_(payload));
      case 'saveUser':
        return jsonOut_(upsertJsonRow_('Users', 'email', payload, []));
      case 'removeUser':
        return jsonOut_(deleteRowById_('Users', 'email', payload.email));
      case 'saveTitleRow':
        return jsonOut_(upsertJsonRow_('Titles', 'id', payload, []));
      case 'saveAgeNameRow':
        return jsonOut_(upsertJsonRow_('AgeNames', 'id', payload, []));
      default:
        return jsonOut_({ error: 'Unknown action: ' + action });
    }
  } catch (err) {
    return jsonOut_({ error: String(err) });
  }
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function sheetToObjects_(tabName, jsonFields) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var list = [];
  for (var r = 1; r < values.length; r++) {
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      var key = headers[c];
      var val = values[r][c];
      if (jsonFields && jsonFields.indexOf(key) >= 0 && typeof val === 'string' && val) {
        try { val = JSON.parse(val); } catch (e) {}
      }
      obj[key] = val;
    }
    list.push(obj);
  }
  return list;
}

function readAllData_() {
  var settingsRows = sheetToObjects_('Settings');
  var settings = {};
  settingsRows.forEach(function (r) { settings[r.key] = r.value; });
  if (settings.pinVersion) settings.pinVersion = Number(settings.pinVersion);

  var profilesRows = sheetToObjects_('Profiles');
  var profiles = {};
  profilesRows.forEach(function (p) { profiles[p.personId] = p; });

  return {
    settings: settings,
    people: sheetToObjects_('People'),
    profiles: profiles,
    homes: sheetToObjects_('Homes'),
    routes: sheetToObjects_('Routes'),
    titles: sheetToObjects_('Titles'),
    ageNames: sheetToObjects_('AgeNames'),
    zodiac: sheetToObjects_('Zodiac'),
    anniversaries: sheetToObjects_('Anniversaries', ['personIds', 'notifyDays']),
    familyEvents: sheetToObjects_('FamilyEvents', ['personIds']),
    trips: sheetToObjects_('Trips', ['personIds']),
    stories: sheetToObjects_('Stories', ['personIds', 'hearts', 'comments']),
    users: sheetToObjects_('Users')
  };
}

function upsertJsonRow_(tabName, idKey, data, jsonFields) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tabName);
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var idCol = headers.indexOf(idKey) + 1;
  var rows = sheet.getDataRange().getValues();
  var targetRow = -1;
  for (var r = 1; r < rows.length; r++) {
    if (String(rows[r][idCol - 1]) === String(data[idKey])) {
      targetRow = r + 1;
      break;
    }
  }
  var rowValues = headers.map(function (h) {
    var v = data[h];
    if (jsonFields && jsonFields.indexOf(h) >= 0 && v !== undefined) {
      return JSON.stringify(v);
    }
    return v === undefined ? '' : v;
  });
  if (targetRow > 0) {
    sheet.getRange(targetRow, 1, 1, headers.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }
  return { ok: true, id: data[idKey] };
}

function deleteRowById_(tabName, idKey, idValue) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tabName);
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var idCol = headers.indexOf(idKey);
  var rows = sheet.getDataRange().getValues();
  for (var r = rows.length - 1; r >= 1; r--) {
    if (String(rows[r][idCol]) === String(idValue)) {
      sheet.deleteRow(r + 1);
    }
  }
  return { ok: true };
}

function handleSavePerson_(payload) {
  if (payload.person) upsertJsonRow_('People', 'id', payload.person, []);
  if (payload.profile && payload.person && payload.person.id) {
    var prof = Object.assign({ personId: payload.person.id }, payload.profile);
    upsertJsonRow_('Profiles', 'personId', prof, []);
  }
  return { ok: true };
}

function handleApprovePerson_(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('People');
  var rows = sheet.getDataRange().getValues();
  var headers = rows[0];
  var idCol = headers.indexOf('id');
  var statusCol = headers.indexOf('status');
  var calCol = headers.indexOf('celebrateCalendar');
  for (var r = 1; r < rows.length; r++) {
    if (String(rows[r][idCol]) === String(payload.id)) {
      sheet.getRange(r + 1, statusCol + 1).setValue('approved');
      if (payload.celebrateCalendar) {
        sheet.getRange(r + 1, calCol + 1).setValue(payload.celebrateCalendar);
      }
      break;
    }
  }
  return { ok: true };
}

function handleUpdateSettings_(settings) {
  Object.keys(settings).forEach(function (k) {
    upsertJsonRow_('Settings', 'key', { key: k, value: String(settings[k]) }, []);
  });
  return { ok: true };
}

function getOrCreateFamilyCalendar_() {
  var calName = '우리가족 기념일';
  var cals = CalendarApp.getCalendarsByName(calName);
  if (cals && cals.length > 0) return cals[0];
  return CalendarApp.createCalendar(calName, { summary: '우리가족 이음 공유 기념일 캘린더' });
}

function handleSaveAnniversary_(ann) {
  var cal = getOrCreateFamilyCalendar_();
  var parts = String(ann.date || '').split('-');
  if (parts.length !== 3) return { error: 'Invalid date' };
  var y = parseInt(parts[0], 10);
  var m = parseInt(parts[1], 10);
  var d = parseInt(parts[2], 10);

  if (ann.calendarEventId) {
    handleDeleteAnniversary_(ann);
  }

  var notifyDays = ann.notifyDays || [7, 1, 0];
  var eventIds = [];

  if (ann.calendarType === 'lunar') {
    var dates = getLunarSeries10YearsGas(m, d, new Date().getFullYear());
    dates.forEach(function (dt) {
      var ev = cal.createAllDayEvent(ann.title + ' (음력)', dt);
      notifyDays.forEach(function (daysBefore) {
        ev.addPopupReminder(daysBefore * 24 * 60 + 9 * 60);
      });
      eventIds.push(ev.getId());
    });
  } else {
    var start = new Date(new Date().getFullYear(), m - 1, d);
    var rec = CalendarApp.newRecurrence().addYearlyRule();
    var series = cal.createAllDayEventSeries(ann.title, start, rec);
    eventIds.push(series.getId());
  }

  ann.calendarEventId = eventIds.join(',');
  upsertJsonRow_('Anniversaries', 'id', ann, ['personIds', 'notifyDays']);
  return { ok: true, calendarEventId: ann.calendarEventId };
}

function handleDeleteAnniversary_(ann) {
  var cal = getOrCreateFamilyCalendar_();
  var ids = String(ann.calendarEventId || '').split(',').filter(Boolean);
  ids.forEach(function (eid) {
    try {
      var ev = cal.getEventById(eid);
      if (ev) ev.deleteEvent();
      var series = cal.getEventSeriesById(eid);
      if (series) series.deleteEventSeries();
    } catch (e) {}
  });
  return deleteRowById_('Anniversaries', 'id', ann.id);
}

function handleUploadPhoto_(payload) {
  var props = PropertiesService.getScriptProperties();
  var folderId = props.getProperty('FAMILY_DRIVE_FOLDER_ID');
  var folder = folderId ? DriveApp.getFolderById(folderId) : DriveApp.getRootFolder();
  var bytes = Utilities.base64Decode(payload.base64);
  var blob = Utilities.newBlob(bytes, payload.mimeType || 'image/jpeg', payload.fileName || 'family-photo.jpg');
  var file = folder.createFile(blob);
  return { ok: true, url: 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w800' };
}

function handleGetDirections_(payload) {
  var fromHome = payload.fromHome;
  var toHome = payload.toHome;
  var restKey = PropertiesService.getScriptProperties().getProperty('KAKAO_REST_KEY');
  if (!restKey || !fromHome || !toHome) {
    return { error: 'Kakao REST key or home coordinates missing' };
  }
  var url =
    'https://apis-navi.kakaomobility.com/v1/directions?origin=' +
    fromHome.lng + ',' + fromHome.lat +
    '&destination=' +
    toHome.lng + ',' + toHome.lat;

  var resp = UrlFetchApp.fetch(url, {
    headers: { Authorization: 'KakaoAK ' + restKey },
    muteHttpExceptions: true
  });
  var json = JSON.parse(resp.getContentText());
  var summary = json.routes && json.routes[0] && json.routes[0].summary;
  if (!summary) return { error: 'No route found' };

  var row = {
    fromHomeId: fromHome.homeId,
    toHomeId: toHome.homeId,
    distanceKm: Math.round(summary.distance / 1000),
    durationMin: Math.round(summary.duration / 60),
    checkedDate: Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd')
  };
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Routes').appendRow([
    row.fromHomeId, row.toHomeId, row.distanceKm, row.durationMin, row.checkedDate
  ]);
  return row;
}
