import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter 
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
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
  Ticket,
  X,
  Save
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

interface SpeakerInfo {
  id: string;
  speakerCode: string;
  isActive: boolean;
  user: {
    firstName: string;
    lastName: string;
    email: string;
    company: string | null;
    headshotUrl?: string | null;
  } | null;
}

interface EventSpeakerAssignment {
  id: string;
  name: string;
  company: string | null;
  headshotUrl: string | null;
  speakerId: string;
}

export default function AdminEventsPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<EventWithDetails | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editTab, setEditTab] = useState("details");
  const [editForm, setEditForm] = useState({
    venue: "",
    description: "",
    founderPrice: "",
    earlyBirdPrice: "",
    standardPrice: "",
    specialPrice: "",
  });
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<string>("");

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

  // Fetch all speakers for assignment dropdown
  const { data: allSpeakers } = useQuery<SpeakerInfo[]>({
    queryKey: ['/api/admin/speakers-with-details'],
    enabled: showEditDialog,
  });

  // Fetch speakers assigned to the selected event
  const { data: eventSpeakers, refetch: refetchEventSpeakers } = useQuery<EventSpeakerAssignment[]>({
    queryKey: ['/api/admin/events', selectedEvent?.id, 'speakers'],
    enabled: !!selectedEvent?.id && showEditDialog,
  });

  const updateEventMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<EventWithDetails> }) => {
      const res = await apiRequest('PATCH', `/api/admin/events/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events-with-details'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events'] });
      toast({
        title: "Event Updated",
        description: "Event details have been saved.",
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

  const addSpeakerMutation = useMutation({
    mutationFn: async ({ eventId, speakerId }: { eventId: string; speakerId: string }) => {
      const res = await apiRequest('POST', `/api/admin/events/${eventId}/speakers`, { speakerId });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events-with-details'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events', selectedEvent?.id, 'speakers'] });
      setSelectedSpeakerId("");
      toast({
        title: "Speaker Added",
        description: "Speaker has been assigned to this event.",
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

  const removeSpeakerMutation = useMutation({
    mutationFn: async ({ eventId, speakerId }: { eventId: string; speakerId: string }) => {
      const res = await apiRequest('DELETE', `/api/admin/events/${eventId}/speakers/${speakerId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events-with-details'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events', selectedEvent?.id, 'speakers'] });
      toast({
        title: "Speaker Removed",
        description: "Speaker has been removed from this event.",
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

  // Filter speakers not already assigned to this event
  const availableSpeakers = allSpeakers?.filter(
    speaker => !eventSpeakers?.some(es => es.speakerId === speaker.id)
  ) || [];

  const openEditDialog = (event: EventWithDetails) => {
    setSelectedEvent(event);
    setEditForm({
      venue: event.venue || "",
      description: event.description || "",
      founderPrice: event.founderPrice,
      earlyBirdPrice: event.earlyBirdPrice,
      standardPrice: event.standardPrice,
      specialPrice: event.specialPrice || "",
    });
    setEditTab("details");
    setShowDetailDialog(false);
    setShowEditDialog(true);
  };

  const handleSaveDetails = () => {
    if (!selectedEvent) return;
    updateEventMutation.mutate({
      id: selectedEvent.id,
      data: {
        venue: editForm.venue || null,
        description: editForm.description || null,
        founderPrice: editForm.founderPrice,
        earlyBirdPrice: editForm.earlyBirdPrice,
        standardPrice: editForm.standardPrice,
        specialPrice: editForm.specialPrice || null,
      },
    });
  };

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
            <Button onClick={() => selectedEvent && openEditDialog(selectedEvent)} data-testid="button-edit-event">
              <Edit className="h-4 w-4 mr-2" />
              Edit Event
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Event Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5" />
              Edit {selectedEvent?.name}
            </DialogTitle>
            <DialogDescription>
              {selectedEvent?.city}, {selectedEvent?.state} - Update event details and manage participants
            </DialogDescription>
          </DialogHeader>

          <Tabs value={editTab} onValueChange={setEditTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="details">Event Details</TabsTrigger>
              <TabsTrigger value="speakers">Speakers</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="space-y-6 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="venue">Venue</Label>
                  <Input
                    id="venue"
                    placeholder="Enter venue name"
                    value={editForm.venue}
                    onChange={(e) => setEditForm({ ...editForm, venue: e.target.value })}
                    data-testid="input-venue"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Event Date</Label>
                  <Input
                    value={selectedEvent ? format(new Date(selectedEvent.startDate), "MMMM d, yyyy") : ""}
                    disabled
                    className="bg-muted"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Event description..."
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  rows={3}
                  data-testid="input-description"
                />
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold">Pricing</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="founderPrice">Founder's Rate</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                      <Input
                        id="founderPrice"
                        type="number"
                        step="0.01"
                        className="pl-7"
                        value={editForm.founderPrice}
                        onChange={(e) => setEditForm({ ...editForm, founderPrice: e.target.value })}
                        data-testid="input-founder-price"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="earlyBirdPrice">Early Bird</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                      <Input
                        id="earlyBirdPrice"
                        type="number"
                        step="0.01"
                        className="pl-7"
                        value={editForm.earlyBirdPrice}
                        onChange={(e) => setEditForm({ ...editForm, earlyBirdPrice: e.target.value })}
                        data-testid="input-early-bird-price"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="standardPrice">Standard</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                      <Input
                        id="standardPrice"
                        type="number"
                        step="0.01"
                        className="pl-7"
                        value={editForm.standardPrice}
                        onChange={(e) => setEditForm({ ...editForm, standardPrice: e.target.value })}
                        data-testid="input-standard-price"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="specialPrice">Special</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                      <Input
                        id="specialPrice"
                        type="number"
                        step="0.01"
                        className="pl-7"
                        value={editForm.specialPrice}
                        onChange={(e) => setEditForm({ ...editForm, specialPrice: e.target.value })}
                        placeholder="Optional"
                        data-testid="input-special-price"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleSaveDetails}
                  disabled={updateEventMutation.isPending}
                  data-testid="button-save-details"
                >
                  {updateEventMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="speakers" className="space-y-6 mt-4">
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <Select value={selectedSpeakerId} onValueChange={setSelectedSpeakerId}>
                      <SelectTrigger data-testid="select-speaker">
                        <SelectValue placeholder="Select a speaker to add" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableSpeakers.length === 0 ? (
                          <SelectItem value="none" disabled>No available speakers</SelectItem>
                        ) : (
                          availableSpeakers.map((speaker) => (
                            <SelectItem key={speaker.id} value={speaker.id}>
                              {speaker.user?.firstName} {speaker.user?.lastName}
                              {speaker.user?.company && ` - ${speaker.user.company}`}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    onClick={() => selectedEvent && addSpeakerMutation.mutate({
                      eventId: selectedEvent.id,
                      speakerId: selectedSpeakerId
                    })}
                    disabled={!selectedSpeakerId || addSpeakerMutation.isPending}
                    data-testid="button-add-speaker"
                  >
                    {addSpeakerMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Speaker
                      </>
                    )}
                  </Button>
                </div>

                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-muted-foreground">
                    Assigned Speakers ({eventSpeakers?.length || 0})
                  </h4>
                  
                  {!eventSpeakers || eventSpeakers.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground bg-muted/30 rounded-lg">
                      <Mic className="h-12 w-12 mx-auto mb-4" />
                      <p>No speakers assigned to this event yet.</p>
                      <p className="text-sm">Use the dropdown above to add speakers.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {eventSpeakers.map((speaker) => (
                        <div
                          key={speaker.id}
                          className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                          data-testid={`speaker-row-${speaker.speakerId}`}
                        >
                          <div className="flex items-center gap-3">
                            <Avatar className="h-10 w-10">
                              {speaker.headshotUrl && (
                                <AvatarImage src={speaker.headshotUrl} alt={speaker.name} />
                              )}
                              <AvatarFallback className="bg-gold/10 text-gold-dark">
                                {speaker.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{speaker.name}</p>
                              {speaker.company && (
                                <p className="text-sm text-muted-foreground">{speaker.company}</p>
                              )}
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => selectedEvent && removeSpeakerMutation.mutate({
                              eventId: selectedEvent.id,
                              speakerId: speaker.speakerId
                            })}
                            disabled={removeSpeakerMutation.isPending}
                            data-testid={`button-remove-speaker-${speaker.speakerId}`}
                          >
                            {removeSpeakerMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <X className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                            )}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                  Done
                </Button>
              </div>
            </TabsContent>
          </Tabs>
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
