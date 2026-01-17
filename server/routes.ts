import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { 
  insertApplicationSchema, insertUserSchema, 
  calculatePayoutTier, events2026 
} from "@shared/schema";
import bcrypt from "bcryptjs";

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

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const { email, password, firstName, lastName } = req.body;
      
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
        role: "attendee",
      });

      req.session.userId = user.id;
      req.session.role = user.role;

      res.json({ 
        user: { 
          id: user.id, 
          email: user.email, 
          firstName: user.firstName, 
          lastName: user.lastName,
          role: user.role 
        } 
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

      req.session.userId = user.id;
      req.session.role = user.role;

      res.json({ 
        user: { 
          id: user.id, 
          email: user.email, 
          firstName: user.firstName, 
          lastName: user.lastName,
          role: user.role 
        } 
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

  app.get("/api/admin/events", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const events = await storage.getEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ error: "Failed to fetch events" });
    }
  });

  app.post("/api/admin/events", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const event = await storage.createEvent(req.body);
      res.status(201).json(event);
    } catch (error) {
      console.error("Error creating event:", error);
      res.status(500).json({ error: "Failed to create event" });
    }
  });

  app.patch("/api/admin/events/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const event = await storage.updateEvent(req.params.id, req.body);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error updating event:", error);
      res.status(500).json({ error: "Failed to update event" });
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
      
      const payoutInfo = calculatePayoutTier(totalRegistrants);

      res.json({
        totalRegistrants,
        includedTicketsUsed,
        currentPayout: payoutInfo?.payout || 0,
        currentTier: payoutInfo?.tier || 0,
        speakerCode: speaker.speakerCode,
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
      res.json(attributions);
    } catch (error) {
      console.error("Error fetching attributions:", error);
      res.status(500).json({ error: "Failed to fetch attributions" });
    }
  });

  app.post("/api/applications", async (req: Request, res: Response) => {
    try {
      const validatedData = insertApplicationSchema.parse({
        ...req.body,
        status: "pending",
      });
      
      const application = await storage.createApplication(validatedData);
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

      if (status === "approved" && application.applicationType === "speaker") {
        let user = await storage.getUserByEmail(application.email);
        if (!user) {
          const hashedPassword = await bcrypt.hash("temporary123", 10);
          user = await storage.createUser({
            email: application.email,
            password: hashedPassword,
            firstName: application.firstName,
            lastName: application.lastName,
            phone: application.phone || undefined,
            company: application.company || undefined,
            title: application.title || undefined,
            bio: application.bio || undefined,
            role: "speaker",
          });
        } else {
          await storage.updateUser(user.id, { role: "speaker" });
        }

        const speakerCode = `SPEAK-${user.firstName.toUpperCase().slice(0, 4)}${Date.now().toString(36).toUpperCase().slice(-4)}`;
        await storage.createSpeaker({
          userId: user.id,
          speakerCode,
          speakingTopics: application.message || undefined,
          socialLinks: application.socialLinks || undefined,
        });
      }

      res.json(application);
    } catch (error) {
      console.error("Error updating application:", error);
      res.status(500).json({ error: "Failed to update application" });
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
              : parseFloat(event.regularPrice);
        }
      } else {
        unitPrice = ticketTier === "early_bird" 
          ? parseFloat(event.earlyBirdPrice) 
          : parseFloat(event.regularPrice);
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
        storage.getSpeakers(),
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
          const endDate = eventData.endDate ? new Date(eventData.endDate) : startDate;
          
          const event = await storage.createEvent({
            name: `Goal Achievers Summit ${eventData.city} 2026`,
            slug,
            city: eventData.city,
            state: eventData.state,
            region: eventData.region,
            eventType: eventData.type as any,
            startDate,
            endDate,
            earlyBirdPrice: eventData.type === "main" ? "497" : "297",
            regularPrice: eventData.type === "main" ? "997" : "497",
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

  return httpServer;
}
