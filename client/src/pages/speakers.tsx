import { Link } from "wouter";
import { ArrowRight, Mic, Award, Users, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MainLayout } from "@/components/layout/main-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { SpeakerCard } from "@/components/ui/speaker-card";

const speakerBenefits = [
  {
    icon: Award,
    title: "Competitive Compensation",
    description: "Earn $3,200 - $12,500 based on influenced registrations. The more you promote, the more you earn.",
  },
  {
    icon: Users,
    title: "Engaged Audience",
    description: "Present to 150-500 growth-minded professionals ready to take action on your message.",
  },
  {
    icon: Mic,
    title: "Professional Platform",
    description: "Professionally designed promotional materials, traceable affiliate links, and featured opportunities.",
  },
  {
    icon: Star,
    title: "Extended Benefits",
    description: "Optional mastermind access, webinar hosting opportunities, podcast interview, and 12-month representation.",
  },
];

const mockSpeakers = [
  { id: "1", name: "Phil R. Taylor", title: "Summit Host & Founder", company: "Goal Achievers Summit", bio: "Leading the Goal Achievers movement to help visionaries turn their dreams into reality." },
  { id: "2", name: "Featured Speaker", title: "Leadership Expert", company: "TBA", bio: "Specializing in vision clarity and strategic leadership development." },
  { id: "3", name: "Featured Speaker", title: "Business Strategist", company: "TBA", bio: "Helping entrepreneurs build scalable, purpose-driven businesses." },
  { id: "4", name: "Featured Speaker", title: "Mindset Coach", company: "TBA", bio: "Breaking internal barriers and unlocking peak performance." },
  { id: "5", name: "Featured Speaker", title: "Executive Coach", company: "TBA", bio: "Guiding executives to their next level of impact and influence." },
  { id: "6", name: "Featured Speaker", title: "Author & Speaker", company: "TBA", bio: "Inspiring audiences with stories of resilience and breakthrough." },
  { id: "7", name: "Featured Speaker", title: "Sales Leader", company: "TBA", bio: "Teaching the art of ethical influence and relationship building." },
  { id: "8", name: "Featured Speaker", title: "Faith & Business", company: "TBA", bio: "Integrating faith-anchored principles with business excellence." },
];

const speakerCriteria = [
  "Seasoned professional communicator with proven track record",
  "Expertise aligned with summit topics: goal achievement, leadership, influence, communication, growth, execution",
  "Demonstrated integrity-driven leadership and values alignment",
  "Engaged following and ability to influence minimum 15 confirmed registrants",
  "Commitment to actively promote the Summit using provided materials",
];

export default function SpeakersPage() {
  return (
    <MainLayout>
      <section className="py-20 md:py-32 bg-gradient-to-b from-muted/50 to-background">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-gold-dark dark:text-gold text-sm font-semibold tracking-wider uppercase mb-4">
              Our Speakers
            </p>
            <h1 className="text-4xl md:text-6xl font-bold font-display leading-tight mb-6">
              Learn from the<br />
              <span className="text-gold-dark dark:text-gold">Best in the Field</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              Our speakers are seasoned professional communicators aligned with summit topics 
              including goal achievement, leadership, influence, and execution.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="2026 Speaker Lineup"
            subtitle="Meet the experts who will guide your journey from vision to victory."
            centered
            className="mb-12"
          />

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {mockSpeakers.map((speaker) => (
              <SpeakerCard key={speaker.id} {...speaker} />
            ))}
          </div>

          <div className="text-center mt-12 p-6 bg-muted/50 rounded-lg">
            <p className="text-muted-foreground">
              Speaker lineup is continuously being updated. Check back for new announcements!
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            <div className="space-y-6">
              <SectionHeader
                title="Become a Speaker"
                subtitle="Join our roster of exceptional speakers and share your message with growth-minded audiences across the nation."
              />
              <p className="text-muted-foreground">
                The Goal Achievers Summit seeks speakers who can serve a diverse audience, 
                communicate across professional and life stages, and help attendees move 
                from vision to execution and measurable victory.
              </p>

              <Card className="p-6 bg-gradient-to-br from-gold/10 to-gold-dark/10">
                <h3 className="font-semibold text-lg mb-4">Speaker Compensation</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-background rounded-lg">
                    <span>30+ Registrants</span>
                    <span className="font-bold text-gold-dark dark:text-gold">$3,200</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-background rounded-lg">
                    <span>50 Registrants</span>
                    <span className="font-bold text-gold-dark dark:text-gold">$5,525</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-background rounded-lg">
                    <span>75 Registrants</span>
                    <span className="font-bold text-gold-dark dark:text-gold">$9,200</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-background rounded-lg">
                    <span>100 Registrants</span>
                    <span className="font-bold text-gold-dark dark:text-gold">$12,500</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-4">
                  Speaker fees are calculated following the conclusion of the Summit and 
                  paid within 7 business days after final registration reconciliation.
                </p>
              </Card>

              <Link href="/speak">
                <Button className="gap-2 bg-gold-dark hover:bg-gold-dark/90 text-white" data-testid="button-apply-speaker">
                  Apply to Speak
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="space-y-6">
              <Card className="p-6">
                <h3 className="font-semibold text-lg mb-4">Speaker Selection Criteria</h3>
                <ul className="space-y-3">
                  {speakerCriteria.map((criteria, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-gold/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-semibold text-gold-dark dark:text-gold">{index + 1}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">{criteria}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <div className="grid grid-cols-2 gap-4">
                {speakerBenefits.map((benefit) => (
                  <Card key={benefit.title} className="p-4">
                    <div className="flex flex-col items-center text-center space-y-2">
                      <div className="p-2 rounded-lg bg-gold/10">
                        <benefit.icon className="h-5 w-5 text-gold-dark dark:text-gold" />
                      </div>
                      <h4 className="font-semibold text-sm">{benefit.title}</h4>
                      <p className="text-xs text-muted-foreground">{benefit.description}</p>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-gold-dark text-white">
        <div className="max-w-4xl mx-auto px-6 md:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-display mb-6">
            Share Your Message on a National Stage
          </h2>
          <p className="text-lg text-white/80 mb-8">
            Join our 2026 speaker roster and impact thousands of goal achievers 
            across six regional summits and our international gathering.
          </p>
          <Link href="/speak">
            <Button
              size="lg"
              className="bg-white text-gold-dark hover:bg-white/90 gap-2 text-lg px-8 py-6 rounded-full"
              data-testid="button-speakers-cta"
            >
              Apply to Speak
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>
    </MainLayout>
  );
}
