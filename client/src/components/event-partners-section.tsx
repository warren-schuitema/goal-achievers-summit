import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ExternalLink, Globe, Facebook, Instagram, Linkedin, Twitter, Youtube } from "lucide-react";

interface PartnerBranding {
  id: string;
  userId: string;
  logoUrl: string | null;
  websiteUrl: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  linkedinUrl: string | null;
  twitterUrl: string | null;
  youtubeUrl: string | null;
  displayOnWebsite: boolean;
  approvedForDisplay: boolean;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    company: string | null;
    role: string;
  };
}

interface EventPartnersSectionProps {
  title?: string;
  description?: string;
  className?: string;
}

function SocialIcon({ url, Icon, label }: { url: string; Icon: any; label: string }) {
  return (
    <a 
      href={url} 
      target="_blank" 
      rel="noopener noreferrer"
      className="text-muted-foreground hover:text-foreground transition-colors"
      title={label}
    >
      <Icon className="h-4 w-4" />
    </a>
  );
}

export function EventPartnersSection({ 
  title = "Event Partners", 
  description = "Thank you to our amazing partners for supporting Goal Achievers Summit 2026.",
  className = ""
}: EventPartnersSectionProps) {
  const { data: partners, isLoading } = useQuery<PartnerBranding[]>({
    queryKey: ['/api/public/partners'],
  });

  if (isLoading) {
    return (
      <section className={`py-12 ${className}`}>
        <div className="container mx-auto px-4">
          <h2 className="text-2xl font-bold text-center mb-4">{title}</h2>
          <p className="text-muted-foreground text-center mb-8 max-w-2xl mx-auto">
            {description}
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!partners || partners.length === 0) {
    return null;
  }

  return (
    <section className={`py-12 ${className}`} data-testid="section-event-partners">
      <div className="container mx-auto px-4">
        <h2 className="text-2xl font-bold text-center mb-4">{title}</h2>
        <p className="text-muted-foreground text-center mb-8 max-w-2xl mx-auto">
          {description}
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
          {partners.map((partner) => (
            <Card 
              key={partner.id} 
              className="p-4 flex flex-col items-center justify-center hover-elevate"
              data-testid={`card-partner-${partner.id}`}
            >
              {partner.logoUrl ? (
                <a 
                  href={partner.websiteUrl || "#"} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-center w-full"
                >
                  <img 
                    src={partner.logoUrl} 
                    alt={partner.user.company || "Partner"} 
                    className="max-h-16 max-w-full object-contain"
                    data-testid={`img-partner-${partner.id}`}
                  />
                </a>
              ) : (
                <div className="w-16 h-16 rounded bg-muted flex items-center justify-center">
                  <span className="text-xs text-muted-foreground text-center px-1">
                    {partner.user.company || "Partner"}
                  </span>
                </div>
              )}
              
              {partner.user.company && (
                <p className="text-xs text-muted-foreground mt-2 text-center truncate w-full">
                  {partner.user.company}
                </p>
              )}
              
              <div className="flex items-center gap-2 mt-2">
                {partner.websiteUrl && (
                  <SocialIcon url={partner.websiteUrl} Icon={Globe} label="Website" />
                )}
                {partner.facebookUrl && (
                  <SocialIcon url={partner.facebookUrl} Icon={Facebook} label="Facebook" />
                )}
                {partner.instagramUrl && (
                  <SocialIcon url={partner.instagramUrl} Icon={Instagram} label="Instagram" />
                )}
                {partner.linkedinUrl && (
                  <SocialIcon url={partner.linkedinUrl} Icon={Linkedin} label="LinkedIn" />
                )}
                {partner.twitterUrl && (
                  <SocialIcon url={partner.twitterUrl} Icon={Twitter} label="Twitter" />
                )}
                {partner.youtubeUrl && (
                  <SocialIcon url={partner.youtubeUrl} Icon={Youtube} label="YouTube" />
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
