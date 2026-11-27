import {
  CITY_PLOTS,
  CRM_TYPES,
  generateId,
  getTypeMeta,
  loadBuildings,
  resetBuildings,
  saveBuildings,
} from './data.js';
import { City3D } from './city3d.js';

const ARCH_SWATCHES = [
  '#3b82f6', // Bleu saphir
  '#0ea5e9', // Bleu ciel
  '#10b981', // Émeraude
  '#14b8a6', // Turquoise
  '#f59e0b', // Ambre
  '#f97316', // Terracotta
  '#8b5cf6', // Violet
  '#ec4899', // Rose corail
  '#64748b', // Ardoise
];

let buildings = loadBuildings();
let selectedId = null;
let deleteArmed = false;
let deleteArmTimer = null;

// DOM Elements
const canvasContainer = document.getElementById('canvas-container');
const labelsLayer = document.getElementById('labels-layer');
const plotTooltip = document.getElementById('plot-tooltip');
const kpiStrip = document.getElementById('kpi-strip');
const buildingPills = document.getElementById('building-pills');

const btnCutaway = document.getElementById('btn-cutaway');
const btnTime = document.getElementById('btn-time');
const timeIcon = document.getElementById('time-icon');
const timeLabel = document.getElementById('time-label');
const btnResetCam = document.getElementById('btn-reset-cam');
const btnResetData = document.getElementById('btn-reset-data');
const btnNewBuilding = document.getElementById('btn-new-building');

// Drawer Elements
const drawer = document.getElementById('building-drawer');
const drawerAccentBar = document.getElementById('drawer-accent-bar');
const btnCloseDrawer = document.getElementById('btn-close-drawer');
const drawerTypeBadge = document.getElementById('drawer-type-badge');
const drawerFloorsChip = document.getElementById('drawer-floors-chip');
const drawerTitle = document.getElementById('drawer-title');
const drawerDesc = document.getElementById('drawer-desc');
const btnToggleBuildingInterior = document.getElementById('btn-toggle-building-interior');
const btnInteriorText = document.getElementById('btn-interior-text');
const btnFocusBuilding = document.getElementById('btn-focus-building');
const tabBtns = document.querySelectorAll('.tab-btn');
const tabCrm = document.getElementById('tab-crm');
const tabEdit = document.getElementById('tab-edit');
const crmSummary = document.getElementById('crm-summary');
const crmContent = document.getElementById('crm-content');

// Edit Form Elements
const editForm = document.getElementById('edit-building-form');
const editName = document.getElementById('edit-name');
const editType = document.getElementById('edit-type');
const editTypeSelector = document.getElementById('edit-type-selector');
const editFloors = document.getElementById('edit-floors');
const editFloorsVal = document.getElementById('edit-floors-val');
const editColor = document.getElementById('edit-color');
const editSwatches = document.getElementById('edit-swatches');
const editCustomLabelGroup = document.getElementById('edit-custom-label-group');
const editCustomLabel = document.getElementById('edit-custom-label');
const editDescription = document.getElementById('edit-description');
const btnDeleteBuilding = document.getElementById('btn-delete-building');

// Create Modal Elements
const createModal = document.getElementById('create-modal');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCancelModal = document.getElementById('btn-cancel-modal');
const createForm = document.getElementById('create-building-form');
const createName = document.getElementById('create-name');
const createType = document.getElementById('create-type');
const createTypeSelector = document.getElementById('create-type-selector');
const createCustomLabelGroup = document.getElementById('create-custom-label-group');
const createCustomLabel = document.getElementById('create-custom-label');
const createFloors = document.getElementById('create-floors');
const createFloorsVal = document.getElementById('create-floors-val');
const createColor = document.getElementById('create-color');
const createSwatches = document.getElementById('create-swatches');
const createPlot = document.getElementById('create-plot');
const createDescription = document.getElementById('create-description');

const toastContainer = document.getElementById('toast-container');

// Initialize 3D City
const city = new City3D(canvasContainer, labelsLayer, {
  onBuildingClick: (id) => selectBuilding(id, true),
  onEmptyPlotClick: (plotId) => openCreateModal(plotId),
  onEmptyPlotHover: (plotId, cx, cy) => {
    if (plotId) {
      const plot = CITY_PLOTS.find((p) => p.id === plotId);
      plotTooltip.textContent = `＋ Construire — ${plot ? plot.label : 'Terrain libre'}`;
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

function getBuilding(id) {
  return buildings.find((b) => b.id === id) || null;
}

function getFreePlots() {
  const used = new Set(buildings.map((b) => b.plotId));
  return CITY_PLOTS.filter((p) => !used.has(p.id));
}

// =========================================================================
// SWATCHES & VISUAL TYPE SELECTOR HELPERS
// =========================================================================

function initSwatches(container, colorInput) {
  container.innerHTML = '';
  for (const hex of ARCH_SWATCHES) {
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

function bindTypeSelector(container, hiddenInput, onChange) {
  container.querySelectorAll('.type-card').forEach((card) => {
    card.addEventListener('click', () => {
      const val = card.dataset.value;
      hiddenInput.value = val;
      syncTypeSelector(container, val);
      onChange(val);
    });
  });
}

function syncTypeSelector(container, value) {
  container.querySelectorAll('.type-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.value === value);
  });
}

initSwatches(createSwatches, createColor);
initSwatches(editSwatches, editColor);

bindTypeSelector(createTypeSelector, createType, (val) => {
  const defColor = (CRM_TYPES[val] || CRM_TYPES.custom).defaultColor;
  createColor.value = defColor;
  syncSwatches(createSwatches, defColor);
  createCustomLabelGroup.style.display = val === 'custom' ? 'flex' : 'none';
});

bindTypeSelector(editTypeSelector, editType, (val) => {
  editCustomLabelGroup.style.display = val === 'custom' ? 'flex' : 'none';
});

// =========================================================================
// RENDER HUD & SYNC 3D
// =========================================================================

function refreshAll(rebuild3D = true) {
  saveBuildings(buildings);
  if (rebuild3D) {
    city.syncBuildings(buildings);
  }
  renderKpis();
  renderBuildingPills();
  if (selectedId) {
    const b = getBuilding(selectedId);
    if (b) {
      renderDrawer(b);
    } else {
      closeDrawer();
    }
  }
}

function renderKpis() {
  const totalClients = buildings
    .filter((b) => b.type === 'clients')
    .reduce((acc, b) => acc + b.items.length, 0);
  const totalProspects = buildings
    .filter((b) => b.type === 'prospection')
    .reduce((acc, b) => acc + b.items.length, 0);
  const totalMails = buildings
    .filter((b) => b.type === 'email')
    .reduce((acc, b) => acc + b.items.length, 0);

  kpiStrip.innerHTML = `
    <div class="kpi-item"><strong>${buildings.length}/${CITY_PLOTS.length}</strong><span>Bâtiments</span></div>
    <div class="kpi-item"><strong>${totalClients}</strong><span>Clients</span></div>
    <div class="kpi-item"><strong>${totalProspects}</strong><span>Prospects</span></div>
    <div class="kpi-item"><strong>${totalMails}</strong><span>Campagnes</span></div>
  `;
}

function renderBuildingPills() {
  buildingPills.innerHTML = '';
  if (buildings.length === 0) {
    buildingPills.innerHTML = '<span style="font-size:12px;color:#94a3b8;padding:6px 12px;">Aucun bâtiment — cliquez sur Construire</span>';
    return;
  }
  for (const b of buildings) {
    const meta = getTypeMeta(b);
    const btn = document.createElement('button');
    btn.className = 'pill-btn' + (b.id === selectedId ? ' active' : '');
    btn.innerHTML = `
      <span class="pill-dot" style="background:${b.color}"></span>
      <span>${meta.icon} ${escapeHtml(b.name)}</span>
    `;
    btn.addEventListener('click', () => selectBuilding(b.id, true));
    buildingPills.appendChild(btn);
  }
}

// =========================================================================
// DRAWER & CRM MODULES
// =========================================================================

function resetDeleteArm() {
  deleteArmed = false;
  clearTimeout(deleteArmTimer);
  btnDeleteBuilding.classList.remove('confirming');
  btnDeleteBuilding.textContent = '🗑️ Supprimer ce bâtiment';
}

function selectBuilding(id, shouldFocus = false) {
  const b = getBuilding(id);
  if (!b) return;
  selectedId = id;
  resetDeleteArm();
  city.setSelectedBuilding(id);
  if (shouldFocus) city.focusBuilding(id);

  drawer.classList.remove('hidden');
  drawer.setAttribute('aria-hidden', 'false');
  renderDrawer(b);
  renderBuildingPills();
}

function closeDrawer() {
  selectedId = null;
  resetDeleteArm();
  city.setSelectedBuilding(null);
  drawer.classList.add('hidden');
  drawer.setAttribute('aria-hidden', 'true');
  renderBuildingPills();
}

function renderDrawer(b) {
  const meta = getTypeMeta(b);
  drawerAccentBar.style.background = b.color;
  drawerTypeBadge.textContent = `${meta.icon} ${meta.label}`;
  drawerTypeBadge.style.background = `${b.color}38`;
  drawerFloorsChip.textContent = `${b.floors} étage${b.floors > 1 ? 's' : ''}`;
  drawerTitle.textContent = b.name;
  drawerDesc.textContent = b.description || 'Aucune description renseignée.';

  const isOpen = city.isBuildingInteriorOpen(b.id);
  btnToggleBuildingInterior.classList.toggle('active', isOpen);
  btnInteriorText.textContent = isOpen ? 'Refermer le toit' : "Voir l'intérieur";

  // Populate Edit Tab
  editName.value = b.name;
  editType.value = b.type;
  syncTypeSelector(editTypeSelector, b.type);
  editFloors.value = b.floors;
  editFloorsVal.textContent = b.floors;
  editColor.value = b.color;
  syncSwatches(editSwatches, b.color);
  editCustomLabel.value = b.customLabel || '';
  editCustomLabelGroup.style.display = b.type === 'custom' ? 'flex' : 'none';
  editDescription.value = b.description || '';

  // Populate CRM Summary & Content
  renderCrmSummary(b);
  renderCrmContent(b);
}

function renderCrmSummary(b) {
  if (b.type === 'clients') {
    const totalVal = b.items.reduce((s, c) => s + (Number(c.value) || 0), 0);
    const vipCount = b.items.filter((c) => c.status === 'VIP').length;
    crmSummary.innerHTML = `
      <div class="summary-card"><div class="s-label">Portefeuille</div><div class="s-val">${totalVal.toLocaleString('fr-FR')} €</div></div>
      <div class="summary-card"><div class="s-label">Comptes VIP</div><div class="s-val">${vipCount} / ${b.items.length}</div></div>
    `;
  } else if (b.type === 'prospection') {
    const pipelineVal = b.items.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const won = b.items.filter((p) => p.stage === 'Gagné').length;
    crmSummary.innerHTML = `
      <div class="summary-card"><div class="s-label">Pipeline potentiel</div><div class="s-val">${pipelineVal.toLocaleString('fr-FR')} €</div></div>
      <div class="summary-card"><div class="s-label">Deals gagnés</div><div class="s-val">${won} / ${b.items.length}</div></div>
    `;
  } else if (b.type === 'email') {
    const sent = b.items.filter((e) => e.status === 'Envoyé').length;
    crmSummary.innerHTML = `
      <div class="summary-card"><div class="s-label">Campagnes envoyées</div><div class="s-val">${sent} / ${b.items.length}</div></div>
      <div class="summary-card"><div class="s-label">Statut serveur</div><div class="s-val" style="color:#34d399;">Actif</div></div>
    `;
  } else {
    crmSummary.innerHTML = `
      <div class="summary-card"><div class="s-label">Éléments suivis</div><div class="s-val">${b.items.length}</div></div>
      <div class="summary-card"><div class="s-label">Type de module</div><div class="s-val" style="font-size:13px;">Personnalisable</div></div>
    `;
  }
}

function renderCrmContent(b) {
  if (b.type === 'clients') {
    renderClientsCrm(b);
  } else if (b.type === 'prospection') {
    renderProspectionCrm(b);
  } else if (b.type === 'email') {
    renderEmailCrm(b);
  } else {
    renderCustomCrm(b);
  }
}

function renderClientsCrm(b) {
  const listHtml =
    b.items.length === 0
      ? '<div class="empty-state">Aucun client dans ce bâtiment.</div>'
      : b.items
          .map(
            (c) => `
          <div class="crm-card">
            <div class="crm-card-main">
              <div class="crm-card-title">${escapeHtml(c.name)}</div>
              <div class="crm-card-meta">
                <span>${escapeHtml(c.company || 'Indépendant')}</span>
                <span class="tag ${c.status === 'VIP' ? 'purple' : 'green'}">${escapeHtml(c.status || 'Actif')}</span>
                ${c.value ? `<span>${Number(c.value).toLocaleString('fr-FR')} €</span>` : ''}
              </div>
            </div>
            <div class="crm-card-actions">
              <button class="icon-btn-xs" data-action="toggle-vip" data-item-id="${c.id}" title="Basculer VIP">★</button>
              <button class="icon-btn-xs delete" data-action="delete-item" data-item-id="${c.id}" title="Supprimer">✕</button>
            </div>
          </div>`
          )
          .join('');

  crmContent.innerHTML = `
    <div class="crm-section-header">
      <h3>Clients enregistrés</h3>
    </div>
    <div class="crm-list">${listHtml}</div>
    <form id="crm-add-form" class="crm-add-box form-stack">
      <h4>＋ Ajouter un client</h4>
      <input type="text" name="name" placeholder="Nom du contact" required />
      <div class="form-row">
        <input type="text" name="company" placeholder="Entreprise" />
        <input type="number" name="value" placeholder="Valeur (€)" min="0" />
      </div>
      <select name="status">
        <option value="Actif">Statut : Actif</option>
        <option value="VIP">Statut : VIP</option>
        <option value="En pause">Statut : En pause</option>
      </select>
      <button type="submit" class="btn-primary btn-sm full-width">Ajouter le client</button>
    </form>
  `;

  crmContent.querySelectorAll('[data-action="toggle-vip"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = b.items.find((i) => i.id === btn.dataset.itemId);
      if (!item) return;
      item.status = item.status === 'VIP' ? 'Actif' : 'VIP';
      refreshAll(false);
    });
  });

  bindCommonItemHandlers(b, (fd) => ({
    id: generateId('c'),
    name: fd.get('name').trim(),
    company: fd.get('company').trim(),
    value: Number(fd.get('value')) || 0,
    status: fd.get('status'),
  }));
}

function renderProspectionCrm(b) {
  const stages = ['Nouveau', 'Qualifié', 'Proposition', 'Gagné'];
  const listHtml =
    b.items.length === 0
      ? '<div class="empty-state">Aucun prospect dans ce pipeline.</div>'
      : b.items
          .map(
            (p) => `
          <div class="crm-card">
            <div class="crm-card-main">
              <div class="crm-card-title">${escapeHtml(p.name)}</div>
              <div class="crm-card-meta">
                <span>${escapeHtml(p.company || '')}</span>
                <span class="tag ${p.stage === 'Gagné' ? 'green' : 'amber'}">${escapeHtml(p.stage)}</span>
                ${p.amount ? `<span>${Number(p.amount).toLocaleString('fr-FR')} €</span>` : ''}
              </div>
            </div>
            <div class="crm-card-actions">
              <button class="icon-btn-xs" data-action="next-stage" data-item-id="${p.id}" title="Étape suivante">➜</button>
              <button class="icon-btn-xs delete" data-action="delete-item" data-item-id="${p.id}" title="Supprimer">✕</button>
            </div>
          </div>`
          )
          .join('');

  crmContent.innerHTML = `
    <div class="crm-section-header">
      <h3>Opportunités en cours</h3>
    </div>
    <div class="crm-list">${listHtml}</div>
    <form id="crm-add-form" class="crm-add-box form-stack">
      <h4>＋ Nouveau prospect</h4>
      <input type="text" name="name" placeholder="Nom du prospect" required />
      <div class="form-row">
        <input type="text" name="company" placeholder="Société" />
        <input type="number" name="amount" placeholder="Potentiel (€)" min="0" />
      </div>
      <select name="stage">
        ${stages.map((s) => `<option value="${s}">Étape : ${s}</option>`).join('')}
      </select>
      <button type="submit" class="btn-primary btn-sm full-width">Ajouter au pipeline</button>
    </form>
  `;

  crmContent.querySelectorAll('[data-action="next-stage"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = b.items.find((i) => i.id === btn.dataset.itemId);
      if (!item) return;
      const idx = stages.indexOf(item.stage);
      item.stage = stages[(idx + 1) % stages.length];
      showToast(`Prospect passé à l'étape "${item.stage}"`);
      refreshAll(false);
    });
  });

  bindCommonItemHandlers(b, (fd) => ({
    id: generateId('p'),
    name: fd.get('name').trim(),
    company: fd.get('company').trim(),
    amount: Number(fd.get('amount')) || 0,
    stage: fd.get('stage'),
  }));
}

function renderEmailCrm(b) {
  const listHtml =
    b.items.length === 0
      ? '<div class="empty-state">Aucune campagne e-mail configurée.</div>'
      : b.items
          .map(
            (e) => `
          <div class="crm-card">
            <div class="crm-card-main">
              <div class="crm-card-title">${escapeHtml(e.subject)}</div>
              <div class="crm-card-meta">
                <span>${escapeHtml(e.audience || 'Tous les contacts')}</span>
                <span class="tag ${e.status === 'Envoyé' ? 'green' : ''}">${escapeHtml(e.status)}</span>
                ${e.openRate && e.openRate !== '—' ? `<span>Ouv. ${escapeHtml(e.openRate)}</span>` : ''}
              </div>
            </div>
            <div class="crm-card-actions">
              <button class="icon-btn-xs" data-action="send-mail" data-item-id="${e.id}" title="Envoyer la campagne">🚀</button>
              <button class="icon-btn-xs delete" data-action="delete-item" data-item-id="${e.id}" title="Supprimer">✕</button>
            </div>
          </div>`
          )
          .join('');

  crmContent.innerHTML = `
    <div class="crm-section-header">
      <h3>Campagnes E-mail</h3>
    </div>
    <div class="crm-list">${listHtml}</div>
    <form id="crm-add-form" class="crm-add-box form-stack">
      <h4>＋ Préparer un envoi de mail</h4>
      <input type="text" name="subject" placeholder="Objet de l'e-mail" required />
      <input type="text" name="audience" placeholder="Segment / destinataires (ex : Clients VIP)" />
      <button type="submit" class="btn-primary btn-sm full-width">Créer la campagne</button>
    </form>
  `;

  crmContent.querySelectorAll('[data-action="send-mail"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = b.items.find((i) => i.id === btn.dataset.itemId);
      if (!item) return;
      item.status = 'Envoyé';
      item.openRate = `${52 + Math.floor(Math.random() * 28)}%`;
      city.triggerMailBurst(b.id);
      showToast(`✉️ Campagne "${item.subject}" envoyée !`);
      refreshAll(false);
    });
  });

  bindCommonItemHandlers(b, (fd) => ({
    id: generateId('e'),
    subject: fd.get('subject').trim(),
    audience: fd.get('audience').trim() || 'Base contacts',
    status: 'Brouillon',
    openRate: '—',
  }));
}

function renderCustomCrm(b) {
  const meta = getTypeMeta(b);
  const listHtml =
    b.items.length === 0
      ? '<div class="empty-state">Aucun élément dans ce module personnalisable.</div>'
      : b.items
          .map(
            (m) => `
          <div class="crm-card">
            <div class="crm-card-main">
              <div class="crm-card-title">${escapeHtml(m.title)}</div>
              <div class="crm-card-meta">
                ${m.tag ? `<span class="tag purple">${escapeHtml(m.tag)}</span>` : ''}
                <span>${escapeHtml(m.note || '')}</span>
              </div>
            </div>
            <div class="crm-card-actions">
              <button class="icon-btn-xs delete" data-action="delete-item" data-item-id="${m.id}" title="Supprimer">✕</button>
            </div>
          </div>`
          )
          .join('');

  crmContent.innerHTML = `
    <div class="crm-section-header">
      <h3>${escapeHtml(meta.label)}</h3>
    </div>
    <div class="crm-list">${listHtml}</div>
    <form id="crm-add-form" class="crm-add-box form-stack">
      <h4>＋ Ajouter un élément</h4>
      <input type="text" name="title" placeholder="Titre de l'élément" required />
      <input type="text" name="tag" placeholder="Étiquette (ex : Prioritaire, Facturé...)" />
      <input type="text" name="note" placeholder="Note ou détail" />
      <button type="submit" class="btn-primary btn-sm full-width">Ajouter</button>
    </form>
  `;

  bindCommonItemHandlers(b, (fd) => ({
    id: generateId('m'),
    title: fd.get('title').trim(),
    tag: fd.get('tag').trim() || 'Personnalisé',
    note: fd.get('note').trim(),
  }));
}

function bindCommonItemHandlers(b, buildItem) {
  crmContent.querySelectorAll('[data-action="delete-item"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      b.items = b.items.filter((i) => i.id !== btn.dataset.itemId);
      refreshAll(true);
      showToast('Élément supprimé');
    });
  });

  const form = crmContent.querySelector('#crm-add-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      b.items.unshift(buildItem(fd));
      refreshAll(true);
      showToast('Nouvel élément ajouté');
    });
  }
}

// =========================================================================
// CREATE / EDIT / DELETE BUILDINGS
// =========================================================================

function openCreateModal(preselectedPlotId = null) {
  const freePlots = getFreePlots();
  if (freePlots.length === 0) {
    showToast('Tous les terrains sont occupés. Supprimez un bâtiment pour libérer une parcelle.');
    return;
  }

  plotTooltip.classList.add('hidden');
  createPlot.innerHTML = freePlots
    .map((p) => `<option value="${p.id}">${p.label}</option>`)
    .join('');

  createForm.reset();
  createType.value = 'custom';
  syncTypeSelector(createTypeSelector, 'custom');
  createColor.value = CRM_TYPES.custom.defaultColor;
  syncSwatches(createSwatches, CRM_TYPES.custom.defaultColor);
  createFloors.value = 2;
  createFloorsVal.textContent = '2';
  createCustomLabelGroup.style.display = 'flex';

  if (preselectedPlotId && freePlots.some((p) => p.id === preselectedPlotId)) {
    createPlot.value = preselectedPlotId;
  }

  createModal.classList.remove('hidden');
  createModal.setAttribute('aria-hidden', 'false');
  createName.focus();
}

function closeCreateModal() {
  createModal.classList.add('hidden');
  createModal.setAttribute('aria-hidden', 'true');
}

createFloors.addEventListener('input', () => {
  createFloorsVal.textContent = createFloors.value;
});

createForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const newBuilding = {
    id: generateId('b'),
    name: createName.value.trim(),
    type: createType.value,
    customLabel: createCustomLabel.value.trim(),
    color: createColor.value,
    floors: Number(createFloors.value) || 2,
    plotId: createPlot.value,
    description: createDescription.value.trim(),
    items: [],
  };

  buildings.push(newBuilding);
  closeCreateModal();
  refreshAll(true);
  selectBuilding(newBuilding.id, true);
  showToast(`🏗️ "${newBuilding.name}" construit dans le quartier !`);
});

editFloors.addEventListener('input', () => {
  editFloorsVal.textContent = editFloors.value;
});

editForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const b = getBuilding(selectedId);
  if (!b) return;

  const typeChanged = b.type !== editType.value;
  b.name = editName.value.trim();
  b.type = editType.value;
  b.customLabel = editCustomLabel.value.trim();
  b.floors = Number(editFloors.value) || 2;
  b.color = editColor.value;
  b.description = editDescription.value.trim();

  if (typeChanged) {
    b.items = [];
  }

  refreshAll(true);
  showToast(`✅ "${b.name}" mis à jour`);
});

// Two-click safe delete (no jarring browser confirm dialog)
btnDeleteBuilding.addEventListener('click', () => {
  const b = getBuilding(selectedId);
  if (!b) return;

  if (!deleteArmed) {
    deleteArmed = true;
    btnDeleteBuilding.classList.add('confirming');
    btnDeleteBuilding.textContent = '⚠️ Cliquer à nouveau pour confirmer';
    deleteArmTimer = setTimeout(resetDeleteArm, 4000);
    return;
  }

  resetDeleteArm();
  buildings = buildings.filter((item) => item.id !== b.id);
  closeDrawer();
  refreshAll(true);
  city.resetCamera();
  showToast(`🗑️ "${b.name}" démoli — terrain libéré`);
});

// =========================================================================
// GLOBAL HUD EVENTS
// =========================================================================

btnCutaway.addEventListener('click', () => {
  const next = !city.globalCutaway;
  city.setGlobalCutaway(next);
  btnCutaway.classList.toggle('active', next);
  if (selectedId) {
    const b = getBuilding(selectedId);
    if (b) renderDrawer(b);
  }
  showToast(next ? '🔍 Vue intérieure activée sur toute la ville' : '🏢 Façades et toits refermés');
});

btnTime.addEventListener('click', () => {
  const cfg = city.cycleTimeMode();
  timeIcon.textContent = cfg.icon;
  timeLabel.textContent = cfg.name;
});

btnResetCam.addEventListener('click', () => {
  city.resetCamera();
});

btnResetData.addEventListener('click', () => {
  if (!confirm('Réinitialiser la ville et restaurer les 4 bâtiments CRM par défaut ?')) return;
  buildings = resetBuildings();
  closeDrawer();
  refreshAll(true);
  city.resetCamera();
  showToast('↺ Quartier réinitialisé');
});

btnNewBuilding.addEventListener('click', () => openCreateModal());
btnCloseModal.addEventListener('click', closeCreateModal);
btnCancelModal.addEventListener('click', closeCreateModal);
createModal.addEventListener('click', (e) => {
  if (e.target === createModal) closeCreateModal();
});

btnCloseDrawer.addEventListener('click', closeDrawer);

btnToggleBuildingInterior.addEventListener('click', () => {
  if (!selectedId) return;
  if (city.globalCutaway) {
    city.setGlobalCutaway(false);
    btnCutaway.classList.remove('active');
  }
  const opened = city.toggleBuildingInterior(selectedId);
  const b = getBuilding(selectedId);
  if (b) renderDrawer(b);
  showToast(opened ? `🏠 Intérieur de "${b.name}" ouvert` : `🏢 Toit de "${b.name}" refermé`);
});

btnFocusBuilding.addEventListener('click', () => {
  if (selectedId) city.focusBuilding(selectedId);
});

tabBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    tabBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const target = btn.dataset.tab;
    tabCrm.classList.toggle('hidden', target !== 'crm');
    tabEdit.classList.toggle('hidden', target !== 'edit');
    resetDeleteArm();
  });
});

// Close modal on Escape
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!createModal.classList.contains('hidden')) closeCreateModal();
    else if (selectedId) closeDrawer();
  }
});

// Initial render
refreshAll(true);
