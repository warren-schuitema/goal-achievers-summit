# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
npm run dev          # Start dev server (Express + Vite HMR on port 5000)
npm run build        # Production build (Vite client + esbuild server → dist/)
npm start            # Run production build (node dist/index.cjs)
npm run check        # TypeScript type checking (tsc)
npm run db:push      # Push Drizzle schema changes to PostgreSQL
```

No test runner or linter is currently configured.

## Architecture

Full-stack TypeScript monorepo for an event management platform (Goal Achievers Summit).

### Structure

- **`client/`** — React 18 frontend built with Vite
- **`server/`** — Express 5 backend
- **`shared/`** — Shared code (Drizzle ORM schema, types) used by both client and server
- **`script/build.ts`** — Build orchestration (Vite for client, esbuild for server)

### Path Aliases

- `@/*` → `./client/src/*`
- `@shared/*` → `./shared/*`

### Frontend

- **Routing**: Wouter (not React Router)
- **Server state**: TanStack React Query (no Redux/Zustand)
- **Forms**: React Hook Form + Zod validation
- **UI components**: shadcn/ui (Radix primitives, new-york style)
- **Styling**: Tailwind CSS with custom gold theme tokens and CSS variables; fonts are Inter (body) and Playfair Display (headings)
- **Layouts**: `main-layout` for public pages, `portal-layout` for authenticated portal pages

### Backend

- **API**: RESTful JSON endpoints defined in `server/routes.ts` (large file — primary API logic)
- **Database**: PostgreSQL via Drizzle ORM; schema in `shared/schema.ts`
- **Data access**: `server/storage.ts` contains all database query methods
- **Auth**: Session-based (express-session + connect-pg-simple), Passport with bcryptjs
- **Roles**: admin, speaker, exhibitor, vendor, partner, attendee, potential_lead
- **Payments**: Stripe integration with webhook sync (`server/webhookHandlers.ts`)
- **Email**: Resend with HTML templates in `server/email.ts`
- **CRM**: HubSpot integration (`server/hubspot.ts`)

### Key Design Decisions

- Guest checkout — no account required to purchase tickets
- Speaker promo codes are database-driven (not Stripe coupon codes)
- Multi-tier ticket pricing (founders, early_bird, standard, special, promo) with date-based logic
- Three-phase checkout protection (rate limiting + math challenge + intent token)
- Portal registration is invitation-only (admin creates users with temporary passwords)
- Free online events use direct Zoom links

### Database

Schema is in `shared/schema.ts` using Drizzle ORM. Core tables: `users`, `events`, `speakers`, `eventSpeakers`, `purchases`, `applications`, `speakerAllocations`, `speakerCodeAllocations`, `purchaseAttributions`, `assets`. Stripe sync tables live under the `stripe` schema.

## Design Guidelines

See `design_guidelines.md` for the full design system. Key points:
- Reference-based hybrid approach (Eventbrite, Hopin, Material Design influences)
- Spacing primitives: 4px base unit
- Component specs for navigation, hero sections, cards, forms, and tables
