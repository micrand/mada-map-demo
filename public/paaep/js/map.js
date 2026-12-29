(() => {
  const cfg = window.MADA_MAP_CONFIG;
  const $ = (selector) => document.querySelector(selector);
  const state = { mode: 'ens1', selected: null, activeGroup: null, category: 'all', geo: null, cities: [], panels: [], map: null, markers: [] };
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
      maxZoom: 8
    }).setView([-19.2, 46.7], 5);

    // Primary basemap: OpenStreetMap.
    const osmLayer = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 8,
        attribution: '&copy; OpenStreetMap contributors',
        updateWhenIdle: true,
        keepBuffer: 3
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
            maxZoom: 8,
            attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
            updateWhenIdle: true,
            keepBuffer: 3
          }
        ).addTo(state.map);
      }
    });

    osmLayer.addTo(state.map);

    // Leaflet must recalculate its viewport after the CSS grid has settled.
    requestAnimationFrame(() => state.map.invalidateSize(false));
    window.addEventListener('load', () => state.map.invalidateSize(false), { once: true });
    window.addEventListener('resize', () => state.map.invalidateSize(false));
    setTimeout(() => state.map.invalidateSize(false), 250);
  }
  function coords(feature) {
    const g=feature.geometry;
    return g && g.type==='Point' ? [g.coordinates[1],g.coordinates[0]] : null;
  }
  function filteredFeatures() {
    const q=normalize($('#city-search').value);
    const city=activeGroupCity();
    return state.geo.features.filter(f => {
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
  function buildMarkers() {
    state.markers.forEach(m=>state.map.removeLayer(m)); state.markers=[];
    if (state.mode !== 'ens1') return;
    filteredFeatures().forEach(f=>{
      const ll=coords(f); if(!ll) return;
      const p=f.properties, key=featureKey(f), city=p.category==='Ville secondaire PAAEP';
      const marker=L.circleMarker(ll,{radius:city?7:5,weight:1.5,color:'#fff',fillColor:city?'#e47727':'#0789aa',fillOpacity:1});
      marker.bindTooltip(esc(featureName(f)));
      marker.on('click',()=>selectFeature(key));
      marker.addTo(state.map); state.markers.push(marker);
    });
  }
  function renderCentre(f) {
    const p=f.properties;
    $('#detail-panel').innerHTML=`<div class="detail-kicker">Centre géographique PAAEP</div><h2 class="detail-title">${esc(featureName(f))}</h2><p class="detail-description">Ce point figure dans le référentiel géographique fourni. Aucune fiche descriptive individuelle n’est associée à ce point dans les données validées à ce stade.</p><div class="panel-card"><strong>Source cartographique</strong><p>${esc(p.source_layer||'Shapefile')}</p></div>`;
  }
  function renderCity(city) {
    const photos=(city.photo_candidates||[]).map(photoName).filter(Boolean);
    const gallery=photos.length?`<div class="detail-photo-grid">${photos.map(n=>`<img src="${media(n)}" alt="Photographie candidate pour ${esc(city.name)}" loading="lazy" data-photo="${esc(n)}">`).join('')}</div><div class="photo-note">Images candidates extraites du classeur ; leur association visuelle reste à confirmer.</div>`:'';
    const feature=cityFeature(city);
    const pointNote=feature ? '' : '<p class="data-note">Cette fiche ne possède pas de point géographique individuel correspondant dans le GeoJSON validé.</p>';
    $('#detail-panel').innerHTML=`<div class="detail-kicker">Fiche d’intervention · ${esc(city.group_code)}</div><h2 class="detail-title">${esc(city.title||city.name)}</h2><div class="detail-description">${esc(city.description||'Aucune description disponible.')}</div>${pointNote}${gallery}`;
    $('#detail-panel').querySelectorAll('[data-photo]').forEach(img=>img.addEventListener('click',()=>window.open(img.src,'_blank','noopener')));
  }
  function selectFeature(key) {
    const f=state.geo.features.find(x=>featureKey(x)===key); if(!f) return;
    state.selected=key; renderList();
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
    state.activeGroup=state.activeGroup===code?null:code;
    state.selected=null;
    renderGroups();
    const city=activeGroupCity();
    if(city) {
      const feature=cityFeature(city);
      if(feature) state.selected=featureKey(feature);
      renderCity(city);
      if(feature) { const ll=coords(feature); if(ll) state.map.setView(ll,Math.max(state.map.getZoom(),6)); }
    } else {
      showDefaultDetail();
    }
    renderList(); buildMarkers();
    $('#group-status').textContent=city?`Groupe actif : ${groupLabel(city)}`:'Tous les groupes ENS1';
  }
  function showDefaultDetail() {
    $('#detail-panel').innerHTML='<div class="empty-state"><div class="empty-icon">⌖</div><h2>Explorer les interventions</h2><p>Choisissez une ville, un groupe ENS1 ou un marqueur pour afficher les informations disponibles.</p></div>';
  }
  function renderPanel(mode) {
    const ens2=mode==='ens2';
    const panel=state.panels.find(p=>p.shape_name===(ens2?'ENS2_Txt01':'ENS3_Txt01'));
    const title=ens2?'Infrastructures résilientes aux cyclones':'Financement additionnel et interventions post-cyclone';
    const photo=ens2?'ENS2_Carte11.jpeg':'ENS3_CarteFA.jpeg';
    $('#detail-panel').innerHTML=`<div class="detail-kicker">${mode.toUpperCase()} · Vue d’ensemble</div><h2 class="detail-title">${esc(panel?.title||title)}</h2><div class="detail-description">${esc(panel?.full_text||panel?.content||'Informations générales du programme.')}</div><div class="detail-photo-grid"><img src="${media(photo)}" alt="${esc(title)}"></div><p class="data-note">Vue descriptive issue du classeur. Les données géographiques disponibles ne permettent pas encore d’affecter individuellement les 68 points à ENS2 ou ENS3.</p>`;
  }
  function setMode(mode) {
    if(state.mode===mode && mode!=='ens1') mode='ens1';
    state.mode=mode; state.selected=null; state.activeGroup=null;
    document.querySelectorAll('.mode-btn').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
    $('#ens1-controls').hidden=mode!=='ens1';
    $('#city-search').value='';
    if(mode==='ens1') {
      $('#sidebar-title').textContent='Interventions par ville';
      $('#sidebar-subtitle').textContent='Sélectionnez une localité ou un groupe ENS1.';
      $('#group-status').textContent='Tous les groupes ENS1';
      renderGroups(); renderList(); showDefaultDetail(); buildMarkers();
    } else {
      const ens2=mode==='ens2';
      $('#sidebar-title').textContent=ens2?'Infrastructures résilientes':'Financement additionnel';
      $('#sidebar-subtitle').textContent=ens2?'Présentation générale des interventions ENS2.':'Présentation générale des interventions ENS3.';
      const relevant=state.panels.filter(p=>p.shape_name.startsWith(ens2?'ENS2_':'ENS3_'));
      $('#city-list').innerHTML=relevant.map(p=>`<div class="panel-card"><h2>${esc(p.title||p.shape_name)}</h2><p>${esc((p.content||p.full_text||'').slice(0,250))}${(p.content||p.full_text||'').length>250?'…':''}</p></div>`).join('');
      $('#result-count').textContent=`${relevant.length} contenu(s)`;
      renderPanel(mode); buildMarkers();
    }
  }
  async function load() {
    const [geo,cities,panels]=await Promise.all([fetch(cfg.dataUrl).then(r=>{if(!r.ok)throw new Error('GeoJSON inaccessible');return r.json();}),fetch(cfg.citiesUrl).then(r=>{if(!r.ok)throw new Error('Fiches villes inaccessibles');return r.json();}),fetch(cfg.panelsUrl).then(r=>{if(!r.ok)throw new Error('Panneaux descriptifs inaccessibles');return r.json();})]);
    state.geo=geo; state.cities=cities; state.panels=panels;
    const categories=[...new Set(geo.features.map(f=>f.properties.category).filter(Boolean))].sort();
    $('#category-filter').innerHTML='<option value="all">Toutes les catégories</option>'+categories.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
    initMap(); renderGroups(); buildMarkers(); renderList();
    document.querySelectorAll('.mode-btn').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
    $('#city-search').addEventListener('input',()=>{renderList();buildMarkers();});
    $('#category-filter').addEventListener('change',e=>{state.category=e.target.value;renderList();buildMarkers();});
    $('#reset-selection').addEventListener('click',()=>{state.activeGroup=null;state.category='all';state.selected=null;$('#city-search').value='';$('#category-filter').value='all';renderGroups();$('#group-status').textContent='Tous les groupes ENS1';renderList();buildMarkers();showDefaultDetail();});
  }
  load().catch(err=>{console.error(err);$('#detail-panel').innerHTML=`<p>Impossible de charger les données cartographiques : ${esc(err.message)}.</p>`;});
})();
