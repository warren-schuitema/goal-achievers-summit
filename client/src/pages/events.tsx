import { Link } from "wouter";
import { ArrowRight, Calendar, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MainLayout } from "@/components/layout/main-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { EventCard } from "@/components/ui/event-card";
import { events2026 } from "@/lib/constants";
import orlandoBanner from "@assets/GOALACHIEVERS26_Orlando_1768684333145.png";
import venueAerial from "@assets/AERIAL_VIEW__TOWER___LAGOON_POOL__SUNSET__1768684428400.webp";

export default function EventsPage() {
  const regionalEvents = events2026.filter((e) => e.type === "regional");
  const mainEvent = events2026.find((e) => e.type === "main");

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
                <div className="p-4 rounded-lg bg-card border border-card-border">
                  <h3 className="font-semibold mb-2">Regional Events (One Day)</h3>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-gold-dark dark:text-gold">$297</span>
                    <span className="text-muted-foreground">Early Bird</span>
                  </div>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-xl font-medium">$497</span>
                    <span className="text-muted-foreground">Regular</span>
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-card border border-gold/30">
                  <h3 className="font-semibold mb-2">Orlando International (Two Days)</h3>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-gold-dark dark:text-gold">$497</span>
                    <span className="text-muted-foreground">Early Bird</span>
                  </div>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-xl font-medium">$997</span>
                    <span className="text-muted-foreground">Regular</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Regional attendees may qualify for special $297 pricing.
                  </p>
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
