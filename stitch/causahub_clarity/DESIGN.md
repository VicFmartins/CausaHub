# Design System Specification: Editorial Precision for Social Impact

## 1. Overview & Creative North Star: "The Digital Curator"

This design system moves beyond the utility of a standard ERP. For organizations managing complex social causes, the interface must act as a **Digital Curator**—an authoritative yet calming presence that organizes chaos into clarity. 

The "template" look of generic SaaS is intentionally avoided. Instead, we embrace **Soft Minimalism** and **Editorial Density**. We utilize a high-contrast typography scale (Manrope for displays, Inter for data) and intentional asymmetry to create a rhythm that feels human and premium. We do not use borders to separate ideas; we use white space and tonal shifts to guide the eye, creating an experience that feels like a high-end financial journal rather than a spreadsheet.

---

## 2. Color & Surface Philosophy

The palette is anchored in deep authority (`#0F172A`) and kinetic action (`#2563EB`). However, the "soul" of the system lies in its neutral foundation.

### The "No-Line" Rule
**Borders are a last resort.** To achieve a modern, "Linear-esque" finish, 1px solid borders are prohibited for sectioning. Boundaries must be defined through background shifts.
- *Example:* A `surface-container-low` side panel sitting on a `surface` background. The change in hex value is the divider.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers—stacked sheets of fine, semi-opaque paper.
- **Base Layer:** `surface` (#f7f9fb)
- **Secondary Containers:** `surface-container-low` (#f2f4f6)
- **Actionable Cards:** `surface-container-lowest` (#ffffff)
- **High-Impact Overlays:** Use `surface_variant` with a **Backdrop Blur** (20px) to create a "Glassmorphism" effect for modals and dropdowns, allowing the brand colors to bleed through softly.

### Signature Textures
Main CTAs and Hero Metric cards should use a subtle linear gradient: 
`linear-gradient(135deg, #0F172A 0%, #131b2e 100%)`. This provides a depth that a flat hex code cannot achieve, mimicking the sheen of high-quality print.

---

## 3. Typography: The Editorial Scale

We pair **Manrope** (Display/Headlines) for an authoritative, modern personality with **Inter** (Body/Labels) for clinical readability.

*   **Display (Manrope):** `display-lg` (3.5rem) is used sparingly for empty states or major dashboard milestones. It communicates "Scale."
*   **Headlines (Manrope):** `headline-sm` (1.5rem) uses tight letter-spacing (-0.02em) to feel "locked-in" and professional.
*   **Body (Inter):** `body-md` (0.875rem) is the workhorse. Ensure a line-height of 1.6 for long-form NGO reports to reduce cognitive load.
*   **Labels (Inter):** `label-sm` (0.6875rem) should always be uppercase with +0.05em letter-spacing when used for table headers or metadata to create a "tabular" feel.

---

## 4. Elevation & Depth: Tonal Layering

Traditional drop shadows are too "heavy" for this system. We use **Ambient Shadows** and **Tonal Lift**.

*   **The Layering Principle:** To lift a card, move from `surface-container-low` to `surface-container-lowest`. The white-on-grey contrast provides all the "elevation" needed.
*   **Ambient Shadows:** For floating elements (Modals/Popovers), use: `box-shadow: 0 20px 40px rgba(15, 23, 42, 0.06);`. This tinting (using the `#0F172A` primary color at 6% opacity) feels more natural than a generic grey shadow.
*   **Ghost Borders:** If a container requires a border for accessibility (e.g., Input Fields), use the `outline-variant` (#c6c6cd) at **20% opacity**. It should be felt, not seen.

---

## 5. Signature Components

### Metric Cards (The NGO Pulse)
Forbid the use of divider lines. 
- **Structure:** Use `surface-container-lowest` as the card base. 
- **Typography:** The value uses `headline-lg` in `primary`. The label uses `label-md` in `on-surface-variant`.
- **Accent:** A 2px vertical "accent bar" of `secondary` on the far left of the card provides a signature brand touch without cluttering the layout.

### High-Quality Data Tables
- **Header:** `surface-container-high` background with `label-sm` (Uppercase) text.
- **Rows:** No horizontal borders. Use a `1.5` (0.3rem) padding between rows and a subtle `surface-container-low` hover state.
- **Readability:** Use `body-md` with "Tabular Numerals" font-feature-settings for financial columns.

### Forms & Inputs
- **Input Base:** `surface-container-lowest` with a "Ghost Border" (1px, 20% opacity `outline-variant`).
- **Focus State:** Transition the border to 100% `secondary` (#2563EB) with a 4px soft glow (shadow) of the same color at 10% opacity.
- **Corner Radius:** Use `md` (0.375rem) for a balance between "Software" and "Sophistication."

### Buttons
- **Primary:** Gradient fill (Primary to Primary-Container). Roundedness: `md`. 
- **Secondary:** Transparent background with a `secondary` text color and a `secondary` Ghost Border.
- **Interaction:** On hover, primary buttons should shift 1px upward (using `transform: translateY(-1px)`) to simulate physical tactility.

---

## 6. Do’s and Don'ts

### Do:
*   **Do** use the `12` (2.75rem) spacing token between major content sections to create "breathing room."
*   **Do** use `on-surface-variant` (#45464d) for secondary text to maintain a high-contrast but "soft" reading experience.
*   **Do** use `full` (9999px) roundedness for status chips (e.g., "Active," "Pending") to differentiate them from square-ish buttons.

### Don’t:
*   **Don’t** use black (#000000) for text. Always use `on-surface` (#191c1e) to keep the "ink" looking premium.
*   **Don’t** use 1px dividers to separate list items. Use the `2` (0.4rem) spacing token as a vertical gap instead.
*   **Don’t** use high-saturation red for errors. Use `error` (#ba1a1a) which has been tuned for the professional blue palette.

---

## 7. Spacing & Rhythm

All layouts must follow the **Fixed-Increment Grid**:
- **Internal Padding:** Use `4` (0.9rem) or `5` (1.1rem) for card interiors.
- **External Margins:** Use `8` (1.75rem) or `10` (2.25rem) for page gutters.
- **Asymmetry Tip:** To break the "grid" feel, align primary actions to the far right, but keep "Back" or "Breadcrumb" actions shifted slightly inward to create an editorial flow.