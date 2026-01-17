# Goal Achievers Summit Design Guidelines

## Design Approach

**Reference-Based Hybrid Approach** drawing from premium event platforms (Eventbrite Premium, Hopin) and professional conference sites, combined with Material Design principles for the portal/dashboard sections. This creates a dual-personality design: inspirational and aspirational for public-facing pages, efficient and clear for authenticated portals.

## Core Design Principles

1. **Professional Credibility** - Build trust through polished, consistent layouts
2. **Aspirational Energy** - Visual hierarchy that elevates and inspires action
3. **Clear Pathways** - Obvious navigation and conversion flows for ticket purchases
4. **Role-Based Clarity** - Distinct visual treatments for public vs. portal experiences

---

## Typography System

**Font Families:**
- Primary: Inter (headings, UI elements, body copy)
- Accent: Playfair Display (hero headlines, event titles)

**Type Scale:**
- Hero Headlines: text-5xl md:text-7xl, font-bold (Playfair Display)
- Section Headers: text-3xl md:text-4xl, font-bold (Inter)
- Subsection Headers: text-2xl md:text-3xl, font-semibold (Inter)
- Body Large: text-lg md:text-xl, font-normal (Inter)
- Body: text-base, font-normal (Inter)
- Small/Meta: text-sm, font-medium (Inter)
- Micro: text-xs, font-medium (Inter)

**Hierarchy Rules:**
- Marketing pages: Generous line-height (leading-relaxed) for readability
- Portal pages: Tighter line-height (leading-normal) for information density
- All CTAs: font-semibold, tracking-wide for emphasis

---

## Layout System

**Spacing Primitives:**
Primary units: 4, 6, 8, 12, 16, 20, 24 (Tailwind scale)

**Container Strategy:**
- Marketing pages: max-w-7xl mx-auto px-6 md:px-8
- Portal pages: max-w-6xl mx-auto px-4 md:px-6
- Dashboard: Full-width with sidebar layout

**Section Padding:**
- Hero sections: py-20 md:py-32
- Content sections: py-16 md:py-24
- Portal sections: py-8 md:py-12
- Dashboard panels: p-6

**Grid Patterns:**
- Event cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3, gap-8
- Speaker grid: grid-cols-2 md:grid-cols-3 lg:grid-cols-4, gap-6
- Feature displays: grid-cols-1 lg:grid-cols-2, gap-12
- Dashboard widgets: grid-cols-1 md:grid-cols-2 xl:grid-cols-3, gap-6

---

## Component Library

### Navigation
**Primary Navigation (Marketing):**
- Sticky header with logo left, navigation center, CTA right
- Desktop: Horizontal menu with hover states
- Mobile: Hamburger menu with full-screen overlay
- Height: h-20

**Portal Navigation:**
- Side navigation (w-64) with collapsible sections
- Top bar with user profile, notifications, logout
- Breadcrumb navigation for deep pages

### Hero Sections
**Marketing Hero (Home, Event Pages):**
- Full-width with large hero image background
- Centered content overlay with blurred button backgrounds
- H1 headline + supporting text + dual CTAs (primary + secondary)
- Height: min-h-[600px] md:min-h-[700px]

**Portal Hero:**
- Compact banner with page title and quick actions
- Height: h-32, no background image

### Cards & Containers

**Event Cards:**
- Elevated shadow (shadow-lg), rounded-xl
- Image top (aspect-video), content padding p-6
- Event date badge (absolute top-4 left-4)
- Hover: transform scale-105 transition

**Speaker Cards:**
- Circular headshot (aspect-square, rounded-full)
- Name, title, company below
- Minimal padding, clean presentation

**Info Panels (Portals):**
- Bordered containers (border rounded-lg)
- Section headers with icon + title
- Compact spacing (p-4)

**Dashboard Widgets:**
- Clean backgrounds, subtle borders
- Header with title + action button
- Chart/stat area with generous padding
- Footer with "View Details" link

### Forms

**Application Forms:**
- Single column layout (max-w-2xl)
- Grouped fields with clear labels
- Field spacing: space-y-6
- Large, accessible inputs (h-12, text-base)
- Helper text below inputs (text-sm)

**Ticket Purchase Flow:**
- Step indicator at top
- Progress bar showing checkout stage
- Summary sidebar (sticky on desktop)
- Large, obvious "Continue" buttons

### Tables

**Dashboard Tables:**
- Striped rows for readability
- Sticky headers on scroll
- Action buttons right-aligned
- Sortable column headers with icons
- Responsive: stack on mobile

### CTAs & Buttons

**Primary CTA:**
- Large size (px-8 py-4, text-lg)
- Full rounded corners (rounded-full)
- Shadow on hover

**Secondary CTA:**
- Outlined variant
- Same size as primary
- No shadow

**Tertiary/Text Links:**
- Underline on hover only
- font-medium

### Badges & Tags

**Status Badges:**
- Small, rounded-full, px-3 py-1
- Uppercase text (uppercase text-xs tracking-wide)

**Event Type Tags:**
- Outlined, rounded-md, px-2 py-1

---

## Page-Specific Layouts

### Home Page
1. **Hero Section**: Large image background, centered headline "From Vision to Victory", dual CTAs ("View 2026 Events" + "Become a Speaker")
2. **Event Tour Overview**: Grid of 7 event cards (6 regional + Orlando), each with date, location, "Register Now" CTA
3. **Why Attend Section**: 3-column feature grid (icons + titles + descriptions)
4. **Speaker Showcase**: Horizontal scroll of speaker headshots with names
5. **Testimonials**: 2-column quoted testimonials with attendee photos
6. **Final CTA**: Full-width banner with registration prompt
7. **Footer**: Multi-column (About, Events, Resources, Contact) + social links + newsletter signup

### Event Pages (Individual)
1. **Event Hero**: City-specific hero image, event date/location prominent, ticket pricing display, "Register Now" CTA
2. **Event Details**: 2-column (left: agenda summary, right: quick facts - venue, time, expected attendance)
3. **Agenda Timeline**: Vertical timeline layout with session times, speakers, topics
4. **Speakers Section**: Grid of confirmed speakers
5. **Pricing Table**: Tiered pricing with Early Bird emphasis
6. **Hotel Information**: Embedded map + booking link button
7. **FAQ Accordion**: Common questions expanded/collapsed

### Speaker Hub Portal
**Layout**: Sidebar navigation + main content area
**Dashboard View**: Widget grid showing bundle usage, credited tickets, upcoming schedule, recent updates
**Individual Pages**: Form-based layouts with clear sections, generous whitespace

### Admin Dashboard
**Layout**: Persistent left sidebar + top bar + content area
**Overview**: KPI cards (total revenue, registrations, active speakers) + charts
**Tables**: Full-width data tables with filters, search, actions

---

## Images

### Hero Images
- **Home Hero**: Large inspirational image of diverse professionals in conference/networking setting, aspirational and energetic
- **Event Page Heroes**: City-specific landmark or venue images for each location (Denver mountains, Dallas skyline, Chicago architecture, Phoenix desert, Seattle waterfront, Atlanta cityscape, Orlando theme)
- **About Page**: Team/community gathering image showing connection and purpose

### Supporting Images
- **Speaker Photos**: Professional headshots, consistent aspect ratio (square)
- **Promotional Assets Section**: Mockups of social media graphics, flyers
- **Testimonial Photos**: Candid shots of past attendees

### Placement Strategy
- All marketing pages include hero images
- Portal pages: minimal imagery, focus on functionality
- Event cards: thumbnail images of city/venue

---

## Accessibility & Consistency

- Maintain WCAG AA contrast ratios throughout
- Form labels always visible (no placeholder-only inputs)
- Focus states: visible ring offset
- Keyboard navigation: logical tab order
- Screen reader: semantic HTML, ARIA labels on icons
- Consistent spacing rhythm across all pages
- Button states (hover/active/disabled) use consistent patterns