import { Link } from "wouter";
import { Calendar, MapPin, Users, ArrowRight, Monitor } from "lucide-react";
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
  standardPrice: number;
  type: "regional" | "main" | "online";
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
  standardPrice,
  type,
  slug,
  expectedAttendance,
}: EventCardProps) {
  const isMain = type === "main";
  const isOnline = type === "online";

  return (
    <Card
      className={`group relative overflow-visible hover-elevate active-elevate-2 transition-all duration-300 ${
        isMain ? "lg:col-span-2 border-gold/30" : ""
      } ${isOnline ? "border-blue-300 dark:border-blue-700" : ""}`}
      data-testid={`card-event-${id}`}
    >
      <div className="absolute -top-3 left-4 z-10 flex gap-2">
        <Badge
          variant={isMain ? "default" : isOnline ? "outline" : "secondary"}
          className={`uppercase tracking-wider text-xs ${
            isMain ? "bg-gold text-foreground" : isOnline ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border-blue-300" : ""
          }`}
        >
          {isOnline ? "Online" : isMain ? "Main Event" : "Regional"}
        </Badge>
        {isOnline && (
          <Badge
            variant="outline"
            className="uppercase tracking-wider text-xs text-green-600 dark:text-green-400 border-green-600 dark:border-green-400"
          >
            FREE
          </Badge>
        )}
      </div>

      <div className="p-6 pt-8">
        <div className="mb-4">
          <h3 className="text-2xl font-bold mb-1 font-display">{city}</h3>
          <p className="text-muted-foreground text-sm">{region}</p>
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
            {isOnline ? (
              <>
                <Monitor className="h-4 w-4 text-muted-foreground" />
                <span>Online via Zoom</span>
              </>
            ) : (
              <>
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>
                  {city}, {state}
                </span>
              </>
            )}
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
                  : isOnline
                  ? "bg-blue-600 hover:bg-blue-700 text-white"
                  : "bg-primary hover:bg-primary/90"
              }`}
              data-testid={`button-register-${id}`}
            >
              {isOnline ? "Register for Free" : "Register Now"}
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
