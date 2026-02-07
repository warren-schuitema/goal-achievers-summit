import { Globe, Facebook, Linkedin, Youtube } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface SpeakerCardProps {
  id: string;
  name: string;
  title: string;
  company?: string;
  imageUrl?: string;
  bio?: string;
  linkedIn?: string;
  twitter?: string;
  socialLinks?: {
    website?: string;
    facebook?: string;
    linkedIn?: string;
    youtube?: string;
  };
}

function SocialIcon({ url, Icon, label, testId }: { url: string; Icon: any; label: string; testId: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-muted-foreground hover:text-foreground transition-colors"
      title={label}
      data-testid={testId}
    >
      <Icon className="h-4 w-4" />
    </a>
  );
}

export function SpeakerCard({
  id,
  name,
  title,
  company,
  imageUrl,
  bio,
  socialLinks,
}: SpeakerCardProps) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const hasLinks = socialLinks && (
    socialLinks.website || socialLinks.facebook || socialLinks.linkedIn || socialLinks.youtube
  );

  return (
    <div
      className="group flex flex-col items-center text-center space-y-4 p-4"
      data-testid={`card-speaker-${id}`}
    >
      <div className="relative">
        <Avatar className="h-32 w-32 ring-4 ring-background shadow-lg group-hover:ring-gold/20 transition-all">
          <AvatarImage src={imageUrl} alt={name} />
          <AvatarFallback className="text-2xl font-semibold bg-muted">
            {initials}
          </AvatarFallback>
        </Avatar>
      </div>
      <div className="space-y-1">
        <h3 className="font-semibold text-lg">{name}</h3>
        <p className="text-sm text-muted-foreground">{title}</p>
        {company && (
          <p className="text-xs text-muted-foreground/70">{company}</p>
        )}
      </div>
      {hasLinks && (
        <div className="flex items-center gap-3" data-testid={`speaker-social-links-${id}`}>
          {socialLinks.website && (
            <SocialIcon url={socialLinks.website} Icon={Globe} label="Website" testId={`link-speaker-website-${id}`} />
          )}
          {socialLinks.facebook && (
            <SocialIcon url={socialLinks.facebook} Icon={Facebook} label="Facebook" testId={`link-speaker-facebook-${id}`} />
          )}
          {socialLinks.linkedIn && (
            <SocialIcon url={socialLinks.linkedIn} Icon={Linkedin} label="LinkedIn" testId={`link-speaker-linkedin-${id}`} />
          )}
          {socialLinks.youtube && (
            <SocialIcon url={socialLinks.youtube} Icon={Youtube} label="YouTube" testId={`link-speaker-youtube-${id}`} />
          )}
        </div>
      )}
      {bio && (
        <p className="text-sm text-muted-foreground line-clamp-3 max-w-xs">
          {bio}
        </p>
      )}
    </div>
  );
}
