# Design System Document: The Phantom Utility

## 1. Overview & Creative North Star
**Creative North Star: "The Digital Ether"**

This design system is built on the philosophy of "Presence through Absence." For a universal clipboard sync app, the UI should not feel like a destination, but rather a seamless extension of the operating system’s consciousness. We reject the "boxed-in" web app aesthetic in favor of **The Digital Ether**—a layout that feels like it is composed of light and mist rather than pixels and borders.

By leveraging intentional asymmetry, varying levels of translucency (vibrancy), and a "depth-first" hierarchy, we move away from standard utility tools toward a premium, editorial experience. The goal is a system that feels invisible when idle but authoritative and sophisticated when summoned.

---

## 2. Colors & Surface Philosophy
The palette is rooted in deep, nocturnal tones, punctuated by high-energy accents that signify data synchronization and "live" states.

### The "No-Line" Rule
**Borders are a failure of hierarchy.** In this system, 1px solid borders are strictly prohibited for defining sections. Boundaries must be articulated through **Tonal Shifts** (e.g., placing a `surface-container-high` element atop a `surface` background) or subtle shifts in backdrop-blur intensity.

### Surface Hierarchy & Nesting
We treat the UI as a series of nested physical layers. 
- **Base Layer:** `surface` (#131315) - The foundation.
- **Structural Layers:** Use `surface-container-low` to `surface-container-highest` to create "wells" and "plateaus" of information.
- **The Glass & Gradient Rule:** Floating panels (like the main clipboard pop-over) must use Glassmorphism. Apply a 70% opacity to `surface-container` and pair it with a `20px` to `40px` backdrop-blur. 
- **Signature Textures:** For primary actions, use a linear gradient: `primary` (#b9c3ff) to `inverse-primary` (#2d50d9) at 135 degrees. This provides a "metallic" sheen that flat colors cannot replicate.

---

### 3. Typography
We utilize **Inter** not as a generic sans-serif, but as a high-precision instrument. The hierarchy is designed to feel native to macOS/Windows but with an editorial "edge."

*   **Display & Headlines:** Used sparingly for onboarding or empty states. High-contrast sizing (e.g., `display-md` next to `label-md`) creates a sophisticated, modern rhythm.
*   **Titles:** `title-sm` (1rem) is our workhorse for list headers. It should feel bold and "pinned."
*   **Body:** `body-md` (0.875rem) provides the compact utility feel required for clipboard history.
*   **Labels:** `label-sm` (0.6875rem) is used for metadata (timestamps, file sizes). By reducing the size and increasing the letter-spacing (tracked out +2%), we achieve a "technical" aesthetic.

---

## 4. Elevation & Depth

### The Layering Principle
Depth is achieved through **Tonal Layering**. 
- **The "Nesting" Effect:** A clipboard item (List Item) should sit on `surface-container-low`. When hovered, it transitions to `surface-container-high`. No shadows, no borders—just a "lift" in luminance.

### Ambient Shadows
When a floating panel (e.g., a command bar) is required:
- **Shadow:** Use `0px 20px 50px rgba(0, 0, 0, 0.4)`. 
- **The Color Tint:** Shadows must be tinted with the `on-surface` color at 4% opacity to ensure they look like soft, ambient light occlusion rather than "gray smudge."

### The "Ghost Border" Fallback
If a border is required for extreme accessibility cases, use a **Ghost Border**: `outline-variant` at 15% opacity. It should be felt, not seen.

---

## 5. Components

### Floating Panels (The Command Center)
The flagship component. Use `xl` (1.5rem) rounded corners. The background must be a semi-transparent `surface-container` with a high-density backdrop blur. This allows the user's wallpaper to "vibrate" through the app.

### List Items (The Clipboard Feed)
*   **Forbid Dividers:** Do not use lines between list items. Use `8px` of vertical spacing (`surface-container-lowest`) to separate entries.
*   **Type Icons:** Icons (Text, Image, Link, Code) should be housed in a `sm` rounded box using `secondary-container` with `on-secondary-container` icon color.
*   **States:** Hovering a list item should trigger a subtle scale-up (1.01x) and a background shift to `surface-bright`.

### Sidebar Navigation
*   **Asymmetric Layout:** Use a narrow, "rail" style sidebar. 
*   **Active State:** The active item should not have a background box. Instead, use a high-contrast `primary` vertical bar (2px wide, 16px tall) to the left of the icon, and shift the icon color to `primary`.

### Input Fields
*   **The "Inset" Look:** Use `surface-container-lowest` for the field background to make it feel recessed into the interface. 
*   **Focus State:** Instead of a border, use a subtle `primary` outer glow (4px spread, 10% opacity) and change the text cursor color to `accent`.

---

## 6. Do’s and Don’ts

### Do:
*   **Do** use variable opacity. A text label at 70% opacity feels more "integrated" than a solid gray hex code.
*   **Do** embrace negative space. Compactness does not mean "cluttered." Give elements `1rem` (lg) padding to breathe.
*   **Do** use `DEFAULT` (0.5rem) rounded corners for inner components (buttons, chips) and `xl` for outer containers.

### Don’t:
*   **Don’t use black (#000).** Our deepest "black" is `surface-container-lowest` (#0e0e10). True black kills the "glass" effect.
*   **Don’t use 100% opaque borders.** They create "visual noise" that contradicts the "Invisible" personality of the app.
*   **Don’t use standard blue.** Always use the tokens: `primary` for importance and `accent` for interaction.

---

## 7. Interaction Micro-copy
Every interaction should feel tactile. When an item is copied, use a `label-md` "Copied to Clipboard" toast that slides up from the bottom with a `spring` animation (Damping: 20, Stiffness: 300). The toast should use the `primary-container` background with `on-primary-container` text.