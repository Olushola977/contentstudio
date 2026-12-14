---
name: "Content Studio"
description: "Calm, media-first offline video studio design system with deep navy layered glassmorphism, radial brand-blue hero lighting, and high-contrast yellow directorial accents."
---

## Overview

Content Studio is an offline desktop application for course creators and instructional designers who want to direct—not edit—branded educational videos, ads, and social clips. The interface feels calm, cinematic, and media-first: dark layered frosted glass cards float over a deep navy canvas illuminated by a soft radial brand-blue glow behind hero areas, while warm studio yellow guides the creator's eye to the primary action, active states, and timeline playhead.

A companion light theme uses a crisp white base, soft periwinkle-tinted surfaces, deep brand blue for primary actions, and studio yellow highlights.

## Colors

The palette pairs deep navy grounds (`#070A2E` to `#0B0F4A`) and a radial brand-blue hero glow (`#0E13AF`) with frosted glass cards (`rgba(255, 255, 255, 0.06–0.10)` with `1px` `rgba(255, 255, 255, 0.10)` borders and backdrop blur). Studio yellow (`#FFC20E`) is reserved for the main action, active navigation states, the timeline playhead, and chart highlights. Status colors are always paired with an icon or label—never color alone.

```yaml
colors:
  brand-navy-deep: "#070A2E"
  brand-navy: "#0B0F4A"
  brand-blue: "#0E13AF"
  brand-yellow: "#FFC20E"
  brand-indigo: "#5A5FD6"
  status-ready: "#17A663"
  on-status-ready: "#042616"
  status-working: "#FFC20E"
  on-status-working: "#070A2E"
  status-attention: "#E5383B"
  on-status-attention: "#0F0F0F"
  dark:
    surface: "#070A2E"
    on-surface: "#FFFFFF"
    on-surface-variant: "#B8BCE0"
    surface-container-low: "#0B0F4A"
    surface-container: "#14195C"
    surface-container-high: "#1E2470"
    primary: "#FFC20E"
    on-primary: "#070A2E"
    secondary: "#5A5FD6"
    on-secondary: "#FFFFFF"
    outline: "#2D337A"
    outline-variant: "#1F2460"
  light:
    surface: "#FFFFFF"
    on-surface: "#070A2E"
    on-surface-variant: "#454654"
    surface-container-low: "#F2EFFB"
    surface-container: "#E8E9FB"
    surface-container-high: "#D8DAFA"
    primary: "#0E13AF"
    on-primary: "#FFFFFF"
    secondary: "#FFC20E"
    on-secondary: "#070A2E"
    outline: "#C6C5D7"
    outline-variant: "#E2E1F3"
```

## Typography

**Poppins** carries all headings (SemiBold `600`) and UI/body copy (Regular `400` and Medium `500`). **Source Code Pro** is used as the Google Fonts monospace substitute for Consolas on timecodes, file names, and keyboard shortcuts. Every duration, stat, and timecode uses `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Poppins"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Poppins"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Poppins"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Poppins"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Poppins"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Poppins"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Poppins"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
```

## Layout & Spacing

The desktop workspace targets a `1440x900` base frame, responsive down to `1280x720`, anchored by a `64px` left icon rail and a `64px` top utility bar. All spacing follows an `8pt` grid with a `4px` half-step for tight inline controls. Hit targets are at least `32px`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Depth is expressed through layered frosted glass, backdrop blur (`16px–24px`), subtle `1px` translucent borders (`rgba(255, 255, 255, 0.10)`), and a soft radial glow of `#0E13AF` behind hero cards—never heavy drop shadows. Whenever text sits over media or translucent glass, a dark scrim guarantees at least `4.5:1` contrast.

## Shapes

Generous rounding softens the technical studio workflow: `20–24px` radius on cards and hero containers, `12px` on controls, inputs, and buttons, and pill-shaped (`9999px`) chips for status, inheritance tags, and AI badges.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transitions run `150–250ms` `ease-out` on `transform`, `opacity`, and `color` only. Cards rise slightly (`-2px`) on hover; progress rings fill smoothly. All motion respects `prefers-reduced-motion: reduce`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  card-hover:
    duration: 200ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: ease-out
```

## Voice & Content Strategy

Copy is calm, direct, and directorial—never video-editing jargon. Use sentence case for headings, buttons, and labels. Name actions for outcomes ("Resume Lesson 1.2", "Regenerate clip", "Voice all lessons"). Every AI-generated artifact carries a subtle `AI` badge, and inherited settings clearly state their origin ("from Course") with a one-click reset.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Toast** → `@components/toast.html` — `toast-success`
