# Ember & Wick: home-scent 3D product hero (recreation prompt)

Give me the superdetailed exact prompt to recreate this page exactly as it is, including the correct asset URL, all elements, animations, and fonts.

Build a single-file, full-screen e-commerce hero for a fictional home-fragrance brand called **Ember & Wick**. It is one real-time three.js scene with two camera states:

1. **The line-up.** Six cream ceramic, wax and tin products stand in a row on a butter-cream studio floor, with a big matte sphere behind them and small balls on the floor. Hovering a product puts a black "+" hotspot on it and re-types the product name in the bottom bar.
2. **The edit.** Clicking a product dissolves the shot into a second scene. The products float high and right, tilted in 3D, then sink and straighten onto the floor on the right while an editorial text block reveals on the left. You can scroll sideways through the whole collection there. Scrolling back pans the camera to the line-up.

A working "Add to basket" flies a snapshot of the product into a nav basket counter.

Everything is one page: no page scroll (html and body overflow hidden), no sections below.

---

## 1. Assets (exact URLs)

All six product models are compressed GLB files (meshopt geometry, WebP textures, about 0.5 MB each), generated with Higgsfield (GPT Image 2.5 product shot, then Hunyuan3D v3 image-to-3D with PBR). They are served from a public GitHub repo through jsDelivr, pinned to tag v1. CORS is open.

| Key | Product | URL |
|---|---|---|
| vanilla | short wide glazed ceramic jar, flat lid | https://cdn.jsdelivr.net/gh/MahumSamar/ember-wick-models@v1/vanilla.glb |
| fig | tall glazed ceramic jar, flat lid | https://cdn.jsdelivr.net/gh/MahumSamar/ember-wick-models@v1/fig.glb |
| reed | glazed ceramic diffuser bottle, rounded shoulders, short neck with lip (no reeds in the model) | https://cdn.jsdelivr.net/gh/MahumSamar/ember-wick-models@v1/reed.glb |
| pillar | ivory wax pillar candle with a short wick | not loaded: the pillar is built in code (section 6) |
| votive | small brushed silver candle tin with a fitted lid | https://cdn.jsdelivr.net/gh/MahumSamar/ember-wick-models@v1/votive.glb |
| tea | glazed ceramic apothecary jar, domed lid with a ball knob | https://cdn.jsdelivr.net/gh/MahumSamar/ember-wick-models@v1/tea.glb |

The models have no labels. Labels, reeds, the big sphere and the floor balls are built in code (section 6).

Libraries come from jsDelivr through an import map: three@0.160.0 (`https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js`) and its addons folder (`https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/`). Use RoomEnvironment, GLTFLoader with MeshoptDecoder (`libs/meshopt_decoder.module.js`) and mergeVertices from BufferGeometryUtils.

No images or videos are used.

---

## 2. Fonts

| Family | Use | Weights | Source |
|---|---|---|---|
| Lora (variable) | logo, prices, product names, scene-2 headline, label wordmark | 400–700 | Google Fonts Lora, latin subset. In the standalone file it is embedded as a base64 WOFF2 `@font-face` (font-weight 400 700, font-display swap) |
| Geist (variable) | nav, buttons, eyebrow, body copy, label small caps | 100–900 | Google Fonts Geist, latin subset, embedded the same way (font-weight 100 900) |

Before building any label textures, the script awaits `document.fonts.load` for Lora 400, Lora 500, Geist 400 and Geist 500, because the canvas labels must draw with the real fonts.

---

## 3. Head, colours and tokens

- Title: "Ember & Wick — Home scents". Viewport width=device-width, initial-scale 1. An empty inline favicon (`data:,`) stops a 404.
- Root tokens: ink `#3B3122` (all text), button brown `#3B2C15` (Add to basket), `--u` (UI unit) and `--fu` (frame unit), both in px and set from script.
- Body background `#E6D5AF`. Text Geist in ink, antialiased.
- **Stage** (fixed, full viewport) is two stacked CSS backgrounds behind a transparent WebGL canvas:
  - A radial gradient 120% × 70% at 50% 38%: transparent up to 55%, then rgba(236,222,190,.55) at 100%.
  - A vertical linear gradient: #E7D5AF 0%, #E3D2AC 34%, #E4D3AE 58%, #E9DAB7 74%, #EDDFBF 100%.

  The 3D floor is a shadow-only plane, so the CSS gradient is the visible floor and backdrop.
- Palette reference: stage butter cream, ceramic models tinted `#FFF4DE`, wax `#CDB78C`, label gold `#EAC566` with label ink `#1C1305`, sphere `#C4AE88`, balls `#C9B693` (matte albedos are kept low so the key light does not clip them to white), reeds `#C9A673`, hotspot `#141210`, scene-2 button `#161412`.

---

## 4. Scaling system

All layout is designed on one **1440 × 900 frame**.

**Desktop/landscape** (not portrait): the frame is fitted with *contain*.
- s = min(vw/1440, vh/900). The frame is centred (frame.x = (vw − 1440s)/2, frame.y = (vh − 900s)/2).
- `--u` = s px (UI chrome) and `--fu` = s px (things placed inside the frame).
- The WebGL camera uses `setViewOffset(frame.w, frame.h, −frame.x, −frame.y, vw, vh)` with aspect 1440/900. The 3D world keeps rendering past the frame, so wide or tall windows simply show more floor and stage, never bars.

**Portrait / small** (vw < 820, or portrait with vw < 1100):
- s = vw / 1230, so the ~1170 px line-up fits the width with margins.
- The frame is placed so product mid-height (frame y 560) sits at 53% of the viewport height.
- `--u` = 1px, `--fu` = s px.

---

## 5. DOM, top to bottom (desktop measurements in u = UI units)

1. `canvas#gl`: the three.js renderer, full screen, `touch-action: pan-y`. Its aria-label is "Ember and Wick home scent collection".
2. `canvas#ghost`: a full-screen 2D canvas, opacity 0, pointer-events none. It is used for the soft-cut dissolve.
3. **Nav** (absolute top, height 74u, padding 0 35u, space-between, font Geist 14u with a 12 px minimum, z 5).
   - Left: a `ul` of four plain links with a 34u gap: "Shop" (returns to the line-up), "Read", "Stores", "Search".
   - Right, with a 34u gap: "Login", then "Basket" followed by the basket dot.
     - The dot is a 9u ink circle (7 px minimum). Once something is in the basket it grows to a 20u circle (18 px minimum) over 0.55 s, cubic-bezier(.2,.8,.2,1), and shows the count in white Geist 500 at 11u (10 px minimum). The count fades in 0.3 s after a 0.15 s delay.
     - A visually hidden aria-live="polite" span announces "<name> added to basket". The Basket link's aria-label updates to "Basket, N item(s)".
   - Links have a 1px underline that grows from the left on hover (scaleX 0 to 1, 0.45 s, cubic-bezier(.2,.7,.1,1)).
4. **Logo** `h1` "Ember & Wick": Lora 500, 54u, line-height 1, at left 35u, top 87u.
5. **Hotspot**: a black `#141210` circle, 42fu (30 px minimum), with a white plus made of two 1.5 px bars 34% wide. It is centred on its point with translate(−50%,−50%). It scales from 0 to 1 with a 0.38 s cubic-bezier(.2,.8,.2,1) transition and has pointer-events none.
6. **Scene-2 copy** `section.edit`: a 1440 × 900 fu box translated to the frame origin. It moves with the 3D world (section 8). It is hidden until scene 2.
   - Block at left 204fu, top 362fu, width 470fu:
     - Eyebrow "Scents for home": Geist 14fu (11 px minimum).
     - Headline "Your quiet evening edit": Lora 400, 31fu, letter-spacing −0.003em, 16fu above.
     - Body in two exact lines, Geist 15fu (11 px minimum), line-height 1.42, 10fu above: "We pair a slow-burning candle with a reed diffuser and votives" / "in warm fig, cedar and vanilla notes for a slow, calm evening." Each line is 62 characters.
     - Button "Shop the Set": 157 × 42fu, 34fu above, background `#161412` (hover `#2e2924`), white Geist 13.5fu label.
   - Every text line sits in its own overflow-hidden mask (padding-bottom .08em) with its glyph span starting at translateY(110%).
7. **Bottom bar** `footer` (left/right 35u, bottom 0, height 102u, z 4).
   - Row at top 8u, height 40u, flex:
     - Price "€42.00": Lora 23.5u, in a 118u-wide mask.
     - "Add to basket" button: 180 × 38u (30 px minimum height), background `#3B2C15` (hover `#22190b`), white Geist 15.6u label (12 px minimum). Its background scales from the bottom edge.
     - Product name pushed right (margin-left auto): Lora 22u, height 1.3em.
   - Every text is inside a mask so it can slide up.
   - **Progress line** at top 73u: a 1px hairline rgba(59,49,34,.42), with a 2px ink segment 117u wide. The segment sits at the left in the line-up and slides to the right end in scene 2 (translateX = track width − segment width).

---

## 6. The 3D scene

**Renderer.** WebGLRenderer, antialias, alpha (transparent over the CSS stage), pixel ratio min(dpr, 2), sRGB output, ACES Filmic tone mapping, exposure 0.92, shadows on with VSMShadowMap. The environment is RoomEnvironment through PMREM (sigma 0.04), environmentIntensity 0.3.

**Camera.** Perspective, FOV 13° (a long lens with little perspective), near 1, far 200, at (0, 3.1, 42) looking at (0, 2.15, 0).

**Lights.**
- Hemisphere 0xfff0d6 / 0x8a6f45, intensity 0.55.
- Key: directional 0xffeed2, intensity 2.25, at (−15, 12, 5): side light from the upper left, so right sides fall into shade and shadows fall softly to the right. It casts shadows: 2048 map, ortho box −16..16 by −8..12, near 1, far 60, radius 18, 24 blur samples, bias −0.0004.
- Rim: directional 0xffe9c4, 0.5, at (10, 6, −6).
- Fill: directional 0xf3e2c4, 0.32, at (12, 3, 14), so shaded sides stay warm beige rather than grey.

**Floor.** A 200 × 120 plane rotated flat at y 0, with ShadowMaterial colour 0x5a4022 at opacity 0.5. It receives shadows only.

**Grounding (depth).**
- Contact shadow under every product: a flat plane at y 0.004 with a radial alpha gradient (opaque to 50%, 0.5 at 60%, 0.16 at 75%, 0 at the edge), colour 0x3b2810, opacity 0.55, unlit, no depth write. It is 3.5r wide by 2.6r deep so it shows either side of the base from this low camera. It follows the product on x/z, and as the product lifts by h it spreads (×1 + 0.6h/r) and fades (opacity × f², f = 1 − h/0.9r).
- Floor-proximity occlusion on every product material (onBeforeCompile): after lighting, outgoingLight × (1 − 0.42 · k · (0.55 + 0.45 · clamp(−normalY·1.5 + 0.4))), where k = 1 − smoothstep(0, min(0.42, 0.16H), worldY). The rounded bases darken where they meet the floor and the effect fades by itself when a product lifts.
- Big sphere and balls: matte plaster with a fine random-grain bump map (512² canvas noise, repeat 5 × 3; sphere bumpScale 0.6, roughness 0.95; balls bumpScale 0.3).

**Calibration.** Every object is placed so it projects onto its box in the approved 1440 × 900 mockup.
- To place an object, raycast the screen point at the bottom-centre of its box onto the floor plane. Its radius = half the box width ÷ pixels-per-unit at that depth. Push its centre back by 0.55 × radius.
- Solve its height by bisection until the projected top edge hits the box top.
- Pixels-per-unit at depth z = 900 / (2 · distance(camera, (0, 1.5, z)) · tan(6.5°)).

Mockup boxes in frame px [left, right, top, bottom], left to right:

| Key | Box |
|---|---|
| vanilla | 193, 361, 553, 700 |
| fig | 374, 563, 438, 698 |
| reed (bottle) | 593, 762, 348, 700 |
| pillar | 771, 909, 373, 697 |
| votive | 914, 1056, 572, 697 |
| tea (to the knob top) | 1074, 1262, 446, 698 |

**Model fitting.** Clone each GLB. Set every mesh's envMapIntensity to 0.95, multiply its colour by #FFF4DE (warm ivory) and cap its roughness at 0.3 for a glazed sheen; cast and receive shadows.
- Centre the model on x/z with its base on y 0.
- Scale it non-uniformly: x and z = 2r / model width, y = H / model height.
- Pillar: not a model. A smooth turned wax cylinder (LatheGeometry, rounded edges 0.03, 96 segments) in a wax MeshPhysicalMaterial (0xCDB78C, roughness 0.55, sheen 0.35, sheenRoughness 0.6, sheenColor 0xfff8ea), with a short dark wick (5% of H). The simplified scan showed faceted stripes.
- Votive tin: envMapIntensity 2.2, base colour ×1.25, roughness 0.35 if there is no roughness map. This gives bright brushed silver.

**Labels.** Each label is an open CylinderGeometry arc wrapped on the product's front: arc angle 2·asin(0.56), 64 segments, MeshStandardMaterial roughness 0.85, envMapIntensity 0.25 (matte print, so the ink stays dark).
- Its radius = the model's largest front-surface radius over the label's height × 1.008. Find it by raycasting from z = +50 toward the axis at 9 heights.
- The label is a canvas texture at 4× resolution:
  - Fill `#EAC566` with ±5 luminance paper noise, and a soft horizontal edge shade (rgba(120,80,10) at 0.16/0.2 on the outer 18%).
  - "Ember & Wick" in Lora 500, centred, about 27% of the label height and fitted to 84% of its width, in `#1C1305`.
  - A short centred rule below it (8% wide).
  - Two small-caps lines in Geist 600 (about 11.5% of the label height) with 1.2% tracking, in `#1C1305`.

| Key | Label line 1 | Line 2 | Label bottom / height (fractions) | Hotspot anchor height |
|---|---|---|---|---|
| vanilla | VANILLA BEAN | SCENTED CANDLE | 0.2 / 0.62 of body (body = 0.72 H) | 0.70 H |
| fig | FIG & CEDAR | SCENTED CANDLE | 0.33 / 0.38 of body (0.86 H) | 0.82 H |
| reed | FIG & CEDAR | REED DIFFUSER | 0.17 H / 0.25 H | 0.66 H |
| pillar | LEMON ZEST | PILLAR CANDLE | 0.47 H / 0.25 H | 0.84 H |
| votive | FIG & CEDAR | VOTIVE | 0.14 / 0.62 of body (0.86 H) | 0.62 H |
| tea | BLACK TEA | SCENTED CANDLE | 0.24 / 0.5 of body (lid starts at the projected y 490 px height × 0.84) | 0.70 H |

The hotspot anchor is on the product's front surface (z = 0.98 r).

**Reeds.** Nine thin cylinders (radius 0.028 to 0.032, colour 0xC9A673, roughness 0.7) fan out from the diffuser neck (y 0.98 H, randomly offset within the neck).
- Their tips hit these frame-pixel points, solved like the heights: (606,122) (630,112) (660,118) (694,113) (720,120) (747,112) (758,128) (640,135) (706,130).
- Each reed extends 0.1 H past the neck, so it sits inside the bottle.

**Sphere and balls.** Each is solved so it rests on the floor (contact at its bottom pixel) with its projected centre and radius matching the mockup:
- Big sphere at (490, 470), radius 172 px, MeshPhysicalMaterial 0xF1E8D6, roughness 0.82, sheen 0.4, sits behind the left products.
- Balls (0xE9DFC8, roughness 0.5, clearcoat 0.2): (140, 668) r 36, (1300, 657) r 51, (1054, 693) r 19.

**Groups.** world → cluster (the six products plus balls 1 and 3) and, outside the cluster, the big sphere and the right ball. The cluster pivots about the products' average base with y 1.2, so the descent scales about the cluster centre.

---

## 7. Line-up interactions (scene 1)

- **Hover** (raycast pick on the products): the hovered product becomes current.
  - The hotspot moves to its anchor. It follows every frame, so it tracks parallax.
  - The cursor becomes a pointer over products and the default arrow elsewhere. The cursor is never hidden.
- **Name swap.** The bar name re-types per character from left to right.
  - Each character is a span in three stacked layers: an invisible sizing layer, the old name and the new name, all right-aligned.
  - Old character i fades from 1 to 0 over 100 ms, starting at i/30 s (30 characters per second).
  - New character i fades from 0 to 1 over 100 ms, starting at i/30 s + 133 ms.
- **Price swap**: a 90 ms fade out, then the text changes on a timer (not onfinish, so hiding the bar can't drop it) and fades back in over 140 ms after a 60 ms delay.
- **Hover lift + spin.** The product under the cursor rises off the floor by 3% of the frame height (about 24 px on an 810 px frame) while its shadow stays on the floor, and turns 16° on its own vertical axis in the direction the cursor entered it (moving right turns its front to the right), so its label slides around the body. One critically damped spring per product drives both, added on top of the pose (lift = 3% × spring/16°): ω = 16/s on the way up (half in about 0.1 s, settled by about 0.37 s), ω = 8.5/s back down once the cursor leaves the product or the canvas (half in about 0.2 s, settled by about 0.7 s). These were measured per frame on the reference. It works the same in the line-up and in scene 2 (on the scene-2 hovered product), but not during transitions or while dragging.
- **Hover parallax.** The camera drifts with the cursor, 1.4% of the frame width per unit of horizontal offset and 1.2% of the frame height vertically, lerped with 1 − e^(−3.2·dt). This is about 0.7% of the width at the edges. Line-up only.
- **Default state**: the fig candle is current ("Fig & Cedar Candle", €42.00).

| Product | Name | Price |
|---|---|---|
| vanilla | Vanilla Bean Candle | €28.00 |
| fig | Fig & Cedar Candle | €42.00 |
| reed | Fig & Cedar Diffuser | €54.00 |
| pillar | Lemon Zest Pillar | €24.00 |
| votive | Fig & Cedar Votive | €16.00 |
| tea | Black Tea Candle | €46.00 |

- **Add to basket** (bar button): flies the current product into the basket (section 10). The label swaps to "Added" (slides up from 115% over 420 ms, cubic-bezier(.16,.84,.24,1)) and returns to "Add to basket" the same way after 1.5 s.
- **Click a product**, scroll down, swipe up, or press ArrowDown/PageDown/Space: go to scene 2. A click first makes the clicked product current.

---

## 8. Transition to scene 2 (soft cut + descent)

**At the click**:
1. The current WebGL frame is rendered and copied into the ghost canvas, which fades from opacity 1 to 0 over 420 ms, cubic-bezier(.4,0,.2,1). This makes a soft dissolve instead of a hard cut.
2. The hotspot scales out.
3. The bar hides softly: every mask span slides to translateY(115%) over 320 ms, cubic-bezier(.5,0,.75,0), and the button background scales Y to 0 over 340 ms.
4. The progress segment moves to the right end. The right ball is hidden.
5. The camera trucks left by 37% of the frame width at the line-up depth, plus the side band (frame.x / s) on wide screens, so the scene still crops at the screen edge.
6. The big sphere is pushed right by a further 46% of the frame width (plus the band), off screen.

**Cut pose** (descent value 0): the whole cluster is small and high.
- Scale 0.5. The products' x positions are spread at 0.78 of rest. The cluster is lifted by 36% of the frame height and shifted left by 10% of the frame width.
- Each product is tilted and offset in 3D (radians, world units):

| Key | rx | ry | rz | dx | dy | dz |
|---|---|---|---|---|---|---|
| vanilla | .28 | −.55 | .32 | −.55 | −.9 | .4 |
| fig | −.18 | .6 | −.22 | −.25 | .25 | 0 |
| reed | .12 | −.4 | .18 | 0 | .5 | −.3 |
| pillar | −.22 | .35 | −.3 | .25 | .15 | .2 |
| votive | .3 | .7 | .25 | .4 | −.2 | .3 |
| tea | −.15 | −.5 | .2 | .5 | .35 | −.2 |

  The left ball rises by 0.4 units.

**Descent.** Two independent curves drive it. Each value goes from 0 to 1, from the cut pose to the landed pose.
- **Y** (lift, tilts and per-product offsets, all multiplied by 1 − Y): 3.4 s, cubic-bezier(.22,.5,.16,1). It starts fast and settles over a long tail.
- **S** (cluster scale 0.5→1, spread 0.78→1, left shift → 0): 1.5 s, cubic-bezier(.25,.55,.2,1).
- The cubic-beziers are solved with Newton iteration on x. Every curve is one smooth curve with no knots. In a per-frame trace the largest frame-to-frame speed change is 0.15 px.

**Text reveal** (starts with the cut):
- The block drifts up from +1.5% of the frame height to 0 over 1.7 s, cubic-bezier(.2,.7,.2,1).
- Each line's glyph span slides from translateY(110%) to 0 over 760 ms, with delays 240 + 95·i ms, easing cubic-bezier(.16,.84,.24,1).
- The button background grows from a 2px hairline (scaleY 2/42) to full height over 480 ms after a 300 ms delay, cubic-bezier(.5,0,.2,1).
- The button label slides up from 120% over 540 ms after a 700 ms delay.

**Landed scene 2.** The products sit full size on the right, cropped by the screen edge, with the small left ball in front of the vanilla jar. The text block is on the left. The cursor is a grab hand.

---

## 9. Scene 2 interactions

- **Sideways scroll through the collection.**
  - A target offset colT in frame px is clamped to 0 … 0.37·1440 − 30 (≈ 503 px), which brings the black tea jar fully into view.
  - The current offset follows with colC += (colT − colC)·(1 − e^(−5.5·dt)), a soft glide.
  - The camera and its look-at target move right by colC / pixels-per-unit. The sphere moves by the same amount, so it stays off screen. The text block moves left by colC·s px with the world.
  - Inputs:
    - Mouse wheel or trackpad, either axis, the dominant axis wins, delta × 0.9; line-mode deltas × 40.
    - Mouse or touch drag on the canvas, −dx / s × 1.15, with pointer capture and the cursor "grabbing".
    - ArrowRight/ArrowLeft move ±180 px.
- **Back to the hero.** A backwards wheel (up or left) when colT ≤ 0.5 and colC < 30 goes straight back to the line-up. Midway along, scrolling back first returns to the start. "Shop the Set", the nav "Shop" link, a swipe down, ArrowUp, PageUp and Escape also go back.
- **Hover a product** in scene 2: it lifts and turns exactly as in the line-up (section 7, Hover lift + spin), the hotspot appears on it and the cursor becomes a pointer. **Click a product** (not a drag): it flies into the basket. Both work from the moment scene 2 opens, while the products are still landing (only the pan back disables them).
- **Wheel gestures.** One gesture (re-armed after 300 ms of quiet) triggers at most one scene change. A gesture that changed scene never also scrubs. A change requested mid-animation is queued (one deep) and runs when the current one ends.

**Pan back to the line-up**: 2.7 s, cubic-bezier(.55,0,.12,1). The ease-in start is soft and the tail is long.
- The camera truck goes from 1 to 0. Any sideways offset eases back to 0 with the same curve.
- The text block slides out past the left edge with the world.
- The sphere re-enters from the right faster than the products, because its extra offset shrinks with the same progress.
- The right ball reappears.
- When the pan ends: the scene-2 copy is hidden and reset. The bar rises (button background scaleY 0→1 over 440 ms; mask spans slide up over 560 ms with delays 70 + 45·i ms, cubic-bezier(.16,.84,.24,1)). The progress segment returns left and the hotspot comes back.

---

## 10. Add-to-basket flight

1. Project the product's 3D bounding box to the screen. For one render, hide every other product, the balls, the big sphere, the floor and the contact shadows, and set the product to face front (its pose rotation without the hover turn). Copy that rectangle off the transparent WebGL canvas into a fixed-position canvas, then restore everything and render again. The snapshot is only that product, label centred, never the sides of its neighbours.
2. Animate it into the centre of the nav basket dot over 1150 ms as one continuous path, sampled into WAAPI keyframes every 25 ms (linear timing per keyframe):
   - x eases with cubic-bezier(.45,0,.2,1).
   - y eases with cubic-bezier(.6,0,.35,1), plus an upward lift of sin(π·min(1, 1.1u)) × min(160 px, 16% of the viewport height) × (1 − u). This bends the path into an arc.
   - Scale goes from 1 to (dot size / largest product side) with cubic-bezier(.35,0,.25,1).
   - Opacity fades out over the last 14%.
3. On arrival:
   - The count increments and the dot grows into the counter circle.
   - The dot bounces: scale 1 → 1.32 (35%) → 0.94 (70%) → 1 over 620 ms, ease-out.
   - The live region announces it.

---

## 11. Load sequence

The page starts with nav items, logo and bar row at opacity 0 (class `pre`). On fonts ready (2.5 s fallback):
- Each nav item, the right group and the logo rise 10 px and fade in over 900 ms, delays 80 + 60·i ms, cubic-bezier(.16,.84,.24,1).
- The canvas fades in over 900 ms, ease-out.
- The bar starts hidden and rises after 420 ms with the showBar timeline.

---

## 12. Tablet and mobile (portrait, or width < 820)

- **Nav**: height 64 px, padding 0 20 px, 13 px text, 18 px gaps, dot 8 px (18 px with a count).
- **Logo**: left 20, top 78, clamp(38px, 10.5vw, 64px).
- **Bar**: left/right 20 px, bottom 18 px plus the safe-area inset. A grid with the name (20 px Lora, left) and price (20 px, right) on the first row and a full-width 46 px "Add to basket" (15 px) below, 14 px row gap. The progress line is 18 px below, segment 30% wide.
- **Scene 2**:
  - The text block moves under the products: left 20 px, top 63.5% of the viewport height, width min(vw − 40, 520).
  - Eyebrow 12 px, headline 26 px, body 14 px, button 157 × 44 px with a 14 px nowrap label.
  - The two body lines are re-wrapped into balanced masked lines. A greedy wrap at the block width is narrowed in 4 px steps while the line count holds, so every line comes out even. Each line keeps its own slide-up mask.
  - The side band is 0, and the sideways scroll and drag work the same.
- **Minimum sizes**: text never below 11 px (12 px on phones) and touch targets at least 30 px.
- **Checked sizes**: 1440×900, 1536×720, 1280×1000, 768×1024 and 390×844.

---

## 13. Reduced motion

With prefers-reduced-motion: reduce:
- All CSS transitions and animations are off.
- Scene changes jump to their end state with no dissolve, descent or pan.
- Text and buttons appear without slides.
- The name swaps instantly.
- The basket count updates without the flight.
- The cursor, hotspot and all inputs keep working.

---

## 14. Acceptance checklist

- The line-up matches the 1440×900 mockup: six products in the boxes above, sphere behind the left jars, three balls, gold labels with crisp "Ember & Wick" text, soft upper-left shadows on the butter floor.
- Hovering lifts the product off the floor and turns it 16° on its axis, re-types the name per character at 30 cps, and the hotspot snaps to each product. The parallax is subtle.
- Click: a 420 ms dissolve, a high tilted cluster, a 3.4 s soft landing on the right, line-by-line text reveal, a hairline-to-button growth. Nothing snaps.
- Scene 2 scrolls sideways (wheel, trackpad, drag, swipe, arrows) to the black tea jar with a soft follow. Scrolling back at the start pans to the hero in 2.7 s, then the bar rises.
- Add to basket (bar button, or a click on a product in scene 2) flies a snapshot of that product into the nav basket, and the counter increments with a bounce.
- No failed requests: the six GLBs load from jsDelivr and both fonts load. The cursor is always visible.