<img src="logo.svg" alt="Vetin Logo" height="60"/>

# Vetin | Eccentricity

**A browser-based computational tool for cross-section drawing, section property calculation, and stress analysis under eccentric axial loading, with interactive 3D visualisation.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![PWA Ready](https://img.shields.io/badge/PWA-Ready-brightgreen.svg)](https://web.dev/progressive-web-apps/)
[![Languages](https://img.shields.io/badge/Languages-33-orange.svg)](#-multilingual-support)
[![Live Demo](https://img.shields.io/badge/🌐%20Live%20Demo-www.rasimtemur.com-389fb6.svg)](https://www.rasimtemur.com/vetin/eccentricity/)

> Developed by **Assoc. Prof. Rasim Temür** · İstanbul University-Cerrahpaşa, Department of Civil Engineering  
> Part of the **Vetin** initiative for the digitisation of academic instruction tools.

---

## 📸 Screenshots

<p align="center">
  <b>Main Interface</b><br>
  <img src="screenshots/screenshot-main.png" alt="Main Interface" width="800"/>
</p>

---

## 🌐 Online Access

> **[https://www.rasimtemur.com/vetin/eccentricity/](https://www.rasimtemur.com/vetin/eccentricity/)**

The application is accessible directly through a web browser without requiring any software installation, user registration, or server-side processing. All computations are performed client-side.

---

## 📋 Description

**Vetin Eccentricity** is an open-source, web-based software developed for educational use in mechanics of materials and structural analysis curricula. The application enables interactive construction of arbitrary composite cross-sections from rectangular, circular, half-circular, and quarter-circular primitives — including void regions through boolean subtraction — and computes the complete set of section properties required for eccentric loading analysis.

Given one or more user-specified point forces applied at arbitrary locations on the cross-section, the application determines the resultant axial force, the equivalent bending moment components at the centroid, the neutral axis orientation, and the extreme normal stress values, and renders the full stress distribution over the cross-section. An optional external central bending moment may be superimposed. A synchronised three-dimensional visualisation of the loaded member is provided via WebGL rendering.

The software is intended to support both undergraduate instruction and self-directed learning by providing immediate, interactive visual feedback on cross-section behaviour under eccentric axial loads.

**Key properties of the application:**

- Operates entirely within the client browser; no server-side computation is required
- Functions offline as a **Progressive Web App (PWA)**, compatible with major desktop and mobile platforms
- User interface is localised in **33 languages**
- Supports **composite cross-sections** constructed from multiple primitives with boolean subtraction
- Source code is freely distributed under the **MIT License**

---

## ⚙️ Functional Capabilities

### Cross-Section Drawing

The cross-section is constructed interactively on a grid canvas. Each primitive is placed by clicking and dragging:

| Tool | Description |
|------|-------------|
| **Rectangle** | Add or subtract a rectangular region |
| **Circle** | Add or subtract a full circular region |
| **Half Circle** | Add or subtract a semicircular region |
| **Quarter Circle** | Add or subtract a quarter-circular region |

Placed elements can be repositioned and resized via the **Edit** mode. The canvas supports **zoom**, **pan**, and **fit-to-screen** operations. Project state (all sections and applied loads) can be saved to and loaded from a JSON file.

### Computed Section Properties

Upon modification of the cross-section, the following quantities are computed and updated instantaneously:

**Section Area**
- A — total net cross-sectional area

**Centroidal Moments of Inertia**
- I<sub>x</sub>, I<sub>y</sub> — second moments of area about the centroidal x- and y-axes
- I<sub>xy</sub> — centroidal product of inertia

**Principal Moments of Inertia**
- I<sub>1</sub>, I<sub>2</sub> — principal second moments of area
- φ — inclination of the principal axes with respect to the centroidal axes

**Extreme Fibre Distances**
- e<sub>xL</sub>, e<sub>xR</sub> — distances from the centroid to the left and right extreme fibres along the x-axis
- e<sub>yT</sub>, e<sub>yB</sub> — distances from the centroid to the top and bottom extreme fibres along the y-axis

**Axis Transformation**
- I<sub>x'</sub>, I<sub>y'</sub>, I<sub>x'y'</sub> — moments of inertia on an axis system rotated by an arbitrary angle φ
- Interactive **Mohr's circle** construction for moment-of-inertia transformation

### Eccentric Loading Analysis

The user specifies one or more point forces (P) applied at arbitrary locations on the cross-section. Each force is eccentric with respect to the centroid, generating both an axial resultant and bending moment components. An additional external central bending moment (M, φ<sub>M</sub>) may also be specified.

**Point Force Input**

| Symbol | Quantity | Unit |
|--------|----------|------|
| **P** | Point force magnitude | kN |
| **x, y** | Application coordinates on the section | mm |

**External Central Moment Input (optional)**

| Symbol | Quantity | Unit |
|--------|----------|------|
| **M** | Resultant moment magnitude | kNm |
| **φ<sub>M</sub>** | Inclination of the moment vector | ° |
| **M<sub>x</sub>** | Component about the centroidal x-axis | kNm |
| **M<sub>y</sub>** | Component about the centroidal y-axis | kNm |

M<sub>x</sub> and M<sub>y</sub> are linked to M and φ<sub>M</sub> and update simultaneously. The inclination can be adjusted via a numerical input or a continuous slider.

Upon specification of the loads, the following quantities are computed:

**Equivalent Loading at Centroid**
- N — total axial force (resultant of all point forces)
- M<sub>x</sub>, M<sub>y</sub> — total bending moment components at the centroid

**Neutral Axis**
- φ<sub>n</sub> — inclination of the neutral axis
- x<sub>t</sub>, y<sub>t</sub> — coordinates of the intersection of the neutral axis with the section boundary

**Normal Stress**
- σ<sub>max</sub> — maximum normal (tensile) stress
- σ<sub>min</sub> — minimum normal (compressive) stress

### Graphical Output

The main canvas renders the following overlays simultaneously, each toggleable independently:

| Overlay | Contents |
|---------|----------|
| **Centroidal Axes** | Centroidal x–y axis system |
| **Principal Axes** | Rotated axis system aligned with the principal inertia directions |
| **Neutral Axis** | Line of zero normal stress for the current load state |
| **Stress Distribution** | Colour-mapped normal stress field over the cross-section |
| **Force / Moment Vector** | Graphical representation of applied forces and the equivalent moment |
| **Moment Components** | Decomposition of M into M<sub>x</sub> and M<sub>y</sub> |
| **Dimension Lines** | Overall section dimensions |
| **Element Boundaries** | Individual primitive outlines |
| **Element Centroids** | Centroid markers for each primitive |
| **Geometric Centroid** | Centroid of the composite section |

### 3D Visualisation

An interactive three-dimensional view renders the cross-section extruded along the member axis using **Three.js (WebGL)**:

- Adjustable **bar length**
- Toggleable **wireframe** and **edge** display
- **Orbit control** — left-drag to rotate, right-drag to zoom
- Preset camera views: isometric, top, front, side
- **Fullscreen** support

### Data Export

- **SVG Export** — The current section drawing can be exported as a scalable vector graphics file, suitable for inclusion in reports and lecture materials.
- **Project Save / Load** — The complete project state (all sections and load data) can be saved to a JSON file and reloaded in a subsequent session.

### Interface Options

- **Three display themes** — Light, Dark, and **Blueprint** (technical-drawing style)
- **Responsive layout** — Adjustable split between the drawing canvas and the 3D panel via a draggable resizer

---

## 🌐 Multilingual Support

The user interface is fully localised in **33 languages**. The active language is selectable at runtime and persisted across sessions via `localStorage`:

| Code | Language | Code | Language | Code | Language |
|------|----------|------|----------|------|----------|
| `tr` | 🇹🇷 Turkish | `en` | 🇬🇧 English | `de` | 🇩🇪 German |
| `fr` | 🇫🇷 French | `es` | 🇪🇸 Spanish | `it` | 🇮🇹 Italian |
| `pt` | 🇧🇷 Portuguese | `ru` | 🇷🇺 Russian | `ro` | 🇷🇴 Romanian |
| `bg` | 🇧🇬 Bulgarian | `el` | 🇬🇷 Greek | `sl` | 🇸🇮 Slovenian |
| `sq` | 🇦🇱 Albanian | `hy` | 🇦🇲 Armenian | `ka` | 🇬🇪 Georgian |
| `he` | 🇮🇱 Hebrew | `ar` | 🇸🇦 Arabic | `fa` | 🇮🇷 Persian |
| `ur` | 🇵🇰 Urdu | `hi` | 🇮🇳 Hindi | `bn` | 🇧🇩 Bengali |
| `ne` | 🇳🇵 Nepali | `dz` | 🇧🇹 Dzongkha | `my` | 🇲🇲 Burmese |
| `th` | 🇹🇭 Thai | `id` | 🇮🇩 Indonesian | `tl` | 🇵🇭 Filipino |
| `cn` | 🇨🇳 Chinese | `ja` | 🇯🇵 Japanese | `ko` | 🇰🇷 Korean |
| `uz` | 🇺🇿 Uzbek | `tg` | 🇹🇯 Tajik | `ky` | 🇰🇬 Kyrgyz |

---

## 🛠️ Technical Implementation

The application is implemented using standard web technologies without dependency on a JavaScript framework:

| Technology | Role |
|-----------|------|
| **HTML5 / CSS3 / JavaScript (ES6+)** | Core application architecture |
| **HTML5 Canvas API** | Section drawing and stress visualisation |
| **Three.js (WebGL)** | Interactive 3D member visualisation |
| **PolyBool.js** | Boolean operations for composite section geometry |
| **SVG (Scalable Vector Graphics)** | Vector export of section drawings |
| **Service Worker API** | Offline caching and PWA functionality |
| **Web App Manifest** | Home screen installation support |
| **localStorage API** | Persistence of user preferences (language, theme) |

---

## 📁 Project Structure

```
eccentricity/
├── index.html              # Application entry point and HTML shell
├── manifest.json           # PWA manifest descriptor
├── sw.js                   # Service Worker (offline caching)
│
├── script.js               # Core computations, canvas drawing, UI logic
├── script3d.js             # Three.js 3D visualisation module
├── poly_utils.js           # Polygon boolean operation utilities
│
├── translations.js         # Localisation string repository (33 languages)
│
├── style.css               # Base styles, themes (light / dark / blueprint)
│
├── logo.svg                # Application logotype
├── icon.svg                # Source vector icon
├── IUC.svg                 # İstanbul University-Cerrahpaşa logo
├── icon-192.png            # PWA icon (192 × 192 px)
└── icon-512.png            # PWA icon (512 × 512 px)
```

---

## 🚀 Deployment and Local Execution

### Online Access (Recommended)

The application is hosted and publicly accessible at:  
**[https://www.rasimtemur.com/vetin/eccentricity/](https://www.rasimtemur.com/vetin/eccentricity/)**

### Local Execution

As the application comprises static files only, it may be served locally using any HTTP server:

```bash
# Clone the repository
git clone https://github.com/rasimtemur/vetin-momentofinertia.git
cd vetin-momentofinertia

# Python 3 — built-in HTTP server
python -m http.server 8000

# Node.js — via npx
npx serve .
```

Navigate to `http://localhost:8000` in a web browser to launch the application.

### Installation as a Progressive Web App

On browsers supporting the PWA specification (Chromium-based browsers, Firefox, Safari on iOS), the application may be installed to the device home screen or desktop via the browser's **"Install"** or **"Add to Home Screen"** functionality, enabling offline access.

---

## 📖 Usage

1. **Draw the cross-section** — Select a drawing tool from the toolbar and click-drag on the canvas to add rectangular or circular primitives. Use the subtract variants to create openings.
2. **Edit elements** — Switch to **Edit** mode to reposition or resize individual elements by dragging their handles.
3. **Read the section properties** — The area (A), centroidal moments of inertia (I<sub>x</sub>, I<sub>y</sub>, I<sub>xy</sub>), principal moments (I<sub>1</sub>, I<sub>2</sub>, φ), and extreme fibre distances (e<sub>xL</sub>, e<sub>xR</sub>, e<sub>yT</sub>, e<sub>yB</sub>) are updated immediately in the right panel.
4. **Apply eccentric loads** — Select the **Point Load** tool and click on the section to place one or more point forces P at their application points. Optionally, enter an additional external central moment M and its inclination φ<sub>M</sub>.
5. **Read the load resultants** — The total axial force (N) and the equivalent bending moment components (M<sub>x</sub>, M<sub>y</sub>) at the centroid are displayed in the results panel.
6. **Read the stress results** — The neutral axis orientation (φ<sub>n</sub>) and the extreme stresses (σ<sub>max</sub>, σ<sub>min</sub>) are displayed in the results panel.
7. **Inspect the stress distribution** — Enable the **Stress Distribution** overlay to visualise the colour-mapped normal stress field over the cross-section.
8. **Activate the 3D view** — Toggle **3D View** to open the three-dimensional WebGL panel and inspect the member geometry and stress state.
9. **Export** — Save the section drawing as an SVG file, or save the complete project to a JSON file for later use.

---

## 📐 Computational Methodology

### Section Properties

The centroid and second moments of area of the composite section are computed by summation over all primitives, applying the **parallel axis theorem** for each element:

- **Centroid coordinates**

  x̄ = Σ(Aᵢ · x̄ᵢ) / ΣAᵢ,  &ensp; ȳ = Σ(Aᵢ · ȳᵢ) / ΣAᵢ

- **Centroidal second moments of area**

  I<sub>x</sub> = Σ(I<sub>xc,i</sub> + Aᵢ · dᵧ,ᵢ²),  &ensp; I<sub>y</sub> = Σ(I<sub>yc,i</sub> + Aᵢ · dₓ,ᵢ²),  &ensp; I<sub>xy</sub> = Σ(I<sub>xyc,i</sub> + Aᵢ · dₓ,ᵢ · dᵧ,ᵢ)

  where dₓ,ᵢ and dᵧ,ᵢ are the distances from the composite centroid to the centroid of element i. Subtracted regions contribute with a negative area.

### Principal Moments of Inertia

The principal second moments of area are obtained from the centroidal moments by the transformation:

- I<sub>1,2</sub> = (I<sub>x</sub> + I<sub>y</sub>)/2 ± √[((I<sub>x</sub> − I<sub>y</sub>)/2)² + I<sub>xy</sub>²]

- tan(2φ) = −2 I<sub>xy</sub> / (I<sub>x</sub> − I<sub>y</sub>)

### Equivalent Loading at the Centroid

Each point force Pᵢ applied at coordinates (xᵢ, yᵢ) relative to the centroid is statically equivalent to:

- An axial force contribution: N = ΣPᵢ
- Bending moment contributions: M<sub>x</sub> = Σ Pᵢ · (ȳ − yᵢ),  &ensp; M<sub>y</sub> = Σ Pᵢ · (xᵢ − x̄)

Any externally specified central moment components are added directly to M<sub>x</sub> and M<sub>y</sub>.

### Normal Stress

For a section subjected to an axial force N and biaxial bending with moment components M<sub>x</sub> and M<sub>y</sub> about the centroidal axes, the normal stress at a point (x, y) is:

σ(x, y) = N/A + (M<sub>x</sub> · I<sub>y</sub> + M<sub>y</sub> · I<sub>xy</sub>) / (I<sub>x</sub> · I<sub>y</sub> − I<sub>xy</sub>²) · y − (M<sub>y</sub> · I<sub>x</sub> + M<sub>x</sub> · I<sub>xy</sub>) / (I<sub>x</sub> · I<sub>y</sub> − I<sub>xy</sub>²) · x

The first term represents the uniform normal stress due to the axial resultant; the second and third terms represent the bending stress.

### Neutral Axis

The neutral axis is the locus of points where σ = 0. For combined axial and bending loading, its x- and y-intercepts with the centroidal axes are:

x<sub>t</sub> = N · (I<sub>x</sub> · I<sub>y</sub> − I<sub>xy</sub>²) / (A · (M<sub>x</sub> · I<sub>xy</sub> + M<sub>y</sub> · I<sub>x</sub>))

y<sub>t</sub> = N · (I<sub>x</sub> · I<sub>y</sub> − I<sub>xy</sub>²) / (A · (M<sub>x</sub> · I<sub>y</sub> + M<sub>y</sub> · I<sub>xy</sub>))

When N = 0 (pure bending), the neutral axis passes through the centroid.

---

## 📜 License

This software is distributed under the **MIT License**.  
Full license terms are available in the [LICENSE](LICENSE) file.

---

## 👤 Developer

**Assoc. Prof. Rasim Temür**  
Department of Civil Engineering  
İstanbul University-Cerrahpaşa  
🌐 [rasimtemur.com](https://www.rasimtemur.com)

---

## 🔗 Vetin Project

Vetin is a collection of open-source, browser-based computational tools developed for use in civil and structural engineering education. Additional tools within the Vetin ecosystem are accessible at **[rasimtemur.com/vetin](https://www.rasimtemur.com/vetin)**.

---

<p align="center">
  <i>Developed in support of engineering education.</i><br>
  <a href="https://github.com/rasimtemur/vetin-momentofinertia">GitHub</a> ·
  <a href="https://opensource.org/licenses/MIT">MIT License</a> ·
  <a href="https://www.iuc.edu.tr">İstanbul University-Cerrahpaşa</a>
</p>
