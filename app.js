import {
  RESTAURANT_AREAS,
  ZONE_TYPES,
  generateId,
  getZoneMeta,
  loadZones,
  resetZones,
  saveZones,
} from './data.js';
import { Restaurant3D } from './restaurant3d.js';

const SWATCHES = [
  '#2dd4bf', // Mint Voltis
  '#10b981', // Émeraude
  '#38bdf8', // Cyan givré
  '#f59e0b', // Ambre cuisson
  '#8b5cf6', // Violet bar
  '#ec4899', // Rose pâtisserie
  '#ef4444', // Rouge alerte
  '#94a3b8', // Argent
];

let zones = loadZones();
let selectedId = null;
let featuredIndex = 0;
let deleteArmed = false;
let deleteArmTimer = null;

const liveEvents = [
  { time: '14:22', text: 'Chambre froide stable à 2.4°C (HACCP OK)', tone: 'mint' },
  { time: '14:18', text: 'Table 3 installée — Menu dégustation', tone: 'mint' },
  { time: '14:12', text: 'Réserve : réassort softs prévu lundi', tone: 'amber' },
  { time: '14:05', text: 'Terrasse arrière ouverte — 24 couverts', tone: 'mint' },
];

// DOM Elements
const canvasContainer = document.getElementById('canvas-container');
const labelsLayer = document.getElementById('labels-layer');
const plotTooltip = document.getElementById('plot-tooltip');

const navOverview = document.getElementById('nav-overview');
const navNewZone = document.getElementById('nav-new-zone');
const navResetCam = document.getElementById('nav-reset-cam');
const navAlerts = document.getElementById('nav-alerts');
const navResetData = document.getElementById('nav-reset-data');

const btnModeOpen = document.getElementById('btn-mode-open');
const btnModeRoof = document.getElementById('btn-mode-roof');
const liveTimeEl = document.getElementById('live-time');
const liveDateEl = document.getElementById('live-date');

const siteSub = document.getElementById('site-sub');
const kpiCovers = document.getElementById('kpi-covers');
const kpiKitchen = document.getElementById('kpi-kitchen');
const miniZoneList = document.getElementById('mini-zone-list');

// Bottom Dock Elements
const fcKicker = document.getElementById('fc-kicker');
const fcStatus = document.getElementById('fc-status');
const fcTitle = document.getElementById('fc-title');
const fcCount = document.getElementById('fc-count');
const fcUnit = document.getElementById('fc-unit');
const btnOpenSelectedDrawer = document.getElementById('btn-open-selected-drawer');
const btnPrevZone = document.getElementById('btn-prev-zone');
const btnNextZone = document.getElementById('btn-next-zone');

const splitTotalChip = document.getElementById('split-total-chip');
const splitHeroNum = document.getElementById('split-hero-num');
const segmentedBar = document.getElementById('segmented-bar');
const splitFoh = document.getElementById('split-foh');
const splitBoh = document.getElementById('split-boh');
const splitExt = document.getElementById('split-ext');
const eventsList = document.getElementById('events-list');

// Drawer Elements
const drawer = document.getElementById('zone-drawer');
const drawerAccentBar = document.getElementById('drawer-accent-bar');
const btnCloseDrawer = document.getElementById('btn-close-drawer');
const drawerTypeBadge = document.getElementById('drawer-type-badge');
const drawerLocationChip = document.getElementById('drawer-location-chip');
const drawerTitle = document.getElementById('drawer-title');
const drawerDesc = document.getElementById('drawer-desc');
const btnFocusZone = document.getElementById('btn-focus-zone');
const tabBtns = document.querySelectorAll('.tab-btn');
const tabManage = document.getElementById('tab-manage');
const tabEdit = document.getElementById('tab-edit');
const zoneContent = document.getElementById('zone-content');

// Edit Form Elements
const editForm = document.getElementById('edit-zone-form');
const editName = document.getElementById('edit-name');
const editType = document.getElementById('edit-type');
const editCustomLabelGroup = document.getElementById('edit-custom-label-group');
const editCustomLabel = document.getElementById('edit-custom-label');
const editColor = document.getElementById('edit-color');
const editSwatches = document.getElementById('edit-swatches');
const editDescription = document.getElementById('edit-description');
const btnDeleteZone = document.getElementById('btn-delete-zone');

// Create Modal Elements
const createModal = document.getElementById('create-modal');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCancelModal = document.getElementById('btn-cancel-modal');
const createForm = document.getElementById('create-zone-form');
const createName = document.getElementById('create-name');
const createType = document.getElementById('create-type');
const createArea = document.getElementById('create-area');
const createCustomLabelGroup = document.getElementById('create-custom-label-group');
const createCustomLabel = document.getElementById('create-custom-label');
const createColor = document.getElementById('create-color');
const createSwatches = document.getElementById('create-swatches');
const createDescription = document.getElementById('create-description');

const toastContainer = document.getElementById('toast-container');

// Initialize 3D Restaurant Digital Twin
const resto = new Restaurant3D(canvasContainer, labelsLayer, {
  onZoneClick: (id) => selectZone(id, true, true),
  onEmptyAreaClick: (areaId) => openCreateModal(areaId),
  onEmptyAreaHover: (areaId, cx, cy) => {
    if (areaId) {
      const area = RESTAURANT_AREAS.find((a) => a.id === areaId);
      plotTooltip.textContent = `＋ Aménager — ${area ? area.label : 'Plateforme libre'}`;
      plotTooltip.style.left = `${cx}px`;
      plotTooltip.style.top = `${cy}px`;
      plotTooltip.classList.remove('hidden');
    } else {
      plotTooltip.classList.add('hidden');
    }
  },
  onBackgroundClick: () => closeDrawer(),
});

function showToast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 2500);
}

function pushEvent(text, tone = 'mint') {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  liveEvents.unshift({ time: `${hh}:${mm}`, text, tone });
  if (liveEvents.length > 8) liveEvents.pop();
  renderEvents();
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getZone(id) {
  return zones.find((z) => z.id === id) || null;
}

function getFreeAreas() {
  const used = new Set(zones.map((z) => z.areaId));
  return RESTAURANT_AREAS.filter((a) => !used.has(a.id));
}

// Live Clock
function updateClock() {
  const now = new Date();
  liveTimeEl.textContent = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  liveDateEl.textContent = now.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}
updateClock();
setInterval(updateClock, 15000);

// Color Swatches
function initSwatches(container, colorInput) {
  container.innerHTML = '';
  for (const hex of SWATCHES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch-btn';
    btn.style.background = hex;
    btn.dataset.hex = hex;
    btn.addEventListener('click', () => {
      colorInput.value = hex;
      syncSwatches(container, hex);
    });
    container.appendChild(btn);
  }
  colorInput.addEventListener('input', () => syncSwatches(container, colorInput.value));
}

function syncSwatches(container, activeHex) {
  const norm = String(activeHex || '').toLowerCase();
  container.querySelectorAll('.swatch-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.hex.toLowerCase() === norm);
  });
}

initSwatches(createSwatches, createColor);
initSwatches(editSwatches, editColor);

// =========================================================================
// RENDER DASHBOARD & SYNC 3D
// =========================================================================

function refreshAll(rebuild3D = true) {
  saveZones(zones);
  if (rebuild3D) {
    resto.syncZones(zones);
  }
  renderLeftRail();
  renderFeaturedCard();
  renderSplitBar();
  renderEvents();
  if (selectedId) {
    const z = getZone(selectedId);
    if (z) renderDrawer(z);
    else closeDrawer();
  }
}

function renderLeftRail() {
  siteSub.textContent = `${zones.length} espaces actifs • Flux temps réel`;

  const kitchenTypes = new Set(['cuisine', 'patisserie', 'plonge', 'chambre_froide', 'reserve']);
  const kitchenCount = zones.filter((z) => kitchenTypes.has(z.type)).length;
  kpiKitchen.textContent = `${kitchenCount}/5`;

  const totalItems = zones.reduce((acc, z) => acc + z.items.length, 0);
  kpiCovers.textContent = String(24 + totalItems);

  miniZoneList.innerHTML = '';
  for (const z of zones) {
    const meta = getZoneMeta(z);
    const btn = document.createElement('button');
    btn.className = 'mini-zone-btn' + (z.id === selectedId ? ' active' : '');
    btn.innerHTML = `
      <span class="mini-zone-left">
        <span class="mini-zone-dot" style="background:${z.color}"></span>
        <span>${escapeHtml(z.name)}</span>
      </span>
      <span>${z.items.length}</span>
    `;
    btn.addEventListener('click', () => selectZone(z.id, true, true));
    miniZoneList.appendChild(btn);
  }
}

function renderFeaturedCard() {
  if (zones.length === 0) {
    fcKicker.textContent = 'AUCUN ESPACE';
    fcTitle.textContent = 'Cliquez sur ＋ Nouvel espace';
    fcCount.textContent = '0';
    fcUnit.textContent = '';
    return;
  }

  let idx = featuredIndex % zones.length;
  if (selectedId) {
    const found = zones.findIndex((z) => z.id === selectedId);
    if (found >= 0) {
      idx = found;
      featuredIndex = found;
    }
  }
  const z = zones[idx];
  const meta = getZoneMeta(z);

  fcKicker.textContent = `ESPACE • ${idx + 1}/${zones.length}`;
  fcStatus.textContent = `● ${meta.statusPill || 'Actif'}`;
  fcTitle.textContent = `${meta.icon} ${z.name}`;
  fcCount.textContent = String(z.items.length);
  fcUnit.textContent = meta.unit;
}

function renderSplitBar() {
  const foh = zones.filter((z) => z.type === 'salle' || z.type === 'bar').length;
  const boh = zones.filter((z) => ['cuisine', 'patisserie', 'plonge', 'chambre_froide', 'reserve'].includes(z.type)).length;
  const ext = zones.length - foh - boh;

  splitTotalChip.textContent = `${zones.length} actifs`;
  splitHeroNum.textContent = String(zones.length);
  splitFoh.textContent = String(foh);
  splitBoh.textContent = String(boh);
  splitExt.textContent = String(ext);

  const totalTicks = 20;
  const total = Math.max(1, zones.length);
  const fohTicks = Math.round((foh / total) * totalTicks);
  const bohTicks = Math.round((boh / total) * totalTicks);
  const extTicks = totalTicks - fohTicks - bohTicks;

  segmentedBar.innerHTML = '';
  for (let i = 0; i < totalTicks; i++) {
    const tick = document.createElement('div');
    tick.className = 'seg-tick';
    if (i < fohTicks) tick.classList.add('mint');
    else if (i < fohTicks + bohTicks) tick.classList.add('cyan');
    else if (extTicks > 0) tick.classList.add('amber');
    segmentedBar.appendChild(tick);
  }
}

function renderEvents() {
  eventsList.innerHTML = liveEvents
    .slice(0, 4)
    .map(
      (ev) => `
      <div class="event-row">
        <span class="ev-time">${ev.time}</span>
        <span class="ev-dot ${ev.tone === 'amber' ? 'amber' : ''}"></span>
        <span class="ev-text">${escapeHtml(ev.text)}</span>
      </div>`
    )
    .join('');
}

// =========================================================================
// DRAWER & ZONE CRUD
// =========================================================================

function resetDeleteArm() {
  deleteArmed = false;
  clearTimeout(deleteArmTimer);
  btnDeleteZone.classList.remove('confirming');
  btnDeleteZone.textContent = '🗑️ Supprimer cet espace';
}

function selectZone(id, shouldFocus = false, openDrawer = true) {
  const z = getZone(id);
  if (!z) return;
  selectedId = id;
  resetDeleteArm();
  resto.setSelectedZone(id);
  if (shouldFocus) resto.focusZone(id);

  if (openDrawer) {
    drawer.classList.remove('hidden');
    drawer.setAttribute('aria-hidden', 'false');
    renderDrawer(z);
  }
  renderLeftRail();
  renderFeaturedCard();
}

function closeDrawer() {
  selectedId = null;
  resetDeleteArm();
  resto.setSelectedZone(null);
  drawer.classList.add('hidden');
  drawer.setAttribute('aria-hidden', 'true');
  renderLeftRail();
  renderFeaturedCard();
}

function renderDrawer(z) {
  const meta = getZoneMeta(z);
  const area = RESTAURANT_AREAS.find((a) => a.id === z.areaId);

  drawerAccentBar.style.background = z.color;
  drawerTypeBadge.textContent = `${meta.icon} ${meta.label}`;
  drawerLocationChip.textContent = area && area.indoor ? 'Intérieur' : 'Extérieur';
  drawerTitle.textContent = z.name;
  drawerDesc.textContent = z.description || 'Aucune description renseignée.';

  editName.value = z.name;
  editType.value = z.type;
  editCustomLabel.value = z.customLabel || '';
  editCustomLabelGroup.style.display = z.type === 'custom' ? 'flex' : 'none';
  editColor.value = z.color;
  syncSwatches(editSwatches, z.color);
  editDescription.value = z.description || '';

  const listHtml =
    z.items.length === 0
      ? '<div class="empty-state">Aucune fiche dans cet espace.</div>'
      : z.items
          .map(
            (item) => `
          <div class="crm-card">
            <div class="crm-card-main">
              <div class="crm-card-title">${escapeHtml(item.title)}</div>
              <div class="crm-card-meta">
                ${item.tag ? `<span class="tag">${escapeHtml(item.tag)}</span>` : ''}
                ${item.status ? `<span class="tag green">${escapeHtml(item.status)}</span>` : ''}
                ${item.note ? `<span>${escapeHtml(item.note)}</span>` : ''}
              </div>
            </div>
            <div class="crm-card-actions">
              <button class="icon-btn-xs delete" data-action="delete-item" data-item-id="${item.id}" title="Supprimer">✕</button>
            </div>
          </div>`
          )
          .join('');

  zoneContent.innerHTML = `
    <div class="crm-section-header">
      <h3>Fiches &amp; Suivi (${z.items.length})</h3>
    </div>
    <div class="crm-list">${listHtml}</div>
    <form id="zone-add-form" class="crm-add-box form-stack">
      <h4>＋ Ajouter dans « ${escapeHtml(z.name)} »</h4>
      <input type="text" name="title" placeholder="Titre (ex : Table 4, Contrôle T°, Stock...)" required />
      <div class="form-row">
        <input type="text" name="tag" placeholder="Repère (ex : 4 pers., 2°C)" />
        <input type="text" name="status" placeholder="Statut (ex : OK, Prêt)" />
      </div>
      <input type="text" name="note" placeholder="Note ou détail" />
      <button type="submit" class="btn-primary btn-sm full-width">Ajouter</button>
    </form>
  `;

  zoneContent.querySelectorAll('[data-action="delete-item"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      z.items = z.items.filter((i) => i.id !== btn.dataset.itemId);
      refreshAll(true);
      pushEvent(`Fiche retirée de ${z.name}`, 'amber');
      showToast('Fiche supprimée');
    });
  });

  const addForm = zoneContent.querySelector('#zone-add-form');
  if (addForm) {
    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(addForm);
      const title = fd.get('title').trim();
      z.items.unshift({
        id: generateId('i'),
        title,
        tag: fd.get('tag').trim(),
        status: fd.get('status').trim() || 'Actif',
        note: fd.get('note').trim(),
      });
      refreshAll(true);
      pushEvent(`${z.name} : "${title}" ajouté`, 'mint');
      showToast('Fiche ajoutée');
    });
  }
}

// =========================================================================
// CREATE / EDIT / DELETE ZONES
// =========================================================================

function openCreateModal(preselectedAreaId = null) {
  const freeAreas = getFreeAreas();
  if (freeAreas.length === 0) {
    showToast('Toutes les plateformes sont occupées. Supprimez un espace pour en libérer une.');
    return;
  }

  plotTooltip.classList.add('hidden');
  createArea.innerHTML = freeAreas
    .map((a) => `<option value="${a.id}">${a.label}</option>`)
    .join('');

  createForm.reset();
  createType.value = 'custom';
  createColor.value = ZONE_TYPES.custom.defaultColor;
  syncSwatches(createSwatches, ZONE_TYPES.custom.defaultColor);
  createCustomLabelGroup.style.display = 'flex';

  if (preselectedAreaId && freeAreas.some((a) => a.id === preselectedAreaId)) {
    createArea.value = preselectedAreaId;
  }

  createModal.classList.remove('hidden');
  createModal.setAttribute('aria-hidden', 'false');
  createName.focus();
}

function closeCreateModal() {
  createModal.classList.add('hidden');
  createModal.setAttribute('aria-hidden', 'true');
}

createType.addEventListener('change', () => {
  const t = createType.value;
  const col = (ZONE_TYPES[t] || ZONE_TYPES.custom).defaultColor;
  createColor.value = col;
  syncSwatches(createSwatches, col);
  createCustomLabelGroup.style.display = t === 'custom' ? 'flex' : 'none';
});

createForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const newZone = {
    id: generateId('z'),
    name: createName.value.trim(),
    type: createType.value,
    customLabel: createCustomLabel.value.trim(),
    color: createColor.value,
    areaId: createArea.value,
    description: createDescription.value.trim(),
    items: [],
  };

  zones.push(newZone);
  closeCreateModal();
  refreshAll(true);
  selectZone(newZone.id, true, true);
  pushEvent(`Nouvel espace "${newZone.name}" activé`, 'mint');
  showToast(`✨ Espace "${newZone.name}" ajouté`);
});

editType.addEventListener('change', () => {
  editCustomLabelGroup.style.display = editType.value === 'custom' ? 'flex' : 'none';
});

editForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const z = getZone(selectedId);
  if (!z) return;

  z.name = editName.value.trim();
  z.type = editType.value;
  z.customLabel = editCustomLabel.value.trim();
  z.color = editColor.value;
  z.description = editDescription.value.trim();

  refreshAll(true);
  pushEvent(`Espace "${z.name}" modifié`, 'mint');
  showToast(`✅ "${z.name}" mis à jour`);
});

btnDeleteZone.addEventListener('click', () => {
  const z = getZone(selectedId);
  if (!z) return;

  if (!deleteArmed) {
    deleteArmed = true;
    btnDeleteZone.classList.add('confirming');
    btnDeleteZone.textContent = '⚠️ Cliquer à nouveau pour confirmer';
    deleteArmTimer = setTimeout(resetDeleteArm, 4000);
    return;
  }

  resetDeleteArm();
  const deletedName = z.name;
  zones = zones.filter((item) => item.id !== z.id);
  closeDrawer();
  refreshAll(true);
  resto.resetCamera();
  pushEvent(`Espace "${deletedName}" supprimé`, 'amber');
  showToast(`🗑️ "${deletedName}" supprimé`);
});

// =========================================================================
// TOP BAR & DOCK EVENTS
// =========================================================================

navOverview.addEventListener('click', () => {
  closeDrawer();
  resto.resetCamera();
});

navNewZone.addEventListener('click', () => openCreateModal());
navResetCam.addEventListener('click', () => resto.resetCamera());

navAlerts.addEventListener('click', () => {
  const reserve = zones.find((z) => z.type === 'reserve');
  if (reserve) {
    selectZone(reserve.id, true, true);
    showToast('⚠️ Alerte stock : réassort softs prévu lundi');
  } else {
    showToast('✅ Aucune alerte active');
  }
});

navResetData.addEventListener('click', () => {
  if (!confirm('Réinitialiser la maquette 3D avec les 9 espaces par défaut ?')) return;
  zones = resetZones();
  closeDrawer();
  refreshAll(true);
  resto.resetCamera();
  pushEvent('Maquette réinitialisée', 'mint');
  showToast('↺ Données de démo restaurées');
});

btnModeOpen.addEventListener('click', () => {
  resto.setRoofOpen(true);
  btnModeOpen.classList.add('active');
  btnModeRoof.classList.remove('active');
});

btnModeRoof.addEventListener('click', () => {
  resto.setRoofOpen(false);
  btnModeRoof.classList.add('active');
  btnModeOpen.classList.remove('active');
});

btnOpenSelectedDrawer.addEventListener('click', () => {
  if (zones.length === 0) return;
  const target = selectedId ? getZone(selectedId) : zones[featuredIndex % zones.length];
  if (target) selectZone(target.id, true, true);
});

btnPrevZone.addEventListener('click', () => {
  if (zones.length === 0) return;
  featuredIndex = (featuredIndex - 1 + zones.length) % zones.length;
  selectZone(zones[featuredIndex].id, true, false);
});

btnNextZone.addEventListener('click', () => {
  if (zones.length === 0) return;
  featuredIndex = (featuredIndex + 1) % zones.length;
  selectZone(zones[featuredIndex].id, true, false);
});

btnCloseModal.addEventListener('click', closeCreateModal);
btnCancelModal.addEventListener('click', closeCreateModal);
createModal.addEventListener('click', (e) => {
  if (e.target === createModal) closeCreateModal();
});

btnCloseDrawer.addEventListener('click', closeDrawer);
btnFocusZone.addEventListener('click', () => {
  if (selectedId) resto.focusZone(selectedId);
});

tabBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    tabBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const target = btn.dataset.tab;
    tabManage.classList.toggle('hidden', target !== 'manage');
    tabEdit.classList.toggle('hidden', target !== 'edit');
    resetDeleteArm();
  });
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!createModal.classList.contains('hidden')) closeCreateModal();
    else if (selectedId) closeDrawer();
  }
});

// Initial render
refreshAll(true);
