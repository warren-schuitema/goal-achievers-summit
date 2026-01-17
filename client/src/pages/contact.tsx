import { Mail, Phone, MapPin, Clock, MessageSquare } from "lucide-react";
import { Card } from "@/components/ui/card";
import { MainLayout } from "@/components/layout/main-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { ContactForm } from "@/components/forms/contact-form";

const contactInfo = [
  {
    icon: Mail,
    title: "Email Us",
    description: "We'll respond within 24 hours",
    value: "info@goalachieverssummit.com",
    href: "mailto:info@goalachieverssummit.com",
  },
  {
    icon: Phone,
    title: "Call Us",
    description: "Mon-Fri 9am-5pm EST",
    value: "(555) 123-4567",
    href: "tel:+15551234567",
  },
  {
    icon: MessageSquare,
    title: "Live Chat",
    description: "Chat with our team",
    value: "Available during business hours",
    href: "#",
  },
];

const faqItems = [
  {
    question: "How do I register for an event?",
    answer: "Visit our Events page and select the summit you'd like to attend. Click 'Register Now' and follow the checkout process.",
  },
  {
    question: "Can I transfer my registration?",
    answer: "Yes, registrations can be transferred to another person or event up to 30 days before the event date.",
  },
  {
    question: "How do I become a speaker?",
    answer: "Visit our 'Speak at the Summit' page to learn about requirements and submit your application.",
  },
  {
    question: "What's included in my registration?",
    answer: "Full-day access to all sessions, networking opportunities, materials, refreshments, and lunch.",
  },
];

export default function ContactPage() {
  return (
    <MainLayout>
      <section className="py-20 md:py-32 bg-gradient-to-b from-muted/50 to-background">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-gold-dark dark:text-gold text-sm font-semibold tracking-wider uppercase mb-4">
              Get in Touch
            </p>
            <h1 className="text-4xl md:text-6xl font-bold font-display leading-tight mb-6">
              Contact Us
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              Have questions about the Goal Achievers Summit? We're here to help. 
              Reach out and our team will get back to you promptly.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16">
            {contactInfo.map((info) => (
              <a
                key={info.title}
                href={info.href}
                className="block"
                data-testid={`link-contact-${info.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <Card className="p-6 h-full hover-elevate text-center">
                  <div className="flex flex-col items-center space-y-4">
                    <div className="p-3 rounded-xl bg-gold/10">
                      <info.icon className="h-6 w-6 text-gold-dark dark:text-gold" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{info.title}</h3>
                      <p className="text-sm text-muted-foreground">{info.description}</p>
                    </div>
                    <p className="text-sm font-medium text-gold-dark dark:text-gold">{info.value}</p>
                  </div>
                </Card>
              </a>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div>
              <SectionHeader
                title="Send Us a Message"
                subtitle="Fill out the form below and we'll get back to you as soon as possible."
                className="mb-8"
              />
              <ContactForm />
            </div>

            <div className="space-y-8">
              <div>
                <SectionHeader
                  title="Frequently Asked Questions"
                  subtitle="Quick answers to common questions."
                  className="mb-6"
                />
                <div className="space-y-4">
                  {faqItems.map((item, index) => (
                    <Card key={index} className="p-4">
                      <h4 className="font-semibold mb-2">{item.question}</h4>
                      <p className="text-sm text-muted-foreground">{item.answer}</p>
                    </Card>
                  ))}
                </div>
              </div>

              <Card className="p-6 bg-muted/50">
                <div className="flex items-start gap-4">
                  <div className="p-2 rounded-lg bg-gold/10">
                    <Clock className="h-5 w-5 text-gold-dark dark:text-gold" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">Business Hours</h3>
                    <p className="text-sm text-muted-foreground">
                      Monday - Friday: 9:00 AM - 5:00 PM EST<br />
                      Saturday - Sunday: Closed
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-6 bg-muted/50">
                <div className="flex items-start gap-4">
                  <div className="p-2 rounded-lg bg-gold/10">
                    <MapPin className="h-5 w-5 text-gold-dark dark:text-gold" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">Mailing Address</h3>
                    <p className="text-sm text-muted-foreground">
                      Goal Achievers Summit<br />
                      [Address Placeholder]<br />
                      [City, State ZIP]
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
