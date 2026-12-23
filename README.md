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

The **Subtract** button (red while active) switches these four tools from adding material to cutting a hole. A hole may lie inside a solid, extend past its edge, or span several solids; it is a separate element that can be moved or deleted in **Edit** mode.

Solids must not overlap. If they do, the overlap is hatched in red, the results show a dash instead of a number, and the status line explains what to do. Parts that do not touch each other, or a section cut in two by a hole, are still computed, but the status line warns that the result assumes a single rigid section.

Placed elements can be repositioned via the **Edit** mode, and solids can also be resized. The canvas supports **zoom**, **pan**, and **fit-to-screen** operations. Drawing works with a mouse, pen or finger: one finger draws, two fingers zoom and pan, and a point load is placed where the finger is lifted. Project state (all sections and applied loads) can be saved to and loaded from a JSON file.

Every change to the sections, forces and external moment can be undone and redone with the two buttons above the canvas or with **Ctrl+Z** / **Ctrl+Y** (or Ctrl+Shift+Z). A drag counts as one step.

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

These three values are listed in the results panel while **Principal Axes** is switched on.

**Extreme Fibre Distances**
- Distances from the centroid to the left, right, top and bottom extreme fibres, shown by the dimension lines on the canvas

### Eccentric Loading Analysis

The user specifies one or more point forces (P) applied at arbitrary locations on the cross-section. While a force is being placed or moved, its coordinates relative to the centroid G are shown next to the cursor, and every force in the results panel lists them as well (in the canvas axes: x positive to the left, y positive downwards, like x<sub>t</sub> and y<sub>t</sub>). By default a force snaps to the grid intersections; with **Snap loads to grid** switched off (left panel) it can be placed or moved freely (rounded to 0.1 mm). Holding Shift while moving a force locks it to a horizontal or vertical move. Each force is eccentric with respect to the centroid, generating both an axial resultant and bending moment components. An additional external central bending moment (M, φ<sub>M</sub>) may also be specified; it is zero in a new model, and clearing the drawing resets it. Like the moment shown in the results panel, it is a **right-hand-rule vector** in the canvas axes (x to the left, y downwards; φ<sub>M</sub> is measured from x towards y), the same convention as the Bending application: the same M and φ<sub>M</sub> load the same face in both. For example, φ<sub>M</sub> = 0° puts the lower face in tension and the upper face in compression.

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
- x<sub>t</sub>, y<sub>t</sub> — intercepts of the neutral axis with the centroidal x and y axes, signed in the canvas axes (x positive to the left, y positive downwards, as the axis arrows show)
- A dash is shown for φ<sub>M</sub>, φ<sub>n</sub>, x<sub>t</sub> and y<sub>t</sub> when there is no bending moment; ∞ means the neutral axis is parallel to that axis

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
| **Stress Map** | Total normal stress on the section and on the 3D member, including its deformed shape. Compression is blue, tension is red, and zero stress is neutral. The SVG export includes the map and its MPa legend. |
| **Stress Distribution** | Linear normal stress diagram beside the section, with the extreme points T1 (largest stress) and T2 (smallest stress); for a centric load (no bending moment) a uniform diagram without a neutral axis |
| **Force / Moment Vector** | Graphical representation of applied forces and the equivalent moment |
| **Moment Components** | Decomposition of M into M<sub>x</sub> and M<sub>y</sub> |
| **Dimension Lines** | Overall section dimensions and extreme fibre distances from the centroid |
| **Element Boundaries** | Individual primitive outlines |
| **Element Centroids** | Centroid markers for each primitive |
| **Geometric Centroid** | Centroid of the composite section |

The **Stress Map** uses the section's stress extrema in **Automatic** mode. Select **Fixed** and enter a reference stress in MPa to compare load cases on the same symmetric scale. Values beyond the reference take the end colour. The **Color spread** (γ) setting ranges from 0.2 to 5, with 1 giving a linear ramp. The application remembers the scale mode, reference stress and γ.

### 3D Visualisation

An interactive three-dimensional view renders the cross-section extruded along the member axis using **Three.js (WebGL)**:

- Adjustable **bar length**
- **Deformation** shows bending and axial shortening or extension from the calculated stress field. **Magnification** scales this illustration (1× uses the automatic scale). Displacements are illustrative because the model has no elastic modulus input.
- Toggleable **wireframe** and **edge** display
- **Orbit control** — left-drag to rotate, right-drag to zoom
- Preset camera views: isometric, top, front, side
- **Fullscreen** support

### Data Export

- **SVG Export** — The current section drawing can be exported as a scalable vector graphics file, suitable for inclusion in reports and lecture materials.
- **Project Save / Load** — The complete project state (all sections and load data) can be saved to a JSON file and reloaded in a subsequent session.

### Interface Options

- **Three display themes** — Light, Dark, and **Blueprint** (technical-drawing style)
- **Responsive layout** — Adjustable split between the drawing canvas and the 3D panel via a draggable resizer. On narrow screens (below 860 px, e.g. phones) the panels stack: the drawing canvas comes first, followed by the settings and the results; with the 3D view open the canvas and the 3D panel stack as well. The drawing toolbar then runs horizontally above the drawing
- **Accessibility** — Every control has a name for screen readers, and the drawing carries a short text summary of the results (area, N, M, extreme stresses, neutral axis)
- **Remembered language** — The selected language is stored (key `selectedLanguage`, shared by the vetin applications) and restored on the next visit; the theme is remembered as well, and while no theme has been chosen the operating system's light/dark preference is followed
- **App switcher** — A 3×3 grid button beside the logo opens a menu linking to the other vetin applications
- **Startup screen** — On launch, choose between a new model, opening a project file, or one of seven ready-made examples (can be disabled with *Don't show again*)

### Ready-made Examples

Each example illustrates a distinct aspect of eccentric axial loading rather than a variation in dimensions. The card thumbnails are generated from the model geometry itself. The expected results below were verified independently of the application (hand calculation and an equilibrium-based solution) and are checked by the test suite (units: mm, kN, MPa; compression negative).

| Example | Concept | Input | Expected result |
|---|---|---|---|
| **Kern Limit** | Load on the kern boundary (e = h/6): zero stress at one edge | 200 × 300 rectangle, P = −300 kN at 50 mm from the centroid | σ = −10.00 / 0.00 |
| **Biaxial Eccentricity** | Superposition of two bending components; inclined neutral axis; tension at the opposite corner when the load leaves the kern rhombus | 300 × 400 rectangle, P = −600 kN at (50, 50) mm | σ = −13.75 / +3.75 |
| **T-Section** | Eccentricity is measured from the centroid, not from the geometric mid-height | Flange 200 × 40, web 40 × 160, P = −144 kN at mid-height | ȳ = 135.56 mm, σ = −23.81 / −3.44 |
| **L-Section** | With I<sub>xy</sub> ≠ 0 the neutral axis is inclined even for a load eccentric in one direction only | L 150 × 100 × 20, P = −100 kN on the leg axis at centroid height | φ = 23.05°, σ = −54.06 / +22.58 |
| **Column with Corbel** | Resultant of several loads; a load outside the section | 300 × 300 square, −400 kN at the centroid + −100 kN at 300 mm | e = 60 mm, σ = −12.22 / +1.11 |
| **Moment Equivalence** | A central load with a moment equals a load shifted by e = M/N | Ø200 circle, P = −200 kN at the centroid + M = 10 kNm | σ = −19.10 / +6.37 (e = 50 mm) |
| **Notched Bar** | Eccentric tension: loss of section shifts the centroid and doubles the stress | 60 × 20 net section, P = +60 kN at 10 mm from the net centroid | σ = 100.0 / 0.0 |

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
├── icon-512.png            # PWA icon (512 × 512 px)
│
├── screenshots/            # Image shown in this README (not loaded by the app)
│
└── tests/                  # Dependency-free test suite (node tests/run.js)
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
git clone https://github.com/rasimtemur/vetin-eccentricity.git
cd vetin-eccentricity

# Python 3 — built-in HTTP server
python -m http.server 8000

# Node.js — via npx
npx serve .
```

Navigate to `http://localhost:8000` in a web browser to launch the application.

### Running the Tests

The test suite requires only Node.js (no package installation):

```bash
node tests/run.js            # all tests
node tests/run.js notch      # tests whose name contains "notch"
```

Besides the ready-made examples, the suite checks the closed-form section properties against a fine numerical integration of the application's own shape definition (including all half and quarter circle orientations), the extreme stresses of sections with holes against a fine scan of the remaining material, the neutral-axis intercepts against the kern-radius relation, touch drawing, undo and redo, the warning for parts that do not touch, the completeness of the translations, the service worker's cache clean-up (it must delete only this application's old caches), language persistence, the narrow-screen layout rules, and the repository links. The tests that need PolyBool (voids that extend past a solid, span several solids or intersect each other; thin solid overlaps) use the copy in the sibling `bending` project when it is present and are skipped otherwise.

It loads every ready-made example through the same path as opening a project file and compares the results with independently derived values.

### Installation as a Progressive Web App

On browsers supporting the PWA specification (Chromium-based browsers, Firefox, Safari on iOS), the application may be installed to the device home screen or desktop via the browser's **"Install"** or **"Add to Home Screen"** functionality, enabling offline access.

---

## 📖 Usage

0. **Start** — On the startup screen, pick a ready-made example to explore a worked case, open a saved project, or start a new model.
1. **Draw the cross-section** — Select a drawing tool from the toolbar and click-drag on the canvas to add rectangular or circular primitives. Turn on **Subtract** to create openings with the same tools.
2. **Edit elements** — Switch to **Edit** mode to reposition or resize individual elements by dragging their handles.
3. **Read the section properties** — The area (A), centroidal moments of inertia (I<sub>x</sub>, I<sub>y</sub>, I<sub>xy</sub>), principal moments (I<sub>1</sub>, I<sub>2</sub>, φ, with **Principal Axes** on) are updated immediately in the right panel; the extreme fibre distances appear on the canvas dimension lines.
4. **Apply eccentric loads** — Select the **Point Load** tool and click on the section to place one or more point forces P at their application points. Optionally, enter an additional external central moment M and its inclination φ<sub>M</sub>.
5. **Read the load resultants** — The total axial force (N) and the equivalent bending moment components (M<sub>x</sub>, M<sub>y</sub>) at the centroid are displayed in the results panel.
6. **Read the stress results** — The neutral axis orientation (φ<sub>n</sub>) and the extreme stresses (σ<sub>max</sub>, σ<sub>min</sub>) are displayed in the results panel.
7. **Inspect the stress distribution** — Enable the **Stress Distribution** overlay to draw the normal stress diagram beside the cross-section.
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

Every primitive is integrated in **closed form** (rectangles by separable integrals; full, half and quarter circles by polar integrals), so the results are exact: a 10 × 10 mm square gives I<sub>x</sub> = 833.33 mm⁴. (Earlier versions summed 1 mm grid cells, which gave 825 mm⁴ — an error of about 1/h², reaching 10–20 % when an edge fell on a cell centre.) A void is subtracted in closed form when it lies entirely inside one solid and does not intersect another void. Otherwise — a void that extends past the solid, spans several solids, or intersects another void — only the part of the voids that lies inside the solids is removed, by polygon clipping (PolyBool, 720 vertices per full circle). Solids must not overlap; the overlap test uses the exact overlapped area, so even a very thin overlap is detected.

### Principal Moments of Inertia

The principal second moments of area are obtained from the centroidal moments by the transformation:

- I<sub>1,2</sub> = (I<sub>x</sub> + I<sub>y</sub>)/2 ± √[((I<sub>x</sub> − I<sub>y</sub>)/2)² + I<sub>xy</sub>²]

- tan(2φ) = −2 I<sub>xy</sub> / (I<sub>x</sub> − I<sub>y</sub>)

### Equivalent Loading at the Centroid

Each point force Pᵢ applied at coordinates (xᵢ, yᵢ) relative to the centroid is statically equivalent to:

- An axial force contribution: N = ΣPᵢ
- Bending moment contributions: M<sub>x</sub> = Σ Pᵢ · (ȳ − yᵢ),  &ensp; M<sub>y</sub> = Σ Pᵢ · (xᵢ − x̄)

These are the moment components in the sign convention of the stress formula below. An external central moment (M, φ<sub>M</sub>) is a right-hand-rule vector (M cos φ<sub>M</sub>, M sin φ<sub>M</sub>); in that convention it enters reversed: M<sub>x</sub> ← M<sub>x</sub> − M cos φ<sub>M</sub>, M<sub>y</sub> ← M<sub>y</sub> − M sin φ<sub>M</sub>. The results panel and the moment arrow show the opposite vector, −(M<sub>x</sub>, M<sub>y</sub>), i.e. the total moment as a right-hand-rule vector, so the moment shown is exactly the one the stress is computed from. (Earlier versions added the external moment with the other sign: a force and an external moment could cancel in the stress while the panel showed their sum.)

### Normal Stress

For a section subjected to an axial force N and biaxial bending with moment components M<sub>x</sub> and M<sub>y</sub> about the centroidal axes, the normal stress at a point (x, y) — measured from the centroid in the canvas axes, x positive to the left and y positive downwards — is:

σ(x, y) = N/A + (M<sub>x</sub> · I<sub>xy</sub> + M<sub>y</sub> · I<sub>x</sub>) / (I<sub>x</sub> · I<sub>y</sub> − I<sub>xy</sub>²) · x − (M<sub>x</sub> · I<sub>y</sub> + M<sub>y</sub> · I<sub>xy</sub>) / (I<sub>x</sub> · I<sub>y</sub> − I<sub>xy</sub>²) · y

The first term represents the uniform normal stress due to the axial resultant; the second and third terms represent the bending stress. The extreme values are searched on the boundary of the remaining material: corners, arc tangent points, and the points where a hole cuts a solid's edge. A corner removed by a hole is not considered.

### Neutral Axis

The neutral axis is the locus of points where σ = 0. For combined axial and bending loading, its x- and y-intercepts with the centroidal axes are:

x<sub>t</sub> = −N · (I<sub>x</sub> · I<sub>y</sub> − I<sub>xy</sub>²) / (A · (M<sub>x</sub> · I<sub>xy</sub> + M<sub>y</sub> · I<sub>x</sub>))

y<sub>t</sub> = N · (I<sub>x</sub> · I<sub>y</sub> − I<sub>xy</sub>²) / (A · (M<sub>x</sub> · I<sub>y</sub> + M<sub>y</sub> · I<sub>xy</sub>))

When N = 0 (pure bending), the neutral axis passes through the centroid. When there is no bending moment (centric load), the stress is uniform, σ = N/A, and there is no neutral axis.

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
  <a href="https://github.com/rasimtemur/vetin-eccentricity">GitHub</a> ·
  <a href="https://opensource.org/licenses/MIT">MIT License</a> ·
  <a href="https://www.iuc.edu.tr">İstanbul University-Cerrahpaşa</a>
</p>
