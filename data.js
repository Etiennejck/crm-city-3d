const STORAGE_KEY = 'resto_3d_state_v1';

export const ZONE_TYPES = {
  salle: {
    label: 'Salle de restaurant',
    icon: '🍽️',
    defaultColor: '#d97706',
    unit: 'tables',
    defaultArea: 'zone-salle',
  },
  bar: {
    label: 'Bar & Comptoir',
    icon: '🍸',
    defaultColor: '#8b5cf6',
    unit: 'références',
    defaultArea: 'zone-bar',
  },
  cuisine: {
    label: 'Cuisine (Chaud & Froid)',
    icon: '🔥',
    defaultColor: '#ef4444',
    unit: 'postes',
    defaultArea: 'zone-cuisine',
  },
  patisserie: {
    label: 'Coin Pâtisserie',
    icon: '🥐',
    defaultColor: '#ec4899',
    unit: 'desserts',
    defaultArea: 'zone-patisserie',
  },
  plonge: {
    label: 'La Plonge',
    icon: '🫧',
    defaultColor: '#06b6d4',
    unit: 'contrôles',
    defaultArea: 'zone-plonge',
  },
  chambre_froide: {
    label: 'Chambre Froide',
    icon: '❄️',
    defaultColor: '#3b82f6',
    unit: 'lots frais',
    defaultArea: 'zone-chambre-froide',
  },
  reserve: {
    label: 'Réserve Boissons',
    icon: '🍷',
    defaultColor: '#7c3aed',
    unit: 'stocks',
    defaultArea: 'zone-reserve',
  },
  terrasse: {
    label: 'Terrasse Arrière',
    icon: '🌿',
    defaultColor: '#10b981',
    unit: 'tables ext.',
    defaultArea: 'zone-terrasse',
  },
  parking: {
    label: 'Parking Clients',
    icon: '🚗',
    defaultColor: '#64748b',
    unit: 'places',
    defaultArea: 'zone-parking',
  },
  custom: {
    label: 'Espace personnalisable',
    icon: '🧩',
    defaultColor: '#f59e0b',
    unit: 'éléments',
    defaultArea: 'zone-annexe-w',
  },
};

// Fixed architectural footprints for each zone of the restaurant & its grounds
export const RESTAURANT_AREAS = [
  { id: 'zone-salle', label: 'Salle principale (Avant-Gauche)', x: -3.5, z: 3.3, w: 17.5, d: 7.4, indoor: true },
  { id: 'zone-bar', label: 'Espace Bar (Avant-Droite)', x: 8.9, z: 3.3, w: 6.8, d: 7.4, indoor: true },
  { id: 'zone-cuisine', label: 'Cuisine — Fourneau & Plats froids', x: -8.0, z: -3.6, w: 8.6, d: 6.2, indoor: true },
  { id: 'zone-patisserie', label: 'Coin Pâtisserie (Arrière-Centre)', x: -1.3, z: -3.6, w: 4.4, d: 6.2, indoor: true },
  { id: 'zone-plonge', label: 'La Plonge (Arrière-Centre-Droit)', x: 3.3, z: -3.6, w: 4.4, d: 6.2, indoor: true },
  { id: 'zone-chambre-froide', label: 'Chambre Froide (Arrière-Droit)', x: 7.3, z: -3.6, w: 3.4, d: 6.2, indoor: true },
  { id: 'zone-reserve', label: 'Réserve Boissons (Angle Arrière-Droit)', x: 10.8, z: -3.6, w: 3.4, d: 6.2, indoor: true },
  { id: 'zone-terrasse', label: 'Terrasse Arrière (Jardin)', x: 0, z: -12.4, w: 22.0, d: 7.8, indoor: false },
  { id: 'zone-parking', label: 'Parking (Avant)', x: 0, z: 14.2, w: 24.0, d: 8.2, indoor: false },
  // 2 optional annex plots for adding custom modules
  { id: 'zone-annexe-w', label: 'Annexe Ouest (Modulaire)', x: -17.5, z: 0, w: 6.0, d: 8.0, indoor: false, optional: true },
  { id: 'zone-annexe-e', label: 'Annexe Est (Modulaire)', x: 17.5, z: 0, w: 6.0, d: 8.0, indoor: false, optional: true },
];

export function createDefaultZones() {
  return [
    {
      id: 'z-salle',
      name: 'Salle de Restaurant',
      type: 'salle',
      customLabel: '',
      color: '#d97706',
      areaId: 'zone-salle',
      description: 'Grande salle chaleureuse avec tables dressées, chaises, banquettes et décoration lumineuse.',
      items: [
        { id: 'i1', title: 'Table 1 — Famille Laurent', tag: '4 pers.', status: 'Occupée', note: 'Menu dégustation' },
        { id: 'i2', title: 'Table 3 — Résa 20h00', tag: '2 pers.', status: 'Réservée', note: 'Près de la verrière' },
        { id: 'i3', title: 'Table 5 — Groupe Entreprise', tag: '6 pers.', status: 'Confirmée', note: 'Apéritif au bar prévu' },
      ],
    },
    {
      id: 'z-bar',
      name: 'Le Bar',
      type: 'bar',
      customLabel: '',
      color: '#8b5cf6',
      areaId: 'zone-bar',
      description: 'Comptoir arrondi, tabourets hauts, tireuses, machine espresso et mur de spiritueux rétro-éclairé.',
      items: [
        { id: 'i4', title: 'Cocktails Signature', tag: 'Carte', status: 'Actif', note: 'Spritz, Mojito, Mocktails' },
        { id: 'i5', title: 'Bières pression (2 becs)', tag: 'Tireuse', status: 'OK', note: 'Blonde artisanale & IPA' },
        { id: 'i6', title: 'Machine Espresso 2 groupes', tag: 'Café', status: 'OK', note: 'Prête pour le service' },
      ],
    },
    {
      id: 'z-cuisine',
      name: 'Cuisine — Chaud & Plats froids',
      type: 'cuisine',
      customLabel: '',
      color: '#ef4444',
      areaId: 'zone-cuisine',
      description: 'Fourneau central avec hotte inox, grande table de travail / passe-plat et coin dédié aux plats froids.',
      items: [
        { id: 'i7', title: 'Fourneau central (6 feux)', tag: 'Chaud', status: 'En service', note: 'Cuissons & sauces' },
        { id: 'i8', title: 'Table de travail & Passe-plat', tag: 'Dressage', status: 'Prêt', note: 'Lampes chauffantes actives' },
        { id: 'i9', title: 'Coin Plats Froids (Garde-manger)', tag: 'Froid', status: '3°C', note: 'Entrées, tartares, salades' },
      ],
    },
    {
      id: 'z-patisserie',
      name: 'Coin Pâtisserie',
      type: 'patisserie',
      customLabel: '',
      color: '#ec4899',
      areaId: 'zone-patisserie',
      description: 'Plan de travail en marbre, batteur pro, four pâtissier vitré et grilles de dressage des desserts.',
      items: [
        { id: 'i10', title: 'Tarte citron meringuée', tag: '18 parts', status: 'Prêt', note: 'En vitrine froide' },
        { id: 'i11', title: 'Paris-Brest noisette', tag: '14 parts', status: 'En cours', note: 'Pochage crème praliné' },
      ],
    },
    {
      id: 'z-plonge',
      name: 'La Plonge',
      type: 'plonge',
      customLabel: '',
      color: '#06b6d4',
      areaId: 'zone-plonge',
      description: 'Espace lavage avec double bac inox, douchette, lave-vaisselle à capot et rayonnages d’égouttage.',
      items: [
        { id: 'i12', title: 'Lave-vaisselle à capot', tag: '85°C', status: 'Actif', note: 'Cycle rapide 2 min' },
        { id: 'i13', title: 'Double bac & Douchette', tag: 'Prélavage', status: 'OK', note: 'Zone propre / sale séparée' },
      ],
    },
    {
      id: 'z-chambre-froide',
      name: 'Chambre Froide',
      type: 'chambre_froide',
      customLabel: '',
      color: '#3b82f6',
      areaId: 'zone-chambre-froide',
      description: 'Enceinte isotherme à température contrôlée avec rayonnages inox pour produits frais et viandes.',
      items: [
        { id: 'i14', title: 'Produits frais & Légumes', tag: '3.2°C', status: 'Conforme', note: 'Livraison du matin' },
        { id: 'i15', title: 'Viandes & Poissons', tag: '1.8°C', status: 'Conforme', note: 'Traçabilité HACCP à jour' },
      ],
    },
    {
      id: 'z-reserve',
      name: 'Réserve Boissons',
      type: 'reserve',
      customLabel: '',
      color: '#7c3aed',
      areaId: 'zone-reserve',
      description: 'Stockage dédié aux fûts de bière, casiers de softs, eaux minérales et casiers à vins.',
      items: [
        { id: 'i16', title: 'Fûts de bière (30L)', tag: '8 fûts', status: 'Stock OK', note: 'Raccordés au bar' },
        { id: 'i17', title: 'Cave & Casiers vins', tag: '120 bout.', status: 'Stock OK', note: 'Rouges, blancs, rosés' },
        { id: 'i18', title: 'Softs & Eaux minérales', tag: '14 caisses', status: 'À réassortir', note: 'Commande prévue lundi' },
      ],
    },
    {
      id: 'z-terrasse',
      name: 'Terrasse Arrière',
      type: 'terrasse',
      customLabel: '',
      color: '#10b981',
      areaId: 'zone-terrasse',
      description: 'Terrasse en bois située à l’arrière du restaurant avec parasols, jardinières et guirlandes guinguette.',
      items: [
        { id: 'i19', title: 'Tables extérieures (6 tables)', tag: '24 couverts', status: 'Ouverte', note: 'Parasols déployés' },
        { id: 'i20', title: 'Éclairage Guinguette', tag: 'Ambiance', status: 'Auto soir', note: 'Allumage au crépuscule' },
      ],
    },
    {
      id: 'z-parking',
      name: 'Parking',
      type: 'parking',
      customLabel: '',
      color: '#64748b',
      areaId: 'zone-parking',
      description: 'Parking privé devant l’entrée du restaurant avec places délimitées, accès PMR et allée piétonne.',
      items: [
        { id: 'i21', title: 'Places clients standard', tag: '8 places', status: '4 libres', note: 'Accès direct entrée' },
        { id: 'i22', title: 'Place PMR dédiée', tag: '1 place', status: 'Libre', note: 'Proche de la porte' },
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
