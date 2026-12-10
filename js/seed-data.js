(function (global) {
  'use strict';

  const Ieum = (global.Ieum = global.Ieum || {});

  function createSeedDatabase() {
    return {
      settings: {
        appName: '우리가족 이음',
        pin: '1234',
        pinVersion: 1,
        ageNameMode: 'korean', // 'korean' (세는 나이) | 'full' (만 나이)
        deceasedStyle: '하늘나라에 계신', // '하늘나라에 계신' | '별이 되신' | 'plain'
        calendarName: '우리가족 기념일'
      },

      homes: [
        {
          homeId: 'h1',
          label: '서울 민수·지은 네',
          address: '서울특별시 마포구 (예시 주소)',
          city: '서울',
          lat: 37.5663,
          lng: 126.9016
        },
        {
          homeId: 'h2',
          label: '수원 하늘 고모 네',
          address: '경기도 수원시 영통구 (예시 주소)',
          city: '수원',
          lat: 37.2891,
          lng: 127.0537
        },
        {
          homeId: 'h3',
          label: '포항 할아버지·할머니 댁',
          address: '경상북도 포항시 남구 (예시 주소)',
          city: '포항',
          lat: 36.019,
          lng: 129.3435
        },
        {
          homeId: 'h4',
          label: '대전 현우 삼촌 집',
          address: '대전광역시 유성구 (예시 주소)',
          city: '대전',
          lat: 36.3622,
          lng: 127.3449
        },
        {
          homeId: 'h5',
          label: '부산 외가 댁',
          address: '부산광역시 해운대구 (예시 주소)',
          city: '부산',
          lat: 35.1731,
          lng: 129.1312
        }
      ],

      routes: [
        {
          fromHomeId: 'h1',
          toHomeId: 'h3',
          distanceKm: 326,
          durationMin: 245,
          checkedDate: '2026-12-01'
        },
        {
          fromHomeId: 'h1',
          toHomeId: 'h2',
          distanceKm: 41,
          durationMin: 58,
          checkedDate: '2026-12-01'
        }
      ],

      people: [
        // 친가 조부모
        {
          id: 'p_gf1',
          name: '김철수',
          gender: 'M',
          solarBirth: '1957-12-20',
          lunarBirth: '1957-10-29',
          celebrateCalendar: 'lunar',
          fatherId: '',
          motherId: '',
          spouseId: 'p_gm1',
          homeId: 'h3',
          isMarried: true,
          photoUrl: '',
          nickname: '',
          email: 'chulsoo@family.example',
          phone: '010-0000-1001',
          isDeceased: false,
          status: 'approved'
        },
        {
          id: 'p_gm1',
          name: '김영희',
          gender: 'F',
          solarBirth: '1959-04-12',
          lunarBirth: '1959-03-05',
          celebrateCalendar: 'lunar',
          fatherId: '',
          motherId: '',
          spouseId: 'p_gf1',
          homeId: 'h3',
          isMarried: true,
          photoUrl: '',
          nickname: '',
          email: 'younghee@family.example',
          phone: '010-0000-1002',
          isDeceased: false,
          status: 'approved'
        },
        // 외가 조부모
        {
          id: 'p_gf2',
          name: '박성호',
          gender: 'M',
          solarBirth: '1954-08-15',
          lunarBirth: '1954-07-17',
          celebrateCalendar: 'lunar',
          fatherId: '',
          motherId: '',
          spouseId: 'p_gm2',
          homeId: 'h5',
          isMarried: true,
          photoUrl: '',
          nickname: '',
          email: '',
          phone: '',
          isDeceased: true,
          deceasedDate: '2021-12-28',
          status: 'approved'
        },
        {
          id: 'p_gm2',
          name: '이순자',
          gender: 'F',
          solarBirth: '1958-06-03',
          lunarBirth: '1958-04-16',
          celebrateCalendar: 'solar',
          fatherId: '',
          motherId: '',
          spouseId: 'p_gf2',
          homeId: 'h5',
          isMarried: true,
          photoUrl: '',
          nickname: '',
          email: 'soonja@family.example',
          phone: '010-0000-2002',
          isDeceased: false,
          status: 'approved'
        },
        // 친가 부모 세대 (민수, 하늘, 수진, 현우)
        {
          id: 'p_haneul',
          name: '김하늘',
          gender: 'F',
          solarBirth: '1984-05-14',
          lunarBirth: '1984-04-14',
          celebrateCalendar: 'solar',
          fatherId: 'p_gf1',
          motherId: 'p_gm1',
          spouseId: '',
          homeId: 'h2',
          isMarried: false,
          photoUrl: '',
          nickname: '',
          email: 'haneul@family.example',
          phone: '010-0000-8822',
          isDeceased: false,
          status: 'approved'
        },
        {
          id: 'p_sujin',
          name: '김수진',
          gender: 'F',
          solarBirth: '1982-11-08',
          lunarBirth: '1982-09-23',
          celebrateCalendar: 'solar',
          fatherId: 'p_gf1',
          motherId: 'p_gm1',
          spouseId: 'p_taehoon',
          homeId: 'h3',
          isMarried: true,
          photoUrl: '',
          nickname: '',
          email: 'sujin@family.example',
          phone: '010-0000-3322',
          isDeceased: false,
          status: 'approved'
        },
        {
          id: 'p_taehoon',
          name: '정태훈',
          gender: 'M',
          solarBirth: '1981-03-22',
          lunarBirth: '1981-02-17',
          celebrateCalendar: 'solar',
          fatherId: '',
          motherId: '',
          spouseId: 'p_sujin',
          homeId: 'h3',
          isMarried: true,
          photoUrl: '',
          nickname: '',
          email: 'taehoon@family.example',
          phone: '010-0000-3323',
          isDeceased: false,
          status: 'approved'
        },
        {
          id: 'p_minsu',
          name: '김민수',
          gender: 'M',
          solarBirth: '1986-09-19',
          lunarBirth: '1986-08-16',
          celebrateCalendar: 'solar',
          fatherId: 'p_gf1',
          motherId: 'p_gm1',
          spouseId: 'p_jieun',
          homeId: 'h1',
          isMarried: true,
          photoUrl: '',
          nickname: '',
          email: 'minsu@family.example',
          phone: '010-0000-1122',
          isDeceased: false,
          status: 'approved'
        },
        {
          id: 'p_hyunwoo',
          name: '김현우',
          gender: 'M',
          solarBirth: '1990-07-04',
          lunarBirth: '1990-05-12',
          celebrateCalendar: 'solar',
          fatherId: 'p_gf1',
          motherId: 'p_gm1',
          spouseId: '',
          homeId: 'h4',
          isMarried: false,
          photoUrl: '',
          nickname: '',
          email: 'hyunwoo@family.example',
          phone: '010-0000-9900',
          isDeceased: false,
          status: 'approved'
        },
        // 외가 부모 세대 (지은, 준혁, 유리)
        {
          id: 'p_jieun',
          name: '박지은',
          gender: 'F',
          solarBirth: '1988-12-16',
          lunarBirth: '1988-11-08',
          celebrateCalendar: 'solar',
          fatherId: 'p_gf2',
          motherId: 'p_gm2',
          spouseId: 'p_minsu',
          homeId: 'h1',
          isMarried: true,
          photoUrl: '',
          nickname: '',
          email: 'jieun@family.example',
          phone: '010-0000-1123',
          isDeceased: false,
          status: 'approved'
        },
        {
          id: 'p_junhyuk',
          name: '박준혁',
          gender: 'M',
          solarBirth: '1985-04-28',
          lunarBirth: '1985-03-09',
          celebrateCalendar: 'solar',
          fatherId: 'p_gf2',
          motherId: 'p_gm2',
          spouseId: 'p_yuri',
          homeId: 'h5',
          isMarried: true,
          photoUrl: '',
          nickname: '',
          email: 'junhyuk@family.example',
          phone: '010-0000-4411',
          isDeceased: false,
          status: 'approved'
        },
        {
          id: 'p_yuri',
          name: '최유리',
          gender: 'F',
          solarBirth: '1987-01-25',
          lunarBirth: '1986-12-26',
          celebrateCalendar: 'lunar',
          fatherId: '',
          motherId: '',
          spouseId: 'p_junhyuk',
          homeId: 'h5',
          isMarried: true,
          photoUrl: '',
          nickname: '',
          email: 'yuri@family.example',
          phone: '010-0000-4412',
          isDeceased: false,
          status: 'approved'
        },
        // 아이들 세대 (서준, 서아, 하윤, 도윤)
        {
          id: 'p_seojun',
          name: '김서준',
          gender: 'M',
          solarBirth: '2016-05-05',
          lunarBirth: '2016-03-29',
          celebrateCalendar: 'solar',
          fatherId: 'p_minsu',
          motherId: 'p_jieun',
          spouseId: '',
          homeId: 'h1',
          isMarried: false,
          photoUrl: '',
          nickname: '',
          email: '',
          phone: '',
          isDeceased: false,
          status: 'approved'
        },
        {
          id: 'p_seoa',
          name: '김서아',
          gender: 'F',
          solarBirth: '2019-10-12',
          lunarBirth: '2019-09-14',
          celebrateCalendar: 'solar',
          fatherId: 'p_minsu',
          motherId: 'p_jieun',
          spouseId: '',
          homeId: 'h1',
          isMarried: false,
          photoUrl: '',
          nickname: '',
          email: '',
          phone: '',
          isDeceased: false,
          status: 'approved'
        },
        {
          id: 'p_hayun',
          name: '정하윤',
          gender: 'F',
          solarBirth: '2014-08-03',
          lunarBirth: '2014-07-08',
          celebrateCalendar: 'solar',
          fatherId: 'p_taehoon',
          motherId: 'p_sujin',
          spouseId: '',
          homeId: 'h3',
          isMarried: false,
          photoUrl: '',
          nickname: '',
          email: '',
          phone: '',
          isDeceased: false,
          status: 'approved'
        },
        {
          id: 'p_doyun',
          name: '박도윤',
          gender: 'M',
          solarBirth: '2018-03-11',
          lunarBirth: '2018-01-24',
          celebrateCalendar: 'solar',
          fatherId: 'p_junhyuk',
          motherId: 'p_yuri',
          spouseId: '',
          homeId: 'h5',
          isMarried: false,
          photoUrl: '',
          nickname: '',
          email: '',
          phone: '',
          isDeceased: false,
          status: 'approved'
        },
        // F7 승인 대기 샘플 (이모 박미영)
        {
          id: 'p_pending_1',
          name: '박미영',
          gender: 'F',
          solarBirth: '1991-06-18',
          lunarBirth: '1991-05-07',
          celebrateCalendar: 'solar',
          fatherId: 'p_gf2',
          motherId: 'p_gm2',
          spouseId: '',
          homeId: 'h5',
          isMarried: false,
          photoUrl: '',
          nickname: '',
          email: 'miyoung@family.example',
          phone: '010-0000-7799',
          isDeceased: false,
          status: 'pending',
          submittedAt: '2026-12-08',
          submittedNote: '이모 정보 처음 입력해요!'
        }
      ],

      profiles: {
        p_haneul: {
          favoriteColor: '#38bdf8',
          favoriteColorName: '하늘색',
          favoriteFood: '따뜻한 바지락 칼국수',
          dreamTrip: '제주 올레길 일주',
          hobby: '가족 사진 정리, 코딩',
          mbti: 'ENFJ'
        },
        p_minsu: {
          favoriteColor: '#00754A',
          favoriteColorName: '초록색',
          favoriteFood: '김치찌개',
          dreamTrip: '스위스 알프스 기차여행',
          hobby: '자전거 타기, 캠핑',
          mbti: 'ISTJ'
        },
        p_jieun: {
          favoriteColor: '#fbbf24',
          favoriteColorName: '노란색',
          favoriteFood: '해물 파스타',
          dreamTrip: '교토 벚꽃 여행',
          hobby: '베이킹, 식물 키우기',
          mbti: 'ISFP'
        },
        p_gf1: {
          favoriteColor: '#1E3932',
          favoriteColorName: '진초록',
          favoriteFood: '포항 물회',
          dreamTrip: '백두산 천지',
          hobby: '바둑, 텃밭 가꾸기',
          mbti: 'ESTJ'
        },
        p_gm1: {
          favoriteColor: '#f472b6',
          favoriteColorName: '분홍색',
          favoriteFood: '단호박 죽',
          dreamTrip: '강릉 바다 열차',
          hobby: '뜨개질, 합창단',
          mbti: 'ESFJ'
        },
        p_hyunwoo: {
          favoriteColor: '#6366f1',
          favoriteColorName: '남색',
          favoriteFood: '돈가스',
          dreamTrip: '아이슬란드 오로라',
          hobby: '보드게임, 등산',
          mbti: 'ENTP'
        },
        p_seojun: {
          favoriteColor: '#30a83c',
          favoriteColorName: '연두색',
          favoriteFood: '떡볶이, 불고기',
          dreamTrip: '에버랜드 사파리',
          hobby: '레고 조립, 축구',
          mbti: ''
        },
        p_seoa: {
          favoriteColor: '#a855f7',
          favoriteColorName: '보라색',
          favoriteFood: '딸기 케이크',
          dreamTrip: '디즈니랜드',
          hobby: '그림 그리기',
          mbti: ''
        },
        p_pending_1: {
          favoriteColor: '#fb923c',
          favoriteColorName: '주황색',
          favoriteFood: '초밥',
          dreamTrip: '파리 미술관 투어',
          hobby: '수채화',
          mbti: 'INFP'
        }
      },

      titles: [
        { id: 't1', path: 'F', condition: '—', callTitle: '아빠', relationDesc: '아버지' },
        { id: 't2', path: 'M', condition: '—', callTitle: '엄마', relationDesc: '어머니' },
        { id: 't3', path: 'B', condition: 'myGender=M&olderThanMe', callTitle: '형', relationDesc: '나보다 위인 남자 형제' },
        { id: 't4', path: 'B', condition: 'myGender=F&olderThanMe', callTitle: '오빠', relationDesc: '나보다 위인 남자 형제' },
        { id: 't5', path: 'B', condition: 'youngerThanMe', callTitle: '남동생', relationDesc: '나보다 아래인 남자 동생' },
        { id: 't6', path: 'Z', condition: 'myGender=M&olderThanMe', callTitle: '누나', relationDesc: '나보다 위인 여자 형제' },
        { id: 't7', path: 'Z', condition: 'myGender=F&olderThanMe', callTitle: '언니', relationDesc: '나보다 위인 여자 형제' },
        { id: 't8', path: 'Z', condition: 'youngerThanMe', callTitle: '여동생', relationDesc: '나보다 아래인 여자 동생' },
        { id: 't9', path: 'F.F', condition: '—', callTitle: '할아버지', relationDesc: '아빠의 아버지' },
        { id: 't10', path: 'F.M', condition: '—', callTitle: '할머니', relationDesc: '아빠의 어머니' },
        { id: 't11', path: 'M.F', condition: '—', callTitle: '외할아버지', relationDesc: '엄마의 아버지' },
        { id: 't12', path: 'M.M', condition: '—', callTitle: '외할머니', relationDesc: '엄마의 어머니' },
        { id: 't13', path: 'F.B', condition: 'olderThanParent', callTitle: '큰아버지', relationDesc: '아빠의 형' },
        { id: 't14', path: 'F.B', condition: 'youngerThanParent&unmarried', callTitle: '삼촌', relationDesc: '아빠의 동생' },
        { id: 't15', path: 'F.B', condition: 'youngerThanParent&married', callTitle: '작은아버지', relationDesc: '아빠의 남동생' },
        { id: 't16', path: 'F.B.S', condition: 'olderThanParent', callTitle: '큰어머니', relationDesc: '큰아버지의 아내' },
        { id: 't17', path: 'F.B.S', condition: 'youngerThanParent', callTitle: '작은어머니', relationDesc: '작은아버지의 아내' },
        { id: 't18', path: 'F.Z', condition: 'olderThanParent', callTitle: '고모', relationDesc: '아빠의 누나' },
        { id: 't19', path: 'F.Z', condition: 'youngerThanParent', callTitle: '고모', relationDesc: '아빠의 여동생' },
        { id: 't20', path: 'F.Z.S', condition: '—', callTitle: '고모부', relationDesc: '고모의 남편' },
        { id: 't21', path: 'M.B', condition: '—', callTitle: '외삼촌', relationDesc: '엄마의 남자 형제' },
        { id: 't22', path: 'M.B.S', condition: '—', callTitle: '외숙모', relationDesc: '외삼촌의 아내' },
        { id: 't23', path: 'M.Z', condition: '—', callTitle: '이모', relationDesc: '엄마의 여자 형제' },
        { id: 't24', path: 'M.Z.S', condition: '—', callTitle: '이모부', relationDesc: '이모의 남편' },
        { id: 't25', path: 'F.B.C', condition: 'myGender=M&olderThanMe', callTitle: '사촌 형', relationDesc: '친사촌(아빠 형제의 자녀)' },
        { id: 't26', path: 'F.B.C', condition: 'myGender=F&olderThanMe', callTitle: '사촌 오빠', relationDesc: '친사촌(아빠 형제의 자녀)' },
        { id: 't27', path: 'F.B.C', condition: 'youngerThanMe', callTitle: '사촌 동생', relationDesc: '친사촌(아빠 형제의 자녀)' },
        { id: 't28', path: 'F.Z.C', condition: 'myGender=M&olderThanMe&targetGender=F', callTitle: '사촌 누나', relationDesc: '고종사촌(고모의 자녀)' },
        { id: 't29', path: 'F.Z.C', condition: 'myGender=F&olderThanMe&targetGender=F', callTitle: '사촌 언니', relationDesc: '고종사촌(고모의 자녀)' },
        { id: 't30', path: 'F.Z.C', condition: 'myGender=M&olderThanMe&targetGender=M', callTitle: '사촌 형', relationDesc: '고종사촌(고모의 자녀)' },
        { id: 't31', path: 'F.Z.C', condition: 'myGender=F&olderThanMe&targetGender=M', callTitle: '사촌 오빠', relationDesc: '고종사촌(고모의 자녀)' },
        { id: 't32', path: 'F.Z.C', condition: 'youngerThanMe', callTitle: '사촌 동생', relationDesc: '고종사촌(고모의 자녀)' },
        { id: 't33', path: 'M.B.C', condition: 'olderThanMe&targetGender=F', callTitle: '외사촌 누나', relationDesc: '외사촌(외삼촌의 자녀)' },
        { id: 't34', path: 'M.B.C', condition: 'olderThanMe&targetGender=M', callTitle: '외사촌 형', relationDesc: '외사촌(외삼촌의 자녀)' },
        { id: 't35', path: 'M.B.C', condition: 'youngerThanMe', callTitle: '외사촌 동생', relationDesc: '외사촌(외삼촌의 자녀)' },
        { id: 't36', path: 'M.Z.C', condition: 'olderThanMe', callTitle: '이종사촌', relationDesc: '이종사촌(이모의 자녀)' },
        { id: 't37', path: 'M.Z.C', condition: 'youngerThanMe', callTitle: '이종사촌 동생', relationDesc: '이종사촌(이모의 자녀)' },
        { id: 't38', path: 'B.C', condition: 'targetGender=M', callTitle: '조카', relationDesc: '형제의 아들' },
        { id: 't39', path: 'B.C', condition: 'targetGender=F', callTitle: '조카딸', relationDesc: '형제의 딸' },
        { id: 't40', path: 'Z.C', condition: 'targetGender=M', callTitle: '조카', relationDesc: '자매의 아들' },
        { id: 't41', path: 'Z.C', condition: 'targetGender=F', callTitle: '조카딸', relationDesc: '자매의 딸' }
      ],

      ageNames: [
        { id: 'an1', name: '지학', age: 15, desc: '공부를 열심히 하기로 마음먹는 나이' },
        { id: 'an2', name: '약관', age: 20, desc: '어른이 되었다고 머리에 갓을 쓰던 나이' },
        { id: 'an3', name: '이립', age: 30, desc: '내 생각을 단단하게 세우는 나이' },
        { id: 'an4', name: '불혹', age: 40, desc: '웬만한 일에는 흔들리지 않는 나이' },
        { id: 'an5', name: '지천명', age: 50, desc: '내가 해야 할 일을 알게 되는 나이' },
        { id: 'an6', name: '이순', age: 60, desc: '다른 사람 말을 너그럽게 들어 주는 나이' },
        { id: 'an7', name: '환갑(회갑)', age: 61, desc: '태어난 해의 띠가 60년 만에 다시 돌아온 생일 (만 60세)' },
        { id: 'an8', name: '진갑', age: 62, desc: '환갑을 지나 한 해 더 나아간 생일' },
        { id: 'an9', name: '고희·칠순', age: 70, desc: '옛날에는 드물 만큼 오래 산 나이' },
        { id: 'an10', name: '희수', age: 77, desc: '기쁠 \'희(喜)\' 자를 흘려 쓰면 七十七처럼 보여서' },
        { id: 'an11', name: '산수·팔순', age: 80, desc: '우산 \'산(傘)\' 자 안에 八十이 숨어 있어서' },
        { id: 'an12', name: '미수', age: 88, desc: '쌀 \'미(米)\' 자를 나누면 八十八이 돼서' },
        { id: 'an13', name: '졸수·구순', age: 90, desc: '\'졸(卒)\' 자를 줄여 쓰면 九十처럼 보여서' },
        { id: 'an14', name: '백수', age: 99, desc: '일백 \'백(百)\'에서 한 \'일(一)\'을 빼면 흰 \'백(白)\'이라서' },
        { id: 'an15', name: '상수', age: 100, desc: '가장 높은 나이라는 뜻' }
      ],

      zodiac: [
        { order: 1, branch: '자(子)', animal: '쥐', desc: '꾀 많고 재빠른 동물. 소 등에 타고 가다 맨 먼저 뛰어내려 1등을 했대요', recentYear: 2020 },
        { order: 2, branch: '축(丑)', animal: '소', desc: '느려도 끝까지 부지런히 가는 동물', recentYear: 2021 },
        { order: 3, branch: '인(寅)', animal: '호랑이', desc: '용감하고 씩씩한 숲속의 왕', recentYear: 2022 },
        { order: 4, branch: '묘(卯)', animal: '토끼', desc: '귀가 쫑긋, 깡충깡충 재빠른 동물', recentYear: 2023 },
        { order: 5, branch: '진(辰)', animal: '용', desc: '하늘을 나는 상상 속 동물', recentYear: 2024 },
        { order: 6, branch: '사(巳)', animal: '뱀', desc: '조용하고 꼼꼼한 동물', recentYear: 2025 },
        { order: 7, branch: '오(午)', animal: '말', desc: '힘차게 달리는 동물', recentYear: 2026 },
        { order: 8, branch: '미(未)', animal: '양', desc: '순하고 다정한 동물', recentYear: 2027 },
        { order: 9, branch: '신(申)', animal: '원숭이', desc: '재주 많은 장난꾸러기', recentYear: 2016 },
        { order: 10, branch: '유(酉)', animal: '닭', desc: '아침을 알려 주는 부지런한 동물', recentYear: 2017 },
        { order: 11, branch: '술(戌)', animal: '개', desc: '가족을 지켜 주는 든든한 친구', recentYear: 2018 },
        { order: 12, branch: '해(亥)', animal: '돼지', desc: '넉넉하고 복을 부르는 동물', recentYear: 2019 }
      ],

      anniversaries: [
        {
          id: 'ann1',
          title: '박지은 엄마 생일',
          personIds: ['p_jieun'],
          type: '생일',
          date: '1988-12-16',
          calendarType: 'solar',
          notifyDays: [7, 1, 0],
          calendarEventId: 'demo_evt_1'
        },
        {
          id: 'ann2',
          title: '김철수 할아버지 칠순 생신',
          personIds: ['p_gf1'],
          type: '생일',
          date: '1957-10-29',
          calendarType: 'lunar',
          notifyDays: [7, 1, 0],
          calendarEventId: 'demo_evt_2'
        },
        {
          id: 'ann3',
          title: '외할아버지(박성호) 기일',
          personIds: ['p_gf2'],
          type: '기일',
          date: '2021-11-25',
          calendarType: 'lunar',
          notifyDays: [7, 1, 0],
          calendarEventId: 'demo_evt_3'
        },
        {
          id: 'ann4',
          title: '민수·지은 결혼기념일',
          personIds: ['p_minsu', 'p_jieun'],
          type: '결혼기념일',
          date: '2014-05-17',
          calendarType: 'solar',
          notifyDays: [7, 1, 0],
          calendarEventId: 'demo_evt_4'
        }
      ],

      familyEvents: [
        {
          id: 'ev1',
          date: '2024-05-05',
          type: '졸업/입학',
          title: '김서준 초등학교 입학 기념 가족 식사',
          personIds: ['p_seojun', 'p_minsu', 'p_jieun', 'p_gf1', 'p_gm1'],
          place: '서울 마포구 한우가든',
          photoUrl: '',
          memo: '서준이가 씩씩하게 학교에 들어가 할아버지께 용돈을 받았어요.'
        },
        {
          id: 'ev2',
          date: '2021-12-28',
          type: '장례',
          title: '외할아버지 박성호 님 영면',
          personIds: ['p_gf2', 'p_gm2', 'p_jieun', 'p_junhyuk'],
          place: '부산 해운대추모공원',
          photoUrl: '',
          memo: '가족 모두 모여 따뜻한 배웅을 해 드렸습니다.'
        },
        {
          id: 'ev3',
          date: '2019-10-12',
          type: '출생',
          title: '우리 집 막내 김서아 탄생',
          personIds: ['p_seoa', 'p_minsu', 'p_jieun', 'p_seojun'],
          place: '서울 신촌 세브란스병원',
          photoUrl: '',
          memo: '3.3kg 건강하게 태어난 우리 서아! 오빠 서준이가 제일 좋아했어요.'
        },
        {
          id: 'ev4',
          date: '2014-05-17',
          type: '결혼',
          title: '김민수·박지은 결혼식',
          personIds: ['p_minsu', 'p_jieun', 'p_gf1', 'p_gm1', 'p_gf2', 'p_gm2'],
          place: '서울 여의도 웨딩홀',
          photoUrl: '',
          memo: '맑은 5월의 하늘 아래 두 가족이 한 가족이 되었습니다.'
        }
      ],

      trips: [
        {
          id: 'tr1',
          startDate: '2026-08-08',
          endDate: '2026-08-10',
          place: '경상북도 경주 보문단지',
          lat: 35.8428,
          lng: 129.2816,
          personIds: ['p_gf1', 'p_gm1', 'p_minsu', 'p_jieun', 'p_haneul', 'p_seojun', 'p_seoa'],
          photoUrl: '',
          note: '할아버지 할머니와 3대가 함께 불국사 보고 밤에는 첨성대 산책했어요.'
        },
        {
          id: 'tr2',
          startDate: '2025-10-03',
          endDate: '2025-10-05',
          place: '강원도 속초·설악산',
          lat: 38.207,
          lng: 128.5918,
          personIds: ['p_minsu', 'p_jieun', 'p_seojun', 'p_seoa', 'p_hyunwoo'],
          photoUrl: '',
          note: '케이블카 타고 설악산 단풍 구경! 현우 삼촌이 아이들을 잘 챙겨줬어요.'
        }
      ],

      stories: [
        {
          id: 'st1',
          authorId: 'p_jieun',
          authorName: '박지은',
          createdAt: '2026-12-07',
          title: '서준이가 줄넘기 100개 성공했어요!',
          body: '학교 체육 시간에 서준이가 쉬지 않고 줄넘기 100개를 성공해서 금메달 스티커를 받아 왔어요. 서아도 오빠 따라서 연습 중이에요.',
          photoUrl: '',
          personIds: ['p_seojun', 'p_seoa'],
          kakaoShared: false,
          hearts: ['p_haneul', 'p_gf1', 'p_gm1'],
          comments: [
            { id: 'c1', authorName: '김하늘', text: '서준이 최고다! 고모가 다음 주에 선물 사 갈게!', createdAt: '2026-12-07' },
            { id: 'c2', authorName: '김철수', text: '우리 장손 씩씩하구나!', createdAt: '2026-12-08' }
          ]
        },
        {
          id: 'st2',
          authorId: 'p_haneul',
          authorName: '김하늘',
          createdAt: '2026-11-29',
          title: '할아버지 칠순 가족 모임 장소 예약 완료',
          body: '이번 음력 10월 29일(양력 12월 7일? 아니 올해는 12월!) 할아버지 칠순 모임 식당 예약했어요. 포항 바닷가 보이는 룸으로 잡았습니다.',
          photoUrl: '',
          personIds: ['p_gf1', 'p_gm1'],
          kakaoShared: true,
          hearts: ['p_minsu', 'p_sujin'],
          comments: []
        }
      ],

      users: [
        { email: 'haneul@family.example', personId: 'p_haneul', role: 'admin', name: '김하늘' },
        { email: 'minsu@family.example', personId: 'p_minsu', role: 'editor', name: '김민수' },
        { email: 'jieun@family.example', personId: 'p_jieun', role: 'editor', name: '박지은' },
        { email: 'sujin@family.example', personId: 'p_sujin', role: 'editor', name: '김수진' },
        { email: 'junhyuk@family.example', personId: 'p_junhyuk', role: 'editor', name: '박준혁' },
        { email: 'hyunwoo@family.example', personId: 'p_hyunwoo', role: 'editor', name: '김현우' }
      ]
    };
  }

  Ieum.Seed = {
    create: createSeedDatabase
  };
})(window);
