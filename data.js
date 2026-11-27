const STORAGE_KEY = 'crm_city_3d_state_v1';

export const CRM_TYPES = {
  clients: {
    label: 'Clients',
    icon: '👥',
    defaultColor: '#3b82f6',
    unit: 'clients',
  },
  prospection: {
    label: 'Prospection',
    icon: '🎯',
    defaultColor: '#f59e0b',
    unit: 'prospects',
  },
  email: {
    label: 'Envoi de mail',
    icon: '✉️',
    defaultColor: '#10b981',
    unit: 'campagnes',
  },
  custom: {
    label: 'Module modifiable',
    icon: '🧩',
    defaultColor: '#8b5cf6',
    unit: 'éléments',
  },
};

// 8 building plots around the central park and road avenues
export const CITY_PLOTS = [
  { id: 'plot-nw', label: 'Quartier Nord-Ouest', x: -13, z: -13 },
  { id: 'plot-n', label: 'Avenue Nord', x: 0, z: -13 },
  { id: 'plot-ne', label: 'Quartier Nord-Est', x: 13, z: -13 },
  { id: 'plot-w', label: 'Boulevard Ouest', x: -13, z: 0 },
  { id: 'plot-e', label: 'Boulevard Est', x: 13, z: 0 },
  { id: 'plot-sw', label: 'Quartier Sud-Ouest', x: -13, z: 13 },
  { id: 'plot-s', label: 'Avenue Sud', x: 0, z: 13 },
  { id: 'plot-se', label: 'Quartier Sud-Est', x: 13, z: 13 },
];

export function createDefaultBuildings() {
  return [
    {
      id: 'b-clients',
      name: 'Tour Clients',
      type: 'clients',
      customLabel: '',
      color: '#3b82f6',
      floors: 3,
      plotId: 'plot-nw',
      description: 'Gestion des comptes clients, fidélisation et suivi des contrats actifs.',
      items: [
        { id: 'c1', name: 'Claire Moreau', company: 'Atelier Lumière', status: 'VIP', value: 24000 },
        { id: 'c2', name: 'Julien Lefèvre', company: 'NovaTech SAS', status: 'Actif', value: 12500 },
        { id: 'c3', name: 'Sophie Garnier', company: 'Maison Horizon', status: 'Actif', value: 8900 },
      ],
    },
    {
      id: 'b-prospection',
      name: 'Centre Prospection',
      type: 'prospection',
      customLabel: '',
      color: '#f59e0b',
      floors: 2,
      plotId: 'plot-ne',
      description: 'Pipeline commercial, qualification des leads et suivi des opportunités.',
      items: [
        { id: 'p1', name: 'Marc Delacroix', company: 'Veloce Logistics', stage: 'Proposition', amount: 18000 },
        { id: 'p2', name: 'Inès Benali', company: 'Kinetik Studio', stage: 'Qualifié', amount: 9500 },
        { id: 'p3', name: 'Thomas Petit', company: 'GreenGrid', stage: 'Nouveau', amount: 14000 },
      ],
    },
    {
      id: 'b-email',
      name: 'Hub E-mailing',
      type: 'email',
      customLabel: '',
      color: '#10b981',
      floors: 2,
      plotId: 'plot-sw',
      description: 'Création, automatisation et envoi des campagnes e-mail et newsletters.',
      items: [
        { id: 'e1', subject: 'Lancement offre Printemps', audience: 'Clients VIP (48)', status: 'Envoyé', openRate: '64%' },
        { id: 'e2', subject: 'Relance prospects Q4', audience: 'Leads chauds (120)', status: 'Brouillon', openRate: '—' },
      ],
    },
    {
      id: 'b-custom',
      name: 'Studio Modifiable',
      type: 'custom',
      customLabel: 'Support & Projets',
      color: '#8b5cf6',
      floors: 2,
      plotId: 'plot-se',
      description: 'Bâtiment 100% personnalisable : renommez-le, changez son thème et adaptez-le à vos besoins.',
      items: [
        { id: 'm1', title: 'Onboarding Atelier Lumière', tag: 'En cours', note: 'Formation équipe prévue jeudi' },
        { id: 'm2', title: 'Facturation mensuelle', tag: 'À valider', note: 'Vérifier les renouvellements' },
      ],
    },
  ];
}

export function loadBuildings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultBuildings();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch (e) {
    console.warn('Impossible de charger les données sauvegardées:', e);
  }
  return createDefaultBuildings();
}

export function saveBuildings(buildings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(buildings));
  } catch (e) {
    console.warn('Impossible de sauvegarder:', e);
  }
}

export function resetBuildings() {
  const defaults = createDefaultBuildings();
  saveBuildings(defaults);
  return defaults;
}

export function generateId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function getTypeMeta(building) {
  const base = CRM_TYPES[building.type] || CRM_TYPES.custom;
  if (building.type === 'custom' && building.customLabel?.trim()) {
    return { ...base, label: building.customLabel.trim() };
  }
  return base;
}
