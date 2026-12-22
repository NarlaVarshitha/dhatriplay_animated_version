---
name: "Dhatri Play"
description: "Playful Professional B2B design system for Dhatri Play, a commercial playground equipment manufacturer serving wholesale buyers, schools, residential communities, and corporate campuses."
---

## Overview

Dhatri Play embodies a **Playful Professional** design direction: minimal, premium, welcoming, and structurally trustworthy. Built for B2B decision-makers—school directors, residential community boards, landscape architects, and corporate campus planners—the system pairs generous whitespace and architectural discipline with warm, approachable touches drawn from outdoor play spaces.

The aesthetic leans on **Corporate / Modern Minimalism** with crisp grid alignment, high-contrast typography, and restrained color usage. Primary Navy and Secondary Blue anchor the brand authority, neutral light surfaces keep photography and product specifications legible, and Orange Accent and Yellow Highlight are reserved strictly for high-intent calls to action and subtle focal highlights.

## Colors

The palette preserves Dhatri Play's exact brand colors while providing contrast-compliant surface, container, and text pairs from their tonal spreads. Navy and blue dominate navigation, headers, and structural surfaces; `#F5F7FA` and `#FFFFFF` provide clean breathing room; orange and yellow appear sparingly for conversion moments and key highlights.

- **Primary Navy (`#183B56`)**: Dominant brand anchor for primary actions, footer, and high-trust headers, paired with crisp white (`#FFFFFF`) text.
- **Secondary Blue (`#2F6F9F`)**: Supporting brand tone for interactive links, category accents, and secondary actions, paired with white (`#FFFFFF`) text.
- **Orange Accent (`#F28C28`)**: Reserved for primary enquiry CTAs (such as WhatsApp quote actions) and active indicators, paired with dark navy (`#183B56`) text to guarantee WCAG AA contrast.
- **Yellow Highlight (`#FFD166`)**: Used sparingly for subtle badges, callout highlights, and warm accents, paired with dark navy (`#183B56`) text.
- **Neutral Surfaces (`#F5F7FA`, `#FFFFFF`) & Text (`#263746`)**: Clean light-mode canvas with deep slate-navy body copy and muted slate secondary labels.

```yaml
colors:
  primary-navy: "#183B56"
  secondary-blue: "#2F6F9F"
  orange-accent: "#F28C28"
  yellow-highlight: "#FFD166"
  background: "#F5F7FA"
  white: "#FFFFFF"
  text: "#263746"
  primary: "#183B56"
  on-primary: "#FFFFFF"
  primary-hover: "#0D334E"
  primary-tint: "#E8F2FF"
  on-primary-tint: "#183B56"
  secondary: "#2F6F9F"
  on-secondary: "#FFFFFF"
  secondary-hover: "#1F6392"
  secondary-tint: "#E7F2FF"
  on-secondary-tint: "#003352"
  on-orange-accent: "#183B56"
  orange-tint: "#FFEDE3"
  on-orange-tint: "#4D2600"
  on-yellow-highlight: "#183B56"
  yellow-tint: "#FFEFD3"
  on-yellow-tint: "#3F2E00"
  surface: "#FFFFFF"
  on-surface: "#263746"
  surface-subtle: "#F5F7FA"
  on-surface-subtle: "#263746"
  surface-container: "#EFF1F4"
  on-surface-container: "#263746"
  surface-container-high: "#E0E3E6"
  text-muted: "#4F6071"
  outline: "#8193A4"
  outline-variant: "#D2E4F8"
  border-subtle: "#E0E3E6"
  success: "#1B6E4B"
  on-success: "#FFFFFF"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
```

## Typography

A dual-sans pairing balances geometric friendliness with clean B2B legibility: **Manrope** brings warm, modern precision to display titles and section headings, while **Inter** delivers crisp readability across product specifications, navigation, and long-form descriptions. Every display and headline token above `32px` includes a `-mobile` counterpart for small viewports.

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 52px
    fontWeight: 800
    lineHeight: 60px
    letterSpacing: -1.0px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 40px
    letterSpacing: -0.5px
  display-md:
    fontFamily: "Manrope"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.75px
  display-md-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: "Manrope"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.1px
  title-lg:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
```

## Layout & Spacing

The layout uses a **12-column Fixed-Max-Width Grid** (`1280px` max container) on desktop with generous side margins and a **Fluid Single-Column Grid** on mobile (`390px` viewport). All spacing adheres strictly to an `8px` base unit (with a `4px` micro-step), keeping internal component padding distinct from section-level vertical rhythm so pages feel airy and uncrowded.

- **Desktop (`>= 1024px`)**: `24px`–`32px` grid gutters, `64px`–`80px` vertical section spacing, 2-to-4 column grids for product categories, solutions, and project galleries.
- **Mobile (`390px`)**: `16px` page margins, `16px` card gutters, `40px` vertical section spacing, and single-column stacked cards with horizontal scroll or compact filter chips where needed.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section-sm: 40px
  section-md: 64px
  section-lg: 80px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is established primarily through **tonal surface contrast** (`#FFFFFF` cards resting on `#F5F7FA` page sections) and **crisp 1px hairline borders** (`border-subtle: #E0E3E6`). Interactive cards and sticky navigation bars use light, navy-tinted ambient shadows (`0 8px 24px -4px rgba(24, 59, 86, 0.08)`) on hover or elevation rather than heavy drop shadows. Glassmorphism and backdrop blurs are avoided to preserve crisp B2B legibility.

## Shapes

Corners are friendly yet structured—never overly bubbly or harshly sharp. Cards and image containers use `12px` (`md`) or `16px` (`lg`) radii, buttons and inputs use `8px` (`DEFAULT`), and category filter chips or status badges use `9999px` (`full`) pills.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, grounded, and purposeful. Hover states on cards, buttons, and navigation links transition color, border, and subtle vertical lift (`transform`) within `150ms`. Filter transitions and mobile drawer reveals decelerate smoothly over `220ms`. Nothing loops, bounces, or animates purely for decoration, and `prefers-reduced-motion` is respected.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice**: Confident, welcoming, and B2B-clear. Speaks directly to procurement leads, school administrators, and community planners without buzzwords ("Reimagine", "Elevate", "Seamlessly").
- **Capitalisation**: Sentence case for body copy, descriptions, and form labels; Title Case for navigation items, section headings, and primary button labels (e.g., `Request a Quote`, `Explore Products`, `View Project`).
- **Placeholders & Integrity**: Never invent client names, safety certifications, or testimonials. Use clearly labeled, realistic replaceable placeholders (e.g., `[Client Name / Organization]`, `[Certification Placeholder]`, `+91XXXXXXXXXX`) where official brand assets or client approvals are pending.
- **Action Labels**: Every CTA names the outcome—`Request a Quote on WhatsApp`, `View Specifications`, `Explore School Solutions`—never generic `Submit` or `Click Here`. No product prices are displayed anywhere on the site.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
