import { Linkedin, Twitter } from "lucide-react";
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
}

export function SpeakerCard({
  id,
  name,
  title,
  company,
  imageUrl,
  bio,
  linkedIn,
  twitter,
}: SpeakerCardProps) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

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
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {linkedIn && (
            <a
              href={linkedIn}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-full bg-background shadow-md hover:bg-muted transition-colors"
              data-testid={`link-speaker-linkedin-${id}`}
            >
              <Linkedin className="h-3.5 w-3.5" />
            </a>
          )}
          {twitter && (
            <a
              href={twitter}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-full bg-background shadow-md hover:bg-muted transition-colors"
              data-testid={`link-speaker-twitter-${id}`}
            >
              <Twitter className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
      <div className="space-y-1">
        <h3 className="font-semibold text-lg">{name}</h3>
        <p className="text-sm text-muted-foreground">{title}</p>
        {company && (
          <p className="text-xs text-muted-foreground/70">{company}</p>
        )}
      </div>
      {bio && (
        <p className="text-sm text-muted-foreground line-clamp-3 max-w-xs">
          {bio}
        </p>
      )}
    </div>
  );
}
