<!doctype html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Mada Map Demo — carte interactive</title>
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="">
    <link rel="stylesheet" href="{{ asset('paaep/css/map.css') }}?v={{ filemtime(public_path('paaep/css/map.css')) }}">
</head>
<body>
<div class="mada-map-app">
    <header class="mada-map-header">
        <div class="brand"><img src="{{ asset('paaep/media/Logo_PAAEP.jpeg') }}" alt="Logo PAAEP"><div><strong>Programme d’Appui à l’Accès à l’Eau Potable</strong><span>Carte interactive des interventions</span></div></div>
        <div class="header-logos"><img src="{{ asset('paaep/media/Logo_MEAH.png') }}" alt="MEAH"><img src="{{ asset('paaep/media/Logo_RepMada.png') }}" alt="République de Madagascar"></div>
    </header>
    <nav class="modebar" aria-label="Filtres des interventions">
        <button class="mode-btn active" type="button" data-map-view="ens2" aria-pressed="true">11 localités · Infrastructures résilientes</button>
        <button class="mode-btn" type="button" data-map-view="ens3" aria-pressed="false">Financement additionnel · 68 centres</button>
    </nav>
    <main class="workspace">
        <aside class="sidebar">
            <div class="sidebar-heading"><div><h1 id="sidebar-title">Interventions par ville</h1><p id="sidebar-subtitle">Sélectionnez une localité ou un groupe ENS1.</p></div></div>
            <div id="ens1-controls" class="ens1-controls">
                <div class="control-label">Groupes d’intervention ENS1</div>
                <div id="ens1-groups" class="group-grid" aria-label="Sélection des groupes ENS1"></div>
                <div id="group-status" class="group-status">Tous les groupes ENS1</div>
                <label class="control-label" for="category-filter">Catégories</label>
                <select id="category-filter" aria-label="Filtrer par catégorie"><option value="all">Toutes les catégories</option></select>
            </div>
            <label class="search-label" for="city-search">Rechercher une localité</label>
            <input id="city-search" type="search" placeholder="Nom de ville ou de centre…">
            <div class="filter-row"><span id="result-count">68 centres</span><button id="reset-selection" type="button">Réinitialiser</button></div>
            <div id="city-list" class="city-list" aria-live="polite"></div>
        </aside>
        <section class="map-column">
            <div id="mada-map" role="application" aria-label="Carte interactive des interventions à Madagascar"></div>
            <div class="map-legend"><span><i class="dot city"></i> Ville secondaire PAAEP</span><span><i class="dot centre"></i> Autre centre JIRAMA</span><span class="legend-note">Zoomez pour séparer les marqueurs regroupés</span></div>
        </section>
        <aside class="detail-panel" id="detail-panel"><div class="empty-state"><div class="empty-icon">⌖</div><h2>Explorer les interventions</h2><p>Choisissez une ville, un groupe ENS1 ou un marqueur pour afficher les informations disponibles.</p></div></aside>
    </main>
    <footer>Référentiel PAAEP V1 · 68 entités géographiques · 11 fiches de villes · Données issues du classeur et des shapefiles fournis</footer>
</div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
<script>
window.MADA_MAP_CONFIG = {
  dataUrl: @json(asset('paaep/data/centres.geojson')),
  citiesUrl: @json(asset('paaep/data/city-details.json')),
  panelsUrl: @json(asset('paaep/data/global-panels.json')),
  mediaUrl: @json(asset('paaep/media'))
};
</script>
<script src="{{ asset('paaep/js/map.js') }}?v={{ filemtime(public_path('paaep/js/map.js')) }}"></script>
</body>
</html>


