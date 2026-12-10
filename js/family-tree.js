(function (global) {
  'use strict';

  // 어린이용 '가계도' 탭: '나'를 기준으로 세대별 가계도를 그리고,
  // 가족을 누르면 나에서 그 사람까지 몇 칸(촌)인지 함께 세어 보는 학습 기능.
  const Ieum = (global.Ieum = global.Ieum || {});

  const W = 100; // 가족 칸 너비
  const H = 128; // 가족 칸 높이
  const COUPLE_GAP = 14;
  const SIB_GAP = 22;
  const TREE_GAP = 34;
  const ROW_GAP = 56;
  const PAD = 18;

  const state = { selectedId: null, showSaddon: false, meId: null };

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 받침 유무에 따라 조사 고르기 (와/과, 이/가 등)
  function josa(word, withBatchim, without) {
    const s = String(word || '');
    const code = s.charCodeAt(s.length - 1);
    if (code < 0xac00 || code > 0xd7a3) return without;
    return (code - 0xac00) % 28 ? withBatchim : without;
  }

  function birthKey(p) {
    return p.solarBirth || p.lunarBirth || '9999';
  }

  // ---------- 관계 계산 ----------

  function buildIndex(people) {
    const byId = {};
    people.forEach((p) => (byId[p.id] = p));
    return byId;
  }

  // 나를 0으로, 부모 +1, 자녀 -1, 배우자 0
  function computeGenerations(meId, people, byId) {
    const gen = {};
    gen[meId] = 0;
    const queue = [meId];
    while (queue.length) {
      const id = queue.shift();
      const p = byId[id];
      const g = gen[id];
      const nexts = [];
      if (p.fatherId && byId[p.fatherId]) nexts.push([p.fatherId, g + 1]);
      if (p.motherId && byId[p.motherId]) nexts.push([p.motherId, g + 1]);
      if (p.spouseId && byId[p.spouseId]) nexts.push([p.spouseId, g]);
      people.forEach((c) => {
        if (c.fatherId === id || c.motherId === id) nexts.push([c.id, g - 1]);
        if (c.spouseId === id) nexts.push([c.id, g]);
      });
      nexts.forEach(([nid, ng]) => {
        if (gen[nid] === undefined) {
          gen[nid] = ng;
          queue.push(nid);
        }
      });
    }
    return gen;
  }

  // 위로 올라가는 길 (자신 포함): { ancestorId: [self, parent, ..., ancestor] }
  function upPaths(startId, byId) {
    const paths = {};
    paths[startId] = [startId];
    const queue = [startId];
    while (queue.length) {
      const id = queue.shift();
      const p = byId[id];
      [p.fatherId, p.motherId].forEach((pid) => {
        if (pid && byId[pid] && !paths[pid]) {
          paths[pid] = paths[id].concat([pid]);
          queue.push(pid);
        }
      });
    }
    return paths;
  }

  // 피로 이어진 가장 짧은 길: a → (위로) 공통 조상 → (아래로) b
  function bloodPath(aId, bId, byId) {
    const ua = upPaths(aId, byId);
    const ub = upPaths(bId, byId);
    let best = null;
    Object.keys(ua).forEach((anc) => {
      if (!ub[anc]) return;
      const len = ua[anc].length + ub[anc].length - 2;
      if (!best || len < best.len) best = { anc: anc, len: len };
    });
    if (!best) return null;
    const up = ua[best.anc];
    const down = ub[best.anc].slice(0, -1).reverse();
    return { nodes: up.concat(down), lcaId: best.anc, up: up.length - 1, down: down.length };
  }

  // 부모·자녀·배우자 관계를 따라가는 아무 길 (사돈처럼 촌수가 없는 경우 표시용)
  function anyPath(aId, bId, people, byId) {
    const prev = {};
    prev[aId] = null;
    const queue = [aId];
    while (queue.length) {
      const id = queue.shift();
      if (id === bId) break;
      const p = byId[id];
      const nexts = [p.fatherId, p.motherId, p.spouseId].filter((x) => x && byId[x]);
      people.forEach((c) => {
        if (c.fatherId === id || c.motherId === id || c.spouseId === id) nexts.push(c.id);
      });
      nexts.forEach((n) => {
        if (prev[n] === undefined) {
          prev[n] = id;
          queue.push(n);
        }
      });
    }
    if (prev[bId] === undefined) return null;
    const nodes = [];
    for (let cur = bId; cur !== null; cur = prev[cur]) nodes.unshift(cur);
    return nodes;
  }

  // ---------- 배치 ----------

  function layoutTree(me, people, visibleIds) {
    const byId = buildIndex(people);
    const gen = computeGenerations(me.id, people, byId);
    const V = {};
    visibleIds.forEach((id) => {
      if (gen[id] !== undefined) V[id] = true;
    });
    const inV = (id) => Boolean(id && V[id]);
    const placed = {};
    const lineSet = {}; // 나와 나의 조상들
    Object.keys(upPaths(me.id, byId)).forEach((id) => (lineSet[id] = true));

    function childrenOf(unit) {
      return people
        .filter((c) => inV(c.id) && (unit.indexOf(c.fatherId) >= 0 || unit.indexOf(c.motherId) >= 0))
        .sort((a, b) => birthKey(a).localeCompare(birthKey(b)));
    }

    function containsLine(sub) {
      if (sub.members.some((m) => lineSet[m])) return true;
      return sub.children.some(containsLine);
    }

    function build(personId, treeIdx) {
      const unit = [personId];
      placed[personId] = true;
      const sp = byId[personId].spouseId;
      if (inV(sp) && !placed[sp]) {
        unit.push(sp);
        placed[sp] = true;
      }
      const sub = { members: unit, children: [], ghosts: [], gen: gen[personId] };
      childrenOf(unit).forEach((c) => {
        if (placed[c.id]) sub.ghosts.push(c.id);
        else sub.children.push(build(c.id, treeIdx));
      });
      // 첫 번째(아빠 쪽) 나무는 나에게 이어지는 줄기를 오른쪽 끝에 둬서 엄마 쪽과 가깝게
      const line = sub.children.filter(containsLine);
      const rest = sub.children.filter((s) => !containsLine(s));
      sub.children = rest.concat(line);
      return sub;
    }

    // 맨 위 조상 묶음 찾기 (아빠 쪽 먼저)
    function rootsOf(id, seen) {
      seen = seen || {};
      if (seen[id]) return [];
      seen[id] = true;
      const p = byId[id];
      const ups = [p.fatherId, p.motherId].filter(inV);
      if (!ups.length) return [id];
      let out = [];
      ups.forEach((u) => (out = out.concat(rootsOf(u, seen))));
      return out;
    }

    const trees = [];
    function addTreesFrom(id) {
      rootsOf(id).forEach((r) => {
        if (!placed[r]) trees.push(build(r, trees.length));
      });
    }
    addTreesFrom(me.id);
    // 아직 못 놓인 가족(배우자 쪽 집안 등)
    let guard = 0;
    while (guard++ < 50) {
      const left = Object.keys(V).filter((id) => !placed[id]);
      if (!left.length) break;
      left.sort((a, b) => Math.abs(gen[a]) - Math.abs(gen[b]));
      addTreesFrom(left[0]);
      if (!placed[left[0]]) trees.push(build(left[0], trees.length));
    }

    // 폭 재기
    function unitWidth(sub) {
      return sub.members.length * W + (sub.members.length - 1) * COUPLE_GAP;
    }
    function measure(sub) {
      sub.children.forEach(measure);
      const cw = sub.children.reduce((s, c) => s + c.width, 0) + Math.max(0, sub.children.length - 1) * SIB_GAP;
      sub.unitW = unitWidth(sub);
      sub.childW = cw;
      sub.width = Math.max(sub.unitW, cw);
    }

    const pos = {}; // id -> { x, gen }
    const units = [];
    function assign(sub, left) {
      let unitLeft;
      if (sub.children.length) {
        let cx = left + Math.max(0, (sub.unitW - sub.childW) / 2);
        sub.children.forEach((c) => {
          assign(c, cx);
          cx += c.width + SIB_GAP;
        });
        if (sub.childW >= sub.unitW) {
          const first = sub.children[0];
          const last = sub.children[sub.children.length - 1];
          const center = (first.cx + last.cx) / 2;
          unitLeft = Math.max(left, Math.min(center - sub.unitW / 2, left + sub.width - sub.unitW));
        } else {
          unitLeft = left;
        }
      } else {
        unitLeft = left;
      }
      sub.members.forEach((m, i) => {
        pos[m] = { x: unitLeft + i * (W + COUPLE_GAP), gen: sub.gen };
      });
      sub.cx = unitLeft + sub.unitW / 2;
      units.push(sub);
    }

    function collect(sub, out) {
      sub.members.forEach((m) => out.push(m));
      sub.children.forEach((c) => collect(c, out));
      return out;
    }

    const rowRight = {}; // gen -> 가장 오른쪽 끝
    trees.forEach((t, i) => {
      measure(t);
      assign(t, 0);
      const ids = collect(t, []);
      let offset = null;
      if (i > 0) {
        ids.forEach((id) => {
          const g = pos[id].gen;
          if (rowRight[g] !== undefined) {
            const need = rowRight[g] + TREE_GAP - pos[id].x;
            offset = offset === null ? need : Math.max(offset, need);
          }
        });
        if (offset === null) {
          offset = Math.max.apply(null, Object.keys(rowRight).map((g) => rowRight[g])) + TREE_GAP;
        }
      } else offset = 0;
      ids.forEach((id) => {
        pos[id].x += offset;
        const g = pos[id].gen;
        rowRight[g] = Math.max(rowRight[g] === undefined ? -Infinity : rowRight[g], pos[id].x + W);
      });
    });

    // 다른 나무에 이미 놓인 자녀(예: 엄마)가 있으면 부모 묶음을 그쪽으로 당기기
    units.forEach((u) => {
      if (!u.ghosts.length) return;
      const kids = u.ghosts.concat(u.children.map((c) => c.members[0]));
      const xs = kids.map((k) => pos[k].x + W / 2);
      const desired = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
      const uLeft = pos[u.members[0]].x;
      const uRight = pos[u.members[u.members.length - 1]].x + W;
      let shift = desired - (uLeft + uRight) / 2;
      const g = pos[u.members[0]].gen;
      Object.keys(pos).forEach((id) => {
        if (u.members.indexOf(id) >= 0 || pos[id].gen !== g) return;
        const ox = pos[id].x;
        if (shift < 0 && ox + W <= uLeft) shift = Math.max(shift, ox + W + SIB_GAP - uLeft);
        if (shift > 0 && ox >= uRight) shift = Math.min(shift, ox - SIB_GAP - uRight);
      });
      if ((shift < 0 && desired < (uLeft + uRight) / 2) || (shift > 0 && desired > (uLeft + uRight) / 2)) {
        u.members.forEach((m) => (pos[m].x += shift));
      }
    });

    // 정리: 좌표를 0부터, 세대를 줄 번호로
    const ids = Object.keys(pos);
    const minX = Math.min.apply(null, ids.map((id) => pos[id].x));
    const maxGen = Math.max.apply(null, ids.map((id) => pos[id].gen));
    const minGen = Math.min.apply(null, ids.map((id) => pos[id].gen));
    ids.forEach((id) => {
      pos[id].x = pos[id].x - minX + PAD;
      pos[id].y = (maxGen - pos[id].gen) * (H + ROW_GAP) + PAD;
    });
    const width = Math.max.apply(null, ids.map((id) => pos[id].x + W)) + PAD;
    const height = (maxGen - minGen + 1) * (H + ROW_GAP) - ROW_GAP + PAD * 2;
    return { pos: pos, units: units, width: width, height: height };
  }

  function buildLines(layout) {
    const pos = layout.pos;
    const segs = [];
    const avatarY = (id) => pos[id].y + 36;
    layout.units.forEach((u) => {
      const ms = u.members.filter((m) => pos[m]);
      if (!ms.length) return;
      let jx;
      let jy;
      if (ms.length === 2) {
        const a = pos[ms[0]];
        const b = pos[ms[1]];
        const y = avatarY(ms[0]);
        segs.push([a.x + W, y, b.x, y]);
        jx = (a.x + W + b.x) / 2;
        jy = y;
      } else {
        jx = pos[ms[0]].x + W / 2;
        jy = pos[ms[0]].y + H;
      }
      const kids = u.ghosts.concat(u.children.map((c) => c.members[0])).filter((k) => pos[k]);
      if (!kids.length) return;
      const childTop = Math.min.apply(null, kids.map((k) => pos[k].y));
      const barY = childTop - ROW_GAP / 2;
      const xs = kids.map((k) => pos[k].x + W / 2);
      segs.push([jx, jy, jx, barY]);
      segs.push([Math.min(jx, Math.min.apply(null, xs)), barY, Math.max(jx, Math.max.apply(null, xs)), barY]);
      kids.forEach((k) => segs.push([pos[k].x + W / 2, barY, pos[k].x + W / 2, pos[k].y]));
    });
    return segs;
  }

  // ---------- 촌수 설명 ----------

  function explain(me, target, people, byId, titleOf) {
    const t = titleOf(target.id);
    if (target.id === me.id) {
      return { kind: 'me', steps: [], text: '' };
    }
    if (me.spouseId === target.id) {
      return {
        kind: 'spouse',
        steps: [{ id: target.id, mark: '+' }],
        head: t + ' · 무촌',
        tip: '부부는 촌수를 세지 않아요. 가장 가까운 사이라서 "무촌"이라고 해요.'
      };
    }
    const bp = bloodPath(me.id, target.id, byId);
    if (bp) {
      const n = bp.nodes.length - 1;
      const steps = bp.nodes.slice(1).map((id, i) => ({ id: id, mark: String(i + 1) }));
      let tip;
      if (n === 1) {
        tip = bp.up === 1
          ? '부모님과 나는 바로 한 칸이라 1촌이에요.'
          : '나와 내 아이는 바로 한 칸이라 1촌이에요.';
      } else if (bp.down === 0) {
        tip = '위로 한 칸 올라갈 때마다 1촌씩 늘어나요. ' + n + '칸 올라가서 ' + n + '촌이에요.';
      } else if (bp.up === 0) {
        tip = '아래로 한 칸 내려갈 때마다 1촌씩 늘어나요. ' + n + '칸 내려가서 ' + n + '촌이에요.';
      } else {
        const lcaTitle = titleOf(bp.lcaId);
        tip = lcaTitle + '까지 ' + bp.up + '칸 올라갔다가 ' + bp.down + '칸 내려와요. ' +
          bp.up + ' + ' + bp.down + ' = ' + n + '촌이에요.';
      }
      return { kind: 'blood', steps: steps, head: t + ' · ' + n + '촌', tip: tip };
    }
    // 가족의 배우자 (고모부, 외숙모 등)
    if (target.spouseId && byId[target.spouseId]) {
      const sp = bloodPath(me.id, target.spouseId, byId);
      if (sp) {
        const n = sp.nodes.length - 1;
        const spTitle = titleOf(target.spouseId);
        const steps = sp.nodes.slice(1).map((id, i) => ({ id: id, mark: String(i + 1) }));
        steps.push({ id: target.id, mark: '+' });
        return {
          kind: 'affinal',
          steps: steps,
          head: t + ' · ' + n + '촌 (인척)',
          tip: spTitle + josa(spTitle, '과', '와') + ' 결혼해서 우리 가족이 됐어요. 피로 이어지진 않았지만 ' +
            spTitle + josa(spTitle, '과', '와') + ' 같은 ' + n + '촌으로 세고, "인척"이라고 불러요.'
        };
      }
    }
    // 배우자의 가족 (장인, 시어머니 등)
    if (me.spouseId && byId[me.spouseId]) {
      const sp = bloodPath(me.spouseId, target.id, byId);
      if (sp) {
        const n = sp.nodes.length - 1;
        const steps = [{ id: me.spouseId, mark: '+' }].concat(
          sp.nodes.slice(1).map((id, i) => ({ id: id, mark: String(i + 1) }))
        );
        return {
          kind: 'inlaw',
          steps: steps,
          head: t + ' · ' + n + '촌 (인척)',
          tip: '배우자의 가족이에요. 배우자에게서 ' + n + '칸이라 ' + n + '촌으로 세고, "인척"이라고 불러요.'
        };
      }
    }
    const path = anyPath(me.id, target.id, people, byId) || [me.id, target.id];
    return {
      kind: 'saddon',
      steps: path.slice(1).map((id) => ({ id: id, mark: '' })),
      head: t + ' · 사돈',
      tip: '결혼으로 이어진 다른 집안 가족이에요. 이렇게 먼 사이는 촌수를 세지 않고 "사돈"이라고 불러요.'
    };
  }

  // ---------- 그리기 ----------

  function sideClass(kin, isMe) {
    if (isMe) return 'tree-node-me';
    if (!kin) return 'tree-node-nuclear';
    if (kin.side === 'paternal') return 'tree-node-paternal';
    if (kin.side === 'maternal') return 'tree-node-maternal';
    if (kin.side === 'saddon') return 'tree-node-saddon';
    if (kin.side === 'inlaw') return 'tree-node-inlaw';
    return 'tree-node-nuclear';
  }

  function render(container, me, opts) {
    opts = opts || {};
    if (state.meId !== me.id) {
      state.meId = me.id;
      state.selectedId = null;
    }
    const db = Ieum.Store.getDb();
    const today = new Date();
    const people = Ieum.Store.getApprovedPeople().map(Ieum.Store.toKidsSafePerson);
    const byId = buildIndex(people);
    if (!byId[me.id]) return;
    const kins = {};
    people.forEach((p) => {
      if (p.id !== me.id) kins[p.id] = Ieum.Kinship.calculateKinship(me.id, p.id, people, db.titles, today);
    });
    const titleOf = (id) => {
      if (id === me.id) return '나';
      const k = kins[id];
      if (!k) return byId[id].name;
      // 호칭이 따로 없어 이름이 나오는 경우(내 아들·딸 등)는 짧은 관계말로
      if (k.title === byId[id].name && k.description && k.description.length <= 4) return k.description;
      return k.title;
    };
    const hasSaddon = Object.keys(kins).some((id) => kins[id] && kins[id].side === 'saddon');
    const visible = people
      .filter((p) => p.id === me.id || !kins[p.id] || kins[p.id].side !== 'saddon' || state.showSaddon)
      .map((p) => p.id);

    const layout = layoutTree(me, people, visible);
    const segs = buildLines(layout);

    let highlight = null;
    if (state.selectedId && byId[state.selectedId] && layout.pos[state.selectedId]) {
      highlight = explain(me, byId[state.selectedId], people, byId, titleOf);
    } else {
      state.selectedId = null;
    }
    const marks = {};
    const onPath = {};
    if (highlight) {
      onPath[me.id] = true;
      highlight.steps.forEach((s) => {
        marks[s.id] = s.mark;
        onPath[s.id] = true;
      });
    }

    const nodesHtml = Object.keys(layout.pos)
      .map((id) => {
        const p = byId[id];
        const k = kins[id];
        const isMe = id === me.id;
        const pt = layout.pos[id];
        const chon = isMe ? '' : k ? (k.side === 'saddon' ? '사돈' : k.chonLabel === '촌수 정보 없음' ? '' : k.chonLabel) : '';
        const dim = highlight && !onPath[id];
        const selected = state.selectedId === id;
        return (
          '<button type="button" class="tree-node ' + sideClass(k, isMe) +
          (dim ? ' tree-node-dim' : '') + (selected ? ' tree-node-selected' : '') + (p.isDeceased ? ' tree-node-deceased' : '') +
          '" data-tree-id="' + id + '" style="left:' + pt.x + 'px;top:' + pt.y + 'px;width:' + W + 'px;height:' + H + 'px" aria-label="' +
          esc(titleOf(id) + ' ' + p.name) + '">' +
          (marks[id] ? '<span class="tree-step">' + esc(marks[id]) + '</span>' : '') +
          '<img src="' + Ieum.Art.getPersonPhotoUrl(p) + '" alt="" class="tree-photo avatar-circle">' +
          '<span class="tree-title">' + esc(titleOf(id)) + '</span>' +
          '<span class="tree-name">' + esc(p.name) + (p.isDeceased ? ' · 하늘나라' : '') + '</span>' +
          (chon ? '<span class="tree-chon">' + esc(chon) + '</span>' : '') +
          '</button>'
        );
      })
      .join('');

    const linesSvg =
      '<svg class="tree-lines" width="' + layout.width + '" height="' + layout.height + '" aria-hidden="true">' +
      segs.map((s) => '<line x1="' + s[0] + '" y1="' + s[1] + '" x2="' + s[2] + '" y2="' + s[3] + '"/>').join('') +
      '</svg>';

    let panel;
    if (!highlight) {
      panel =
        '<div class="kids-card p-4 flex items-start gap-3">' +
        '  <div class="text-2xl">👆</div>' +
        '  <div><div class="text-base font-bold">가족 얼굴을 눌러 보세요</div>' +
        '  <div class="text-sm text-[#6b6d70] mt-1">나에서 그 사람까지 몇 칸을 지나가는지 번호로 세어 줘요. 한 칸이 1촌이에요!</div></div>' +
        '</div>';
    } else if (highlight.kind === 'me') {
      panel =
        '<div class="kids-card p-4"><div class="text-lg font-bold">바로 나예요!</div>' +
        '<div class="text-sm text-[#6b6d70] mt-1">다른 가족을 눌러서 나와 몇 촌인지 세어 봐요. 위나 아래로 한 칸 갈 때마다 1촌씩 늘어나요.</div></div>';
    } else {
      const t = byId[state.selectedId];
      const k = kins[state.selectedId];
      const chain =
        '<span class="tree-chip">나</span>' +
        highlight.steps
          .map(
            (s) =>
              '<span class="tree-arrow">→</span><span class="tree-chip">' +
              (s.mark ? '<b class="tree-chip-num">' + esc(s.mark) + '</b>' : '') +
              esc(titleOf(s.id)) + (s.mark === '+' ? ' (결혼)' : '') + '</span>'
          )
          .join('');
      panel =
        '<div class="kids-card p-4 space-y-3">' +
        '  <div class="flex items-start gap-3">' +
        '    <img src="' + Ieum.Art.getPersonPhotoUrl(t) + '" alt="" class="w-16 h-16 avatar-circle border-4 border-[#f3f5f7]">' +
        '    <div class="flex-1 min-w-0">' +
        '      <div class="text-xl font-bold">' + esc(highlight.head) + '</div>' +
        '      <div class="text-sm text-[#6b6d70] mt-0.5">' + esc(t.name) + (k && k.description ? ' · ' + esc(k.description) : '') + '</div>' +
        '    </div>' +
        '  </div>' +
        '  <div class="flex flex-wrap items-center gap-1.5">' + chain + '</div>' +
        '  <div class="tree-tip">💡 ' + esc(highlight.tip) + '</div>' +
        '  <div class="flex flex-wrap gap-2">' +
        '    <button type="button" class="pill-btn pill-btn-kids text-sm px-4" id="treeSpeak">🔊 불러보기</button>' +
        '    <button type="button" class="pill-btn pill-btn-kids-outline text-sm px-4" id="treeDetail">더 보기</button>' +
        (t.isDeceased ? '' : '    <button type="button" class="pill-btn pill-btn-kids-outline text-sm px-4" id="treeReroot">🔄 ' + esc(t.name) + ' 기준으로 보기</button>') +
        '  </div>' +
        '</div>';
    }

    container.innerHTML =
      '<div class="space-y-3">' +
      '  <div class="flex flex-wrap items-center justify-between gap-2">' +
      '    <div class="flex flex-wrap gap-1.5 text-xs">' +
      '      <span class="badge-pill tree-legend-paternal">아빠 쪽</span>' +
      '      <span class="badge-pill tree-legend-nuclear">우리 집</span>' +
      '      <span class="badge-pill tree-legend-me">나</span>' +
      '      <span class="badge-pill tree-legend-maternal">엄마 쪽</span>' +
      '    </div>' +
      (hasSaddon
        ? '    <label class="flex items-center gap-2 text-sm font-bold cursor-pointer"><input type="checkbox" id="treeSaddon" ' +
          (state.showSaddon ? 'checked' : '') + ' class="w-4 h-4"> 사돈도 보기</label>'
        : '') +
      '  </div>' +
      '  <div class="kids-card tree-scroll" id="treeScroll">' +
      '    <div class="tree-canvas" style="width:' + layout.width + 'px;height:' + layout.height + 'px">' + linesSvg + nodesHtml + '</div>' +
      '  </div>' +
      '  <div id="treePanel">' + panel + '</div>' +
      '</div>';

    const scroll = container.querySelector('#treeScroll');
    const focusId = state.selectedId || me.id;
    if (layout.pos[focusId]) {
      const target = layout.pos[focusId].x + W / 2 - scroll.clientWidth / 2;
      scroll.scrollLeft = Math.max(0, target);
    }

    container.querySelectorAll('[data-tree-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-tree-id');
        state.selectedId = state.selectedId === id && id !== me.id ? null : id;
        const keep = scroll.scrollLeft;
        render(container, me, opts);
        const sc = container.querySelector('#treeScroll');
        if (sc) sc.scrollLeft = keep;
        const pn = container.querySelector('#treePanel');
        if (pn && pn.getBoundingClientRect().top > global.innerHeight - 80) pn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });
    const sad = container.querySelector('#treeSaddon');
    if (sad) {
      sad.addEventListener('change', () => {
        state.showSaddon = sad.checked;
        render(container, me, opts);
      });
    }
    const speak = container.querySelector('#treeSpeak');
    if (speak && opts.speak) speak.addEventListener('click', () => opts.speak(titleOf(state.selectedId)));
    const detail = container.querySelector('#treeDetail');
    if (detail && opts.onDetail) detail.addEventListener('click', () => opts.onDetail(state.selectedId));
    const reroot = container.querySelector('#treeReroot');
    if (reroot && opts.onReroot) {
      reroot.addEventListener('click', () => {
        const id = state.selectedId;
        state.selectedId = null;
        opts.onReroot(id);
      });
    }
  }

  Ieum.FamilyTree = {
    render: render,
    _layout: layoutTree,
    _bloodPath: bloodPath
  };
})(window);
