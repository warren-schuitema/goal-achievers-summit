import { Link } from "wouter";
import { Calendar, MapPin, Users, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface EventCardProps {
  id: string;
  city: string;
  state: string;
  region: string;
  date: string;
  venue: string;
  description: string;
  earlyBirdPrice: number;
  regularPrice: number;
  type: "regional" | "main";
  slug: string;
  expectedAttendance: number;
}

export function EventCard({
  id,
  city,
  state,
  region,
  date,
  venue,
  description,
  earlyBirdPrice,
  regularPrice,
  type,
  slug,
  expectedAttendance,
}: EventCardProps) {
  const isMain = type === "main";

  return (
    <Card
      className={`group relative overflow-visible hover-elevate active-elevate-2 transition-all duration-300 ${
        isMain ? "lg:col-span-2 border-gold/30" : ""
      }`}
      data-testid={`card-event-${id}`}
    >
      <div className="absolute -top-3 left-4 z-10">
        <Badge
          variant={isMain ? "default" : "secondary"}
          className={`uppercase tracking-wider text-xs ${
            isMain ? "bg-gold text-foreground" : ""
          }`}
        >
          {isMain ? "Main Event" : "Regional"}
        </Badge>
      </div>

      <div className="p-6 pt-8">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-2xl font-bold mb-1 font-display">{city}</h3>
            <p className="text-muted-foreground text-sm">{region}</p>
          </div>
          <div className="text-right">
            <div className="text-sm text-muted-foreground">From</div>
            <div className="text-2xl font-bold text-gold-dark dark:text-gold">
              ${earlyBirdPrice}
            </div>
          </div>
        </div>

        <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
          {description}
        </p>

        <div className="space-y-2 mb-6">
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span>{date}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <span>
              {city}, {state}
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span>Expected: {expectedAttendance}+ attendees</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link href={`/events/${slug}`} className="flex-1">
            <Button
              className={`w-full gap-2 ${
                isMain
                  ? "bg-gold-dark hover:bg-gold-dark/90 text-white"
                  : "bg-primary hover:bg-primary/90"
              }`}
              data-testid={`button-register-${id}`}
            >
              Register Now
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href={`/events/${slug}`}>
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              data-testid={`button-details-${id}`}
            >
              View Details
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
