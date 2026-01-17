import { Link } from "wouter";
import { Mail, Phone, MapPin, Facebook, Twitter, Linkedin, Instagram } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import logoLight from "@assets/Goal_Achievers_Summit_2025_-_Light_1768681808284.png";

export function Footer() {
  return (
    <footer className="bg-foreground text-background">
      <div className="max-w-7xl mx-auto px-6 md:px-8 py-16 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          <div className="space-y-6">
            <img src={logoLight} alt="Goal Achievers Summit" className="h-10" />
            <p className="text-sm text-background/70 leading-relaxed">
              From Vision to Victory. A transformational leadership experience designed to equip, 
              encourage, and activate leaders across the nation.
            </p>
            <div className="flex gap-3">
              <a 
                href="https://facebook.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 rounded-full bg-background/10 hover:bg-background/20 transition-colors"
                data-testid="link-social-facebook"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a 
                href="https://twitter.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 rounded-full bg-background/10 hover:bg-background/20 transition-colors"
                data-testid="link-social-twitter"
              >
                <Twitter className="h-5 w-5" />
              </a>
              <a 
                href="https://linkedin.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 rounded-full bg-background/10 hover:bg-background/20 transition-colors"
                data-testid="link-social-linkedin"
              >
                <Linkedin className="h-5 w-5" />
              </a>
              <a 
                href="https://instagram.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 rounded-full bg-background/10 hover:bg-background/20 transition-colors"
                data-testid="link-social-instagram"
              >
                <Instagram className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-6">Quick Links</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/about" className="text-sm text-background/70 hover:text-gold transition-colors" data-testid="link-footer-about">
                  About the Summit
                </Link>
              </li>
              <li>
                <Link href="/events" className="text-sm text-background/70 hover:text-gold transition-colors" data-testid="link-footer-events">
                  2026 Events
                </Link>
              </li>
              <li>
                <Link href="/speakers" className="text-sm text-background/70 hover:text-gold transition-colors" data-testid="link-footer-speakers">
                  Our Speakers
                </Link>
              </li>
              <li>
                <Link href="/agenda" className="text-sm text-background/70 hover:text-gold transition-colors" data-testid="link-footer-agenda">
                  Event Agenda
                </Link>
              </li>
              <li>
                <Link href="/partnerships" className="text-sm text-background/70 hover:text-gold transition-colors" data-testid="link-footer-partnerships">
                  Partnerships
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-6">Get Involved</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/speak" className="text-sm text-background/70 hover:text-gold transition-colors" data-testid="link-footer-speak">
                  Speak at the Summit
                </Link>
              </li>
              <li>
                <Link href="/exhibit" className="text-sm text-background/70 hover:text-gold transition-colors" data-testid="link-footer-exhibit">
                  Become an Exhibitor
                </Link>
              </li>
              <li>
                <Link href="/partnerships" className="text-sm text-background/70 hover:text-gold transition-colors" data-testid="link-footer-partner">
                  Partner With Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-sm text-background/70 hover:text-gold transition-colors" data-testid="link-footer-contact">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-6">Stay Updated</h3>
            <p className="text-sm text-background/70 mb-4">
              Subscribe to receive updates about upcoming events and speaker announcements.
            </p>
            <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
              <Input 
                type="email" 
                placeholder="Enter your email"
                className="bg-background/10 border-background/20 text-background placeholder:text-background/50"
                data-testid="input-newsletter-email"
              />
              <Button 
                type="submit" 
                className="w-full bg-gold hover:bg-gold/90 text-foreground"
                data-testid="button-newsletter-subscribe"
              >
                Subscribe
              </Button>
            </form>
          </div>
        </div>

        <div className="border-t border-background/10 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-background/50">
            © 2026 Goal Achievers Summit. All rights reserved.
          </p>
          <div className="flex gap-6">
            <Link href="/privacy" className="text-sm text-background/50 hover:text-background/70 transition-colors" data-testid="link-footer-privacy">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-sm text-background/50 hover:text-background/70 transition-colors" data-testid="link-footer-terms">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
