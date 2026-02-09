import { useRoute, Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Calendar, MapPin, Users, Clock, Hotel, ArrowLeft, Building2, Handshake, Store, Coffee, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { MainLayout } from "@/components/layout/main-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { AgendaItem } from "@/components/ui/agenda-item";
import { PricingTier } from "@/components/ui/pricing-tier";
import { SpeakerCard } from "@/components/ui/speaker-card";
import { agendaSessions } from "@/lib/constants";
import { calculateTicketTier, getTicketTierLabel } from "@shared/schema";
import { formatDateUTC } from "@/lib/utils";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

import denverSkyline from "@assets/generated_images/denver_skyline_mountains.png";
import dallasSkyline from "@assets/generated_images/dallas_texas_skyline.png";
import chicagoSkyline from "@assets/generated_images/chicago_lakefront_skyline.png";
import phoenixSkyline from "@assets/generated_images/phoenix_desert_skyline.png";
import seattleSkyline from "@assets/generated_images/seattle_mountain_backdrop.png";
import atlantaSkyline from "@assets/generated_images/atlanta_georgia_skyline.png";
import orlandoSkyline from "@assets/generated_images/orlando_florida_sunset.png";

const citySkylines: Record<string, string> = {
  Denver: denverSkyline,
  Dallas: dallasSkyline,
  Chicago: chicagoSkyline,
  Phoenix: phoenixSkyline,
  Seattle: seattleSkyline,
  Atlanta: atlantaSkyline,
  Orlando: orlandoSkyline,
};

interface EventData {
  id: string;
  name: string;
  slug: string;
  description: string;
  city: string;
  state: string;
  venue: string | null;
  region: string;
  eventType: "regional" | "main" | "online";
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
  founderPrice: string;
  earlyBirdPrice: string;
  standardPrice: string;
  specialPrice: string | null;
  expectedAttendance: number;
  isPublished: boolean;
  zoomLink?: string | null;
}

// Helper function to format time for display (e.g., "09:00" -> "9:00 AM")
function formatTimeForDisplay(time: string | null | undefined): string | null {
  if (!time) return null;
  const [hours, minutes] = time.split(':').map(Number);
  if (isNaN(hours) || isNaN(minutes)) return null;
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  return `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`;
}

interface AgendaItemData {
  id: string;
  eventId: string;
  title: string;
  description: string | null;
  startTime: string;
  endTime: string;
  speakerId: string | null;
  speakerName: string | null;
  speakerTitle: string | null;
  sortOrder: number;
  isBreak: boolean;
  createdAt: string;
}

interface ParticipantData {
  speakers: {
    id: string;
    name: string;
    company: string;
    title: string;
    bio: string;
    headshotUrl: string;
    presentationTitle: string;
    socialLinks?: {
      website?: string;
      facebook?: string;
      linkedIn?: string;
      youtube?: string;
    } | null;
  }[];
  exhibitors: {
    id: string;
    name: string;
    company: string;
    website: string;
  }[];
  vendors: {
    id: string;
    name: string;
    company: string;
    website: string;
  }[];
  partners: {
    id: string;
    name: string;
    company: string;
    website: string;
  }[];
}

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

const cityAttractions: Record<string, { title: string; description: string; attractions: string[] }> = {
  Denver: {
    title: "Explore the Mile High City",
    description: "Extend your stay and discover everything Denver has to offer. From stunning mountain views to world-class dining, Denver is the perfect destination to combine professional growth with adventure.",
    attractions: [
      "Red Rocks Amphitheatre - iconic outdoor venue with stunning natural acoustics",
      "Rocky Mountain National Park - just an hour away for breathtaking alpine scenery",
      "Denver Art Museum - world-renowned collection in a stunning architectural landmark",
      "Larimer Square - historic block with boutiques, restaurants, and nightlife",
      "Denver Botanic Gardens - beautiful urban oasis with diverse plant collections",
      "Coors Field and Sports District - catch a game or explore downtown entertainment"
    ]
  },
  Dallas: {
    title: "Discover Big D",
    description: "Experience the vibrant culture, excellent cuisine, and rich history of Dallas. Extend your stay to explore one of Texas's most dynamic cities.",
    attractions: [
      "Dallas Arts District - largest urban arts district in the nation",
      "The Sixth Floor Museum at Dealey Plaza - historic site of JFK's assassination",
      "AT&T Stadium - home of the Dallas Cowboys and major events",
      "Deep Ellum - eclectic neighborhood with live music, art, and dining",
      "Dallas Arboretum and Botanical Garden - 66 acres of stunning gardens",
      "Bishop Arts District - charming area with local shops and restaurants"
    ]
  },
  Chicago: {
    title: "Experience the Windy City",
    description: "Chicago offers world-class architecture, incredible food, and unforgettable entertainment. Make your trip memorable with these must-see attractions.",
    attractions: [
      "Millennium Park and Cloud Gate (The Bean) - iconic public art and green space",
      "Art Institute of Chicago - one of the world's greatest art museums",
      "Navy Pier - lakefront entertainment destination with dining and attractions",
      "Magnificent Mile - premier shopping and dining on Michigan Avenue",
      "Willis Tower Skydeck - breathtaking views from the 103rd floor",
      "Chicago River Architecture Cruise - explore the city's famous skyline by boat"
    ]
  },
  Phoenix: {
    title: "Discover the Valley of the Sun",
    description: "Phoenix offers stunning desert landscapes, outdoor adventures, and a thriving culinary scene. Extend your stay to experience the best of Arizona.",
    attractions: [
      "Camelback Mountain - challenging hike with panoramic city views",
      "Desert Botanical Garden - showcase of desert plants from around the world",
      "Heard Museum - world-renowned collection of American Indian art",
      "Old Town Scottsdale - western charm with galleries, shops, and restaurants",
      "South Mountain Park - one of the largest municipal parks in the nation",
      "Taliesin West - Frank Lloyd Wright's desert masterpiece and architecture school"
    ]
  },
  Seattle: {
    title: "Explore the Emerald City",
    description: "Seattle combines natural beauty with urban sophistication. From coffee culture to tech innovation, there's something for everyone in the Pacific Northwest.",
    attractions: [
      "Pike Place Market - iconic public market with fresh produce and crafts",
      "Space Needle - the city's famous observation tower with stunning views",
      "Museum of Pop Culture (MoPOP) - interactive music, sci-fi, and pop culture exhibits",
      "Chihuly Garden and Glass - breathtaking glass art installations",
      "Seattle Waterfront - scenic walks, aquarium, and ferry rides",
      "Olympic and Rainier National Parks - world-class nature just hours away"
    ]
  },
  Atlanta: {
    title: "Explore the Capital of the South",
    description: "Atlanta blends rich history with modern innovation. Experience Southern hospitality, incredible food, and cultural landmarks during your visit.",
    attractions: [
      "Georgia Aquarium - one of the largest aquariums in the world",
      "World of Coca-Cola - interactive experience at the home of Coca-Cola",
      "Martin Luther King Jr. National Historical Park - birthplace and legacy",
      "Atlanta BeltLine - urban trail connecting neighborhoods with art and dining",
      "Piedmont Park - beautiful urban green space in the heart of the city",
      "Ponce City Market - food hall and rooftop entertainment in historic building"
    ]
  },
  Orlando: {
    title: "Orlando, Florida - #1 New Year's Eve Destination",
    description: "Ring in the New Year in style at Orlando, Florida - voted the #1 New Year's Eve destination in the United States. The Summit takes place just minutes from the Universal Epic Center, providing easy access to both professional growth and world-class entertainment. Extend your stay and enjoy incredible attractions, dining, and entertainment options with your family. Make this a trip that combines purpose with pleasure!",
    attractions: [
      "Walt Disney World Resort - the most magical place on Earth",
      "Universal Orlando Resort - thrilling theme parks and CityWalk entertainment",
      "SeaWorld Orlando - marine life exhibits and exciting rides",
      "ICON Park - observation wheel, attractions, and dining on I-Drive",
      "Kennedy Space Center - just an hour away for space exploration",
      "Disney Springs - world-class shopping, dining, and entertainment"
    ]
  }
};

export default function EventDetailPage() {
  const [, params] = useRoute("/events/:slug");
  const [, setLocation] = useLocation();

  const { data: event, isLoading: eventLoading } = useQuery<EventData>({
    queryKey: ['/api/events', params?.slug],
    enabled: !!params?.slug,
  });

  const { data: participants } = useQuery<ParticipantData>({
    queryKey: ['/api/events', event?.id, 'participants'],
    enabled: !!event?.id,
  });

  const { data: agendaItems } = useQuery<AgendaItemData[]>({
    queryKey: ['/api/public/events', params?.slug, 'agenda'],
    enabled: !!params?.slug,
  });

  if (eventLoading) {
    return (
      <MainLayout>
        <div className="py-20">
          <div className="max-w-7xl mx-auto px-6 md:px-8 space-y-8">
            <Skeleton className="h-12 w-96" />
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        </div>
      </MainLayout>
    );
  }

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

  const isMain = event.eventType === "main";
  const isOnline = event.eventType === "online";
  const eventDate = new Date(event.startDate);
  const currentTier = calculateTicketTier(eventDate);
  const currentTierLabel = getTicketTierLabel(currentTier);
  const formattedDate = formatDateUTC(event.startDate);
  
  // Format time display
  const startTimeDisplay = formatTimeForDisplay(event.startTime);
  const endTimeDisplay = formatTimeForDisplay(event.endTime);
  const timeDisplay = startTimeDisplay 
    ? endTimeDisplay 
      ? `${startTimeDisplay} - ${endTimeDisplay}${isOnline ? ' EST' : ''}` 
      : `${startTimeDisplay}${isOnline ? ' EST' : ''}`
    : null;

  // Determine current price based on tier
  const currentPrice = currentTier === "founders" 
    ? event.founderPrice 
    : currentTier === "early_bird" 
      ? event.earlyBirdPrice 
      : event.standardPrice;

  // Navigate to checkout when "Get Tickets" is clicked
  const handleGetTickets = () => {
    setLocation(`/events/${event.slug}/checkout`);
  };

  // Only show the current pricing tier (based on days until event)
  const getCurrentTierData = () => {
    // Online events are always free
    if (isOnline) {
      return {
        name: "Free Registration",
        price: 0,
        description: "Join us online - No cost!",
        features: [
          "Live webinar access",
          "Interactive Q&A",
          "Zoom link via email",
          "Recording access (if available)",
        ],
        isPopular: true,
        onSelect: handleGetTickets,
      };
    }

    const baseFeatures = isMain
      ? [
          "2-day full access",
          "All keynote sessions",
          "Networking events",
          "Materials & resources",
          "Meals included",
        ]
      : [
          "Full-day access",
          "All keynote sessions",
          "Networking opportunities",
          "Materials & resources",
          "Lunch included",
        ];

    if (currentTier === "founders") {
      return {
        name: "Founder's Rate",
        price: parseFloat(event.founderPrice),
        originalPrice: parseFloat(event.standardPrice),
        description: "Best value - 60+ days before event",
        features: isMain ? [...baseFeatures, "Priority seating"] : baseFeatures,
        isPopular: true,
        onSelect: handleGetTickets,
      };
    } else if (currentTier === "early_bird") {
      return {
        name: "Early Bird Rate",
        price: parseFloat(event.earlyBirdPrice),
        originalPrice: parseFloat(event.standardPrice),
        description: "Save now - 30-59 days before event",
        features: baseFeatures,
        isPopular: true,
        onSelect: handleGetTickets,
      };
    } else {
      return {
        name: "Standard Rate",
        price: parseFloat(event.standardPrice),
        description: "Available now",
        features: baseFeatures,
        isPopular: true,
        onSelect: handleGetTickets,
      };
    }
  };

  const currentPricingTier = getCurrentTierData();

  const hasAgendaItems = agendaItems && agendaItems.length > 0;
  const hasSpeakers = participants?.speakers && participants.speakers.length > 0;
  const hasSponsors = participants && (
    (participants.exhibitors?.length > 0) || 
    (participants.vendors?.length > 0) || 
    (participants.partners?.length > 0)
  );

  const citySkylineImage = citySkylines[event.city];

  return (
    <MainLayout>
      <section className="relative py-20 md:py-32 overflow-hidden">
        {citySkylineImage && (
          <>
            <div
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${citySkylineImage})` }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/70 to-background" />
          </>
        )}
        {!citySkylineImage && (
          <div className="absolute inset-0 bg-gradient-to-b from-muted/50 to-background" />
        )}
        <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-8">
          <Link href="/events" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={isMain ? "default" : isOnline ? "outline" : "secondary"} className={isMain ? "bg-gold text-foreground" : isOnline ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border-blue-300" : ""}>
                  {isOnline ? "Online Webinar" : isMain ? "Main Event" : "Regional Summit"} {!isOnline && `• ${event.region}`}
                </Badge>
                {isOnline ? (
                  <Badge variant="outline" className="text-green-600 dark:text-green-400 border-green-600 dark:border-green-400">
                    FREE
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-gold-dark dark:text-gold border-gold-dark dark:border-gold">
                    {currentTierLabel} Available
                  </Badge>
                )}
              </div>
              <h1 className="text-4xl md:text-6xl font-bold font-display">
                {event.name}
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {event.description || `Join us in ${event.city} for a transformational day of goal achievement, leadership, and personal growth.`}
              </p>
              <div className="flex flex-wrap gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-gold-dark dark:text-gold" />
                  <span>{formattedDate}{timeDisplay && ` | ${timeDisplay}`}</span>
                </div>
                {isOnline ? (
                  <div className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-gold-dark dark:text-gold" />
                    <span>Online via Zoom</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-gold-dark dark:text-gold" />
                    <span>{event.city}, {event.state}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-gold-dark dark:text-gold" />
                  <span>{event.expectedAttendance}+ Expected</span>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href={`/events/${event.slug}/checkout`}>
                  <Button
                    size="lg"
                    className="bg-gold-dark hover:bg-gold-dark/90 text-white gap-2"
                    data-testid="button-event-register"
                  >
                    {isOnline ? "Register for Free" : `Register Now from $${currentPrice}`}
                  </Button>
                </Link>
                {!isOnline && event.venue && (
                  <Button size="lg" variant="outline" className="gap-2" data-testid="button-event-hotel">
                    <Hotel className="h-5 w-5" />
                    Book Hotel
                  </Button>
                )}
              </div>
            </div>

            <Card className="p-6 bg-card/95 backdrop-blur-sm">
              <h3 className="font-semibold text-lg mb-4">Quick Facts</h3>
              <dl className="space-y-4">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Date</dt>
                  <dd className="font-medium">{formattedDate}</dd>
                </div>
                {timeDisplay && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Time</dt>
                    <dd className="font-medium">{timeDisplay}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">{isOnline ? "Format" : "Location"}</dt>
                  <dd className="font-medium">{isOnline ? "Online Webinar (Zoom)" : `${event.city}, ${event.state}`}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Duration</dt>
                  <dd className="font-medium">{isOnline ? "Live Session" : isMain ? "2 Days" : "1 Day"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">{isOnline ? "Price" : "Current Rate"}</dt>
                  <dd className="font-medium text-gold-dark dark:text-gold">{isOnline ? "FREE" : currentTierLabel}</dd>
                </div>
              </dl>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Registration Investment"
            subtitle="We strive to keep the Summit accessible while honoring the value of the experience."
            centered
            className="mb-12"
          />

          <div className="flex justify-center">
            <div className="w-full max-w-md">
              <PricingTier {...currentPricingTier} />
            </div>
          </div>
        </div>
      </section>

      {hasAgendaItems ? (
        <section className="py-16 md:py-24 bg-muted/30" data-testid="section-event-agenda">
          <div className="max-w-4xl mx-auto px-6 md:px-8">
            <SectionHeader
              title="Event Schedule"
              subtitle="A transformational day designed to move you from vision to victory."
              centered
              className="mb-12"
            />

            <Card className="p-6 md:p-8" data-testid="card-agenda">
              <div className="space-y-0">
                {agendaItems.map((item, index) => {
                  const startFormatted = formatTimeForDisplay(item.startTime);
                  const endFormatted = formatTimeForDisplay(item.endTime);
                  const timeRange = startFormatted && endFormatted
                    ? `${startFormatted} - ${endFormatted}`
                    : startFormatted || '';

                  return (
                    <div
                      key={item.id}
                      className={`flex gap-4 md:gap-6 py-4 ${index !== agendaItems.length - 1 ? 'border-b' : ''} ${item.isBreak ? 'bg-muted/40 -mx-6 md:-mx-8 px-6 md:px-8 rounded-md' : ''}`}
                      data-testid={`agenda-item-${item.id}`}
                    >
                      <div className="flex-shrink-0 w-10 flex flex-col items-center pt-1">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${item.isBreak ? 'bg-muted' : 'bg-gold/10'}`}>
                          {item.isBreak ? (
                            <Coffee className="h-4 w-4 text-muted-foreground" />
                          ) : item.speakerName ? (
                            <Mic className="h-4 w-4 text-gold-dark dark:text-gold" />
                          ) : (
                            <Clock className="h-4 w-4 text-gold-dark dark:text-gold" />
                          )}
                        </div>
                        {index !== agendaItems.length - 1 && (
                          <div className="w-px flex-1 bg-border mt-2" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-muted-foreground" data-testid={`agenda-time-${item.id}`}>
                            {timeRange}
                          </span>
                          {item.isBreak && (
                            <Badge variant="secondary" className="text-xs">Break</Badge>
                          )}
                        </div>
                        <h4 className={`font-semibold ${item.isBreak ? 'text-muted-foreground' : ''}`} data-testid={`agenda-title-${item.id}`}>
                          {item.title}
                        </h4>
                        {item.description && (
                          <p className="text-sm text-muted-foreground mt-1" data-testid={`agenda-description-${item.id}`}>
                            {item.description}
                          </p>
                        )}
                        {item.speakerName ? (
                          <div className="flex items-center gap-2 mt-2" data-testid={`agenda-speaker-${item.id}`}>
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="text-xs bg-gold/10 text-gold-dark">
                                {item.speakerName.split(' ').map(n => n[0]).join('').toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm font-medium">{item.speakerName}</span>
                            {item.speakerTitle && (
                              <span className="text-sm text-muted-foreground">· {item.speakerTitle}</span>
                            )}
                          </div>
                        ) : !item.isBreak && (
                          <div className="flex items-center gap-2 mt-2" data-testid={`agenda-speaker-tba-${item.id}`}>
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="text-xs bg-muted text-muted-foreground">
                                ?
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm text-muted-foreground italic">Speaker TBA</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </section>
      ) : !isOnline && (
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
      )}

      {hasSpeakers && (
        <section className="py-16 md:py-24">
          <div className="max-w-7xl mx-auto px-6 md:px-8">
            <SectionHeader
              title="Featured Speakers"
              subtitle="Learn from expert communicators aligned with summit topics."
              centered
              className="mb-12"
            />

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {participants.speakers.map((speaker) => (
                <SpeakerCard 
                  key={speaker.id} 
                  id={speaker.id}
                  name={speaker.name}
                  title={speaker.presentationTitle || speaker.title}
                  company={speaker.company}
                  imageUrl={speaker.headshotUrl}
                  bio={speaker.bio}
                  socialLinks={speaker.socialLinks || undefined}
                />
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
      )}

      {hasSponsors && (
        <section className="py-16 md:py-24 bg-muted/30">
          <div className="max-w-7xl mx-auto px-6 md:px-8">
            <SectionHeader
              title="Our Partners & Sponsors"
              subtitle="Thank you to our amazing partners making this event possible."
              centered
              className="mb-12"
            />

            <div className="space-y-12">
              {participants.partners && participants.partners.length > 0 && (
                <div>
                  <div className="flex items-center justify-center gap-2 mb-6">
                    <Handshake className="h-5 w-5 text-gold-dark dark:text-gold" />
                    <h3 className="text-lg font-semibold">Partners</h3>
                  </div>
                  <div className="flex flex-wrap justify-center gap-8">
                    {participants.partners.map((partner) => (
                      <Card key={partner.id} className="p-6 flex flex-col items-center text-center min-w-[200px]" data-testid={`card-partner-${partner.id}`}>
                        <Avatar className="h-16 w-16 mb-3">
                          <AvatarFallback className="bg-gold/10 text-gold-dark text-lg font-semibold">
                            {partner.company ? partner.company[0].toUpperCase() : partner.name[0].toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <p className="font-semibold">{partner.company || partner.name}</p>
                        {partner.website && (
                          <a href={partner.website} target="_blank" rel="noopener noreferrer" className="text-sm text-muted-foreground hover:text-gold-dark">
                            Visit Website
                          </a>
                        )}
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {participants.exhibitors && participants.exhibitors.length > 0 && (
                <div>
                  <div className="flex items-center justify-center gap-2 mb-6">
                    <Building2 className="h-5 w-5 text-gold-dark dark:text-gold" />
                    <h3 className="text-lg font-semibold">Exhibitors</h3>
                  </div>
                  <div className="flex flex-wrap justify-center gap-8">
                    {participants.exhibitors.map((exhibitor) => (
                      <Card key={exhibitor.id} className="p-6 flex flex-col items-center text-center min-w-[200px]" data-testid={`card-exhibitor-${exhibitor.id}`}>
                        <Avatar className="h-16 w-16 mb-3">
                          <AvatarFallback className="bg-muted text-muted-foreground text-lg font-semibold">
                            {exhibitor.company ? exhibitor.company[0].toUpperCase() : exhibitor.name[0].toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <p className="font-semibold">{exhibitor.company || exhibitor.name}</p>
                        {exhibitor.website && (
                          <a href={exhibitor.website} target="_blank" rel="noopener noreferrer" className="text-sm text-muted-foreground hover:text-gold-dark">
                            Visit Website
                          </a>
                        )}
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {participants.vendors && participants.vendors.length > 0 && (
                <div>
                  <div className="flex items-center justify-center gap-2 mb-6">
                    <Store className="h-5 w-5 text-gold-dark dark:text-gold" />
                    <h3 className="text-lg font-semibold">Vendors</h3>
                  </div>
                  <div className="flex flex-wrap justify-center gap-8">
                    {participants.vendors.map((vendor) => (
                      <Card key={vendor.id} className="p-6 flex flex-col items-center text-center min-w-[200px]" data-testid={`card-vendor-${vendor.id}`}>
                        <Avatar className="h-16 w-16 mb-3">
                          <AvatarFallback className="bg-muted text-muted-foreground text-lg font-semibold">
                            {vendor.company ? vendor.company[0].toUpperCase() : vendor.name[0].toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <p className="font-semibold">{vendor.company || vendor.name}</p>
                        {vendor.website && (
                          <a href={vendor.website} target="_blank" rel="noopener noreferrer" className="text-sm text-muted-foreground hover:text-gold-dark">
                            Visit Website
                          </a>
                        )}
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="py-16 md:py-24">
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

      {cityAttractions[event.city] && (
        <section className="py-16 md:py-24 bg-muted/30">
          <div className="max-w-4xl mx-auto px-6 md:px-8">
            <SectionHeader
              title={cityAttractions[event.city].title}
              subtitle={cityAttractions[event.city].description}
              centered
              className="mb-12"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cityAttractions[event.city].attractions.map((attraction, index) => (
                <Card key={index} className="p-4 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-gold/10 flex items-center justify-center flex-shrink-0">
                    <MapPin className="h-4 w-4 text-gold-dark dark:text-gold" />
                  </div>
                  <p className="text-sm text-muted-foreground">{attraction}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="py-16 md:py-24 bg-gold-dark text-white">
        <div className="max-w-4xl mx-auto px-6 md:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-display mb-6">
            Secure Your Spot Today
          </h2>
          <p className="text-lg text-white/80 mb-8">
            Don't miss your opportunity to join {event.name}. 
            {isOnline ? " Registration is free!" :
             currentTier === "founders" ? " Founder's Rate pricing is available for a limited time." : 
             currentTier === "early_bird" ? " Early Bird pricing is available now." :
             " Register now to secure your spot."}
          </p>
          <Link href={`/events/${event.slug}/checkout`}>
            <Button
              size="lg"
              className="bg-white text-gold-dark hover:bg-white/90 gap-2 text-lg px-8 py-6 rounded-full"
              data-testid="button-event-cta"
            >
              Register Now from ${currentPrice}
            </Button>
          </Link>
        </div>
      </section>
    </MainLayout>
  );
}
