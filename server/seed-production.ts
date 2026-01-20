import { db } from "./db";
import { users, events, speakers, eventSpeakers } from "@shared/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import crypto from "crypto";

function generateSecurePassword(): string {
  return crypto.randomBytes(8).toString('hex') + "!Aa1";
}

const EVENTS_2026 = [
  {
    name: "Goal Achievers Summit Denver 2026",
    slug: "denver-2026",
    description: "Join us in Denver for a transformational day of goal achievement, leadership, and personal growth.",
    city: "Denver",
    state: "CO",
    region: "Mountain Region",
    eventType: "regional" as const,
    startDate: new Date("2026-05-08T00:00:00.000Z"),
    endDate: new Date("2026-05-08T00:00:00.000Z"),
    founderPrice: "297.00",
    earlyBirdPrice: "397.00",
    standardPrice: "497.00",
    expectedAttendance: 300,
    isPublished: true,
  },
  {
    name: "Goal Achievers Summit Dallas 2026",
    slug: "dallas-2026",
    description: "Join us in Dallas for a transformational day of goal achievement, leadership, and personal growth.",
    city: "Dallas",
    state: "TX",
    region: "South Central Region",
    eventType: "regional" as const,
    startDate: new Date("2026-06-19T00:00:00.000Z"),
    endDate: new Date("2026-06-19T00:00:00.000Z"),
    founderPrice: "297.00",
    earlyBirdPrice: "397.00",
    standardPrice: "497.00",
    expectedAttendance: 350,
    isPublished: true,
  },
  {
    name: "Goal Achievers Summit Chicago 2026",
    slug: "chicago-2026",
    description: "Join us in Chicago for a transformational day of goal achievement, leadership, and personal growth.",
    city: "Chicago",
    state: "IL",
    region: "Midwest Region",
    eventType: "regional" as const,
    startDate: new Date("2026-07-31T00:00:00.000Z"),
    endDate: new Date("2026-07-31T00:00:00.000Z"),
    founderPrice: "297.00",
    earlyBirdPrice: "397.00",
    standardPrice: "497.00",
    expectedAttendance: 400,
    isPublished: true,
  },
  {
    name: "Goal Achievers Summit Phoenix 2026",
    slug: "phoenix-2026",
    description: "Join us in Phoenix for a transformational day of goal achievement, leadership, and personal growth.",
    city: "Phoenix",
    state: "AZ",
    region: "Southwest Region",
    eventType: "regional" as const,
    startDate: new Date("2026-09-18T00:00:00.000Z"),
    endDate: new Date("2026-09-18T00:00:00.000Z"),
    founderPrice: "297.00",
    earlyBirdPrice: "397.00",
    standardPrice: "497.00",
    expectedAttendance: 300,
    isPublished: true,
  },
  {
    name: "Goal Achievers Summit Seattle 2026",
    slug: "seattle-2026",
    description: "Join us in Seattle for a transformational day of goal achievement, leadership, and personal growth.",
    city: "Seattle",
    state: "WA",
    region: "Northwest Region",
    eventType: "regional" as const,
    startDate: new Date("2026-10-23T00:00:00.000Z"),
    endDate: new Date("2026-10-23T00:00:00.000Z"),
    founderPrice: "297.00",
    earlyBirdPrice: "397.00",
    standardPrice: "497.00",
    expectedAttendance: 350,
    isPublished: true,
  },
  {
    name: "Goal Achievers Summit Atlanta 2026",
    slug: "atlanta-2026",
    description: "Join us in Atlanta for a transformational day of goal achievement, leadership, and personal growth.",
    city: "Atlanta",
    state: "GA",
    region: "Southeast Region",
    eventType: "regional" as const,
    startDate: new Date("2026-12-04T00:00:00.000Z"),
    endDate: new Date("2026-12-04T00:00:00.000Z"),
    founderPrice: "297.00",
    earlyBirdPrice: "397.00",
    standardPrice: "497.00",
    expectedAttendance: 400,
    isPublished: true,
  },
  {
    name: "Goal Achievers Summit Orlando 2026",
    slug: "orlando-2026",
    description: "Join us in Orlando for the main 2-day international event bringing all regions together.",
    city: "Orlando",
    state: "FL",
    region: "International",
    eventType: "main" as const,
    startDate: new Date("2026-12-29T00:00:00.000Z"),
    endDate: new Date("2026-12-30T00:00:00.000Z"),
    founderPrice: "497.00",
    earlyBirdPrice: "697.00",
    standardPrice: "997.00",
    specialPrice: "297.00",
    expectedAttendance: 500,
    isPublished: true,
  },
];

const ADMIN_USERS = [
  {
    email: "warren@goalachieverssummit.com",
    firstName: "Warren",
    lastName: "Schuitema",
    role: "admin" as const,
  },
  {
    email: "phil@goalachieverssummit.com",
    firstName: "Phil",
    lastName: "Taylor",
    role: "admin" as const,
  },
];

const SPEAKER_USER = {
  email: "warren@matchless-marketing.com",
  firstName: "Warren",
  lastName: "Schuitema",
  phone: "(231) 215-6989",
  company: "Matchless Marketing LLC",
  title: "AI Consultant and AI Automation Implementer",
  bio: "I'm the AI Dad, and I help parents and families implement AI into their daily lives and routines, while also helping small businesses create tools and automated workflows that help their business actually get hours back each week.",
  role: "speaker" as const,
  requirePasswordChange: false,
};

const SPEAKER_ASSIGNED_EVENTS = ["denver-2026", "chicago-2026", "seattle-2026", "orlando-2026"];

export async function seedProductionData(): Promise<{ success: boolean; message: string; details: string[] }> {
  const details: string[] = [];
  
  try {
    // 1. Seed Events
    for (const eventData of EVENTS_2026) {
      const existing = await db.select().from(events).where(eq(events.slug, eventData.slug)).limit(1);
      if (existing.length === 0) {
        await db.insert(events).values(eventData);
        details.push(`Created event: ${eventData.name}`);
      } else {
        details.push(`Event already exists: ${eventData.name}`);
      }
    }

    // 2. Seed Admin Users
    const createdAdmins: { email: string; password: string }[] = [];
    for (const adminData of ADMIN_USERS) {
      const existing = await db.select().from(users).where(eq(users.email, adminData.email)).limit(1);
      if (existing.length === 0) {
        const tempPassword = generateSecurePassword();
        const hashedPassword = await bcrypt.hash(tempPassword, 10);
        await db.insert(users).values({
          ...adminData,
          password: hashedPassword,
          requirePasswordChange: true,
        });
        createdAdmins.push({ email: adminData.email, password: tempPassword });
        details.push(`Created admin: ${adminData.email} (temporary password will be shown)`);
      } else {
        details.push(`Admin already exists: ${adminData.email}`);
      }
    }
    
    if (createdAdmins.length > 0) {
      details.push("--- TEMPORARY ADMIN PASSWORDS (save these securely!) ---");
      for (const admin of createdAdmins) {
        details.push(`  ${admin.email}: ${admin.password}`);
      }
      details.push("--- END PASSWORDS ---");
    }

    // 3. Create Speaker User (Warren)
    let speakerUserId: string;
    const existingSpeakerUser = await db.select().from(users).where(eq(users.email, SPEAKER_USER.email)).limit(1);
    
    if (existingSpeakerUser.length === 0) {
      const tempSpeakerPassword = generateSecurePassword();
      const hashedPassword = await bcrypt.hash(tempSpeakerPassword, 10);
      const [newUser] = await db.insert(users).values({
        ...SPEAKER_USER,
        password: hashedPassword,
        requirePasswordChange: true,
      }).returning();
      speakerUserId = newUser.id;
      details.push(`Created speaker user: ${SPEAKER_USER.email}`);
      details.push(`--- SPEAKER TEMPORARY PASSWORD ---`);
      details.push(`  ${SPEAKER_USER.email}: ${tempSpeakerPassword}`);
      details.push(`--- END SPEAKER PASSWORD ---`);
    } else {
      speakerUserId = existingSpeakerUser[0].id;
      details.push(`Speaker user already exists: ${SPEAKER_USER.email}`);
    }

    // 4. Create Speaker Profile
    let speakerId: string;
    const existingSpeaker = await db.select().from(speakers).where(eq(speakers.userId, speakerUserId)).limit(1);
    
    if (existingSpeaker.length === 0) {
      const [newSpeaker] = await db.insert(speakers).values({
        userId: speakerUserId,
        speakerCode: "WARREN2026",
        isActive: true,
      }).returning();
      speakerId = newSpeaker.id;
      details.push(`Created speaker profile with code: WARREN2026`);
    } else {
      speakerId = existingSpeaker[0].id;
      details.push(`Speaker profile already exists: ${existingSpeaker[0].speakerCode}`);
    }

    // 5. Assign speaker to events
    const allEvents = await db.select().from(events);
    for (const slug of SPEAKER_ASSIGNED_EVENTS) {
      const event = allEvents.find(e => e.slug === slug);
      if (!event) continue;

      const existingAssignment = await db.select().from(eventSpeakers)
        .where(eq(eventSpeakers.eventId, event.id))
        .limit(100);
      
      const alreadyAssigned = existingAssignment.some(a => a.speakerId === speakerId);
      
      if (!alreadyAssigned) {
        await db.insert(eventSpeakers).values({
          eventId: event.id,
          speakerId: speakerId,
        });
        details.push(`Assigned speaker to: ${event.name}`);
      } else {
        details.push(`Speaker already assigned to: ${event.name}`);
      }
    }

    return {
      success: true,
      message: "Production seed completed successfully",
      details,
    };
  } catch (error) {
    console.error("Error seeding production data:", error);
    return {
      success: false,
      message: `Error seeding production data: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details,
    };
  }
}

// Allow running directly from command line
if (require.main === module) {
  seedProductionData()
    .then(result => {
      console.log("\n" + "=".repeat(50));
      console.log(result.message);
      console.log("=".repeat(50));
      result.details.forEach(d => console.log("  - " + d));
      process.exit(result.success ? 0 : 1);
    })
    .catch(err => {
      console.error("Fatal error:", err);
      process.exit(1);
    });
}
