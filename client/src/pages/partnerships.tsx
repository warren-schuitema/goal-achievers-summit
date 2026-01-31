import { Link } from "wouter";
import { ArrowRight, Award, Users, Megaphone, Target, Building, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MainLayout } from "@/components/layout/main-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { EventPartnersSection } from "@/components/event-partners-section";

const partnershipTypes = [
  {
    title: "Exhibitor",
    description: "Showcase your products or services to our engaged audience.",
    icon: Building,
    features: [
      "Exhibition booth space",
      "Logo on event materials",
      "Access to attendee list",
      "Promotional materials distribution",
    ],
    cta: "Apply as Exhibitor",
    href: "/exhibit",
  },
  {
    title: "Sponsor",
    description: "Maximize brand visibility and connect with our community.",
    icon: Award,
    features: [
      "Premium logo placement",
      "Speaking opportunity",
      "VIP networking access",
      "Social media promotion",
      "Complimentary registrations",
    ],
    cta: "Become a Sponsor",
    href: "/sponsor",
    featured: true,
  },
  {
    title: "Vendor",
    description: "Provide products or services to support our events.",
    icon: Gift,
    features: [
      "Vendor booth space",
      "Program listing",
      "Networking opportunities",
      "Access to attendees",
    ],
    cta: "Apply as Vendor",
    href: "/vendor",
  },
];

const benefits = [
  {
    icon: Users,
    title: "Targeted Audience",
    description: "Connect with 2,000+ growth-minded professionals, entrepreneurs, and leaders actively seeking solutions.",
  },
  {
    icon: Megaphone,
    title: "Brand Exposure",
    description: "Gain visibility across 7 events nationwide with comprehensive marketing and promotional support.",
  },
  {
    icon: Target,
    title: "Lead Generation",
    description: "Access to attendee information and networking opportunities that convert to qualified leads.",
  },
  {
    icon: Award,
    title: "Thought Leadership",
    description: "Position your brand alongside industry experts and established thought leaders.",
  },
];

export default function PartnershipsPage() {
  return (
    <MainLayout>
      <section className="py-20 md:py-32 bg-gradient-to-b from-muted/50 to-background">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-gold-dark dark:text-gold text-sm font-semibold tracking-wider uppercase mb-4">
              Partner With Us
            </p>
            <h1 className="text-4xl md:text-6xl font-bold font-display leading-tight mb-6">
              Grow Your Brand<br />
              <span className="text-gold-dark dark:text-gold">With Our Community</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              Join the Goal Achievers Summit as a partner, sponsor, exhibitor, or vendor. 
              Connect with growth-minded professionals across the nation.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Partnership Opportunities"
            subtitle="Choose the partnership level that aligns with your goals."
            centered
            className="mb-12"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {partnershipTypes.map((type) => (
              <Card
                key={type.title}
                className={`p-6 ${type.featured ? "border-gold ring-2 ring-gold/20" : ""}`}
                data-testid={`card-partnership-${type.title.toLowerCase()}`}
              >
                {type.featured && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gold text-foreground">
                    Most Popular
                  </Badge>
                )}
                <div className="space-y-6">
                  <div className="flex flex-col items-center text-center">
                    <div className="p-3 rounded-xl bg-gold/10 mb-4">
                      <type.icon className="h-8 w-8 text-gold-dark dark:text-gold" />
                    </div>
                    <h3 className="text-xl font-bold">{type.title}</h3>
                    <p className="text-sm text-muted-foreground mt-2">{type.description}</p>
                  </div>

                  <ul className="space-y-3">
                    {type.features.map((feature, index) => (
                      <li key={index} className="flex items-center gap-3">
                        <div className="w-5 h-5 rounded-full bg-gold/10 flex items-center justify-center flex-shrink-0">
                          <ArrowRight className="h-3 w-3 text-gold-dark dark:text-gold" />
                        </div>
                        <span className="text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Link href={type.href}>
                    <Button
                      className={`w-full ${type.featured ? "bg-gold-dark hover:bg-gold-dark/90 text-white" : ""}`}
                      variant={type.featured ? "default" : "outline"}
                      data-testid={`button-${type.title.toLowerCase()}-apply`}
                    >
                      {type.cta}
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Why Partner With Us?"
            subtitle="Maximize your investment with strategic partnership benefits."
            centered
            className="mb-12"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {benefits.map((benefit) => (
              <Card key={benefit.title} className="p-6 text-center">
                <div className="flex flex-col items-center space-y-4">
                  <div className="p-3 rounded-xl bg-gold/10">
                    <benefit.icon className="h-6 w-6 text-gold-dark dark:text-gold" />
                  </div>
                  <h3 className="font-semibold text-lg">{benefit.title}</h3>
                  <p className="text-sm text-muted-foreground">{benefit.description}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <SectionHeader
                title="2026 Tour Reach"
                subtitle="Your partnership extends across our entire national tour."
              />
              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 text-center">
                  <div className="text-3xl font-bold text-gold-dark dark:text-gold">7</div>
                  <p className="text-sm text-muted-foreground">Events Nationwide</p>
                </Card>
                <Card className="p-4 text-center">
                  <div className="text-3xl font-bold text-gold-dark dark:text-gold">2,000+</div>
                  <p className="text-sm text-muted-foreground">Expected Attendees</p>
                </Card>
                <Card className="p-4 text-center">
                  <div className="text-3xl font-bold text-gold-dark dark:text-gold">6</div>
                  <p className="text-sm text-muted-foreground">Regions Covered</p>
                </Card>
                <Card className="p-4 text-center">
                  <div className="text-3xl font-bold text-gold-dark dark:text-gold">70+</div>
                  <p className="text-sm text-muted-foreground">Expert Speakers</p>
                </Card>
              </div>
            </div>

            <Card className="p-8 bg-gradient-to-br from-gold/10 to-gold-dark/10">
              <h3 className="text-2xl font-bold font-display mb-4">Custom Partnership</h3>
              <p className="text-muted-foreground mb-6">
                Looking for a unique partnership arrangement? We're happy to create 
                custom packages that align with your specific goals and objectives.
              </p>
              <ul className="space-y-3 mb-6">
                <li className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-gold/20 flex items-center justify-center">
                    <ArrowRight className="h-3 w-3 text-gold-dark dark:text-gold" />
                  </div>
                  <span className="text-sm">Multi-event packages</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-gold/20 flex items-center justify-center">
                    <ArrowRight className="h-3 w-3 text-gold-dark dark:text-gold" />
                  </div>
                  <span className="text-sm">Speaking opportunities</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-gold/20 flex items-center justify-center">
                    <ArrowRight className="h-3 w-3 text-gold-dark dark:text-gold" />
                  </div>
                  <span className="text-sm">Exclusive experiences</span>
                </li>
              </ul>
              <Link href="/contact">
                <Button className="w-full bg-gold-dark hover:bg-gold-dark/90 text-white" data-testid="button-custom-partnership">
                  Contact Us for Custom Packages
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      </section>

      <EventPartnersSection 
        title="Our Partners" 
        description="These amazing companies are already partnering with Goal Achievers Summit 2026."
        className="bg-muted/30"
      />

      <section className="py-16 md:py-24 bg-gold-dark text-white">
        <div className="max-w-4xl mx-auto px-6 md:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-display mb-6">
            Ready to Partner?
          </h2>
          <p className="text-lg text-white/80 mb-8">
            Join leading brands who are connecting with goal achievers across the nation. 
            Let's create a partnership that drives results.
          </p>
          <Link href="/contact">
            <Button
              size="lg"
              className="bg-white text-gold-dark hover:bg-white/90 gap-2 text-lg px-8 py-6 rounded-full"
              data-testid="button-partnerships-cta"
            >
              Get in Touch
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>
    </MainLayout>
  );
}
