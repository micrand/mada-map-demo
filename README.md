# mada-map-demo

**Interactive Geographic Information System for Madagascar**

[![Version](https://img.shields.io/badge/version-0.0.1-blue.svg)](https://github.com/micrand/mada-map-demo/releases/tag/v0.0.1)
[![Laravel](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)](https://laravel.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-Interactive%20Maps-199900?logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![GeoJSON](https://img.shields.io/badge/Data-GeoJSON-4B8BBE)](https://geojson.org/)

**mada-map-demo** is a web-based interactive mapping application designed to visualize geographic intervention centers across Madagascar.

Version **0.0.1** introduces the initial Laravel 13 implementation, transforming an Excel-based interactive map originally developed for the PAAEP project into a browser-based mapping application.

Built with Laravel, JavaScript and Leaflet, the application provides geographic visualization, city information panels, image galleries and thematic display modes.

---

## Table of Contents

- [Overview](#overview)
- [Version 001](#version-001)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Data Overview](#data-overview)
- [Installation](#installation)
- [Configuration](#configuration)
- [Available Routes](#available-routes)
- [How It Works](#how-it-works)
- [Data and Validation](#data-and-validation)
- [Development](#development)
- [Roadmap](#roadmap)
- [License](#license)
- [Author](#author)

---

## Overview

The main objective of mada-map-demo is to provide an interactive and lightweight geographic interface for exploring intervention locations across Madagascar.

Originally based on an interactive Excel workbook, the application replaces Excel/VBA-based interactions with a modern web architecture that is easier to deploy, maintain and integrate into existing information systems.

### Project Objectives

- Digitalize an existing Excel-based interactive map.
- Display geographic intervention centers on an interactive map.
- Provide access to city-specific information and associated media.
- Reproduce the thematic display logic of the original workbook.
- Build a reusable Laravel mapping module.
- Avoid unnecessary database dependencies and CRUD operations.

---

## Version 0.0.1

<badge color="success">Initial release</badge>

The first version establishes the application's core architecture and initial geographic visualization capabilities.

### Initial Scope

- Laravel 13 application structure.
- Leaflet-based interactive map.
- 68 geographic locations.
- 11 city information records.
- 39 extracted media assets.
- ENS1, ENS2 and ENS3 thematic display modes.
- Static GeoJSON and JSON data resources.
- No additional database schema or CRUD interface.

**Release status:** Initial development version. Functional and data validation are still required before production use.

---

## Key Features

### 1. Interactive Geographic Map

- Geographic visualization using Leaflet.
- Display of 68 geographic locations.
- Interactive markers.
- Restricted map navigation and zoom.
- Location search and center listing.

### 2. City Information

- Dedicated information panels for 11 cities.
- Display of descriptive information.
- Associated image galleries.
- Interactive access to available city details.

### 3. Thematic Visualization Modes

The application provides three thematic display modes:

| Mode | Description |
|---|---|
| ENS1 | First thematic visualization mode |
| ENS2 | Second thematic visualization mode |
| ENS3 | Third thematic visualization mode |

These modes provide a web-based adaptation of the original Excel visibility logic.

### 4. Lightweight Architecture

- No additional database required.
- No CRUD interface.
- Static geographic data in GeoJSON format.
- JSON files for descriptive information.
- Static media assets.
- Laravel-based routing and rendering.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| PHP | Backend language |
| Laravel 13 | Application framework |
| Blade | Server-side templating |
| JavaScript | Client-side interactions |
| Leaflet | Interactive mapping |
| GeoJSON | Geographic data format |
| JSON | Structured information storage |
| CSS | Interface styling |
| OpenStreetMap | Map tile provider |

---

## Project Architecture

The application follows a lightweight Laravel architecture.

```text
mada-map-demo/
│
├── app/
│   └── Http/
│       └── Controllers/
│           └── MadaMapController.php
│
├── routes/
│   ├── web.php
│   └── mada-map.php
│
├── resources/
│   └── views/
│       └── mada-map/
│           └── map.blade.php
│
├── public/
│   └── mada-map/
│       ├── css/
│       │   └── map.css
│       ├── js/
│       │   └── map.js
│       ├── data/
│       │   ├── centres.geojson
│       │   ├── city-details.json
│       │   └── global-panels.json
│       └── media/
│
├── docs/
│   ├── image-inventory.json
│   ├── shape-text-inventory.json
│   ├── referentiel-manifest-v1.json
│   └── IMPLEMENTATION-NOTES.md
│
├── README.md
└── composer.json
```

### Architecture Principles

- Separation between application logic, presentation and static data.
- Geographic data managed independently from Laravel controllers.
- No dedicated database schema for map content.
- Static resources served through the Laravel public directory.
- Reusable structure for future integration into other applications.

---

## Data Overview

The initial geographic reference contains 68 entities distributed across three geographic datasets.

| Dataset | Number of entities |
|---|---:|
| Villes secondaires | 9 |
| Autres centres JIRAMA | 40 |
| Centres JIRAMA Côte Est | 19 |
| **Total** | **68** |

Additional resources include:

- 11 city information records.
- 39 extracted media assets.
- 6 global descriptive panels.
- Geographic data stored in GeoJSON.
- Structured descriptive information stored in JSON.

**Important:** The extracted geographic and descriptive resources form the initial reference dataset. Some associations between geographic locations, city information and images still require functional and visual validation.

---

## Installation

### Requirements

- PHP 8.3 or higher, compatible with Laravel 13 requirements.
- Composer.
- Laravel 13.
- Node.js (for frontend development, if needed).
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/micrand/mada-map-demo.git

cd mada-map-demo
```

### 2. Install PHP dependencies

```bash
composer install
```

### 3. Configure the environment

```bash
cp .env.example .env

php artisan key:generate
```

Configure your environment variables in `.env` if necessary.

### 4. Register the map route

Make sure the following line is present in `routes/web.php`:

```php
require base_path('routes/mada-map.php');
```

### 5. Start the development server

```bash
php artisan serve
```

Open the following URL:

```text
http://localhost:8000/map
```

---

## Available Routes

| Method | URI | Description |
|---|---|---|
| GET | `/map` | Display the interactive geographic map |

The route is defined in:

```text
routes/mada-map.php
```

To inspect registered routes:

```bash
php artisan route:list
```

---

## How It Works

### Geographic Data

Geographic locations are loaded from:

```text
public/mada-map/data/centres.geojson
```

The GeoJSON file contains the geographic features used to display intervention centers on the map.

### City Information

City information is loaded from:

```text
public/mada-map/data/city-details.json
```

### Global Information Panels

Additional thematic information is stored in:

```text
public/mada-map/data/global-panels.json
```

### Media Resources

Extracted images and other media resources are stored in:

```text
public/mada-map/media/
```

### Frontend Interaction

The main JavaScript implementation is located in:

```text
public/mada-map/js/map.js
```

It manages:

- Map initialization.
- Geographic marker rendering.
- Search and location selection.
- City information panels.
- Thematic visualization modes.
- User interactions.

---

## Data and Validation

The initial dataset originates from the geographic shapefiles and Excel workbook provided for the PAAEP project.

The migration process includes:

1. Extraction of geographic features from shapefiles.
2. Conversion of geographic data into GeoJSON.
3. Extraction of descriptive information from the Excel workbook.
4. Extraction and organization of image resources.
5. Integration of data into the Laravel application.
6. Validation of geographic and descriptive associations.

The original Excel/VBA implementation is used as a functional reference. The web application does not execute Excel macros.

---

## Development

### Check Laravel routes

```bash
php artisan route:list
```

### Clear Laravel caches

```bash
php artisan optimize:clear
```

### Check PHP syntax

```bash
php -l app/Http/Controllers/MadaMapController.php
```

### Check JavaScript syntax

```bash
node --check public/mada-map/js/map.js
```

---

## Roadmap

- [ ] Validate all geographic markers against the original map.
- [ ] Validate city-to-center associations.
- [ ] Validate image-to-city associations.
- [ ] Refine ENS1, ENS2 and ENS3 visualization behavior.
- [ ] Improve responsive layout for mobile and tablet devices.
- [ ] Improve accessibility and keyboard navigation.
- [ ] Optimize geographic data and media loading.
- [ ] Add automated functional tests.
- [ ] Prepare a production deployment configuration.

---

## External Dependencies

The current implementation uses external services for map visualization:

- [Leaflet](https://leafletjs.com/) — Interactive map library.
- [OpenStreetMap](https://www.openstreetmap.org/) — Map data and tiles.

An active internet connection is required to load externally hosted map assets and tiles when using the CDN-based configuration.

For production deployment, ensure that the selected tile provider's usage policy and attribution requirements are respected.

---

## License

No open-source license has been specified yet.

The geographic data, descriptive content and media assets are derived from project materials. Their redistribution and reuse remain subject to the applicable ownership and authorization conditions.

---

## Author

**Mickael Randriamihaja**

Software Developer · Technical Project Manager · Software Engineering

GitHub: [@micrand](https://github.com/micrand)

---

*mada-map-demo — Interactive geographic visualization for Madagascar.*

**Current Version:** `v0.0.1`