const ASSET_LABELS = {
  'loan_bien_factions_animated.gif': 'Bảng 3 Phe Loạn Biển (Động)',
  'anim_admiral.gif': 'Vai: Đô Đốc (Động)',
  'anim_officer.gif': 'Vai: Sĩ Quan (Động)',
  'anim_pirate.gif': 'Vai: Hải Tặc (Động)',
  'anim_corsair.gif': 'Vai: Lính Đánh Thuê (Động)',
  'loan_bien_factions_panel.png': 'Bảng 3 Phe (Bản cũ)',
  'loan_bien_factions_v2.png': 'Bảng 3 Phe v2 (Tĩnh)',
  'loan_bien_logo_concepts.png': 'Logo Loạn Biển (Tổng hợp)',
  'loan_bien_mascot_logos.png': 'Logo Linh Vật (Tổng hợp)',
  'logo_concept_a_wheel.png': 'Logo Mẫu A — Bánh Lái',
  'logo_concept_b_shield.png': 'Logo Mẫu B — Khiên',
  'logo_concept_c_pixel.png': 'Logo Mẫu C — Pixel',
  'mascot_ace_skull_64.png': 'Linh Vật Đầu Lâu Át 64px',
  'bai_thu_thin_card.png': 'Bài Thú: Thìn — Lá bài (#12)',
  'bai_thu_thin_portrait.png': 'Bài Thú: Thìn — Chân dung tròn',
};

function getAssetLabel(name) {
  if (ASSET_LABELS[name]) return ASSET_LABELS[name];
  const stem = name.replace(/\.(gif|png)$/i, '');
  const foundChar = state.characters.find((c) => c.id === stem);
  if (foundChar) return `${foundChar.name} ${name.endsWith('.gif') ? '(GIF động)' : '(PNG tĩnh)'}`;
  return name;
}

const REVIEWING_FILES = new Set([
  'dc_canyon_kid.gif',
  'dc_bella_dusk.gif',
  'dc_blank_bill.gif',
  'dc_gambler_chuck.gif',
  'dc_doc_holiday.gif',
  'dc_mirage_elena.gif',
  'dc_gravedigger_greg.gif',
  'dc_tracker_herb.gif',
  'bai_thu_thin_card.png',
  'bai_thu_thin_portrait.png',
]);

const APPROVED_FILES = new Set([
  'base_iron_bart.gif',
  'base_ace_jack.gif',
  'base_twin_janet.gif',
  'base_dust_stranger.gif',
  'base_pickpocket_jesse.gif',
  'base_ironclad_jules.gif',
  'base_sharp_carl.gif',
  'base_lucky_earl.gif',
  'base_ghost_paul.gif',
  'base_vulture_pedro.gif',
  'base_hawk_rose.gif',
  'base_doc_sid.gif',
  'base_heavy_slab.gif',
  'base_empty_suzy.gif',
  'base_crow_sam.gif',
  'base_wild_willy.gif',
  'anim_admiral.gif',
  'anim_officer.gif',
  'anim_pirate.gif',
  'anim_corsair.gif',
  'loan_bien_factions_animated.gif',
]);

const state = {
  tab: 'assets', // assets | chars | cards
  assetFilter: 'all', // all | approved | review | chars | effects
  roles: [],
  characters: [],
  cards: [],
  assets: { characters: [], effects: [] },
  reviews: {}, // { [filename]: { status: 'approved'|'rejected'|'review', note, updatedAt } }
  reviewBoxOpen: false,
  search: '',
  zoom: 3,
  grid: false,
  speed: 1,
  selectedChar: null,
  selectedCard: null,
  selectedAsset: null, // { kind, name, url }
  tableMode: false,
  tablePortrait: false,
  tableZoom: 1,
  tableSeats: 6,
  selectedHandIdx: null,
  discardCard: null,
  discardHistory: [],
  fateCheck: null,
  tableSkin: 'ocean', // ocean | ghost | noel
  deckCount: 80,
  isShuffling: false,
  rollRound: 1,
  rollModal: null, // { spinning, role, char }
  myRoll: null,    // { role, char }
  soundOn: true,
  voiceDemo: false,
  lastEvent: { icon: '/assets/platform/icons/anchor.png', text: 'Chọn bài rồi bấm mục tiêu để thử bắn đạn & âm thanh!' },
};

// #10 Synthesized Web Audio Foley + Mobile Haptics
let audioCtx = null;
function playFoley(kind) {
  if (!state.soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    if (kind === 'card') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now); osc.stop(now + 0.07);
    } else if (kind === 'cannon') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.24);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now); osc.stop(now + 0.27);
      navigator.vibrate?.(45);
    } else if (kind === 'chime') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(990, now + 0.16);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now); osc.stop(now + 0.21);
    } else if (kind === 'boom') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(96, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.34);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.start(now); osc.stop(now + 0.37);
      navigator.vibrate?.([50, 30, 80]);
    }
  } catch {}
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window._t);
  window._t = setTimeout(() => { el.style.display = 'none'; }, 2600);
}

function getReviewStatus(name) {
  const entry = state.reviews[name];
  if (entry && entry.status) return entry.status;
  if (REVIEWING_FILES.has(name)) return 'review';
  if (APPROVED_FILES.has(name)) return 'approved';
  return 'none';
}

function getSortedAssets() {
  const rankOf = (a) => {
    const st = getReviewStatus(a.name);
    if (st === 'rejected') return 0; // Cần sửa lên đầu
    if (st === 'review') return 1;   // Đang duyệt
    if (st === 'approved') return 2; // Đã chốt
    if ((a.name.startsWith('base_') || a.name.startsWith('dc_')) && a.name.endsWith('.gif')) return 3;
    if (a.kind === 'characters' && a.name.endsWith('.png')) return 5;
    return 4;
  };
  return [
    ...state.assets.effects.map((a) => ({ ...a, kind: 'effects' })),
    ...state.assets.characters.map((a) => ({ ...a, kind: 'characters' })),
  ].sort((a, b) => rankOf(a) - rankOf(b) || a.name.localeCompare(b.name));
}

function buildReviewReportText() {
  const approved = [];
  const rejected = [];
  const pending = [];
  for (const a of getSortedAssets()) {
    const st = getReviewStatus(a.name);
    const note = state.reviews[a.name]?.note || '';
    if (st === 'approved' && state.reviews[a.name]) approved.push(a.name);
    else if (st === 'rejected') rejected.push(note ? `  • ${a.name}: ${note}` : `  • ${a.name}`);
    else if (st === 'review') pending.push(a.name);
  }
  const lines = ['Kết quả duyệt asset (Studio :8081):'];
  if (rejected.length) lines.push(`- ✕ CẦN SỬA (${rejected.length}):`, ...rejected);
  if (approved.length) lines.push(`- ✓ CHỐT MỚI (${approved.length}): ${approved.join(', ')}`);
  if (pending.length) lines.push(`- ⏳ CHƯA DUYỆT (${pending.length}): ${pending.join(', ')}`);
  if (lines.length === 1) lines.push('Chưa có thay đổi duyệt nào.');
  return lines.join('\n');
}

async function submitReview(filename, status, note = '', autoNext = true) {
  const res = await fetch('/api/review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, status, note }),
  }).then((r) => r.json());
  if (!res.ok) return toast(res.error || 'Lỗi lưu duyệt');
  state.reviews = res.reviews || {};
  state.reviewBoxOpen = false;
  const label = status === 'approved' ? '✓ Đã CHỐT' : status === 'rejected' ? '✕ Đã đánh dấu CẦN SỬA' : '↺ Đã đặt lại';
  toast(`${label}: ${filename}`);
  if (autoNext && (status === 'approved' || status === 'rejected')) {
    const next = getSortedAssets().find((a) => a.name !== filename && getReviewStatus(a.name) === 'review');
    if (next) {
      selectAsset(next);
      return;
    }
  }
  renderMeta();
  renderLeft();
}

async function copyReviewReport() {
  const txt = buildReviewReportText();
  try {
    await navigator.clipboard.writeText(txt);
    toast('📋 Đã copy báo cáo duyệt — Ctrl+V vào Chat!');
  } catch {
    toast('Không copy tự động được — xem console.');
    console.log(txt);
  }
}

async function loadAll() {
  const [cRes, aRes, cardRes, revRes] = await Promise.all([
    fetch('/api/characters').then((r) => r.json()),
    fetch('/api/assets').then((r) => r.json()),
    fetch('/api/cards').then((r) => r.json()),
    fetch('/api/reviews').then((r) => r.json()).catch(() => ({ reviews: {} })),
  ]);
  state.roles = cRes.roles || [];
  state.characters = cRes.characters || [];
  state.cards = cardRes.cards || [];
  state.assets = { characters: aRes.characters || [], effects: aRes.effects || [] };
  state.reviews = revRes.reviews || {};
  renderLeft();
  // Auto-load the approved 3-faction animated panel on first load
  if (!state.selectedAsset) {
    const panel = state.assets.effects.find((a) => a.name === 'loan_bien_factions_animated.gif');
    const admiral = state.assets.characters.find((a) => a.name === 'anim_admiral.gif');
    if (panel) {
      state.zoom = 1;
      document.querySelectorAll('[data-zoom]').forEach((x) => x.classList.toggle('active', x.dataset.zoom === '1'));
      selectAsset({ kind: 'effects', name: panel.name, url: panel.url });
    } else if (admiral) {
      selectAsset({ kind: 'characters', name: admiral.name, url: admiral.url });
    }
  }
}

function renderLeft() {
  const list = document.getElementById('left-list');
  const q = state.search.trim().toLowerCase();

  if (state.tab === 'cards') {
    const filtered = state.cards.filter((c) => {
      if (!q) return true;
      return `${c.id} ${c.nameVi || ''} ${c.expansion || ''} ${c.category || ''} ${c.groupVi || ''}`.toLowerCase().includes(q);
    });
    const baseTotal = state.cards.filter((c) => c.expansion === 'base').reduce((s, c) => s + (c.count || 1), 0);
    const painted = state.cards.filter((c) => c.hasArt).length;
    const summary = `<div style="padding:4px 6px 8px;font-size:11px;color:var(--muted);display:flex;justify-content:space-between"><span>Đã vẽ: <b style="color:var(--gold)">${painted}/${state.cards.length}</b></span><span>Bộ gốc: <b style="color:var(--gold)">${baseTotal} lá</b></span></div>`;
    const groupMeta = [
      { key: 'lenh', label: 'LỆNH', color: '#d94c4c', desc: 'Đánh ra là có tác dụng ngay, xong thì bỏ.' },
      { key: 'phao', label: 'PHÁO', color: '#3a82d6', desc: 'Để trước mặt, giúp Khai Hỏa xa hơn. Chỉ giữ 1 lá.' },
      { key: 'trang_bi', label: 'TRANG BỊ', color: '#d89e2a', desc: 'Để trước mặt, giữ được nhiều lá.' },
      { key: 'muu', label: 'MƯU', color: '#8854c0', desc: 'Gài trước mặt người khác để hại họ.' },
    ];
    const renderCardRow = (c) => `
      <div class="item-row ${state.selectedCard?.id === c.id ? 'active' : ''}" data-card="${c.id}" style="display:flex;align-items:center;gap:9px">
        ${c.artUrl
          ? `<img src="${c.artUrl}" width="34" height="34" style="image-rendering:pixelated;border-radius:6px;background:#1a2232;border:1px solid #354159;flex-shrink:0" alt="" />`
          : `<div style="width:34px;height:34px;border-radius:6px;background:#101520;border:1px dashed #333d52;display:grid;place-items:center;font-size:10px;color:#64748b;flex-shrink:0">?</div>`}
        <div style="flex:1;min-width:0">
          <div class="t">
            <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${c.nameVi}</span>
            <span style="color:var(--gold);font-size:10.5px;flex-shrink:0">×${c.count || 1}</span>
          </div>
          <div class="s" style="line-height:1.28">${c.descriptionVi || `${c.expansion || 'base'} · ${c.category || 'card'}`}</div>
        </div>
      </div>
    `;
    const sections = [];
    for (const gm of groupMeta) {
      const items = filtered.filter((c) => c.expansion === 'base' && c.group === gm.key);
      if (!items.length) continue;
      const qty = items.reduce((s, c) => s + (c.count || 1), 0);
      sections.push(`<div style="margin:6px 2px 4px;display:flex;align-items:center;gap:6px"><span style="background:${gm.color};color:#fff;font-size:9.5px;font-weight:900;padding:2px 6px;border-radius:4px">${gm.label}</span><span style="font-size:10px;color:var(--muted)">${qty} lá · ${gm.desc}</span></div>`);
      sections.push(...items.map(renderCardRow));
    }
    const exps = filtered.filter((c) => c.expansion !== 'base');
    if (exps.length) {
      sections.push(`<div style="margin:10px 2px 4px;display:flex;align-items:center;gap:6px"><span style="background:#2ea89a;color:#05201d;font-size:9.5px;font-weight:900;padding:2px 6px;border-radius:4px">MỞ RỘNG</span><span style="font-size:10px;color:var(--muted)">${exps.length} định nghĩa</span></div>`);
      sections.push(...exps.map(renderCardRow));
    }
    list.innerHTML = summary + (sections.join('') || '<div class="muted" style="padding:12px">Không tìm thấy lá bài.</div>');
    list.querySelectorAll('[data-card]').forEach((el) => el.addEventListener('click', () => {
      const card = state.cards.find((x) => x.id === el.dataset.card);
      state.selectedCard = card;
      document.getElementById('char-meta').innerHTML = `
        <div style="font-weight:800;font-size:14px">${card.nameVi} <span style="color:var(--gold)">×${card.count || 1}</span></div>
        <div style="color:var(--gold);font-size:12px">Gói: ${card.expansion || 'base'} • Loại: ${card.category || 'card'}</div>
        <div class="muted">${card.effectVi || card.descriptionVi || 'Chưa có mô tả chi tiết.'}</div>
      `;
      if (card.artUrl) {
        if (state.tableMode) {
          state.discardCard = card;
          renderTabletop2D();
        } else {
          state.zoom = 4;
          document.querySelectorAll('[data-zoom]').forEach((x) => x.classList.toggle('active', x.dataset.zoom === '4'));
          selectAsset({ kind: 'cards', name: `${card.id}.png`, url: card.artUrl });
        }
      }
      renderLeft();
    }));
    return;
  }

  if (state.tab === 'chars') {
    const roleRows = state.roles
      .filter((r) => !q || r.nameVi.toLowerCase().includes(q))
      .map((r) => `
        <div class="item-row" data-role="${r.id}">
          <div class="t"><span>${r.nameVi}</span><span style="color:var(--gold)">Vai</span></div>
          <div class="s">${r.winConditionVi}</div>
        </div>
      `);
    const charRows = state.characters
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.expansion.toLowerCase().includes(q))
      .map((c) => {
        const isBase = c.expansion === 'base';
        const thumb = isBase ? `<img src="/assets/games/loan-bien/characters/${c.id}.webp" width="36" height="36" style="image-rendering:pixelated;flex-shrink:0" alt="${c.name}" />` : '';
        return `
        <div class="item-row ${state.selectedChar?.id === c.id ? 'active' : ''}" data-char="${c.id}" style="display:flex;align-items:center;gap:8px">
          ${thumb}
          <div style="flex:1;min-width:0">
            <div class="t"><span>${c.name}</span><span style="color:var(--muted)">${c.maxHp} máu</span></div>
            <div class="s">${c.expansion}</div>
          </div>
        </div>`;
      });
    list.innerHTML = [...roleRows, ...charRows].join('') || '<div class="muted" style="padding:12px">Không tìm thấy.</div>';
    list.querySelectorAll('[data-char]').forEach((el) => el.addEventListener('click', () => {
      state.selectedChar = state.characters.find((c) => c.id === el.dataset.char);
      if (state.selectedChar && state.selectedChar.expansion === 'base') {
        const url = `/assets/games/loan-bien/characters/${state.selectedChar.id}.webp`;
        if (state.tableMode) setTableMode(false);
        selectAsset({ kind: 'characters', name: `${state.selectedChar.id}.gif`, url });
      }
      renderMeta();
      renderLeft();
    }));
    list.querySelectorAll('[data-role]').forEach((el) => el.addEventListener('click', () => {
      const r = state.roles.find((x) => x.id === el.dataset.role);
      document.getElementById('char-meta').innerHTML = `<b>${r.nameVi}</b><div class="muted">${r.winConditionVi}</div>`;
    }));
  } else {
    const all = getSortedAssets();
    const cntReview = all.filter((a) => getReviewStatus(a.name) === 'review').length;
    const cntRejected = all.filter((a) => getReviewStatus(a.name) === 'rejected').length;
    const cntApproved = all.filter((a) => getReviewStatus(a.name) === 'approved').length;

    const matchFilter = (a) => {
      const st = getReviewStatus(a.name);
      if (state.assetFilter === 'review') return st === 'review';
      if (state.assetFilter === 'rejected') return st === 'rejected';
      if (state.assetFilter === 'approved') return st === 'approved';
      if (state.assetFilter === 'chars') return a.kind === 'characters' && a.name.endsWith('.gif');
      if (state.assetFilter === 'effects') return a.kind === 'effects';
      return true;
    };

    const filterBar = `
      <div class="rv-filter-bar">
        ${[
          ['all', 'Tất cả'],
          ['review', `Đang duyệt (${cntReview})`],
          ['rejected', `Cần sửa (${cntRejected})`],
          ['approved', `Chốt (${cntApproved})`],
          ['chars', 'GIF NV'],
          ['effects', 'Logo/FX'],
        ].map(([k, lbl]) => `<button type="button" class="pill ${state.assetFilter === k ? 'active' : ''}" data-af="${k}" style="cursor:pointer;font-size:10px;padding:3px 7px;border-radius:999px;border:1px solid ${state.assetFilter === k ? '#f0c970' : 'rgba(255,255,255,0.16)'};background:${state.assetFilter === k ? 'rgba(228,180,75,0.2)' : 'rgba(255,255,255,0.04)'};color:${state.assetFilter === k ? '#ffe6a3' : '#b8c4d4'}">${lbl}</button>`).join('')}
        <button type="button" class="rv-copy-btn" id="btn-copy-report" title="Copy tóm tắt kết quả duyệt để dán vào Chat">📋 Copy gửi Chat</button>
      </div>
    `;

    const rowsHtml = all.length === 0
      ? '<div class="muted" style="padding:12px;text-align:center">Chưa có sprite nào trong <code>studio/assets/</code>.<br/>Hãy tải PNG/GIF từ cột phải.</div>'
      : all
          .filter(matchFilter)
          .filter((a) => !q || a.name.toLowerCase().includes(q) || getAssetLabel(a.name).toLowerCase().includes(q))
          .map((a) => {
            const label = getAssetLabel(a.name);
            const st = getReviewStatus(a.name);
            const note = state.reviews[a.name]?.note || '';
            const badge = st === 'rejected'
              ? '<span class="approved-badge rv-badge-rej" style="flex-shrink:0">SỬA</span>'
              : st === 'review'
                ? '<span class="approved-badge" style="flex-shrink:0;background:#3b82d6;color:#fff">DUYỆT</span>'
                : st === 'approved'
                  ? '<span class="approved-badge" style="flex-shrink:0">CHỐT</span>'
                  : `<span style="color:var(--muted);flex-shrink:0">${a.kind}</span>`;
            const subLine = st === 'rejected' && note
              ? `<span style="color:#ff9a9a">✕ ${note.replace(/</g, '&lt;')}</span>`
              : `${a.name} · ${Math.round(a.sizeBytes / 1024)} KB`;
            return `
          <div class="item-row ${state.selectedAsset?.name === a.name ? 'active' : ''}" data-asset="${a.kind}|${a.name}|${a.url}" style="display:flex;align-items:center;gap:8px">
            <img src="${a.url}" width="30" height="30" style="image-rendering:pixelated;border-radius:5px;flex-shrink:0;background:rgba(0,0,0,0.28)" alt="" />
            <div style="flex:1;min-width:0">
              <div class="t" style="gap:6px">
                <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${label}">${label}</span>
                ${badge}
              </div>
              <div class="s" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${subLine}</div>
            </div>
          </div>`;
          }).join('') || '<div class="muted" style="padding:12px">Không có mục khớp bộ lọc.</div>';

    list.innerHTML = filterBar + rowsHtml;
    document.getElementById('btn-copy-report')?.addEventListener('click', copyReviewReport);
    list.querySelectorAll('[data-af]').forEach((b) => b.addEventListener('click', () => {
      state.assetFilter = b.dataset.af;
      renderLeft();
    }));
    list.querySelectorAll('[data-asset]').forEach((el) => el.addEventListener('click', () => {
      const [kind, name, url] = el.dataset.asset.split('|');
      selectAsset({ kind, name, url });
    }));
  }
}

function renderReviewControls(targetFile) {
  if (!targetFile) return '';
  const st = getReviewStatus(targetFile);
  const savedNote = (state.reviews[targetFile]?.note || '').replace(/"/g, '&quot;');
  const reasons = ['Nét hơn', 'Đổi màu', 'Chỉnh bố cục', 'Ngầu hơn', 'Tách nền', 'Bỏ'];
  return `
    <div class="rv-panel">
      <div class="rv-actions">
        <button type="button" class="rv-btn ok ${st === 'approved' ? 'active' : ''}" id="rv-approve" title="Phím tắt: A">✓ Duyệt <span>[A]</span></button>
        <button type="button" class="rv-btn rej ${st === 'rejected' ? 'active' : ''}" id="rv-reject" title="Phím tắt: R">✕ Cần sửa <span>[R]</span></button>
      </div>
      ${state.reviews[targetFile] ? `<button type="button" class="rv-reset" id="rv-reset">↺ Đặt lại trạng thái mặc định</button>` : ''}
      <div class="rv-note-wrap ${state.reviewBoxOpen || st === 'rejected' ? 'open' : ''}" id="rv-note-wrap">
        <div class="rv-chips">
          ${reasons.map((r) => `<button type="button" class="rv-chip" data-rv-chip="${r}">${r}</button>`).join('')}
        </div>
        <div class="rv-input-row">
          <input type="text" id="rv-note-input" placeholder="Ghi chú sửa (Enter để lưu & tiếp)..." value="${savedNote}" />
          <button type="button" class="rv-save-btn" id="rv-save-rej">Lưu</button>
        </div>
      </div>
    </div>
  `;
}

function bindReviewControls(targetFile) {
  if (!targetFile) return;
  document.getElementById('rv-approve')?.addEventListener('click', () => submitReview(targetFile, 'approved', '', true));
  document.getElementById('rv-reject')?.addEventListener('click', () => {
    state.reviewBoxOpen = true;
    const wrap = document.getElementById('rv-note-wrap');
    wrap?.classList.add('open');
    document.getElementById('rv-note-input')?.focus();
  });
  document.getElementById('rv-reset')?.addEventListener('click', () => submitReview(targetFile, 'reset', '', false));
  document.querySelectorAll('[data-rv-chip]').forEach((chip) => chip.addEventListener('click', () => {
    const inp = document.getElementById('rv-note-input');
    if (!inp) return;
    const val = chip.dataset.rvChip;
    inp.value = inp.value.trim() ? `${inp.value.trim()}, ${val}` : val;
    inp.focus();
  }));
  const saveRej = () => {
    const inp = document.getElementById('rv-note-input');
    submitReview(targetFile, 'rejected', inp?.value || '', true);
  };
  document.getElementById('rv-save-rej')?.addEventListener('click', saveRej);
  document.getElementById('rv-note-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveRej();
    }
  });
}

function renderMeta(assetOverride = null) {
  const host = document.getElementById('char-meta');
  if (!host) return;
  const asset = assetOverride || state.selectedAsset;
  const stem = asset?.name?.replace(/\.(gif|png)$/i, '') || '';
  const c = state.selectedChar || state.characters.find((x) => x.id === stem) || null;

  if (c) {
    const fileName = asset?.name || `${c.id}.gif`;
    const st = getReviewStatus(fileName);
    const statusPill = st === 'approved'
      ? '<span class="insp-pill approved">CHỐT</span>'
      : st === 'rejected'
        ? '<span class="insp-pill rejected">CẦN SỬA</span>'
        : st === 'review'
          ? '<span class="insp-pill review">ĐANG DUYỆT</span>'
          : '<span class="insp-pill">BẢN MẪU</span>';
    const thumbSrc = asset?.url || `/assets/games/loan-bien/characters/${c.id}.webp`;
    const hp = c.maxHp || 4;
    const tags = Array.isArray(c.tags) && c.tags.length
      ? `<div class="insp-tags">${c.tags.map((t) => `<span class="insp-tag">#${t}</span>`).join('')}</div>`
      : '';
    host.innerHTML = `
      <div class="insp-card">
        <div class="insp-head">
          <div class="insp-thumb"><img src="${thumbSrc}" alt="${c.name}" /></div>
          <div style="min-width:0">
            <div class="insp-title">${c.name}</div>
            <div class="insp-sub-row">
              ${statusPill}
              <span class="insp-pill exp">${c.expansion}</span>
            </div>
          </div>
        </div>
        ${renderReviewControls(fileName)}
        <div class="insp-hp-row">
          ${Array.from({ length: hp }).map(() => '<span class="insp-pip"></span>').join('')}
          <span class="insp-hp-lbl">${hp} máu tối đa</span>
        </div>
        <div class="insp-ability">${c.abilityVi || 'Chưa có mô tả kỹ năng.'}</div>
        <div class="insp-specs">
          <div class="insp-spec-box"><div class="insp-spec-k">KÍCH THƯỚC</div><div class="insp-spec-v">48×48px (Pixel)</div></div>
          <div class="insp-spec-box"><div class="insp-spec-k">HOẠT ẢNH</div><div class="insp-spec-v">12 frame · 120ms</div></div>
          <div class="insp-spec-box"><div class="insp-spec-k">MÃ NHÂN VẬT</div><div class="insp-spec-v" style="font-size:9.5px">${c.id}</div></div>
          <div class="insp-spec-box"><div class="insp-spec-k">ĐỊNH DẠNG</div><div class="insp-spec-v">GIF nền trong</div></div>
        </div>
        ${tags}
        <button type="button" class="insp-copy-btn" id="insp-copy-path">📋 Sao chép đường dẫn file</button>
      </div>
    `;
    bindReviewControls(fileName);
    document.getElementById('insp-copy-path')?.addEventListener('click', () => {
      const p = asset ? `${asset.kind}/${asset.name}` : `characters/${c.id}.webp`;
      navigator.clipboard?.writeText(p).catch(() => {});
      toast(`Đã chép: ${p}`);
    });
    return;
  }

  if (asset) {
    const label = getAssetLabel(asset.name);
    const st = getReviewStatus(asset.name);
    const statusPill = st === 'approved'
      ? '<span class="insp-pill approved">CHỐT</span>'
      : st === 'rejected'
        ? '<span class="insp-pill rejected">CẦN SỬA</span>'
        : st === 'review'
          ? '<span class="insp-pill review">ĐANG DUYỆT</span>'
          : '<span class="insp-pill">ASSET</span>';
    host.innerHTML = `
      <div class="insp-card">
        <div class="insp-head">
          <div class="insp-thumb"><img src="${asset.url}" alt="${label}" /></div>
          <div style="min-width:0">
            <div class="insp-title">${label}</div>
            <div class="insp-sub-row">${statusPill}<span class="insp-pill exp">${asset.kind}</span></div>
          </div>
        </div>
        ${renderReviewControls(asset.name)}
        <div class="insp-ability">Tệp: <code>${asset.kind}/${asset.name}</code></div>
      </div>
    `;
    bindReviewControls(asset.name);
  }
}

function selectAsset(asset) {
  state.selectedAsset = asset;
  const stem = asset.name.replace(/\.(gif|png)$/i, '');
  state.selectedChar = state.characters.find((x) => x.id === stem) || null;
  const img = document.getElementById('stage-img');
  const empty = document.getElementById('empty-sprite');
  img.src = asset.url;
  img.style.display = 'block';
  empty.style.display = 'none';
  applyZoom();
  document.getElementById('selected-asset-name').textContent = `${asset.kind}/${asset.name}`;
  document.getElementById('btn-export').disabled = false;
  renderMeta(asset);
  renderLeft();
}

function applyZoom() {
  const wrap = document.getElementById('sprite-wrap');
  wrap.style.setProperty('--z', String(state.zoom));
  wrap.style.setProperty('--spd', String(state.speed));
  document.getElementById('stage-img').style.transform = `scale(${state.zoom})`;
  document.getElementById('ruler-label').textContent = `Pixel Crisp • ${state.zoom}x • ${state.speed.toFixed(2)}x`;
}

function triggerFx(name) {
  if (state.tableMode) {
    const seats = [...document.querySelectorAll('.t2d-seat')];
    const target = seats[Math.floor(seats.length / 2)] || seats[0];
    if (target) {
      const p = target.querySelector('.t2d-portrait');
      if (p) {
        p.classList.remove('fx-hit', 'fx-evade', 'fx-heal', 'fx-explode', 'fx-fire');
        void p.offsetWidth;
        p.classList.add(`fx-${name}`);
      }
      if (name === 'fire' && seats[0] && target !== seats[0]) {
        fireShot(seats[0], target);
      }
    }
    return;
  }
  const target = document.getElementById('stage-img').style.display !== 'none'
    ? document.getElementById('stage-img')
    : document.getElementById('empty-sprite');
  target.className = target.id === 'stage-img' ? 'pixel-img' : 'empty-sprite';
  void target.offsetWidth;
  target.classList.add(`fx-${name}`);
}

function fireShot(fromEl, toEl) {
  const arena = document.querySelector('.t2d-oval');
  if (!arena) return;
  const ar = arena.getBoundingClientRect();
  const fr = fromEl.getBoundingClientRect();
  const tr = toEl.getBoundingClientRect();
  const sx = fr.left + fr.width / 2 - ar.left;
  const sy = fr.top + fr.height / 2 - ar.top;
  const dx = tr.left + tr.width / 2 - ar.left - sx;
  const dy = tr.top + tr.height / 2 - ar.top - sy;
  const shot = document.createElement('div');
  shot.className = 't2d-shot';
  shot.style.left = `${sx - 6}px`;
  shot.style.top = `${sy - 6}px`;
  arena.appendChild(shot);
  requestAnimationFrame(() => {
    shot.style.transform = `translate(${dx}px, ${dy}px) scale(1.2)`;
  });
  setTimeout(() => {
    const p = toEl.querySelector('.t2d-portrait');
    if (p) { p.classList.remove('fx-hit'); void p.offsetWidth; p.classList.add('fx-hit'); }
    arena.classList.remove('shake'); void arena.offsetWidth; arena.classList.add('shake');
    playFoley('cannon');
    spawnFloatNum(arena, tr.left + tr.width / 2 - ar.left, tr.top + tr.height / 2 - ar.top - 10, '-1', 'dmg');
    shot.style.opacity = '0';
  }, 340);
  setTimeout(() => shot.remove(), 560);
}

function spawnFloatNum(arena, x, y, text, cls = 'dmg') {
  const el = document.createElement('div');
  el.className = `t2d-float-num ${cls}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  arena.appendChild(el);
  setTimeout(() => el.remove(), 920);
}

function seatCenter(arena, el) {
  const ar = arena.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - ar.left + r.width / 2, y: r.top - ar.top + r.height / 2 };
}

function spawnVfxEl(arena, cls, x, y, ttl = 650, styleMap = {}) {
  const el = document.createElement('div');
  el.className = cls;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  Object.entries(styleMap).forEach(([k, v]) => el.style.setProperty(k, v));
  arena.appendChild(el);
  setTimeout(() => el.remove(), ttl);
  return el;
}

function spawnSparks(arena, x, y, count = 8, color = '#ffd875') {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const dist = 24 + Math.random() * 28;
    const sp = spawnVfxEl(arena, 't2d-vfx-spark', x, y, 440, {
      '--sx': `${Math.round(Math.cos(ang) * dist)}px`,
      '--sy': `${Math.round(Math.sin(ang) * dist)}px`,
    });
    sp.style.background = color;
  }
}

function spawnFlyIcon(arena, imgSrc, fromPt, toPt, ttl = 420) {
  const el = document.createElement('img');
  el.className = 't2d-vfx-flyicon';
  el.src = imgSrc;
  el.style.left = `${fromPt.x}px`;
  el.style.top = `${fromPt.y}px`;
  arena.appendChild(el);
  requestAnimationFrame(() => {
    el.style.transform = `translate(${toPt.x - fromPt.x - 17}px, ${toPt.y - fromPt.y - 17}px) scale(1.08)`;
  });
  setTimeout(() => { el.style.opacity = '0'; }, Math.max(120, ttl - 160));
  setTimeout(() => el.remove(), ttl + 80);
}

function spawnRope(arena, fromPt, toPt) {
  const dx = toPt.x - fromPt.x;
  const dy = toPt.y - fromPt.y;
  const len = Math.hypot(dx, dy);
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  const el = spawnVfxEl(arena, 't2d-vfx-rope', fromPt.x, fromPt.y, 500);
  el.style.width = `${len}px`;
  el.style.transform = `rotate(${ang}deg)`;
}

function shakeArena(arena, big = false) {
  const cls = big ? 'shake-big' : 'shake';
  arena.classList.remove('shake', 'shake-big');
  void arena.offsetWidth;
  arena.classList.add(cls);
  setTimeout(() => arena.classList.remove(cls), big ? 380 : 280);
}

// Unified VFX queue so overlapping card actions stay crisp and never collide
const VFXQueue = {
  items: [],
  running: false,
  push(task) {
    this.items.push(task);
    if (!this.running) this.drain();
  },
  async drain() {
    this.running = true;
    while (this.items.length) {
      const fn = this.items.shift();
      try { await fn(); } catch (_) {}
    }
    this.running = false;
  },
};

function playCardVFX(cardId, fromIdx = 0, toIdx = 1) {
  VFXQueue.push(async () => {
    const host = document.getElementById('tabletop-2d');
    const arena = host?.querySelector('.t2d-arena');
    if (!arena) return;
    const allSeats = Array.from(arena.querySelectorAll('[data-tseat]'));
    const fromEl = allSeats[fromIdx] || allSeats[0];
    const toEl = allSeats[toIdx] || allSeats[1] || fromEl;
    const pFrom = seatCenter(arena, fromEl);
    const pTo = seatCenter(arena, toEl);
    const pMid = { x: arena.clientWidth / 2, y: arena.clientHeight / 2 };
    const found = state.cards.find((c) => c.id === cardId);
    const nameVi = found?.nameVi || cardId;
    const art = `/assets/games/loan-bien/cards/art/${cardId}.webp`;
    const banner = host.querySelector('.t2d-event-banner');
    if (banner) {
      banner.innerHTML = `<img src="${art}" alt="" /><span>${nameVi}</span>`;
    }
    state.lastEvent = { icon: art, text: `${nameVi} — demo VFX` };

    switch (cardId) {
      case 'quickdraw':
        playFoley('cannon');
        navigator.vibrate?.([25]);
        fireShot(fromEl, toEl);
        break;
      case 'dodge':
        playFoley('card');
        navigator.vibrate?.([12]);
        fromEl.classList.remove('is-dodge');
        void fromEl.offsetWidth;
        fromEl.classList.add('is-dodge');
        spawnVfxEl(arena, 't2d-vfx-shield', pFrom.x, pFrom.y, 480);
        spawnFloatNum(arena, pFrom.x, pFrom.y - 26, 'HỤT!', 'heal');
        setTimeout(() => fromEl.classList.remove('is-dodge'), 400);
        break;
      case 'whiskey':
        playFoley('chime');
        navigator.vibrate?.([10, 40, 10]);
        spawnVfxEl(arena, 't2d-vfx-shield green', pFrom.x, pFrom.y, 500);
        spawnSparks(arena, pFrom.x, pFrom.y, 8, '#5ee39a');
        spawnFloatNum(arena, pFrom.x, pFrom.y - 26, '+1', 'heal');
        break;
      case 'rustle':
        playFoley('cannon');
        navigator.vibrate?.([30]);
        spawnVfxEl(arena, 't2d-vfx-slash', pTo.x, pTo.y, 380);
        spawnSparks(arena, pTo.x, pTo.y, 10, '#c89254');
        spawnFloatNum(arena, pTo.x, pTo.y - 26, 'PHÁ!', 'dmg');
        shakeArena(arena, false);
        break;
      case 'snatch':
        playFoley('card');
        navigator.vibrate?.([15, 25]);
        spawnRope(arena, pFrom, pTo);
        spawnFlyIcon(arena, art, pTo, pFrom, 460);
        spawnFloatNum(arena, pTo.x, pTo.y - 26, 'CƯỚP!', 'dmg');
        break;
      case 'duel':
        playFoley('cannon');
        navigator.vibrate?.([20, 30, 20]);
        spawnRope(arena, pFrom, pTo);
        spawnVfxEl(arena, 't2d-vfx-slash', pMid.x, pMid.y, 420);
        const s2 = spawnVfxEl(arena, 't2d-vfx-slash', pMid.x, pMid.y, 420);
        s2.style.transform = 'translate(-50%, -50%) rotate(38deg) scaleX(1.1)';
        spawnSparks(arena, pMid.x, pMid.y, 12, '#ffd875');
        spawnFloatNum(arena, pMid.x, pMid.y - 28, 'ĐƠN ĐẤU!', 'dmg');
        break;
      case 'trading_post':
        playFoley('chime');
        spawnVfxEl(arena, 't2d-vfx-ring gold', pMid.x, pMid.y, 650);
        allSeats.forEach((s, i) => setTimeout(() => spawnFlyIcon(arena, art, pMid, seatCenter(arena, s), 380), i * 65));
        break;
      case 'stampede':
        playFoley('boom');
        navigator.vibrate?.([40]);
        spawnVfxEl(arena, 't2d-vfx-ring purple', pMid.x, pMid.y, 650);
        shakeArena(arena, true);
        allSeats.slice(1).forEach((s, i) => setTimeout(() => {
          const p = seatCenter(arena, s);
          spawnSparks(arena, p.x, p.y, 6, '#e0587a');
          spawnFloatNum(arena, p.x, p.y - 24, '-1', 'dmg');
        }, i * 60));
        break;
      case 'mail_coach':
      case 'express_line': {
        playFoley('chime');
        const qty = cardId === 'express_line' ? 3 : 2;
        for (let i = 0; i < qty; i++) {
          setTimeout(() => spawnFlyIcon(arena, '/assets/games/loan-bien/cards/art/deck_back.webp', pMid, pFrom, 380), i * 110);
        }
        spawnFloatNum(arena, pFrom.x, pFrom.y - 26, `+${qty} lá`, 'heal');
        break;
      }
      case 'volley_fire':
        playFoley('cannon');
        navigator.vibrate?.([35, 30]);
        spawnVfxEl(arena, 't2d-vfx-ring', pMid.x, pMid.y, 640);
        allSeats.slice(1).forEach((s, i) => setTimeout(() => fireShot(fromEl, s), i * 70));
        break;
      case 'watering_hole':
        playFoley('chime');
        spawnVfxEl(arena, 't2d-vfx-ring green', pMid.x, pMid.y, 680);
        allSeats.forEach((s) => {
          const p = seatCenter(arena, s);
          spawnFloatNum(arena, p.x, p.y - 24, '+1', 'heal');
        });
        break;
      case 'stockade':
        playFoley('boom');
        navigator.vibrate?.([35]);
        spawnVfxEl(arena, 't2d-vfx-bars', pTo.x, pTo.y, 760);
        spawnFloatNum(arena, pTo.x, pTo.y - 30, 'GIAM!', 'dmg');
        break;
      case 'powder_keg':
        playFoley('boom');
        navigator.vibrate?.([80, 40, 80]);
        spawnVfxEl(arena, 't2d-vfx-ring', pTo.x, pTo.y, 640);
        spawnSparks(arena, pTo.x, pTo.y, 14, '#ff7a45');
        spawnFloatNum(arena, pTo.x, pTo.y - 28, '-3 NỔ!', 'dmg');
        shakeArena(arena, true);
        break;
      case 'iron_plate':
        playFoley('chime');
        spawnVfxEl(arena, 't2d-vfx-shield', pFrom.x, pFrom.y, 520);
        triggerFateCheck();
        break;
      case 'brass_spyglass':
      case 'saddle_horse':
        playFoley('chime');
        spawnFlyIcon(arena, art, pMid, pFrom, 380);
        spawnVfxEl(arena, 't2d-vfx-shield gold', pFrom.x, pFrom.y, 480);
        spawnFloatNum(arena, pFrom.x, pFrom.y - 26, cardId === 'brass_spyglass' ? '-1 tầm' : '+1 né', 'heal');
        break;
      case 'twin_iron':
      case 'frontier_six':
      case 'long_repeater':
      case 'cavalry_carbine':
      case 'buffalo_rifle':
        playFoley('cannon');
        spawnFlyIcon(arena, art, pMid, pFrom, 380);
        spawnVfxEl(arena, 't2d-vfx-ring blue', pFrom.x, pFrom.y, 620);
        spawnSparks(arena, pFrom.x, pFrom.y, 10, '#6bb8ff');
        spawnFloatNum(arena, pFrom.x, pFrom.y - 26, 'TRANG BỊ!', 'heal');
        break;
      default:
        playFoley('card');
        fireShot(fromEl, toEl);
    }
    await new Promise((r) => setTimeout(r, 340));
  });
}

const ROLE_POOL = [
  { id: 'marshal', label: 'Đô Đốc', sprite: '/assets/games/loan-bien/roles/role_marshal.webp', goal: 'Hạ toàn bộ Hải Tặc & Đánh Thuê (+1 máu)', cls: 'role-marshal', isMarshal: true },
  { id: 'officer', label: 'Sĩ Quan', sprite: '/assets/games/loan-bien/roles/role_deputy.webp', goal: 'Bảo vệ Đô Đốc giành chiến thắng', cls: 'role-officer', isMarshal: false },
  { id: 'pirate', label: 'Hải Tặc', sprite: '/assets/games/loan-bien/roles/role_bandit.webp', goal: 'Đánh chìm Đô Đốc để thắng', cls: 'role-pirate', isMarshal: false },
  { id: 'corsair', label: 'Đánh Thuê', sprite: '/assets/games/loan-bien/roles/role_drifter.webp', goal: 'Tàu sống sót duy nhất trên biển', cls: 'role-corsair', isMarshal: false },
];

function triggerRoleRoll() {
  const baseChars = state.characters.filter((c) => c.expansion === 'base');
  const chars = baseChars.length
    ? baseChars
    : ROLE_POOL.map((r) => ({ id: r.id, name: r.label, maxHp: 4, abilityVi: r.goal }));
  const distMap = {
    4: ['marshal', 'pirate', 'pirate', 'corsair'],
    5: ['marshal', 'officer', 'pirate', 'pirate', 'corsair'],
    6: ['marshal', 'officer', 'pirate', 'pirate', 'pirate', 'corsair'],
    7: ['marshal', 'officer', 'officer', 'pirate', 'pirate', 'pirate', 'corsair'],
    8: ['marshal', 'officer', 'officer', 'pirate', 'pirate', 'pirate', 'corsair', 'corsair'],
  };
  const roleIds = distMap[state.tableSeats] || distMap[6];
  const finalRoleId = roleIds[Math.floor(Math.random() * roleIds.length)];
  const finalRole = ROLE_POOL.find((r) => r.id === finalRoleId) || ROLE_POOL[0];
  const finalChar = chars[Math.floor(Math.random() * chars.length)];

  clearInterval(window._rollInt);
  let tick = 0;
  const maxTicks = 12;
  state.rollModal = { spinning: true, role: ROLE_POOL[0], char: chars[0] };
  renderTabletop2D();
  window._rollInt = setInterval(() => {
    tick += 1;
    playFoley('card');
    if (tick >= maxTicks) {
      clearInterval(window._rollInt);
      playFoley('chime');
      navigator.vibrate?.([15, 25, 35]);
      state.rollModal = { spinning: false, role: finalRole, char: finalChar };
      renderTabletop2D();
      return;
    }
    state.rollModal = {
      spinning: true,
      role: ROLE_POOL[tick % ROLE_POOL.length],
      char: chars[Math.floor(Math.random() * chars.length)],
    };
    renderTabletop2D();
  }, 95);
}

function triggerDrawCard() {
  const host = document.getElementById('tabletop-2d');
  const arena = host?.querySelector('.t2d-arena');
  const deckEl = document.getElementById('t2d-deck-btn');
  const meEl = arena?.querySelector('[data-tseat="0"]');
  if (!arena || !deckEl || state.isShuffling) return;
  if (state.deckCount <= 0) {
    triggerReshuffle();
    return;
  }
  state.deckCount -= 1;
  playFoley('card');
  navigator.vibrate?.([10]);
  deckEl.classList.remove('is-draw');
  void deckEl.offsetWidth;
  deckEl.classList.add('is-draw');
  const pMid = seatCenter(arena, deckEl);
  const pMe = meEl ? seatCenter(arena, meEl) : pMid;
  spawnFlyIcon(arena, '/assets/games/loan-bien/cards/art/deck_back.webp', pMid, pMe, 360);
  const countEl = deckEl.querySelector('.t2d-count');
  if (countEl) countEl.textContent = String(state.deckCount);
  if (state.deckCount === 0) {
    deckEl.classList.add('is-empty');
    setTimeout(() => triggerReshuffle(), 420);
  }
  state.lastEvent = { icon: '/assets/games/loan-bien/cards/art/deck_back.webp', text: `Rút 1 lá — còn ${state.deckCount} lá` };
  const banner = host.querySelector('.t2d-event-banner');
  if (banner) banner.innerHTML = `<img src="/assets/games/loan-bien/cards/art/deck_back.webp" alt="" /><span>${state.lastEvent.text}</span>`;
}

function triggerReshuffle() {
  const host = document.getElementById('tabletop-2d');
  const arena = host?.querySelector('.t2d-arena');
  const deckEl = document.getElementById('t2d-deck-btn');
  if (!arena || !deckEl || state.isShuffling) return;
  state.isShuffling = true;
  playFoley('boom');
  navigator.vibrate?.([18, 35, 18]);
  deckEl.classList.remove('is-empty', 'is-shuffling');
  void deckEl.offsetWidth;
  deckEl.classList.add('is-shuffling');
  const pMid = seatCenter(arena, deckEl);
  spawnVfxEl(arena, 't2d-vfx-ring gold', pMid.x, pMid.y, 640);
  const riffs = [
    { rx0: '52px', rx1: '-26px', rr0: '16deg', rr1: '-14deg' },
    { rx0: '36px', rx1: '24px', rr0: '8deg', rr1: '12deg' },
    { rx0: '-18px', rx1: '0px', rr0: '-10deg', rr1: '0deg' },
  ];
  riffs.forEach((rf, i) => {
    setTimeout(() => {
      const img = document.createElement('img');
      img.className = 't2d-shuffle-card';
      img.src = '/assets/games/loan-bien/cards/art/deck_back.webp';
      img.style.left = `${pMid.x}px`;
      img.style.top = `${pMid.y}px`;
      Object.entries(rf).forEach(([k, v]) => img.style.setProperty(`--${k}`, v));
      arena.appendChild(img);
      setTimeout(() => img.remove(), 700);
    }, i * 85);
  });
  state.lastEvent = { icon: '/assets/games/loan-bien/cards/art/deck_back.webp', text: 'Xào lại chồng bài bỏ → 80 lá mới!' };
  const banner = host.querySelector('.t2d-event-banner');
  if (banner) banner.innerHTML = `<img src="/assets/games/loan-bien/cards/art/deck_back.webp" alt="" /><span>${state.lastEvent.text}</span>`;
  setTimeout(() => {
    state.deckCount = 80;
    state.discardHistory = [];
    state.discardCard = null;
    state.isShuffling = false;
    renderTabletop2D();
    toast('Đã xào lại chồng bài (80 lá)!');
  }, 720);
}

function triggerFateCheck() {
  const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
  const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const suit = suits[Math.floor(Math.random() * 4)];
  const rank = ranks[Math.floor(Math.random() * 13)];
  const isHeart = suit === 'hearts';
  const isMineBoom = suit === 'spades' && ['2','3','4','5','6','7','8','9'].includes(rank);
  state.fateCheck = {
    suit,
    rank,
    status: isHeart ? 'good' : (isMineBoom ? 'bad' : ''),
    title: isHeart ? 'THOÁT HIỂM!' : (isMineBoom ? 'NỔ MÌN (-3 MÁU)' : 'AN TOÀN / BỎ LƯỢT'),
  };
  playFoley(isHeart ? 'chime' : (isMineBoom ? 'boom' : 'card'));
  state.lastEvent = {
    icon: '/assets/games/loan-bien/cards/art/deck_back.webp',
    text: `Xin quẻ: ${rank} ${suit.toUpperCase()} — ${state.fateCheck.title}`,
  };
  renderTabletop2D();
  clearTimeout(window._fateTimer);
  window._fateTimer = setTimeout(() => { state.fateCheck = null; renderTabletop2D(); }, 2200);
}

function setTableMode(on) {
  state.tableMode = on;
  document.getElementById('sprite-wrap').style.display = on ? 'none' : 'grid';
  document.getElementById('tabletop-2d').style.display = on ? 'flex' : 'none';
  document.getElementById('ruler-label').style.display = on ? 'none' : 'block';
  document.getElementById('btn-toggle-table')?.classList.toggle('active', on);
  document.getElementById('btn-mode-table').textContent = on ? 'Về Preview Sprite' : 'Bàn đấu 2D';
  if (on) renderTabletop2D();
}

function renderTabletop2D() {
  const host = document.getElementById('tabletop-2d');
  if (!host) return;
  const n = state.tableSeats;
  const roleTemplates = [
    { role: 'Đô Đốc', sprite: '/assets/games/loan-bien/characters/base_ironclad_jules.webp', hp: 5, maxHp: 5, isMarshal: true, name: 'Jules Giáp Thép', inPlay: [{ id: 'long_repeater' }, { id: 'iron_plate' }] },
    { role: 'Hải Tặc', sprite: '/assets/games/loan-bien/characters/base_heavy_slab.webp', hp: 4, maxHp: 4, name: 'Slab Pháo Nặng', inPlay: [{ id: 'frontier_six' }] },
    { role: 'Sĩ Quan', sprite: '/assets/games/loan-bien/characters/base_sharp_carl.webp', hp: 4, maxHp: 4, name: 'Carl Hoa Tiêu', inPlay: [{ id: 'saddle_horse' }] },
    { role: 'Đánh Thuê', sprite: '/assets/games/loan-bien/characters/base_dust_stranger.webp', hp: 3, maxHp: 4, name: 'Kẻ Sương Mù', inPlay: [{ id: 'stockade', trap: true }] },
    { role: 'Hải Tặc', sprite: '/assets/games/loan-bien/characters/base_vulture_pedro.webp', hp: 4, maxHp: 4, name: 'Pedro Nhặt Xác', inPlay: [{ id: 'powder_keg', trap: true }] },
    { role: 'Sĩ Quan', sprite: '/assets/games/loan-bien/characters/base_hawk_rose.webp', hp: 4, maxHp: 4, name: 'Rose Mắt Ưng', inPlay: [] },
    { role: 'Hải Tặc', sprite: '/assets/games/loan-bien/characters/base_ghost_paul.webp', hp: 3, maxHp: 4, name: 'Paul Tàu Ma', inPlay: [{ id: 'brass_spyglass' }] },
    { role: 'Đánh Thuê', sprite: '/assets/games/loan-bien/characters/base_crow_sam.webp', hp: 4, maxHp: 4, name: 'Sam Quạ Đen', inPlay: [] },
  ];
  if (state.myRoll) {
    const r = state.myRoll.role;
    const ch = state.myRoll.char;
    const hpVal = (ch.maxHp || ch.hp || 4) + (r.isMarshal ? 1 : 0);
    roleTemplates[0] = {
      ...roleTemplates[0],
      role: r.label,
      sprite: ch.id?.startsWith('base_') ? `/assets/games/loan-bien/characters/${ch.id}.webp` : r.sprite,
      hp: hpVal,
      maxHp: hpVal,
      name: ch.name || ch.nameVi || 'Bạn',
      isMarshal: r.isMarshal,
    };
  }
  const seats = roleTemplates.slice(0, n);
  const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
  const ranks = ['A', '5', '7', 'Q', 'K', '9'];
  const ribbonColors = { attack: '#d94c4c', defense: '#2ea89a', heal: '#3E9C67', delay: '#8854C0', weapon: '#3A82D6', equipment: '#D89E2A' };
  const sampleIds = ['quickdraw', 'duel', 'dodge', 'whiskey', 'long_repeater', 'iron_plate', 'stockade'];
  const grpOf = (cat) => {
    if (cat === 'weapon') return { cls: 'grp-phao', range: 3 };
    if (cat === 'delay') return { cls: 'grp-muu' };
    if (cat === 'equipment') return { cls: 'grp-trangbi' };
    return { cls: 'grp-lenh' };
  };
  const handCards = sampleIds.map((id, i) => {
    const found = state.cards.find((c) => c.id === id);
    const cat = found?.category || 'attack';
    return {
      id,
      nameVi: found?.nameVi || id,
      descVi: found?.descriptionVi || '',
      category: cat,
      grp: grpOf(cat),
      reactive: id === 'dodge',
      suit: suits[i % 4],
      rank: ranks[i % ranks.length],
      artUrl: `/assets/games/loan-bien/cards/art/${id}.webp`,
    };
  });

  const seatCoords = seats.map((_, i) => {
    const angle = Math.PI / 2 + (2 * Math.PI * i) / seats.length;
    const rx = state.tablePortrait ? 41 : 46;
    const ry = state.tablePortrait ? 43 : 45;
    return { x: 50 + rx * Math.cos(angle), y: 50 + ry * Math.sin(angle) };
  });

  const rangeLinesHtml = state.selectedHandIdx !== null
    ? `<svg class="t2d-range-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
        ${seatCoords.slice(1).map((pt) => `<path class="t2d-range-line" d="M ${seatCoords[0].x} ${seatCoords[0].y} Q 50 50 ${pt.x} ${pt.y}" />`).join('')}
      </svg>`
    : '';

  const seatsHtml = seats.map((s, i) => {
    const { x, y } = seatCoords[i];
    const targetable = state.selectedHandIdx !== null && i !== 0;
    const sideCls = x <= 50 ? 'side-left' : 'side-right';
    const inPlayHtml = (s.inPlay || []).length
      ? `<div class="t2d-inplay-col">${s.inPlay.map((eq) => `<span class="t2d-eq-badge ${eq.trap ? 'trap' : ''}" title="${eq.id}"><img src="/assets/games/loan-bien/cards/art/${eq.id}.webp" alt="${eq.id}" /></span>`).join('')}</div>`
      : '';
    const chatDemo = i === 1 ? `<div class="t2d-seat-chat">Bắn Hải Tặc nhé!</div>` : '';
    return `
      <div class="t2d-seat ${sideCls} ${i === 0 ? 'turn' : ''} ${targetable ? 'targetable' : ''}" data-tseat="${i}" style="left:${x}%;top:${y}%">
        <div class="t2d-seat-stats"><span>▯${i === 0 ? handCards.length : 4}</span><span>⌖${i === 0 ? 3 : 1}</span></div>
        <div class="t2d-avatar-wrap">
          <div class="t2d-portrait ${i === 0 ? 'timer-on' : ''} ${state.voiceDemo && (i === 1 || i === 2) ? 'speaking' : ''}">
            <img src="${s.sprite}" alt="${s.role}" />
            <div class="t2d-role-tag ${s.isMarshal ? 'marshal' : ''}">${s.role}</div>
            ${i === 0 ? `<span class="t2d-think-dot">...</span>` : ''}
          </div>
          ${inPlayHtml}
        </div>
        <div class="t2d-name">${s.name}</div>
        <div class="t2d-hp">${Array.from({ length: s.maxHp }).map((_, k) => `<span class="t2d-pip ${k < s.hp ? 'on' : ''}"></span>`).join('')}</div>
        ${chatDemo}
      </div>
    `;
  }).join('');

  const discardStack = state.discardHistory.length ? state.discardHistory.slice(-3) : (state.discardCard ? [state.discardCard] : []);
  const discardHtml = discardStack.length
    ? discardStack.map((dc, k) => {
        const rot = (k - Math.floor(discardStack.length / 2)) * 8;
        const off = k * 2;
        return `<div class="t2d-discard-mini" style="transform:rotate(${rot}deg) translate(${off}px,${-off}px)" title="${dc.nameVi}"><img src="${dc.artUrl}" alt="${dc.nameVi}" /></div>`;
      }).join('')
    : '<span>CHỒNG<br/>BỎ</span>';

  host.classList.toggle('is-portrait', state.tablePortrait);
  host.classList.remove('skin-ocean', 'skin-ghost', 'skin-noel');
  host.classList.add(`skin-${state.tableSkin}`);
  host.innerHTML = `
    <div class="t2d-head">
      <div class="t2d-event-banner">
        <img src="${state.lastEvent.icon}" alt="" />
        <span>${state.lastEvent.text}</span>
      </div>
      <div class="t2d-controls">
        <button type="button" class="t2d-pill ${state.soundOn ? 'active' : ''}" id="t2d-btn-snd" title="Âm thanh foley">${state.soundOn ? 'Âm ON' : 'Âm OFF'}</button>
        <button type="button" class="t2d-pill ${state.voiceDemo ? 'active' : ''}" id="t2d-btn-voice" title="Mô phỏng vòng sóng âm Voice">Voice</button>
        <button type="button" class="t2d-pill" id="t2d-btn-roll" title="Quay vai trò & nhân vật đầu ván">Roll Vai</button>
        <button type="button" class="t2d-pill" id="t2d-btn-shuffle" title="Mô phỏng xào lại chồng bài">Xào lại</button>
        <button type="button" class="t2d-pill" id="t2d-btn-fate">Xin quẻ</button>
        <button type="button" class="t2d-pill ${state.tableSkin === 'ocean' ? 'active' : ''}" data-skin="ocean">Hải Quân</button>
        <button type="button" class="t2d-pill ${state.tableSkin === 'ghost' ? 'active' : ''}" data-skin="ghost">Tàu Ma</button>
        <button type="button" class="t2d-pill ${state.tableSkin === 'noel' ? 'active' : ''}" data-skin="noel">Noel</button>
        <button type="button" class="t2d-pill ${state.tablePortrait ? 'active' : ''}" id="t2d-ori-port">${state.tablePortrait ? 'Dọc' : 'Ngang'}</button>
        <button type="button" class="t2d-pill" id="t2d-btn-full" title="Toàn màn hình">⛶ Full</button>
        <button type="button" class="t2d-pill ${state.tableZoom > 1 ? 'active' : ''}" id="t2d-btn-zoom" title="Phóng to theo góc điện thoại">${state.tableZoom === 1 ? 'Phóng 1×' : `Phóng ${state.tableZoom}×`}</button>
        ${[4, 5, 6, 7, 8].map((cnt) => `<button type="button" class="t2d-pill ${state.tableSeats === cnt ? 'active' : ''}" data-tcount="${cnt}">${cnt}</button>`).join('')}
      </div>
    </div>
    <div class="t2d-zoom-stage" style="transform:scale(${state.tableZoom})">

    <div class="t2d-arena">
      <div class="t2d-oval">
        ${rangeLinesHtml}
        <svg class="t2d-compass" viewBox="0 0 240 240" fill="none" stroke="currentColor" stroke-width="1.4">
          <circle cx="120" cy="120" r="106" stroke-dasharray="4 6"/>
          <circle cx="120" cy="120" r="82"/>
          <polygon points="120,14 132,108 120,120 108,108" fill="currentColor" opacity="0.28"/>
          <polygon points="120,226 132,132 120,120 108,132" fill="currentColor" opacity="0.18"/>
          <polygon points="14,120 108,108 120,120 108,132" fill="currentColor" opacity="0.18"/>
          <polygon points="226,120 132,108 120,120 132,132" fill="currentColor" opacity="0.18"/>
        </svg>
        <div class="t2d-center-deck">
          <div class="t2d-deck ${state.deckCount <= 0 ? 'is-empty' : ''}" id="t2d-deck-btn" title="Bấm để rút 1 lá">
            ${Array.from({ length: Math.min(4, Math.ceil(state.deckCount / 20)) }).map((_, k) => `<div class="t2d-deck-layer" style="transform:translate(${k * 1.5}px, ${k * 2}px)"></div>`).join('')}
            <img src="/assets/games/loan-bien/cards/art/deck_back.webp" alt="Chồng bài" />
            <span class="t2d-count">${state.deckCount}</span>
          </div>
          <div class="t2d-discard">${discardHtml}</div>
        </div>
        ${seatsHtml}
      </div>
      ${state.rollModal ? `
        <div class="t2d-roll-overlay">
          <div class="t2d-roll-modal">
            <div class="t2d-roll-head">VÁN ${state.rollRound} · ${state.rollModal.spinning ? 'ĐANG CHIA VAI TRÒ...' : 'ĐÃ CHỐT VAI NHẬP CUỘC!'}</div>
            <div class="t2d-roll-grid">
              <div class="t2d-roll-card ${state.rollModal.role.cls} ${state.rollModal.spinning ? 'is-spinning' : 'locked'}">
                <div class="t2d-roll-label">VAI TRÒ</div>
                <img src="${state.rollModal.role.sprite}" alt="${state.rollModal.role.label}" />
                <div class="t2d-roll-name">${state.rollModal.role.label}</div>
                <div class="t2d-roll-sub">${state.rollModal.role.goal}</div>
              </div>
              <div class="t2d-roll-card ${state.rollModal.spinning ? 'is-spinning' : 'locked'}">
                <div class="t2d-roll-label">THUYỀN TRƯỞNG</div>
                <img src="${state.rollModal.char.id?.startsWith('base_') ? `/assets/games/loan-bien/characters/${state.rollModal.char.id}.webp` : state.rollModal.role.sprite}" alt="" />
                <div class="t2d-roll-name">${state.rollModal.char.name || state.rollModal.char.nameVi || 'Hải Vương'}</div>
                <div class="t2d-roll-sub">${(state.rollModal.char.maxHp || state.rollModal.char.hp || 4) + (state.rollModal.role.isMarshal ? 1 : 0)} máu · ${state.rollModal.char.abilityVi || state.rollModal.char.descriptionVi || 'Kỹ năng đặc biệt'}</div>
              </div>
            </div>
            <div class="t2d-roll-actions">
              <button type="button" class="t2d-roll-reroll" id="t2d-roll-again" ${state.rollModal.spinning ? 'disabled' : ''}>Roll lại</button>
              <button type="button" class="t2d-roll-confirm" id="t2d-roll-accept" ${state.rollModal.spinning ? 'disabled' : ''}>Lên tàu</button>
            </div>
          </div>
        </div>
      ` : ''}
      ${state.fateCheck ? `
        <div class="t2d-fate-overlay" id="t2d-fate-close">
          <div class="t2d-fate-card ${state.fateCheck.status}">
            <div style="font-size:10px;color:var(--muted);font-weight:800;letter-spacing:0.6px">LẬT BÀI XIN QUẺ</div>
            <div class="t2d-fate-suit ${state.fateCheck.suit === 'hearts' || state.fateCheck.suit === 'diamonds' ? 'red' : ''}">
              <span>${state.fateCheck.rank}</span>
              <span>${state.fateCheck.suit === 'hearts' ? '♥' : state.fateCheck.suit === 'diamonds' ? '♦' : state.fateCheck.suit === 'clubs' ? '♣' : '♠'}</span>
            </div>
            <div style="font-size:12px;font-weight:900;color:var(--gold)">${state.fateCheck.title}</div>
          </div>
        </div>
      ` : ''}
    </div>

    <div class="t2d-hand-wrap">
      <div class="t2d-hand-top">
        <span>${state.selectedHandIdx !== null && handCards[state.selectedHandIdx].descVi ? `💡 ${handCards[state.selectedHandIdx].descVi}` : 'Chọn 1 lá bài trên tay rồi bấm vào đối thủ để thử hiệu ứng bắn đạn!'}</span>
        <span class="t2d-hand-count">${state.selectedHandIdx !== null ? `${handCards[state.selectedHandIdx].nameVi}` : `${handCards.length} lá trên tay`}</span>
      </div>
      <div class="t2d-hand" style="--hand-gap:${(() => {
        const len = handCards.length;
        if (state.tablePortrait) {
          if (len <= 4) return '6px';
          return `${Math.max(-44, Math.round((336 - len * 78) / (len - 1)))}px`;
        }
        return len <= 7 ? '8px' : `${Math.max(-34, Math.round((760 - len * 104) / (len - 1)))}px`;
      })()}">
        ${handCards.map((c, idx) => {
          const mid = (handCards.length - 1) / 2;
          const off = idx - mid;
          const fanDeg = state.tablePortrait ? (off * 2.2).toFixed(1) : (off * 1.1).toFixed(1);
          const fanY = Math.round(Math.abs(off) * Math.abs(off) * (state.tablePortrait ? 1.6 : 0.7));
          return `
          <div class="t2d-card ${c.grp.cls} ${c.reactive ? 'is-dim' : ''} ${state.selectedHandIdx === idx ? 'sel' : ''}" data-hcard="${idx}" style="--fan-deg:${fanDeg}deg;--fan-y:${fanY}px">
            <div class="t2d-ribbon"></div>
            <div class="t2d-card-top">
              <div class="t2d-sr ${c.suit === 'hearts' || c.suit === 'diamonds' ? 'red' : ''}">
                <span>${c.rank}</span>
                <span>${c.suit === 'hearts' ? '♥' : c.suit === 'diamonds' ? '♦' : c.suit === 'clubs' ? '♣' : '♠'}</span>
              </div>
            </div>
            ${c.grp.range ? `<div class="t2d-range-badge">${c.grp.range}</div>` : ''}
            <div class="t2d-art-frame">
              <img class="t2d-card-art" src="${c.artUrl}" alt="${c.nameVi}" />
            </div>
            <div class="t2d-card-foot">
              <div class="t2d-card-name">${c.nameVi}</div>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>
    </div>
    <div class="t2d-test-bar">
      <span class="t2d-test-title">Test VFX 22 lá cơ bản:</span>
      ${state.cards.filter((c) => (c.expansion || 'base') === 'base').map((c) => {
        const g = grpOf(c.category);
        return `<button class="t2d-vfx-btn ${g.cls}" data-vfx-card="${c.id}" title="${c.descriptionVi || ''}"><img src="/assets/games/loan-bien/cards/art/${c.id}.webp" alt="${c.nameVi}" /><span>${c.nameVi}</span></button>`;
      }).join('')}
    </div>
  `;

  host.querySelectorAll('[data-vfx-card]').forEach((b) => b.addEventListener('click', () => {
    const cid = b.dataset.vfxCard;
    const toIdx = state.tableSeats > 2 ? 2 : 1;
    playCardVFX(cid, 0, toIdx);
  }));
  host.querySelectorAll('[data-tcount]').forEach((b) => b.addEventListener('click', () => {
    state.tableSeats = Number(b.dataset.tcount);
    renderTabletop2D();
  }));
  host.classList.toggle('is-zoom', state.tableZoom > 1);
  document.getElementById('t2d-ori-port')?.addEventListener('click', () => { state.tablePortrait = !state.tablePortrait; renderTabletop2D(); });
  document.getElementById('t2d-btn-full')?.addEventListener('click', () => {
    try {
      const hostEl = document.getElementById('tabletop-2d') || document.documentElement;
      if (!document.fullscreenElement) hostEl.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    } catch {}
  });
  document.getElementById('t2d-btn-zoom')?.addEventListener('click', () => {
    const steps = [1, 1.2, 1.35];
    const next = steps[(steps.indexOf(state.tableZoom) + 1) % steps.length];
    state.tableZoom = next;
    renderTabletop2D();
  });
  document.getElementById('t2d-btn-snd')?.addEventListener('click', () => { state.soundOn = !state.soundOn; renderTabletop2D(); });
  document.getElementById('t2d-btn-voice')?.addEventListener('click', () => { state.voiceDemo = !state.voiceDemo; renderTabletop2D(); });
  document.getElementById('t2d-btn-fate')?.addEventListener('click', triggerFateCheck);
  host.querySelectorAll('[data-skin]').forEach((b) => b.addEventListener('click', () => {
    state.tableSkin = b.dataset.skin;
    playFoley('card');
    renderTabletop2D();
  }));
  document.getElementById('t2d-fate-close')?.addEventListener('click', () => { state.fateCheck = null; renderTabletop2D(); });
  host.querySelectorAll('[data-hcard]').forEach((el) => el.addEventListener('click', () => {
    const idx = Number(el.dataset.hcard);
    state.selectedHandIdx = state.selectedHandIdx === idx ? null : idx;
    playFoley('card');
    renderTabletop2D();
  }));
  host.querySelectorAll('[data-tseat]').forEach((el) => el.addEventListener('click', () => {
    const idx = Number(el.dataset.tseat);
    if (state.selectedHandIdx === null || idx === 0) return;
    const card = handCards[state.selectedHandIdx];
    state.discardCard = card;
    state.discardHistory = [...state.discardHistory, card].slice(-6);
    state.lastEvent = { icon: card.artUrl, text: `Bạn đánh ${card.nameVi} → ${seats[idx].name}` };
    state.selectedHandIdx = null;
    playCardVFX(card.id, 0, idx);
    toast(`Đã đánh ${card.nameVi} → ${seats[idx].name}`);
    setTimeout(() => renderTabletop2D(), 680);
  }));
  document.getElementById('t2d-btn-roll')?.addEventListener('click', triggerRoleRoll);
  document.getElementById('t2d-roll-again')?.addEventListener('click', triggerRoleRoll);
  document.getElementById('t2d-roll-accept')?.addEventListener('click', () => {
    if (!state.rollModal || state.rollModal.spinning) return;
    state.myRoll = { role: state.rollModal.role, char: state.rollModal.char };
    state.rollRound += 1;
    state.lastEvent = {
      icon: state.rollModal.char.id?.startsWith('base_') ? `/assets/games/loan-bien/characters/${state.rollModal.char.id}.webp` : state.rollModal.role.sprite,
      text: `Ván ${state.rollRound - 1}: Bạn là ${state.rollModal.role.label} — ${state.rollModal.char.name || state.rollModal.char.nameVi}`,
    };
    state.rollModal = null;
    playFoley('chime');
    renderTabletop2D();
    toast('Đã áp vai trò & nhân vật lên ghế của bạn!');
  });
  document.getElementById('t2d-btn-shuffle')?.addEventListener('click', triggerReshuffle);
  document.getElementById('t2d-deck-btn')?.addEventListener('click', triggerDrawCard);
}

document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
  b.classList.add('active');
  state.tab = b.dataset.tab;
  renderLeft();
}));

document.getElementById('search-input').addEventListener('input', (e) => {
  state.search = e.target.value;
  renderLeft();
});

document.querySelectorAll('[data-bg]').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('[data-bg]').forEach((x) => x.classList.remove('active'));
  b.classList.add('active');
  document.getElementById('stage').className = `stage bg-${b.dataset.bg}`;
}));

document.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('[data-zoom]').forEach((x) => x.classList.remove('active'));
  b.classList.add('active');
  state.zoom = Number(b.dataset.zoom);
  applyZoom();
}));

document.getElementById('btn-grid').addEventListener('click', (e) => {
  state.grid = !state.grid;
  e.target.classList.toggle('active', state.grid);
  document.getElementById('stage-grid').classList.toggle('on', state.grid);
});

document.getElementById('btn-show-panel').addEventListener('click', () => {
  setTableMode(false);
  const panel = state.assets.effects.find((a) => a.name === 'loan_bien_factions_animated.gif');
  if (!panel) return toast('Chưa có file loan_bien_factions_animated.gif');
  state.zoom = 1;
  document.querySelectorAll('[data-zoom]').forEach((x) => x.classList.toggle('active', x.dataset.zoom === '1'));
  selectAsset({ kind: 'effects', name: panel.name, url: panel.url });
});

document.getElementById('btn-toggle-table')?.addEventListener('click', () => setTableMode(!state.tableMode));
document.getElementById('btn-mode-table')?.addEventListener('click', () => setTableMode(!state.tableMode));

document.querySelectorAll('[data-fx]').forEach((b) => b.addEventListener('click', () => triggerFx(b.dataset.fx)));

document.getElementById('speed-range').addEventListener('input', (e) => {
  state.speed = Number(e.target.value);
  document.getElementById('speed-val').textContent = `${state.speed.toFixed(2)}x`;
  applyZoom();
});

document.getElementById('btn-upload').addEventListener('click', async () => {
  const file = document.getElementById('upload-file').files[0];
  if (!file) return toast('Chọn file PNG/GIF/WebP trước.');
  const kind = document.getElementById('upload-kind').value;
  const reader = new FileReader();
  reader.onload = async () => {
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, filename: file.name, dataUrl: reader.result }),
    }).then((r) => r.json());
    if (!res.ok) return toast(res.error || 'Lỗi upload');
    toast(`Đã lưu ${kind}/${res.name}`);
    await loadAll();
    state.tab = 'assets';
    document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x.dataset.tab === 'assets'));
    selectAsset({ kind, name: res.name, url: res.url });
  };
  reader.readAsDataURL(file);
});

document.getElementById('btn-export').addEventListener('click', async () => {
  if (!state.selectedAsset) return;
  const res = await fetch('/api/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: state.selectedAsset.kind, filename: state.selectedAsset.name }),
  }).then((r) => r.json());
  if (!res.ok) return toast(res.error || 'Lỗi xuất file');
  toast(`Đã xuất → ${res.exportedTo}`);
});

// Keyboard shortcuts for rapid asset review: A=Approve, R=Reject+note, Up/Down=Navigate
window.addEventListener('keydown', (e) => {
  const tag = (e.target?.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!state.selectedAsset) return;
  const key = e.key.toLowerCase();
  if (key === 'a') {
    e.preventDefault();
    submitReview(state.selectedAsset.name, 'approved', '', true);
  } else if (key === 'r') {
    e.preventDefault();
    state.reviewBoxOpen = true;
    document.getElementById('rv-note-wrap')?.classList.add('open');
    document.getElementById('rv-note-input')?.focus();
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const all = getSortedAssets();
    const idx = all.findIndex((a) => a.name === state.selectedAsset.name);
    if (idx === -1) return;
    const nextIdx = e.key === 'ArrowDown' ? (idx + 1) % all.length : (idx - 1 + all.length) % all.length;
    e.preventDefault();
    selectAsset(all[nextIdx]);
  }
});

loadAll();
applyZoom();
