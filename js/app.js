// --- app.js --- //
const state = {
  barrios: [],
  rutas: [],
  alerts: [],
  lang: 'es',
  favs: JSON.parse(localStorage.getItem('favs') || '[]'),
  lowData: localStorage.getItem('lowData') === 'true',
};

const qs = (s) => document.querySelector(s);
const $ = (id) => document.getElementById(id);

// ======== INIT ======== //
window.addEventListener('DOMContentLoaded', async () => {
  await loadData();
  renderBarrios();
  renderFavs();
  renderAlerts();
  registerSW();

  $('searchForm').addEventListener('submit', handleSearch);
  $('swapBtn').addEventListener('click', swapInputs);
  $('langBtn').addEventListener('click', toggleLang);
  $('themeBtn').addEventListener('click', toggleTheme);
});

// ======== DATA LOAD ======== //
async function loadData() {
  const [barrios, rutas, alerts, dict] = await Promise.all([
    fetch('data/barrios.json').then(r=>r.json()),
    fetch('data/rutas.json').then(r=>r.json()),
    fetch('data/alerts.json').then(r=>r.json()),
    fetch('data/i18n.json').then(r=>r.json()),
  ]);
  state.barrios = barrios;
  state.rutas = rutas;
  state.alerts = alerts;
  state.dict = dict;
  applyLang();
}

// ======== UI ======== //
function renderBarrios() {
  const list = $('barriosList');
  list.innerHTML = state.barrios.map(b => `<option value="${b}">`).join('');
}

function renderAlerts() {
  const c = $('alerts');
  if (!state.alerts.length) {
    c.innerHTML = `<p>No hay alertas.</p>`;
    return;
  }
  c.innerHTML = state.alerts.map(a => `
    <div class="alert">
      <strong>${a.tipo}</strong>: ${a.mensaje}
    </div>
  `).join('');
}

function renderFavs() {
  $('countFavs').textContent = state.favs.length;
  const list = $('favsList');
  list.innerHTML = state.favs.map(f =>
    `<li>${f.origen} ➜ ${f.destino} <button onclick="removeFav('${f.id}')">✕</button></li>`
  ).join('');
}

function renderMinimap(origen, destino) {
  const map = $('minimap');
  map.innerHTML = `
    <svg viewBox="0 0 200 200">
      <circle cx="40" cy="160" r="8" fill="#0b79f7"></circle>
      <text x="20" y="180" font-size="10">${origen}</text>
      <circle cx="160" cy="40" r="8" fill="#0b79f7"></circle>
      <text x="140" y="30" font-size="10">${destino}</text>
      <line x1="40" y1="160" x2="160" y2="40" stroke="#4da3ff" stroke-width="3"/>
    </svg>
  `;
}

// ======== SEARCH ======== //
function handleSearch(e) {
  e.preventDefault();
  const o = $('origen').value.trim();
  const d = $('destino').value.trim();
  if (!o || !d) return;
  renderMinimap(o, d);
  const rutas = calcRutas(o, d);
  renderRutas(rutas, o, d);
}

function calcRutas(o, d) {
  return state.rutas
    .filter(r => r.origen === o && r.destino === d)
    .sort((a,b) => a.tiempo - b.tiempo);
}

function renderRutas(rutas, o, d) {
  const cont = $('estimations');
  if (!rutas.length) {
    cont.innerHTML = `<p>No se encontraron rutas entre ${o} y ${d}.</p>`;
    return;
  }
  cont.innerHTML = rutas.map(r => `
    <div class="route">
      <div class="meta">
        <span class="badge">${r.tipo}</span>
        <span>${r.tiempo} min</span>
        <span>${r.costo} RD$</span>
      </div>
      <button class="fav" title="Guardar favorita" onclick="saveFav('${r.id}','${o}','${d}')">⭐</button>
    </div>
  `).join('');
}

function swapInputs() {
  const o = $('origen'), d = $('destino');
  [o.value, d.value] = [d.value, o.value];
}

// ======== FAVORITES ======== //
function saveFav(id, origen, destino) {
  if (state.favs.find(f => f.id === id)) return;
  state.favs.push({id, origen, destino});
  localStorage.setItem('favs', JSON.stringify(state.favs));
  renderFavs();
}
function removeFav(id) {
  state.favs = state.favs.filter(f => f.id !== id);
  localStorage.setItem('favs', JSON.stringify(state.favs));
  renderFavs();
}
window.removeFav = removeFav;
window.saveFav = saveFav;

// ======== LANG ======== //
function toggleLang() {
  state.lang = state.lang === 'es' ? 'en' : 'es';
  applyLang();
}
function applyLang() {
  const d = state.dict?.[state.lang];
  if (!d) return;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (d[key]) el.textContent = d[key];
  });
  $('langBtn').textContent = state.lang.toUpperCase();
}

// ======== THEME ======== //
function toggleTheme() {
  document.documentElement.classList.toggle('dark');
}

// ======== PWA ======== //
async function registerSW() {
  if ('serviceWorker' in navigator) {
    try { await navigator.serviceWorker.register('service-worker.js'); }
    catch (err) { console.warn('SW fail', err); }
  }
}
