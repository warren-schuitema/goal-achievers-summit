import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter 
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Search, 
  Loader2, 
  Calendar,
  MapPin,
  Users,
  Mic,
  Building,
  Handshake,
  Store,
  Eye,
  EyeOff,
  ChevronRight,
  Plus,
  Edit,
  DollarSign,
  Ticket
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";

interface EventWithDetails {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  city: string;
  state: string;
  venue: string | null;
  region: string | null;
  eventType: "regional" | "main";
  startDate: string;
  endDate: string;
  founderPrice: string;
  earlyBirdPrice: string;
  standardPrice: string;
  specialPrice: string | null;
  isPublished: boolean;
  speakerCount?: number;
  exhibitorCount?: number;
  vendorCount?: number;
  partnerCount?: number;
  ticketCount?: number;
  revenue?: number;
}

export default function AdminEventsPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<EventWithDetails | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);

  const { data: events, isLoading } = useQuery<EventWithDetails[]>({
    queryKey: ['/api/admin/events-with-details'],
  });

  const togglePublishMutation = useMutation({
    mutationFn: async ({ id, isPublished }: { id: string; isPublished: boolean }) => {
      const res = await apiRequest('PATCH', `/api/admin/events/${id}`, { isPublished });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events-with-details'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events'] });
      toast({
        title: "Event Updated",
        description: "Event publish status has been updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const filteredEvents = events?.filter(event => 
    event.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    event.city.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const publishedEvents = filteredEvents.filter(e => e.isPublished);
  const draftEvents = filteredEvents.filter(e => !e.isPublished);

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 space-y-8">
        <div className="space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-5 w-96" />
        </div>
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-6">
              <Skeleton className="h-6 w-48 mb-2" />
              <Skeleton className="h-4 w-32" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold font-display">Events Management</h1>
          <p className="text-muted-foreground">
            Manage the 2026 Goal Achievers Summit events and tour schedule.
          </p>
        </div>
        <Button data-testid="button-seed-events">
          <Plus className="h-4 w-4 mr-2" />
          Seed 2026 Events
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search events..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
          data-testid="input-search-events"
        />
      </div>

      <Tabs defaultValue="all" className="space-y-6">
        <TabsList>
          <TabsTrigger value="all" data-testid="tab-all-events">
            All Events ({filteredEvents.length})
          </TabsTrigger>
          <TabsTrigger value="published" data-testid="tab-published-events">
            Published ({publishedEvents.length})
          </TabsTrigger>
          <TabsTrigger value="draft" data-testid="tab-draft-events">
            Drafts ({draftEvents.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <EventsList 
            events={filteredEvents} 
            onViewDetails={(event) => {
              setSelectedEvent(event);
              setShowDetailDialog(true);
            }}
            onTogglePublish={(id, isPublished) => togglePublishMutation.mutate({ id, isPublished })}
            isToggling={togglePublishMutation.isPending}
          />
        </TabsContent>

        <TabsContent value="published" className="space-y-4">
          <EventsList 
            events={publishedEvents} 
            onViewDetails={(event) => {
              setSelectedEvent(event);
              setShowDetailDialog(true);
            }}
            onTogglePublish={(id, isPublished) => togglePublishMutation.mutate({ id, isPublished })}
            isToggling={togglePublishMutation.isPending}
          />
        </TabsContent>

        <TabsContent value="draft" className="space-y-4">
          <EventsList 
            events={draftEvents} 
            onViewDetails={(event) => {
              setSelectedEvent(event);
              setShowDetailDialog(true);
            }}
            onTogglePublish={(id, isPublished) => togglePublishMutation.mutate({ id, isPublished })}
            isToggling={togglePublishMutation.isPending}
          />
        </TabsContent>
      </Tabs>

      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              {selectedEvent?.name}
            </DialogTitle>
            <DialogDescription>
              {selectedEvent?.city}, {selectedEvent?.state} - {selectedEvent?.eventType === "main" ? "Main Event" : "Regional Summit"}
            </DialogDescription>
          </DialogHeader>

          {selectedEvent && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="font-medium">
                    {format(new Date(selectedEvent.startDate), "MMM d, yyyy")}
                    {selectedEvent.endDate !== selectedEvent.startDate && 
                      ` - ${format(new Date(selectedEvent.endDate), "MMM d, yyyy")}`
                    }
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Venue</p>
                  <p className="font-medium">{selectedEvent.venue || "TBD"}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <Mic className="h-4 w-4" />
                    Speakers
                  </div>
                  <p className="text-2xl font-bold">{selectedEvent.speakerCount || 0}</p>
                </Card>
                <Card className="p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <Building className="h-4 w-4" />
                    Exhibitors
                  </div>
                  <p className="text-2xl font-bold">{selectedEvent.exhibitorCount || 0}</p>
                </Card>
                <Card className="p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <Store className="h-4 w-4" />
                    Vendors
                  </div>
                  <p className="text-2xl font-bold">{selectedEvent.vendorCount || 0}</p>
                </Card>
                <Card className="p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <Handshake className="h-4 w-4" />
                    Partners
                  </div>
                  <p className="text-2xl font-bold">{selectedEvent.partnerCount || 0}</p>
                </Card>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <Ticket className="h-4 w-4" />
                    Tickets Sold
                  </div>
                  <p className="text-2xl font-bold">{selectedEvent.ticketCount || 0}</p>
                </Card>
                <Card className="p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <DollarSign className="h-4 w-4" />
                    Revenue
                  </div>
                  <p className="text-2xl font-bold">${(selectedEvent.revenue || 0).toLocaleString()}</p>
                </Card>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold">Pricing</h3>
                <div className="flex gap-4">
                  <Badge variant="outline">Founder's: ${selectedEvent.founderPrice}</Badge>
                  <Badge variant="outline">Early Bird: ${selectedEvent.earlyBirdPrice}</Badge>
                  <Badge variant="outline">Standard: ${selectedEvent.standardPrice}</Badge>
                  {selectedEvent.specialPrice && (
                    <Badge variant="outline">Special: ${selectedEvent.specialPrice}</Badge>
                  )}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDetailDialog(false)}>
              Close
            </Button>
            <Button>
              <Edit className="h-4 w-4 mr-2" />
              Edit Event
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EventsList({ 
  events, 
  onViewDetails,
  onTogglePublish,
  isToggling
}: { 
  events: EventWithDetails[];
  onViewDetails: (event: EventWithDetails) => void;
  onTogglePublish: (id: string, isPublished: boolean) => void;
  isToggling: boolean;
}) {
  if (events.length === 0) {
    return (
      <Card className="p-12 text-center">
        <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h3 className="font-semibold text-lg mb-2">No Events Found</h3>
        <p className="text-muted-foreground">No events match your search criteria.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {events.map((event) => (
        <Card 
          key={event.id} 
          className="p-6 hover-elevate cursor-pointer"
          onClick={() => onViewDetails(event)}
          data-testid={`event-card-${event.id}`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-3">
              <div className="flex items-center gap-3">
                <h3 className="font-semibold text-lg">{event.name}</h3>
                <Badge variant={event.eventType === "main" ? "default" : "secondary"}>
                  {event.eventType === "main" ? "Main Event" : "Regional"}
                </Badge>
                {event.isPublished ? (
                  <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                    <Eye className="h-3 w-3 mr-1" />
                    Published
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-muted-foreground">
                    <EyeOff className="h-3 w-3 mr-1" />
                    Draft
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {event.city}, {event.state}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {format(new Date(event.startDate), "MMM d, yyyy")}
                </span>
              </div>

              <div className="flex items-center gap-6 text-sm">
                <span className="flex items-center gap-1">
                  <Mic className="h-4 w-4 text-blue-500" />
                  {event.speakerCount || 0} Speakers
                </span>
                <span className="flex items-center gap-1">
                  <Building className="h-4 w-4 text-purple-500" />
                  {event.exhibitorCount || 0} Exhibitors
                </span>
                <span className="flex items-center gap-1">
                  <Ticket className="h-4 w-4 text-green-500" />
                  {event.ticketCount || 0} Tickets
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-2">
                <Label htmlFor={`publish-${event.id}`} className="text-sm">
                  Published
                </Label>
                <Switch
                  id={`publish-${event.id}`}
                  checked={event.isPublished}
                  onCheckedChange={(checked) => onTogglePublish(event.id, checked)}
                  disabled={isToggling}
                  data-testid={`switch-publish-${event.id}`}
                />
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
