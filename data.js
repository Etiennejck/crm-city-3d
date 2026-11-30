const STORAGE_KEY = 'resto_twin_3d_v2';

export const ZONE_TYPES = {
  salle: {
    label: 'Salle de restaurant',
    icon: '🍽️',
    defaultColor: '#2dd4bf',
    statusPill: 'EN SERVICE',
    unit: 'tables',
  },
  bar: {
    label: 'Bar & Comptoir',
    icon: '🍸',
    defaultColor: '#38bdf8',
    statusPill: 'ACTIF',
    unit: 'références',
  },
  cuisine: {
    label: 'Cuisine (Chaud & Froid)',
    icon: '🔥',
    defaultColor: '#f59e0b',
    statusPill: 'CHAUD/FROID',
    unit: 'postes',
  },
  patisserie: {
    label: 'Coin Pâtisserie',
    icon: '🥐',
    defaultColor: '#2dd4bf',
    statusPill: 'PRODUCTION',
    unit: 'desserts',
  },
  plonge: {
    label: 'La Plonge',
    icon: '🫧',
    defaultColor: '#38bdf8',
    statusPill: 'CYCLE OK',
    unit: 'contrôles',
  },
  chambre_froide: {
    label: 'Chambre Froide',
    icon: '❄️',
    defaultColor: '#38bdf8',
    statusPill: '2.4°C OK',
    unit: 'lots frais',
  },
  reserve: {
    label: 'Réserve Boissons',
    icon: '🍷',
    defaultColor: '#2dd4bf',
    statusPill: 'STOCK OK',
    unit: 'stocks',
  },
  terrasse: {
    label: 'Terrasse Arrière',
    icon: '🌿',
    defaultColor: '#10b981',
    statusPill: 'OUVERTE',
    unit: 'tables ext.',
  },
  parking: {
    label: 'Parking Clients',
    icon: '🚗',
    defaultColor: '#38bdf8',
    statusPill: '4/8 LIBRES',
    unit: 'places',
  },
  custom: {
    label: 'Espace personnalisable',
    icon: '🧩',
    defaultColor: '#2dd4bf',
    statusPill: 'ACTIF',
    unit: 'éléments',
  },
};

// Elevated obsidian plinth coordinates arranged in an architectural digital-twin layout
export const RESTAURANT_AREAS = [
  { id: 'zone-salle', label: 'Salle principale (Avant-Gauche)', x: -4.2, z: 3.4, w: 13.8, d: 7.2, indoor: true },
  { id: 'zone-bar', label: 'Espace Bar (Avant-Droite)', x: 7.8, z: 3.4, w: 7.4, d: 7.2, indoor: true },
  { id: 'zone-cuisine', label: 'Cuisine — Fourneau & Plats froids', x: -7.2, z: -4.6, w: 8.6, d: 6.2, indoor: true },
  { id: 'zone-patisserie', label: 'Coin Pâtisserie (Centre)', x: 0.4, z: -4.6, w: 4.8, d: 6.2, indoor: true },
  { id: 'zone-plonge', label: 'La Plonge (Centre-Droit)', x: 6.2, z: -4.6, w: 4.8, d: 6.2, indoor: true },
  { id: 'zone-chambre-froide', label: 'Chambre Froide (Arrière-Droit)', x: 12.0, z: -4.6, w: 4.6, d: 6.2, indoor: true },
  { id: 'zone-reserve', label: 'Réserve Boissons (Droite)', x: 15.2, z: 3.4, w: 5.0, d: 7.2, indoor: true },
  { id: 'zone-terrasse', label: 'Terrasse Arrière (Nord)', x: -1.5, z: -13.2, w: 19.5, d: 7.0, indoor: false },
  { id: 'zone-parking', label: 'Parking (Sud / Avant)', x: 1.5, z: 13.4, w: 22.0, d: 7.2, indoor: false },
  // 2 optional annex plinths for CRUD
  { id: 'zone-annexe-w', label: 'Annexe Ouest (Modulaire)', x: -15.6, z: -0.5, w: 5.6, d: 7.6, indoor: false, optional: true },
  { id: 'zone-annexe-e', label: 'Annexe Est (Modulaire)', x: 18.8, z: -12.6, w: 5.6, d: 6.8, indoor: false, optional: true },
];

export function createDefaultZones() {
  return [
    {
      id: 'z-salle',
      name: 'Salle de Restaurant',
      type: 'salle',
      customLabel: '',
      color: '#2dd4bf',
      areaId: 'zone-salle',
      description: 'Grande salle avec tables dressées, chaises, banquettes et ambiance lumineuse.',
      items: [
        { id: 'i1', title: 'Table 1 — Famille Laurent', tag: '4 pers.', status: 'Occupée', note: 'Menu dégustation' },
        { id: 'i2', title: 'Table 3 — Résa 20h00', tag: '2 pers.', status: 'Réservée', note: 'Près de la baie' },
        { id: 'i3', title: 'Table 5 — Groupe Entreprise', tag: '6 pers.', status: 'Confirmée', note: 'Apéritif au bar' },
      ],
    },
    {
      id: 'z-bar',
      name: 'Le Bar',
      type: 'bar',
      customLabel: '',
      color: '#38bdf8',
      areaId: 'zone-bar',
      description: 'Comptoir arrondi rétro-éclairé, tabourets hauts, tireuse, machine espresso et mur de bouteilles.',
      items: [
        { id: 'i4', title: 'Cocktails Signature', tag: 'Carte', status: 'Actif', note: 'Spritz, Mojito, Mocktails' },
        { id: 'i5', title: 'Bières pression (2 becs)', tag: 'Tireuse', status: 'OK', note: 'Blonde & IPA' },
        { id: 'i6', title: 'Machine Espresso Pro', tag: 'Café', status: 'OK', note: 'Pression nominale' },
      ],
    },
    {
      id: 'z-cuisine',
      name: 'Cuisine — Chaud & Froid',
      type: 'cuisine',
      customLabel: '',
      color: '#f59e0b',
      areaId: 'zone-cuisine',
      description: 'Fourneau central avec hotte inox, grande table de travail / passe-plat et coin dédié aux plats froids.',
      items: [
        { id: 'i7', title: 'Fourneau central (6 feux)', tag: 'Chaud', status: 'En service', note: 'Cuissons & sauces' },
        { id: 'i8', title: 'Table de travail & Passe', tag: 'Dressage', status: 'Prêt', note: 'Lampes chauffantes' },
        { id: 'i9', title: 'Coin Plats Froids', tag: '3°C', status: 'Actif', note: 'Entrées & tartares' },
      ],
    },
    {
      id: 'z-patisserie',
      name: 'Coin Pâtisserie',
      type: 'patisserie',
      customLabel: '',
      color: '#2dd4bf',
      areaId: 'zone-patisserie',
      description: 'Plan de travail marbre, batteur pro, four pâtissier vitré et dressage des desserts.',
      items: [
        { id: 'i10', title: 'Tarte citron meringuée', tag: '18 parts', status: 'Prêt', note: 'Vitrine froide' },
        { id: 'i11', title: 'Paris-Brest noisette', tag: '14 parts', status: 'En cours', note: 'Pochage crème' },
      ],
    },
    {
      id: 'z-plonge',
      name: 'La Plonge',
      type: 'plonge',
      customLabel: '',
      color: '#38bdf8',
      areaId: 'zone-plonge',
      description: 'Double bac inox avec douchette, lave-vaisselle à capot et rayonnages d’égouttage.',
      items: [
        { id: 'i12', title: 'Lave-vaisselle à capot', tag: '85°C', status: 'Actif', note: 'Cycle 2 min' },
        { id: 'i13', title: 'Double bac & Douchette', tag: 'Prélavage', status: 'OK', note: 'Marche en avant' },
      ],
    },
    {
      id: 'z-chambre-froide',
      name: 'Chambre Froide',
      type: 'chambre_froide',
      customLabel: '',
      color: '#38bdf8',
      areaId: 'zone-chambre-froide',
      description: 'Enceinte isotherme à température contrôlée avec rayonnages inox pour produits frais.',
      items: [
        { id: 'i14', title: 'Produits frais & Légumes', tag: '3.2°C', status: 'Conforme', note: 'Livraison du jour' },
        { id: 'i15', title: 'Viandes & Poissons', tag: '1.8°C', status: 'Conforme', note: 'HACCP OK' },
      ],
    },
    {
      id: 'z-reserve',
      name: 'Réserve Boissons',
      type: 'reserve',
      customLabel: '',
      color: '#2dd4bf',
      areaId: 'zone-reserve',
      description: 'Stockage des fûts de bière, cave à vins et casiers de boissons relié au bar.',
      items: [
        { id: 'i16', title: 'Fûts de bière (30L)', tag: '8 fûts', status: 'Stock OK', note: 'Raccordés au bar' },
        { id: 'i17', title: 'Cave & Casiers vins', tag: '120 bout.', status: 'Stock OK', note: 'Rouges & blancs' },
        { id: 'i18', title: 'Softs & Eaux', tag: '14 caisses', status: 'Réassort', note: 'Commande lundi' },
      ],
    },
    {
      id: 'z-terrasse',
      name: 'Terrasse Arrière',
      type: 'terrasse',
      customLabel: '',
      color: '#10b981',
      areaId: 'zone-terrasse',
      description: 'Terrasse aménagée à l’arrière du bâtiment avec parasols et guirlande lumineuse.',
      items: [
        { id: 'i19', title: 'Tables extérieures (6)', tag: '24 couverts', status: 'Ouverte', note: 'Parasols déployés' },
        { id: 'i20', title: 'Guirlande lumineuse', tag: 'Ambiance', status: 'Auto', note: 'Allumage soir' },
      ],
    },
    {
      id: 'z-parking',
      name: 'Parking',
      type: 'parking',
      customLabel: '',
      color: '#38bdf8',
      areaId: 'zone-parking',
      description: 'Parking privé devant le restaurant avec 8 places délimitées et accès PMR.',
      items: [
        { id: 'i21', title: 'Places clients', tag: '8 places', status: '4 libres', note: 'Accès direct' },
        { id: 'i22', title: 'Place PMR dédiée', tag: '1 place', status: 'Libre', note: 'Proche entrée' },
      ],
    },
  ];
}

export function loadZones() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultZones();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch (e) {
    console.warn('Impossible de charger les zones:', e);
  }
  return createDefaultZones();
}

export function saveZones(zones) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(zones));
  } catch (e) {
    console.warn('Impossible de sauvegarder:', e);
  }
}

export function resetZones() {
  const defaults = createDefaultZones();
  saveZones(defaults);
  return defaults;
}

export function generateId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function getZoneMeta(zone) {
  const base = ZONE_TYPES[zone.type] || ZONE_TYPES.custom;
  if (zone.type === 'custom' && zone.customLabel?.trim()) {
    return { ...base, label: zone.customLabel.trim() };
  }
  return base;
}
