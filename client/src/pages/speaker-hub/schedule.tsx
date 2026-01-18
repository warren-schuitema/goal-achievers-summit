import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Calendar, Clock, MapPin, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ScheduleProps {
  profile: {
    user: {
      id: string;
      firstName: string;
      lastName: string;
    };
    speakerProfile?: {
      id: string;
    };
  };
}

interface EventSchedule {
  id: string;
  eventName: string;
  city: string;
  state: string;
  venue?: string;
  startDate: string;
  endDate: string;
  sessionTitle?: string;
  sessionTime?: string;
}

export default function SchedulePage({ profile }: ScheduleProps) {
  const { data: schedule, isLoading } = useQuery<EventSchedule[]>({
    queryKey: ['/api/speaker/schedule'],
  });

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold font-display">Schedule Coming Soon!</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          We're putting the finishing touches on an incredible lineup for the Goal Achievers Summit 2026! 
          Every session is being crafted to inspire, equip, and connect you with like-minded achievers 
          on the same journey toward success.
        </p>
      </div>

      <Card className="p-8 text-center">
        <Calendar className="h-16 w-16 text-gold-dark mx-auto mb-4 opacity-50" />
        <h2 className="text-xl font-semibold mb-2">Your Speaking Schedule</h2>
        <p className="text-muted-foreground max-w-md mx-auto">
          Check back soon – we can't wait to share all the details with you!
        </p>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="p-6 opacity-60">
          <div className="flex items-center gap-3 mb-4">
            <MapPin className="h-5 w-5 text-gold-dark" />
            <div>
              <h3 className="font-semibold">Denver, CO</h3>
              <p className="text-sm text-muted-foreground">May 8, 2026</p>
            </div>
          </div>
          <Badge variant="secondary">Schedule TBD</Badge>
        </Card>
        <Card className="p-6 opacity-60">
          <div className="flex items-center gap-3 mb-4">
            <MapPin className="h-5 w-5 text-gold-dark" />
            <div>
              <h3 className="font-semibold">Dallas, TX</h3>
              <p className="text-sm text-muted-foreground">June 19, 2026</p>
            </div>
          </div>
          <Badge variant="secondary">Schedule TBD</Badge>
        </Card>
        <Card className="p-6 opacity-60">
          <div className="flex items-center gap-3 mb-4">
            <MapPin className="h-5 w-5 text-gold-dark" />
            <div>
              <h3 className="font-semibold">Chicago, IL</h3>
              <p className="text-sm text-muted-foreground">July 31, 2026</p>
            </div>
          </div>
          <Badge variant="secondary">Schedule TBD</Badge>
        </Card>
        <Card className="p-6 opacity-60">
          <div className="flex items-center gap-3 mb-4">
            <MapPin className="h-5 w-5 text-gold-dark" />
            <div>
              <h3 className="font-semibold">Phoenix, AZ</h3>
              <p className="text-sm text-muted-foreground">September 18, 2026</p>
            </div>
          </div>
          <Badge variant="secondary">Schedule TBD</Badge>
        </Card>
        <Card className="p-6 opacity-60">
          <div className="flex items-center gap-3 mb-4">
            <MapPin className="h-5 w-5 text-gold-dark" />
            <div>
              <h3 className="font-semibold">Seattle, WA</h3>
              <p className="text-sm text-muted-foreground">October 23, 2026</p>
            </div>
          </div>
          <Badge variant="secondary">Schedule TBD</Badge>
        </Card>
        <Card className="p-6 opacity-60">
          <div className="flex items-center gap-3 mb-4">
            <MapPin className="h-5 w-5 text-gold-dark" />
            <div>
              <h3 className="font-semibold">Atlanta, GA</h3>
              <p className="text-sm text-muted-foreground">December 4, 2026</p>
            </div>
          </div>
          <Badge variant="secondary">Schedule TBD</Badge>
        </Card>
        <Card className="p-6 border-2 border-gold/30 md:col-span-2 lg:col-span-3">
          <div className="flex items-center gap-3 mb-4">
            <MapPin className="h-5 w-5 text-gold-dark" />
            <div>
              <h3 className="font-semibold">Orlando, FL - Main Event</h3>
              <p className="text-sm text-muted-foreground">December 29-30, 2026</p>
            </div>
          </div>
          <Badge className="bg-gold-dark text-white">2-Day International Gathering</Badge>
        </Card>
      </div>
    </div>
  );
}
