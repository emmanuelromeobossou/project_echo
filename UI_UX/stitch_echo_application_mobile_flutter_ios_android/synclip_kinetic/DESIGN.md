# Design System Strategy: The Fluid Archive

### 1. Overview & Creative North Star
The design system is built upon the Creative North Star of **"The Digital Curator."** In an era of chaotic information density, this system treats clipboard data not as a messy "history," but as a curated gallery of thoughts. Inspired by the precision of Linear and the spatial modularity of Notion, we move away from the "list-of-boxes" mentality. 

Instead, we embrace **Soft Minimalism**—a philosophy where the interface recedes to let the content breathe. We break the rigid, generic grid through **intentional asymmetry** (e.g., staggered card heights) and **tonal depth**, ensuring the app feels like a high-end tool rather than a utility widget.

---

### 2. Colors & Surface Philosophy
The palette is rooted in deep, authoritative blues to instill trust, contrasted with high-energy electric accents to signify speed and synchronization.

- **Primary (`#02044b`):** The anchor. Used for high-level branding and primary navigation backgrounds.
- **Secondary/Accent (`#2a4dd7`):** The "Pulse." Used for active states and critical synchronization indicators.
- **The "No-Line" Rule:** Standard 1px borders are strictly prohibited for layout sectioning. Boundaries must be defined through background shifts (e.g., a `surface-container-low` section sitting on a `surface` background).
- **Surface Hierarchy & Nesting:** We utilize a "Sheet" metaphor. 
    - Base Layer: `surface` (#f8f9fd)
    - Content Containers: `surface-container-lowest` (#ffffff) for high-focus cards.
    - Subtle Grouping: `surface-container` (#edeef2) for background grouping.
- **The Glass & Gradient Rule:** Floating elements (like the Bottom Navigation) must use Glassmorphism. Apply `surface-container-lowest` at 80% opacity with a 20px backdrop blur. Main CTAs should feature a subtle linear gradient from `primary` (#02044b) to `primary-container` (#1a1f5e) to add "soul" and depth.

---

### 3. Typography: Editorial Utility
We utilize **Inter** for its mathematical precision and neutral character, allowing the content to take center stage.

- **Display & Headlines:** Use `display-md` (2.75rem) for empty states or "Welcome" moments to create a bold, editorial feel. 
- **The Power of Labels:** `label-md` (0.75rem) should be used aggressively for metadata (timestamps, source apps) using the `on-surface-variant` token. 
- **Hierarchy through Weight:** Pair `title-md` (Medium weight) for card titles with `body-md` (Regular weight) for content. The contrast in weight—not just size—is what establishes the "Linear-esque" professional hierarchy.

---

### 4. Elevation & Depth
We eschew traditional drop shadows in favor of **Tonal Layering** and **Ambient Light.**

- **The Layering Principle:** To "lift" a clipboard item, place a `surface-container-lowest` card on a `surface-container-low` background. This creates a soft, natural distinction.
- **Ambient Shadows:** For floating action buttons or modal overlays, use a multi-layered shadow:
    - `0px 4px 20px rgba(2, 4, 75, 0.06)` (a tinted shadow using the `primary` color rather than black).
- **The "Ghost Border" Fallback:** If a container requires further definition (e.g., in Dark Mode), use a 1px stroke of `outline-variant` at **15% opacity**. Never use a 100% opaque border.
- **Glassmorphism:** Use for persistent UI elements (Bottom Nav). It ensures the user never loses the "context" of their clipboard list scrolling beneath the navigation.

---

### 5. Primitive & Bespoke Components

#### **The Clipboard Card**
- **Structure:** No dividers. Use 16px padding (`xl` roundedness).
- **Styling:** `surface-container-lowest` background. 
- **Interaction:** On press, scale the card to 98% (haptic-ready) and transition background to `surface-container-high`.

#### **Buttons (The Signature CTA)**
- **Primary:** Gradient fill (`primary` to `primary-container`), `full` roundedness, white text.
- **Secondary:** Transparent background, `ghost border` (outline-variant @ 20%), `on-surface` text.
- **Tertiary:** No background or border. `secondary` (#2a4dd7) text for high-visibility actions.

#### **Sleek Bottom Navigation**
- **Design:** Floating "Island" design. Not edge-to-edge. 
- **Material:** Glassmorphic `surface-container-lowest` (80% opacity + blur).
- **Active State:** A subtle `secondary-fixed` dot below the icon, rather than a heavy background highlight.

#### **Status Indicators (Sync States)**
- **Active Sync:** A 4px pulse glow using `secondary` (#2a4dd7).
- **Offline:** Desaturated `outline` token.
- **Error:** `error` (#ba1a1a) text with a `error-container` soft background glow.

---

### 6. Do’s and Don’ts

#### **Do:**
- **Use White Space as a Tool:** Use the `1.5rem` spacing as your default gutter between cards to allow the "Editorial" feel to emerge.
- **Nesting Surfaces:** Use `surface-container-highest` for small UI elements *inside* a `surface-container-lowest` card (e.g., a "Copy" button inside a card).
- **Subtle Haptics:** Ensure every button press is accompanied by a visual "shrink" or "glow" to mimic physical feedback.

#### **Don’t:**
- **No Dividers:** Never use a horizontal line to separate clipboard items. Use `12px` of vertical space instead.
- **No Pure Black:** Even in Dark Mode, the darkest surface should be a deep navy (`primary`). Pure `#000000` kills the premium "Retina" depth.
- **No Sharp Corners:** Avoid the `none` or `sm` roundedness tokens for main UI containers. They feel too industrial. Stick to `xl` (0.75rem) for a friendly, modern touch.