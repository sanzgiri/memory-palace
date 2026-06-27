// app.js — Memory Palace client
import { PALACES, stationId, findStation, totalStationCount } from './palace-config.js';
import { newSrsState, updateSrs, isDue, daysUntilDue, GRADE } from './srs.js';

// ---------- Persistence ----------
// Per-user data shape:
// {
//   schemaVersion: 1,
//   items: { [stationId]: { id, content, mnemonic, createdAt, srs: {...}, history: [] } },
//   stats: { reviewsCount, correctCount, streakDays, lastReviewDay }
// }

const SCHEMA_VERSION = 1;
const LOCAL_KEY = 'memory-palace.v1';

const state = {
  userId: getOrCreateUserId(),
  currentPalaceId: PALACES[0].id,
  currentRoomIndex: 0,
  data: emptyData(),
  reviewQueue: [],
  reviewIndex: 0,
  mode: 'explore', // 'explore' | 'review'
  syncedAt: null,
};

function emptyData() {
  return {
    schemaVersion: SCHEMA_VERSION,
    items: {},
    stats: { reviewsCount: 0, correctCount: 0, streakDays: 0, lastReviewDay: null },
  };
}

function getOrCreateUserId() {
  let id = localStorage.getItem('memory-palace.userId');
  if (!id) {
    id = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    localStorage.setItem('memory-palace.userId', id);
  }
  return id;
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return emptyData();
    const parsed = JSON.parse(raw);
    if (parsed.schemaVersion !== SCHEMA_VERSION) return emptyData();
    return parsed;
  } catch {
    return emptyData();
  }
}

function saveLocal() {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(state.data));
}

async function loadRemote() {
  try {
    const r = await fetch(`/.netlify/functions/load-progress?userId=${encodeURIComponent(state.userId)}`);
    if (!r.ok) return null;
    const j = await r.json();
    if (j && j.progressData && j.progressData.schemaVersion === SCHEMA_VERSION) {
      return j.progressData;
    }
  } catch (e) {
    console.warn('Remote load failed (will use local only):', e.message);
  }
  return null;
}

async function saveRemote() {
  try {
    await fetch('/.netlify/functions/save-progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: state.userId, progressData: state.data }),
    });
    state.syncedAt = new Date();
  } catch (e) {
    console.warn('Remote save failed (kept local copy):', e.message);
  }
}

async function persist() {
  saveLocal();
  // Fire-and-forget remote sync (best-effort)
  saveRemote();
}

// ---------- Helpers ----------
function currentPalace() {
  return PALACES.find((p) => p.id === state.currentPalaceId);
}
function currentRoom() {
  return currentPalace().rooms[state.currentRoomIndex];
}
function itemFor(stid) {
  return state.data.items[stid] || null;
}

// ---------- Rendering ----------
function render() {
  renderHeader();
  if (state.mode === 'review') renderReview();
  else renderExplore();
}

function renderHeader() {
  const palace = currentPalace();
  const total = totalStationCount();
  const filled = Object.keys(state.data.items).length;
  const due = Object.values(state.data.items).filter((i) => isDue(i.srs)).length;

  document.getElementById('header').innerHTML = `
    <div class="brand">
      <span class="logo">🏛️</span>
      <div>
        <h1>${palace.name}</h1>
        <p class="subtitle">${palace.description}</p>
      </div>
    </div>
    <div class="stats">
      <div class="stat"><span class="stat-num">${filled}</span><span class="stat-label">/ ${total} loci</span></div>
      <div class="stat"><span class="stat-num ${due > 0 ? 'stat-due' : ''}">${due}</span><span class="stat-label">due today</span></div>
      <div class="stat"><span class="stat-num">${state.data.stats.streakDays}</span><span class="stat-label">day streak</span></div>
    </div>
    <div class="header-actions">
      <button class="btn btn-secondary" id="btn-help" title="How to use this app">? Help</button>
      <button class="btn btn-secondary" id="btn-lessons" title="How to use a memory palace">📖 Lessons</button>
      <button class="btn ${due > 0 ? 'btn-primary' : 'btn-secondary'}" id="btn-review">
        ${state.mode === 'review' ? '✕ Exit Review' : `▶ Review (${due})`}
      </button>
      <button class="btn btn-secondary" id="btn-export" title="Export memories as CSV">⇣ CSV</button>
    </div>
  `;
  document.getElementById('btn-review').onclick = toggleReview;
  document.getElementById('btn-lessons').onclick = openLessons;
  document.getElementById('btn-help').onclick = openHelp;
  document.getElementById('btn-export').onclick = exportCsv;
}

function renderExplore() {
  const palace = currentPalace();
  const room = currentRoom();
  const totalRooms = palace.rooms.length;

  const stationsHtml = room.stations.map((s) => {
    const stid = stationId(palace.id, room.id, s.order);
    const item = itemFor(stid);
    const due = item && isDue(item.srs);
    const stateClass = !item ? 'empty' : due ? 'due' : 'filled';
    return `
      <button class="station station-${stateClass}"
              style="left:${s.x}%; top:${s.y}%"
              data-stid="${stid}"
              title="${s.order}. ${s.name}${item ? '\n— ' + item.content : ''}">
        <span class="station-num">${s.order}</span>
        <span class="station-label">${s.name}</span>
        ${due ? '<span class="station-badge">!</span>' : ''}
      </button>`;
  }).join('');

  document.getElementById('main').innerHTML = `
    <nav class="room-nav">
      <button class="nav-btn" id="prev-room" ${state.currentRoomIndex === 0 ? 'disabled' : ''}>← Prev Room</button>
      <div class="room-tabs">
        ${palace.rooms.map((r, i) => `
          <button class="room-tab ${i === state.currentRoomIndex ? 'active' : ''}" data-i="${i}">
            ${i + 1}. ${r.name}
          </button>`).join('')}
      </div>
      <button class="nav-btn" id="next-room" ${state.currentRoomIndex === totalRooms - 1 ? 'disabled' : ''}>Next Room →</button>
    </nav>

    <div class="palace-stage">
      <div class="room-canvas" style="background-image:url('${room.background}')">
        ${stationsHtml}
      </div>
      <p class="hint">Click any station to place or review a memory. Use ← / → keys to walk the palace. <span class="hint-alt">Alt+click empty space to capture coordinates for a new room render.</span></p>
    </div>
  `;

  document.getElementById('prev-room').onclick = () => { if (state.currentRoomIndex > 0) { state.currentRoomIndex--; render(); } };
  document.getElementById('next-room').onclick = () => { if (state.currentRoomIndex < totalRooms - 1) { state.currentRoomIndex++; render(); } };
  document.querySelectorAll('.room-tab').forEach((el) => {
    el.onclick = () => { state.currentRoomIndex = Number(el.dataset.i); render(); };
  });
  document.querySelectorAll('.station').forEach((el) => {
    el.onclick = () => openStationModal(el.dataset.stid);
  });

  // Coord-picker: Alt+click on the room canvas reports the % position.
  // Used when swapping in a new room render to realign station hotspots.
  const canvas = document.querySelector('.room-canvas');
  if (canvas) {
    canvas.addEventListener('click', (e) => {
      if (!e.altKey) return;
      // Ignore clicks on station buttons themselves
      if (e.target.closest('.station')) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top)  / rect.height) * 100;
      showCoordToast(currentRoom().name, x, y, e.clientX, e.clientY);
    });
  }
}

function showCoordToast(roomName, x, y, screenX, screenY) {
  const xStr = x.toFixed(1);
  const yStr = y.toFixed(1);
  const snippet = `x: ${xStr}, y: ${yStr}`;
  // Visual marker that fades
  const dot = document.createElement('div');
  dot.className = 'coord-marker';
  dot.style.left = screenX + 'px';
  dot.style.top  = screenY + 'px';
  dot.textContent = snippet;
  document.body.appendChild(dot);
  setTimeout(() => dot.remove(), 2500);

  // Persistent toast at bottom right with copy-to-clipboard
  const existing = document.getElementById('coord-toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.id = 'coord-toast';
  toast.className = 'coord-toast';
  toast.innerHTML = `
    <div class="coord-toast-head">Coord picker — ${escapeHtml(roomName)}</div>
    <code>x: ${xStr}, y: ${yStr}</code>
    <button class="btn btn-secondary" id="copy-coord">Copy</button>
    <button class="coord-toast-x" aria-label="Close">✕</button>
  `;
  document.body.appendChild(toast);
  toast.querySelector('#copy-coord').onclick = () => {
    navigator.clipboard.writeText(`x: ${xStr}, y: ${yStr}`);
    toast.querySelector('#copy-coord').textContent = 'Copied!';
  };
  toast.querySelector('.coord-toast-x').onclick = () => toast.remove();
  console.log(`[coord-picker] ${roomName}: x: ${xStr}, y: ${yStr}`);
}

// ---------- Station Modal (add / edit) ----------
function openStationModal(stid) {
  const ctx = findStation(stid);
  if (!ctx) return;
  const item = itemFor(stid);

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-head">
        <h2>${ctx.room.name} — Station ${ctx.station.order}: ${ctx.station.name}</h2>
        <button class="modal-x" aria-label="Close">✕</button>
      </div>
      <div class="modal-body">
        <label>What do you want to remember?</label>
        <textarea id="f-content" rows="2" placeholder="e.g. The atomic number of Gold is 79">${escapeHtml(item?.content || '')}</textarea>

        <label>Vivid mnemonic image / story</label>
        <textarea id="f-mnemonic" rows="3" placeholder="A bizarre scene combining the fact with this station. Bigger, weirder, more sensory = better.">${escapeHtml(item?.mnemonic || '')}</textarea>

        <div class="row">
          <button class="btn btn-ghost" id="btn-suggest">✨ Suggest mnemonic (AI)</button>
          ${item ? `<span class="srs-meta">Reviewed ${item.srs.repetitions}×, next in ${daysUntilDue(item.srs)}d</span>` : ''}
        </div>
      </div>
      <div class="modal-foot">
        ${item ? '<button class="btn btn-danger" id="btn-delete">Delete</button>' : '<span></span>'}
        <div>
          <button class="btn btn-secondary" id="btn-cancel">Cancel</button>
          <button class="btn btn-primary" id="btn-save">${item ? 'Update' : 'Place memory'}</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(modal);

  const close = () => modal.remove();
  modal.querySelector('.modal-x').onclick = close;
  modal.querySelector('#btn-cancel').onclick = close;
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

  modal.querySelector('#btn-suggest').onclick = async () => {
    const content = modal.querySelector('#f-content').value.trim();
    if (!content) { alert('Enter the fact first.'); return; }
    const btn = modal.querySelector('#btn-suggest');
    btn.disabled = true; btn.textContent = '✨ Generating…';
    try {
      const r = await fetch('/.netlify/functions/generate-mnemonic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, stationName: ctx.station.name, roomName: ctx.room.name }),
      });
      const j = await r.json();
      if (j.mnemonic) modal.querySelector('#f-mnemonic').value = j.mnemonic;
      else alert(j.error || 'Could not generate. Try writing your own — it actually trains you better.');
    } catch (e) {
      alert('AI suggest unavailable. Write your own mnemonic: bizarre, sensory, in motion.');
    } finally {
      btn.disabled = false; btn.textContent = '✨ Suggest mnemonic (AI)';
    }
  };

  if (item) {
    modal.querySelector('#btn-delete').onclick = () => {
      if (!confirm('Delete this memory? The station stays — only the content is removed.')) return;
      delete state.data.items[stid];
      persist(); close(); render();
    };
  }

  modal.querySelector('#btn-save').onclick = () => {
    const content = modal.querySelector('#f-content').value.trim();
    const mnemonic = modal.querySelector('#f-mnemonic').value.trim();
    if (!content || !mnemonic) { alert('Both fields are required.'); return; }
    const existing = itemFor(stid);
    state.data.items[stid] = {
      id: stid,
      content,
      mnemonic,
      createdAt: existing?.createdAt || new Date().toISOString(),
      srs: existing?.srs || newSrsState(),
      history: existing?.history || [],
    };
    persist(); close(); render();
  };
}

// ---------- Review mode ----------
function toggleReview() {
  if (state.mode === 'review') {
    state.mode = 'explore';
    render();
    return;
  }
  const due = Object.values(state.data.items).filter((i) => isDue(i.srs));
  if (due.length === 0) {
    alert('Nothing due today. Place new memories or come back tomorrow.');
    return;
  }
  // Walk the palace in fixed order: palace → room order → station order
  due.sort((a, b) => a.id.localeCompare(b.id));
  state.reviewQueue = due.map((i) => i.id);
  state.reviewIndex = 0;
  state.mode = 'review';
  render();
}

function renderReview() {
  if (state.reviewIndex >= state.reviewQueue.length) {
    document.getElementById('main').innerHTML = `
      <div class="review-done">
        <h2>🏆 Review complete</h2>
        <p>You walked your palace and re-touched every due memory.</p>
        <button class="btn btn-primary" onclick="location.reload()">Back to palace</button>
      </div>`;
    return;
  }

  const stid = state.reviewQueue[state.reviewIndex];
  const ctx = findStation(stid);
  const item = itemFor(stid);
  const room = ctx.room;
  const s = ctx.station;

  document.getElementById('main').innerHTML = `
    <div class="review-stage">
      <div class="review-progress">Memory ${state.reviewIndex + 1} of ${state.reviewQueue.length}</div>
      <div class="room-canvas review-canvas" style="background-image:url('${room.background}')">
        <div class="station station-spotlight" style="left:${s.x}%; top:${s.y}%">
          <span class="station-num">${s.order}</span>
          <span class="station-label">${s.name}</span>
        </div>
      </div>
      <div class="review-card">
        <p class="review-cue">You are in the <b>${room.name}</b>, at the <b>${s.name}</b>.</p>
        <p class="review-q">What did you place here?</p>
        <div id="answer-area">
          <button class="btn btn-primary btn-lg" id="btn-reveal">Show answer</button>
        </div>
      </div>
    </div>`;

  document.getElementById('btn-reveal').onclick = () => {
    document.getElementById('answer-area').innerHTML = `
      <div class="answer-box">
        <div class="answer-label">Memory</div>
        <div class="answer-content">${escapeHtml(item.content)}</div>
        <div class="answer-label">Your image</div>
        <div class="answer-mnemonic">${escapeHtml(item.mnemonic)}</div>
      </div>
      <div class="grade-row">
        <button class="grade-btn grade-again" data-g="0">Again<small>1d</small></button>
        <button class="grade-btn grade-hard"  data-g="1">Hard<small>~3d</small></button>
        <button class="grade-btn grade-good"  data-g="2">Good<small>~1w</small></button>
        <button class="grade-btn grade-easy"  data-g="3">Easy<small>~2w+</small></button>
      </div>`;
    document.querySelectorAll('.grade-btn').forEach((b) => {
      b.onclick = () => gradeCurrent(Number(b.dataset.g));
    });
  };
}

function gradeCurrent(grade) {
  const stid = state.reviewQueue[state.reviewIndex];
  const item = state.data.items[stid];
  const prev = item.srs;
  const next = updateSrs(prev, grade);
  item.srs = next;
  item.history = (item.history || []).concat([{ at: next.lastReviewedAt, grade, intervalDays: next.intervalDays }]).slice(-50);

  // stats
  const stats = state.data.stats;
  stats.reviewsCount += 1;
  if (grade >= GRADE.GOOD) stats.correctCount += 1;
  const today = new Date().toISOString().slice(0, 10);
  if (stats.lastReviewDay !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    stats.streakDays = stats.lastReviewDay === yesterday ? stats.streakDays + 1 : 1;
    stats.lastReviewDay = today;
  }

  persist();
  state.reviewIndex += 1;
  render();
}

// ---------- Lessons ----------
const LESSONS = [
  {
    title: '1. The Method of Loci',
    body: `For 2,500 years, memory champions have used the same trick: convert what you
    want to remember into a vivid image, and place that image at a known spot in a
    familiar place. Your brain is wired for space and pictures — not for naked facts.`,
  },
  {
    title: '2. Why this palace never changes',
    body: `Reusing a palace by "redecorating" causes <b>ghosting</b>: old images bleed
    into new ones and recall collapses. We keep rooms, stations, and the route fixed.
    If a palace fills up, you <b>fallow</b> it (let images fade) or build a new one
    — never edit it.`,
  },
  {
    title: '3. How to make an image stick',
    body: `Make it: <b>bizarre</b> (the chandelier is on fire), <b>in motion</b>
    (it's swinging), <b>sensory</b> (it smells like burnt sugar), and <b>interacting</b>
    with the station (the wax drips on the welcome mat). Boring images don't stick.`,
  },
  {
    title: '4. Compounding — the infinite palace',
    body: `Don't add rooms — add <i>layers</i> at the same station. A grandfather clock
    can host a whole interacting scene of 3–5 objects. Master memorizers use one
    palace for thousands of items this way.`,
  },
  {
    title: '5. Spaced repetition closes the loop',
    body: `An image without review fades in days. Each station you review tells the app
    when to surface it again. Walk your palace daily — even 5 minutes locks memories
    in for years.`,
  },
];

function openLessons() {
  openInfoModal('How to use your Memory Palace', LESSONS.map((l) => `<section><h3>${l.title}</h3><p>${l.body}</p></section>`).join(''));
}

function openHelp() {
  const html = `
    <section>
      <h3>The 60-second loop</h3>
      <ol>
        <li><b>Pick a station</b> — click an empty hotspot.</li>
        <li><b>Type the fact</b> — what you want to remember.</li>
        <li><b>Make the image weird</b> — hit ✨ Suggest, then <i>edit it</i> to be more bizarre, moving, sensory, and physically interacting with the station.</li>
        <li><b>Place it.</b> Close your eyes and re-see the scene at the station for 5 seconds before moving on.</li>
        <li><b>Review daily</b> — hit ▶ Review every morning, even for 2 cards.</li>
      </ol>
    </section>
    <section>
      <h3>Grading honestly</h3>
      <table class="help-table">
        <tr><td><span class="grade-tag grade-again">Again</span></td><td>Forgot or wrong — the image is broken. Rewrite the mnemonic.</td></tr>
        <tr><td><span class="grade-tag grade-hard">Hard</span></td><td>Got it but slow / unsure.</td></tr>
        <tr><td><span class="grade-tag grade-good">Good</span></td><td>Normal recall — your default.</td></tr>
        <tr><td><span class="grade-tag grade-easy">Easy</span></td><td>Instant. Use sparingly.</td></tr>
      </table>
    </section>
    <section>
      <h3>Your first week</h3>
      <ol>
        <li><b>Day 1:</b> Walk all 5 rooms twice. Place nothing. Memorize the loci.</li>
        <li><b>Day 2:</b> Place 5 low-stakes items. Edit every AI suggestion to be weirder.</li>
        <li><b>Day 3–6:</b> Review first, then add 5–10 per day. Grade honestly.</li>
        <li><b>Day 7:</b> Walk the palace in your head. Fix any foggy mnemonics.</li>
      </ol>
    </section>
    <section>
      <h3>The rules</h3>
      <ul>
        <li><b>The palace never changes.</b> No renaming, no moving stations. Editing breaks recall (ghosting).</li>
        <li><b>Bizarre &gt; clever.</b> A boring image is a forgotten image.</li>
        <li><b>5 minutes daily &gt; 1 hour weekly.</b> Spaced contact is the actual mechanism.</li>
      </ul>
      <p class="hint">Full guide: <code>docs/USAGE.md</code> in your repo.</p>
    </section>`;
  openInfoModal('Quick start — use this app effectively', html);
}

function openInfoModal(title, bodyHtml) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-head">
        <h2>${escapeHtml(title)}</h2>
        <button class="modal-x">✕</button>
      </div>
      <div class="modal-body lessons">${bodyHtml}</div>
      <div class="modal-foot">
        <span></span>
        <button class="btn btn-primary" id="info-close">Got it</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  const close = () => modal.remove();
  modal.querySelector('.modal-x').onclick = close;
  modal.querySelector('#info-close').onclick = close;
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
}

// ---------- CSV export ----------
function exportCsv() {
  const rows = [['palace', 'room', 'station_order', 'station_name', 'content', 'mnemonic', 'created_at', 'reps', 'interval_days', 'ease', 'due_date']];
  for (const [stid, item] of Object.entries(state.data.items)) {
    const ctx = findStation(stid);
    if (!ctx) continue;
    rows.push([
      ctx.palace.name, ctx.room.name, ctx.station.order, ctx.station.name,
      item.content, item.mnemonic, item.createdAt,
      item.srs.repetitions, item.srs.intervalDays, item.srs.easeFactor, item.srs.dueDate,
    ]);
  }
  const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `memory-palace-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click(); URL.revokeObjectURL(url);
}
function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// ---------- Utilities ----------
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// ---------- Keyboard ----------
window.addEventListener('keydown', (e) => {
  if (document.querySelector('.modal-backdrop')) return;
  if (state.mode === 'review') return;
  const palace = currentPalace();
  if (e.key === 'ArrowLeft' && state.currentRoomIndex > 0) { state.currentRoomIndex--; render(); }
  if (e.key === 'ArrowRight' && state.currentRoomIndex < palace.rooms.length - 1) { state.currentRoomIndex++; render(); }
});

// ---------- Boot ----------
(async function boot() {
  // Local first (instant), then merge remote if newer
  state.data = loadLocal();
  const remote = await loadRemote();
  if (remote) {
    // Trivial last-write-wins by reviewsCount; replace if remote has more activity
    const remoteReviews = remote.stats?.reviewsCount || 0;
    const localReviews  = state.data.stats?.reviewsCount || 0;
    if (remoteReviews > localReviews || Object.keys(remote.items || {}).length > Object.keys(state.data.items).length) {
      state.data = remote;
      saveLocal();
    }
  }
  render();
})();
