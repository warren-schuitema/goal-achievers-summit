# Goal Achievers Summit

## Overview

This is a full-stack web application for the Goal Achievers Summit - a national conference and event series. The platform serves as a complete event management system including:

- **Public Marketing Site**: Event listings, speaker information, registration, and about pages
- **Ticketing System**: Stripe-powered checkout with three-tier dynamic pricing (Founder's Rate: 60+ days, Early Bird: 30-59 days, Standard: <30 days), plus special pricing for Orlando event
- **Role-Based Portals**: Speaker Hub for speakers, promotional asset portals for exhibitors/vendors/partners
- **Admin Dashboard**: Event management, user administration, application review, and reporting
- **Speaker Attribution System**: Unique affiliate codes with included ticket allocations and tiered payout tracking

The 2026 event schedule includes 6 regional one-day summits (Denver, Dallas, Chicago, Phoenix, Seattle, Atlanta) and a 2-day main event in Orlando.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, bundled via Vite
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens for brand colors (gold theme)
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express
- **API Pattern**: RESTful JSON API with session-based authentication
- **Session Management**: express-session with connect-pg-simple for PostgreSQL session storage
- **Authentication**: bcryptjs for password hashing, role-based access control (admin, speaker, exhibitor, vendor, partner, attendee, potential_lead)

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Schema Location**: `shared/schema.ts` - defines all tables including users, events, speakers, purchases, applications, and audit logs
- **Migrations**: Drizzle Kit with `db:push` command

### Payment Integration
- **Provider**: Stripe via Replit's Stripe connector
- **Features**: Checkout sessions, webhook handling for payment confirmation
- **Sync**: stripe-replit-sync package for managed webhooks
- **Products**: 21 pre-created Stripe products (7 events × 3 pricing tiers) for sales tracking by location
  - Named format: "Goal Achievers Summit [City] 2026 - [Tier]"
  - Product metadata: `event_slug`, `pricing_tier` for database lookup
  - Seed script: `npx tsx server/seed-stripe-products.ts` (rerun when adding events/tiers)
  - Products sync to `stripe.products` and `stripe.prices` tables via webhooks
- **Speaker Promo Codes**: Optional 100% off promo code creation for speaker free tickets
  - Created on speaker-event assignment or on-demand at checkout (if enabled)
  - Format: `SPEAKERCODE-EVENT-SLUG` (e.g., `JDOE-DENVER-2026`)
  - Max redemptions: 15 for regional events, 25 for Orlando main event
  - Event-scoped: Coupons restricted to event-specific Stripe products via `applies_to`
  - Fields stored in `event_speakers` table: `enablePromoCode`, `stripeCouponId`, `stripePromotionCodeId`, `stripePromotionCode`, `maxRedemptions`, `timesRedeemed`
  - **Optional per assignment**: `enablePromoCode` boolean (defaults to true) - admins can disable promo code creation for specific speaker-event assignments
  - When disabled: Free tickets still work but bypass Stripe promo tracking (useful for speakers at multiple events who don't need codes for each)
  - Admin UI shows promo code status (code, usage count) for each event assignment
  - Utility: `server/stripePromoCode.ts` - create, lookup, and manage promo codes
  - Checkout enforces Stripe tracking when promo codes are enabled: if promo creation fails with speaker code and promo is enabled, checkout returns error (no silent bypass)

### Project Structure
```
client/           # React frontend
  src/
    components/   # UI components (layout, forms, ui primitives)
    pages/        # Route pages (public + portal pages)
      admin/      # Admin dashboard pages
        index.tsx       # Main dashboard router + overview
        applications.tsx # Application review
        events.tsx      # Event management
        users.tsx       # User management
        speakers.tsx    # Speaker management with visibility toggle
        tickets.tsx     # Ticket sales view
        assets.tsx      # Asset management
        reports.tsx     # Performance reports
    hooks/        # Custom React hooks
    lib/          # Utilities, constants, query client
server/           # Express backend
  routes.ts       # API endpoints
  storage.ts      # Database access layer
  db.ts           # Drizzle database connection
shared/           # Shared code between client/server
  schema.ts       # Drizzle schema definitions
```

### Admin Dashboard Pages
- **/admin** - Overview with stats cards and quick actions
- **/admin/applications** - Review speaker/exhibitor/vendor/partner applications; includes Potential Leads tab for tracking prospective contacts
- **/admin/events** - Create, edit, publish events with speaker/vendor counts
- **/admin/users** - View all users, filter by role, create new portal users directly (speakers/exhibitors/vendors/partners/admins/potential_leads)
- **/admin/speakers** - Manage speakers, toggle public visibility, view allocations/attributions
- **/admin/speakers/:id** - Speaker detail with event assignment management (add/remove speakers from events)
- **/admin/tickets** - View all ticket purchases with speaker code attribution
- **/admin/assets** - Upload/manage logos, videos, documents (placeholder for object storage)
- **/admin/reports** - Event performance metrics, speaker performance rankings
- **/admin/settings** - Reset admin passwords with temporary password generation

### Key Design Decisions

1. **Monorepo Structure**: Client and server in same repo with shared types via `@shared/*` alias
2. **Type Safety**: End-to-end TypeScript with Zod schemas shared between frontend validation and backend
3. **Component Library**: shadcn/ui for consistent, accessible UI components with custom theming
4. **Session Auth**: Simpler than JWT for this use case, stored in PostgreSQL for persistence
5. **Guest Checkout**: Following industry standard (Eventbrite, Ticketmaster), users can purchase tickets without creating accounts
6. **Invitation-Only Registration**: Portal access requires approval - users apply, admins approve via HubSpot, then invitation email is sent with registration link

### Security Measures

1. **Session Fixation Prevention**: Session regeneration on login and registration
2. **Checkout Protection**: Three-phase flow with rate limiting, math challenge, and intent tokens
3. **Input Validation**: Email format, quantity limits, buyer name length, event published status
4. **Role-Based Access**: Protected speaker/admin endpoints require authentication
5. **Admin Password Management**: Secure temporary password flow with forced change on first login
   - Admin settings page (/admin/settings) allows resetting admin passwords
   - Temporary passwords generated as `XXXXXXXX!YYYY` format (randomBytes)
   - Users with `requirePasswordChange=true` are redirected to /change-password on login
   - Password change clears the flag and grants full access
6. **Self-Service Password Reset**: Magic link email flow for users who forgot their password
   - /forgot-password page accepts email address and sends reset link
   - Reset tokens use crypto.randomBytes(32), expire in 1 hour, single-use only
   - /reset-password?token=xxx validates token and allows setting new password
   - Email doesn't reveal whether account exists (prevents enumeration)

#### Production Recommendations
- Replace math challenge with Google reCAPTCHA v3
- Add Redis-backed rate limiting for distributed deployment
- Implement email verification for sensitive actions

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **Drizzle ORM**: Type-safe database queries and schema management

### Payment Processing
- **Stripe**: Payment processing for ticket purchases
- **stripe-replit-sync**: Manages Stripe webhook endpoints automatically
- Credentials fetched via Replit Connectors API

### Email
- **Resend**: Transactional email service for application notifications and invitations
- Sends notification emails to owners (phil@, info@, warren@goalachieverssummit.com) when applications are submitted
- Sends confirmation emails to applicants thanking them for applying
- Sends invitation emails when applications are approved with secure registration links
- Sends password reset emails with magic links (1-hour expiry)
- Uses `RESEND_API_KEY` environment variable (stored as secret)

### CRM Integration
- **HubSpot**: Main CRM for managing contacts, applications, and purchases
- Uses Replit's HubSpot connector for OAuth-based access
- Applications sync to HubSpot as contacts with custom properties (gas_application_id, gas_application_type, gas_application_status)
- Ticket purchases sync as deals with speaker attribution tracking
- Custom properties track speaker codes and ticket sales for payout calculations

### Authentication Flow
1. **Application Submission**: User submits speaker/exhibitor/vendor/partner application
2. **Application Review**: Admin reviews and approves via admin dashboard
3. **Invitation Generation**: On approval, system creates invitation token (7-day expiry)
4. **Email Notification**: Invitation email sent with secure registration link
5. **Account Creation**: User creates account using invitation token at /register?token=xxx
6. **Portal Access**: User can now login and access role-based portal

### Frontend Libraries
- **Radix UI**: Accessible component primitives
- **Lucide React**: Icon library
- **date-fns**: Date formatting utilities
- **embla-carousel-react**: Carousel component
- **recharts**: Chart components for admin dashboards

### Build Tools
- **Vite**: Frontend bundling and dev server
- **esbuild**: Server bundling for production
- **tsx**: TypeScript execution for development