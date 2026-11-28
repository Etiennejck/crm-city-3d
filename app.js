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
  '#d97706', // Ambre chaleureux
  '#ef4444', // Rouge cuisine
  '#ec4899', // Rose pâtisserie
  '#8b5cf6', // Violet bar
  '#3b82f6', // Bleu froid
  '#06b6d4', // Cyan plonge
  '#10b981', // Vert terrasse
  '#7c3aed', // Pourpre réserve
  '#64748b', // Ardoise parking
];

let zones = loadZones();
let selectedId = null;
let deleteArmed = false;
let deleteArmTimer = null;

// DOM Elements
const canvasContainer = document.getElementById('canvas-container');
const labelsLayer = document.getElementById('labels-layer');
const plotTooltip = document.getElementById('plot-tooltip');
const kpiStrip = document.getElementById('kpi-strip');
const zonePills = document.getElementById('zone-pills');

const btnRoof = document.getElementById('btn-roof');
const roofIcon = document.getElementById('roof-icon');
const roofLabel = document.getElementById('roof-label');
const btnTime = document.getElementById('btn-time');
const timeIcon = document.getElementById('time-icon');
const timeLabel = document.getElementById('time-label');
const btnResetCam = document.getElementById('btn-reset-cam');
const btnResetData = document.getElementById('btn-reset-data');
const btnNewZone = document.getElementById('btn-new-zone');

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

// Initialize 3D Restaurant
const resto = new Restaurant3D(canvasContainer, labelsLayer, {
  onZoneClick: (id) => selectZone(id, true),
  onEmptyAreaClick: (areaId) => openCreateModal(areaId),
  onEmptyAreaHover: (areaId, cx, cy) => {
    if (areaId) {
      const area = RESTAURANT_AREAS.find((a) => a.id === areaId);
      plotTooltip.textContent = `＋ Aménager — ${area ? area.label : 'Espace libre'}`;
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
  }, 2600);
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

// =========================================================================
// COLOR SWATCHES
// =========================================================================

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
// RENDER HUD & SYNC 3D
// =========================================================================

function refreshAll(rebuild3D = true) {
  saveZones(zones);
  if (rebuild3D) {
    resto.syncZones(zones);
  }
  renderKpis();
  renderZonePills();
  if (selectedId) {
    const z = getZone(selectedId);
    if (z) renderDrawer(z);
    else closeDrawer();
  }
}

function renderKpis() {
  const indoorCount = zones.filter((z) => {
    const a = RESTAURANT_AREAS.find((ar) => ar.id === z.areaId);
    return a && a.indoor;
  }).length;
  const outdoorCount = zones.length - indoorCount;
  const totalItems = zones.reduce((acc, z) => acc + z.items.length, 0);

  kpiStrip.innerHTML = `
    <div class="kpi-item"><strong>${zones.length}</strong><span>Espaces</span></div>
    <div class="kpi-item"><strong>${indoorCount}</strong><span>Intérieur</span></div>
    <div class="kpi-item"><strong>${outdoorCount}</strong><span>Extérieur</span></div>
    <div class="kpi-item"><strong>${totalItems}</strong><span>Fiches</span></div>
  `;
}

function renderZonePills() {
  zonePills.innerHTML = '';
  for (const z of zones) {
    const meta = getZoneMeta(z);
    const btn = document.createElement('button');
    btn.className = 'pill-btn' + (z.id === selectedId ? ' active' : '');
    btn.innerHTML = `
      <span class="pill-dot" style="background:${z.color}"></span>
      <span>${meta.icon} ${escapeHtml(z.name)}</span>
    `;
    btn.addEventListener('click', () => selectZone(z.id, true));
    zonePills.appendChild(btn);
  }
}

// =========================================================================
// DRAWER & ZONE CONTENT CRUD
// =========================================================================

function resetDeleteArm() {
  deleteArmed = false;
  clearTimeout(deleteArmTimer);
  btnDeleteZone.classList.remove('confirming');
  btnDeleteZone.textContent = '🗑️ Supprimer cet espace';
}

function selectZone(id, shouldFocus = false) {
  const z = getZone(id);
  if (!z) return;
  selectedId = id;
  resetDeleteArm();
  resto.setSelectedZone(id);
  if (shouldFocus) resto.focusZone(id);

  drawer.classList.remove('hidden');
  drawer.setAttribute('aria-hidden', 'false');
  renderDrawer(z);
  renderZonePills();
}

function closeDrawer() {
  selectedId = null;
  resetDeleteArm();
  resto.setSelectedZone(null);
  drawer.classList.add('hidden');
  drawer.setAttribute('aria-hidden', 'true');
  renderZonePills();
}

function renderDrawer(z) {
  const meta = getZoneMeta(z);
  const area = RESTAURANT_AREAS.find((a) => a.id === z.areaId);

  drawerAccentBar.style.background = z.color;
  drawerTypeBadge.textContent = `${meta.icon} ${meta.label}`;
  drawerTypeBadge.style.background = `${z.color}38`;
  drawerLocationChip.textContent = area && area.indoor ? 'Intérieur' : 'Extérieur';
  drawerTitle.textContent = z.name;
  drawerDesc.textContent = z.description || 'Aucune description renseignée.';

  // Edit tab fields
  editName.value = z.name;
  editType.value = z.type;
  editCustomLabel.value = z.customLabel || '';
  editCustomLabelGroup.style.display = z.type === 'custom' ? 'flex' : 'none';
  editColor.value = z.color;
  syncSwatches(editSwatches, z.color);
  editDescription.value = z.description || '';

  // Manage tab list
  const listHtml =
    z.items.length === 0
      ? '<div class="empty-state">Aucun élément renseigné pour cet espace.</div>'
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
      <h3>Éléments &amp; Suivi (${z.items.length})</h3>
    </div>
    <div class="crm-list">${listHtml}</div>
    <form id="zone-add-form" class="crm-add-box form-stack">
      <h4>＋ Ajouter une fiche dans « ${escapeHtml(z.name)} »</h4>
      <input type="text" name="title" placeholder="Titre (ex : Table 4, Contrôle T°, Stock vins...)" required />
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
      showToast('Fiche supprimée');
    });
  });

  const addForm = zoneContent.querySelector('#zone-add-form');
  if (addForm) {
    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(addForm);
      z.items.unshift({
        id: generateId('i'),
        title: fd.get('title').trim(),
        tag: fd.get('tag').trim(),
        status: fd.get('status').trim() || 'Actif',
        note: fd.get('note').trim(),
      });
      refreshAll(true);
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
    showToast('Tous les emplacements sont utilisés. Supprimez un espace pour en ajouter un autre.');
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
  selectZone(newZone.id, true);
  showToast(`✨ Espace "${newZone.name}" ajouté !`);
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
  zones = zones.filter((item) => item.id !== z.id);
  closeDrawer();
  refreshAll(true);
  resto.resetCamera();
  showToast(`🗑️ "${z.name}" supprimé`);
});

// =========================================================================
// GLOBAL HUD EVENTS
// =========================================================================

btnRoof.addEventListener('click', () => {
  const next = !resto.roofOpen;
  resto.setRoofOpen(next);
  btnRoof.classList.toggle('active', next);
  roofIcon.textContent = next ? '🏠' : '🏛️';
  roofLabel.textContent = next ? 'Intérieur ouvert' : 'Toit fermé';
});

btnTime.addEventListener('click', () => {
  const cfg = resto.cycleTimeMode();
  timeIcon.textContent = cfg.icon;
  timeLabel.textContent = cfg.name;
});

btnResetCam.addEventListener('click', () => resto.resetCamera());

btnResetData.addEventListener('click', () => {
  if (!confirm('Réinitialiser le restaurant avec tous les espaces par défaut ?')) return;
  zones = resetZones();
  closeDrawer();
  refreshAll(true);
  resto.resetCamera();
  showToast('↺ Restaurant réinitialisé');
});

btnNewZone.addEventListener('click', () => openCreateModal());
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
