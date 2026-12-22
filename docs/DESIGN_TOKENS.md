# LuminaLearn Design Tokens

Design tokens are the foundational building blocks of the LuminaLearn design system. All UI components and layouts should reference these tokens to ensure consistency across the application.

## Color Palette

### Light Mode

#### Primary Colors
- `--accent-primary: #4f46e5` — Indigo, used for primary actions, links, focus states
- `--accent-soft: #eef2ff` — Light indigo, used for backgrounds and low-emphasis elements

#### Backgrounds
- `--bg-app: #fafafa` — App background (light gray)
- `--bg-surface: #ffffff` — Surface/card background (white)
- `--bg-muted: #f4f4f5` — Muted surface (light gray)
- `--bg-subtle: #ededf0` — Subtle background (very light gray)

#### Borders & Dividers
- `--border-subtle: #e4e4e7` — Subtle borders
- `--border-strong: #d4d4d8` — Strong borders

#### Text
- `--text-primary: #18181b` — Primary text (near black)
- `--text-secondary: #52525b` — Secondary text (gray)
- `--text-muted: #71717a` — Muted text (light gray)

#### Status & Semantic Colors
- **Success**: `#10b981` (Emerald)
- **Warning**: `#f59e0b` (Amber)
- **Error**: `#ef4444` (Red)
- **Info**: `#3b82f6` (Blue)

### Dark Mode

#### Primary Colors
- `--accent-primary: #818cf8` — Light indigo
- `--accent-soft: rgba(99, 102, 241, 0.14)` — Indigo with transparency

#### Backgrounds
- `--bg-app: #0b0c10` — App background (near black)
- `--bg-surface: #13151b` — Surface/card background (dark gray)
- `--bg-muted: #1b1e27` — Muted surface (darker gray)
- `--bg-subtle: #232734` — Subtle background (lighter gray)

#### Borders & Dividers
- `--border-subtle: #272b38` — Subtle borders
- `--border-strong: #373d4f` — Strong borders

#### Text
- `--text-primary: #f4f4f5` — Primary text (near white)
- `--text-secondary: #a1a1aa` — Secondary text (light gray)
- `--text-muted: #71717a` — Muted text (medium gray)

#### Status & Semantic Colors
- **Success**: `#34d399` (Light Emerald)
- **Warning**: `#fbbf24` (Light Amber)
- **Error**: `#f87171` (Light Red)
- **Info**: `#60a5fa` (Light Blue)

## Typography Scale

### Font Family
```
Primary: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif
Monospace: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace
```

### Headings

| Level | Size | Weight | Line Height | Letter Spacing | Usage |
|-------|------|--------|-------------|----------------|-------|
| H1 | 1.875rem (30px) | 700 | 1.25 | -0.025em | Page titles, major sections |
| H2 | 1.375rem (22px) | 650 | 1.3 | -0.02em | Section headings |
| H3 | 1.125rem (18px) | 600 | 1.4 | 0 | Subsection headings |
| H4 | 1rem (16px) | 600 | 1.5 | 0 | Card titles, form labels |
| H5 | 0.875rem (14px) | 600 | 1.5 | 0 | Small headings, badges |
| H6 | 0.75rem (12px) | 600 | 1.5 | 0.5px | Tiny labels, captions |

### Body Text

| Type | Size | Weight | Line Height | Usage |
|------|------|--------|-------------|-------|
| Body Large | 1rem (16px) | 400 | 1.7 | Main content, default text |
| Body Medium | 0.975rem (15.6px) | 400 | 1.7 | Form content, Tiptap editor |
| Body Small | 0.875rem (14px) | 400 | 1.6 | Secondary content, helper text |
| Caption | 0.75rem (12px) | 400 | 1.5 | Timestamps, metadata |

### Font Features
Applied globally: `font-feature-settings: "cv02", "cv03", "cv04", "cv11"` for enhanced readability

## Spacing Scale

Spacing values follow a consistent 4px base unit:

```
4px   = 0.25rem = spacing-1
8px   = 0.5rem  = spacing-2
12px  = 0.75rem = spacing-3
16px  = 1rem    = spacing-4
20px  = 1.25rem = spacing-5
24px  = 1.5rem  = spacing-6
28px  = 1.75rem = spacing-7
32px  = 2rem    = spacing-8
40px  = 2.5rem  = spacing-10
48px  = 3rem    = spacing-12
56px  = 3.5rem  = spacing-14
64px  = 4rem    = spacing-16
80px  = 5rem    = spacing-20
96px  = 6rem    = spacing-24
```

### Common Spacing Usage

| Context | Value | Usage |
|---------|-------|-------|
| Compact padding | 8px | Icon buttons, tight form fields |
| Standard padding | 16px | Cards, sections, form fields |
| Loose padding | 24px | Page sections, containers |
| Gaps between items | 12-16px | List items, grid items |
| Section margins | 24-32px | Between major sections |
| Page margins | 32-48px | Top-level padding |

## Border Radius

Consistent corner rounding for visual hierarchy:

```
3px   = rounded-sm
6px   = rounded-md
8px   = rounded-lg
12px  = rounded-xl
16px  = rounded-2xl
20px  = rounded-3xl
9999px = rounded-full (circles, pills)
```

### Radius Usage

| Component | Radius | Context |
|-----------|--------|---------|
| Buttons | 12px | Primary, secondary, outline buttons |
| Input fields | 12px | Text, number, select inputs |
| Cards | 16px | Card containers, modals, drawers |
| Images | 12px | Inline images, thumbnails |
| Badges | 9999px | Pills, status badges |
| Code blocks | 12px | Syntax-highlighted code |
| Subtle elements | 6px | Small UI elements, chips |

## Shadows

Shadows provide depth and hierarchy:

```
shadow-xs:    0 1px 2px 0 rgba(0, 0, 0, 0.05)
shadow-sm:    0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)
shadow-md:    0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)
shadow-lg:    0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)
shadow-xl:    0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)
shadow-2xl:   0 25px 50px -12px rgba(0, 0, 0, 0.25)
```

### Shadow Usage

| Component | Shadow | Context |
|-----------|--------|---------|
| Cards (default) | shadow-xs | Resting state |
| Cards (hover) | shadow-md | Interactive state |
| Modals | shadow-2xl | Elevated overlay |
| Dropdowns | shadow-lg | Floating elements |
| Buttons | shadow-xs | Primary buttons |
| Elevated UI | shadow-md to shadow-lg | Floating toolbars, popovers |

## Transitions & Animations

### Timing

```
Fast:     150ms (ui-interactions, quick feedback)
Standard: 200ms (default transitions)
Slow:     300ms (page transitions, complex animations)
```

### Easing

```
ease-in:     cubic-bezier(0.4, 0, 1, 1)      — Start slow, accelerate
ease-out:    cubic-bezier(0, 0, 0.2, 1)      — Start fast, decelerate
ease-in-out: cubic-bezier(0.4, 0, 0.2, 1)    — Smooth acceleration & deceleration
linear:      cubic-bezier(0, 0, 1, 1)        — Constant speed (spinners, progress)
```

### Common Transitions

```css
/* Background & color changes */
transition: background-color 200ms ease-out, color 200ms ease-out;

/* Size & transform changes */
transition: transform 200ms ease-out, width 200ms ease-out;

/* Opacity (fades) */
transition: opacity 150ms ease-out;
```

## Opacity Scale

Used for disabled states, secondary elements, and depth:

```
10%  - Very subtle (hover backgrounds)
20%  - Slight emphasis (secondary elements)
50%  - Medium (disabled states)
70%  - Strong (secondary text, muted content)
100% - Full opacity (primary content)
```

## Z-Index Scale

Consistent stacking context for layered elements:

```
0:     Default layer
10:    Sticky headers, persistent toolbars
20:    Dropdowns, floating buttons
30:    Modals, overlay dialogs
40:    Popovers, tooltips
50:    Notifications, toasts
100:   Maximum (emergency overlays)
```

## Focus States

All interactive elements must have visible focus indicators:

```
focus-visible:ring-2 focus-visible:ring-indigo-500/70
```

### Focus Ring Specifications
- Ring width: 2px
- Ring color: Indigo 500 with 70% opacity
- Offset: 2px from element
- Apply to: buttons, links, form inputs, interactive containers

## Accessibility Requirements

### Color Contrast

- **Large text** (18pt+): minimum 3:1 ratio
- **Normal text**: minimum 4.5:1 ratio
- **Graphics & UI components**: minimum 3:1 ratio
- **Text on images**: maintain minimum contrast with overlay

### High Contrast Mode

Ensure elements are distinguishable by pattern or shape, not just color:
- Use borders in addition to colors
- Use icons with text
- Avoid color-only status indicators

### Motion

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

## Implementation

### CSS Variables Usage

All design tokens are implemented as CSS custom properties in `src/app/globals.css`:

```css
:root {
  /* Color tokens */
  --bg-app: #fafafa;
  --text-primary: #18181b;
  --accent-primary: #4f46e5;
  /* ... additional tokens */
}

.dark {
  /* Dark mode overrides */
  --bg-app: #0b0c10;
  --text-primary: #f4f4f5;
  /* ... additional tokens */
}
```

### Tailwind CSS Integration

LuminaLearn uses Tailwind CSS v4 with custom theme extensions:

```javascript
// tailwind.config.ts
export default {
  theme: {
    extend: {
      colors: {
        'accent-primary': 'var(--accent-primary)',
        'text-primary': 'var(--text-primary)',
        // Reference CSS variables
      },
      spacing: {
        // 4px base unit scale
      },
      borderRadius: {
        // Consistent corner values
      },
    },
  },
}
```

### Component-Level Usage

Components should use Tailwind utility classes and CSS variables:

```tsx
export function MyComponent() {
  return (
    <div className="bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-xl p-4 shadow-xs">
      {/* Content */}
    </div>
  );
}
```

## Responsive Design Integration

Tokens scale with breakpoints:

| Breakpoint | Width | Usage |
|-----------|-------|-------|
| Mobile | 320px | Small phones |
| Tablet | 768px | Portrait tablets, large phones |
| Desktop | 1024px | Standard desktops |
| Large | 1440px | Wide monitors |

Spacing and sizing typically increase at larger breakpoints to maintain visual hierarchy.
