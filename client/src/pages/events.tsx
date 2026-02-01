import { Link } from "wouter";
import { ArrowRight, Calendar, MapPin, Clock, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MainLayout } from "@/components/layout/main-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { EventCard } from "@/components/ui/event-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { events2026 } from "@/lib/constants";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import type { Event } from "@shared/schema";
import orlandoBanner from "@assets/GOALACHIEVERS26_Orlando_1768684333145.png";
import venueAerial from "@assets/AERIAL_VIEW__TOWER___LAGOON_POOL__SUNSET__1768684428400.webp";

// Get pricing tier based on days until event
function getPricingTier(eventDate: string): { tier: "founders" | "earlyBird" | "standard"; label: string } {
  const today = new Date();
  
  // Parse date - handle both single dates "May 8, 2026" and ranges "December 29-30, 2026"
  let dateStr = eventDate;
  // Check if it's a date range (contains a day range like "29-30")
  const rangeMatch = eventDate.match(/(\w+)\s+(\d+)-\d+,\s*(\d+)/);
  if (rangeMatch) {
    // Extract first date from range: "December 29-30, 2026" -> "December 29, 2026"
    dateStr = `${rangeMatch[1]} ${rangeMatch[2]}, ${rangeMatch[3]}`;
  }
  
  const event = new Date(dateStr);
  const daysUntil = Math.ceil((event.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  // Guard against invalid date parsing - default to founders if date is invalid
  if (isNaN(daysUntil) || daysUntil >= 60) {
    return { tier: "founders", label: "Founder's Price" };
  } else if (daysUntil >= 30) {
    return { tier: "earlyBird", label: "Early Bird" };
  }
  return { tier: "standard", label: "Standard" };
}

// Get the current price based on tier
function getCurrentPrice(event: typeof events2026[0]): { price: number; label: string } {
  const { tier, label } = getPricingTier(event.date);
  
  switch (tier) {
    case "founders":
      return { price: event.founderPrice, label };
    case "earlyBird":
      return { price: event.earlyBirdPrice, label };
    default:
      return { price: event.standardPrice, label };
  }
}

export default function EventsPage() {
  const regionalEvents = events2026.filter((e) => e.type === "regional");
  const mainEvent = events2026.find((e) => e.type === "main");
  
  // Fetch online events from database
  const { data: dbEvents = [] } = useQuery<Event[]>({
    queryKey: ['/api/events'],
  });
  
  // Filter for online events only (not the hardcoded regional/main events)
  const onlineEvents = dbEvents.filter((e) => e.eventType === "online" && e.isPublished);

  return (
    <MainLayout>
      <section className="py-20 md:py-32 bg-gradient-to-b from-muted/50 to-background">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-gold-dark dark:text-gold text-sm font-semibold tracking-wider uppercase mb-4">
              2026 National Regional Tour
            </p>
            <h1 className="text-4xl md:text-6xl font-bold font-display leading-tight mb-6">
              Choose Your<br />
              <span className="text-gold-dark dark:text-gold">Summit Experience</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              Join us at one of six regional one-day summits across the nation, then experience 
              the culminating 2-day international gathering in Orlando.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Regional Summits"
            subtitle="One-day transformational experiences in cities across America. Each regional event is designed to equip, encourage, and activate leaders."
            centered
            className="mb-12"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {regionalEvents.map((event) => (
              <EventCard key={event.id} {...event} />
            ))}
          </div>
        </div>
      </section>

      {/* Online Events Section */}
      {onlineEvents.length > 0 && (
        <section className="py-16 md:py-24 bg-muted/30">
          <div className="max-w-7xl mx-auto px-6 md:px-8">
            <SectionHeader
              title="Free Online Events"
              subtitle="Join us from anywhere in the world for these free virtual sessions designed to help you achieve your goals."
              centered
              className="mb-12"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {onlineEvents.map((event) => (
                <Link key={event.id} href={`/events/${event.slug}`}>
                  <Card className="h-full hover-elevate cursor-pointer" data-testid={`card-online-event-${event.id}`}>
                    <CardContent className="p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                          <Video className="h-3 w-3 mr-1" />
                          Online Webinar
                        </Badge>
                        <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                          FREE
                        </Badge>
                      </div>
                      <h3 className="text-lg font-bold font-display mb-2 line-clamp-2">
                        {event.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
                        {event.description || "Join us for this transformational online session."}
                      </p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4 text-gold-dark dark:text-gold" />
                        <span>
                          {event.startDate ? format(new Date(event.startDate), "MMMM d, yyyy") : "Date TBD"}
                          {event.startTime && ` | ${event.startTime}`}
                        </span>
                      </div>
                      <div className="mt-4">
                        <Button variant="outline" className="w-full gap-2" data-testid={`button-register-online-${event.id}`}>
                          Register Free
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {mainEvent && (
        <section className="py-16 md:py-24">
          <div className="max-w-7xl mx-auto px-6 md:px-8">
            <SectionHeader
              title="The Main Event"
              subtitle="The culminating 2-day international gathering where every region comes together as one global movement."
              centered
              className="mb-12"
            />

            <div className="max-w-5xl mx-auto mb-8">
              <div className="relative rounded-2xl overflow-hidden">
                <img 
                  src={orlandoBanner} 
                  alt="Goal Achievers Summit Orlando 2026 - December 29-30" 
                  className="w-full h-auto"
                />
              </div>
            </div>

            <div className="max-w-4xl mx-auto relative rounded-2xl overflow-hidden">
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${venueAerial})` }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/40" />
              <div className="relative z-10 p-8 md:p-12 text-white">
                <div className="max-w-xl">
                  <p className="text-gold text-sm font-semibold tracking-wider uppercase mb-2">
                    December 29-30, 2026
                  </p>
                  <h3 className="text-2xl md:text-3xl font-bold font-display mb-4">
                    Orlando, Florida
                  </h3>
                  <p className="text-white/80 mb-6">
                    Join us at the beautiful DoubleTree by Hilton at SeaWorld for the culminating 
                    2-day international gathering. Experience world-class speakers, transformational 
                    sessions, and connect with goal achievers from across the nation.
                  </p>
                  <div className="flex flex-wrap gap-4">
                    <Link href={`/events/${mainEvent.slug}`}>
                      <Button className="gap-2 bg-gold hover:bg-gold/90 text-foreground" data-testid="button-orlando-register">
                        Register for Orlando
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-center mt-8">
              <p className="text-muted-foreground">
                Attended a regional event? You may qualify for special $297 pricing.
              </p>
            </div>
          </div>
        </section>
      )}

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <SectionHeader
                title="Pricing"
                subtitle="Invest in your growth with our flexible pricing options."
              />
              <div className="space-y-4">
                {(() => {
                  const regionalEvent = regionalEvents[0];
                  const regionalPricing = getCurrentPrice(regionalEvent);
                  return (
                    <div className="p-4 rounded-lg bg-card border border-card-border">
                      <h3 className="font-semibold mb-2">Regional Events (One Day)</h3>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-gold-dark dark:text-gold">${regionalPricing.price}</span>
                        <span className="text-muted-foreground">{regionalPricing.label}</span>
                      </div>
                    </div>
                  );
                })()}
                {mainEvent && (() => {
                  const orlandoPricing = getCurrentPrice(mainEvent);
                  return (
                    <div className="p-4 rounded-lg bg-card border border-gold/30">
                      <h3 className="font-semibold mb-2">Orlando International (Two Days)</h3>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-gold-dark dark:text-gold">${orlandoPricing.price}</span>
                        <span className="text-muted-foreground">{orlandoPricing.label}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-2">
                        Regional attendees may qualify for special $297 pricing.
                      </p>
                    </div>
                  );
                })()}
                <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2">
                  <Clock className="h-4 w-4" />
                  <span>Prices increase 60 days and 30 days prior to each event.</span>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <SectionHeader
                title="2026 Tour Schedule"
                subtitle="Mark your calendar for these transformational dates."
              />
              <div className="space-y-3">
                {events2026.map((event) => (
                  <Link key={event.id} href={`/events/${event.slug}`}>
                    <div className="flex items-center gap-4 p-4 rounded-lg bg-card border border-card-border hover-elevate cursor-pointer">
                      <div className="flex-shrink-0 w-16 text-center">
                        <div className="text-xs text-muted-foreground uppercase">
                          {event.dateShort.split(" ")[0]}
                        </div>
                        <div className="text-2xl font-bold text-gold-dark dark:text-gold">
                          {event.dateShort.split(" ")[1]}
                        </div>
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold">{event.city}, {event.state}</h4>
                        <p className="text-sm text-muted-foreground">{event.region}</p>
                      </div>
                      <ArrowRight className="h-5 w-5 text-muted-foreground" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-gold-dark text-white">
        <div className="max-w-4xl mx-auto px-6 md:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-display mb-6">
            Ready to Join the Movement?
          </h2>
          <p className="text-lg text-white/80 mb-8">
            Secure your spot at one of our 2026 events and begin your journey from vision to victory.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/speak">
              <Button
                size="lg"
                className="bg-white text-gold-dark hover:bg-white/90 gap-2 text-lg px-8 py-6 rounded-full"
                data-testid="button-events-speak"
              >
                Become a Speaker
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/partnerships">
              <Button
                size="lg"
                variant="outline"
                className="border-white/30 text-white hover:bg-white/10 text-lg px-8 py-6 rounded-full"
                data-testid="button-events-partner"
              >
                Partner With Us
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
