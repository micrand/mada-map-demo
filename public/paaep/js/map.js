(() => {
  const cfg = window.MADA_MAP_CONFIG;
  const $ = (selector) => document.querySelector(selector);
  const state = { mode: 'ens1', view: 'resilience', selected: null, activeGroup: null, category: 'all', geo: null, cities: [], panels: [], map: null, markers: [] };
  const esc = (v = '') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normalize = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  const media = name => `${cfg.mediaUrl}/${encodeURIComponent(name)}`;
  const photoName = path => (path || '').split('/').pop();
  const groupAliases = {
    'GRPA2': ['toliara'], 'GRPA1': ['tolagnaro', 'tolanaro'], 'GRP9': ['vohipeno'],
    'GRP8': ['manakara'], 'GRP7': ['fianarantsoa'], 'GRP6': ['mananjary'],
    'GRP5': ['antsirabe'], 'GRP4': ['grand antananarivo'], 'GRP3': ['mahajanga', 'majunga'],
    'GRP2': ['nosy be'], 'GRP1': ['antsiranana']
  };
  const groupLabel = city => city.group_code === 'GRP4' ? 'Grand Antananarivo' : city.name;
  function featureName(f) { return f.properties.name || f.properties.Name || 'Localité'; }
  function featureKey(f) { const p=f.properties; return `${p.source_layer}-${p.source_record}`; }
  function cityFeature(city) {
    const aliases = groupAliases[city.group_code] || [city.name];
    return state.geo.features.find(f => aliases.includes(normalize(featureName(f)))) || null;
  }
  function activeGroupCity() { return state.cities.find(c => c.group_code === state.activeGroup) || null; }
  function featureMatchesGroup(feature, city) {
    if (!city) return false;
    const aliases = groupAliases[city.group_code] || [city.name];
    return aliases.includes(normalize(featureName(feature)));
  }
  function initMap() {
    state.map = L.map('mada-map', {
      zoomControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
      touchZoom: false,
      attributionControl: true,
      zoomSnap: 1,
      minZoom: 4,
      maxZoom: 11
    }).setView([-19.2, 46.7], 5);

    // Primary basemap: OpenStreetMap.
    const osmLayer = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
        updateWhenIdle: true,
        keepBuffer: 2
      }
    );

    let tileErrors = 0;
    let fallbackEnabled = false;

    osmLayer.on('tileerror', () => {
      tileErrors += 1;
      // If OSM tiles are unavailable in the user's network, switch once
      // to Carto's light basemap instead of leaving a fragmented map.
      if (tileErrors >= 3 && !fallbackEnabled) {
        fallbackEnabled = true;
        state.map.removeLayer(osmLayer);
        L.tileLayer(
          'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
          {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
            updateWhenIdle: true,
            keepBuffer: 2
          }
        ).addTo(state.map);
      }
    });

    osmLayer.addTo(state.map);
    state.markerLayer = L.featureGroup().addTo(state.map);
    const resizeMap = () => state.map.invalidateSize({ pan: false });
    requestAnimationFrame(resizeMap);
    window.addEventListener('load', resizeMap, { once: true });
    window.addEventListener('resize', resizeMap);
    if (window.ResizeObserver) {
      state.mapResizeObserver = new ResizeObserver(resizeMap);
      state.mapResizeObserver.observe(document.getElementById('mada-map'));
    }
  }
  function coords(feature) {
    const g=feature.geometry;
    return g && g.type==='Point' ? [g.coordinates[1],g.coordinates[0]] : null;
  }
  function renderCategoryOptions() {
    const allLabel = state.view === 'finance' ? 'Tous les centres JIRAMA (68)' : 'Toutes les catégories';
    const categories = [...new Set(state.geo.features.map(feature => feature.properties.category).filter(Boolean))].sort();
    $('#category-filter').innerHTML = `<option value="all">${allLabel}</option>` + categories.map(category => `<option value="${esc(category)}">${esc(category)}</option>`).join('');
    $('#category-filter').value = state.category;
  }
  function filteredFeatures() {
    const q=normalize($('#city-search').value);
    const city=activeGroupCity();
    const cityFeatures=state.cities.map(cityFeature).filter(Boolean);
    const base=state.view==='resilience' ? cityFeatures : state.geo.features.filter(f=>f.properties.source_layer!=='Localites_PAAEP');
    return base.filter(f => {
      const p=f.properties, name=normalize(featureName(f));
      const groupOk=!city || featureMatchesGroup(f,city);
      const categoryOk=state.category==='all' || p.category===state.category;
      return groupOk && categoryOk && (!q || name.includes(q));
    });
  }
  function renderList() {
    const items=filteredFeatures();
    $('#result-count').textContent=`${items.length} résultat${items.length>1?'s':''}`;
    $('#city-list').innerHTML=items.map((f,i)=>{
      const p=f.properties, name=featureName(f), key=featureKey(f);
      return `<button class="city-item ${state.selected===key?'active':''}" data-key="${esc(key)}"><i class="pin ${p.category==='Ville secondaire PAAEP'?'secondary':''}"></i><span><strong>${esc(name)}</strong><small>${esc(p.category||p.source_layer||'Localité')}</small></span></button>`;
    }).join('') || '<div class="empty-state compact">Aucun point ne correspond aux filtres sélectionnés.</div>';
    document.querySelectorAll('.city-item').forEach(btn=>btn.addEventListener('click',()=>selectFeature(btn.dataset.key)));
  }
  function buildMarkers(features = filteredFeatures()) {
    state.markerLayer.clearLayers();
    state.markers = [];
    if (state.mode !== 'ens1') return;
    const zoom = state.map.getZoom();
    const buckets = new Map();
    features.forEach(feature => {
      const ll = coords(feature);
      if (!ll) return;
      const point = state.map.project(ll, zoom);
const key = state.view === 'resilience' || state.selected === featureKey(feature) ? `single:${featureKey(feature)}` : `${Math.floor(point.x / 44)}:${Math.floor(point.y / 44)}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push({ feature, ll });
    });
    buckets.forEach(items => {
      const center = items.reduce((sum, item) => [sum[0] + item.ll[0] / items.length, sum[1] + item.ll[1] / items.length], [0, 0]);
      if (items.length > 1) {
        const cluster = L.marker(center, { icon: L.divIcon({ className: 'marker-cluster-wrap', html: `<span class="marker-cluster">${items.length}</span>`, iconSize: [38, 38], iconAnchor: [19, 19] }), keyboard: true, title: `${items.length} centres regroupés` });
        cluster.on('click', () => selectFeature(featureKey(items[0].feature)));
        cluster.addTo(state.markerLayer);
        state.markers.push(cluster);
        return;
      }
      const { feature, ll } = items[0];
      const isCity = feature.properties.category === 'Ville secondaire PAAEP';
      const isSelected = state.selected === featureKey(feature);
      const marker = L.circleMarker(ll, { radius: isSelected ? 9 : (isCity ? 7 : 5), weight: isSelected ? 3 : 1.5, color: '#fff', fillColor: isCity ? '#e47727' : '#0789aa', fillOpacity: 1, bubblingMouseEvents: false });
marker.bindTooltip(esc(featureName(feature)), { direction: 'top', offset: [0, -6], permanent: isCity || isSelected, className: isCity ? 'city-marker-label' : (isSelected ? 'selected-marker-label' : '') });
      const selectMarker = () => selectFeature(featureKey(feature));
      marker.on('click', selectMarker);
      marker.on('tooltipopen', event => {
        const label = event.tooltip.getElement();
        if (!label || label.dataset.selectBound) return;
        label.dataset.selectBound = 'true';
        label.style.pointerEvents = 'auto';
        label.style.cursor = 'pointer';
        label.setAttribute('role', 'button');
        label.tabIndex = 0;
        label.addEventListener('click', clickEvent => {
          clickEvent.stopPropagation();
          selectMarker();
        });
        label.addEventListener('keydown', keyEvent => {
          if (keyEvent.key === 'Enter' || keyEvent.key === ' ') {
            keyEvent.preventDefault();
            selectMarker();
          }
        });
      });
      marker.addTo(state.markerLayer);
      state.markers.push(marker);
    });
  }
  function refreshFilteredView() {
    const visible = filteredFeatures();
    if (state.selected && !visible.some(feature => featureKey(feature) === state.selected)) {
      state.selected = null;
      showDefaultDetail();
    }
    renderList();
    buildMarkers(visible);
  }
  function renderCentre(f) {
    const p=f.properties;
    $('#detail-panel').innerHTML=`<div class="detail-kicker">Centre géographique PAAEP</div><h2 class="detail-title">${esc(featureName(f))}</h2><p class="detail-description">Ce point figure dans le référentiel géographique fourni. Aucune fiche descriptive individuelle n’est associée à ce point dans les données validées à ce stade.</p><div class="panel-card"><strong>Source cartographique</strong><p>${esc(p.source_layer||'Shapefile')}</p></div>`;
    $('#detail-panel').scrollTop = 0;
  }
  function renderCity(city) {
    const photos=(city.photo_candidates||[]).map(photoName).filter(Boolean);
    const gallery=photos.length?`<div class="detail-photo-grid">${photos.map(n=>`<img src="${media(n)}" alt="Photographie candidate pour ${esc(city.name)}" loading="lazy" data-photo="${esc(n)}">`).join('')}</div><div class="photo-note">Images candidates extraites du classeur ; leur association visuelle reste à confirmer.</div>`:'';
    const feature=cityFeature(city);
    const pointNote=feature ? '' : '<p class="data-note">Cette fiche ne possède pas de point géographique individuel correspondant dans le GeoJSON validé.</p>';
    $('#detail-panel').innerHTML=`<div class="detail-kicker">Fiche d’intervention · ${esc(city.group_code)}</div><h2 class="detail-title">${esc(city.title||city.name)}</h2><div class="detail-description">${esc(city.description||'Aucune description disponible.')}</div>${pointNote}${gallery}`;
    $('#detail-panel').scrollTop = 0;
    $('#detail-panel').querySelectorAll('[data-photo]').forEach(img=>img.addEventListener('click',()=>window.open(img.src,'_blank','noopener')));
  }
  function selectFeature(key) {
    const f=state.geo.features.find(x=>featureKey(x)===key); if(!f) return;
    state.selected=key; renderList(); buildMarkers();
    const n=normalize(featureName(f));
    const city=state.cities.find(c=>(groupAliases[c.group_code]||[c.name]).includes(n));
    if(city) renderCity(city); else renderCentre(f);
  }
  function renderGroups() {
    const host=$('#ens1-groups');
    host.innerHTML=state.cities.map(city=>`<button type="button" class="group-btn ${state.activeGroup===city.group_code?'active':''}" data-group="${esc(city.group_code)}">${esc(groupLabel(city))}</button>`).join('');
    host.querySelectorAll('.group-btn').forEach(btn=>btn.addEventListener('click',()=>toggleGroup(btn.dataset.group)));
  }
  function toggleGroup(code) {
    // ENS1 buttons show one workbook group at a time. Keep the city collection
    // filter active so Vohipeno remains selectable despite its JIRAMA Côte Est category.
    state.activeGroup = state.activeGroup === code ? null : code;
    state.category = 'all';
    $('#category-filter').value = state.category;
    $('#city-search').value = '';
    state.selected=null;
    renderGroups();
    const city=activeGroupCity();
    if(city) {
      const feature=cityFeature(city);
      if(feature) state.selected=featureKey(feature);
      renderCity(city);
    } else {
      showDefaultDetail();
    }
    refreshFilteredView();
    $('#group-status').textContent=city?`Groupe actif : ${groupLabel(city)}`:'Tous les groupes ENS1';
    $('#ens1-controls').hidden = state.view !== 'resilience';
  }
  function showDefaultDetail() {
    $('#detail-panel').innerHTML='<div class="empty-state"><div class="empty-icon">⌖</div><h2>Explorer les interventions</h2><p>Choisissez une ville, un groupe ENS1 ou un marqueur pour afficher les informations disponibles.</p></div>';
    $('#detail-panel').scrollTop = 0;
  }
  function renderPanel(mode) {
    const resilience=mode==='ens2';
    const panels=state.panels.filter(p=>p.shape_name===(resilience?'ENS2_Txt01':'ENS3_Txt01'));
    const image=resilience?'ENS2_Carte11.jpeg':'ENS3_CarteFA.jpeg';
    const heading=resilience?'Infrastructures résilientes aux cyclones':'Financement additionnel et interventions post-cyclone';
    $('#detail-panel').innerHTML=`<div class="detail-kicker">${resilience?'11 localités':'68 centres JIRAMA'}</div><h2 class="detail-title">${esc(heading)}</h2>${panels.map(panel=>`<section class="panel-card"><h3>${esc(panel.title||'Interventions du PAAEP')}</h3><div class="detail-description">${esc(panel.content||panel.full_text||'Informations générales du programme.')}</div></section>`).join('')}<div class="detail-photo-grid single"><img src="${media(image)}" alt="Carte des interventions : ${esc(heading)}"></div>`;
    $('#detail-panel').scrollTop = 0;
  }
  function setMode(mode) {
    state.view=mode==='ens2'?'resilience':'finance';
    state.mode='ens1';
    state.selected=null;
    state.activeGroup=null;
    state.category='all';
    renderCategoryOptions();
    $('#category-filter').value=state.category;
    $('#city-search').value='';
    $('#sidebar-title').textContent=state.view==='resilience'?'11 localités d’intervention':'Centres du financement additionnel';
    $('#sidebar-subtitle').textContent=state.view==='resilience'?'Infrastructures résilientes aux cyclones.':'Ensemble des 68 centres JIRAMA.';
    $('#group-status').textContent='Tous les groupes ENS1';
    $('#ens1-controls').hidden = state.view !== 'resilience';
    renderGroups();
    document.querySelectorAll('[data-map-view]').forEach(button=>{
      const active=button.dataset.mapView===mode;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    renderPanel(mode);
    refreshFilteredView();
  }
  async function load() {
    const [geo,cities,panels]=await Promise.all([fetch(cfg.dataUrl).then(r=>{if(!r.ok)throw new Error('GeoJSON inaccessible');return r.json();}),fetch(cfg.citiesUrl).then(r=>{if(!r.ok)throw new Error('Fiches villes inaccessibles');return r.json();}),fetch(cfg.panelsUrl).then(r=>{if(!r.ok)throw new Error('Panneaux descriptifs inaccessibles');return r.json();})]);
    // Grand Antananarivo is present in the workbook map but missing from the supplied point shapefiles.
    if (!geo.features.some(f => ['grand antananarivo', 'antananarivo'].includes(normalize(featureName(f))))) {
      geo.features.push({ type: 'Feature', id: 'Localites_PAAEP-GRP4', geometry: { type: 'Point', coordinates: [47.5079, -18.8792] }, properties: { name: 'Grand Antananarivo', category: 'Ville secondaire PAAEP', source_layer: 'Localites_PAAEP', source_record: 'GRP4' } });
    }
    state.geo=geo; state.cities=cities; state.panels=panels;
    renderCategoryOptions();
    initMap();
    const points = geo.features.map(coords).filter(Boolean);
    const focusMadagascar = () => {
      state.map.invalidateSize({ pan: false });
      if (points.length) {
        state.map.fitBounds(L.latLngBounds(points), { padding: [24, 24], maxZoom: 6, animate: false });
      } else {
        state.map.setView([-19.2, 46.7], 4, { animate: false });
      }
    };
    // Wait for the map container and its parent layout to settle before fitting
    // the initial data extent. Early Leaflet sizing can otherwise retain its
    // fallback world view on a first page load.
    state.map.whenReady(() => {
      requestAnimationFrame(() => requestAnimationFrame(focusMadagascar));
      window.addEventListener('load', focusMadagascar, { once: true });
      setTimeout(focusMadagascar, 250);
      window.addEventListener('resize', focusMadagascar);
    });
    renderGroups(); buildMarkers(); renderList();
    const defaultCity=state.cities.find(city=>city.group_code==='GRP1');
    const defaultFeature=defaultCity&&cityFeature(defaultCity);
    if(defaultCity&&defaultFeature){state.selected=featureKey(defaultFeature);renderList();buildMarkers();renderCity(defaultCity);}
    document.querySelectorAll('[data-map-view]').forEach(button=>button.addEventListener('click',()=>setMode(button.dataset.mapView)));
    state.map.on('zoomend moveend', () => buildMarkers());

    $('#city-search').addEventListener('input', refreshFilteredView);
    $('#category-filter').addEventListener('change', event => { state.category = event.target.value; refreshFilteredView(); });
    $('#reset-selection').addEventListener('click', () => {
      state.activeGroup=null; state.view='resilience'; state.category='all'; state.selected=null;
      $('#city-search').value=''; $('#category-filter').value=state.category;
      $('#sidebar-title').textContent='11 localités d’intervention';
      $('#sidebar-subtitle').textContent='Infrastructures résilientes aux cyclones.';
      $('#group-status').textContent='Tous les groupes ENS1';
    $('#ens1-controls').hidden = state.view !== 'resilience';
      document.querySelectorAll('[data-map-view]').forEach(button=>{const active=button.dataset.mapView==='ens2';button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
      renderGroups();
      const city=state.cities.find(item=>item.group_code==='GRP1'); const feature=city&&cityFeature(city);
      if(city&&feature){state.selected=featureKey(feature);renderCity(city);}else{showDefaultDetail();}
      refreshFilteredView();
    });
  }
  load().catch(err=>{console.error(err);$('#detail-panel').innerHTML=`<p>Impossible de charger les données cartographiques : ${esc(err.message)}.</p>`;});
    $('#detail-panel').scrollTop = 0;
})();






