import { Link } from "wouter";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Target, Users, Lightbulb, Award, Mic, Calendar, MapPin, Globe, Facebook, Linkedin, Youtube } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MainLayout } from "@/components/layout/main-layout";
import { EventCard } from "@/components/ui/event-card";
import { SectionHeader } from "@/components/ui/section-header";
import { FeatureCard } from "@/components/ui/feature-card";
import { TestimonialCard } from "@/components/ui/testimonial-card";
import { SpeakerCard } from "@/components/ui/speaker-card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { EventPartnersSection } from "@/components/event-partners-section";
import { events2026 } from "@/lib/constants";
import heroImage1 from "@assets/generated_images/conference_sunrise_collaboration.png";
import heroImage2 from "@assets/generated_images/speaker_inspiring_audience.png";
import heroImage3 from "@assets/generated_images/networking_celebration_moment.png";
import heroImage4 from "@assets/generated_images/team_celebrating_success.png";

const heroImages = [heroImage1, heroImage2, heroImage3, heroImage4];

const features = [
  {
    icon: Target,
    title: "Clarity & Vision",
    description: "Gain crystal-clear direction for your goals and discover the path from vision to victory.",
  },
  {
    icon: Users,
    title: "Powerful Connections",
    description: "Network with like-minded achievers, industry leaders, and expert speakers.",
  },
  {
    icon: Lightbulb,
    title: "Actionable Strategies",
    description: "Learn proven frameworks and practical tools you can implement immediately.",
  },
  {
    icon: Award,
    title: "Personal Breakthrough",
    description: "Break through internal barriers and limiting beliefs that hold you back.",
  },
  {
    icon: Mic,
    title: "Expert Speakers",
    description: "Learn from 10-12 seasoned professional speakers at each event.",
  },
  {
    icon: Calendar,
    title: "Flexible Schedule",
    description: "Choose from 6 regional events or join us for the main Orlando gathering.",
  },
];

const testimonials = [
  {
    id: "1",
    quote: "Learnt a lot. Met some outstanding people. Built out my network. Came back with some ideas to fire up 2026!!",
    name: "Dr. Deepak Bhootra",
    title: "2025 Summit Speaker",
    company: "",
  },
  {
    id: "2",
    quote: "It was such an honor and my pleasure to be involved in the very 1st Goal Achievers Summit! I was humbled to be asked to serve as the closing speaker, and I look forward to a Freakin Awesome event in 2026!",
    name: "CHRISTOPH merrill",
    title: "Chief Habit Freak @ Habit Freak | Motivational Speaker",
    company: "2025 Closing Keynote Speaker",
  },
];

interface FeaturedSpeaker {
  id: string;
  name: string;
  title: string;
  company: string;
  imageUrl: string;
  eventCities: string[];
  socialLinks?: {
    website?: string;
    facebook?: string;
    linkedIn?: string;
    youtube?: string;
  } | null;
}

const placeholderSpeakers = [
  { id: "1", name: "Featured Speaker", title: "Leadership Expert", company: "Coming Soon" },
  { id: "2", name: "Featured Speaker", title: "Business Strategist", company: "Coming Soon" },
  { id: "3", name: "Featured Speaker", title: "Mindset Coach", company: "Coming Soon" },
  { id: "4", name: "Featured Speaker", title: "Peak Performance Coach", company: "Coming Soon" },
];

export default function HomePage() {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const { data: featuredSpeakersData } = useQuery<FeaturedSpeaker[]>({
    queryKey: ['/api/public/featured-speakers'],
  });

  const hasFeaturedSpeakers = featuredSpeakersData && featuredSpeakersData.length > 0;

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % heroImages.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <MainLayout>
      <section className="relative min-h-[600px] md:min-h-[700px] flex items-center justify-center overflow-hidden">
        {heroImages.map((image, index) => (
          <div
            key={index}
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ${
              index === currentImageIndex ? "opacity-100" : "opacity-0"
            }`}
            style={{ backgroundImage: `url(${image})` }}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/60" />
        
        <div className="relative z-10 max-w-4xl mx-auto px-6 md:px-8 text-center text-white">
          <div className="space-y-6">
            <p className="text-gold text-sm md:text-base font-semibold tracking-wider uppercase">
              2026 National Regional Tour
            </p>
            <h1 className="text-5xl md:text-7xl font-bold font-display leading-tight">
              From Vision<br />
              <span className="text-gold">to Victory</span>
            </h1>
            <p className="text-lg md:text-xl text-white/80 max-w-2xl mx-auto leading-relaxed">
              A high-impact leadership experience designed to equip, encourage, and activate 
              leaders across the nation. Six regions. One global gathering.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Link href="/events">
                <Button
                  size="lg"
                  className="bg-gold hover:bg-gold/90 text-foreground gap-2 text-lg px-8 py-6 rounded-full"
                  data-testid="button-hero-events"
                >
                  View 2026 Events
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <Link href="/speak">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/30 text-white bg-white/10 backdrop-blur-sm hover:bg-white/20 gap-2 text-lg px-8 py-6 rounded-full"
                  data-testid="button-hero-speak"
                >
                  Become a Speaker
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 text-white/60 text-sm">
          <MapPin className="h-4 w-4" />
          <span>6 Regional Events + Orlando International Gathering</span>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="2026 Event Tour"
            subtitle="Join us at one of our regional summits or experience the culminating 2-day international gathering in Orlando."
            centered
            className="mb-12"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {events2026.map((event) => (
              <EventCard key={event.id} {...event} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Why Attend?"
            subtitle="The Goal Achievers Summit is more than an event — it's a movement designed to transform your vision into measurable results."
            centered
            className="mb-12"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature) => (
              <FeatureCard key={feature.title} {...feature} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Featured Speakers"
            subtitle="Learn from seasoned professional communicators aligned with summit topics including goal achievement, leadership, influence, and execution."
            centered
            className="mb-12"
          />

          {hasFeaturedSpeakers ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {featuredSpeakersData.map((speaker) => {
                const initials = speaker.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2);
                return (
                  <div
                    key={speaker.id}
                    className="group flex flex-col items-center text-center space-y-4 p-4"
                    data-testid={`card-featured-speaker-${speaker.id}`}
                  >
                    <Avatar className="h-32 w-32 ring-4 ring-background shadow-lg group-hover:ring-gold/20 transition-all">
                      <AvatarImage src={speaker.imageUrl} alt={speaker.name} />
                      <AvatarFallback className="text-2xl font-semibold bg-muted">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="space-y-1">
                      <h3 className="font-semibold text-lg">{speaker.name}</h3>
                      <p className="text-sm text-muted-foreground">{speaker.title}</p>
                      {speaker.company && (
                        <p className="text-xs text-muted-foreground/70">{speaker.company}</p>
                      )}
                    </div>
                    {speaker.socialLinks && (speaker.socialLinks.website || speaker.socialLinks.facebook || speaker.socialLinks.linkedIn || speaker.socialLinks.youtube) && (
                      <div className="flex items-center gap-3">
                        {speaker.socialLinks.website && (
                          <a href={speaker.socialLinks.website} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors" title="Website" data-testid={`link-featured-speaker-website-${speaker.id}`}>
                            <Globe className="h-4 w-4" />
                          </a>
                        )}
                        {speaker.socialLinks.facebook && (
                          <a href={speaker.socialLinks.facebook} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors" title="Facebook" data-testid={`link-featured-speaker-facebook-${speaker.id}`}>
                            <Facebook className="h-4 w-4" />
                          </a>
                        )}
                        {speaker.socialLinks.linkedIn && (
                          <a href={speaker.socialLinks.linkedIn} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors" title="LinkedIn" data-testid={`link-featured-speaker-linkedin-${speaker.id}`}>
                            <Linkedin className="h-4 w-4" />
                          </a>
                        )}
                        {speaker.socialLinks.youtube && (
                          <a href={speaker.socialLinks.youtube} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors" title="YouTube" data-testid={`link-featured-speaker-youtube-${speaker.id}`}>
                            <Youtube className="h-4 w-4" />
                          </a>
                        )}
                      </div>
                    )}
                    {speaker.eventCities.length > 0 && (
                      <div className="flex flex-wrap justify-center gap-1">
                        {speaker.eventCities.map((city) => (
                          <Badge key={city} variant="secondary" className="text-xs">
                            <MapPin className="h-3 w-3 mr-1" />
                            {city}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="relative">
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div className="bg-gold-dark/95 text-white px-8 py-4 rounded-lg shadow-lg">
                  <p className="text-lg font-semibold text-center">Coming Soon</p>
                  <p className="text-sm text-white/80 text-center">2026 Speaker Lineup Being Finalized</p>
                </div>
              </div>
              <div className="opacity-40 pointer-events-none">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {placeholderSpeakers.map((speaker) => (
                    <SpeakerCard key={speaker.id} {...speaker} />
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="text-center mt-12">
            <Link href="/speakers">
              <Button variant="outline" className="gap-2" data-testid="button-view-speakers">
                View All Speakers
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="What Attendees Say"
            subtitle="Hear from leaders who have experienced the transformative power of the Goal Achievers Summit."
            centered
            className="mb-12"
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {testimonials.map((testimonial) => (
              <TestimonialCard key={testimonial.id} {...testimonial} />
            ))}
          </div>
        </div>
      </section>

      <EventPartnersSection className="bg-muted/30" />

      <section className="py-16 md:py-24 bg-gold-dark text-white">
        <div className="max-w-4xl mx-auto px-6 md:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-display mb-6">
            Ready to Transform Your Vision into Victory?
          </h2>
          <p className="text-lg text-white/80 mb-8 max-w-2xl mx-auto">
            Join thousands of goal achievers at our 2026 events. Register now to secure your 
            spot and take the first step toward your breakthrough.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/events">
              <Button
                size="lg"
                className="bg-white text-gold-dark hover:bg-white/90 gap-2 text-lg px-8 py-6 rounded-full"
                data-testid="button-cta-register"
              >
                Register Now
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/contact">
              <Button
                size="lg"
                variant="outline"
                className="border-white/30 text-white hover:bg-white/10 text-lg px-8 py-6 rounded-full"
                data-testid="button-cta-contact"
              >
                Contact Us
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
