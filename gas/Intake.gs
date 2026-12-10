/**
 * 우리가족 이음 — F7 가족 정보 입력 링크 전용 Apps Script 핸들러
 * 제출 시 People 탭에 '승인 대기(pending)'로 저장하고 관리자에게 이메일 알림을 보냅니다.
 */
function handleSubmitIntake_(payload) {
  var person = payload.person || {};
  person.status = 'pending';
  if (!person.submittedAt) {
    person.submittedAt = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  }
  upsertJsonRow_('People', 'id', person, []);

  if (payload.profile && person.id) {
    var prof = Object.assign({ personId: person.id }, payload.profile);
    upsertJsonRow_('Profiles', 'personId', prof, []);
  }

  notifyAdminOnIntake_(person);
  return { ok: true, id: person.id, status: 'pending' };
}

function notifyAdminOnIntake_(person) {
  var adminEmail = PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL');
  if (!adminEmail) return;
  var kind = person.isEditRequest ? '정보 수정 요청' : '신규 가족 등록';
  MailApp.sendEmail({
    to: adminEmail,
    subject: '[우리가족 이음] ' + person.name + ' 님 ' + kind + ' (승인 대기)',
    body:
      person.name + ' 님이 가족 정보 입력 링크로 정보를 제출했습니다.\n\n' +
      '- 양력 생일: ' + (person.solarBirth || '-') + '\n' +
      '- 음력 생일: ' + (person.lunarBirth || '-') + '\n' +
      '- 희망 챙기는 생일: ' + (person.celebrateCalendar === 'lunar' ? '음력' : '양력') + '\n' +
      '- 메모: ' + (person.submittedNote || '-') + '\n\n' +
      '우리가족 이음 어른용 → 관리 탭에서 챙기는 생일을 확정하고 승인해 주세요.'
  });
}
