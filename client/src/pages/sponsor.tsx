import { Award, Star, Mic, Users, CheckCircle, Crown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MainLayout } from "@/components/layout/main-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { ApplicationForm } from "@/components/forms/application-form";

const benefits = [
  {
    icon: Crown,
    title: "Premium Visibility",
    description: "Top-tier logo placement across all event materials, signage, and digital channels.",
  },
  {
    icon: Mic,
    title: "Speaking Opportunity",
    description: "Share your message with our audience through a sponsored speaking slot.",
  },
  {
    icon: Users,
    title: "VIP Access",
    description: "Exclusive networking with speakers, organizers, and VIP attendees.",
  },
  {
    icon: Star,
    title: "Extended Exposure",
    description: "Year-round brand presence through our community and promotional channels.",
  },
];

const sponsorTiers = [
  {
    name: "Platinum Sponsor",
    featured: true,
    benefits: [
      "Premium logo placement on all materials",
      "Keynote speaking opportunity (15 min)",
      "VIP table at all events",
      "10 complimentary registrations",
      "Full-page program advertisement",
      "Social media feature campaign",
      "Exclusive networking dinner access",
      "Year-round community partnership",
    ],
  },
  {
    name: "Gold Sponsor",
    featured: false,
    benefits: [
      "Prominent logo placement",
      "Workshop or breakout session slot",
      "VIP seating at events",
      "5 complimentary registrations",
      "Half-page program advertisement",
      "Social media mentions",
      "Networking event access",
    ],
  },
  {
    name: "Silver Sponsor",
    featured: false,
    benefits: [
      "Logo on event materials",
      "Exhibition booth space",
      "3 complimentary registrations",
      "Program listing",
      "Social media mentions",
    ],
  },
];

export default function SponsorPage() {
  return (
    <MainLayout>
      <section className="py-20 md:py-32 bg-gradient-to-b from-muted/50 to-background">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-gold-dark dark:text-gold text-sm font-semibold tracking-wider uppercase mb-4">
              Become a Sponsor
            </p>
            <h1 className="text-4xl md:text-6xl font-bold font-display leading-tight mb-6">
              Partner With a<br />
              <span className="text-gold-dark dark:text-gold">National Movement</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              Align your brand with the Goal Achievers Summit and connect with 
              thousands of growth-minded professionals across 7 transformational events.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
            {benefits.map((benefit) => (
              <Card key={benefit.title} className="p-6 text-center hover-elevate">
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

      <section className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Sponsorship Levels"
            subtitle="Choose the sponsorship tier that aligns with your goals"
            centered
            className="mb-12"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            {sponsorTiers.map((tier) => (
              <Card
                key={tier.name}
                className={`p-6 relative ${tier.featured ? "border-gold ring-2 ring-gold/20" : ""}`}
              >
                {tier.featured && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gold text-foreground">
                    Most Popular
                  </Badge>
                )}
                <div className="space-y-6">
                  <div className="text-center">
                    <h3 className="text-xl font-bold mb-2">{tier.name}</h3>
                  </div>
                  <div className="space-y-3">
                    {tier.benefits.map((benefit, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <CheckCircle className="h-4 w-4 text-gold-dark dark:text-gold flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-muted-foreground">{benefit}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            <div className="space-y-8">
              <SectionHeader
                title="Why Sponsor?"
                subtitle="The Goal Achievers Summit offers unparalleled brand exposure"
              />

              <Card className="p-6 bg-gradient-to-br from-gold/10 to-gold-dark/10">
                <h3 className="font-semibold text-lg mb-4">Reach Your Ideal Audience</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Our attendees are growth-minded professionals, entrepreneurs, and leaders 
                  actively investing in their personal and professional development. They're 
                  decision-makers who value quality and are ready to engage with brands that 
                  support their journey.
                </p>
                <p className="text-sm text-muted-foreground">
                  With 6 regional events across the nation plus our international Orlando 
                  gathering, sponsorship provides sustained visibility throughout 2026.
                </p>
              </Card>

              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 text-center">
                  <div className="text-3xl font-bold text-gold-dark dark:text-gold">7</div>
                  <div className="text-sm text-muted-foreground">Events Nationwide</div>
                </Card>
                <Card className="p-4 text-center">
                  <div className="text-3xl font-bold text-gold-dark dark:text-gold">2,000+</div>
                  <div className="text-sm text-muted-foreground">Expected Attendees</div>
                </Card>
                <Card className="p-4 text-center">
                  <div className="text-3xl font-bold text-gold-dark dark:text-gold">70+</div>
                  <div className="text-sm text-muted-foreground">Expert Speakers</div>
                </Card>
                <Card className="p-4 text-center">
                  <div className="text-3xl font-bold text-gold-dark dark:text-gold">6</div>
                  <div className="text-sm text-muted-foreground">Regions Covered</div>
                </Card>
              </div>
            </div>

            <Card className="p-6 lg:p-8">
              <h2 className="text-2xl font-bold font-display mb-2">Sponsorship Inquiry</h2>
              <p className="text-muted-foreground mb-6">
                Complete the form below and our partnerships team will contact you 
                with custom sponsorship packages and pricing.
              </p>
              <ApplicationForm type="partner" />
            </Card>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
