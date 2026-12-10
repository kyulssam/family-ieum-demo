(function (global) {
  'use strict';

  const Ieum = (global.Ieum = global.Ieum || {});

  function birthYear(person) {
    if (!person) return null;
    const str = person.solarBirth || person.lunarBirth;
    if (!str) return null;
    const m = String(str).match(/^(\d{4})/);
    return m ? parseInt(m[1], 10) : null;
  }

  function computeFullAge(person, todayInput) {
    if (!person) return null;
    const str = person.solarBirth || person.lunarBirth;
    if (!str) return null;
    const p = Ieum.Lunar.parseYMD(str);
    if (!p) return null;
    const today = todayInput ? new Date(todayInput) : new Date();
    let age = today.getFullYear() - p.year;
    const m = today.getMonth() + 1;
    const d = today.getDate();
    if (m < p.month || (m === p.month && d < p.day)) {
      age--;
    }
    return age;
  }

  function computeKoreanAge(person, todayInput) {
    const by = birthYear(person);
    if (!by) return null;
    const today = todayInput ? new Date(todayInput) : new Date();
    return today.getFullYear() - by + 1;
  }

  function buildIndex(people) {
    const byId = {};
    const childrenOf = {};
    (people || []).forEach((p) => {
      byId[p.id] = p;
      childrenOf[p.id] = [];
    });
    (people || []).forEach((p) => {
      if (p.fatherId && childrenOf[p.fatherId]) childrenOf[p.fatherId].push(p.id);
      if (p.motherId && childrenOf[p.motherId]) childrenOf[p.motherId].push(p.id);
    });
    return { byId: byId, childrenOf: childrenOf };
  }

  function getAncestorsWithDist(startId, byId) {
    const dist = {};
    const queue = [{ id: startId, d: 0 }];
    dist[startId] = 0;
    while (queue.length > 0) {
      const cur = queue.shift();
      const person = byId[cur.id];
      if (!person) continue;
      [person.fatherId, person.motherId].forEach((pid) => {
        if (pid && byId[pid] && dist[pid] === undefined) {
          dist[pid] = cur.d + 1;
          queue.push({ id: pid, d: cur.d + 1 });
        }
      });
    }
    return dist;
  }

  function computeBloodDistance(idA, idB, byId) {
    const ancA = getAncestorsWithDist(idA, byId);
    const ancB = getAncestorsWithDist(idB, byId);
    let best = null;
    Object.keys(ancA).forEach((aid) => {
      if (ancB[aid] !== undefined) {
        const total = ancA[aid] + ancB[aid];
        if (best === null || total < best.chon) {
          best = { lcaId: aid, dA: ancA[aid], dB: ancB[aid], chon: total };
        }
      }
    });
    return best;
  }

  function getSiblings(personId, byId, childrenOf) {
    const p = byId[personId];
    if (!p) return [];
    const sibSet = {};
    [p.fatherId, p.motherId].forEach((pid) => {
      if (pid && childrenOf[pid]) {
        childrenOf[pid].forEach((cid) => {
          if (cid !== personId) sibSet[cid] = true;
        });
      }
    });
    return Object.keys(sibSet);
  }

  function isOlder(personA, personB) {
    const yA = birthYear(personA);
    const yB = birthYear(personB);
    if (yA && yB && yA !== yB) return yA < yB;
    if (personA && personB && personA.solarBirth && personB.solarBirth) {
      return personA.solarBirth < personB.solarBirth;
    }
    return false;
  }

  function findSymbolicPath(meId, targetId, byId, childrenOf) {
    if (meId === targetId) return { path: 'SELF', nodes: [meId] };

    // BFS over typed family edges; prioritize direct sibling edges over F.C
    const visited = {};
    const queue = [{ id: meId, tokens: [], nodes: [meId] }];
    visited[meId] = true;

    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.tokens.length >= 6) continue;
      const p = byId[cur.id];
      if (!p) continue;

      const neighbors = [];
      if (p.fatherId && byId[p.fatherId]) {
        neighbors.push({ id: p.fatherId, token: 'F' });
      }
      if (p.motherId && byId[p.motherId]) {
        neighbors.push({ id: p.motherId, token: 'M' });
      }
      getSiblings(cur.id, byId, childrenOf).forEach((sid) => {
        const sp = byId[sid];
        if (sp) {
          neighbors.push({ id: sid, token: sp.gender === 'F' ? 'Z' : 'B' });
        }
      });
      if (p.spouseId && byId[p.spouseId]) {
        neighbors.push({ id: p.spouseId, token: 'S' });
      }
      (childrenOf[cur.id] || []).forEach((cid) => {
        neighbors.push({ id: cid, token: 'C' });
      });

      for (let i = 0; i < neighbors.length; i++) {
        const nb = neighbors[i];
        if (visited[nb.id]) continue;
        const nextTokens = cur.tokens.concat([nb.token]);
        const nextNodes = cur.nodes.concat([nb.id]);
        if (nb.id === targetId) {
          return { path: nextTokens.join('.'), tokens: nextTokens, nodes: nextNodes };
        }
        visited[nb.id] = true;
        queue.push({ id: nb.id, tokens: nextTokens, nodes: nextNodes });
      }
    }
    return null;
  }

  function evaluateCondition(condStr, ctx) {
    if (!condStr || condStr === '—' || condStr === '-') return true;
    const parts = String(condStr).split('&').map((s) => s.trim()).filter(Boolean);
    return parts.every((cond) => {
      switch (cond) {
        case 'myGender=M': return ctx.me.gender === 'M';
        case 'myGender=F': return ctx.me.gender === 'F';
        case 'targetGender=M': return ctx.target.gender === 'M';
        case 'targetGender=F': return ctx.target.gender === 'F';
        case 'olderThanMe': return isOlder(ctx.target, ctx.me);
        case 'youngerThanMe': return !isOlder(ctx.target, ctx.me);
        case 'olderThanParent': return ctx.refParent ? isOlder(ctx.refBlood, ctx.refParent) : false;
        case 'youngerThanParent': return ctx.refParent ? !isOlder(ctx.refBlood, ctx.refParent) : false;
        case 'married': return Boolean(ctx.refBlood && (ctx.refBlood.isMarried || ctx.refBlood.spouseId));
        case 'unmarried': return Boolean(ctx.refBlood && !ctx.refBlood.isMarried && !ctx.refBlood.spouseId);
        default: return true;
      }
    });
  }

  function matchTitleFromTable(pathInfo, me, target, byId, titlesTable) {
    if (!pathInfo || !pathInfo.path) return null;
    const tokens = pathInfo.tokens || [];
    const nodes = pathInfo.nodes || [];

    // Identify reference parent and blood relative for F.B / F.B.S conditions
    let refParent = null;
    let refBlood = target;
    if (tokens.length >= 2 && (tokens[0] === 'F' || tokens[0] === 'M')) {
      refParent = byId[nodes[1]] || null;
      if (tokens[tokens.length - 1] === 'S' && nodes.length >= 3) {
        refBlood = byId[nodes[nodes.length - 2]] || target;
      } else if (tokens.length === 2) {
        refBlood = target;
      }
    }

    const ctx = { me: me, target: target, refParent: refParent, refBlood: refBlood };
    const candidates = (titlesTable || []).filter((row) => row.path === pathInfo.path);
    // Prefer rows with more specific conditions first
    candidates.sort((a, b) => (b.condition || '').length - (a.condition || '').length);

    for (let i = 0; i < candidates.length; i++) {
      if (evaluateCondition(candidates[i].condition, ctx)) {
        return candidates[i];
      }
    }
    return null;
  }

  function buildFallbackTitle(pathInfo, me, target, byId) {
    if (!pathInfo || !pathInfo.tokens) {
      return { title: target.name, description: '가족' };
    }
    const tokens = pathInfo.tokens;
    const nodes = pathInfo.nodes;

    if (tokens.length === 1) {
      if (tokens[0] === 'C') return { title: target.name, description: target.gender === 'F' ? '딸' : '아들' };
      if (tokens[0] === 'S') return { title: target.gender === 'F' ? '아내' : '남편', description: '배우자' };
    }

    if (pathInfo.path === 'C.S') {
      return {
        title: target.gender === 'F' ? '며느리' : '사위',
        description: target.gender === 'F' ? '아들의 아내' : '딸의 남편'
      };
    }
    if (pathInfo.path === 'C.C') {
      return {
        title: target.gender === 'F' ? '손녀' : '손자',
        description: '자녀의 자녀'
      };
    }
    if (pathInfo.path === 'S.F') return { title: me.gender === 'F' ? '시아버지' : '장인어른', description: '배우자의 아버지' };
    if (pathInfo.path === 'S.M') return { title: me.gender === 'F' ? '시어머니' : '장모님', description: '배우자의 어머니' };
    if (pathInfo.path === 'S.B') return { title: me.gender === 'F' ? '도련님/아주버님' : '처남', description: '배우자의 남자 형제' };
    if (pathInfo.path === 'S.Z') return { title: me.gender === 'F' ? '아가씨/형님' : '처제/처형', description: '배우자의 여자 형제' };

    const mapWord = { F: '아빠', M: '엄마', B: '형제', Z: '자매', S: '배우자', C: '자녀' };
    const phrase = tokens.map((t, idx) => {
      if (idx === tokens.length - 1) {
        const last = byId[nodes[nodes.length - 1]];
        if (t === 'C') return last && last.gender === 'F' ? '딸' : '아들';
        if (t === 'S') return last && last.gender === 'F' ? '아내' : '남편';
      }
      return mapWord[t] || t;
    }).join('의 ');

    return {
      title: target.name,
      description: phrase
    };
  }

  // 경로 중간에 배우자(S)를 거쳐 다른 집안으로 넘어가는 지점 (예: F.Z.S.F = 고모부의 아버지)
  // 맨 앞 S(배우자 쪽)나 맨 끝 S(고모부·외숙모 같은 가족의 배우자)는 해당하지 않음
  function findSaddonBridge(tokens) {
    for (let i = 1; i < tokens.length - 1; i++) {
      if (tokens[i] === 'S') return i;
    }
    return -1;
  }

  function buildSaddonTitle(pathInfo, me, target, byId, titlesTable) {
    const tokens = pathInfo.tokens;
    const nodes = pathInfo.nodes;
    const k = findSaddonBridge(tokens);
    const anchor = byId[nodes[k + 1]];
    const subPath = { path: tokens.slice(0, k + 1).join('.'), tokens: tokens.slice(0, k + 1), nodes: nodes.slice(0, k + 2) };
    const am = matchTitleFromTable(subPath, me, anchor, byId, titlesTable);
    const anchorTitle = am ? am.callTitle : buildFallbackTitle(subPath, me, anchor, byId).title;

    const rest = tokens.slice(k + 1);
    const restNodes = nodes.slice(k + 2);
    const words = rest.map((t, i) => {
      const nodePerson = byId[restNodes[i]];
      const female = nodePerson && nodePerson.gender === 'F';
      if (t === 'F') return '아버지';
      if (t === 'M') return '어머니';
      if (t === 'B') return '남자 형제';
      if (t === 'Z') return '여자 형제';
      if (t === 'C') return female ? '딸' : '아들';
      if (t === 'S') return female ? '아내' : '남편';
      return t;
    });

    // 세대 차이: 위로 +1(F·M), 아래로 -1(C)
    const gen = tokens.reduce((g, t) => g + (t === 'F' || t === 'M' ? 1 : t === 'C' ? -1 : 0), 0);
    let title = target.name;
    if (rest.length === 1 && (rest[0] === 'F' || rest[0] === 'M')) {
      if (gen >= 2) title = '사돈 ' + (rest[0] === 'F' ? '할아버지' : '할머니');
      else title = '사돈어른';
    }
    return { title: title, description: anchorTitle + '의 ' + words.join('의 ') };
  }

  function determineSide(pathInfo, target, me) {
    if (!pathInfo || !pathInfo.tokens) return { side: 'other', sideLabel: '우리 가족' };
    const tokens = pathInfo.tokens;
    const t0 = tokens[0];
    if (pathInfo.path === 'SELF') return { side: 'nuclear', sideLabel: '나' };
    // 우리 집: 한 단계 관계(부모·형제자매·배우자·자녀)와 그 아래 자녀 계열(손주 등)
    if (tokens.length === 1 || tokens.every((t) => t === 'C')) return { side: 'nuclear', sideLabel: '우리 집' };
    if (findSaddonBridge(tokens) >= 0) return { side: 'saddon', sideLabel: '사돈' };
    if (t0 === 'F') return { side: 'paternal', sideLabel: '아빠 쪽' };
    if (t0 === 'M') return { side: 'maternal', sideLabel: '엄마 쪽' };
    if (t0 === 'S') return { side: 'inlaw', sideLabel: '배우자 쪽' };
    return { side: 'other', sideLabel: '우리 가족' };
  }

  function calculateKinship(meId, targetId, people, titlesTable, todayInput) {
    const { byId, childrenOf } = buildIndex(people);
    const me = byId[meId];
    const target = byId[targetId];
    const today = todayInput ? new Date(todayInput) : new Date();

    if (!me || !target) return null;

    const myYear = birthYear(me);
    const targetYear = birthYear(target);
    const ageDiff = myYear && targetYear ? myYear - targetYear : null; // positive = target is older
    let ageDiffLabel = '';
    if (ageDiff !== null) {
      if (ageDiff > 0) ageDiffLabel = '나보다 ' + ageDiff + '살 많아요';
      else if (ageDiff < 0) ageDiffLabel = '나보다 ' + Math.abs(ageDiff) + '살 어려요';
      else ageDiffLabel = '나랑 동갑이에요';
    }

    const fullAge = computeFullAge(target, today);
    const koreanAge = computeKoreanAge(target, today);

    if (meId === targetId) {
      return {
        chon: 0,
        chonLabel: '나',
        isAffinal: false,
        side: 'nuclear',
        sideLabel: '나',
        computedTitle: '나',
        title: '나',
        description: '바로 나예요',
        kidsSentence: '나 · ' + target.name,
        ageDiff: 0,
        ageDiffLabel: '바로 나예요',
        fullAge: fullAge,
        koreanAge: koreanAge
      };
    }

    // Check direct blood relationship
    let chon = null;
    let isAffinal = false;
    const blood = computeBloodDistance(meId, targetId, byId);

    if (blood) {
      chon = blood.chon;
    } else if (me.spouseId === targetId) {
      chon = 0;
      isAffinal = true;
    } else if (target.spouseId && byId[target.spouseId]) {
      // Blood relative's spouse (고모부, 숙모, 큰어머니 등)
      const bSpouse = computeBloodDistance(meId, target.spouseId, byId);
      if (bSpouse) {
        chon = bSpouse.chon;
        isAffinal = true;
      }
    } else if (me.spouseId && byId[me.spouseId]) {
      // Spouse's blood relative (처남, 시아버지 등)
      const sBlood = computeBloodDistance(me.spouseId, targetId, byId);
      if (sBlood) {
        chon = sBlood.chon;
        isAffinal = true;
      }
    }

    let chonLabel = '촌수 정보 없음';
    if (me.spouseId === targetId) {
      chonLabel = '무촌';
    } else if (chon !== null) {
      chonLabel = chon + '촌' + (isAffinal ? '(인척)' : '');
    }

    const pathInfo = findSymbolicPath(meId, targetId, byId, childrenOf);
    const matched = matchTitleFromTable(pathInfo, me, target, byId, titlesTable);
    const resolved = matched
      ? { title: matched.callTitle, description: matched.relationDesc }
      : pathInfo && pathInfo.tokens && findSaddonBridge(pathInfo.tokens) >= 0
      ? buildSaddonTitle(pathInfo, me, target, byId, titlesTable)
      : buildFallbackTitle(pathInfo, me, target, byId);

    const sideInfo = determineSide(pathInfo, target, me);
    if (chon === null && sideInfo.side === 'saddon') chonLabel = '사돈';
    const displayTitle = target.nickname && target.nickname.trim() ? target.nickname.trim() : resolved.title;

    // Build exact PRD kids sentence: "고모 · 3촌 · 아빠의 누나예요 · 나보다 32살 많아요"
    const descForKids = resolved.description
      ? (resolved.description.endsWith('예요') || resolved.description.endsWith('에요')
          ? resolved.description
          : resolved.description + (/[가-힣]$/.test(resolved.description)
              ? ((resolved.description.charCodeAt(resolved.description.length - 1) - 0xac00) % 28 ? '이에요' : '예요')
              : ''))
      : '';
    const sentenceParts = [displayTitle, chonLabel];
    if (descForKids) sentenceParts.push(descForKids);
    if (ageDiffLabel) sentenceParts.push(ageDiffLabel);

    return {
      path: pathInfo ? pathInfo.path : null,
      chon: chon,
      chonLabel: chonLabel,
      isAffinal: isAffinal,
      side: sideInfo.side,
      sideLabel: sideInfo.sideLabel,
      computedTitle: resolved.title,
      title: displayTitle,
      description: resolved.description || '',
      kidsSentence: sentenceParts.join(' · '),
      ageDiff: ageDiff,
      ageDiffLabel: ageDiffLabel,
      fullAge: fullAge,
      koreanAge: koreanAge
    };
  }

  Ieum.Kinship = {
    birthYear: birthYear,
    computeFullAge: computeFullAge,
    computeKoreanAge: computeKoreanAge,
    calculateKinship: calculateKinship
  };
})(window);
