import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, decimal, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const userRoleEnum = pgEnum("user_role", ["admin", "speaker", "exhibitor", "vendor", "partner", "attendee", "potential_lead"]);
export const applicationStatusEnum = pgEnum("application_status", ["pending", "approved", "rejected"]);
export const eventDecisionStatusEnum = pgEnum("event_decision_status", ["pending", "approved", "denied"]);
export const eventTypeEnum = pgEnum("event_type", ["regional", "main", "online"]);
export const ticketTierEnum = pgEnum("ticket_tier", ["founders", "early_bird", "standard", "special", "promo"]);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone"),
  company: text("company"),
  title: text("title"),
  bio: text("bio"),
  headshotUrl: text("headshot_url"),
  role: userRoleEnum("role").notNull().default("attendee"),
  requirePasswordChange: boolean("require_password_change").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many, one }) => ({
  speakerProfile: one(speakers),
  purchases: many(purchases),
  applications: many(applications),
}));

export const events = pgTable("events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  city: text("city").notNull(),
  state: text("state").notNull(),
  venue: text("venue"),
  region: text("region"),
  eventType: eventTypeEnum("event_type").notNull().default("regional"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  startTime: text("start_time"),
  endTime: text("end_time"),
  hotelLink: text("hotel_link"),
  founderPrice: decimal("founder_price", { precision: 10, scale: 2 }).notNull(),
  earlyBirdPrice: decimal("early_bird_price", { precision: 10, scale: 2 }).notNull(),
  standardPrice: decimal("standard_price", { precision: 10, scale: 2 }).notNull(),
  specialPrice: decimal("special_price", { precision: 10, scale: 2 }),
  expectedAttendance: integer("expected_attendance").default(300),
  isPublished: boolean("is_published").default(false),
  zoomLink: text("zoom_link"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const eventsRelations = relations(events, ({ many }) => ({
  speakers: many(eventSpeakers),
  tickets: many(purchases),
  speakerAllocations: many(speakerAllocations),
}));

export const speakers = pgTable("speakers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull().unique(),
  speakerCode: text("speaker_code").notNull().unique(),
  presentationTitle: text("presentation_title"),
  presentationDescription: text("presentation_description"),
  presentationFile: text("presentation_file"),
  socialLinks: text("social_links"),
  speakingTopics: text("speaking_topics"),
  isActive: boolean("is_active").default(true),
  isFeatured: boolean("is_featured").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const speakersRelations = relations(speakers, ({ one, many }) => ({
  user: one(users, { fields: [speakers.userId], references: [users.id] }),
  allocations: many(speakerAllocations),
  codeAllocations: many(speakerCodeAllocations),
  attributions: many(purchaseAttributions),
  eventAssignments: many(eventSpeakers),
  assets: many(assets),
}));

export const eventSpeakers = pgTable("event_speakers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventId: varchar("event_id").references(() => events.id).notNull(),
  speakerId: varchar("speaker_id").references(() => speakers.id).notNull(),
  sessionTitle: text("session_title"),
  sessionTime: text("session_time"),
  sessionOrder: integer("session_order"),
  promoCode: text("promo_code"),
  maxRedemptions: integer("max_redemptions").default(15),
  timesRedeemed: integer("times_redeemed").default(0),
});

export const eventSpeakersRelations = relations(eventSpeakers, ({ one }) => ({
  event: one(events, { fields: [eventSpeakers.eventId], references: [events.id] }),
  speaker: one(speakers, { fields: [eventSpeakers.speakerId], references: [speakers.id] }),
}));

export const speakerAllocations = pgTable("speaker_allocations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  speakerId: varchar("speaker_id").references(() => speakers.id).notNull(),
  eventId: varchar("event_id").references(() => events.id).notNull(),
  totalAllocation: integer("total_allocation").notNull(),
  usedAllocation: integer("used_allocation").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const speakerAllocationsRelations = relations(speakerAllocations, ({ one }) => ({
  speaker: one(speakers, { fields: [speakerAllocations.speakerId], references: [speakers.id] }),
  event: one(events, { fields: [speakerAllocations.eventId], references: [events.id] }),
}));

// Global speaker code allocation tracking - tracks free tickets used across all events of a type
// Regional events: 15 free tickets total per speaker code
// Orlando (main) event: 25 free tickets per speaker code
export const speakerCodeAllocations = pgTable("speaker_code_allocations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  speakerId: varchar("speaker_id").references(() => speakers.id).notNull(),
  eventType: eventTypeEnum("event_type").notNull(), // 'regional' or 'main' (Orlando)
  totalAllocation: integer("total_allocation").notNull(), // 15 for regional, 25 for main
  usedAllocation: integer("used_allocation").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const speakerCodeAllocationsRelations = relations(speakerCodeAllocations, ({ one }) => ({
  speaker: one(speakers, { fields: [speakerCodeAllocations.speakerId], references: [speakers.id] }),
}));

export const purchases = pgTable("purchases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  eventId: varchar("event_id").references(() => events.id).notNull(),
  stripeSessionId: text("stripe_session_id"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  ticketTier: ticketTierEnum("ticket_tier").notNull(),
  quantity: integer("quantity").notNull().default(1),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  buyerEmail: text("buyer_email").notNull(),
  buyerName: text("buyer_name").notNull(),
  buyerFirstName: text("buyer_first_name"),
  buyerLastName: text("buyer_last_name"),
  isIncludedTicket: boolean("is_included_ticket").default(false),
  speakerCode: text("speaker_code"),
  status: text("status").default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const purchasesRelations = relations(purchases, ({ one }) => ({
  user: one(users, { fields: [purchases.userId], references: [users.id] }),
  event: one(events, { fields: [purchases.eventId], references: [events.id] }),
  attribution: one(purchaseAttributions),
}));

export const purchaseAttributions = pgTable("purchase_attributions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  purchaseId: varchar("purchase_id").references(() => purchases.id).notNull(),
  speakerId: varchar("speaker_id").references(() => speakers.id).notNull(),
  isIncludedTicket: boolean("is_included_ticket").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const purchaseAttributionsRelations = relations(purchaseAttributions, ({ one }) => ({
  purchase: one(purchases, { fields: [purchaseAttributions.purchaseId], references: [purchases.id] }),
  speaker: one(speakers, { fields: [purchaseAttributions.speakerId], references: [speakers.id] }),
}));

export const applications = pgTable("applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  applicationType: text("application_type").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  company: text("company"),
  title: text("title"),
  bio: text("bio"),
  website: text("website"),
  socialLinks: text("social_links"),
  message: text("message"),
  selectedEvents: text("selected_events"),
  status: applicationStatusEnum("status").default("pending"),
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  reviewNotes: text("review_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const applicationsRelations = relations(applications, ({ one, many }) => ({
  user: one(users, { fields: [applications.userId], references: [users.id] }),
  reviewer: one(users, { fields: [applications.reviewedBy], references: [users.id] }),
  eventAssignments: many(applicationEventAssignments),
}));

// Junction table for per-event application decisions
export const applicationEventAssignments = pgTable("application_event_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  applicationId: varchar("application_id").references(() => applications.id).notNull(),
  eventId: varchar("event_id").references(() => events.id).notNull(),
  status: eventDecisionStatusEnum("status").default("pending").notNull(),
  reviewerId: varchar("reviewer_id").references(() => users.id),
  reviewNotes: text("review_notes"),
  decidedAt: timestamp("decided_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const applicationEventAssignmentsRelations = relations(applicationEventAssignments, ({ one }) => ({
  application: one(applications, { fields: [applicationEventAssignments.applicationId], references: [applications.id] }),
  event: one(events, { fields: [applicationEventAssignments.eventId], references: [events.id] }),
  reviewer: one(users, { fields: [applicationEventAssignments.reviewerId], references: [users.id] }),
}));

export const assets = pgTable("assets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  fileUrl: text("file_url").notNull(),
  fileType: text("file_type"),
  category: text("category"),
  accessRoles: text("access_roles"),
  eventId: varchar("event_id").references(() => events.id),
  speakerId: varchar("speaker_id").references(() => speakers.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const assetsRelations = relations(assets, ({ one }) => ({
  event: one(events, { fields: [assets.eventId], references: [events.id] }),
  speaker: one(speakers, { fields: [assets.speakerId], references: [speakers.id] }),
}));

export const updates = pgTable("updates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  content: text("content").notNull(),
  targetRoles: text("target_roles"),
  eventId: varchar("event_id").references(() => events.id),
  isPublished: boolean("is_published").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const updatesRelations = relations(updates, ({ one }) => ({
  event: one(events, { fields: [updates.eventId], references: [events.id] }),
}));

export const auditLogs = pgTable("audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  action: text("action").notNull(),
  entityType: text("entity_type"),
  entityId: text("entity_id"),
  details: text("details"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Invitation tokens for gated registration
// Only approved applicants can register - they receive an invitation token via email
export const invitationTokens = pgTable("invitation_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull(),
  token: text("token").notNull().unique(),
  role: userRoleEnum("role").notNull(),
  applicationId: varchar("application_id").references(() => applications.id),
  hubspotContactId: text("hubspot_contact_id"),
  isUsed: boolean("is_used").default(false),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const invitationTokensRelations = relations(invitationTokens, ({ one }) => ({
  application: one(applications, { fields: [invitationTokens.applicationId], references: [applications.id] }),
}));

// Password reset tokens for forgot password functionality
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  isUsed: boolean("is_used").default(false),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const passwordResetTokensRelations = relations(passwordResetTokens, ({ one }) => ({
  user: one(users, { fields: [passwordResetTokens.userId], references: [users.id] }),
}));

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });

// Schema for admin creating users directly (without password - will be auto-generated)
export const adminCreateUserSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(100),
  lastName: z.string().min(1, "Last name is required").max(100),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional().nullable(),
  company: z.string().optional().nullable(),
  title: z.string().optional().nullable(),
  role: z.enum(["speaker", "exhibitor", "vendor", "partner", "admin", "potential_lead"], {
    errorMap: () => ({ message: "Role must be speaker, exhibitor, vendor, partner, admin, or potential_lead" }),
  }),
});
export type AdminCreateUser = z.infer<typeof adminCreateUserSchema>;

export const insertEventSchema = createInsertSchema(events).omit({ id: true, createdAt: true });
export const insertSpeakerSchema = createInsertSchema(speakers).omit({ id: true, createdAt: true });
export const insertEventSpeakerSchema = createInsertSchema(eventSpeakers).omit({ id: true });
export const insertSpeakerAllocationSchema = createInsertSchema(speakerAllocations).omit({ id: true, createdAt: true });
export const insertSpeakerCodeAllocationSchema = createInsertSchema(speakerCodeAllocations).omit({ id: true, createdAt: true });
export const insertPurchaseSchema = createInsertSchema(purchases).omit({ id: true, createdAt: true });
export const insertPurchaseAttributionSchema = createInsertSchema(purchaseAttributions).omit({ id: true, createdAt: true });
export const insertApplicationSchema = createInsertSchema(applications).omit({ id: true, createdAt: true, updatedAt: true });
export const insertApplicationEventAssignmentSchema = createInsertSchema(applicationEventAssignments).omit({ id: true, createdAt: true });
export const insertAssetSchema = createInsertSchema(assets).omit({ id: true, createdAt: true });
export const insertUpdateSchema = createInsertSchema(updates).omit({ id: true, createdAt: true });
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, createdAt: true });
export const insertInvitationTokenSchema = createInsertSchema(invitationTokens).omit({ id: true, createdAt: true });
export const insertPasswordResetTokenSchema = createInsertSchema(passwordResetTokens).omit({ id: true, createdAt: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Event = typeof events.$inferSelect;
export type InsertSpeaker = z.infer<typeof insertSpeakerSchema>;
export type Speaker = typeof speakers.$inferSelect;
export type InsertEventSpeaker = z.infer<typeof insertEventSpeakerSchema>;
export type EventSpeaker = typeof eventSpeakers.$inferSelect;
export type InsertSpeakerAllocation = z.infer<typeof insertSpeakerAllocationSchema>;
export type SpeakerAllocation = typeof speakerAllocations.$inferSelect;
export type InsertSpeakerCodeAllocation = z.infer<typeof insertSpeakerCodeAllocationSchema>;
export type SpeakerCodeAllocation = typeof speakerCodeAllocations.$inferSelect;
export type InsertPurchase = z.infer<typeof insertPurchaseSchema>;
export type Purchase = typeof purchases.$inferSelect;
export type InsertPurchaseAttribution = z.infer<typeof insertPurchaseAttributionSchema>;
export type PurchaseAttribution = typeof purchaseAttributions.$inferSelect;
export type InsertApplication = z.infer<typeof insertApplicationSchema>;
export type Application = typeof applications.$inferSelect;
export type InsertApplicationEventAssignment = z.infer<typeof insertApplicationEventAssignmentSchema>;
export type ApplicationEventAssignment = typeof applicationEventAssignments.$inferSelect;
export type InsertAsset = z.infer<typeof insertAssetSchema>;
export type Asset = typeof assets.$inferSelect;
export type InsertUpdate = z.infer<typeof insertUpdateSchema>;
export type Update = typeof updates.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertInvitationToken = z.infer<typeof insertInvitationTokenSchema>;
export type InvitationToken = typeof invitationTokens.$inferSelect;
export type InsertPasswordResetToken = z.infer<typeof insertPasswordResetTokenSchema>;
export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;

export const payoutTiers = [
  { minRegistrants: 30, payout: 3200 },
  { minRegistrants: 50, payout: 5525 },
  { minRegistrants: 75, payout: 9200 },
  { minRegistrants: 100, payout: 12500 },
] as const;

export function calculatePayoutTier(registrants: number): { tier: number; payout: number } | null {
  for (let i = payoutTiers.length - 1; i >= 0; i--) {
    if (registrants >= payoutTiers[i].minRegistrants) {
      return { tier: payoutTiers[i].minRegistrants, payout: payoutTiers[i].payout };
    }
  }
  return null;
}

export const events2026 = [
  { city: "Denver", state: "CO", region: "Mountain", date: "2026-05-08", type: "regional" },
  { city: "Dallas", state: "TX", region: "South Central", date: "2026-06-19", type: "regional" },
  { city: "Chicago", state: "IL", region: "Midwest", date: "2026-07-31", type: "regional" },
  { city: "Phoenix", state: "AZ", region: "Southwest", date: "2026-09-18", type: "regional" },
  { city: "Seattle", state: "WA", region: "Northwest", date: "2026-10-23", type: "regional" },
  { city: "Atlanta", state: "GA", region: "Southeast", date: "2026-12-04", type: "regional" },
  { city: "Orlando", state: "FL", region: "International", date: "2026-12-29", endDate: "2026-12-30", type: "main" },
] as const;

// Partner branding - stores logo and social links for exhibitors, vendors, and partners
export const partnerBranding = pgTable("partner_branding", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull().unique(),
  logoUrl: text("logo_url"),
  websiteUrl: text("website_url"),
  facebookUrl: text("facebook_url"),
  instagramUrl: text("instagram_url"),
  linkedinUrl: text("linkedin_url"),
  twitterUrl: text("twitter_url"),
  youtubeUrl: text("youtube_url"),
  displayOnWebsite: boolean("display_on_website").default(false),
  approvedForDisplay: boolean("approved_for_display").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const partnerBrandingRelations = relations(partnerBranding, ({ one }) => ({
  user: one(users, { fields: [partnerBranding.userId], references: [users.id] }),
}));

export const insertPartnerBrandingSchema = createInsertSchema(partnerBranding).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPartnerBranding = z.infer<typeof insertPartnerBrandingSchema>;
export type PartnerBranding = typeof partnerBranding.$inferSelect;

export const agendaItems = pgTable("agenda_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventId: varchar("event_id").references(() => events.id).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  speakerId: varchar("speaker_id").references(() => speakers.id),
  sortOrder: integer("sort_order").default(0),
  isBreak: boolean("is_break").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const agendaItemsRelations = relations(agendaItems, ({ one }) => ({
  event: one(events, { fields: [agendaItems.eventId], references: [events.id] }),
  speaker: one(speakers, { fields: [agendaItems.speakerId], references: [speakers.id] }),
}));

export const insertAgendaItemSchema = createInsertSchema(agendaItems).omit({ id: true, createdAt: true });
export type InsertAgendaItem = z.infer<typeof insertAgendaItemSchema>;
export type AgendaItem = typeof agendaItems.$inferSelect;

// Calculate ticket tier based on days until event
// Founder's Rate: 60+ days before event
// Early Bird Rate: 59-30 days before event
// Standard Rate: 29 days or less before event
export type TicketTierType = "founders" | "early_bird" | "standard";

export function calculateTicketTier(eventStartDate: Date, purchaseDate: Date = new Date()): TicketTierType {
  // Normalize both dates to midnight UTC to avoid timezone issues
  const eventDateOnly = new Date(Date.UTC(
    eventStartDate.getFullYear(), 
    eventStartDate.getMonth(), 
    eventStartDate.getDate()
  ));
  const purchaseDateOnly = new Date(Date.UTC(
    purchaseDate.getFullYear(), 
    purchaseDate.getMonth(), 
    purchaseDate.getDate()
  ));
  
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysUntilEvent = Math.floor((eventDateOnly.getTime() - purchaseDateOnly.getTime()) / msPerDay);
  
  if (daysUntilEvent >= 60) {
    return "founders";
  } else if (daysUntilEvent >= 30) {
    return "early_bird";
  } else {
    return "standard";
  }
}

export function getTicketPrice(event: { founderPrice: string | number; earlyBirdPrice: string | number; standardPrice: string | number }, tier: TicketTierType): number {
  switch (tier) {
    case "founders":
      return typeof event.founderPrice === 'string' ? parseFloat(event.founderPrice) : event.founderPrice;
    case "early_bird":
      return typeof event.earlyBirdPrice === 'string' ? parseFloat(event.earlyBirdPrice) : event.earlyBirdPrice;
    case "standard":
      return typeof event.standardPrice === 'string' ? parseFloat(event.standardPrice) : event.standardPrice;
    default:
      return typeof event.standardPrice === 'string' ? parseFloat(event.standardPrice) : event.standardPrice;
  }
}

export function getTicketTierLabel(tier: TicketTierType): string {
  switch (tier) {
    case "founders":
      return "Founder's Rate";
    case "early_bird":
      return "Early Bird Rate";
    case "standard":
      return "Standard Rate";
    default:
      return "Standard Rate";
  }
}
