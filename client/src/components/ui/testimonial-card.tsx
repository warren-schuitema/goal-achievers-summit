import { Quote } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface TestimonialCardProps {
  id: string;
  quote: string;
  name: string;
  title: string;
  company?: string;
  imageUrl?: string;
}

export function TestimonialCard({
  id,
  quote,
  name,
  title,
  company,
  imageUrl,
}: TestimonialCardProps) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Card className="p-6 hover-elevate" data-testid={`testimonial-${id}`}>
      <div className="space-y-4">
        <Quote className="h-8 w-8 text-gold/30" />
        <p className="text-muted-foreground leading-relaxed italic">
          "{quote}"
        </p>
        <div className="flex items-center gap-4 pt-4 border-t border-border">
          <Avatar className="h-12 w-12">
            <AvatarImage src={imageUrl} alt={name} />
            <AvatarFallback className="bg-muted">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-semibold">{name}</p>
            <p className="text-sm text-muted-foreground">
              {title}
              {company && `, ${company}`}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
