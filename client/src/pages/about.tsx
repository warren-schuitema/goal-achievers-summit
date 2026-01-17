import { Link } from "wouter";
import { ArrowRight, Target, Heart, Lightbulb, Users, Award, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MainLayout } from "@/components/layout/main-layout";
import { SectionHeader } from "@/components/ui/section-header";
import venueExterior from "@assets/Doubletreen_outside_daytime_shot_1768684428399.webp";
import venuePool from "@assets/12_Pool_view_west_at_Dusk_1768684428398.webp";

const values = [
  {
    icon: Target,
    title: "Vision-Driven",
    description: "We believe vision precedes action. Every great achievement starts with a clear picture of where you want to go.",
  },
  {
    icon: Heart,
    title: "Heart-Centered",
    description: "We address the internal barriers—fear, comparison, limiting beliefs—that hold people back from their potential.",
  },
  {
    icon: Lightbulb,
    title: "Action-Oriented",
    description: "We don't just inspire; we equip. Every session provides practical tools and strategies for immediate application.",
  },
  {
    icon: Users,
    title: "Community-Focused",
    description: "We build lasting connections among goal achievers who support and challenge each other to grow.",
  },
];

const audience = [
  "Visionaries seeking clarity on their next steps",
  "Leaders who want to inspire and influence others",
  "Entrepreneurs building purposeful businesses",
  "Professionals pursuing excellence in their careers",
  "Purpose-driven individuals committed to personal growth",
  "Anyone ready to move from vision to measurable victory",
];

export default function AboutPage() {
  return (
    <MainLayout>
      <section className="relative py-20 md:py-32 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${venueExterior})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-black/70" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-8">
          <div className="max-w-3xl mx-auto text-center text-white">
            <p className="text-gold text-sm font-semibold tracking-wider uppercase mb-4">
              About the Summit
            </p>
            <h1 className="text-4xl md:text-6xl font-bold font-display leading-tight mb-6">
              From Vision to Victory
            </h1>
            <p className="text-lg md:text-xl text-white/80 leading-relaxed">
              The Goal Achievers Summit is a high-impact, transformational experience designed 
              to equip growth-minded individuals with the mindset, strategies, and relationships 
              needed to move from clarity to execution.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <SectionHeader
                title="Our Mission"
                subtitle="We exist to help visionaries, leaders, entrepreneurs, and purpose-driven individuals turn their goals into measurable results—without compromising integrity or values."
              />
              <p className="text-muted-foreground leading-relaxed">
                Whether you're an entrepreneur launching your next venture, a professional seeking 
                the next level of excellence, or a leader wanting to inspire greater impact, the 
                Goal Achievers Summit provides the environment and tools for breakthrough.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                This is more than a series of events—it's a movement. A movement of faith-anchored 
                leadership, clarity of purpose, and courageous action that culminates in our 
                International Gathering in Orlando.
              </p>
              <Link href="/events">
                <Button className="gap-2 bg-gold-dark hover:bg-gold-dark/90 text-white" data-testid="button-about-events">
                  View 2026 Events
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
            <Card className="p-8 bg-muted/30">
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-gold/10">
                    <Award className="h-8 w-8 text-gold-dark dark:text-gold" />
                  </div>
                  <div>
                    <h3 className="font-bold text-2xl">7 Events</h3>
                    <p className="text-muted-foreground">Across the Nation</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-gold/10">
                    <Users className="h-8 w-8 text-gold-dark dark:text-gold" />
                  </div>
                  <div>
                    <h3 className="font-bold text-2xl">2,000+</h3>
                    <p className="text-muted-foreground">Expected Attendees</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-gold/10">
                    <Target className="h-8 w-8 text-gold-dark dark:text-gold" />
                  </div>
                  <div>
                    <h3 className="font-bold text-2xl">70+</h3>
                    <p className="text-muted-foreground">Expert Speakers</p>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Our Core Values"
            subtitle="These principles guide everything we do at the Goal Achievers Summit."
            centered
            className="mb-12"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value) => (
              <Card key={value.title} className="p-6 hover-elevate text-center">
                <div className="flex flex-col items-center space-y-4">
                  <div className="p-3 rounded-xl bg-gold/10">
                    <value.icon className="h-6 w-6 text-gold-dark dark:text-gold" />
                  </div>
                  <h3 className="font-semibold text-lg">{value.title}</h3>
                  <p className="text-sm text-muted-foreground">{value.description}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <SectionHeader
                title="Who Should Attend?"
                subtitle="The Goal Achievers Summit is designed for growth-minded individuals ready to take their next step."
                className="mb-8"
              />
              <ul className="space-y-4">
                {audience.map((item, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-gold-dark dark:text-gold flex-shrink-0 mt-0.5" />
                    <span className="text-muted-foreground">{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex gap-4">
                <Link href="/events">
                  <Button className="bg-gold-dark hover:bg-gold-dark/90 text-white" data-testid="button-about-register">
                    Register Now
                  </Button>
                </Link>
                <Link href="/contact">
                  <Button variant="outline" data-testid="button-about-contact">
                    Contact Us
                  </Button>
                </Link>
              </div>
            </div>
            <div className="relative rounded-2xl overflow-hidden">
              <img 
                src={venuePool} 
                alt="Orlando venue pool at dusk" 
                className="w-full h-64 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <blockquote className="space-y-3 text-white">
                  <p className="text-base italic leading-relaxed">
                    "Whether you attend one regional summit or join us at every stop, each gathering 
                    is designed to prepare hearts, sharpen vision, and strengthen leadership—all 
                    leading to a powerful commissioning moment in Orlando."
                  </p>
                  <p className="font-semibold text-sm">
                    This is your year. This is your moment.
                    <span className="text-gold"> This is the Goal Achievers Summit.</span>
                  </p>
                </blockquote>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-gold-dark text-white">
        <div className="max-w-4xl mx-auto px-6 md:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-display mb-6">
            One Movement. Six Regions. One Global Gathering.
          </h2>
          <p className="text-lg text-white/80 mb-8">
            The 2026 Goal Achievers Summit Regional Tour builds momentum toward our 
            culminating international gathering in Orlando, Florida.
          </p>
          <Link href="/events">
            <Button
              size="lg"
              className="bg-white text-gold-dark hover:bg-white/90 gap-2 text-lg px-8 py-6 rounded-full"
              data-testid="button-about-cta"
            >
              View All Events
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>
    </MainLayout>
  );
}
