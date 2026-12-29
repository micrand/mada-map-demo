# Implementation notes — mada-map-demo v0.0.1

- Laravel application route: `GET /map` (`mada-map.index`).
- Controller: `App\Http\Controllers\MadaMapController`.
- View: `resources/views/mada-map/map.blade.php`.
- Frontend assets and source-derived data remain under `public/paaep/` to preserve provenance and existing media references.
- JavaScript configuration is exposed as `window.MADA_MAP_CONFIG`.
- GeoJSON contains 68 geographic features across three source layers.
- City descriptions, global panels and extracted images are based on source workbook content.
- Candidate associations between locations, city records and photos require validation.
- The Excel VBA macros are not executed; thematic modes are a web adaptation of the source workbook's visibility logic.
- Leaflet and OpenStreetMap tiles are loaded externally and require network access.
