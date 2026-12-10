(function (global) {
  'use strict';

  const Ieum = (global.Ieum = global.Ieum || {});

  let db = null;

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function loadLocal() {
    const cfg = Ieum.Config.get();
    try {
      const raw = global.localStorage.getItem(cfg.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.people)) {
          return parsed;
        }
      }
    } catch (e) {
      // fall back to seed
    }
    const seeded = Ieum.Seed.create();
    saveLocal(seeded);
    return seeded;
  }

  function saveLocal(data) {
    const cfg = Ieum.Config.get();
    try {
      global.localStorage.setItem(cfg.STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // ignore quota
    }
  }

  async function callGas(action, payload) {
    const cfg = Ieum.Config.get();
    if (!cfg.APPS_SCRIPT_URL) return null;
    try {
      const resp = await fetch(cfg.APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: action, payload: payload || {} })
      });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const json = await resp.json();
      if (json && json.error) throw new Error(json.error);
      return json;
    } catch (err) {
      console.warn('[GAS sync fallback to local]', action, err);
      return null;
    }
  }

  async function loadAll() {
    db = loadLocal();
    const cfg = Ieum.Config.get();
    if (cfg.APPS_SCRIPT_URL) {
      try {
        const resp = await fetch(cfg.APPS_SCRIPT_URL + '?action=getAll');
        if (resp.ok) {
          const remote = await resp.json();
          if (remote && Array.isArray(remote.people)) {
            db = Object.assign(Ieum.Seed.create(), remote);
            saveLocal(db);
          }
        }
      } catch (e) {
        console.warn('[GAS loadAll fallback]', e);
      }
    }
    return db;
  }

  function getDb() {
    if (!db) db = loadLocal();
    return db;
  }

  function commit() {
    saveLocal(db);
  }

  function getApprovedPeople() {
    return getDb().people.filter((p) => p.status === 'approved');
  }

  function getPendingPeople() {
    return getDb().people.filter((p) => p.status === 'pending');
  }

  function getPersonById(id) {
    return getDb().people.find((p) => p.id === id) || null;
  }

  function getHomeById(homeId) {
    return getDb().homes.find((h) => h.homeId === homeId) || null;
  }

  function getProfile(personId) {
    return (getDb().profiles && getDb().profiles[personId]) || {};
  }

  // Privacy serializer for Kids Mode: strips phone, email, exact address
  function toKidsSafePerson(person) {
    const home = person.homeId ? getHomeById(person.homeId) : null;
    return {
      id: person.id,
      name: person.name,
      gender: person.gender,
      solarBirth: person.solarBirth,
      lunarBirth: person.lunarBirth,
      celebrateCalendar: person.celebrateCalendar,
      fatherId: person.fatherId,
      motherId: person.motherId,
      spouseId: person.spouseId,
      homeId: person.homeId,
      city: home ? home.city : '',
      isMarried: person.isMarried,
      photoUrl: person.photoUrl,
      nickname: person.nickname,
      isDeceased: person.isDeceased,
      status: person.status
    };
  }

  function verifyPin(inputPin) {
    const settings = getDb().settings;
    return String(inputPin || '').trim() === String(settings.pin || '1234');
  }

  function verifyAdultEmail(email) {
    const clean = String(email || '').trim().toLowerCase();
    if (!clean) return null;
    return getDb().users.find((u) => String(u.email || '').toLowerCase() === clean) || null;
  }

  function upsertHomeFromAddress(address, city, lat, lng) {
    const data = getDb();
    const cleanAddr = String(address || '').trim();
    const cleanCity = String(city || '').trim() || (cleanAddr.split(/\s+/)[0] || '기타');
    if (!cleanAddr) return '';

    const existing = data.homes.find((h) => h.address === cleanAddr);
    if (existing) return existing.homeId;

    // Fallback city coords if geocoder not available
    const CITY_COORDS = {
      서울: [37.5665, 126.978],
      수원: [37.2636, 127.0286],
      포항: [36.019, 129.3435],
      대전: [36.3504, 127.3845],
      부산: [35.1796, 129.0756],
      대구: [35.8714, 128.6014],
      인천: [37.4563, 126.7052],
      광주: [35.1595, 126.8526],
      제주: [33.4996, 126.5312],
      경주: [35.8562, 129.2247],
      속초: [38.207, 128.5918]
    };
    let useLat = lat;
    let useLng = lng;
    if (!useLat || !useLng) {
      const matchedCity = Object.keys(CITY_COORDS).find((c) => cleanCity.includes(c) || cleanAddr.includes(c));
      const coords = matchedCity ? CITY_COORDS[matchedCity] : [36.5 + (Math.random() - 0.5) * 0.6, 127.5 + (Math.random() - 0.5) * 0.6];
      useLat = coords[0];
      useLng = coords[1];
    }

    const newHome = {
      homeId: uid('h'),
      label: cleanCity + ' 가족 집',
      address: cleanAddr,
      city: cleanCity,
      lat: Number(useLat),
      lng: Number(useLng)
    };
    data.homes.push(newHome);
    return newHome.homeId;
  }

  async function submitIntake(payload) {
    const data = getDb();
    let homeId = payload.homeId || '';
    if (!homeId && payload.address) {
      homeId = upsertHomeFromAddress(payload.address, payload.city, payload.lat, payload.lng);
    }

    const personRecord = {
      id: payload.targetPersonId || uid('p_sub'),
      targetPersonId: payload.targetPersonId || '',
      isEditRequest: Boolean(payload.targetPersonId),
      name: payload.name,
      gender: payload.gender,
      solarBirth: payload.solarBirth || '',
      lunarBirth: payload.lunarBirth || '',
      celebrateCalendar: payload.celebrateCalendar || 'solar',
      fatherId: payload.fatherId || '',
      motherId: payload.motherId || '',
      spouseId: payload.spouseId || '',
      homeId: homeId,
      isMarried: Boolean(payload.isMarried || payload.spouseId),
      photoUrl: payload.photoUrl || '',
      nickname: payload.nickname || '',
      email: payload.email || '',
      phone: payload.phone || '',
      isDeceased: Boolean(payload.isDeceased),
      status: 'pending',
      submittedAt: new Date().toISOString().slice(0, 10),
      submittedNote: payload.submittedNote || ''
    };

    if (payload.targetPersonId) {
      // Keep approved person intact and add a pending revision record
      personRecord.id = uid('p_edit');
      data.people.push(personRecord);
    } else {
      data.people.push(personRecord);
    }

    if (payload.profile) {
      data.profiles[personRecord.id] = Object.assign({}, payload.profile);
    }

    commit();
    await callGas('submitIntake', { person: personRecord, profile: payload.profile || {} });
    return personRecord;
  }

  async function approvePerson(pendingId, celebrateCalendar) {
    const data = getDb();
    const idx = data.people.findIndex((p) => p.id === pendingId);
    if (idx < 0) return null;
    const pending = data.people[idx];

    let finalPerson;
    if (pending.isEditRequest && pending.targetPersonId) {
      const targetIdx = data.people.findIndex((p) => p.id === pending.targetPersonId);
      if (targetIdx >= 0) {
        const merged = Object.assign({}, data.people[targetIdx], pending, {
          id: pending.targetPersonId,
          isEditRequest: false,
          targetPersonId: '',
          status: 'approved',
          celebrateCalendar: celebrateCalendar || pending.celebrateCalendar || 'solar'
        });
        data.people[targetIdx] = merged;
        if (data.profiles[pendingId]) {
          data.profiles[pending.targetPersonId] = Object.assign({}, data.profiles[pending.targetPersonId] || {}, data.profiles[pendingId]);
          delete data.profiles[pendingId];
        }
        data.people.splice(idx, 1);
        finalPerson = merged;
      }
    }

    if (!finalPerson) {
      pending.status = 'approved';
      if (celebrateCalendar) pending.celebrateCalendar = celebrateCalendar;
      finalPerson = pending;
    }

    // Mirror spouseId link if selected
    if (finalPerson.spouseId) {
      const sp = data.people.find((p) => p.id === finalPerson.spouseId);
      if (sp && !sp.spouseId) {
        sp.spouseId = finalPerson.id;
        sp.isMarried = true;
      }
    }

    commit();
    await callGas('approvePerson', { id: finalPerson.id, celebrateCalendar: finalPerson.celebrateCalendar });
    return finalPerson;
  }

  async function rejectPerson(pendingId) {
    const data = getDb();
    data.people = data.people.filter((p) => p.id !== pendingId);
    delete data.profiles[pendingId];
    commit();
    await callGas('rejectPerson', { id: pendingId });
  }

  async function savePerson(personData, profileData) {
    const data = getDb();
    let homeId = personData.homeId || '';
    if (!homeId && personData.address) {
      homeId = upsertHomeFromAddress(personData.address, personData.city);
    }

    let record;
    if (personData.id) {
      const idx = data.people.findIndex((p) => p.id === personData.id);
      if (idx >= 0) {
        record = Object.assign({}, data.people[idx], personData, { homeId: homeId || data.people[idx].homeId });
        data.people[idx] = record;
      }
    }
    if (!record) {
      record = Object.assign(
        {
          id: uid('p'),
          status: 'approved',
          celebrateCalendar: 'solar',
          isMarried: Boolean(personData.spouseId),
          isDeceased: false
        },
        personData,
        { homeId: homeId }
      );
      data.people.push(record);
    }

    if (profileData) {
      data.profiles[record.id] = Object.assign({}, data.profiles[record.id] || {}, profileData);
    }

    commit();
    await callGas('savePerson', { person: record, profile: data.profiles[record.id] || {} });
    return record;
  }

  async function deletePerson(personId) {
    const data = getDb();
    data.people = data.people.filter((p) => p.id !== personId);
    delete data.profiles[personId];
    commit();
    await callGas('deletePerson', { id: personId });
  }

  async function saveAnniversary(annData) {
    const data = getDb();
    let record;
    if (annData.id) {
      const idx = data.anniversaries.findIndex((a) => a.id === annData.id);
      if (idx >= 0) {
        record = Object.assign({}, data.anniversaries[idx], annData);
        data.anniversaries[idx] = record;
      }
    }
    if (!record) {
      record = Object.assign({ id: uid('ann'), calendarEventId: 'local_' + Date.now() }, annData);
      data.anniversaries.push(record);
    }
    commit();
    const res = await callGas('saveAnniversary', record);
    if (res && res.calendarEventId) {
      record.calendarEventId = res.calendarEventId;
      commit();
    }
    return record;
  }

  async function deleteAnniversary(id) {
    const data = getDb();
    const target = data.anniversaries.find((a) => a.id === id);
    data.anniversaries = data.anniversaries.filter((a) => a.id !== id);
    commit();
    await callGas('deleteAnniversary', { id: id, calendarEventId: target ? target.calendarEventId : '' });
  }

  async function saveEvent(evData) {
    const data = getDb();
    let record;
    if (evData.id) {
      const idx = data.familyEvents.findIndex((e) => e.id === evData.id);
      if (idx >= 0) {
        record = Object.assign({}, data.familyEvents[idx], evData);
        data.familyEvents[idx] = record;
      }
    }
    if (!record) {
      record = Object.assign({ id: uid('ev') }, evData);
      data.familyEvents.unshift(record);
    }
    commit();
    await callGas('saveEvent', record);
    return record;
  }

  async function deleteEvent(id) {
    const data = getDb();
    data.familyEvents = data.familyEvents.filter((e) => e.id !== id);
    commit();
    await callGas('deleteEvent', { id: id });
  }

  async function saveTrip(tripData) {
    const data = getDb();
    let record;
    if (tripData.id) {
      const idx = data.trips.findIndex((t) => t.id === tripData.id);
      if (idx >= 0) {
        record = Object.assign({}, data.trips[idx], tripData);
        data.trips[idx] = record;
      }
    }
    if (!record) {
      record = Object.assign({ id: uid('tr') }, tripData);
      data.trips.unshift(record);
    }
    commit();
    await callGas('saveTrip', record);
    return record;
  }

  async function deleteTrip(id) {
    const data = getDb();
    data.trips = data.trips.filter((t) => t.id !== id);
    commit();
    await callGas('deleteTrip', { id: id });
  }

  async function saveStory(storyData) {
    const data = getDb();
    let record;
    if (storyData.id) {
      const idx = data.stories.findIndex((s) => s.id === storyData.id);
      if (idx >= 0) {
        record = Object.assign({}, data.stories[idx], storyData);
        data.stories[idx] = record;
      }
    }
    if (!record) {
      record = Object.assign(
        {
          id: uid('st'),
          createdAt: new Date().toISOString().slice(0, 10),
          hearts: [],
          comments: [],
          kakaoShared: false
        },
        storyData
      );
      data.stories.unshift(record);
    }
    commit();
    await callGas('saveStory', record);
    return record;
  }

  async function deleteStory(id) {
    const data = getDb();
    data.stories = data.stories.filter((s) => s.id !== id);
    commit();
    await callGas('deleteStory', { id: id });
  }

  async function toggleStoryHeart(storyId, actorId) {
    const data = getDb();
    const st = data.stories.find((s) => s.id === storyId);
    if (!st) return null;
    st.hearts = st.hearts || [];
    const idx = st.hearts.indexOf(actorId);
    if (idx >= 0) st.hearts.splice(idx, 1);
    else st.hearts.push(actorId);
    commit();
    await callGas('toggleStoryHeart', { storyId: storyId, actorId: actorId });
    return st;
  }

  async function addStoryComment(storyId, authorName, text) {
    const data = getDb();
    const st = data.stories.find((s) => s.id === storyId);
    if (!st || !String(text || '').trim()) return null;
    st.comments = st.comments || [];
    const c = {
      id: uid('c'),
      authorName: authorName || '가족',
      text: String(text).trim(),
      createdAt: new Date().toISOString().slice(0, 10)
    };
    st.comments.push(c);
    commit();
    await callGas('addStoryComment', { storyId: storyId, comment: c });
    return st;
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  async function getOrComputeRoute(fromHomeId, toHomeId) {
    const data = getDb();
    if (fromHomeId === toHomeId) return null;
    const h1 = getHomeById(fromHomeId);
    const h2 = getHomeById(toHomeId);
    if (!h1 || !h2) return null;

    const straightKm = Math.round(haversineKm(h1.lat, h1.lng, h2.lat, h2.lng));
    const cached = data.routes.find(
      (r) =>
        (r.fromHomeId === fromHomeId && r.toHomeId === toHomeId) ||
        (r.fromHomeId === toHomeId && r.toHomeId === fromHomeId)
    );
    if (cached) {
      return Object.assign({ straightKm: straightKm, cached: true }, cached);
    }

    // Try GAS Kakao Mobility Directions if connected
    const gasRoute = await callGas('getDirections', { fromHome: h1, toHome: h2 });
    let distanceKm, durationMin;
    if (gasRoute && gasRoute.distanceKm) {
      distanceKm = gasRoute.distanceKm;
      durationMin = gasRoute.durationMin;
    } else {
      // Realistic road factor estimate when offline/demo
      distanceKm = Math.max(1, Math.round(straightKm * 1.24));
      durationMin = Math.max(5, Math.round((distanceKm / 78) * 60 + 14));
    }

    const routeRow = {
      fromHomeId: fromHomeId,
      toHomeId: toHomeId,
      distanceKm: distanceKm,
      durationMin: durationMin,
      checkedDate: new Date().toISOString().slice(0, 10)
    };
    data.routes.push(routeRow);
    commit();
    return Object.assign({ straightKm: straightKm, cached: false }, routeRow);
  }

  async function updateSettings(patch) {
    const data = getDb();
    if (patch.pin && patch.pin !== data.settings.pin) {
      patch.pinVersion = (data.settings.pinVersion || 1) + 1;
    }
    data.settings = Object.assign({}, data.settings, patch);
    commit();
    await callGas('updateSettings', data.settings);
    return data.settings;
  }

  async function saveUser(user) {
    const data = getDb();
    const cleanEmail = String(user.email || '').trim().toLowerCase();
    if (!cleanEmail) return;
    const idx = data.users.findIndex((u) => u.email.toLowerCase() === cleanEmail);
    const next = {
      email: cleanEmail,
      personId: user.personId || '',
      role: user.role || 'editor',
      name: user.name || cleanEmail
    };
    if (idx >= 0) data.users[idx] = next;
    else data.users.push(next);
    commit();
    await callGas('saveUser', next);
  }

  async function removeUser(email) {
    const data = getDb();
    data.users = data.users.filter((u) => u.email.toLowerCase() !== String(email).toLowerCase());
    commit();
    await callGas('removeUser', { email: email });
  }

  async function saveTitleRow(row) {
    const data = getDb();
    if (row.id) {
      const idx = data.titles.findIndex((t) => t.id === row.id);
      if (idx >= 0) data.titles[idx] = row;
      else data.titles.push(row);
    } else {
      row.id = uid('t');
      data.titles.push(row);
    }
    commit();
    await callGas('saveTitleRow', row);
  }

  async function saveAgeNameRow(row) {
    const data = getDb();
    const idx = data.ageNames.findIndex((a) => a.id === row.id);
    if (idx >= 0) data.ageNames[idx] = row;
    else data.ageNames.push(Object.assign({ id: uid('an') }, row));
    commit();
    await callGas('saveAgeNameRow', row);
  }

  async function saveZodiacRow(row) {
    const data = getDb();
    const idx = data.zodiac.findIndex((z) => Number(z.order) === Number(row.order));
    if (idx >= 0) data.zodiac[idx] = row;
    commit();
    await callGas('saveZodiacRow', row);
  }

  function resetDemoData() {
    db = Ieum.Seed.create();
    saveLocal(db);
    return db;
  }

  function exportBackupJson() {
    return JSON.stringify(getDb(), null, 2);
  }

  Ieum.Store = {
    loadAll: loadAll,
    getDb: getDb,
    getApprovedPeople: getApprovedPeople,
    getPendingPeople: getPendingPeople,
    getPersonById: getPersonById,
    getHomeById: getHomeById,
    getProfile: getProfile,
    toKidsSafePerson: toKidsSafePerson,
    verifyPin: verifyPin,
    verifyAdultEmail: verifyAdultEmail,
    submitIntake: submitIntake,
    approvePerson: approvePerson,
    rejectPerson: rejectPerson,
    savePerson: savePerson,
    deletePerson: deletePerson,
    saveAnniversary: saveAnniversary,
    deleteAnniversary: deleteAnniversary,
    saveEvent: saveEvent,
    deleteEvent: deleteEvent,
    saveTrip: saveTrip,
    deleteTrip: deleteTrip,
    saveStory: saveStory,
    deleteStory: deleteStory,
    toggleStoryHeart: toggleStoryHeart,
    addStoryComment: addStoryComment,
    getOrComputeRoute: getOrComputeRoute,
    haversineKm: haversineKm,
    updateSettings: updateSettings,
    saveUser: saveUser,
    removeUser: removeUser,
    saveTitleRow: saveTitleRow,
    saveAgeNameRow: saveAgeNameRow,
    saveZodiacRow: saveZodiacRow,
    resetDemoData: resetDemoData,
    exportBackupJson: exportBackupJson
  };
})(window);
