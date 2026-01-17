import { Link } from "wouter";
import { ArrowRight, Mic, Award, Users, DollarSign, CheckCircle, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MainLayout } from "@/components/layout/main-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { ApplicationForm } from "@/components/forms/application-form";
import { payoutTiers } from "@/lib/constants";

const benefits = [
  {
    icon: DollarSign,
    title: "Competitive Compensation",
    description: "Earn $3,200 - $12,500 based on the number of registrants you influence.",
  },
  {
    icon: Mic,
    title: "Professional Platform",
    description: "Present to engaged audiences of 150-500+ growth-minded professionals.",
  },
  {
    icon: Award,
    title: "Marketing Support",
    description: "Professionally designed promotional materials and traceable affiliate links.",
  },
  {
    icon: Star,
    title: "Extended Benefits",
    description: "Mastermind access, webinar hosting, podcast interview, and 12-month representation.",
  },
];

const requirements = [
  "Seasoned professional communicator with proven speaking experience",
  "Expertise aligned with summit topics: goal achievement, leadership, influence, communication, growth, execution",
  "Demonstrated integrity-driven leadership and values alignment",
  "Engaged following and ability to influence minimum 15 confirmed registrants",
  "Commitment to actively promote the Summit using provided materials and unique affiliate link",
  "Willingness to make an initial commitment of 15 tickets at wholesale rate",
];

export default function SpeakPage() {
  return (
    <MainLayout>
      <section className="py-20 md:py-32 bg-gradient-to-b from-muted/50 to-background">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-gold-dark dark:text-gold text-sm font-semibold tracking-wider uppercase mb-4">
              Speak at the Summit
            </p>
            <h1 className="text-4xl md:text-6xl font-bold font-display leading-tight mb-6">
              Share Your Message<br />
              <span className="text-gold-dark dark:text-gold">On a National Stage</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              Join our roster of exceptional speakers and impact thousands of 
              growth-minded professionals across six regional summits and our 
              international gathering in Orlando.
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            <div className="space-y-8">
              <SectionHeader
                title="Speaker Compensation"
                subtitle="Your compensation is determined by the number of confirmed registrants you influence."
              />

              <div className="space-y-4">
                {payoutTiers.map((tier, index) => (
                  <Card
                    key={tier.minRegistrants}
                    className={`p-4 ${index === payoutTiers.length - 1 ? "border-gold ring-2 ring-gold/20" : ""}`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{tier.label}</p>
                        {index === payoutTiers.length - 1 && (
                          <p className="text-xs text-muted-foreground">Maximum tier</p>
                        )}
                      </div>
                      <div className="text-2xl font-bold text-gold-dark dark:text-gold">
                        ${tier.payout.toLocaleString()}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              <Card className="p-6 bg-gradient-to-br from-gold/10 to-gold-dark/10">
                <h3 className="font-semibold text-lg mb-4">Initial Commitment</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  As a demonstration of mutual alignment and shared commitment to the success 
                  of the Summit, speakers participate through an initial commitment of 15 tickets 
                  at a wholesale rate of $97 per ticket.
                </p>
                <p className="text-sm text-muted-foreground">
                  These tickets are included in the total registrant count and serve to affirm 
                  the Speaker's ability and intention to draw a minimum of 15 confirmed registrants.
                </p>
              </Card>

              <blockquote className="border-l-4 border-gold pl-4 italic text-muted-foreground">
                "The structure of the Goal Achievers Summit speaker fee is an exceptional and 
                well-designed program for professional speakers who want to innovate and 
                effectively grow their speaking business."
                <footer className="mt-2 text-sm font-medium text-foreground">
                  — Jim Rhode, CSP, Past President, National Speakers Association
                </footer>
              </blockquote>
            </div>

            <div className="space-y-6">
              <SectionHeader
                title="Speaker Requirements"
                subtitle="We seek speakers who can serve a diverse audience and help attendees move from vision to victory."
              />

              <ul className="space-y-4">
                {requirements.map((req, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-gold-dark dark:text-gold flex-shrink-0 mt-0.5" />
                    <span className="text-muted-foreground">{req}</span>
                  </li>
                ))}
              </ul>

              <Card className="p-6">
                <h3 className="font-semibold text-lg mb-4">Additional Benefits</h3>
                <ul className="space-y-3 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <ArrowRight className="h-4 w-4 text-gold-dark dark:text-gold flex-shrink-0 mt-0.5" />
                    Professionally designed promotional materials
                  </li>
                  <li className="flex items-start gap-2">
                    <ArrowRight className="h-4 w-4 text-gold-dark dark:text-gold flex-shrink-0 mt-0.5" />
                    Traceable affiliate link for tracking registrations
                  </li>
                  <li className="flex items-start gap-2">
                    <ArrowRight className="h-4 w-4 text-gold-dark dark:text-gold flex-shrink-0 mt-0.5" />
                    Optional mastermind access
                  </li>
                  <li className="flex items-start gap-2">
                    <ArrowRight className="h-4 w-4 text-gold-dark dark:text-gold flex-shrink-0 mt-0.5" />
                    Opportunities to host webinars
                  </li>
                  <li className="flex items-start gap-2">
                    <ArrowRight className="h-4 w-4 text-gold-dark dark:text-gold flex-shrink-0 mt-0.5" />
                    Featured podcast interview
                  </li>
                  <li className="flex items-start gap-2">
                    <ArrowRight className="h-4 w-4 text-gold-dark dark:text-gold flex-shrink-0 mt-0.5" />
                    Speaker/agent representation by Phil R. Taylor for 12 months
                  </li>
                </ul>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-3xl mx-auto px-6 md:px-8">
          <SectionHeader
            title="Apply to Speak"
            subtitle="Complete the application below and our team will review your submission."
            centered
            className="mb-12"
          />

          <Card className="p-6 md:p-8">
            <ApplicationForm type="speaker" />
          </Card>
        </div>
      </section>
    </MainLayout>
  );
}
