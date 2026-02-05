import {
  users, events, speakers, eventSpeakers, speakerAllocations, speakerCodeAllocations, purchases,
  purchaseAttributions, applications, applicationEventAssignments, assets, updates, auditLogs, invitationTokens,
  passwordResetTokens, partnerBranding, agendaItems,
  type User, type InsertUser, type Event, type InsertEvent,
  type Speaker, type InsertSpeaker, type Application, type InsertApplication,
  type Purchase, type InsertPurchase, type Asset, type InsertAsset,
  type Update, type InsertUpdate, type SpeakerAllocation, type InsertSpeakerAllocation,
  type SpeakerCodeAllocation, type InsertSpeakerCodeAllocation,
  type PurchaseAttribution, type InsertPurchaseAttribution,
  type EventSpeaker, type InsertEventSpeaker, type AuditLog, type InsertAuditLog,
  type InvitationToken, type InsertInvitationToken,
  type PasswordResetToken, type InsertPasswordResetToken,
  type ApplicationEventAssignment, type InsertApplicationEventAssignment,
  type PartnerBranding, type InsertPartnerBranding,
  type AgendaItem, type InsertAgendaItem
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined>;
  updateUserPassword(id: string, password: string, clearRequirePasswordChange?: boolean): Promise<User | undefined>;
  updateUserProfile(id: string, data: { firstName: string; lastName: string; phone?: string | null; company?: string | null; title?: string | null; bio?: string | null }): Promise<User | undefined>;
  deleteUser(id: string): Promise<void>;
  
  getEvents(): Promise<Event[]>;
  getPublishedEvents(): Promise<Event[]>;
  getEvent(id: string): Promise<Event | undefined>;
  getEventBySlug(slug: string): Promise<Event | undefined>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: string, data: Partial<InsertEvent>): Promise<Event | undefined>;
  
  getSpeakers(): Promise<Speaker[]>;
  getAllSpeakers(): Promise<Speaker[]>;
  getSpeaker(id: string): Promise<Speaker | undefined>;
  getSpeakerByCode(code: string): Promise<Speaker | undefined>;
  getSpeakerByUserId(userId: string): Promise<Speaker | undefined>;
  createSpeaker(speaker: InsertSpeaker): Promise<Speaker>;
  updateSpeaker(id: string, data: Partial<InsertSpeaker>): Promise<Speaker | undefined>;
  getSpeakerSchedule(speakerId: string): Promise<any[]>;
  
  getEventSpeakers(): Promise<EventSpeaker[]>;
  getEventSpeakersByEvent(eventId: string): Promise<EventSpeaker[]>;
  getEventSpeakersBySpeaker(speakerId: string): Promise<EventSpeaker[]>;
  getEventSpeakerBySpeakerCodeAndEvent(speakerCode: string, eventId: string): Promise<EventSpeaker | undefined>;
  getEventSpeakerByPromoCode(promoCode: string): Promise<{ eventSpeaker: EventSpeaker; speaker: Speaker; event: Event } | undefined>;
  incrementEventSpeakerRedemptions(eventSpeakerId: string): Promise<EventSpeaker | undefined>;
  addEventSpeaker(assignment: InsertEventSpeaker): Promise<EventSpeaker>;
  removeEventSpeaker(speakerId: string, eventId: string): Promise<void>;
  getUsers(): Promise<User[]>;
  getUsersByRole(role: string): Promise<User[]>;
  
  getSpeakerAllocation(speakerId: string, eventId: string): Promise<SpeakerAllocation | undefined>;
  getSpeakerAllocations(speakerId?: string): Promise<SpeakerAllocation[]>;
  getAllSpeakerAllocations(): Promise<SpeakerAllocation[]>;
  createSpeakerAllocation(allocation: InsertSpeakerAllocation): Promise<SpeakerAllocation>;
  updateSpeakerAllocation(id: string, usedAllocation: number): Promise<SpeakerAllocation | undefined>;
  deleteSpeakerAllocation(speakerId: string, eventId: string): Promise<void>;
  
  getApplications(): Promise<Application[]>;
  getApplication(id: string): Promise<Application | undefined>;
  getApplicationWithEvents(id: string): Promise<{ application: Application; eventAssignments: ApplicationEventAssignment[] } | undefined>;
  createApplication(application: InsertApplication): Promise<Application>;
  updateApplicationStatus(id: string, status: string, reviewedBy: string, notes?: string): Promise<Application | undefined>;
  
  getApplicationEventAssignments(applicationId: string): Promise<ApplicationEventAssignment[]>;
  createApplicationEventAssignment(assignment: InsertApplicationEventAssignment): Promise<ApplicationEventAssignment>;
  updateApplicationEventDecision(id: string, status: string, reviewerId: string, notes?: string): Promise<ApplicationEventAssignment | undefined>;
  getApprovedEventsForApplication(applicationId: string): Promise<ApplicationEventAssignment[]>;
  getApprovedParticipantsForEvent(eventId: string): Promise<{ application: Application; assignment: ApplicationEventAssignment }[]>;
  
  getPurchases(): Promise<Purchase[]>;
  getPurchaseById(id: string): Promise<Purchase | undefined>;
  getPurchasesByEvent(eventId: string): Promise<Purchase[]>;
  getPurchasesBySpeakerCode(code: string): Promise<Purchase[]>;
  createPurchase(purchase: InsertPurchase): Promise<Purchase>;
  updatePurchaseStatus(id: string, status: string): Promise<Purchase | undefined>;
  
  createPurchaseAttribution(attribution: InsertPurchaseAttribution): Promise<PurchaseAttribution>;
  getAttributionsBySpeaker(speakerId: string): Promise<PurchaseAttribution[]>;
  getPurchaseAttributions(): Promise<PurchaseAttribution[]>;
  
  getAssets(): Promise<Asset[]>;
  getAssetsByCategory(category: string): Promise<Asset[]>;
  getAssetsBySpeaker(speakerId: string): Promise<Asset[]>;
  getAsset(id: string): Promise<Asset | undefined>;
  createAsset(asset: InsertAsset): Promise<Asset>;
  deleteAsset(id: string): Promise<void>;
  
  getUpdates(): Promise<Update[]>;
  createUpdate(update: InsertUpdate): Promise<Update>;
  
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  
  createInvitationToken(token: InsertInvitationToken): Promise<InvitationToken>;
  getInvitationToken(token: string): Promise<InvitationToken | undefined>;
  getInvitationTokenByEmail(email: string): Promise<InvitationToken | undefined>;
  markInvitationTokenUsed(id: string): Promise<InvitationToken | undefined>;
  
  // Speaker code allocation methods for free ticket tracking
  getSpeakerCodeAllocation(speakerId: string, eventType: 'regional' | 'main'): Promise<SpeakerCodeAllocation | undefined>;
  getOrCreateSpeakerCodeAllocation(speakerId: string, eventType: 'regional' | 'main'): Promise<SpeakerCodeAllocation>;
  incrementSpeakerCodeAllocation(speakerId: string, eventType: 'regional' | 'main'): Promise<SpeakerCodeAllocation>;
  getSpeakerCodeAllocationBySpeakerCode(speakerCode: string, eventType: 'regional' | 'main'): Promise<{ speaker: Speaker; allocation: SpeakerCodeAllocation } | undefined>;
  getAllSpeakerCodeAllocations(): Promise<SpeakerCodeAllocation[]>;
  
  // Stripe product/price lookup from synced stripe schema
  getStripePriceId(eventSlug: string, pricingTier: string): Promise<string | undefined>;
  
  // Password reset token methods
  createPasswordResetToken(data: { userId: string; token: string; expiresAt: Date }): Promise<PasswordResetToken>;
  getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined>;
  markPasswordResetTokenUsed(id: string): Promise<PasswordResetToken | undefined>;
  
  // Partner branding methods
  getPartnerBranding(userId: string): Promise<PartnerBranding | undefined>;
  getPartnerBrandingById(id: string): Promise<PartnerBranding | undefined>;
  createPartnerBranding(data: InsertPartnerBranding): Promise<PartnerBranding>;
  updatePartnerBranding(userId: string, data: Partial<InsertPartnerBranding>): Promise<PartnerBranding | undefined>;
  getApprovedPartnerBrandings(): Promise<(PartnerBranding & { user: { id: string; firstName: string; lastName: string; company: string | null; role: string } })[]>;
  getAllPartnerBrandings(): Promise<(PartnerBranding & { user: { id: string; firstName: string; lastName: string; company: string | null; role: string } })[]>;
  getPartnerUsers(): Promise<User[]>;
  
  getAgendaItemsByEvent(eventId: string): Promise<AgendaItem[]>;
  getAgendaItem(id: string): Promise<AgendaItem | undefined>;
  createAgendaItem(item: InsertAgendaItem): Promise<AgendaItem>;
  updateAgendaItem(id: string, data: Partial<InsertAgendaItem>): Promise<AgendaItem | undefined>;
  deleteAgendaItem(id: string): Promise<void>;
  
  getFeaturedSpeakers(): Promise<{ speaker: Speaker; user: { id: string; firstName: string; lastName: string; title: string | null; company: string | null; headshotUrl: string | null } }[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    // Normalize email to lowercase for case-insensitive lookups
    const normalizedEmail = email.toLowerCase().trim();
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    // Normalize email to lowercase when creating users
    const normalizedUser = {
      ...insertUser,
      email: insertUser.email.toLowerCase().trim()
    };
    const [user] = await db.insert(users).values(normalizedUser).returning();
    return user;
  }

  async updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined> {
    // Normalize email to lowercase if email is being updated
    const normalizedData = data.email 
      ? { ...data, email: data.email.toLowerCase().trim() }
      : data;
    const [user] = await db.update(users).set(normalizedData).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  async updateUserPassword(id: string, password: string, clearRequirePasswordChange: boolean = false): Promise<User | undefined> {
    const updateData: any = { password };
    if (clearRequirePasswordChange) {
      updateData.requirePasswordChange = false;
    }
    const [user] = await db.update(users).set(updateData).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  async updateUserProfile(id: string, data: { firstName: string; lastName: string; phone?: string | null; company?: string | null; title?: string | null; bio?: string | null }): Promise<User | undefined> {
    const [user] = await db.update(users).set({
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      company: data.company,
      title: data.title,
      bio: data.bio,
    }).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  async deleteUser(id: string): Promise<void> {
    // Get user and speaker info first before deleting anything
    const user = await this.getUser(id);
    const speaker = await this.getSpeakerByUserId(id);
    
    // Delete speaker-related records first (before deleting speaker)
    if (speaker) {
      // Delete dependent records before the speaker record
      await db.delete(speakerAllocations).where(eq(speakerAllocations.speakerId, speaker.id));
      await db.delete(purchaseAttributions).where(eq(purchaseAttributions.speakerId, speaker.id));
      await db.delete(eventSpeakers).where(eq(eventSpeakers.speakerId, speaker.id));
      // Now delete the speaker record
      await db.delete(speakers).where(eq(speakers.id, speaker.id));
    }
    
    // Delete invitation tokens for this email
    if (user) {
      await db.delete(invitationTokens).where(eq(invitationTokens.email, user.email));
    }
    
    // Delete user last
    await db.delete(users).where(eq(users.id, id));
  }

  async getEvents(): Promise<Event[]> {
    return db.select().from(events).orderBy(events.startDate);
  }

  async getPublishedEvents(): Promise<Event[]> {
    return db.select().from(events).where(eq(events.isPublished, true)).orderBy(events.startDate);
  }

  async getEvent(id: string): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, id));
    return event || undefined;
  }

  async getEventBySlug(slug: string): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.slug, slug));
    return event || undefined;
  }

  async createEvent(insertEvent: InsertEvent): Promise<Event> {
    const [event] = await db.insert(events).values(insertEvent).returning();
    return event;
  }

  async updateEvent(id: string, data: Partial<InsertEvent>): Promise<Event | undefined> {
    const [event] = await db.update(events).set(data).where(eq(events.id, id)).returning();
    return event || undefined;
  }

  async getSpeakers(): Promise<Speaker[]> {
    // Only returns active/visible speakers - used for public pages
    return db.select().from(speakers).where(eq(speakers.isActive, true));
  }

  async getAllSpeakers(): Promise<Speaker[]> {
    // Returns ALL speakers regardless of visibility - used for admin pages
    return db.select().from(speakers);
  }

  async getSpeaker(id: string): Promise<Speaker | undefined> {
    const [speaker] = await db.select().from(speakers).where(eq(speakers.id, id));
    return speaker || undefined;
  }

  async getSpeakerByCode(code: string): Promise<Speaker | undefined> {
    const [speaker] = await db.select().from(speakers).where(eq(speakers.speakerCode, code));
    return speaker || undefined;
  }

  async getSpeakerByUserId(userId: string): Promise<Speaker | undefined> {
    const [speaker] = await db.select().from(speakers).where(eq(speakers.userId, userId));
    return speaker || undefined;
  }

  async createSpeaker(insertSpeaker: InsertSpeaker): Promise<Speaker> {
    const [speaker] = await db.insert(speakers).values(insertSpeaker).returning();
    return speaker;
  }

  async updateSpeaker(id: string, data: Partial<InsertSpeaker>): Promise<Speaker | undefined> {
    const [speaker] = await db.update(speakers).set(data).where(eq(speakers.id, id)).returning();
    return speaker || undefined;
  }

  async getSpeakerSchedule(speakerId: string): Promise<any[]> {
    // Get all event assignments for this speaker
    const assignments = await db.select({
      eventId: eventSpeakers.eventId,
      sessionTitle: eventSpeakers.sessionTitle,
      sessionTime: eventSpeakers.sessionTime,
      sessionOrder: eventSpeakers.sessionOrder,
      eventName: events.name,
      city: events.city,
      state: events.state,
      venue: events.venue,
      startDate: events.startDate,
      endDate: events.endDate,
    })
    .from(eventSpeakers)
    .innerJoin(events, eq(eventSpeakers.eventId, events.id))
    .where(eq(eventSpeakers.speakerId, speakerId))
    .orderBy(events.startDate);
    
    return assignments;
  }

  async getEventSpeakers(): Promise<EventSpeaker[]> {
    return db.select().from(eventSpeakers);
  }

  async getEventSpeakersByEvent(eventId: string): Promise<EventSpeaker[]> {
    return db.select().from(eventSpeakers).where(eq(eventSpeakers.eventId, eventId));
  }

  async getEventSpeakersBySpeaker(speakerId: string): Promise<EventSpeaker[]> {
    return db.select().from(eventSpeakers).where(eq(eventSpeakers.speakerId, speakerId));
  }

  async getEventSpeakerBySpeakerCodeAndEvent(speakerCode: string, eventId: string): Promise<EventSpeaker | undefined> {
    // Find speaker by code, then find their assignment to this event
    const speaker = await this.getSpeakerByCode(speakerCode);
    if (!speaker) return undefined;
    
    const [assignment] = await db.select().from(eventSpeakers)
      .where(and(
        eq(eventSpeakers.speakerId, speaker.id),
        eq(eventSpeakers.eventId, eventId)
      ));
    return assignment || undefined;
  }

  async getEventSpeakerByPromoCode(promoCode: string): Promise<{ eventSpeaker: EventSpeaker; speaker: Speaker; event: Event } | undefined> {
    // Look up event speaker assignment by promo code (case-insensitive)
    const [result] = await db.select({
      eventSpeaker: eventSpeakers,
      speaker: speakers,
      event: events,
    })
    .from(eventSpeakers)
    .innerJoin(speakers, eq(eventSpeakers.speakerId, speakers.id))
    .innerJoin(events, eq(eventSpeakers.eventId, events.id))
    .where(sql`LOWER(${eventSpeakers.promoCode}) = LOWER(${promoCode})`);
    
    if (!result) return undefined;
    return result;
  }

  async incrementEventSpeakerRedemptions(eventSpeakerId: string): Promise<EventSpeaker | undefined> {
    const [updated] = await db.update(eventSpeakers)
      .set({
        timesRedeemed: sql`COALESCE(${eventSpeakers.timesRedeemed}, 0) + 1`,
      })
      .where(eq(eventSpeakers.id, eventSpeakerId))
      .returning();
    return updated || undefined;
  }

  async addEventSpeaker(assignment: InsertEventSpeaker): Promise<EventSpeaker> {
    // Check if assignment already exists
    const [existing] = await db.select().from(eventSpeakers)
      .where(and(
        eq(eventSpeakers.speakerId, assignment.speakerId),
        eq(eventSpeakers.eventId, assignment.eventId)
      ));
    
    if (existing) {
      // Update promo code fields if being provided
      if (assignment.promoCode || assignment.maxRedemptions !== undefined) {
        const [updated] = await db.update(eventSpeakers)
          .set({
            promoCode: assignment.promoCode ?? existing.promoCode,
            maxRedemptions: assignment.maxRedemptions ?? existing.maxRedemptions,
          })
          .where(eq(eventSpeakers.id, existing.id))
          .returning();
        return updated;
      }
      return existing;
    }
    
    const [eventSpeaker] = await db.insert(eventSpeakers).values(assignment).returning();
    return eventSpeaker;
  }

  async removeEventSpeaker(speakerId: string, eventId: string): Promise<void> {
    await db.delete(eventSpeakers)
      .where(and(
        eq(eventSpeakers.speakerId, speakerId),
        eq(eventSpeakers.eventId, eventId)
      ));
  }

  async getUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getUsersByRole(role: string): Promise<User[]> {
    return db.select().from(users).where(eq(users.role, role)).orderBy(desc(users.createdAt));
  }

  async getSpeakerAllocation(speakerId: string, eventId: string): Promise<SpeakerAllocation | undefined> {
    const [allocation] = await db.select().from(speakerAllocations)
      .where(and(
        eq(speakerAllocations.speakerId, speakerId),
        eq(speakerAllocations.eventId, eventId)
      ));
    return allocation || undefined;
  }

  async getSpeakerAllocations(speakerId?: string): Promise<SpeakerAllocation[]> {
    if (speakerId) {
      return db.select().from(speakerAllocations)
        .where(eq(speakerAllocations.speakerId, speakerId));
    }
    return db.select().from(speakerAllocations);
  }

  async getAllSpeakerAllocations(): Promise<SpeakerAllocation[]> {
    return db.select().from(speakerAllocations);
  }

  async createSpeakerAllocation(insertAllocation: InsertSpeakerAllocation): Promise<SpeakerAllocation> {
    const [allocation] = await db.insert(speakerAllocations).values(insertAllocation).returning();
    return allocation;
  }

  async updateSpeakerAllocation(id: string, usedAllocation: number): Promise<SpeakerAllocation | undefined> {
    const [allocation] = await db.update(speakerAllocations)
      .set({ usedAllocation })
      .where(eq(speakerAllocations.id, id))
      .returning();
    return allocation || undefined;
  }

  async deleteSpeakerAllocation(speakerId: string, eventId: string): Promise<void> {
    await db.delete(speakerAllocations)
      .where(and(
        eq(speakerAllocations.speakerId, speakerId),
        eq(speakerAllocations.eventId, eventId)
      ));
  }

  async getApplications(): Promise<Application[]> {
    return db.select().from(applications).orderBy(desc(applications.createdAt));
  }

  async getApplication(id: string): Promise<Application | undefined> {
    const [application] = await db.select().from(applications).where(eq(applications.id, id));
    return application || undefined;
  }

  async createApplication(insertApplication: InsertApplication): Promise<Application> {
    // Normalize email to lowercase when creating applications
    const normalizedApplication = {
      ...insertApplication,
      email: insertApplication.email.toLowerCase().trim()
    };
    const [application] = await db.insert(applications).values(normalizedApplication).returning();
    return application;
  }

  async updateApplicationStatus(id: string, status: string, reviewedBy: string, notes?: string): Promise<Application | undefined> {
    const [application] = await db.update(applications)
      .set({ 
        status: status as any,
        reviewedBy,
        reviewNotes: notes,
        updatedAt: new Date()
      })
      .where(eq(applications.id, id))
      .returning();
    return application || undefined;
  }

  async getApplicationWithEvents(id: string): Promise<{ application: Application; eventAssignments: ApplicationEventAssignment[] } | undefined> {
    const application = await this.getApplication(id);
    if (!application) return undefined;
    
    const eventAssignments = await this.getApplicationEventAssignments(id);
    return { application, eventAssignments };
  }

  async getApplicationEventAssignments(applicationId: string): Promise<ApplicationEventAssignment[]> {
    return db.select().from(applicationEventAssignments)
      .where(eq(applicationEventAssignments.applicationId, applicationId))
      .orderBy(applicationEventAssignments.createdAt);
  }

  async createApplicationEventAssignment(assignment: InsertApplicationEventAssignment): Promise<ApplicationEventAssignment> {
    const [created] = await db.insert(applicationEventAssignments).values(assignment).returning();
    return created;
  }

  async updateApplicationEventDecision(id: string, status: string, reviewerId: string, notes?: string): Promise<ApplicationEventAssignment | undefined> {
    const [assignment] = await db.update(applicationEventAssignments)
      .set({
        status: status as any,
        reviewerId,
        reviewNotes: notes,
        decidedAt: new Date()
      })
      .where(eq(applicationEventAssignments.id, id))
      .returning();
    return assignment || undefined;
  }

  async getApprovedEventsForApplication(applicationId: string): Promise<ApplicationEventAssignment[]> {
    return db.select().from(applicationEventAssignments)
      .where(and(
        eq(applicationEventAssignments.applicationId, applicationId),
        eq(applicationEventAssignments.status, 'approved')
      ));
  }

  async getApprovedParticipantsForEvent(eventId: string): Promise<{ application: Application; assignment: ApplicationEventAssignment }[]> {
    const assignments = await db.select().from(applicationEventAssignments)
      .where(and(
        eq(applicationEventAssignments.eventId, eventId),
        eq(applicationEventAssignments.status, 'approved')
      ));
    
    const results: { application: Application; assignment: ApplicationEventAssignment }[] = [];
    
    for (const assignment of assignments) {
      const application = await this.getApplication(assignment.applicationId);
      if (application) {
        results.push({ application, assignment });
      }
    }
    
    return results;
  }

  async getPurchases(): Promise<Purchase[]> {
    return db.select().from(purchases).orderBy(desc(purchases.createdAt));
  }

  async getPurchaseById(id: string): Promise<Purchase | undefined> {
    const [purchase] = await db.select().from(purchases).where(eq(purchases.id, id));
    return purchase || undefined;
  }

  async getPurchasesByEvent(eventId: string): Promise<Purchase[]> {
    return db.select().from(purchases).where(eq(purchases.eventId, eventId)).orderBy(desc(purchases.createdAt));
  }

  async getPurchasesBySpeakerCode(code: string): Promise<Purchase[]> {
    return db.select().from(purchases).where(eq(purchases.speakerCode, code)).orderBy(desc(purchases.createdAt));
  }

  async createPurchase(insertPurchase: InsertPurchase): Promise<Purchase> {
    // Normalize email to lowercase when creating purchases
    const normalizedPurchase = {
      ...insertPurchase,
      buyerEmail: insertPurchase.buyerEmail.toLowerCase().trim()
    };
    const [purchase] = await db.insert(purchases).values(normalizedPurchase).returning();
    return purchase;
  }

  async updatePurchaseStatus(id: string, status: string): Promise<Purchase | undefined> {
    const [purchase] = await db.update(purchases)
      .set({ status })
      .where(eq(purchases.id, id))
      .returning();
    return purchase || undefined;
  }

  async createPurchaseAttribution(insertAttribution: InsertPurchaseAttribution): Promise<PurchaseAttribution> {
    const [attribution] = await db.insert(purchaseAttributions).values(insertAttribution).returning();
    return attribution;
  }

  async getAttributionsBySpeaker(speakerId: string): Promise<PurchaseAttribution[]> {
    return db.select().from(purchaseAttributions)
      .where(eq(purchaseAttributions.speakerId, speakerId))
      .orderBy(desc(purchaseAttributions.createdAt));
  }

  async getPurchaseAttributions(): Promise<PurchaseAttribution[]> {
    return db.select().from(purchaseAttributions);
  }

  async getAssets(): Promise<Asset[]> {
    return db.select().from(assets).orderBy(desc(assets.createdAt));
  }

  async getAssetsByCategory(category: string): Promise<Asset[]> {
    return db.select().from(assets).where(eq(assets.category, category)).orderBy(desc(assets.createdAt));
  }

  async getAssetsBySpeaker(speakerId: string): Promise<Asset[]> {
    return db.select().from(assets).where(eq(assets.speakerId, speakerId)).orderBy(desc(assets.createdAt));
  }

  async getAsset(id: string): Promise<Asset | undefined> {
    const [asset] = await db.select().from(assets).where(eq(assets.id, id));
    return asset || undefined;
  }

  async createAsset(insertAsset: InsertAsset): Promise<Asset> {
    const [asset] = await db.insert(assets).values(insertAsset).returning();
    return asset;
  }

  async deleteAsset(id: string): Promise<void> {
    await db.delete(assets).where(eq(assets.id, id));
  }

  async getUpdates(): Promise<Update[]> {
    return db.select().from(updates).where(eq(updates.isPublished, true)).orderBy(desc(updates.createdAt));
  }

  async createUpdate(insertUpdate: InsertUpdate): Promise<Update> {
    const [update] = await db.insert(updates).values(insertUpdate).returning();
    return update;
  }

  async createAuditLog(insertLog: InsertAuditLog): Promise<AuditLog> {
    const [log] = await db.insert(auditLogs).values(insertLog).returning();
    return log;
  }

  async createInvitationToken(insertToken: InsertInvitationToken): Promise<InvitationToken> {
    // Normalize email to lowercase when creating invitation tokens
    const normalizedToken = {
      ...insertToken,
      email: insertToken.email.toLowerCase().trim()
    };
    const [token] = await db.insert(invitationTokens).values(normalizedToken).returning();
    return token;
  }

  async getInvitationToken(token: string): Promise<InvitationToken | undefined> {
    const [invitation] = await db.select().from(invitationTokens)
      .where(eq(invitationTokens.token, token));
    return invitation || undefined;
  }

  async getInvitationTokenByEmail(email: string): Promise<InvitationToken | undefined> {
    // Normalize email to lowercase for case-insensitive lookups
    const normalizedEmail = email.toLowerCase().trim();
    const [invitation] = await db.select().from(invitationTokens)
      .where(and(
        eq(invitationTokens.email, normalizedEmail),
        eq(invitationTokens.isUsed, false)
      ))
      .orderBy(desc(invitationTokens.createdAt));
    return invitation || undefined;
  }

  async markInvitationTokenUsed(id: string): Promise<InvitationToken | undefined> {
    const [token] = await db.update(invitationTokens)
      .set({ isUsed: true })
      .where(eq(invitationTokens.id, id))
      .returning();
    return token || undefined;
  }

  // Speaker code allocation methods for free ticket tracking
  // Regional events: 15 free tickets per speaker code
  // Main (Orlando) event: 25 free tickets per speaker code
  
  async getSpeakerCodeAllocation(speakerId: string, eventType: 'regional' | 'main'): Promise<SpeakerCodeAllocation | undefined> {
    const [allocation] = await db.select().from(speakerCodeAllocations)
      .where(and(
        eq(speakerCodeAllocations.speakerId, speakerId),
        eq(speakerCodeAllocations.eventType, eventType)
      ));
    return allocation || undefined;
  }

  async getOrCreateSpeakerCodeAllocation(speakerId: string, eventType: 'regional' | 'main'): Promise<SpeakerCodeAllocation> {
    // Check if allocation exists
    const existing = await this.getSpeakerCodeAllocation(speakerId, eventType);
    if (existing) return existing;
    
    // Create new allocation with appropriate limits
    const totalAllocation = eventType === 'regional' ? 15 : 25;
    const [allocation] = await db.insert(speakerCodeAllocations).values({
      speakerId,
      eventType,
      totalAllocation,
      usedAllocation: 0
    }).returning();
    return allocation;
  }

  async incrementSpeakerCodeAllocation(speakerId: string, eventType: 'regional' | 'main'): Promise<SpeakerCodeAllocation> {
    // Get or create the allocation first
    const allocation = await this.getOrCreateSpeakerCodeAllocation(speakerId, eventType);
    
    // Increment used allocation
    const [updated] = await db.update(speakerCodeAllocations)
      .set({ usedAllocation: allocation.usedAllocation + 1 })
      .where(eq(speakerCodeAllocations.id, allocation.id))
      .returning();
    return updated;
  }

  async getSpeakerCodeAllocationBySpeakerCode(speakerCode: string, eventType: 'regional' | 'main'): Promise<{ speaker: Speaker; allocation: SpeakerCodeAllocation } | undefined> {
    // First find the speaker by code
    const speaker = await this.getSpeakerByCode(speakerCode);
    if (!speaker) return undefined;
    
    // Get or create the allocation for this speaker and event type
    const allocation = await this.getOrCreateSpeakerCodeAllocation(speaker.id, eventType);
    return { speaker, allocation };
  }

  async getAllSpeakerCodeAllocations(): Promise<SpeakerCodeAllocation[]> {
    return await db.select().from(speakerCodeAllocations);
  }

  // Look up Stripe price ID from synced stripe.prices table
  // Products/prices are created via seed script and synced via webhooks
  // Falls back to direct Stripe API lookup if database doesn't have the data
  async getStripePriceId(eventSlug: string, pricingTier: string): Promise<string | undefined> {
    // First try the synced stripe.prices table joined with stripe.products
    const result = await db.execute(sql`
      SELECT pr.id as price_id
      FROM stripe.prices pr
      JOIN stripe.products p ON pr.product = p.id
      WHERE p.active = true
        AND pr.active = true
        AND p.metadata->>'event_slug' = ${eventSlug}
        AND p.metadata->>'pricing_tier' = ${pricingTier}
      LIMIT 1
    `);
    
    if (result.rows.length > 0) {
      return (result.rows[0] as any).price_id;
    }
    
    // Fallback: query Stripe API directly if database doesn't have the data
    try {
      const { getUncachableStripeClient } = await import('./stripeClient');
      const stripe = await getUncachableStripeClient();
      
      // Search for product by metadata
      const products = await stripe.products.search({
        query: `active:'true' AND metadata['event_slug']:'${eventSlug}' AND metadata['pricing_tier']:'${pricingTier}'`,
        limit: 1,
      });
      
      if (products.data.length > 0) {
        const product = products.data[0];
        // Get the default price for this product
        if (product.default_price) {
          return typeof product.default_price === 'string' 
            ? product.default_price 
            : product.default_price.id;
        }
        // Or get the first active price
        const prices = await stripe.prices.list({
          product: product.id,
          active: true,
          limit: 1,
        });
        if (prices.data.length > 0) {
          return prices.data[0].id;
        }
      }
    } catch (error) {
      console.error('Error fetching price from Stripe API:', error);
    }
    
    return undefined;
  }

  // Password reset token methods
  async createPasswordResetToken(data: { userId: string; token: string; expiresAt: Date }): Promise<PasswordResetToken> {
    const [token] = await db.insert(passwordResetTokens).values({
      userId: data.userId,
      token: data.token,
      expiresAt: data.expiresAt,
    }).returning();
    return token;
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    const [resetToken] = await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.token, token));
    return resetToken || undefined;
  }

  async markPasswordResetTokenUsed(id: string): Promise<PasswordResetToken | undefined> {
    const [token] = await db.update(passwordResetTokens)
      .set({ isUsed: true })
      .where(eq(passwordResetTokens.id, id))
      .returning();
    return token || undefined;
  }

  // Partner branding methods
  async getPartnerBranding(userId: string): Promise<PartnerBranding | undefined> {
    const [branding] = await db.select().from(partnerBranding).where(eq(partnerBranding.userId, userId));
    return branding || undefined;
  }

  async getPartnerBrandingById(id: string): Promise<PartnerBranding | undefined> {
    const [branding] = await db.select().from(partnerBranding).where(eq(partnerBranding.id, id));
    return branding || undefined;
  }

  async createPartnerBranding(data: InsertPartnerBranding): Promise<PartnerBranding> {
    const [branding] = await db.insert(partnerBranding).values(data).returning();
    return branding;
  }

  async updatePartnerBranding(userId: string, data: Partial<InsertPartnerBranding>): Promise<PartnerBranding | undefined> {
    const [branding] = await db.update(partnerBranding)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(partnerBranding.userId, userId))
      .returning();
    return branding || undefined;
  }

  async getApprovedPartnerBrandings(): Promise<(PartnerBranding & { user: { id: string; firstName: string; lastName: string; company: string | null; role: string } })[]> {
    const results = await db.select({
      branding: partnerBranding,
      user: {
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        company: users.company,
        role: users.role,
      },
    })
    .from(partnerBranding)
    .innerJoin(users, eq(partnerBranding.userId, users.id))
    .where(and(
      eq(partnerBranding.displayOnWebsite, true),
      eq(partnerBranding.approvedForDisplay, true)
    ));
    
    return results.map(r => ({ ...r.branding, user: r.user }));
  }

  async getAllPartnerBrandings(): Promise<(PartnerBranding & { user: { id: string; firstName: string; lastName: string; company: string | null; role: string } })[]> {
    const results = await db.select({
      branding: partnerBranding,
      user: {
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        company: users.company,
        role: users.role,
      },
    })
    .from(partnerBranding)
    .innerJoin(users, eq(partnerBranding.userId, users.id));
    
    return results.map(r => ({ ...r.branding, user: r.user }));
  }

  async getPartnerUsers(): Promise<User[]> {
    return await db.select().from(users).where(
      sql`${users.role} IN ('partner', 'exhibitor', 'vendor')`
    );
  }

  async getAgendaItemsByEvent(eventId: string): Promise<AgendaItem[]> {
    return db.select().from(agendaItems).where(eq(agendaItems.eventId, eventId)).orderBy(agendaItems.sortOrder);
  }

  async getAgendaItem(id: string): Promise<AgendaItem | undefined> {
    const [item] = await db.select().from(agendaItems).where(eq(agendaItems.id, id));
    return item || undefined;
  }

  async createAgendaItem(item: InsertAgendaItem): Promise<AgendaItem> {
    const [created] = await db.insert(agendaItems).values(item).returning();
    return created;
  }

  async updateAgendaItem(id: string, data: Partial<InsertAgendaItem>): Promise<AgendaItem | undefined> {
    const [updated] = await db.update(agendaItems).set(data).where(eq(agendaItems.id, id)).returning();
    return updated || undefined;
  }

  async deleteAgendaItem(id: string): Promise<void> {
    await db.delete(agendaItems).where(eq(agendaItems.id, id));
  }

  async getFeaturedSpeakers(): Promise<{ speaker: Speaker; user: { id: string; firstName: string; lastName: string; title: string | null; company: string | null; headshotUrl: string | null } }[]> {
    const results = await db.select({
      speaker: speakers,
      user: {
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        title: users.title,
        company: users.company,
        headshotUrl: users.headshotUrl,
      },
    })
    .from(speakers)
    .innerJoin(users, eq(speakers.userId, users.id))
    .where(and(eq(speakers.isFeatured, true), eq(speakers.isActive, true)));
    
    return results;
  }
}

export const storage = new DatabaseStorage();
