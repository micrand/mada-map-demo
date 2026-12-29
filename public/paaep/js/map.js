(() => {
  const cfg = window.MADA_MAP_CONFIG;
  const $ = (s) => document.querySelector(s);
  const state = { mode: 'ens1', selected: null, geo: null, cities: [], panels: [], map: null, markers: [] };
  const esc = (v='') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normalize = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const media = name => `${cfg.mediaUrl}/${encodeURIComponent(name)}`;
  const photoName = path => (path || '').split('/').pop();

  function initMap() {
    state.map = L.map('mada-map', {zoomControl:false, dragging:false, scrollWheelZoom:false, doubleClickZoom:false, boxZoom:false, keyboard:false, touchZoom:false, attributionControl:true}).setView([-19.2,46.7],5.4);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:8,attribution:'&copy; OpenStreetMap'}).addTo(state.map);
  }
  function coords(feature) {
    const g=feature.geometry; if(!g) return null;
    if(g.type==='Point') return [g.coordinates[1],g.coordinates[0]];
    return null;
  }
  function renderList() {
    const q=normalize($('#city-search').value);
    const items=state.geo.features.filter(f => normalize(f.properties.name || f.properties.Name).includes(q));
    $('#result-count').textContent=`${items.length} centre${items.length>1?'s':''}`;
    $('#city-list').innerHTML=items.map((f,i)=>{
      const p=f.properties, name=p.name||p.Name||`Centre ${i+1}`, key=p.source_layer+'-'+p.source_record;
      return `<button class="city-item ${state.selected===key?'active':''}" data-key="${esc(key)}"><i class="pin ${p.category==='Ville secondaire PAAEP'?'secondary':''}"></i><span><strong>${esc(name)}</strong><small>${esc(p.category||p.source_layer||'Localité')}</small></span></button>`;
    }).join('') || '<div class="empty-state">Aucun résultat.</div>';
    document.querySelectorAll('.city-item').forEach(btn=>btn.addEventListener('click',()=>selectFeature(btn.dataset.key)));
  }
  function buildMarkers() {
    state.markers.forEach(m=>state.map.removeLayer(m)); state.markers=[];
    state.geo.features.forEach((f,i)=>{
      const ll=coords(f); if(!ll) return;
      const p=f.properties, key=p.source_layer+'-'+p.source_record;
      const color=p.category==='Ville secondaire PAAEP'?'#e47727':'#0789aa';
      const marker=L.circleMarker(ll,{radius:p.category==='Ville secondaire PAAEP'?7:5,weight:1.5,color:'#fff',fillColor:color,fillOpacity:1});
      marker.bindTooltip(esc(p.name||p.Name||'Localité'));
      marker.on('click',()=>selectFeature(key));
      marker.addTo(state.map); state.markers.push(marker);
    });
  }
  function cityForFeature(feature) {
    const n=normalize(feature.properties.name||feature.properties.Name);
    return state.cities.find(c=>normalize(c.name)===n || normalize(c.name).includes(n) || n.includes(normalize(c.name)));
  }
  function selectFeature(key) {
    const f=state.geo.features.find(x=>x.properties.source_layer+'-'+x.properties.source_record===key);
    if(!f) return;
    state.selected=key; renderList();
    const city=cityForFeature(f);
    if(city) renderCity(city);
    else renderCentre(f);
  }
  function renderCentre(f) {
    const p=f.properties, name=p.name||p.Name||'Localité';
    $('#detail-panel').innerHTML=`<div class="detail-kicker">Centre géographique PAAEP</div><h2 class="detail-title">${esc(name)}</h2><p class="detail-description">Ce point est présent dans les shapefiles du référentiel PAAEP V1. Aucune fiche descriptive individuelle n’a été identifiée dans les éléments extraits du classeur pour cette localité.</p><div class="panel-card"><strong>Source cartographique</strong><p>${esc(p.source_layer||'Shapefile')}</p></div>`;
  }
  function renderCity(city) {
    const photos=(city.photo_candidates||[]).map(photoName).filter(Boolean);
    const gallery=photos.length?`<div class="detail-photo-grid">${photos.map(n=>`<img src="${media(n)}" alt="Photographie associée à ${esc(city.name)}" loading="lazy" data-photo="${esc(n)}">`).join('')}</div><div class="photo-note">Photographies candidates extraites du classeur ; association à confirmer visuellement.</div>`:'';
    $('#detail-panel').innerHTML=`<div class="detail-kicker">Fiche d’intervention · ${esc(city.group_code||'ENS1')}</div><h2 class="detail-title">${esc(city.title||city.name)}</h2><div class="detail-description">${esc(city.description||'Aucune description disponible.')}</div>${gallery}`;
    $('#detail-panel').querySelectorAll('[data-photo]').forEach(img=>img.addEventListener('click',()=>window.open(img.src,'_blank','noopener')));
  }
  function renderPanel(mode) {
    const panel=mode==='ens2'?state.panels.find(p=>p.shape_name==='ENS2_Txt01'):state.panels.find(p=>p.shape_name==='ENS3_Txt01');
    const title=mode==='ens2'?'Infrastructures résilientes aux cyclones':'Financement additionnel et interventions post-cyclone';
    const photo=mode==='ens2'?'ENS2_Carte11.jpeg':'ENS3_CarteFA.jpeg';
    $('#detail-panel').innerHTML=`<div class="detail-kicker">${mode.toUpperCase()} · Vue d’ensemble</div><h2 class="detail-title">${esc(panel?.title||title)}</h2><div class="detail-description">${esc(panel?.content||'Informations générales du programme.')}</div><div class="detail-photo-grid"><img src="${media(photo)}" alt="${esc(title)}"></div>`;
  }
  function setMode(mode) {
    state.mode=mode; state.selected=null;
    document.querySelectorAll('.mode-btn').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
    $('#city-search').value='';
    if(mode==='ens1'){
      $('#sidebar-title').textContent='Interventions par ville';
      $('#sidebar-subtitle').textContent='Sélectionnez une localité sur la carte ou dans la liste.';
      renderList(); $('#detail-panel').innerHTML='<div class="empty-state"><div class="empty-icon">⌖</div><h2>Explorer les interventions</h2><p>Choisissez une ville ou un marqueur pour afficher les informations disponibles.</p></div>';
      buildMarkers();
    } else {
      const ens2=mode==='ens2';
      $('#sidebar-title').textContent=ens2?'Localités vulnérables aux cyclones':'Financement additionnel';
      $('#sidebar-subtitle').textContent=ens2?'Présentation générale des interventions ENS2.':'Présentation générale des interventions ENS3.';
      const relevant=state.panels.filter(p=>ens2?p.shape_name.startsWith('ENS2_'):p.shape_name.startsWith('ENS3_'));
      $('#city-list').innerHTML=relevant.map(p=>`<div class="panel-card"><h2>${esc(p.title||p.shape_name)}</h2><p>${esc((p.content||'').slice(0,250))}${(p.content||'').length>250?'…':''}</p></div>`).join('');
      $('#result-count').textContent=`${relevant.length} contenu(s)`;
      renderPanel(mode);
      state.markers.forEach(m=>state.map.removeLayer(m)); state.markers=[];
    }
  }
  async function load() {
    const [geo,cities,panels]=await Promise.all([fetch(cfg.dataUrl).then(r=>r.json()),fetch(cfg.citiesUrl).then(r=>r.json()),fetch(cfg.panelsUrl).then(r=>r.json())]);
    state.geo=geo; state.cities=cities; state.panels=panels;
    initMap(); buildMarkers(); renderList();
    document.querySelectorAll('.mode-btn').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
    $('#city-search').addEventListener('input',renderList);
    $('#reset-selection').addEventListener('click',()=>{state.selected=null;$('#city-search').value='';renderList();$('#detail-panel').innerHTML='<div class="empty-state"><div class="empty-icon">⌖</div><h2>Explorer les interventions</h2><p>Choisissez une ville ou un marqueur pour afficher les informations disponibles.</p></div>';});
  }
  load().catch(err=>{console.error(err);$('#detail-panel').innerHTML='<p>Impossible de charger les données cartographiques. Vérifiez les chemins des fichiers publics.</p>';});
})();