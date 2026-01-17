import { Store, ShoppingBag, Users, DollarSign, CheckCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { MainLayout } from "@/components/layout/main-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { ApplicationForm } from "@/components/forms/application-form";

const benefits = [
  {
    icon: Store,
    title: "Vendor Booth",
    description: "Dedicated booth space to sell your products directly to engaged attendees.",
  },
  {
    icon: ShoppingBag,
    title: "Direct Sales",
    description: "Opportunity to generate revenue through on-site product and service sales.",
  },
  {
    icon: Users,
    title: "Qualified Traffic",
    description: "Access to growth-minded professionals ready to invest in their success.",
  },
  {
    icon: DollarSign,
    title: "Revenue Opportunity",
    description: "Multiple events across the nation to maximize your sales potential.",
  },
];

const includes = [
  "Vendor booth space at selected events",
  "Table and chairs provided",
  "Electrical access available",
  "Promotional listing in event program",
  "Social media mention opportunities",
  "Access to attendee traffic throughout the event",
  "Networking opportunities with attendees and speakers",
];

const idealVendors = [
  "Book authors and publishers",
  "Personal development products",
  "Business tools and software",
  "Health and wellness products",
  "Coaching and consulting services",
  "Professional services",
  "Motivational and inspirational products",
];

export default function VendorPage() {
  return (
    <MainLayout>
      <section className="py-20 md:py-32 bg-gradient-to-b from-muted/50 to-background">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-gold-dark dark:text-gold text-sm font-semibold tracking-wider uppercase mb-4">
              Become a Vendor
            </p>
            <h1 className="text-4xl md:text-6xl font-bold font-display leading-tight mb-6">
              Sell Your Products<br />
              <span className="text-gold-dark dark:text-gold">To Motivated Buyers</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              Set up your vendor booth at the Goal Achievers Summit and connect 
              directly with growth-minded professionals ready to invest in products 
              and services that support their goals.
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
                title="Vendor Package Includes"
                subtitle="Everything you need to succeed at the Summit"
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
                <h3 className="font-semibold text-lg mb-4">Ideal Vendors</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  We're looking for vendors whose products and services align with our 
                  audience's goals and values:
                </p>
                <div className="space-y-2">
                  {idealVendors.map((vendor, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-gold-dark dark:bg-gold" />
                      <span className="text-sm text-muted-foreground">{vendor}</span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="font-semibold text-lg mb-4">Multi-Event Opportunities</h3>
                <p className="text-sm text-muted-foreground">
                  With 6 regional summits and our international Orlando gathering, 
                  you can choose to participate in multiple events to maximize your 
                  exposure and sales opportunities. Discounts available for multi-event 
                  participation.
                </p>
              </Card>
            </div>

            <Card className="p-6 lg:p-8">
              <h2 className="text-2xl font-bold font-display mb-2">Apply as Vendor</h2>
              <p className="text-muted-foreground mb-6">
                Complete the form below and our team will contact you with vendor 
                packages and pricing.
              </p>
              <ApplicationForm type="vendor" />
            </Card>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
