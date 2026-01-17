import { useRoute, Link } from "wouter";
import { Calendar, MapPin, Users, Clock, Hotel, ArrowLeft, Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MainLayout } from "@/components/layout/main-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { AgendaItem } from "@/components/ui/agenda-item";
import { PricingTier } from "@/components/ui/pricing-tier";
import { SpeakerCard } from "@/components/ui/speaker-card";
import { events2026, agendaSessions } from "@/lib/constants";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "What is included in my registration?",
    answer: "Your registration includes full-day access to all sessions, networking opportunities, materials, refreshments, and lunch. You'll also receive access to post-event resources and recordings.",
  },
  {
    question: "Can I get a refund if I can't attend?",
    answer: "We understand plans can change. Full refunds are available up to 30 days before the event. Within 30 days, we can transfer your registration to another event or to another attendee.",
  },
  {
    question: "Is there a dress code?",
    answer: "Business casual is recommended. We want you to feel comfortable while maintaining a professional environment.",
  },
  {
    question: "Will there be opportunities to network?",
    answer: "Absolutely! We've designed the agenda with multiple networking breaks and activities to help you connect with fellow attendees, speakers, and sponsors.",
  },
  {
    question: "What if I've attended a regional event before?",
    answer: "Regional attendees may qualify for special pricing on the Orlando International event. Use your speaker code or contact us for details.",
  },
];

export default function EventDetailPage() {
  const [, params] = useRoute("/events/:slug");
  const event = events2026.find((e) => e.slug === params?.slug);

  if (!event) {
    return (
      <MainLayout>
        <div className="py-20 text-center">
          <h1 className="text-2xl font-bold mb-4">Event Not Found</h1>
          <Link href="/events">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Events
            </Button>
          </Link>
        </div>
      </MainLayout>
    );
  }

  const isMain = event.type === "main";

  const pricingTiers = isMain
    ? [
        {
          name: "Early Bird",
          price: event.earlyBirdPrice,
          originalPrice: event.regularPrice,
          description: "Best value - limited availability",
          features: [
            "2-day full access",
            "All keynote sessions",
            "Networking events",
            "Materials & resources",
            "Meals included",
            "Priority seating",
          ],
          isPopular: true,
        },
        {
          name: "Regular",
          price: event.regularPrice,
          description: "Standard registration",
          features: [
            "2-day full access",
            "All keynote sessions",
            "Networking events",
            "Materials & resources",
            "Meals included",
          ],
        },
        {
          name: "Regional Attendee",
          price: event.specialPrice || 297,
          originalPrice: event.regularPrice,
          description: "For regional event attendees",
          features: [
            "2-day full access",
            "All keynote sessions",
            "Networking events",
            "Materials & resources",
            "Meals included",
            "Requires valid code",
          ],
        },
      ]
    : [
        {
          name: "Early Bird",
          price: event.earlyBirdPrice,
          originalPrice: event.regularPrice,
          description: "Best value - limited availability",
          features: [
            "Full-day access",
            "All keynote sessions",
            "Networking opportunities",
            "Materials & resources",
            "Lunch included",
          ],
          isPopular: true,
        },
        {
          name: "Regular",
          price: event.regularPrice,
          description: "Standard registration",
          features: [
            "Full-day access",
            "All keynote sessions",
            "Networking opportunities",
            "Materials & resources",
            "Lunch included",
          ],
        },
      ];

  const mockSpeakers = [
    { id: "1", name: "Speaker Name", title: "Title", company: "Company" },
    { id: "2", name: "Speaker Name", title: "Title", company: "Company" },
    { id: "3", name: "Speaker Name", title: "Title", company: "Company" },
    { id: "4", name: "Speaker Name", title: "Title", company: "Company" },
  ];

  return (
    <MainLayout>
      <section className="py-20 md:py-32 bg-gradient-to-b from-muted/50 to-background">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <Link href="/events" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <Badge variant={isMain ? "default" : "secondary"} className={isMain ? "bg-gold text-foreground" : ""}>
                {isMain ? "Main Event" : "Regional Summit"} • {event.region}
              </Badge>
              <h1 className="text-4xl md:text-6xl font-bold font-display">
                Goal Achievers Summit<br />
                <span className="text-gold-dark dark:text-gold">{event.city}</span>
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {event.description}
              </p>
              <div className="flex flex-wrap gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-gold-dark dark:text-gold" />
                  <span>{event.date}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-gold-dark dark:text-gold" />
                  <span>{event.venue}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-gold-dark dark:text-gold" />
                  <span>{event.expectedAttendance}+ Expected</span>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  size="lg"
                  className="bg-gold-dark hover:bg-gold-dark/90 text-white gap-2"
                  data-testid="button-event-register"
                >
                  Register Now from ${event.earlyBirdPrice}
                </Button>
                <Button size="lg" variant="outline" className="gap-2" data-testid="button-event-hotel">
                  <Hotel className="h-5 w-5" />
                  Book Hotel
                </Button>
              </div>
            </div>

            <Card className="p-6 bg-card">
              <h3 className="font-semibold text-lg mb-4">Quick Facts</h3>
              <dl className="space-y-4">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Date</dt>
                  <dd className="font-medium">{event.date}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Location</dt>
                  <dd className="font-medium">{event.city}, {event.state}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Venue</dt>
                  <dd className="font-medium">{event.venue}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Duration</dt>
                  <dd className="font-medium">{isMain ? "2 Days" : "1 Day"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Time</dt>
                  <dd className="font-medium">9:00 AM - 4:00 PM</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Early Bird</dt>
                  <dd className="font-bold text-gold-dark dark:text-gold">${event.earlyBirdPrice}</dd>
                </div>
              </dl>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Choose Your Ticket"
            subtitle="Select the registration option that works best for you."
            centered
            className="mb-12"
          />

          <div className={`grid grid-cols-1 ${isMain ? "md:grid-cols-3" : "md:grid-cols-2"} gap-8 max-w-4xl mx-auto`}>
            {pricingTiers.map((tier) => (
              <PricingTier key={tier.name} {...tier} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-4xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Event Agenda"
            subtitle="A transformational day designed to move you from vision to victory."
            centered
            className="mb-12"
          />

          <div className="space-y-4">
            <div className="text-center mb-8">
              <Badge variant="secondary" className="text-sm">
                <Clock className="h-4 w-4 mr-2" />
                9:00 AM - 4:00 PM
              </Badge>
            </div>

            <div className="space-y-3">
              {agendaSessions.map((session) => (
                <AgendaItem
                  key={session.time}
                  time={session.time}
                  title={session.title}
                  speaker={session.speaker}
                  description={session.description}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Featured Speakers"
            subtitle="Learn from expert communicators aligned with summit topics."
            centered
            className="mb-12"
          />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {mockSpeakers.map((speaker) => (
              <SpeakerCard key={speaker.id} {...speaker} />
            ))}
          </div>

          <div className="text-center mt-8">
            <Link href="/speakers">
              <Button variant="outline" data-testid="button-event-speakers">
                View All Speakers
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-3xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Frequently Asked Questions"
            centered
            className="mb-12"
          />

          <Accordion type="single" collapsible className="space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem
                key={index}
                value={`item-${index}`}
                className="bg-card border border-card-border rounded-lg px-6"
              >
                <AccordionTrigger className="text-left font-medium py-4" data-testid={`accordion-faq-${index}`}>
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-4">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-gold-dark text-white">
        <div className="max-w-4xl mx-auto px-6 md:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-display mb-6">
            Secure Your Spot Today
          </h2>
          <p className="text-lg text-white/80 mb-8">
            Don't miss your opportunity to join the Goal Achievers Summit in {event.city}. 
            Early bird pricing is available for a limited time.
          </p>
          <Button
            size="lg"
            className="bg-white text-gold-dark hover:bg-white/90 gap-2 text-lg px-8 py-6 rounded-full"
            data-testid="button-event-cta"
          >
            Register Now from ${event.earlyBirdPrice}
          </Button>
        </div>
      </section>
    </MainLayout>
  );
}
