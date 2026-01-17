import { Link } from "wouter";
import { ArrowRight, Clock, Target, Heart, Lightbulb, Users, Zap, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MainLayout } from "@/components/layout/main-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { AgendaItem } from "@/components/ui/agenda-item";
import { agendaSessions } from "@/lib/constants";

const agendaBlocks = [
  {
    title: "Morning: Heart, Vision & Identity",
    subtitle: "Why goals matter and who I am becoming",
    icon: Heart,
    time: "9:00 AM - 10:55 AM",
    color: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  {
    title: "Mid-Morning: Mindset, Resilience & Truth",
    subtitle: "What must change internally before progress externally",
    icon: Lightbulb,
    time: "10:55 AM - 12:00 PM",
    color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    title: "Afternoon: Goal Clarity & Strategy",
    subtitle: "What exactly is my goal and how will I pursue it?",
    icon: Target,
    time: "1:00 PM - 2:10 PM",
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    title: "Late Afternoon: Courage, Commitment & Community",
    subtitle: "Who I commit to becoming and how I move forward",
    icon: Zap,
    time: "2:10 PM - 3:40 PM",
    color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    title: "Closing: Commissioning & Next Steps",
    subtitle: "Declaration, celebration, and group photo",
    icon: Award,
    time: "3:40 PM - 4:00 PM",
    color: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  },
];

export default function AgendaPage() {
  return (
    <MainLayout>
      <section className="py-20 md:py-32 bg-gradient-to-b from-muted/50 to-background">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-gold-dark dark:text-gold text-sm font-semibold tracking-wider uppercase mb-4">
              Event Agenda
            </p>
            <h1 className="text-4xl md:text-6xl font-bold font-display leading-tight mb-6">
              1-Day Transformational<br />
              <span className="text-gold-dark dark:text-gold">Experience</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              A carefully crafted journey from vision to victory. Each session builds 
              on the last, guiding you through clarity, strategy, and action.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-16">
            {agendaBlocks.map((block) => (
              <Card key={block.title} className="p-6 hover-elevate">
                <div className={`inline-flex p-3 rounded-xl ${block.color} mb-4`}>
                  <block.icon className="h-6 w-6" />
                </div>
                <h3 className="font-semibold text-sm mb-2">{block.title}</h3>
                <p className="text-xs text-muted-foreground mb-3">{block.subtitle}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>{block.time}</span>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-4xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Full Agenda"
            subtitle="Experience a complete day of transformation, inspiration, and action."
            centered
            className="mb-12"
          />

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
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <SectionHeader
                title="What You'll Experience"
                subtitle="Each regional summit is designed to deliver maximum impact in a single day."
              />
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="p-2 rounded-lg bg-gold/10">
                    <Target className="h-5 w-5 text-gold-dark dark:text-gold" />
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">Vision Clarity</h4>
                    <p className="text-sm text-muted-foreground">
                      Clarify your direction and understand why vision precedes action.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="p-2 rounded-lg bg-gold/10">
                    <Heart className="h-5 w-5 text-gold-dark dark:text-gold" />
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">Internal Breakthrough</h4>
                    <p className="text-sm text-muted-foreground">
                      Address the heart issues and limiting beliefs that sabotage progress.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="p-2 rounded-lg bg-gold/10">
                    <Lightbulb className="h-5 w-5 text-gold-dark dark:text-gold" />
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">Practical Strategy</h4>
                    <p className="text-sm text-muted-foreground">
                      Create your 90-day action map with milestones over motivation.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="p-2 rounded-lg bg-gold/10">
                    <Users className="h-5 w-5 text-gold-dark dark:text-gold" />
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">Community Connection</h4>
                    <p className="text-sm text-muted-foreground">
                      Find accountability partners and join the Goal Achievers movement.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <Card className="p-8 bg-gradient-to-br from-gold/10 to-gold-dark/10">
              <h3 className="text-2xl font-bold font-display mb-4">Intent Card Exercise</h3>
              <p className="text-muted-foreground mb-6">
                At the start of each summit, attendees complete their personal intent card:
              </p>
              <div className="p-4 bg-background rounded-lg border border-border">
                <p className="italic text-center text-lg">
                  "By the end of today, I want clarity around{" "}
                  <span className="border-b-2 border-gold-dark dark:border-gold inline-block min-w-[200px]">
                    &nbsp;
                  </span>"
                </p>
              </div>
              <p className="text-sm text-muted-foreground mt-4 text-center">
                This focused intention guides your entire summit experience.
              </p>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-gold-dark text-white">
        <div className="max-w-4xl mx-auto px-6 md:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-display mb-6">
            Ready to Transform Your Day?
          </h2>
          <p className="text-lg text-white/80 mb-8">
            Join us at one of our 2026 regional summits and experience this 
            transformational agenda for yourself.
          </p>
          <Link href="/events">
            <Button
              size="lg"
              className="bg-white text-gold-dark hover:bg-white/90 gap-2 text-lg px-8 py-6 rounded-full"
              data-testid="button-agenda-cta"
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
