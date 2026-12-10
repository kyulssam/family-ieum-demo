/**
 * 우리가족 이음 — 구글 시트 초기 세팅 및 매월 1일 자동 백업 스크립트
 */
function setupFamilyIeumSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var schema = {
    People: [
      'id', 'name', 'gender', 'solarBirth', 'lunarBirth', 'celebrateCalendar',
      'fatherId', 'motherId', 'spouseId', 'homeId', 'isMarried', 'photoUrl',
      'nickname', 'email', 'phone', 'isDeceased', 'status', 'submittedAt', 'submittedNote'
    ],
    Profiles: ['personId', 'favoriteColor', 'favoriteColorName', 'favoriteFood', 'dreamTrip', 'hobby', 'mbti'],
    Homes: ['homeId', 'label', 'address', 'city', 'lat', 'lng'],
    Routes: ['fromHomeId', 'toHomeId', 'distanceKm', 'durationMin', 'checkedDate'],
    Titles: ['id', 'path', 'condition', 'callTitle', 'relationDesc'],
    AgeNames: ['id', 'name', 'age', 'desc'],
    Zodiac: ['order', 'branch', 'animal', 'desc', 'recentYear'],
    Anniversaries: ['id', 'title', 'personIds', 'type', 'date', 'calendarType', 'notifyDays', 'calendarEventId'],
    FamilyEvents: ['id', 'date', 'type', 'title', 'personIds', 'place', 'photoUrl', 'memo'],
    Trips: ['id', 'startDate', 'endDate', 'place', 'lat', 'lng', 'personIds', 'photoUrl', 'note'],
    Stories: ['id', 'authorId', 'authorName', 'createdAt', 'title', 'body', 'photoUrl', 'personIds', 'kakaoShared', 'hearts', 'comments'],
    Users: ['email', 'personId', 'role', 'name'],
    Settings: ['key', 'value']
  };

  Object.keys(schema).forEach(function (tabName) {
    var sheet = ss.getSheetByName(tabName);
    if (!sheet) {
      sheet = ss.insertSheet(tabName);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(schema[tabName]);
      sheet.getRange(1, 1, 1, schema[tabName].length)
        .setFontWeight('bold')
        .setBackground('#d4e9e2');
      sheet.setFrozenRows(1);
    }
  });

  seedInitialTables_(ss);
  installMonthlyBackupTrigger();
}

function seedInitialTables_(ss) {
  var titlesSheet = ss.getSheetByName('Titles');
  if (titlesSheet.getLastRow() <= 1) {
    var titleRows = [
      ['t1', 'F', '—', '아빠', '아버지'],
      ['t2', 'M', '—', '엄마', '어머니'],
      ['t3', 'B', 'myGender=M&olderThanMe', '형', '나보다 위인 남자 형제'],
      ['t4', 'B', 'myGender=F&olderThanMe', '오빠', '나보다 위인 남자 형제'],
      ['t5', 'B', 'youngerThanMe', '남동생', '나보다 아래인 남자 동생'],
      ['t6', 'Z', 'myGender=M&olderThanMe', '누나', '나보다 위인 여자 형제'],
      ['t7', 'Z', 'myGender=F&olderThanMe', '언니', '나보다 위인 여자 형제'],
      ['t8', 'Z', 'youngerThanMe', '여동생', '나보다 아래인 여자 동생'],
      ['t9', 'F.F', '—', '할아버지', '아빠의 아버지'],
      ['t10', 'F.M', '—', '할머니', '아빠의 어머니'],
      ['t11', 'M.F', '—', '외할아버지', '엄마의 아버지'],
      ['t12', 'M.M', '—', '외할머니', '엄마의 어머니'],
      ['t13', 'F.B', 'olderThanParent', '큰아버지', '아빠의 형'],
      ['t14', 'F.B', 'youngerThanParent&unmarried', '삼촌', '아빠의 동생'],
      ['t15', 'F.B', 'youngerThanParent&married', '작은아버지', '아빠의 남동생'],
      ['t16', 'F.B.S', 'olderThanParent', '큰어머니', '큰아버지의 아내'],
      ['t17', 'F.B.S', 'youngerThanParent', '작은어머니', '작은아버지의 아내'],
      ['t18', 'F.Z', '—', '고모', '아빠의 자매'],
      ['t19', 'F.Z.S', '—', '고모부', '고모의 남편'],
      ['t20', 'M.B', '—', '외삼촌', '엄마의 남자 형제'],
      ['t21', 'M.B.S', '—', '외숙모', '외삼촌의 아내'],
      ['t22', 'M.Z', '—', '이모', '엄마의 여자 형제'],
      ['t23', 'M.Z.S', '—', '이모부', '이모의 남편']
    ];
    titlesSheet.getRange(2, 1, titleRows.length, 5).setValues(titleRows);
  }

  var ageSheet = ss.getSheetByName('AgeNames');
  if (ageSheet.getLastRow() <= 1) {
    var ageRows = [
      ['an1', '지학', 15, '공부를 열심히 하기로 마음먹는 나이'],
      ['an2', '약관', 20, '어른이 되었다고 머리에 갓을 쓰던 나이'],
      ['an3', '이립', 30, '내 생각을 단단하게 세우는 나이'],
      ['an4', '불혹', 40, '웬만한 일에는 흔들리지 않는 나이'],
      ['an5', '지천명', 50, '내가 해야 할 일을 알게 되는 나이'],
      ['an6', '이순', 60, '다른 사람 말을 너그럽게 들어 주는 나이'],
      ['an7', '환갑(회갑)', 61, '태어난 해의 띠가 60년 만에 다시 돌아온 생일 (만 60세)'],
      ['an8', '진갑', 62, '환갑을 지나 한 해 더 나아간 생일'],
      ['an9', '고희·칠순', 70, '옛날에는 드물 만큼 오래 산 나이'],
      ['an10', '희수', 77, "기쁠 '희(喜)' 자를 흘려 쓰면 七十七처럼 보여서"],
      ['an11', '산수·팔순', 80, "우산 '산(傘)' 자 안에 八十이 숨어 있어서"],
      ['an12', '미수', 88, "쌀 '미(米)' 자를 나누면 八十八이 돼서"],
      ['an13', '졸수·구순', 90, "'졸(卒)' 자를 줄여 쓰면 九十처럼 보여서"],
      ['an14', '백수', 99, "일백 '백(百)'에서 한 '일(一)'을 빼면 흰 '백(白)'이라서"],
      ['an15', '상수', 100, '가장 높은 나이라는 뜻']
    ];
    ageSheet.getRange(2, 1, ageRows.length, 4).setValues(ageRows);
  }

  var zodiacSheet = ss.getSheetByName('Zodiac');
  if (zodiacSheet.getLastRow() <= 1) {
    var zRows = [
      [1, '자(子)', '쥐', '꾀 많고 재빠른 동물. 소 등에 타고 가다 맨 먼저 뛰어내려 1등을 했대요', 2020],
      [2, '축(丑)', '소', '느려도 끝까지 부지런히 가는 동물', 2021],
      [3, '인(寅)', '호랑이', '용감하고 씩씩한 숲속의 왕', 2022],
      [4, '묘(卯)', '토끼', '귀가 쫑긋, 깡충깡충 재빠른 동물', 2023],
      [5, '진(辰)', '용', '하늘을 나는 상상 속 동물', 2024],
      [6, '사(巳)', '뱀', '조용하고 꼼꼼한 동물', 2025],
      [7, '오(午)', '말', '힘차게 달리는 동물', 2026],
      [8, '미(未)', '양', '순하고 다정한 동물', 2027],
      [9, '신(申)', '원숭이', '재주 많은 장난꾸러기', 2016],
      [10, '유(酉)', '닭', '아침을 알려 주는 부지런한 동물', 2017],
      [11, '술(戌)', '개', '가족을 지켜 주는 든든한 친구', 2018],
      [12, '해(亥)', '돼지', '넉넉하고 복을 부르는 동물', 2019]
    ];
    zodiacSheet.getRange(2, 1, zRows.length, 5).setValues(zRows);
  }

  var settingsSheet = ss.getSheetByName('Settings');
  if (settingsSheet.getLastRow() <= 1) {
    var setRows = [
      ['appName', '우리가족 이음'],
      ['pin', '1234'],
      ['pinVersion', '1'],
      ['ageNameMode', 'korean'],
      ['deceasedStyle', '하늘나라에 계신'],
      ['calendarName', '우리가족 기념일']
    ];
    settingsSheet.getRange(2, 1, setRows.length, 2).setValues(setRows);
  }
}

function installMonthlyBackupTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'createMonthlyBackup') return;
  }
  ScriptApp.newTrigger('createMonthlyBackup')
    .timeBased()
    .onMonthDay(1)
    .atHour(3)
    .create();
}

function createMonthlyBackup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var folderName = '우리가족 이음 백업';
  var folders = DriveApp.getFoldersByName(folderName);
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);
  var stamp = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  DriveApp.getFileById(ss.getId()).makeCopy(ss.getName() + '_백업_' + stamp, folder);
}
