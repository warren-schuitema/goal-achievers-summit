import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatCard } from "@/components/ui/stat-card";
import { 
  BarChart,
  Calendar,
  DollarSign,
  Ticket,
  Mic,
  TrendingUp,
  Users,
  MapPin,
  Award,
  Download
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface EventStats {
  id: string;
  name: string;
  city: string;
  state: string;
  ticketCount: number;
  revenue: number;
  speakerCount: number;
  eventType: string;
}

interface SpeakerStats {
  id: string;
  speakerCode: string;
  firstName: string;
  lastName: string;
  totalAttributions: number;
  totalAllocations: number;
  usedAllocations: number;
  revenue: number;
}

interface AdminStats {
  totalEvents: number;
  totalSpeakers: number;
  totalApplications: number;
  pendingApplications: number;
  totalPurchases: number;
  totalRevenue: number;
}

export default function AdminReportsPage() {
  const [selectedEvent, setSelectedEvent] = useState<string>("all");

  const { data: stats, isLoading: statsLoading } = useQuery<AdminStats>({
    queryKey: ['/api/admin/stats'],
  });

  const { data: eventStats, isLoading: eventsLoading } = useQuery<EventStats[]>({
    queryKey: ['/api/admin/events-with-details'],
  });

  const { data: speakerStats, isLoading: speakersLoading } = useQuery<SpeakerStats[]>({
    queryKey: ['/api/admin/speakers-with-details'],
  });

  const isLoading = statsLoading || eventsLoading || speakersLoading;

  const totalRevenue = eventStats?.reduce((sum, e) => sum + (e.revenue || 0), 0) || 0;
  const totalTickets = eventStats?.reduce((sum, e) => sum + (e.ticketCount || 0), 0) || 0;
  
  const topEvents = eventStats?.slice().sort((a, b) => (b.revenue || 0) - (a.revenue || 0)).slice(0, 5) || [];
  const topSpeakers = speakerStats?.slice().sort((a, b) => (b.totalAttributions || 0) - (a.totalAttributions || 0)).slice(0, 5) || [];

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 space-y-8">
        <div className="space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-5 w-96" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  const handleDownloadEventsReport = () => {
    window.open('/api/admin/export/events-report', '_blank');
  };

  const handleDownloadSpeakersReport = () => {
    window.open('/api/admin/export/speakers-report', '_blank');
  };

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold font-display">Reports & Analytics</h1>
          <p className="text-muted-foreground">
            View performance metrics for events and speakers.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleDownloadEventsReport} variant="outline" data-testid="button-download-events-report">
            <Download className="h-4 w-4 mr-2" />
            Events CSV
          </Button>
          <Button onClick={handleDownloadSpeakersReport} variant="outline" data-testid="button-download-speakers-report">
            <Download className="h-4 w-4 mr-2" />
            Speakers CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Revenue"
          value={`$${totalRevenue.toLocaleString()}`}
          subtitle="All events combined"
          icon={DollarSign}
        />
        <StatCard
          title="Total Tickets"
          value={totalTickets}
          subtitle="Across all events"
          icon={Ticket}
        />
        <StatCard
          title="Active Speakers"
          value={stats?.totalSpeakers || 0}
          subtitle="Confirmed for 2026"
          icon={Mic}
        />
        <StatCard
          title="Pending Applications"
          value={stats?.pendingApplications || 0}
          subtitle="Awaiting review"
          icon={Users}
        />
      </div>

      <Tabs defaultValue="events" className="space-y-6">
        <TabsList>
          <TabsTrigger value="events" data-testid="tab-event-reports">
            Event Performance
          </TabsTrigger>
          <TabsTrigger value="speakers" data-testid="tab-speaker-reports">
            Speaker Performance
          </TabsTrigger>
        </TabsList>

        <TabsContent value="events" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Top Performing Events
              </CardTitle>
              <CardDescription>
                Events ranked by revenue generated
              </CardDescription>
            </CardHeader>
            <CardContent>
              {topEvents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4" />
                  <p>No event data available yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {topEvents.map((event, index) => (
                    <div 
                      key={event.id} 
                      className="flex items-center justify-between p-4 border rounded-lg"
                      data-testid={`event-report-${event.id}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gold/10 text-gold-dark font-bold">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium">{event.name}</p>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {event.city}, {event.state}
                          </div>
                        </div>
                        <Badge variant={event.eventType === "main" ? "default" : "secondary"}>
                          {event.eventType === "main" ? "Main Event" : "Regional"}
                        </Badge>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg">${(event.revenue || 0).toLocaleString()}</p>
                        <p className="text-sm text-muted-foreground">
                          {event.ticketCount || 0} tickets
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {eventStats?.map(event => (
              <Card key={event.id} className="p-4" data-testid={`event-card-${event.id}`}>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold">{event.city}, {event.state}</h3>
                    <Badge variant="outline" className="mt-1">
                      {event.eventType === "main" ? "Main Event" : "Regional"}
                    </Badge>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold">${(event.revenue || 0).toLocaleString()}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Tickets</p>
                    <p className="font-medium">{event.ticketCount || 0}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Speakers</p>
                    <p className="font-medium">{event.speakerCount || 0}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="speakers" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                Top Performing Speakers
              </CardTitle>
              <CardDescription>
                Speakers ranked by ticket attributions via their codes
              </CardDescription>
            </CardHeader>
            <CardContent>
              {topSpeakers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Mic className="h-12 w-12 mx-auto mb-4" />
                  <p>No speaker data available yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {topSpeakers.map((speaker, index) => (
                    <div 
                      key={speaker.id} 
                      className="flex items-center justify-between p-4 border rounded-lg"
                      data-testid={`speaker-report-${speaker.id}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gold/10 text-gold-dark font-bold">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium">{speaker.firstName} {speaker.lastName}</p>
                          <Badge variant="outline" className="font-mono text-xs">
                            {speaker.speakerCode}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg">{speaker.totalAttributions || 0} tickets</p>
                        <p className="text-sm text-muted-foreground">
                          {speaker.usedAllocations || 0} / {speaker.totalAllocations || 0} credited used
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
