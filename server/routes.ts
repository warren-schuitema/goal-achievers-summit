import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import { eventSpeakers } from "@shared/schema";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { 
  insertApplicationSchema, insertUserSchema, adminCreateUserSchema,
  calculatePayoutTier, events2026, insertPartnerBrandingSchema, insertAgendaItemSchema
} from "@shared/schema";
import bcrypt from "bcryptjs";
import { getUncachableStripeClient, getStripePublishableKey } from "./stripeClient";
import { sendApplicationNotification, sendApplicationConfirmation, sendInvitationEmail, sendPortalWelcomeEmail, sendPasswordResetEmail, sendApplicationRejectionEmail } from "./email";
import { syncEventDecisionsToHubSpot } from "./hubspot";
import crypto from "crypto";
import { registerObjectStorageRoutes, ObjectStorageService, ObjectNotFoundError } from "./replit_integrations/object_storage";
import { seedProductionData } from "./seed-production";

declare module "express-session" {
  interface SessionData {
    userId?: string;
    role?: string;
  }
}

type AuthenticatedRequest = Request & {
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  };
};

const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.session?.userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
};

const requireRole = (...roles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    if (!roles.includes(req.session.role || "")) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  };
};

// Simple in-memory rate limiting for checkout endpoint
const checkoutRateLimiter = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX = 15; // 15 requests per minute per IP (allows for retries and multi-step checkout)

const checkoutRateLimit = (req: Request, res: Response, next: NextFunction) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  
  const record = checkoutRateLimiter.get(clientIp);
  
  if (!record || now > record.resetTime) {
    checkoutRateLimiter.set(clientIp, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return next();
  }
  
  if (record.count >= RATE_LIMIT_MAX) {
    return res.status(429).json({ error: "Too many checkout requests. Please try again in a minute." });
  }
  
  record.count++;
  next();
};

// Checkout challenge system - simple math challenge to prevent automated abuse
const CHALLENGE_EXPIRY = 5 * 60 * 1000; // 5 minutes
const checkoutChallenges = new Map<string, { answer: number; expiresAt: number }>();

function generateChallenge(): { challengeId: string; question: string } {
  const a = Math.floor(Math.random() * 10) + 1;
  const b = Math.floor(Math.random() * 10) + 1;
  const answer = a + b;
  
  const challengeId = Math.random().toString(36).substring(2) + Date.now().toString(36);
  checkoutChallenges.set(challengeId, { answer, expiresAt: Date.now() + CHALLENGE_EXPIRY });
  
  // Clean up expired challenges
  if (checkoutChallenges.size > 500) {
    const now = Date.now();
    for (const [key, value] of checkoutChallenges.entries()) {
      if (value.expiresAt < now) {
        checkoutChallenges.delete(key);
      }
    }
  }
  
  return { challengeId, question: `What is ${a} + ${b}?` };
}

function validateChallenge(challengeId: string, answer: number): boolean {
  const challenge = checkoutChallenges.get(challengeId);
  if (!challenge) return false;
  
  checkoutChallenges.delete(challengeId); // Single use
  
  if (Date.now() > challenge.expiresAt) return false;
  return challenge.answer === answer;
}

// Checkout intent tokens for secure checkout flow
// Tokens expire after 15 minutes
const CHECKOUT_INTENT_EXPIRY = 15 * 60 * 1000; // 15 minutes
const checkoutIntentTokens = new Map<string, { eventId: string; ticketTier: string; expiresAt: number }>();

function generateCheckoutIntent(eventId: string, ticketTier: string): string {
  const nonce = Math.random().toString(36).substring(2) + Date.now().toString(36);
  const expiresAt = Date.now() + CHECKOUT_INTENT_EXPIRY;
  
  checkoutIntentTokens.set(nonce, { eventId, ticketTier, expiresAt });
  
  // Clean up expired tokens periodically
  if (checkoutIntentTokens.size > 1000) {
    const now = Date.now();
    for (const [key, value] of checkoutIntentTokens.entries()) {
      if (value.expiresAt < now) {
        checkoutIntentTokens.delete(key);
      }
    }
  }
  
  return nonce;
}

function validateCheckoutIntent(token: string, eventId: string, ticketTier: string): boolean {
  const intent = checkoutIntentTokens.get(token);
  if (!intent) return false;
  
  if (Date.now() > intent.expiresAt) {
    checkoutIntentTokens.delete(token);
    return false;
  }
  
  if (intent.eventId !== eventId || intent.ticketTier !== ticketTier) {
    return false;
  }
  
  // Token is valid - delete it to prevent reuse
  checkoutIntentTokens.delete(token);
  return true;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Health check endpoint - doesn't depend on database
  app.get("/api/health", (req: Request, res: Response) => {
    res.json({ 
      status: "ok", 
      timestamp: new Date().toISOString(),
      env: process.env.NODE_ENV || "development",
      hasDbUrl: !!process.env.DATABASE_URL,
      hasSessionSecret: !!process.env.SESSION_SECRET,
      hasBootstrapToken: !!process.env.PRODUCTION_BOOTSTRAP_TOKEN
    });
  });

  // Database health check - tests actual DB connection
  app.get("/api/health/db", async (req: Request, res: Response) => {
    try {
      const users = await storage.getUsers();
      const events = await storage.getEvents();
      res.json({ 
        status: "ok",
        userCount: users.length,
        eventCount: events.length,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ 
        status: "error",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString()
      });
    }
  });

  // Register object storage routes for file uploads
  registerObjectStorageRoutes(app);

  // Validate invitation token before registration
  app.get("/api/auth/validate-invitation", async (req: Request, res: Response) => {
    try {
      const { token } = req.query;
      
      if (!token || typeof token !== 'string') {
        return res.status(400).json({ error: "Invalid invitation token" });
      }

      const invitation = await storage.getInvitationToken(token);
      
      if (!invitation) {
        return res.status(404).json({ error: "Invitation not found" });
      }

      if (invitation.isUsed) {
        return res.status(400).json({ error: "This invitation has already been used" });
      }

      if (new Date() > invitation.expiresAt) {
        return res.status(400).json({ error: "This invitation has expired" });
      }

      res.json({
        valid: true,
        email: invitation.email,
        role: invitation.role,
      });
    } catch (error) {
      console.error("Invitation validation error:", error);
      res.status(500).json({ error: "Failed to validate invitation" });
    }
  });

  // Registration requires a valid invitation token
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const { email, password, firstName, lastName, invitationToken } = req.body;
      
      // Require invitation token for registration
      if (!invitationToken) {
        return res.status(400).json({ error: "Registration requires an invitation" });
      }

      // Validate the invitation token
      const invitation = await storage.getInvitationToken(invitationToken);
      
      if (!invitation) {
        return res.status(400).json({ error: "Invalid invitation token" });
      }

      if (invitation.isUsed) {
        return res.status(400).json({ error: "This invitation has already been used" });
      }

      if (new Date() > invitation.expiresAt) {
        return res.status(400).json({ error: "This invitation has expired" });
      }

      // Email must match the invitation
      if (invitation.email.toLowerCase() !== email.toLowerCase()) {
        return res.status(400).json({ error: "Email does not match the invitation" });
      }
      
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "Email already registered" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        firstName,
        lastName,
        role: invitation.role, // Use role from invitation
      });

      // Mark the invitation as used
      await storage.markInvitationTokenUsed(invitation.id);

      // If this is a speaker registration, create speaker profile and allocations based on approved events
      if (invitation.applicationId && invitation.role === 'speaker') {
        // Create speaker profile
        const speakerCode = `SPEAK-${firstName.toUpperCase().slice(0, 4)}${Date.now().toString(36).toUpperCase().slice(-4)}`;
        
        // Get application details
        const application = await storage.getApplication(invitation.applicationId);
        
        const speaker = await storage.createSpeaker({
          userId: user.id,
          speakerCode,
          speakingTopics: application?.message || undefined,
          socialLinks: application?.socialLinks || undefined,
        });

        // Create speaker allocations based on APPROVED event assignments only
        const approvedAssignments = await storage.getApprovedEventsForApplication(invitation.applicationId);
        const allEvents = await storage.getEvents();
        const eventMap = new Map(allEvents.map(e => [e.id, e]));
        
        for (const assignment of approvedAssignments) {
          const event = eventMap.get(assignment.eventId);
          if (event) {
            const allocationAmount = event.eventType === 'main' ? 25 : 15;
            await storage.createSpeakerAllocation({
              speakerId: speaker.id,
              eventId: event.id,
              totalAllocation: allocationAmount,
              usedAllocation: 0,
            });
          }
        }
        
        console.log(`Created speaker profile for ${email} with ${approvedAssignments.length} event allocations`);
      }

      // Regenerate session on registration to prevent session fixation
      req.session.regenerate((err) => {
        if (err) {
          console.error("Session regeneration error:", err);
          return res.status(500).json({ error: "Registration failed" });
        }

        req.session.userId = user.id;
        req.session.role = user.role;

        req.session.save((saveErr) => {
          if (saveErr) {
            console.error("Session save error:", saveErr);
            return res.status(500).json({ error: "Registration failed" });
          }

          res.json({ 
            user: { 
              id: user.id, 
              email: user.email, 
              firstName: user.firstName, 
              lastName: user.lastName,
              role: user.role 
            } 
          });
        });
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      // Regenerate session to prevent session fixation
      req.session.regenerate((err) => {
        if (err) {
          console.error("Session regeneration error:", err);
          return res.status(500).json({ error: "Login failed" });
        }
        
        req.session.userId = user.id;
        req.session.role = user.role;

        req.session.save((saveErr) => {
          if (saveErr) {
            console.error("Session save error:", saveErr);
            return res.status(500).json({ error: "Login failed" });
          }

          res.json({ 
            user: { 
              id: user.id, 
              email: user.email, 
              firstName: user.firstName, 
              lastName: user.lastName,
              role: user.role,
              requirePasswordChange: user.requirePasswordChange ?? false
            } 
          });
        });
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Logout failed" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  // Forgot password - send magic link email
  app.post("/api/auth/forgot-password", async (req: Request, res: Response) => {
    try {
      const { email } = req.body;
      
      if (!email || typeof email !== 'string') {
        return res.status(400).json({ error: "Email is required" });
      }

      const user = await storage.getUserByEmail(email.toLowerCase().trim());
      
      // Always return success to prevent email enumeration attacks
      if (!user) {
        console.log(`[PASSWORD RESET] Request for unknown email: ${email}`);
        return res.json({ message: "If an account with that email exists, a password reset link has been sent." });
      }

      // Generate secure token
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry

      // Store token in database
      await storage.createPasswordResetToken({
        userId: user.id,
        token,
        expiresAt,
      });

      // Send email
      const emailSent = await sendPasswordResetEmail({
        email: user.email,
        firstName: user.firstName,
        resetToken: token,
      });

      if (!emailSent) {
        console.error(`[PASSWORD RESET] Failed to send email to ${user.email}`);
      } else {
        console.log(`[PASSWORD RESET] Email sent to ${user.email}`);
      }

      res.json({ message: "If an account with that email exists, a password reset link has been sent." });
    } catch (error) {
      console.error("Forgot password error:", error);
      res.status(500).json({ error: "An error occurred. Please try again." });
    }
  });

  // Reset password - validate token and set new password
  app.post("/api/auth/reset-password", async (req: Request, res: Response) => {
    try {
      const { token, password } = req.body;
      
      if (!token || typeof token !== 'string') {
        return res.status(400).json({ error: "Reset token is required" });
      }

      if (!password || typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters" });
      }

      // Find valid token
      const resetToken = await storage.getPasswordResetToken(token);
      
      if (!resetToken) {
        return res.status(400).json({ error: "Invalid or expired reset link. Please request a new one." });
      }

      if (resetToken.isUsed) {
        return res.status(400).json({ error: "This reset link has already been used. Please request a new one." });
      }

      if (new Date() > resetToken.expiresAt) {
        return res.status(400).json({ error: "This reset link has expired. Please request a new one." });
      }

      // Get user
      const user = await storage.getUser(resetToken.userId);
      if (!user) {
        return res.status(400).json({ error: "User not found" });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Update user password and clear requirePasswordChange flag
      await storage.updateUserPassword(user.id, hashedPassword);

      // Mark token as used
      await storage.markPasswordResetTokenUsed(resetToken.id);

      console.log(`[PASSWORD RESET] Password reset successful for ${user.email}`);
      res.json({ message: "Password reset successful. You can now log in with your new password." });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ error: "An error occurred. Please try again." });
    }
  });

  // Validate reset token (for frontend to check if token is valid)
  app.get("/api/auth/validate-reset-token", async (req: Request, res: Response) => {
    try {
      const token = req.query.token as string;
      
      if (!token) {
        return res.status(400).json({ valid: false, error: "Token is required" });
      }

      const resetToken = await storage.getPasswordResetToken(token);
      
      if (!resetToken) {
        return res.json({ valid: false, error: "Invalid reset link" });
      }

      if (resetToken.isUsed) {
        return res.json({ valid: false, error: "This reset link has already been used" });
      }

      if (new Date() > resetToken.expiresAt) {
        return res.json({ valid: false, error: "This reset link has expired" });
      }

      res.json({ valid: true });
    } catch (error) {
      console.error("Validate reset token error:", error);
      res.status(500).json({ valid: false, error: "Validation failed" });
    }
  });

  app.get("/api/auth/me", async (req: AuthenticatedRequest, res: Response) => {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    let speakerProfile = null;
    if (user.role === "speaker") {
      speakerProfile = await storage.getSpeakerByUserId(user.id);
    }

    res.json({ 
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        phone: user.phone,
        company: user.company,
        title: user.title,
        bio: user.bio,
        headshotUrl: user.headshotUrl,
        requirePasswordChange: user.requirePasswordChange ?? false,
      },
      speakerProfile
    });
  });

  app.get("/api/events", async (req: Request, res: Response) => {
    try {
      const events = await storage.getPublishedEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ error: "Failed to fetch events" });
    }
  });

  app.get("/api/events/:slug", async (req: Request, res: Response) => {
    try {
      const event = await storage.getEventBySlug(req.params.slug);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error fetching event:", error);
      res.status(500).json({ error: "Failed to fetch event" });
    }
  });

  // Get approved participants (speakers, exhibitors, vendors, partners) for an event
  app.get("/api/events/:id/participants", async (req: Request, res: Response) => {
    try {
      const event = await storage.getEvent(req.params.id);
      if (!event || !event.isPublished) {
        return res.status(404).json({ error: "Event not found" });
      }

      // Get approved applications for this event
      const approvedParticipants = await storage.getApprovedParticipantsForEvent(req.params.id);
      
      // Get event speakers with their user info
      const eventSpeakersData = await storage.getEventSpeakers();
      const eventSpeakerIds = eventSpeakersData
        .filter(es => es.eventId === req.params.id)
        .map(es => es.speakerId);
      
      const allSpeakers = await storage.getSpeakers();
      const allUsers = await storage.getUsers();
      
      // Build speaker profiles for display
      const speakers = eventSpeakerIds.map(speakerId => {
        const speaker = allSpeakers.find(s => s.id === speakerId);
        if (!speaker || !speaker.isActive) return null;
        const user = allUsers.find(u => u.id === speaker.userId);
        let parsedSocialLinks = null;
        if (speaker.socialLinks) {
          try {
            parsedSocialLinks = JSON.parse(speaker.socialLinks);
          } catch (e) {
            parsedSocialLinks = null;
          }
        }
        return {
          id: speaker.id,
          name: user ? `${user.firstName} ${user.lastName}` : 'Unknown',
          company: user?.company || '',
          title: user?.title || '',
          bio: user?.bio || '',
          headshotUrl: user?.headshotUrl || '',
          presentationTitle: speaker.presentationTitle || '',
          socialLinks: parsedSocialLinks,
        };
      }).filter(Boolean);

      // Group other participants by type
      const exhibitors = approvedParticipants
        .filter(p => p.application.applicationType === 'exhibitor')
        .map(p => ({
          id: p.application.id,
          name: `${p.application.firstName} ${p.application.lastName}`,
          company: p.application.company || '',
          website: p.application.website || '',
        }));
      
      const vendors = approvedParticipants
        .filter(p => p.application.applicationType === 'vendor')
        .map(p => ({
          id: p.application.id,
          name: `${p.application.firstName} ${p.application.lastName}`,
          company: p.application.company || '',
          website: p.application.website || '',
        }));
      
      const partners = approvedParticipants
        .filter(p => p.application.applicationType === 'partner')
        .map(p => ({
          id: p.application.id,
          name: `${p.application.firstName} ${p.application.lastName}`,
          company: p.application.company || '',
          website: p.application.website || '',
        }));

      res.json({
        speakers,
        exhibitors,
        vendors,
        partners,
      });
    } catch (error) {
      console.error("Error fetching event participants:", error);
      res.status(500).json({ error: "Failed to fetch event participants" });
    }
  });

  app.get("/api/admin/events", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const events = await storage.getEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ error: "Failed to fetch events" });
    }
  });

  // Get events with detailed counts for speakers, exhibitors, vendors, partners, tickets
  app.get("/api/admin/events-with-details", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const [events, applications, purchases, eventSpeakersData] = await Promise.all([
        storage.getEvents(),
        storage.getApplications(),
        storage.getPurchases(),
        storage.getEventSpeakers(),
      ]);

      const eventsWithDetails = events.map(event => {
        // Count speakers assigned to this event
        const speakerCount = eventSpeakersData.filter(es => es.eventId === event.id).length;
        
        // Count approved applications by type for this event
        const approvedApps = applications.filter(app => {
          if (app.status !== 'approved') return false;
          try {
            const selectedEvents = app.selectedEvents ? JSON.parse(app.selectedEvents) : [];
            return selectedEvents.includes(event.id);
          } catch {
            return false;
          }
        });
        
        const exhibitorCount = approvedApps.filter(app => app.applicationType === 'exhibitor').length;
        const vendorCount = approvedApps.filter(app => app.applicationType === 'vendor').length;
        const partnerCount = approvedApps.filter(app => app.applicationType === 'partner').length;
        
        // Count tickets and revenue for this event
        const eventPurchases = purchases.filter(p => p.eventId === event.id && p.status === 'confirmed');
        const ticketCount = eventPurchases.reduce((sum, p) => sum + p.quantity, 0);
        const revenue = eventPurchases.reduce((sum, p) => sum + parseFloat(p.totalAmount), 0);

        return {
          ...event,
          speakerCount,
          exhibitorCount,
          vendorCount,
          partnerCount,
          ticketCount,
          revenue,
        };
      });

      res.json(eventsWithDetails);
    } catch (error) {
      console.error("Error fetching events with details:", error);
      res.status(500).json({ error: "Failed to fetch events" });
    }
  });

  // Get all users for admin panel
  app.get("/api/admin/users", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const [users, speakers] = await Promise.all([
        storage.getUsers(),
        storage.getAllSpeakers(),
      ]);
      
      // Add speaker visibility info for users who are speakers
      const usersWithSpeakerInfo = users.map(user => {
        const speaker = speakers.find(s => s.userId === user.id);
        return {
          ...user,
          speakerId: speaker?.id || null,
          isPublicSpeaker: speaker?.isActive || false,
        };
      });
      
      res.json(usersWithSpeakerInfo);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // Admin creates a portal user directly (without application form)
  app.post("/api/admin/users", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      // Validate input with Zod schema
      const parseResult = adminCreateUserSchema.safeParse(req.body);
      if (!parseResult.success) {
        const errorMessage = parseResult.error.errors.map(e => e.message).join(", ");
        return res.status(400).json({ error: errorMessage });
      }
      
      const { firstName, lastName, email, phone, company, title, role } = parseResult.data;
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "A user with this email already exists" });
      }
      
      // Generate temporary password (8 random chars + ! + 4 random chars)
      const randomPart1 = crypto.randomBytes(4).toString('hex').substring(0, 8);
      const randomPart2 = crypto.randomBytes(2).toString('hex').substring(0, 4);
      const temporaryPassword = `${randomPart1.charAt(0).toUpperCase()}${randomPart1.slice(1)}!${randomPart2}`;
      
      // Hash password
      const hashedPassword = await bcrypt.hash(temporaryPassword, 10);
      
      // Create the user
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        firstName,
        lastName,
        phone: phone || null,
        company: company || null,
        title: title || null,
        role,
        requirePasswordChange: true, // Force password change on first login
      });
      
      // If role is speaker, create a speaker profile
      if (role === 'speaker') {
        const speakerCode = `${firstName.toUpperCase().substring(0, 3)}${lastName.toUpperCase().substring(0, 3)}${Math.floor(Math.random() * 100).toString().padStart(2, '0')}`;
        await storage.createSpeaker({
          userId: user.id,
          speakerCode,
          bio: '',
          topics: [],
          isPubliclyVisible: false,
        });
      }
      
      // For potential_lead role, don't send welcome email (they don't get login access initially)
      if (role !== "potential_lead") {
        // Send welcome email with login credentials
        const protocol = req.headers['x-forwarded-proto'] || 'https';
        const host = req.headers.host || 'www.goalachieverssummit.com';
        const baseUrl = `${protocol}://${host}`;
        
        await sendPortalWelcomeEmail({
          email,
          firstName,
          lastName,
          role,
          temporaryPassword,
          baseUrl,
        });
      }
      
      res.status(201).json({
        message: "User created successfully",
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
        },
      });
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  // Admin: Send password reset email to any user
  app.post("/api/admin/users/:id/send-password-reset", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Generate secure token
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry

      // Store token in database
      await storage.createPasswordResetToken({
        userId: user.id,
        token,
        expiresAt,
      });

      // Send email
      const emailSent = await sendPasswordResetEmail({
        email: user.email,
        firstName: user.firstName,
        resetToken: token,
      });

      if (!emailSent) {
        console.error(`[ADMIN PASSWORD RESET] Failed to send email to ${user.email}`);
        return res.status(500).json({ error: "Failed to send password reset email. Please check email configuration." });
      }

      console.log(`[ADMIN PASSWORD RESET] Email sent to ${user.email} by admin`);
      res.json({ 
        success: true, 
        message: `Password reset email sent to ${user.email}` 
      });
    } catch (error) {
      console.error("Error sending admin password reset:", error);
      res.status(500).json({ error: "Failed to send password reset email" });
    }
  });

  // Get all potential leads
  app.get("/api/admin/potential-leads", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const users = await storage.getUsers();
      const potentialLeads = users.filter(u => u.role === "potential_lead");
      res.json(potentialLeads);
    } catch (error) {
      console.error("Error fetching potential leads:", error);
      res.status(500).json({ error: "Failed to fetch potential leads" });
    }
  });

  // Update potential lead role (convert to speaker, exhibitor, vendor, partner)
  app.patch("/api/admin/potential-leads/:id/role", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { role } = req.body;
      
      const validRoles = ["speaker", "exhibitor", "vendor", "partner"];
      if (!role || !validRoles.includes(role)) {
        return res.status(400).json({ error: "Invalid role. Must be speaker, exhibitor, vendor, or partner." });
      }
      
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      if (user.role !== "potential_lead") {
        return res.status(400).json({ error: "User is not a potential lead" });
      }
      
      // Update the role
      await storage.updateUser(id, { role });
      
      // If converting to speaker, create speaker profile
      if (role === "speaker") {
        const existingSpeaker = await storage.getSpeakerByUserId(id);
        if (!existingSpeaker) {
          await storage.createSpeaker({
            userId: id,
            speakerCode: user.lastName.toLowerCase().replace(/[^a-z]/g, '').substring(0, 10) + 
                         Math.random().toString(36).substring(2, 6),
            speakerTier: "featured",
            isActive: true,
            isPubliclyVisible: false,
          });
        }
      }
      
      // Send welcome email with new login credentials
      const randomPart1 = crypto.randomBytes(4).toString('hex').substring(0, 8);
      const randomPart2 = crypto.randomBytes(2).toString('hex').substring(0, 4);
      const temporaryPassword = `${randomPart1.charAt(0).toUpperCase()}${randomPart1.slice(1)}!${randomPart2}`;
      const hashedPassword = await bcrypt.hash(temporaryPassword, 10);
      
      await storage.updateUser(id, { 
        password: hashedPassword, 
        requirePasswordChange: true 
      });
      
      const protocol = req.headers['x-forwarded-proto'] || 'https';
      const host = req.headers.host || 'www.goalachieverssummit.com';
      const baseUrl = `${protocol}://${host}`;
      
      await sendPortalWelcomeEmail({
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role,
        temporaryPassword,
        baseUrl,
      });
      
      res.json({ message: "Potential lead converted successfully", role });
    } catch (error) {
      console.error("Error converting potential lead:", error);
      res.status(500).json({ error: "Failed to convert potential lead" });
    }
  });

  // Delete potential lead
  app.delete("/api/admin/potential-leads/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      if (user.role !== "potential_lead") {
        return res.status(400).json({ error: "User is not a potential lead" });
      }
      
      await storage.deleteUser(id);
      res.json({ message: "Potential lead deleted successfully" });
    } catch (error) {
      console.error("Error deleting potential lead:", error);
      res.status(500).json({ error: "Failed to delete potential lead" });
    }
  });

  // Get speakers with details (allocations, attributions, user info)
  app.get("/api/admin/speakers-with-details", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const [speakersData, users, allocations, attributions, eventSpeakers] = await Promise.all([
        storage.getAllSpeakers(),
        storage.getUsers(),
        storage.getAllSpeakerAllocations(),
        storage.getPurchaseAttributions(),
        storage.getEventSpeakers(),
      ]);

      const speakersWithDetails = speakersData.map(speaker => {
        const user = users.find(u => u.id === speaker.userId);
        const speakerAllocationsData = allocations.filter(a => a.speakerId === speaker.id);
        const speakerAttributionsData = attributions.filter(a => a.speakerId === speaker.id);
        const speakerEvents = eventSpeakers.filter(es => es.speakerId === speaker.id);
        
        const totalAllocations = speakerAllocationsData.reduce((sum, a) => sum + a.totalAllocation, 0);
        const usedAllocations = speakerAllocationsData.reduce((sum, a) => sum + a.usedAllocation, 0);
        const totalAttributions = speakerAttributionsData.length;
        const eventCount = speakerEvents.length;

        return {
          ...speaker,
          user: user ? {
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            company: user.company,
          } : null,
          totalAllocations,
          usedAllocations,
          totalAttributions,
          eventCount,
        };
      });

      res.json(speakersWithDetails);
    } catch (error) {
      console.error("Error fetching speakers with details:", error);
      res.status(500).json({ error: "Failed to fetch speakers" });
    }
  });

  // Update speaker (for toggling visibility and featured status)
  app.patch("/api/admin/speakers/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const updateData: Record<string, any> = {};
      if (typeof req.body.isActive === "boolean") {
        updateData.isActive = req.body.isActive;
      }
      if (typeof req.body.isFeatured === "boolean") {
        updateData.isFeatured = req.body.isFeatured;
      }
      const speaker = await storage.updateSpeaker(req.params.id, updateData);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker not found" });
      }
      res.json(speaker);
    } catch (error) {
      console.error("Error updating speaker:", error);
      res.status(500).json({ error: "Failed to update speaker" });
    }
  });

  // Get single speaker with full details and assets for admin detail page
  app.get("/api/admin/speakers/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const speaker = await storage.getSpeaker(req.params.id);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker not found" });
      }

      const [user, assets, allocations, attributions, eventSpeakersData] = await Promise.all([
        storage.getUser(speaker.userId),
        storage.getAssetsBySpeaker(speaker.id),
        storage.getSpeakerAllocations(speaker.id),
        storage.getAttributionsBySpeaker(speaker.id),
        storage.getEventSpeakers(),
      ]);

      const events = await storage.getEvents();
      const speakerEvents = eventSpeakersData.filter(es => es.speakerId === speaker.id);
      const eventDetails = speakerEvents.map(es => {
        const event = events.find(e => e.id === es.eventId);
        return event ? { 
          id: event.id, 
          name: event.name, 
          city: event.city, 
          state: event.state, 
          startDate: event.startDate,
          promoCode: es.promoCode,
          maxRedemptions: es.maxRedemptions,
          timesRedeemed: es.timesRedeemed,
        } : null;
      }).filter(Boolean);

      res.json({
        ...speaker,
        user: user ? {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          company: user.company,
          title: user.title,
          bio: user.bio,
          headshotUrl: user.headshotUrl,
        } : null,
        assets,
        allocations,
        totalAttributions: attributions.length,
        events: eventDetails,
      });
    } catch (error) {
      console.error("Error fetching speaker details:", error);
      res.status(500).json({ error: "Failed to fetch speaker details" });
    }
  });

  // Get assets for a specific speaker
  app.get("/api/admin/speakers/:id/assets", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const speaker = await storage.getSpeaker(req.params.id);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker not found" });
      }
      const assets = await storage.getAssetsBySpeaker(speaker.id);
      res.json(assets);
    } catch (error) {
      console.error("Error fetching speaker assets:", error);
      res.status(500).json({ error: "Failed to fetch speaker assets" });
    }
  });

  // Request presigned URL for speaker asset upload
  app.post("/api/admin/speakers/:id/assets/upload-url", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const speaker = await storage.getSpeaker(req.params.id);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker not found" });
      }

      const objectStorageService = new ObjectStorageService();
      const { name, size, contentType, category, description } = req.body;

      if (!name) {
        return res.status(400).json({ error: "Missing required field: name" });
      }

      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);

      res.json({
        uploadURL,
        objectPath,
        speakerId: speaker.id,
        metadata: { name, size, contentType, category, description },
      });
    } catch (error) {
      console.error("Error generating speaker asset upload URL:", error);
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });

  // Create speaker asset after successful upload
  app.post("/api/admin/speakers/:id/assets", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const speaker = await storage.getSpeaker(req.params.id);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker not found" });
      }

      const { name, description, fileUrl, fileType, category } = req.body;

      if (!name || !fileUrl) {
        return res.status(400).json({ error: "Missing required fields: name and fileUrl" });
      }

      const asset = await storage.createAsset({
        name,
        description: description || null,
        fileUrl,
        fileType: fileType || null,
        category: category || 'speaker_promo',
        accessRoles: null,
        eventId: null,
        speakerId: speaker.id,
      });

      res.status(201).json(asset);
    } catch (error) {
      console.error("Error creating speaker asset:", error);
      res.status(500).json({ error: "Failed to create speaker asset" });
    }
  });

  // Get event assignments for a speaker
  app.get("/api/admin/speakers/:id/events", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const speaker = await storage.getSpeaker(req.params.id);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker not found" });
      }

      const assignments = await storage.getEventSpeakersBySpeaker(speaker.id);
      const events = await storage.getEvents();
      
      const assignedEvents = assignments.map(assignment => {
        const event = events.find(e => e.id === assignment.eventId);
        return event ? {
          id: event.id,
          name: event.name,
          city: event.city,
          state: event.state,
          startDate: event.startDate,
          endDate: event.endDate,
          sessionTitle: assignment.sessionTitle,
          sessionTime: assignment.sessionTime,
        } : null;
      }).filter(Boolean);

      res.json(assignedEvents);
    } catch (error) {
      console.error("Error fetching speaker events:", error);
      res.status(500).json({ error: "Failed to fetch speaker events" });
    }
  });

  // Add speaker to an event
  app.post("/api/admin/speakers/:id/events", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const speaker = await storage.getSpeaker(req.params.id);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker not found" });
      }

      const { eventId, sessionTitle, sessionTime } = req.body;
      
      if (!eventId) {
        return res.status(400).json({ error: "Event ID is required" });
      }

      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      // Get speaker's user info for promo code generation
      const user = await storage.getUser(speaker.userId);
      
      // Generate unique promo code: FIRSTINITIALLASTNAME-CITY-YEAR
      // Format: First initial of first name + full last name - CITY - YEAR (e.g., PTAYLOR-PHOENIX-2026)
      const speakerName = user 
        ? `${user.firstName?.charAt(0) || ''}${user.lastName || ''}`.toUpperCase().replace(/[^A-Z]/g, '')
        : speaker.speakerCode.toUpperCase();
      const eventYear = new Date(event.startDate).getFullYear();
      const cityPart = event.slug.replace(/-\d{4}$/, '').toUpperCase();
      const promoCode = `${speakerName}-${cityPart}-${eventYear}`;
      
      // Set max redemptions: 25 for Orlando (main event), 15 for regional
      const maxRedemptions = event.type === 'main' ? 25 : 15;

      const assignment = await storage.addEventSpeaker({
        speakerId: speaker.id,
        eventId,
        sessionTitle: sessionTitle || null,
        sessionTime: sessionTime || null,
        promoCode,
        maxRedemptions,
      });
      
      console.log(`Created local promo code ${promoCode} for speaker ${speaker.speakerCode} on event ${event.slug}`);

      res.status(201).json({
        ...assignment,
        event: {
          id: event.id,
          name: event.name,
          city: event.city,
          state: event.state,
          startDate: event.startDate,
        },
      });
    } catch (error) {
      console.error("Error adding speaker to event:", error);
      res.status(500).json({ error: "Failed to add speaker to event" });
    }
  });

  // Remove speaker from an event
  app.delete("/api/admin/speakers/:id/events/:eventId", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const speaker = await storage.getSpeaker(req.params.id);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker not found" });
      }

      await storage.removeEventSpeaker(speaker.id, req.params.eventId);
      res.status(200).json({ message: "Speaker removed from event" });
    } catch (error) {
      console.error("Error removing speaker from event:", error);
      res.status(500).json({ error: "Failed to remove speaker from event" });
    }
  });

  // Get purchases with event details for tickets page
  app.get("/api/admin/purchases-with-details", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const [purchasesData, events] = await Promise.all([
        storage.getPurchases(),
        storage.getEvents(),
      ]);

      const purchasesWithDetails = purchasesData.map(purchase => {
        const event = events.find(e => e.id === purchase.eventId);
        return {
          ...purchase,
          event: event ? {
            name: event.name,
            city: event.city,
            state: event.state,
          } : null,
        };
      });

      res.json(purchasesWithDetails);
    } catch (error) {
      console.error("Error fetching purchases:", error);
      res.status(500).json({ error: "Failed to fetch purchases" });
    }
  });

  // Mark stale pending purchases as abandoned (older than 24 hours)
  app.post("/api/admin/purchases/mark-abandoned", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const purchases = await storage.getPurchases();
      const now = new Date();
      const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      
      const stalePurchases = purchases.filter(p => 
        p.status === 'pending' && 
        new Date(p.createdAt) < twentyFourHoursAgo
      );
      
      let markedCount = 0;
      for (const purchase of stalePurchases) {
        await storage.updatePurchaseStatus(purchase.id, 'abandoned');
        markedCount++;
      }
      
      res.json({ 
        success: true, 
        message: `Marked ${markedCount} stale purchases as abandoned`,
        count: markedCount 
      });
    } catch (error) {
      console.error("Error marking abandoned purchases:", error);
      res.status(500).json({ error: "Failed to mark abandoned purchases" });
    }
  });

  // Get assets for admin
  app.get("/api/admin/assets", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const assets = await storage.getAssets();
      res.json(assets);
    } catch (error) {
      console.error("Error fetching assets:", error);
      res.status(500).json({ error: "Failed to fetch assets" });
    }
  });

  // Request presigned URL for admin asset upload
  app.post("/api/admin/assets/upload-url", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const { name, size, contentType, category, description, accessRoles, eventId } = req.body;

      if (!name) {
        return res.status(400).json({ error: "Missing required field: name" });
      }

      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);

      res.json({
        uploadURL,
        objectPath,
        metadata: { name, size, contentType, category, description, accessRoles, eventId },
      });
    } catch (error) {
      console.error("Error generating asset upload URL:", error);
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });

  // Create asset record after successful upload
  app.post("/api/admin/assets", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { name, description, fileUrl, fileType, category, accessRoles, eventId } = req.body;

      if (!name || !fileUrl) {
        return res.status(400).json({ error: "Missing required fields: name and fileUrl" });
      }

      const asset = await storage.createAsset({
        name,
        description: description || null,
        fileUrl,
        fileType: fileType || null,
        category: category || null,
        accessRoles: accessRoles || null,
        eventId: eventId || null,
      });

      res.status(201).json(asset);
    } catch (error) {
      console.error("Error creating asset:", error);
      res.status(500).json({ error: "Failed to create asset" });
    }
  });

  // Delete asset
  app.delete("/api/admin/assets/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const assets = await storage.getAssets();
      const asset = assets.find(a => a.id === req.params.id);
      
      if (asset && asset.fileUrl) {
        try {
          const objectStorageService = new ObjectStorageService();
          await objectStorageService.deleteObjectByPath(asset.fileUrl);
        } catch (e) {
          console.log("Could not delete object from storage:", e);
        }
      }
      
      await storage.deleteAsset(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting asset:", error);
      res.status(500).json({ error: "Failed to delete asset" });
    }
  });

  // Get signed download URL for an asset
  app.get("/api/admin/assets/:id/download-url", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const assets = await storage.getAssets();
      const asset = assets.find(a => a.id === req.params.id);
      
      if (!asset) {
        return res.status(404).json({ error: "Asset not found" });
      }
      
      if (!asset.fileUrl) {
        return res.status(400).json({ error: "Asset has no file" });
      }
      
      const objectStorageService = new ObjectStorageService();
      const signedUrl = await objectStorageService.getObjectEntityDownloadURL(asset.fileUrl, 3600); // 1 hour expiry
      
      res.json({ 
        downloadUrl: signedUrl,
        name: asset.name,
        fileType: asset.fileType 
      });
    } catch (error) {
      console.error("Error generating download URL:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "File not found in storage" });
      }
      res.status(500).json({ error: "Failed to generate download URL" });
    }
  });

  app.post("/api/admin/events", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      // Convert date strings to Date objects for Drizzle timestamp columns
      const eventData = {
        ...req.body,
        startDate: new Date(req.body.startDate),
        endDate: new Date(req.body.endDate),
      };
      const event = await storage.createEvent(eventData);
      
      // If event is published, create allocations for all speakers (regardless of visibility)
      if (event.isPublished) {
        const speakers = await storage.getAllSpeakers();
        const totalAllocation = event.eventType === "main" ? 25 : 15;
        
        for (const speaker of speakers) {
          const existingAllocation = await storage.getSpeakerAllocation(speaker.id, event.id);
          if (!existingAllocation) {
            await storage.createSpeakerAllocation({
              speakerId: speaker.id,
              eventId: event.id,
              totalAllocation,
              usedAllocation: 0,
            });
          }
        }
      }
      
      res.status(201).json(event);
    } catch (error) {
      console.error("Error creating event:", error);
      res.status(500).json({ error: "Failed to create event" });
    }
  });

  app.patch("/api/admin/events/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      // Convert date strings to Date objects for Drizzle timestamp columns if provided
      const updateData = { ...req.body };
      if (updateData.startDate) {
        updateData.startDate = new Date(updateData.startDate);
      }
      if (updateData.endDate) {
        updateData.endDate = new Date(updateData.endDate);
      }
      const event = await storage.updateEvent(req.params.id, updateData);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }
      
      // If event is now published, ensure all speakers have allocations (regardless of visibility)
      if (event.isPublished && req.body.isPublished) {
        const speakers = await storage.getAllSpeakers();
        const totalAllocation = event.eventType === "main" ? 25 : 15;
        
        for (const speaker of speakers) {
          const existingAllocation = await storage.getSpeakerAllocation(speaker.id, event.id);
          if (!existingAllocation) {
            await storage.createSpeakerAllocation({
              speakerId: speaker.id,
              eventId: event.id,
              totalAllocation,
              usedAllocation: 0,
            });
          }
        }
      }
      
      res.json(event);
    } catch (error) {
      console.error("Error updating event:", error);
      res.status(500).json({ error: "Failed to update event" });
    }
  });

  // Get speakers assigned to an event
  app.get("/api/admin/events/:id/speakers", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const event = await storage.getEvent(req.params.id);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      const assignments = await storage.getEventSpeakersByEvent(event.id);
      const allSpeakers = await storage.getAllSpeakers();
      const allUsers = await storage.getUsers();

      const eventSpeakers = assignments.map(assignment => {
        const speaker = allSpeakers.find(s => s.id === assignment.speakerId);
        if (!speaker) return null;
        const user = allUsers.find(u => u.id === speaker.userId);
        return {
          id: assignment.id,
          speakerId: speaker.id,
          name: user ? `${user.firstName} ${user.lastName}` : 'Unknown',
          company: user?.company || null,
          headshotUrl: user?.headshotUrl || null,
        };
      }).filter(Boolean);

      res.json(eventSpeakers);
    } catch (error) {
      console.error("Error fetching event speakers:", error);
      res.status(500).json({ error: "Failed to fetch event speakers" });
    }
  });

  // Add speaker to an event
  app.post("/api/admin/events/:id/speakers", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const event = await storage.getEvent(req.params.id);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      const { speakerId } = req.body;
      if (!speakerId) {
        return res.status(400).json({ error: "Speaker ID is required" });
      }

      const speaker = await storage.getSpeaker(speakerId);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker not found" });
      }

      // Get speaker's user info for promo code generation
      const user = await storage.getUser(speaker.userId);
      
      // Generate unique promo code: SPEAKERNAME-EVENTSLUG-YEAR
      const speakerName = user 
        ? `${user.firstName?.charAt(0) || ''}${user.lastName || ''}`.toUpperCase().replace(/[^A-Z]/g, '')
        : speaker.speakerCode.toUpperCase();
      const eventYear = new Date(event.startDate).getFullYear();
      const eventSlugClean = event.slug.toUpperCase().replace(/-/g, '');
      const promoCode = `${speakerName}-${eventSlugClean}-${eventYear}`;
      
      // Set max redemptions: 25 for Orlando (main event), 15 for regional
      const maxRedemptions = event.type === 'main' ? 25 : 15;
      
      const assignment = await storage.addEventSpeaker({
        eventId: event.id,
        speakerId,
        promoCode,
        maxRedemptions,
      });

      console.log(`Created local promo code ${promoCode} for speaker ${speaker.speakerCode} at event ${event.slug}`);

      res.status(201).json(assignment);
    } catch (error) {
      console.error("Error adding speaker to event:", error);
      res.status(500).json({ error: "Failed to add speaker to event" });
    }
  });

  // Remove speaker from an event
  app.delete("/api/admin/events/:id/speakers/:speakerId", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const event = await storage.getEvent(req.params.id);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      await storage.removeEventSpeaker(req.params.speakerId, event.id);
      res.status(200).json({ message: "Speaker removed from event" });
    } catch (error) {
      console.error("Error removing speaker from event:", error);
      res.status(500).json({ error: "Failed to remove speaker from event" });
    }
  });

  app.get("/api/speakers", async (req: Request, res: Response) => {
    try {
      const speakers = await storage.getSpeakers();
      res.json(speakers);
    } catch (error) {
      console.error("Error fetching speakers:", error);
      res.status(500).json({ error: "Failed to fetch speakers" });
    }
  });

  app.get("/api/speakers/code/:code", async (req: Request, res: Response) => {
    try {
      const speaker = await storage.getSpeakerByCode(req.params.code);
      if (!speaker) {
        return res.status(404).json({ error: "Invalid speaker code" });
      }
      res.json({ valid: true, speakerId: speaker.id });
    } catch (error) {
      console.error("Error validating speaker code:", error);
      res.status(500).json({ error: "Failed to validate speaker code" });
    }
  });

  app.get("/api/speaker/profile", requireRole("speaker"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const speaker = await storage.getSpeakerByUserId(req.session?.userId!);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker profile not found" });
      }
      res.json(speaker);
    } catch (error) {
      console.error("Error fetching speaker profile:", error);
      res.status(500).json({ error: "Failed to fetch speaker profile" });
    }
  });

  app.get("/api/speaker/stats", requireRole("speaker"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const speaker = await storage.getSpeakerByUserId(req.session?.userId!);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker profile not found" });
      }

      const attributions = await storage.getAttributionsBySpeaker(speaker.id);
      const totalRegistrants = attributions.length;
      const includedTicketsUsed = attributions.filter(a => a.isIncludedTicket).length;
      
      // Get total allocation across all events for this speaker
      const allocations = await storage.getSpeakerAllocations(speaker.id);
      const totalAllocation = allocations.reduce((sum, a) => sum + a.totalAllocation, 0);
      
      const payoutInfo = calculatePayoutTier(totalRegistrants);

      // Get Stripe promo code stats for speaker's event assignments
      const eventAssignments = await storage.getEventSpeakersBySpeaker(speaker.id);
      const events = await storage.getEvents();
      
      let stripeCreditedTickets = 0;
      let stripeOpenRegistrations = 0;
      const promoCodeStats: Array<{
        eventSlug: string;
        eventName: string;
        promoCode: string;
        maxRedemptions: number;
        timesRedeemed: number;
        remaining: number;
      }> = [];

      // Get redemption stats from local database for each promo code
      for (const assignment of eventAssignments) {
        if (assignment.promoCode) {
          const event = events.find(e => e.id === assignment.eventId);
          const maxRedemptions = assignment.maxRedemptions || 15;
          const timesRedeemed = assignment.timesRedeemed || 0;
          
          stripeCreditedTickets += timesRedeemed;
          stripeOpenRegistrations += (maxRedemptions - timesRedeemed);
          
          if (event) {
            promoCodeStats.push({
              eventSlug: event.slug,
              eventName: event.name,
              promoCode: assignment.promoCode,
              maxRedemptions,
              timesRedeemed,
              remaining: maxRedemptions - timesRedeemed,
            });
          }
        }
      }

      res.json({
        totalRegistrants,
        includedTicketsUsed,
        totalAllocation: totalAllocation || 15,
        currentPayout: payoutInfo?.payout || 0,
        currentTier: payoutInfo?.tier || 0,
        speakerCode: speaker.speakerCode,
        stripeCreditedTickets,
        stripeOpenRegistrations,
        promoCodeStats,
      });
    } catch (error) {
      console.error("Error fetching speaker stats:", error);
      res.status(500).json({ error: "Failed to fetch speaker stats" });
    }
  });

  app.get("/api/speaker/attributions", requireRole("speaker"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const speaker = await storage.getSpeakerByUserId(req.session?.userId!);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker profile not found" });
      }

      const attributions = await storage.getAttributionsBySpeaker(speaker.id);
      
      // Enrich attributions with purchase details
      const enrichedAttributions = await Promise.all(
        attributions.map(async (attr) => {
          const purchase = await storage.getPurchaseById(attr.purchaseId);
          return {
            ...attr,
            purchase: purchase ? {
              buyerName: purchase.buyerName,
              buyerEmail: purchase.buyerEmail,
              status: purchase.status,
              createdAt: purchase.createdAt,
              totalAmount: purchase.totalAmount,
            } : null,
          };
        })
      );
      
      res.json(enrichedAttributions);
    } catch (error) {
      console.error("Error fetching attributions:", error);
      res.status(500).json({ error: "Failed to fetch attributions" });
    }
  });

  // Update speaker profile
  app.patch("/api/speaker/profile", requireRole("speaker"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.session?.userId!;
      const { 
        firstName, lastName, title, company, phone, bio,
        website, linkedIn, twitter, facebook, instagram,
        presentationTitle, speakingTopics
      } = req.body;

      // Update user fields
      await storage.updateUser(userId, {
        firstName,
        lastName,
        title,
        company,
        phone,
        bio,
      });

      // Build social links JSON
      const socialLinks = JSON.stringify({
        website: website || '',
        linkedIn: linkedIn || '',
        twitter: twitter || '',
        facebook: facebook || '',
        instagram: instagram || '',
      });

      // Update speaker profile
      const speaker = await storage.getSpeakerByUserId(userId);
      if (speaker) {
        await storage.updateSpeaker(speaker.id, {
          presentationTitle,
          speakingTopics,
          socialLinks,
        });
      }

      res.json({ success: true, message: "Profile updated successfully" });
    } catch (error) {
      console.error("Error updating speaker profile:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  // Update speaker headshot
  app.post("/api/speaker/headshot", requireRole("speaker"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.session?.userId!;
      const { objectPath } = req.body;

      if (!objectPath) {
        return res.status(400).json({ error: "Object path is required" });
      }

      await storage.updateUser(userId, {
        headshotUrl: objectPath,
      });

      res.json({ success: true, headshotUrl: objectPath });
    } catch (error) {
      console.error("Error updating headshot:", error);
      res.status(500).json({ error: "Failed to update headshot" });
    }
  });

  // Update speaker presentation files
  app.post("/api/speaker/presentation", requireRole("speaker"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.session?.userId!;
      const { files } = req.body;

      const speaker = await storage.getSpeakerByUserId(userId);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker profile not found" });
      }

      await storage.updateSpeaker(speaker.id, {
        presentationFile: files,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error updating presentation files:", error);
      res.status(500).json({ error: "Failed to update presentation files" });
    }
  });

  // Get speaker schedule - events they are assigned to
  app.get("/api/speaker/schedule", requireRole("speaker"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const speaker = await storage.getSpeakerByUserId(req.session?.userId!);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker profile not found" });
      }

      const schedule = await storage.getSpeakerSchedule(speaker.id);
      res.json(schedule);
    } catch (error) {
      console.error("Error fetching speaker schedule:", error);
      res.status(500).json({ error: "Failed to fetch schedule" });
    }
  });

  // Get speaker approved events with allocations breakdown and promo codes
  app.get("/api/speaker/approved-events", requireRole("speaker"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const speaker = await storage.getSpeakerByUserId(req.session?.userId!);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker profile not found" });
      }

      const allocations = await storage.getSpeakerAllocations(speaker.id);
      const events = await storage.getEvents();
      const eventSpeakers = await storage.getEventSpeakersBySpeaker(speaker.id);
      
      const approvedEvents = allocations.map(alloc => {
        const event = events.find(e => e.id === alloc.eventId);
        const eventSpeaker = eventSpeakers.find(es => es.eventId === alloc.eventId);
        return {
          eventId: alloc.eventId,
          eventName: event?.name || 'Unknown Event',
          city: event?.city || '',
          state: event?.state || '',
          eventType: event?.eventType || 'regional',
          eventDate: event?.startDate?.toISOString() || null,
          allocation: alloc.totalAllocation,
          usedAllocation: alloc.usedAllocation,
          remainingAllocation: alloc.totalAllocation - alloc.usedAllocation,
          promoCode: eventSpeaker?.promoCode || null,
          maxRedemptions: eventSpeaker?.maxRedemptions || 15,
          timesRedeemed: eventSpeaker?.timesRedeemed || 0,
        };
      });
      
      const totalAllocation = allocations.reduce((sum, a) => sum + a.totalAllocation, 0);
      const totalUsed = allocations.reduce((sum, a) => sum + a.usedAllocation, 0);
      
      res.json({
        approvedEvents,
        totalAllocation,
        totalUsed,
        totalRemaining: totalAllocation - totalUsed,
      });
    } catch (error) {
      console.error("Error fetching approved events:", error);
      res.status(500).json({ error: "Failed to fetch approved events" });
    }
  });

  // Get applicant's own applications with per-event decisions (for logged-in users to view their status)
  app.get("/api/my-applications", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.session?.userId!;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      // Get applications by email (case-insensitive)
      const allApplications = await storage.getApplications();
      const myApplications = allApplications.filter(app => app.email.toLowerCase() === user.email.toLowerCase());
      
      // Get all events for mapping
      const events = await storage.getEvents();
      
      // For each application, get event assignments with details
      const applicationsWithDecisions = await Promise.all(
        myApplications.map(async (app) => {
          const assignments = await storage.getApplicationEventAssignments(app.id);
          
          const eventDecisions = assignments.map(a => {
            const evt = events.find(e => e.id === a.eventId);
            return {
              eventId: a.eventId,
              eventName: evt?.name || 'Unknown Event',
              city: evt?.city || '',
              state: evt?.state || '',
              eventType: evt?.eventType || 'regional',
              eventDate: evt?.startDate?.toISOString() || null,
              status: a.status,
              reviewNotes: a.reviewNotes,
              decidedAt: a.decidedAt?.toISOString() || null,
            };
          });
          
          return {
            id: app.id,
            applicationType: app.applicationType,
            firstName: app.firstName,
            lastName: app.lastName,
            email: app.email,
            company: app.company,
            status: app.status,
            createdAt: app.createdAt.toISOString(),
            eventDecisions,
            summary: {
              total: eventDecisions.length,
              approved: eventDecisions.filter(d => d.status === 'approved').length,
              denied: eventDecisions.filter(d => d.status === 'denied').length,
              pending: eventDecisions.filter(d => d.status === 'pending').length,
            }
          };
        })
      );
      
      res.json(applicationsWithDecisions);
    } catch (error) {
      console.error("Error fetching user applications:", error);
      res.status(500).json({ error: "Failed to fetch applications" });
    }
  });

  // Change password
  app.post("/api/auth/change-password", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const userId = req.session?.userId!;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: "Current and new passwords are required" });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({ error: "New password must be at least 8 characters" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const validPassword = await bcrypt.compare(currentPassword, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: "Current password is incorrect" });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await storage.updateUserPassword(userId, hashedPassword, true);

      res.json({ success: true, message: "Password changed successfully" });
    } catch (error) {
      console.error("Error changing password:", error);
      res.status(500).json({ error: "Failed to change password" });
    }
  });

  // Forced password change for users with temporary passwords
  app.post("/api/auth/force-change-password", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { newPassword } = req.body;
      const userId = req.session?.userId!;

      if (!newPassword) {
        return res.status(400).json({ error: "New password is required" });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Only allow forced change if user has requirePasswordChange flag
      if (!user.requirePasswordChange) {
        return res.status(403).json({ error: "Password change not required" });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await storage.updateUserPassword(userId, hashedPassword, true);

      res.json({ success: true, message: "Password updated successfully" });
    } catch (error) {
      console.error("Error forcing password change:", error);
      res.status(500).json({ error: "Failed to change password" });
    }
  });

  // Update user profile
  app.patch("/api/user/profile", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.session?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const { firstName, lastName, phone, company, title, bio } = req.body;
      
      if (!firstName || !lastName) {
        return res.status(400).json({ error: "First name and last name are required" });
      }

      const updatedUser = await storage.updateUserProfile(userId, {
        firstName,
        lastName,
        phone: phone || null,
        company: company || null,
        title: title || null,
        bio: bio || null,
      });

      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({ success: true, user: updatedUser });
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  // Delete account
  app.delete("/api/auth/delete-account", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.session?.userId!;

      // Delete user and related data
      await storage.deleteUser(userId);

      // Destroy session
      req.session.destroy((err) => {
        if (err) {
          console.error("Session destruction error:", err);
        }
      });

      res.json({ success: true, message: "Account deleted successfully" });
    } catch (error) {
      console.error("Error deleting account:", error);
      res.status(500).json({ error: "Failed to delete account" });
    }
  });

  app.post("/api/applications", async (req: Request, res: Response) => {
    try {
      const validatedData = insertApplicationSchema.parse({
        ...req.body,
        status: "pending",
      });
      
      // Validate that selectedEvents is present and non-empty
      const selectedEventsNormalized = validatedData.selectedEvents?.trim();
      if (!selectedEventsNormalized || selectedEventsNormalized.length === 0) {
        return res.status(400).json({ error: "At least one event must be selected" });
      }
      
      const application = await storage.createApplication(validatedData);

      // Send email notifications asynchronously (don't block the response)
      // selectedEventsNormalized is guaranteed non-empty at this point due to validation above
      const emailData = {
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        email: validatedData.email,
        phone: validatedData.phone || undefined,
        company: validatedData.company || undefined,
        title: validatedData.title || undefined,
        website: validatedData.website || undefined,
        bio: validatedData.bio || undefined,
        socialLinks: validatedData.socialLinks || undefined,
        message: validatedData.message || undefined,
        selectedEvents: selectedEventsNormalized,
        applicationType: validatedData.applicationType as "speaker" | "exhibitor" | "vendor" | "partner",
      };

      // Send both emails in parallel using a detached async handler
      // This doesn't block the response but properly handles any errors
      void (async () => {
        try {
          const results = await Promise.all([
            sendApplicationNotification(emailData),
            sendApplicationConfirmation(emailData),
          ]);
          
          if (!results[0] || !results[1]) {
            console.error(`[EMAIL ALERT] Application email delivery incomplete for ${emailData.email}: notification=${results[0]}, confirmation=${results[1]}`);
          } else {
            console.log(`Application emails sent successfully for ${emailData.email}`);
          }
        } catch (err) {
          console.error(`[EMAIL ALERT] Critical error sending application emails for ${validatedData.email}:`, err);
        }
      })();

      res.status(201).json(application);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Validation failed", details: error.errors });
      }
      console.error("Error creating application:", error);
      res.status(500).json({ error: "Failed to submit application" });
    }
  });

  app.get("/api/admin/applications", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const applications = await storage.getApplications();
      res.json(applications);
    } catch (error) {
      console.error("Error fetching applications:", error);
      res.status(500).json({ error: "Failed to fetch applications" });
    }
  });

  app.patch("/api/admin/applications/:id", requireRole("admin"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { status, notes } = req.body;
      const application = await storage.updateApplicationStatus(
        req.params.id, 
        status, 
        req.session?.userId!, 
        notes
      );
      
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }

      // When rejecting an application, send a polite rejection email
      if (status === "rejected") {
        sendApplicationRejectionEmail({
          email: application.email,
          firstName: application.firstName,
          lastName: application.lastName,
          applicationType: application.applicationType,
        }).catch(err => {
          console.error('[EMAIL ALERT] Failed to send rejection email:', err);
        });
      }

      // When approving an application, create an invitation token and send email
      if (status === "approved") {
        // Check if user already exists
        const existingUser = await storage.getUserByEmail(application.email);
        
        if (!existingUser) {
          // Map application type to user role
          const roleMap: Record<string, 'speaker' | 'exhibitor' | 'vendor' | 'partner' | 'attendee' | 'admin'> = {
            speaker: 'speaker',
            exhibitor: 'exhibitor',
            vendor: 'vendor',
            partner: 'partner',
          };
          const role = roleMap[application.applicationType] || 'attendee';

          // Create invitation token
          const token = crypto.randomBytes(32).toString('hex');
          const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

          await storage.createInvitationToken({
            email: application.email,
            token,
            role,
            applicationId: application.id,
            expiresAt,
          });

          // Send invitation email asynchronously - use www domain for production
          const baseUrl = process.env.NODE_ENV === 'production'
            ? 'https://www.goalachieverssummit.com'
            : `${req.protocol}://${req.get('host')}`;
          sendInvitationEmail({
            email: application.email,
            firstName: application.firstName,
            lastName: application.lastName,
            applicationType: application.applicationType,
            invitationToken: token,
            baseUrl,
          }).catch(err => {
            console.error('[EMAIL ALERT] Failed to send invitation email:', err);
          });

          console.log(`Invitation created for ${application.email} with role ${role}`);
        } else {
          // User already exists - update their role if needed
          const roleMap: Record<string, 'speaker' | 'exhibitor' | 'vendor' | 'partner' | 'attendee' | 'admin'> = {
            speaker: 'speaker',
            exhibitor: 'exhibitor',
            vendor: 'vendor',
            partner: 'partner',
          };
          const role = roleMap[application.applicationType];
          if (role && existingUser.role !== role) {
            await storage.updateUser(existingUser.id, { role });
          }

          // For speakers, create the speaker profile and allocations based on approved event assignments
          if (application.applicationType === "speaker") {
            const existingSpeaker = await storage.getSpeakerByUserId(existingUser.id);
            if (!existingSpeaker) {
              const speakerCode = `SPEAK-${existingUser.firstName.toUpperCase().slice(0, 4)}${Date.now().toString(36).toUpperCase().slice(-4)}`;
              const speaker = await storage.createSpeaker({
                userId: existingUser.id,
                speakerCode,
                speakingTopics: application.message || undefined,
                socialLinks: application.socialLinks || undefined,
              });

              // Create speaker allocations based on APPROVED event assignments only
              const approvedAssignments = await storage.getApprovedEventsForApplication(application.id);
              const allEvents = await storage.getEvents();
              const eventMap = new Map(allEvents.map(e => [e.id, e]));
              
              for (const assignment of approvedAssignments) {
                const event = eventMap.get(assignment.eventId);
                if (event) {
                  const allocationAmount = event.eventType === 'main' ? 25 : 15;
                  await storage.createSpeakerAllocation({
                    speakerId: speaker.id,
                    eventId: event.id,
                    totalAllocation: allocationAmount,
                    usedAllocation: 0,
                  });
                }
              }
            }
          }
        }
      }

      res.json(application);
    } catch (error) {
      console.error("Error updating application:", error);
      res.status(500).json({ error: "Failed to update application" });
    }
  });

  // Get detailed application with event assignments
  app.get("/api/admin/applications/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const result = await storage.getApplicationWithEvents(req.params.id);
      if (!result) {
        return res.status(404).json({ error: "Application not found" });
      }
      
      // Get event details for each assignment
      const allEvents = await storage.getEvents();
      const eventMap = new Map(allEvents.map(e => [e.id, e]));
      
      const eventAssignmentsWithDetails = result.eventAssignments.map(assignment => ({
        ...assignment,
        event: eventMap.get(assignment.eventId)
      }));
      
      res.json({
        ...result.application,
        eventAssignments: eventAssignmentsWithDetails
      });
    } catch (error) {
      console.error("Error fetching application details:", error);
      res.status(500).json({ error: "Failed to fetch application details" });
    }
  });

  // Get applications with event assignments for dashboard
  app.get("/api/admin/applications-with-events", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const applications = await storage.getApplications();
      const allEvents = await storage.getEvents();
      const eventMap = new Map(allEvents.map(e => [e.id, e]));
      
      // Get all event assignments for each application
      const applicationsWithEvents = await Promise.all(
        applications.map(async (app) => {
          const eventAssignments = await storage.getApplicationEventAssignments(app.id);
          const assignmentsWithDetails = eventAssignments.map(assignment => ({
            ...assignment,
            event: eventMap.get(assignment.eventId)
          }));
          return {
            ...app,
            eventAssignments: assignmentsWithDetails
          };
        })
      );
      
      res.json(applicationsWithEvents);
    } catch (error) {
      console.error("Error fetching applications with events:", error);
      res.status(500).json({ error: "Failed to fetch applications" });
    }
  });

  // Update per-event decision for an application
  app.patch("/api/admin/applications/:applicationId/events/:assignmentId", requireRole("admin"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { status, notes } = req.body;
      const { applicationId, assignmentId } = req.params;
      
      if (!['approved', 'denied', 'pending'].includes(status)) {
        return res.status(400).json({ error: "Invalid status. Must be 'approved', 'denied', or 'pending'" });
      }
      
      const assignment = await storage.updateApplicationEventDecision(
        assignmentId,
        status,
        req.session?.userId!,
        notes
      );
      
      if (!assignment) {
        return res.status(404).json({ error: "Event assignment not found" });
      }
      
      // Handle speaker allocations based on event approval/denial
      const application = await storage.getApplication(applicationId);
      if (application && application.applicationType === 'speaker') {
        // Check if user exists and has speaker profile
        const existingUser = await storage.getUserByEmail(application.email);
        if (existingUser) {
          const speaker = await storage.getSpeakerByUserId(existingUser.id);
          if (speaker) {
            if (status === 'approved') {
              // Create allocation if it doesn't exist
              const existingAllocation = await storage.getSpeakerAllocation(speaker.id, assignment.eventId);
              if (!existingAllocation) {
                const event = await storage.getEvent(assignment.eventId);
                if (event) {
                  const allocationAmount = event.eventType === 'main' ? 25 : 15;
                  await storage.createSpeakerAllocation({
                    speakerId: speaker.id,
                    eventId: event.id,
                    totalAllocation: allocationAmount,
                    usedAllocation: 0,
                  });
                }
              }
            } else if (status === 'denied') {
              // Remove allocation if event is denied
              await storage.deleteSpeakerAllocation(speaker.id, assignment.eventId);
            }
          }
        }
      }
      
      // Sync all event decisions to HubSpot
      if (application) {
        const allAssignments = await storage.getApplicationEventAssignments(applicationId);
        const allEvents = await storage.getEvents();
        
        const eventDecisions = allAssignments.map(a => {
          const evt = allEvents.find(e => e.id === a.eventId);
          return {
            eventName: evt?.name || 'Unknown Event',
            city: evt?.city || '',
            status: a.status,
          };
        });
        
        // Async sync to HubSpot (don't block response)
        syncEventDecisionsToHubSpot(application.email, eventDecisions).catch(err => {
          console.error("Error syncing event decisions to HubSpot:", err);
        });
      }
      
      res.json(assignment);
    } catch (error) {
      console.error("Error updating event decision:", error);
      res.status(500).json({ error: "Failed to update event decision" });
    }
  });

  // Create event assignments when application is created
  app.post("/api/admin/applications/:id/create-event-assignments", requireRole("admin"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const application = await storage.getApplication(req.params.id);
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }
      
      // Get existing assignments
      const existingAssignments = await storage.getApplicationEventAssignments(application.id);
      const existingEventIds = new Set(existingAssignments.map(a => a.eventId));
      
      // Parse selected events from application
      const selectedEvents = application.selectedEvents?.split(',').filter(Boolean) || [];
      const allEvents = await storage.getEvents();
      const eventMap = new Map(allEvents.map(e => [e.slug, e]));
      
      const newAssignments = [];
      for (const eventSlug of selectedEvents) {
        const event = eventMap.get(eventSlug);
        if (event && !existingEventIds.has(event.id)) {
          const assignment = await storage.createApplicationEventAssignment({
            applicationId: application.id,
            eventId: event.id,
            status: 'pending'
          });
          newAssignments.push(assignment);
        }
      }
      
      res.json(newAssignments);
    } catch (error) {
      console.error("Error creating event assignments:", error);
      res.status(500).json({ error: "Failed to create event assignments" });
    }
  });

  app.get("/api/purchases", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const purchases = req.session?.role === "admin" 
        ? await storage.getPurchases()
        : await storage.getPurchasesBySpeakerCode("");
      res.json(purchases);
    } catch (error) {
      console.error("Error fetching purchases:", error);
      res.status(500).json({ error: "Failed to fetch purchases" });
    }
  });

  app.post("/api/purchases/checkout", async (req: Request, res: Response) => {
    try {
      const { eventId, ticketTier, quantity, buyerEmail, buyerName, speakerCode } = req.body;

      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      let unitPrice: number;
      let isIncludedTicket = false;
      let speaker = null;

      if (speakerCode) {
        speaker = await storage.getSpeakerByCode(speakerCode);
        if (!speaker) {
          return res.status(400).json({ error: "Invalid speaker code" });
        }

        const allocation = await storage.getSpeakerAllocation(speaker.id, eventId);
        if (allocation && allocation.usedAllocation < allocation.totalAllocation) {
          isIncludedTicket = true;
          unitPrice = 0;
        } else {
          unitPrice = ticketTier === "early_bird" 
            ? parseFloat(event.earlyBirdPrice) 
            : ticketTier === "special" && event.specialPrice 
              ? parseFloat(event.specialPrice)
              : parseFloat(event.standardPrice);
        }
      } else {
        unitPrice = ticketTier === "founders" 
          ? parseFloat(event.founderPrice)
          : ticketTier === "early_bird" 
            ? parseFloat(event.earlyBirdPrice) 
            : parseFloat(event.standardPrice);
      }

      const totalAmount = (unitPrice * quantity).toFixed(2);

      const purchase = await storage.createPurchase({
        eventId,
        ticketTier,
        quantity,
        totalAmount,
        buyerEmail,
        buyerName,
        speakerCode: speakerCode || undefined,
        isIncludedTicket,
        status: isIncludedTicket ? "confirmed" : "pending",
      });

      if (speaker) {
        await storage.createPurchaseAttribution({
          purchaseId: purchase.id,
          speakerId: speaker.id,
          isIncludedTicket,
        });

        if (isIncludedTicket) {
          const allocation = await storage.getSpeakerAllocation(speaker.id, eventId);
          if (allocation) {
            await storage.updateSpeakerAllocation(allocation.id, allocation.usedAllocation + quantity);
          }
        }
      }

      if (isIncludedTicket) {
        return res.json({ 
          purchase, 
          checkoutRequired: false,
          message: "Included ticket claimed successfully" 
        });
      }

      res.json({ 
        purchase, 
        checkoutRequired: true,
        totalAmount,
        message: "Proceed to payment"
      });
    } catch (error) {
      console.error("Error processing checkout:", error);
      res.status(500).json({ error: "Checkout failed" });
    }
  });

  app.post("/api/contact", async (req: Request, res: Response) => {
    try {
      const { firstName, lastName, email, phone, subject, message } = req.body;
      
      console.log("Contact form submission:", { firstName, lastName, email, subject, message });
      
      res.json({ success: true, message: "Message sent successfully" });
    } catch (error) {
      console.error("Contact form error:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  app.get("/api/updates", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const updates = await storage.getUpdates();
      res.json(updates);
    } catch (error) {
      console.error("Error fetching updates:", error);
      res.status(500).json({ error: "Failed to fetch updates" });
    }
  });

  app.get("/api/assets", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const category = req.query.category as string | undefined;
      const assets = category 
        ? await storage.getAssetsByCategory(category)
        : await storage.getAssets();
      res.json(assets);
    } catch (error) {
      console.error("Error fetching assets:", error);
      res.status(500).json({ error: "Failed to fetch assets" });
    }
  });

  app.get("/api/admin/stats", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const [events, speakers, applications, purchases] = await Promise.all([
        storage.getEvents(),
        storage.getAllSpeakers(),
        storage.getApplications(),
        storage.getPurchases(),
      ]);

      const totalRevenue = purchases
        .filter(p => p.status === "confirmed")
        .reduce((sum, p) => sum + parseFloat(p.totalAmount), 0);

      const pendingApplications = applications.filter(a => a.status === "pending").length;

      res.json({
        totalEvents: events.length,
        totalSpeakers: speakers.length,
        totalApplications: applications.length,
        pendingApplications,
        totalPurchases: purchases.length,
        totalRevenue,
      });
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  app.post("/api/admin/seed-events", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const createdEvents = [];
      
      for (const eventData of events2026) {
        const slug = `${eventData.city.toLowerCase()}-2026`;
        const existingEvent = await storage.getEventBySlug(slug);
        
        if (!existingEvent) {
          const startDate = new Date(eventData.date);
          const endDate = (eventData as any).endDate ? new Date((eventData as any).endDate) : startDate;
          
          const event = await storage.createEvent({
            name: `Goal Achievers Summit ${eventData.city} 2026`,
            slug,
            city: eventData.city,
            state: eventData.state,
            region: eventData.region,
            eventType: eventData.type as any,
            startDate,
            endDate,
            founderPrice: eventData.type === "main" ? "497" : "297",
            earlyBirdPrice: eventData.type === "main" ? "697" : "397",
            standardPrice: eventData.type === "main" ? "997" : "497",
            specialPrice: eventData.type === "main" ? "297" : undefined,
            expectedAttendance: eventData.type === "main" ? 500 : 300,
            isPublished: true,
            description: `Join us in ${eventData.city} for a transformational day of goal achievement, leadership, and personal growth.`,
          });
          createdEvents.push(event);
        }
      }

      res.json({ created: createdEvents.length, events: createdEvents });
    } catch (error) {
      console.error("Error seeding events:", error);
      res.status(500).json({ error: "Failed to seed events" });
    }
  });

  // Admin endpoint to sync speaker allocations for all speakers across all events
  app.post("/api/admin/sync-speaker-allocations", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const [speakers, events] = await Promise.all([
        storage.getAllSpeakers(),
        storage.getEvents(),
      ]);

      const publishedEvents = events.filter(e => e.isPublished);
      let allocationsCreated = 0;

      for (const speaker of speakers) {
        for (const event of publishedEvents) {
          // Check if allocation already exists
          const existingAllocation = await storage.getSpeakerAllocation(speaker.id, event.id);
          
          if (!existingAllocation) {
            // Create allocation: 25 for Orlando main event, 15 for regional events
            const totalAllocation = event.eventType === "main" ? 25 : 15;
            
            await storage.createSpeakerAllocation({
              speakerId: speaker.id,
              eventId: event.id,
              totalAllocation,
              usedAllocation: 0,
            });
            allocationsCreated++;
          }
        }
      }

      res.json({ 
        success: true, 
        message: `Synced allocations for ${speakers.length} speakers across ${publishedEvents.length} events`,
        allocationsCreated 
      });
    } catch (error) {
      console.error("Error syncing speaker allocations:", error);
      res.status(500).json({ error: "Failed to sync allocations" });
    }
  });

  // Admin password reset with temporary passwords (for specific user by email)
  app.post("/api/admin/reset-admin-password", requireRole("admin"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }
      
      const { sendAdminWelcomeEmail } = await import("./email");
      const crypto = await import("crypto");
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      if (user.role !== 'admin') {
        return res.status(400).json({ error: 'User is not an admin' });
      }
      
      // Generate a random temporary password (format: XXXXXXXX!YYYY for readability)
      const tempPassword = crypto.randomBytes(4).toString('hex').toUpperCase() + '!' + crypto.randomBytes(2).toString('hex');
      
      // Hash and update password with requirePasswordChange flag
      const hashedPassword = await bcrypt.hash(tempPassword, 10);
      await storage.updateUser(user.id, { 
        password: hashedPassword, 
        requirePasswordChange: true 
      });
      
      // Send welcome email with temporary password
      const emailSent = await sendAdminWelcomeEmail({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        temporaryPassword: tempPassword,
      });
      
      console.log(`Password reset for ${email}: temp password generated, email ${emailSent ? 'sent' : 'failed'}`);
      
      res.json({ 
        success: true, 
        emailSent,
        message: emailSent ? 'Password reset and email sent' : 'Password reset but email not sent'
      });
    } catch (error) {
      console.error("Error resetting admin password:", error);
      res.status(500).json({ error: "Failed to reset admin password" });
    }
  });

  // Speaker code validation endpoint for checkout
  app.post("/api/checkout/validate-code", async (req: Request, res: Response) => {
    try {
      const { speakerCode, eventId } = req.body;

      if (!speakerCode) {
        return res.status(400).json({ error: "Speaker code is required" });
      }

      if (!eventId) {
        return res.status(400).json({ error: "Event ID is required" });
      }

      // Get the event to determine event type
      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      const eventTypeForAllocation = event.eventType === 'main' ? 'main' : 'regional';

      // Look up the speaker code and allocation
      const result = await storage.getSpeakerCodeAllocationBySpeakerCode(speakerCode, eventTypeForAllocation);
      
      if (!result) {
        return res.json({ 
          valid: false,
          message: "Invalid speaker code"
        });
      }

      const { speaker, allocation } = result;
      const remainingFreeTickets = allocation.totalAllocation - allocation.usedAllocation;
      const hasFreeTicketsAvailable = remainingFreeTickets > 0;

      // Get the speaker's user info for display
      const user = await storage.getUser(speaker.userId);

      res.json({
        valid: true,
        hasFreeTicketsAvailable,
        remainingFreeTickets,
        totalAllocation: allocation.totalAllocation,
        usedAllocation: allocation.usedAllocation,
        speakerName: user ? `${user.firstName} ${user.lastName}` : 'Speaker',
        message: hasFreeTicketsAvailable 
          ? `Free ticket available! ${remainingFreeTickets} of ${allocation.totalAllocation} remaining.`
          : `Code valid for tracking, but free allocation used (${allocation.usedAllocation}/${allocation.totalAllocation}). Regular price applies.`
      });
    } catch (error) {
      console.error("Error validating speaker code:", error);
      res.status(500).json({ error: "Failed to validate speaker code" });
    }
  });

  // Validate event-specific promo code (SPEAKERNAME-EVENTSLUG-YEAR format)
  app.post("/api/checkout/validate-promo", async (req: Request, res: Response) => {
    try {
      const { promoCode, eventId } = req.body;

      if (!promoCode) {
        return res.status(400).json({ error: "Promo code is required" });
      }

      if (!eventId) {
        return res.status(400).json({ error: "Event ID is required" });
      }

      // Look up the promo code in the event_speakers table
      const result = await storage.getEventSpeakerByPromoCode(promoCode);
      
      if (!result) {
        return res.json({ 
          valid: false,
          isFreeTicket: false,
          message: "Invalid promo code"
        });
      }

      const { eventSpeaker, speaker, event } = result;
      
      // Check if the promo code is for the correct event
      if (event.id !== eventId) {
        return res.json({ 
          valid: false,
          isFreeTicket: false,
          message: `This code is for ${event.name}, not the selected event.`
        });
      }

      const maxRedemptions = eventSpeaker.maxRedemptions || 15;
      const timesRedeemed = eventSpeaker.timesRedeemed || 0;
      const remainingRedemptions = maxRedemptions - timesRedeemed;
      const hasRedemptionsAvailable = remainingRedemptions > 0;

      // Get the speaker's user info for display
      const user = await storage.getUser(speaker.userId);

      res.json({
        valid: true,
        isFreeTicket: hasRedemptionsAvailable,
        remainingRedemptions,
        maxRedemptions,
        timesRedeemed,
        speakerCode: speaker.speakerCode,
        speakerName: user ? `${user.firstName} ${user.lastName}` : 'Speaker',
        eventName: event.name,
        message: hasRedemptionsAvailable 
          ? `Free ticket available! ${remainingRedemptions} of ${maxRedemptions} remaining.`
          : `Code valid but all free tickets have been claimed (${timesRedeemed}/${maxRedemptions}).`
      });
    } catch (error) {
      console.error("Error validating promo code:", error);
      res.status(500).json({ error: "Failed to validate promo code" });
    }
  });

  // Free ticket registration endpoint (for valid promo codes, bypasses Stripe)
  app.post("/api/checkout/free-registration", checkoutRateLimit, async (req: Request, res: Response) => {
    try {
      const { promoCode, eventId, buyerFirstName, buyerLastName, buyerEmail, quantity = 1 } = req.body;

      // Validate required fields
      if (!promoCode || !eventId || !buyerFirstName || !buyerLastName || !buyerEmail) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Look up and validate the promo code
      const result = await storage.getEventSpeakerByPromoCode(promoCode);
      
      if (!result) {
        return res.status(400).json({ error: "Invalid promo code" });
      }

      const { eventSpeaker, speaker, event } = result;
      
      // Verify event matches
      if (event.id !== eventId) {
        return res.status(400).json({ error: "Promo code is not valid for this event" });
      }

      // Check remaining redemptions
      const maxRedemptions = eventSpeaker.maxRedemptions || 15;
      const timesRedeemed = eventSpeaker.timesRedeemed || 0;
      const remainingRedemptions = maxRedemptions - timesRedeemed;
      
      if (remainingRedemptions < quantity) {
        return res.status(400).json({ 
          error: `Not enough free tickets remaining. Only ${remainingRedemptions} available.` 
        });
      }

      const buyerName = `${buyerFirstName} ${buyerLastName}`.trim();
      const eventTypeForAllocation = event.eventType === 'main' ? 'main' : 'regional';

      // Create free purchase record
      const purchase = await storage.createPurchase({
        eventId,
        ticketTier: "promo",
        quantity,
        totalAmount: "0.00",
        buyerEmail,
        buyerName,
        buyerFirstName,
        buyerLastName,
        speakerCode: speaker.speakerCode,
        isIncludedTicket: true,
        status: "confirmed",
      });

      // Create speaker attribution
      await storage.createPurchaseAttribution({
        purchaseId: purchase.id,
        speakerId: speaker.id,
        isIncludedTicket: true,
      });

      // Increment the event-specific promo code redemption count
      await storage.incrementEventSpeakerRedemptions(eventSpeaker.id);
      
      // Increment the global speaker code allocation
      await storage.incrementSpeakerCodeAllocation(speaker.id, eventTypeForAllocation as 'regional' | 'main');

      // Get speaker user info for the confirmation email
      const speakerUser = await storage.getUser(speaker.userId);
      const speakerFullName = speakerUser ? `${speakerUser.firstName} ${speakerUser.lastName}`.trim() : 'Speaker';
      
      // Format event date for email
      const eventDate = event.startDate ? new Date(event.startDate).toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      }) : 'Date TBD';
      
      // Send confirmation email
      const { sendPromoTicketConfirmation } = await import('./email');
      await sendPromoTicketConfirmation({
        firstName: buyerFirstName,
        lastName: buyerLastName,
        email: buyerEmail,
        eventName: event.name,
        eventDate,
        eventLocation: `${event.city}, ${event.state}`,
        eventVenue: event.venue || undefined,
        quantity,
        speakerName: speakerFullName,
      });

      console.log(`Free ticket registered via promo code ${promoCode} for ${buyerEmail} on event ${event.slug}`);

      res.json({ 
        success: true,
        message: "Free ticket registration successful!",
        purchaseId: purchase.id,
        eventName: event.name,
        speakerName: speakerUser?.firstName || 'Speaker'
      });
    } catch (error) {
      console.error("Error processing free registration:", error);
      res.status(500).json({ error: "Failed to process free registration" });
    }
  });

  // Free registration for online/webinar events (no payment, sends confirmation email with Zoom link)
  app.post("/api/checkout/online-registration", checkoutRateLimit, async (req: Request, res: Response) => {
    try {
      const { eventId, buyerFirstName, buyerLastName, buyerEmail } = req.body;

      // Validate required fields
      if (!eventId || !buyerFirstName || !buyerLastName || !buyerEmail) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(buyerEmail)) {
        return res.status(400).json({ error: "Invalid email format" });
      }

      // Get the event
      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      // Verify this is an online event
      if (event.eventType !== 'online') {
        return res.status(400).json({ error: "This endpoint is only for online events" });
      }

      // Verify event is published
      if (!event.isPublished) {
        return res.status(400).json({ error: "This event is not available for registration" });
      }

      // Check if Zoom link is configured
      if (!event.zoomLink) {
        return res.status(400).json({ error: "Online event is not configured properly (missing meeting link)" });
      }

      const buyerName = `${buyerFirstName} ${buyerLastName}`.trim();

      // Create free purchase record (no payment)
      const purchase = await storage.createPurchase({
        eventId,
        ticketTier: "standard",
        quantity: 1,
        totalAmount: "0.00",
        buyerEmail,
        buyerName,
        buyerFirstName,
        buyerLastName,
        isIncludedTicket: false,
        status: "confirmed",
      });

      // Send confirmation email with Zoom link
      const { sendOnlineEventConfirmation } = await import('./email');
      const eventDate = new Date(event.startDate).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short'
      });

      await sendOnlineEventConfirmation({
        firstName: buyerFirstName,
        lastName: buyerLastName,
        email: buyerEmail,
        eventName: event.name,
        eventDate,
        zoomLink: event.zoomLink,
      });

      console.log(`Online event registration for ${buyerEmail} on ${event.name}`);

      res.json({ 
        success: true,
        message: "Registration successful! Check your email for the event details and Zoom link.",
        purchaseId: purchase.id,
        eventName: event.name,
      });
    } catch (error) {
      console.error("Error processing online event registration:", error);
      res.status(500).json({ error: "Failed to process registration" });
    }
  });

  // Stripe checkout routes
  app.get("/api/stripe/publishable-key", async (req: Request, res: Response) => {
    try {
      const publishableKey = await getStripePublishableKey();
      res.json({ publishableKey });
    } catch (error) {
      console.error("Error fetching publishable key:", error);
      res.status(500).json({ error: "Failed to fetch Stripe key" });
    }
  });

  // Step 1: Get a challenge to prove human interaction
  app.get("/api/stripe/checkout-challenge", checkoutRateLimit, async (req: Request, res: Response) => {
    try {
      const challenge = generateChallenge();
      res.json(challenge);
    } catch (error) {
      console.error("Error generating challenge:", error);
      res.status(500).json({ error: "Failed to generate challenge" });
    }
  });

  // Step 2: Generate checkout intent token - requires valid challenge answer
  app.post("/api/stripe/checkout-intent", checkoutRateLimit, async (req: Request, res: Response) => {
    try {
      const { eventId, ticketTier, challengeId, challengeAnswer } = req.body;

      // Validate challenge first (anti-bot measure)
      if (!challengeId || challengeAnswer === undefined) {
        return res.status(400).json({ error: "Please complete the verification challenge" });
      }

      if (!validateChallenge(challengeId, Number(challengeAnswer))) {
        return res.status(400).json({ error: "Verification failed. Please try again." });
      }

      if (!eventId || !ticketTier) {
        return res.status(400).json({ error: "Missing eventId or ticketTier" });
      }

      // Validate ticket tier
      if (!['founders', 'early_bird', 'standard', 'special'].includes(ticketTier)) {
        return res.status(400).json({ error: "Invalid ticket tier" });
      }

      // Validate event exists and is published
      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }
      if (!event.isPublished) {
        return res.status(400).json({ error: "Event not available for purchase" });
      }

      // Generate checkout intent token
      const intentToken = generateCheckoutIntent(eventId, ticketTier);
      
      res.json({ intentToken, expiresIn: CHECKOUT_INTENT_EXPIRY / 1000 });
    } catch (error) {
      console.error("Error generating checkout intent:", error);
      res.status(500).json({ error: "Failed to generate checkout intent" });
    }
  });

  app.post("/api/stripe/create-checkout-session", checkoutRateLimit, async (req: Request, res: Response) => {
    try {
      const { eventId, ticketTier, quantity, buyerEmail, buyerName, speakerCode, intentToken } = req.body;

      // Validate intent token first
      if (!intentToken) {
        return res.status(400).json({ error: "Missing checkout intent token. Please start the checkout process again." });
      }

      if (!validateCheckoutIntent(intentToken, eventId, ticketTier)) {
        return res.status(400).json({ error: "Invalid or expired checkout intent. Please start the checkout process again." });
      }

      // Validate required fields
      if (!eventId || !ticketTier || !buyerEmail || !buyerName) {
        return res.status(400).json({ error: "Missing required fields: eventId, ticketTier, buyerEmail, and buyerName are required" });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(buyerEmail)) {
        return res.status(400).json({ error: "Invalid email format" });
      }

      // Validate ticket tier
      if (!['founders', 'early_bird', 'standard', 'special'].includes(ticketTier)) {
        return res.status(400).json({ error: "Invalid ticket tier" });
      }

      // Validate quantity
      const qty = quantity || 1;
      if (qty < 1 || qty > 10) {
        return res.status(400).json({ error: "Quantity must be between 1 and 10" });
      }

      // Validate buyerName length
      if (buyerName.length < 2 || buyerName.length > 100) {
        return res.status(400).json({ error: "Buyer name must be between 2 and 100 characters" });
      }

      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      // Check if event is published and not in the past
      if (!event.isPublished) {
        return res.status(400).json({ error: "This event is not available for ticket sales" });
      }

      let unitPrice: number;
      let isIncludedTicket = false;
      let speaker = null;
      
      // Parse first/last name from buyerName for the new fields
      const nameParts = buyerName.trim().split(/\s+/);
      const buyerFirstName = nameParts[0] || '';
      const buyerLastName = nameParts.slice(1).join(' ') || '';

      // Determine event type for speaker code allocation
      const eventTypeForAllocation = event.eventType === 'main' ? 'main' : 'regional';

      if (speakerCode) {
        // Use the new global speaker code allocation system
        const result = await storage.getSpeakerCodeAllocationBySpeakerCode(speakerCode, eventTypeForAllocation);
        if (result) {
          speaker = result.speaker;
          const allocation = result.allocation;
          // Check if free tickets are still available
          if (allocation.usedAllocation < allocation.totalAllocation) {
            isIncludedTicket = true;
            unitPrice = 0;
          }
        }
      }

      if (!isIncludedTicket) {
        unitPrice = ticketTier === "founders" 
          ? parseFloat(event.founderPrice)
          : ticketTier === "early_bird" 
            ? parseFloat(event.earlyBirdPrice) 
            : ticketTier === "special" && event.specialPrice 
              ? parseFloat(event.specialPrice)
              : parseFloat(event.standardPrice);
      }

      // Process free ticket with speaker code (bypasses Stripe entirely)
      if (isIncludedTicket && speaker) {
        const eventAssignment = await storage.getEventSpeakerBySpeakerCodeAndEvent(speakerCode!, eventId);
        
        // Create free purchase record
        const purchase = await storage.createPurchase({
          eventId,
          ticketTier,
          quantity: quantity || 1,
          totalAmount: "0.00",
          buyerEmail,
          buyerName,
          buyerFirstName,
          buyerLastName,
          speakerCode,
          isIncludedTicket: true,
          status: "confirmed",
        });

        // Create speaker attribution
        await storage.createPurchaseAttribution({
          purchaseId: purchase.id,
          speakerId: speaker.id,
          isIncludedTicket: true,
        });

        // Increment the global speaker code allocation
        await storage.incrementSpeakerCodeAllocation(speaker.id, eventTypeForAllocation);
        
        // Increment the event-specific promo code redemption count
        if (eventAssignment) {
          await storage.incrementEventSpeakerRedemptions(eventAssignment.id);
        }
        
        console.log(`Free ticket processed for speaker ${speakerCode} on event ${event.slug}`);

        return res.json({ 
          success: true,
          message: "Free ticket claimed successfully with speaker code",
          purchaseId: purchase.id
        });
      }

      // Create Stripe checkout session for paid tickets
      const stripe = await getUncachableStripeClient();
      const baseUrl = `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}`;

      // Look up the pre-created Stripe price ID for this event and tier
      const stripePriceId = await storage.getStripePriceId(event.slug, ticketTier);
      
      // Build line items - use pre-created price ID if available, otherwise fallback to inline pricing
      let lineItems;
      if (stripePriceId) {
        // Use pre-created Stripe product/price (preferred for tracking sales by location)
        lineItems = [{
          price: stripePriceId,
          quantity: quantity || 1,
        }];
      } else {
        // Fallback to inline pricing if product not found in Stripe
        console.warn(`Stripe price not found for ${event.slug}/${ticketTier}, using inline pricing`);
        lineItems = [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: `${event.name} - ${ticketTier === 'founders' ? "Founder's Rate" : ticketTier === 'early_bird' ? 'Early Bird' : ticketTier === 'special' ? 'Special' : 'Standard'} Ticket`,
              description: `${event.city}, ${event.state} - ${event.startDate ? new Date(event.startDate).toLocaleDateString() : ''}`,
            },
            unit_amount: Math.round(unitPrice! * 100),
          },
          quantity: quantity || 1,
        }];
      }

      // Create Stripe checkout session config for paid tickets
      // Note: Speaker promo codes now bypass Stripe entirely (handled above)
      const sessionConfig: any = {
        payment_method_types: ['card'],
        line_items: lineItems,
        mode: 'payment',
        success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/events/${event.slug}`,
        customer_email: buyerEmail,
        metadata: {
          eventId,
          ticketTier,
          quantity: String(quantity || 1),
          buyerName,
          speakerCode: speakerCode || '',
        },
      };

      const session = await stripe.checkout.sessions.create(sessionConfig);

      // Create pending purchase record
      const purchase = await storage.createPurchase({
        eventId,
        ticketTier,
        quantity: quantity || 1,
        totalAmount: (unitPrice! * (quantity || 1)).toFixed(2),
        buyerEmail,
        buyerName,
        buyerFirstName,
        buyerLastName,
        speakerCode,
        stripeSessionId: session.id,
        isIncludedTicket: false,
        status: "pending",
      });

      // If speaker code was provided (even if no free tickets left), track for attribution
      if (speakerCode && !speaker) {
        // Speaker code tracking for paid tickets (code may be for tracking only)
        const result = await storage.getSpeakerCodeAllocationBySpeakerCode(speakerCode, eventTypeForAllocation);
        if (result) {
          speaker = result.speaker;
        }
      }

      if (speaker) {
        await storage.createPurchaseAttribution({
          purchaseId: purchase.id,
          speakerId: speaker.id,
          isIncludedTicket: false,
        });
      }

      res.json({ 
        url: session.url,
        sessionId: session.id,
        purchaseId: purchase.id
      });
    } catch (error) {
      console.error("Error creating checkout session:", error);
      res.status(500).json({ error: "Failed to create checkout session" });
    }
  });

  // ============================================
  // CSV EXPORT ENDPOINTS
  // ============================================

  // Helper function to escape CSV values
  function escapeCsvValue(value: string | null | undefined): string {
    if (value === null || value === undefined) return "";
    const str = String(value);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  // Export Speakers as CSV
  app.get("/api/admin/export/speakers", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const speakers = await storage.getAllSpeakers();
      const speakerCodeAllocations = await storage.getAllSpeakerCodeAllocations();
      const purchases = await storage.getPurchases();
      const events = await storage.getEvents();
      const eventSpeakers = await storage.getEventSpeakers();

      // Build speaker data with allocations and attributions
      const speakerData = await Promise.all(speakers.map(async (speaker) => {
        const user = await storage.getUser(speaker.userId);
        const allocations = speakerCodeAllocations.filter((a: any) => a.speakerId === speaker.id);
        const totalAllocations = allocations.reduce((sum: number, a: any) => sum + (a.totalAllocation || 0), 0);
        const usedAllocations = allocations.reduce((sum: number, a: any) => sum + (a.usedAllocation || 0), 0);
        
        const speakerCodeLower = speaker.speakerCode?.toLowerCase() || '';
        const attributions = speakerCodeLower ? purchases.filter(p => 
          p.speakerCode?.toLowerCase() === speakerCodeLower && 
          p.status === 'confirmed'
        ) : [];
        const totalAttributions = attributions.reduce((sum, p) => sum + p.quantity, 0);
        
        const speakerEvents = eventSpeakers.filter(es => es.speakerId === speaker.id);
        const eventNames = speakerEvents
          .map(es => events.find(e => e.id === es.eventId)?.city)
          .filter(Boolean)
          .join("; ");

        return {
          firstName: user?.firstName || "",
          lastName: user?.lastName || "",
          email: user?.email || "",
          company: user?.company || "",
          speakerCode: speaker.speakerCode,
          presentationTitle: speaker.presentationTitle || "",
          isActive: speaker.isActive ? "Yes" : "No",
          eventCount: speakerEvents.length,
          events: eventNames,
          totalAllocations,
          usedAllocations,
          totalAttributions,
          createdAt: speaker.createdAt ? new Date(speaker.createdAt).toISOString().split('T')[0] : ""
        };
      }));

      // Build CSV
      const headers = ["First Name", "Last Name", "Email", "Company", "Speaker Code", "Presentation Title", "Active", "Events Count", "Events", "Total Allocations", "Used Allocations", "Total Attributions", "Created"];
      const rows = speakerData.map(s => [
        escapeCsvValue(s.firstName),
        escapeCsvValue(s.lastName),
        escapeCsvValue(s.email),
        escapeCsvValue(s.company),
        escapeCsvValue(s.speakerCode),
        escapeCsvValue(s.presentationTitle),
        escapeCsvValue(s.isActive),
        String(s.eventCount),
        escapeCsvValue(s.events),
        String(s.totalAllocations),
        String(s.usedAllocations),
        String(s.totalAttributions),
        escapeCsvValue(s.createdAt)
      ].join(","));

      const csv = [headers.join(","), ...rows].join("\n");

      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="speakers_${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csv);
    } catch (error) {
      console.error("Error exporting speakers:", error);
      res.status(500).json({ error: "Failed to export speakers" });
    }
  });

  // Export Tickets/Purchases as CSV
  app.get("/api/admin/export/tickets", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const purchases = await storage.getPurchases();
      const events = await storage.getEvents();

      const ticketData = purchases.map(purchase => {
        const event = events.find(e => e.id === purchase.eventId);
        return {
          buyerName: purchase.buyerName,
          buyerEmail: purchase.buyerEmail,
          eventCity: event?.city || "",
          eventState: event?.state || "",
          ticketTier: purchase.ticketTier,
          quantity: purchase.quantity,
          totalAmount: purchase.totalAmount,
          speakerCode: purchase.speakerCode || "",
          status: purchase.status,
          isIncludedTicket: purchase.isIncludedTicket ? "Yes" : "No",
          createdAt: purchase.createdAt ? new Date(purchase.createdAt).toISOString().split('T')[0] : ""
        };
      });

      const headers = ["Buyer Name", "Email", "Event City", "Event State", "Ticket Tier", "Quantity", "Total Amount", "Speaker Code", "Status", "Included Ticket", "Purchase Date"];
      const rows = ticketData.map(t => [
        escapeCsvValue(t.buyerName),
        escapeCsvValue(t.buyerEmail),
        escapeCsvValue(t.eventCity),
        escapeCsvValue(t.eventState),
        escapeCsvValue(t.ticketTier),
        String(t.quantity),
        escapeCsvValue(t.totalAmount),
        escapeCsvValue(t.speakerCode),
        escapeCsvValue(t.status),
        escapeCsvValue(t.isIncludedTicket),
        escapeCsvValue(t.createdAt)
      ].join(","));

      const csv = [headers.join(","), ...rows].join("\n");

      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="tickets_${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csv);
    } catch (error) {
      console.error("Error exporting tickets:", error);
      res.status(500).json({ error: "Failed to export tickets" });
    }
  });

  // Export Applications as CSV (Vendors/Exhibitors/Sponsors/Speakers)
  app.get("/api/admin/export/applications", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { type } = req.query;
      let applications = await storage.getApplications();
      
      if (type && typeof type === 'string' && type !== 'all') {
        applications = applications.filter(app => app.applicationType === type);
      }

      const appData = applications.map(app => ({
        applicationType: app.applicationType,
        firstName: app.firstName,
        lastName: app.lastName,
        email: app.email,
        phone: app.phone || "",
        company: app.company || "",
        title: app.title || "",
        website: app.website || "",
        bio: app.bio || "",
        selectedEvents: app.selectedEvents || "",
        status: app.status,
        createdAt: app.createdAt ? new Date(app.createdAt).toISOString().split('T')[0] : ""
      }));

      const headers = ["Type", "First Name", "Last Name", "Email", "Phone", "Company", "Title", "Website", "Bio", "Selected Events", "Status", "Applied Date"];
      const rows = appData.map(a => [
        escapeCsvValue(a.applicationType),
        escapeCsvValue(a.firstName),
        escapeCsvValue(a.lastName),
        escapeCsvValue(a.email),
        escapeCsvValue(a.phone),
        escapeCsvValue(a.company),
        escapeCsvValue(a.title),
        escapeCsvValue(a.website),
        escapeCsvValue(a.bio),
        escapeCsvValue(a.selectedEvents),
        escapeCsvValue(a.status),
        escapeCsvValue(a.createdAt)
      ].join(","));

      const csv = [headers.join(","), ...rows].join("\n");
      const filename = type && type !== 'all' ? `${type}s_${new Date().toISOString().split('T')[0]}.csv` : `applications_${new Date().toISOString().split('T')[0]}.csv`;

      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(csv);
    } catch (error) {
      console.error("Error exporting applications:", error);
      res.status(500).json({ error: "Failed to export applications" });
    }
  });

  // Export Event Performance Report as CSV
  app.get("/api/admin/export/events-report", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const events = await storage.getEvents();
      const purchases = await storage.getPurchases();
      const eventSpeakers = await storage.getEventSpeakers();

      const eventData = events.map(event => {
        const eventPurchases = purchases.filter(p => p.eventId === event.id && p.status === 'confirmed');
        const ticketCount = eventPurchases.reduce((sum, p) => sum + p.quantity, 0);
        const revenue = eventPurchases.reduce((sum, p) => sum + parseFloat(p.totalAmount), 0);
        const speakerCount = eventSpeakers.filter(es => es.eventId === event.id).length;

        return {
          name: event.name,
          city: event.city,
          state: event.state,
          eventType: event.eventType,
          startDate: event.startDate ? new Date(event.startDate).toISOString().split('T')[0] : "",
          ticketCount,
          revenue: revenue.toFixed(2),
          speakerCount,
          isPublished: event.isPublished ? "Yes" : "No"
        };
      });

      const headers = ["Event Name", "City", "State", "Event Type", "Date", "Tickets Sold", "Revenue", "Speaker Count", "Published"];
      const rows = eventData.map(e => [
        escapeCsvValue(e.name),
        escapeCsvValue(e.city),
        escapeCsvValue(e.state),
        escapeCsvValue(e.eventType),
        escapeCsvValue(e.startDate),
        String(e.ticketCount),
        escapeCsvValue(e.revenue),
        String(e.speakerCount),
        escapeCsvValue(e.isPublished)
      ].join(","));

      const csv = [headers.join(","), ...rows].join("\n");

      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="event_performance_${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csv);
    } catch (error) {
      console.error("Error exporting event report:", error);
      res.status(500).json({ error: "Failed to export event report" });
    }
  });

  // Export Speaker Performance Report as CSV
  app.get("/api/admin/export/speakers-report", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const speakers = await storage.getAllSpeakers();
      const speakerCodeAllocations = await storage.getAllSpeakerCodeAllocations();
      const purchases = await storage.getPurchases();

      const speakerData = await Promise.all(speakers.map(async (speaker) => {
        const user = await storage.getUser(speaker.userId);
        const allocations = speakerCodeAllocations.filter((a: any) => a.speakerId === speaker.id);
        const totalAllocations = allocations.reduce((sum: number, a: any) => sum + (a.totalAllocation || 0), 0);
        const usedAllocations = allocations.reduce((sum: number, a: any) => sum + (a.usedAllocation || 0), 0);
        
        const speakerCodeLower = speaker.speakerCode?.toLowerCase() || '';
        const attributions = speakerCodeLower ? purchases.filter(p => 
          p.speakerCode?.toLowerCase() === speakerCodeLower && 
          p.status === 'confirmed'
        ) : [];
        const totalAttributions = attributions.reduce((sum, p) => sum + p.quantity, 0);
        const revenue = attributions.reduce((sum, p) => sum + parseFloat(p.totalAmount), 0);

        return {
          firstName: user?.firstName || "",
          lastName: user?.lastName || "",
          speakerCode: speaker.speakerCode,
          totalAllocations,
          usedAllocations,
          allocationsRemaining: totalAllocations - usedAllocations,
          totalAttributions,
          revenue: revenue.toFixed(2)
        };
      }));

      // Sort by total attributions descending
      speakerData.sort((a, b) => b.totalAttributions - a.totalAttributions);

      const headers = ["First Name", "Last Name", "Speaker Code", "Total Allocations", "Used Allocations", "Remaining", "Ticket Attributions", "Revenue Generated"];
      const rows = speakerData.map(s => [
        escapeCsvValue(s.firstName),
        escapeCsvValue(s.lastName),
        escapeCsvValue(s.speakerCode),
        String(s.totalAllocations),
        String(s.usedAllocations),
        String(s.allocationsRemaining),
        String(s.totalAttributions),
        escapeCsvValue(s.revenue)
      ].join(","));

      const csv = [headers.join(","), ...rows].join("\n");

      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="speaker_performance_${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csv);
    } catch (error) {
      console.error("Error exporting speaker report:", error);
      res.status(500).json({ error: "Failed to export speaker report" });
    }
  });

  app.post("/api/stripe/confirm-payment", async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.body;
      
      const stripe = await getUncachableStripeClient();
      const session = await stripe.checkout.sessions.retrieve(sessionId);

      if (session.payment_status === 'paid') {
        const purchases = await storage.getPurchases();
        const purchase = purchases.find(p => p.stripeSessionId === sessionId);
        
        if (purchase) {
          await storage.updatePurchaseStatus(purchase.id, 'confirmed');
        }

        res.json({ success: true, status: 'confirmed' });
      } else {
        res.json({ success: false, status: session.payment_status });
      }
    } catch (error) {
      console.error("Error confirming payment:", error);
      res.status(500).json({ error: "Failed to confirm payment" });
    }
  });

  app.post("/api/admin/seed-production", requireRole("admin"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const result = await seedProductionData();
      
      if (result.success) {
        res.json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error("Error running production seed:", error);
      res.status(500).json({ 
        success: false, 
        message: `Error running production seed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: []
      });
    }
  });

  // Secure one-time bootstrap endpoint for initial production setup
  // Protected by: secret token, rate limiting, one-time use check
  const bootstrapAttempts = new Map<string, { count: number; resetTime: number }>();
  const BOOTSTRAP_RATE_LIMIT = 3; // Only 3 attempts per hour per IP
  const BOOTSTRAP_RATE_WINDOW = 60 * 60 * 1000; // 1 hour
  
  app.post("/api/internal/bootstrap-production", async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    
    // Rate limiting - very strict for bootstrap endpoint
    const now = Date.now();
    const record = bootstrapAttempts.get(clientIp);
    if (record && now < record.resetTime && record.count >= BOOTSTRAP_RATE_LIMIT) {
      console.warn(`[SECURITY] Bootstrap rate limit exceeded for IP: ${clientIp}`);
      return res.status(429).json({ error: "Too many attempts. Try again later." });
    }
    if (!record || now > record.resetTime) {
      bootstrapAttempts.set(clientIp, { count: 1, resetTime: now + BOOTSTRAP_RATE_WINDOW });
    } else {
      record.count++;
    }
    
    try {
      // Check for bootstrap token in environment
      const expectedToken = process.env.PRODUCTION_BOOTSTRAP_TOKEN;
      if (!expectedToken) {
        console.log(`[SECURITY] Bootstrap attempted but no token configured. IP: ${clientIp}`);
        return res.status(404).json({ error: "Not found" }); // Don't reveal endpoint exists
      }
      
      // Get token from Authorization header
      const authHeader = req.headers.authorization;
      const providedToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
      
      if (!providedToken) {
        console.warn(`[SECURITY] Bootstrap attempted without token. IP: ${clientIp}`);
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      // Constant-time comparison to prevent timing attacks
      const tokenBuffer = Buffer.from(expectedToken);
      const providedBuffer = Buffer.from(providedToken);
      if (tokenBuffer.length !== providedBuffer.length || !crypto.timingSafeEqual(tokenBuffer, providedBuffer)) {
        console.warn(`[SECURITY] Bootstrap attempted with invalid token. IP: ${clientIp}`);
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      // Check if already bootstrapped (admin accounts exist)
      const existingAdmins = await storage.getUsersByRole('admin');
      if (existingAdmins.length > 0) {
        console.log(`[INFO] Bootstrap skipped - admin accounts already exist. IP: ${clientIp}`);
        return res.json({ 
          success: true, 
          message: "Production already bootstrapped. Admin accounts exist.",
          details: [`Found ${existingAdmins.length} existing admin account(s)`],
          alreadyBootstrapped: true
        });
      }
      
      // Run the seed
      console.log(`[INFO] Running production bootstrap. IP: ${clientIp}`);
      const result = await seedProductionData();
      
      console.log(`[INFO] Bootstrap completed. Success: ${result.success}. IP: ${clientIp}`);
      
      if (result.success) {
        res.json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const errorStack = error instanceof Error ? error.stack : '';
      console.error(`[ERROR] Bootstrap failed. IP: ${clientIp}`, error);
      return res.status(500).json({ 
        success: false, 
        message: `Bootstrap failed: ${errorMessage}`,
        details: [],
        debug: {
          error: errorMessage,
          stack: errorStack?.split('\n').slice(0, 5).join('\n'),
        }
      });
    }
  });

  // ==================== Partner Branding Routes ====================
  
  // Get public approved partner brandings for display on website
  app.get("/api/public/partners", async (req: Request, res: Response) => {
    try {
      const partners = await storage.getApprovedPartnerBrandings();
      res.json(partners);
    } catch (error) {
      console.error("Error fetching approved partners:", error);
      res.status(500).json({ error: "Failed to fetch partners" });
    }
  });

  // Get current user's partner branding (for partners/exhibitors/vendors)
  app.get("/api/partner/branding", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.session?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const user = await storage.getUser(userId);
      if (!user || !["exhibitor", "vendor", "partner"].includes(user.role)) {
        return res.status(403).json({ error: "Access denied. Partner role required." });
      }

      let branding = await storage.getPartnerBranding(userId);
      
      // Create branding record if it doesn't exist
      if (!branding) {
        branding = await storage.createPartnerBranding({
          userId,
          displayOnWebsite: true,
        });
      }

      res.json(branding);
    } catch (error) {
      console.error("Error fetching partner branding:", error);
      res.status(500).json({ error: "Failed to fetch partner branding" });
    }
  });

  // Update current user's partner branding
  const updatePartnerBrandingSchema = insertPartnerBrandingSchema.omit({ userId: true }).partial();
  
  app.patch("/api/partner/branding", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.session?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const user = await storage.getUser(userId);
      if (!user || !["exhibitor", "vendor", "partner"].includes(user.role)) {
        return res.status(403).json({ error: "Access denied. Partner role required." });
      }

      const validation = updatePartnerBrandingSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid input", details: validation.error.errors });
      }
      
      const { logoUrl, websiteUrl, facebookUrl, instagramUrl, linkedinUrl, twitterUrl, youtubeUrl, displayOnWebsite } = validation.data;
      
      // Check if branding exists, create if not
      let branding = await storage.getPartnerBranding(userId);
      if (!branding) {
        branding = await storage.createPartnerBranding({
          userId,
          logoUrl,
          websiteUrl,
          facebookUrl,
          instagramUrl,
          linkedinUrl,
          twitterUrl,
          youtubeUrl,
          displayOnWebsite: displayOnWebsite ?? true,
        });
      } else {
        branding = await storage.updatePartnerBranding(userId, {
          logoUrl,
          websiteUrl,
          facebookUrl,
          instagramUrl,
          linkedinUrl,
          twitterUrl,
          youtubeUrl,
          displayOnWebsite,
        });
      }

      res.json(branding);
    } catch (error) {
      console.error("Error updating partner branding:", error);
      res.status(500).json({ error: "Failed to update partner branding" });
    }
  });

  // Admin: Get all partner brandings
  app.get("/api/admin/partner-brandings", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const brandings = await storage.getAllPartnerBrandings();
      res.json(brandings);
    } catch (error) {
      console.error("Error fetching all partner brandings:", error);
      res.status(500).json({ error: "Failed to fetch partner brandings" });
    }
  });

  // Admin: Get all partners with their branding info (includes partners without branding records)
  app.get("/api/admin/partners", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const [partnerUsers, brandings] = await Promise.all([
        storage.getPartnerUsers(),
        storage.getAllPartnerBrandings(),
      ]);

      const partnersWithDetails = partnerUsers.map(user => {
        const branding = brandings.find(b => b.userId === user.id);
        return {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          company: user.company,
          title: user.title,
          phone: user.phone,
          role: user.role,
          createdAt: user.createdAt,
          branding: branding ? {
            id: branding.id,
            logoUrl: branding.logoUrl,
            websiteUrl: branding.websiteUrl,
            displayOnWebsite: branding.displayOnWebsite,
            approvedForDisplay: branding.approvedForDisplay,
          } : null,
        };
      });

      res.json(partnersWithDetails);
    } catch (error) {
      console.error("Error fetching partners:", error);
      res.status(500).json({ error: "Failed to fetch partners" });
    }
  });

  // Admin: Get single partner with full details
  app.get("/api/admin/partners/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "Partner not found" });
      }
      
      if (!['partner', 'exhibitor', 'vendor'].includes(user.role)) {
        return res.status(400).json({ error: "User is not a partner/exhibitor/vendor" });
      }

      const branding = await storage.getPartnerBranding(user.id);

      res.json({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        company: user.company,
        title: user.title,
        phone: user.phone,
        bio: user.bio,
        headshotUrl: user.headshotUrl,
        role: user.role,
        createdAt: user.createdAt,
        branding: branding || null,
      });
    } catch (error) {
      console.error("Error fetching partner details:", error);
      res.status(500).json({ error: "Failed to fetch partner details" });
    }
  });

  // Admin: Toggle partner visibility (approvedForDisplay)
  app.patch("/api/admin/partners/:id/visibility", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { approvedForDisplay } = req.body;
      if (typeof approvedForDisplay !== 'boolean') {
        return res.status(400).json({ error: "approvedForDisplay must be a boolean" });
      }

      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "Partner not found" });
      }
      
      if (!['partner', 'exhibitor', 'vendor'].includes(user.role)) {
        return res.status(400).json({ error: "User is not a partner/exhibitor/vendor" });
      }

      let branding = await storage.getPartnerBranding(user.id);
      
      if (!branding) {
        // When admin creates branding record, also enable displayOnWebsite so it shows publicly
        branding = await storage.createPartnerBranding({
          userId: user.id,
          approvedForDisplay,
          displayOnWebsite: true,
        });
      } else {
        // When admin approves, also ensure displayOnWebsite is true so partner appears publicly
        const updateData = approvedForDisplay 
          ? { approvedForDisplay, displayOnWebsite: true }
          : { approvedForDisplay };
        branding = await storage.updatePartnerBranding(user.id, updateData);
      }

      res.json(branding);
    } catch (error) {
      console.error("Error updating partner visibility:", error);
      res.status(500).json({ error: "Failed to update partner visibility" });
    }
  });

  // Admin: Approve/disapprove partner branding for display
  const approvalSchema = z.object({
    approvedForDisplay: z.boolean(),
  });
  
  app.patch("/api/admin/partner-brandings/:id/approval", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      
      const validation = approvalSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid input", details: validation.error.errors });
      }
      
      const { approvedForDisplay } = validation.data;
      
      const branding = await storage.getPartnerBrandingById(id);
      if (!branding) {
        return res.status(404).json({ error: "Partner branding not found" });
      }
      
      const updated = await storage.updatePartnerBranding(branding.userId, { approvedForDisplay });
      res.json(updated);
    } catch (error) {
      console.error("Error updating partner branding approval:", error);
      res.status(500).json({ error: "Failed to update partner branding approval" });
    }
  });

  // Partner logo upload URL
  app.post("/api/partner/logo-upload-url", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.session?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const user = await storage.getUser(userId);
      if (!user || !["exhibitor", "vendor", "partner"].includes(user.role)) {
        return res.status(403).json({ error: "Access denied. Partner role required." });
      }

      const { filename, contentType } = req.body;
      if (!filename || !contentType) {
        return res.status(400).json({ error: "Filename and content type are required" });
      }

      // Use ObjectStorageService to generate a signed upload URL
      const objectStorageService = new ObjectStorageService();
      const uploadUrl = await objectStorageService.getObjectEntityUploadURL();
      
      // Normalize the URL to get the object path
      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadUrl);
      
      res.json({ uploadUrl, objectPath });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });
  
  // Confirm logo upload and set ACL to public
  app.post("/api/partner/confirm-logo-upload", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.session?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const user = await storage.getUser(userId);
      if (!user || !["exhibitor", "vendor", "partner"].includes(user.role)) {
        return res.status(403).json({ error: "Access denied. Partner role required." });
      }

      const { objectPath } = req.body;
      if (!objectPath) {
        return res.status(400).json({ error: "Object path is required" });
      }

      // Validate object path format to prevent arbitrary objects from being made public
      if (!objectPath.startsWith('/objects/uploads/')) {
        return res.status(400).json({ error: "Invalid object path" });
      }

      // Set ACL to public so the logo can be displayed on public pages
      const objectStorageService = new ObjectStorageService();
      const normalizedPath = await objectStorageService.trySetObjectEntityAclPolicy(objectPath, {
        visibility: "public",
      });
      
      res.json({ logoUrl: normalizedPath });
    } catch (error) {
      console.error("Error confirming logo upload:", error);
      res.status(500).json({ error: "Failed to confirm logo upload" });
    }
  });

  // Admin agenda CRUD endpoints
  app.get("/api/admin/events/:eventId/agenda", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const items = await storage.getAgendaItemsByEvent(req.params.eventId);
      res.json(items);
    } catch (error) {
      console.error("Error fetching agenda items:", error);
      res.status(500).json({ error: "Failed to fetch agenda items" });
    }
  });

  app.post("/api/admin/events/:eventId/agenda", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const parsed = insertAgendaItemSchema.parse({
        ...req.body,
        eventId: req.params.eventId,
      });
      const item = await storage.createAgendaItem(parsed);
      res.json(item);
    } catch (error) {
      console.error("Error creating agenda item:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid agenda item data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create agenda item" });
    }
  });

  app.patch("/api/admin/agenda/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const item = await storage.updateAgendaItem(req.params.id, req.body);
      if (!item) {
        return res.status(404).json({ error: "Agenda item not found" });
      }
      res.json(item);
    } catch (error) {
      console.error("Error updating agenda item:", error);
      res.status(500).json({ error: "Failed to update agenda item" });
    }
  });

  app.delete("/api/admin/agenda/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      await storage.deleteAgendaItem(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting agenda item:", error);
      res.status(500).json({ error: "Failed to delete agenda item" });
    }
  });

  // Public featured speakers endpoint
  app.get("/api/public/featured-speakers", async (req: Request, res: Response) => {
    try {
      const featuredSpeakers = await storage.getFeaturedSpeakers();
      const allEventSpeakers = await storage.getEventSpeakers();
      const allEvents = await storage.getPublishedEvents();
      const eventMap = new Map(allEvents.map(e => [e.id, e]));

      const result = featuredSpeakers.map(({ speaker, user }) => {
        const speakerEventIds = allEventSpeakers
          .filter(es => es.speakerId === speaker.id)
          .map(es => es.eventId);
        const cities = speakerEventIds
          .map(eid => eventMap.get(eid))
          .filter(Boolean)
          .map(e => ({ id: e!.id, city: e!.city, state: e!.state, slug: e!.slug }));

        let parsedSocialLinks = null;
        if (speaker.socialLinks) {
          try {
            parsedSocialLinks = JSON.parse(speaker.socialLinks);
          } catch (e) {
            parsedSocialLinks = null;
          }
        }

        return {
          id: speaker.id,
          name: `${user.firstName} ${user.lastName}`,
          title: user.title || "",
          company: user.company || "",
          imageUrl: user.headshotUrl || "",
          eventCities: cities.map(c => `${c.city}, ${c.state}`),
          socialLinks: parsedSocialLinks,
        };
      });

      res.json(result);
    } catch (error) {
      console.error("Error fetching featured speakers:", error);
      res.status(500).json({ error: "Failed to fetch featured speakers" });
    }
  });

  // Public agenda for a published event
  app.get("/api/public/events/:slug/agenda", async (req: Request, res: Response) => {
    try {
      const event = await storage.getEventBySlug(req.params.slug);
      if (!event || !event.isPublished) {
        return res.status(404).json({ error: "Event not found" });
      }
      const items = await storage.getAgendaItemsByEvent(event.id);

      const speakerIds = [...new Set(items.filter(i => i.speakerId).map(i => i.speakerId!))];
      const speakerMap = new Map<string, { firstName: string; lastName: string; title: string | null }>();
      for (const sid of speakerIds) {
        const speaker = await storage.getSpeaker(sid);
        if (speaker) {
          const user = await storage.getUser(speaker.userId);
          if (user) {
            speakerMap.set(sid, { firstName: user.firstName, lastName: user.lastName, title: user.title });
          }
        }
      }

      const result = items.map(item => {
        const speaker = item.speakerId ? speakerMap.get(item.speakerId) || null : null;
        return {
          ...item,
          speaker,
          speakerName: speaker ? `${speaker.firstName} ${speaker.lastName}` : null,
          speakerTitle: speaker?.title || null,
        };
      });

      res.json(result);
    } catch (error) {
      console.error("Error fetching public agenda:", error);
      res.status(500).json({ error: "Failed to fetch agenda" });
    }
  });

  // Admin user profile editing
  app.patch("/api/admin/users/:id/profile", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { firstName, lastName, email, title, company, phone, bio, headshotUrl } = req.body;
      const updateData: Record<string, any> = {};
      if (firstName !== undefined) updateData.firstName = firstName;
      if (lastName !== undefined) updateData.lastName = lastName;
      if (email !== undefined) updateData.email = email;
      if (title !== undefined) updateData.title = title;
      if (company !== undefined) updateData.company = company;
      if (phone !== undefined) updateData.phone = phone;
      if (bio !== undefined) updateData.bio = bio;
      if (headshotUrl !== undefined) updateData.headshotUrl = headshotUrl;

      const user = await storage.updateUser(req.params.id, updateData);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error updating user profile:", error);
      res.status(500).json({ error: "Failed to update user profile" });
    }
  });

  // Admin speaker profile editing
  app.patch("/api/admin/speakers/:speakerId/profile", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { presentationTitle, presentationDescription, speakingTopics, socialLinks } = req.body;
      const updateData: Record<string, any> = {};
      if (presentationTitle !== undefined) updateData.presentationTitle = presentationTitle;
      if (presentationDescription !== undefined) updateData.presentationDescription = presentationDescription;
      if (speakingTopics !== undefined) updateData.speakingTopics = speakingTopics;
      if (socialLinks !== undefined) updateData.socialLinks = socialLinks;

      const speaker = await storage.updateSpeaker(req.params.speakerId, updateData);
      if (!speaker) {
        return res.status(404).json({ error: "Speaker not found" });
      }
      res.json(speaker);
    } catch (error) {
      console.error("Error updating speaker profile:", error);
      res.status(500).json({ error: "Failed to update speaker profile" });
    }
  });

  // Admin endpoint to fix promo code formatting in the database
  app.post("/api/admin/fix-promo-codes", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const allAssignments = await db.select().from(eventSpeakers).where(sql`promo_code IS NOT NULL`);
      let fixed = 0;
      const changes: Array<{ id: string; oldCode: string; newCode: string }> = [];

      for (const assignment of allAssignments) {
        if (!assignment.promoCode) continue;
        // Fix: ensure all uppercase, and fix city part (remove year from city if present)
        let code = assignment.promoCode;
        // Normalize: UPPER the whole thing first
        let newCode = code.toUpperCase();
        // Fix patterns like PTAYLOR-CHICAGO2026-2026 → PTAYLOR-CHICAGO-2026
        newCode = newCode.replace(/^([A-Z]+)-([A-Z]+)\d{4}-(\d{4})$/, '$1-$2-$3');

        if (newCode !== code) {
          await db.update(eventSpeakers)
            .set({ promoCode: newCode })
            .where(eq(eventSpeakers.id, assignment.id));
          changes.push({ id: assignment.id, oldCode: code, newCode });
          fixed++;
        }
      }

      res.json({ message: `Fixed ${fixed} promo codes`, changes });
    } catch (error) {
      console.error("Error fixing promo codes:", error);
      res.status(500).json({ error: "Failed to fix promo codes" });
    }
  });

  return httpServer;
}
