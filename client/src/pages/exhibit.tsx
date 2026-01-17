import { Building, Users, Award, Megaphone, CheckCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { MainLayout } from "@/components/layout/main-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { ApplicationForm } from "@/components/forms/application-form";

const benefits = [
  {
    icon: Building,
    title: "Exhibition Booth",
    description: "Premium booth space to showcase your products and services to engaged attendees.",
  },
  {
    icon: Users,
    title: "Direct Access",
    description: "Connect face-to-face with growth-minded professionals and decision makers.",
  },
  {
    icon: Award,
    title: "Brand Visibility",
    description: "Logo placement on event materials and promotional opportunities.",
  },
  {
    icon: Megaphone,
    title: "Lead Generation",
    description: "Access to attendee list and networking opportunities throughout the event.",
  },
];

const includes = [
  "Exhibition booth space at selected events",
  "Company logo on event materials and signage",
  "Access to attendee contact list (with consent)",
  "Promotional materials distribution",
  "Networking session access",
  "Social media mentions",
  "Event program listing",
];

export default function ExhibitPage() {
  return (
    <MainLayout>
      <section className="py-20 md:py-32 bg-gradient-to-b from-muted/50 to-background">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-gold-dark dark:text-gold text-sm font-semibold tracking-wider uppercase mb-4">
              Become an Exhibitor
            </p>
            <h1 className="text-4xl md:text-6xl font-bold font-display leading-tight mb-6">
              Showcase Your Brand<br />
              <span className="text-gold-dark dark:text-gold">To Engaged Audiences</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              Connect with growth-minded professionals, entrepreneurs, and leaders 
              at the Goal Achievers Summit. Display your products and services to 
              attendees who are ready to invest in their success.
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
                title="Exhibitor Benefits"
                subtitle="What's included in your exhibitor package"
              />

              <div className="space-y-3">
                {includes.map((item, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-gold-dark dark:text-gold flex-shrink-0 mt-0.5" />
                    <span className="text-muted-foreground">{item}</span>
                  </div>
                ))}
              </div>

              <Card className="p-6 bg-gradient-to-br from-gold/10 to-gold-dark/10">
                <h3 className="font-semibold text-lg mb-4">Why Exhibit at Goal Achievers Summit?</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Our attendees are growth-minded professionals actively seeking solutions 
                  to accelerate their success. They come ready to connect, learn, and invest 
                  in products and services that align with their goals.
                </p>
                <p className="text-sm text-muted-foreground">
                  With 6 regional events and our international Orlando gathering, you have 
                  multiple opportunities to reach your target audience across the nation.
                </p>
              </Card>
            </div>

            <Card className="p-6 lg:p-8">
              <h2 className="text-2xl font-bold font-display mb-2">Apply as Exhibitor</h2>
              <p className="text-muted-foreground mb-6">
                Complete the form below and our team will contact you with exhibitor packages and pricing.
              </p>
              <ApplicationForm type="exhibitor" />
            </Card>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
