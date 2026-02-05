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
  Save,
  ExternalLink,
  Clock,
  Trash2,
  Coffee,
  ListOrdered
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";
import { formatDateUTC } from "@/lib/utils";

interface EventWithDetails {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  city: string;
  state: string;
  venue: string | null;
  region: string | null;
  eventType: "regional" | "main" | "online";
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
  founderPrice: string;
  earlyBirdPrice: string;
  standardPrice: string;
  specialPrice: string | null;
  zoomLink: string | null;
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

interface AgendaItem {
  id: string;
  eventId: string;
  title: string;
  description: string | null;
  startTime: string;
  endTime: string;
  speakerId: string | null;
  speakerName: string | null;
  sortOrder: number;
  isBreak: boolean;
}

export default function AdminEventsPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<EventWithDetails | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editTab, setEditTab] = useState("details");
  const [editForm, setEditForm] = useState({
    venue: "",
    description: "",
    founderPrice: "",
    earlyBirdPrice: "",
    standardPrice: "",
    specialPrice: "",
  });
  const [createForm, setCreateForm] = useState({
    name: "",
    city: "",
    state: "",
    venue: "",
    description: "",
    eventType: "regional" as "regional" | "main" | "online",
    startDate: "",
    endDate: "",
    startTime: "",
    endTime: "",
    founderPrice: "297",
    earlyBirdPrice: "397",
    standardPrice: "497",
    specialPrice: "",
    hotelLink: "",
    zoomLink: "",
    expectedAttendance: "300",
    isPublished: false,
  });
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<string>("");
  const [showAgendaForm, setShowAgendaForm] = useState(false);
  const [editingAgendaItem, setEditingAgendaItem] = useState<AgendaItem | null>(null);
  const [agendaForm, setAgendaForm] = useState({
    title: "",
    description: "",
    startTime: "",
    endTime: "",
    speakerId: "",
    sortOrder: "0",
    isBreak: false,
  });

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

  const { data: agendaItems, isLoading: agendaLoading } = useQuery<AgendaItem[]>({
    queryKey: ['/api/admin/events', selectedEvent?.id, 'agenda'],
    enabled: !!selectedEvent?.id && showEditDialog && editTab === "agenda",
  });

  const createAgendaMutation = useMutation({
    mutationFn: async ({ eventId, data }: { eventId: string; data: Record<string, unknown> }) => {
      const res = await apiRequest('POST', `/api/admin/events/${eventId}/agenda`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events', selectedEvent?.id, 'agenda'] });
      setShowAgendaForm(false);
      setEditingAgendaItem(null);
      resetAgendaForm();
      toast({ title: "Agenda Item Created", description: "The agenda item has been added." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateAgendaMutation = useMutation({
    mutationFn: async ({ itemId, data }: { itemId: string; data: Record<string, unknown> }) => {
      const res = await apiRequest('PATCH', `/api/admin/agenda/${itemId}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events', selectedEvent?.id, 'agenda'] });
      setShowAgendaForm(false);
      setEditingAgendaItem(null);
      resetAgendaForm();
      toast({ title: "Agenda Item Updated", description: "The agenda item has been updated." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteAgendaMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const res = await apiRequest('DELETE', `/api/admin/agenda/${itemId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events', selectedEvent?.id, 'agenda'] });
      toast({ title: "Agenda Item Deleted", description: "The agenda item has been removed." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetAgendaForm = () => {
    setAgendaForm({
      title: "",
      description: "",
      startTime: "",
      endTime: "",
      speakerId: "",
      sortOrder: "0",
      isBreak: false,
    });
  };

  const openAgendaEditForm = (item: AgendaItem) => {
    setEditingAgendaItem(item);
    setAgendaForm({
      title: item.title,
      description: item.description || "",
      startTime: item.startTime,
      endTime: item.endTime,
      speakerId: item.speakerId || "",
      sortOrder: String(item.sortOrder),
      isBreak: item.isBreak,
    });
    setShowAgendaForm(true);
  };

  const handleAgendaSubmit = () => {
    if (!agendaForm.title || !agendaForm.startTime || !agendaForm.endTime) {
      toast({
        title: "Missing Required Fields",
        description: "Please fill in title, start time, and end time.",
        variant: "destructive",
      });
      return;
    }
    const payload = {
      title: agendaForm.title,
      description: agendaForm.description || null,
      startTime: agendaForm.startTime,
      endTime: agendaForm.endTime,
      speakerId: agendaForm.speakerId || null,
      sortOrder: parseInt(agendaForm.sortOrder) || 0,
      isBreak: agendaForm.isBreak,
    };
    if (editingAgendaItem) {
      updateAgendaMutation.mutate({ itemId: editingAgendaItem.id, data: payload });
    } else if (selectedEvent) {
      createAgendaMutation.mutate({ eventId: selectedEvent.id, data: payload });
    }
  };

  const sortedAgendaItems = agendaItems
    ? [...agendaItems].sort((a, b) => a.sortOrder - b.sortOrder || a.startTime.localeCompare(b.startTime))
    : [];

  const createEventMutation = useMutation({
    mutationFn: async (data: typeof createForm) => {
      const baseSlug = data.city.toLowerCase().replace(/\s+/g, '-') + '-2026';
      const uniqueSuffix = Date.now().toString(36);
      const slug = events?.some(e => e.slug === baseSlug) ? `${baseSlug}-${uniqueSuffix}` : baseSlug;
      
      // For online events, set prices to 0
      const isOnline = data.eventType === 'online';
      const eventData = {
        name: data.name || `Goal Achievers Summit ${data.city} 2026`,
        slug,
        city: data.city,
        state: data.state,
        venue: data.venue || null,
        description: data.description || null,
        eventType: data.eventType,
        startDate: new Date(data.startDate).toISOString(),
        endDate: new Date(data.endDate && data.endDate.trim() !== '' ? data.endDate : data.startDate).toISOString(),
        startTime: data.startTime || null,
        endTime: data.endTime || null,
        founderPrice: isOnline ? "0" : data.founderPrice,
        earlyBirdPrice: isOnline ? "0" : data.earlyBirdPrice,
        standardPrice: isOnline ? "0" : data.standardPrice,
        specialPrice: isOnline ? null : (data.specialPrice || null),
        hotelLink: isOnline ? null : (data.hotelLink || null),
        zoomLink: isOnline ? (data.zoomLink || null) : null,
        expectedAttendance: parseInt(data.expectedAttendance) || 300,
        isPublished: data.isPublished,
      };
      const res = await apiRequest('POST', '/api/admin/events', eventData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events-with-details'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      setShowCreateDialog(false);
      setCreateForm({
        name: "",
        city: "",
        state: "",
        venue: "",
        description: "",
        eventType: "regional",
        startDate: "",
        endDate: "",
        startTime: "",
        endTime: "",
        founderPrice: "297",
        earlyBirdPrice: "397",
        standardPrice: "497",
        specialPrice: "",
        hotelLink: "",
        zoomLink: "",
        expectedAttendance: "300",
        isPublished: false,
      });
      toast({
        title: "Event Created",
        description: "The new event has been created successfully.",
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

  const handleCreateEvent = () => {
    if (!createForm.city || !createForm.state || !createForm.startDate) {
      toast({
        title: "Missing Required Fields",
        description: "Please fill in city, state, and start date.",
        variant: "destructive",
      });
      return;
    }
    if (createForm.endDate && createForm.endDate < createForm.startDate) {
      toast({
        title: "Invalid Date Range",
        description: "End date cannot be before start date.",
        variant: "destructive",
      });
      return;
    }
    createEventMutation.mutate(createForm);
  };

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
        <Button onClick={() => setShowCreateDialog(true)} data-testid="button-create-event">
          <Plus className="h-4 w-4 mr-2" />
          Event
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
                    {formatDateUTC(selectedEvent.startDate, "short")}
                    {selectedEvent.endDate !== selectedEvent.startDate && 
                      ` - ${formatDateUTC(selectedEvent.endDate, "short")}`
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
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="details" data-testid="tab-edit-details">Event Details</TabsTrigger>
              <TabsTrigger value="speakers" data-testid="tab-edit-speakers">Speakers</TabsTrigger>
              <TabsTrigger value="agenda" data-testid="tab-edit-agenda">Agenda</TabsTrigger>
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
                    value={selectedEvent ? formatDateUTC(selectedEvent.startDate) : ""}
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

            <TabsContent value="agenda" className="space-y-6 mt-4">
              {showAgendaForm ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold" data-testid="text-agenda-form-title">
                      {editingAgendaItem ? "Edit Agenda Item" : "Add Agenda Item"}
                    </h4>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setShowAgendaForm(false);
                        setEditingAgendaItem(null);
                        resetAgendaForm();
                      }}
                      data-testid="button-cancel-agenda-form"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="agenda-title">Title *</Label>
                      <Input
                        id="agenda-title"
                        placeholder="Session title"
                        value={agendaForm.title}
                        onChange={(e) => setAgendaForm({ ...agendaForm, title: e.target.value })}
                        data-testid="input-agenda-title"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="agenda-sort-order">Sort Order</Label>
                      <Input
                        id="agenda-sort-order"
                        type="number"
                        value={agendaForm.sortOrder}
                        onChange={(e) => setAgendaForm({ ...agendaForm, sortOrder: e.target.value })}
                        data-testid="input-agenda-sort-order"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="agenda-description">Description</Label>
                    <Textarea
                      id="agenda-description"
                      placeholder="Optional description..."
                      value={agendaForm.description}
                      onChange={(e) => setAgendaForm({ ...agendaForm, description: e.target.value })}
                      rows={2}
                      data-testid="input-agenda-description"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="agenda-start-time">Start Time *</Label>
                      <Input
                        id="agenda-start-time"
                        type="time"
                        value={agendaForm.startTime}
                        onChange={(e) => setAgendaForm({ ...agendaForm, startTime: e.target.value })}
                        data-testid="input-agenda-start-time"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="agenda-end-time">End Time *</Label>
                      <Input
                        id="agenda-end-time"
                        type="time"
                        value={agendaForm.endTime}
                        onChange={(e) => setAgendaForm({ ...agendaForm, endTime: e.target.value })}
                        data-testid="input-agenda-end-time"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="agenda-speaker">Speaker (optional)</Label>
                    <Select
                      value={agendaForm.speakerId}
                      onValueChange={(value) => setAgendaForm({ ...agendaForm, speakerId: value === "none" ? "" : value })}
                    >
                      <SelectTrigger data-testid="select-agenda-speaker">
                        <SelectValue placeholder="No speaker assigned" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No speaker</SelectItem>
                        {eventSpeakers?.map((speaker) => (
                          <SelectItem key={speaker.speakerId} value={speaker.speakerId}>
                            {speaker.name}
                            {speaker.company && ` - ${speaker.company}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-2">
                    <Switch
                      id="agenda-is-break"
                      checked={agendaForm.isBreak}
                      onCheckedChange={(checked) => setAgendaForm({ ...agendaForm, isBreak: checked })}
                      data-testid="switch-agenda-is-break"
                    />
                    <Label htmlFor="agenda-is-break">This is a break (lunch, networking, etc.)</Label>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowAgendaForm(false);
                        setEditingAgendaItem(null);
                        resetAgendaForm();
                      }}
                      data-testid="button-agenda-form-cancel"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleAgendaSubmit}
                      disabled={createAgendaMutation.isPending || updateAgendaMutation.isPending}
                      data-testid="button-agenda-form-submit"
                    >
                      {(createAgendaMutation.isPending || updateAgendaMutation.isPending) ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          {editingAgendaItem ? "Update Item" : "Add Item"}
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-muted-foreground">
                      Agenda Items ({sortedAgendaItems.length})
                    </h4>
                    <Button
                      onClick={() => {
                        resetAgendaForm();
                        setEditingAgendaItem(null);
                        setAgendaForm(prev => ({
                          ...prev,
                          sortOrder: String(sortedAgendaItems.length),
                        }));
                        setShowAgendaForm(true);
                      }}
                      data-testid="button-add-agenda-item"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Agenda Item
                    </Button>
                  </div>

                  {agendaLoading ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map((i) => (
                        <Skeleton key={i} className="h-16 w-full" />
                      ))}
                    </div>
                  ) : sortedAgendaItems.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground bg-muted/30 rounded-lg">
                      <ListOrdered className="h-12 w-12 mx-auto mb-4" />
                      <p data-testid="text-no-agenda-items">No agenda items for this event yet.</p>
                      <p className="text-sm">Click "Add Agenda Item" to create the schedule.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {sortedAgendaItems.map((item) => (
                        <div
                          key={item.id}
                          className={`flex items-start justify-between gap-3 p-3 rounded-lg ${
                            item.isBreak
                              ? "bg-amber-500/10 border border-amber-500/20"
                              : "bg-muted/50"
                          }`}
                          data-testid={`agenda-item-${item.id}`}
                        >
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className="flex flex-col items-center text-xs text-muted-foreground pt-0.5">
                              <span data-testid={`agenda-start-time-${item.id}`}>{item.startTime}</span>
                              <span>-</span>
                              <span data-testid={`agenda-end-time-${item.id}`}>{item.endTime}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                {item.isBreak && (
                                  <Coffee className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                                )}
                                <p className="font-medium truncate" data-testid={`agenda-title-${item.id}`}>
                                  {item.title}
                                </p>
                                {item.isBreak && (
                                  <Badge variant="outline" className="text-amber-600 dark:text-amber-400 border-amber-500/30">
                                    Break
                                  </Badge>
                                )}
                              </div>
                              {item.description && (
                                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                  {item.description}
                                </p>
                              )}
                              {item.speakerName && (
                                <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                                  <Mic className="h-3 w-3" />
                                  {item.speakerName}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openAgendaEditForm(item)}
                              data-testid={`button-edit-agenda-${item.id}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteAgendaMutation.mutate(item.id)}
                              disabled={deleteAgendaMutation.isPending}
                              data-testid={`button-delete-agenda-${item.id}`}
                            >
                              {deleteAgendaMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4 text-muted-foreground" />
                              )}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end pt-4">
                <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                  Done
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Create Event Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Create New Event
            </DialogTitle>
            <DialogDescription>
              Add a new event to the Goal Achievers Summit tour.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="create-name">Event Name (optional)</Label>
                <Input
                  id="create-name"
                  placeholder="Goal Achievers Summit [City] 2026"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  data-testid="input-create-name"
                />
                <p className="text-xs text-muted-foreground">Leave blank to auto-generate from city</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-event-type">Event Type</Label>
                <Select
                  value={createForm.eventType}
                  onValueChange={(value: "regional" | "main" | "online") => {
                    const isOnline = value === "online";
                    setCreateForm({ 
                      ...createForm, 
                      eventType: value,
                      founderPrice: isOnline ? "0" : (createForm.founderPrice === "0" ? "297" : createForm.founderPrice),
                      earlyBirdPrice: isOnline ? "0" : (createForm.earlyBirdPrice === "0" ? "397" : createForm.earlyBirdPrice),
                      standardPrice: isOnline ? "0" : (createForm.standardPrice === "0" ? "497" : createForm.standardPrice),
                    });
                  }}
                >
                  <SelectTrigger id="create-event-type" data-testid="select-event-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="regional">Regional Summit</SelectItem>
                    <SelectItem value="main">Main Event</SelectItem>
                    <SelectItem value="online">Online / Webinar</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="create-city">City *</Label>
                <Input
                  id="create-city"
                  placeholder={createForm.eventType === "online" ? "e.g., ONLINE" : "e.g., Denver"}
                  value={createForm.city}
                  onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                  data-testid="input-create-city"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-state">State *</Label>
                <Input
                  id="create-state"
                  placeholder={createForm.eventType === "online" ? "e.g., WEBINAR" : "e.g., CO"}
                  value={createForm.state}
                  onChange={(e) => setCreateForm({ ...createForm, state: e.target.value })}
                  data-testid="input-create-state"
                />
              </div>
            </div>

            {createForm.eventType === "online" ? (
              <div className="space-y-2">
                <Label htmlFor="create-zoom-link">Zoom Meeting Link *</Label>
                <Input
                  id="create-zoom-link"
                  type="url"
                  placeholder="https://zoom.us/j/..."
                  value={createForm.zoomLink}
                  onChange={(e) => setCreateForm({ ...createForm, zoomLink: e.target.value })}
                  data-testid="input-create-zoom-link"
                />
                <p className="text-xs text-muted-foreground">Registrants will receive this link via email</p>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="create-venue">Venue</Label>
                <Input
                  id="create-venue"
                  placeholder="Enter venue name"
                  value={createForm.venue}
                  onChange={(e) => setCreateForm({ ...createForm, venue: e.target.value })}
                  data-testid="input-create-venue"
                />
              </div>
            )}

            {/* Date & Time Section */}
            <div className="border-t pt-4 space-y-4">
              <h3 className="font-semibold flex items-center gap-2 text-foreground">
                <Clock className="h-4 w-4" />
                Date & Time
              </h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="create-start-date">Start Date *</Label>
                  <Input
                    id="create-start-date"
                    type="date"
                    value={createForm.startDate}
                    onChange={(e) => setCreateForm({ ...createForm, startDate: e.target.value })}
                    data-testid="input-create-start-date"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-end-date">End Date</Label>
                  <Input
                    id="create-end-date"
                    type="date"
                    value={createForm.endDate}
                    onChange={(e) => setCreateForm({ ...createForm, endDate: e.target.value })}
                    data-testid="input-create-end-date"
                  />
                  <p className="text-xs text-muted-foreground">Leave blank if single-day event</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="create-start-time">Start Time</Label>
                  <Input
                    id="create-start-time"
                    type="time"
                    value={createForm.startTime}
                    onChange={(e) => setCreateForm({ ...createForm, startTime: e.target.value })}
                    data-testid="input-create-start-time"
                  />
                  <p className="text-xs text-muted-foreground">e.g., 09:00 AM</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-end-time">End Time</Label>
                  <Input
                    id="create-end-time"
                    type="time"
                    value={createForm.endTime}
                    onChange={(e) => setCreateForm({ ...createForm, endTime: e.target.value })}
                    data-testid="input-create-end-time"
                  />
                  <p className="text-xs text-muted-foreground">e.g., 04:00 PM</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-description">Description</Label>
              <Textarea
                id="create-description"
                placeholder="Event description..."
                value={createForm.description}
                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                rows={3}
                data-testid="input-create-description"
              />
            </div>

            {createForm.eventType === "online" ? (
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <p className="text-sm text-green-700 dark:text-green-400">
                  This is a FREE online event. Registrants will receive the Zoom link via confirmation email.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <h3 className="font-semibold">Pricing</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="create-founder-price">Founder's Rate</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                      <Input
                        id="create-founder-price"
                        type="number"
                        step="0.01"
                        className="pl-7"
                        value={createForm.founderPrice}
                        onChange={(e) => setCreateForm({ ...createForm, founderPrice: e.target.value })}
                        data-testid="input-create-founder-price"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="create-early-bird-price">Early Bird</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                      <Input
                        id="create-early-bird-price"
                        type="number"
                        step="0.01"
                        className="pl-7"
                        value={createForm.earlyBirdPrice}
                        onChange={(e) => setCreateForm({ ...createForm, earlyBirdPrice: e.target.value })}
                        data-testid="input-create-early-bird-price"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="create-standard-price">Standard</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                      <Input
                        id="create-standard-price"
                        type="number"
                        step="0.01"
                        className="pl-7"
                        value={createForm.standardPrice}
                        onChange={(e) => setCreateForm({ ...createForm, standardPrice: e.target.value })}
                        data-testid="input-create-standard-price"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="create-special-price">Special Price</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                      <Input
                        id="create-special-price"
                        type="number"
                        step="0.01"
                        className="pl-7"
                        placeholder="Optional"
                        value={createForm.specialPrice}
                        onChange={(e) => setCreateForm({ ...createForm, specialPrice: e.target.value })}
                        data-testid="input-create-special-price"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {createForm.eventType !== "online" && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="create-hotel-link">Hotel Link</Label>
                  <Input
                    id="create-hotel-link"
                    type="url"
                    placeholder="https://..."
                    value={createForm.hotelLink}
                    onChange={(e) => setCreateForm({ ...createForm, hotelLink: e.target.value })}
                    data-testid="input-create-hotel-link"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-attendance">Expected Attendance</Label>
                  <Input
                    id="create-attendance"
                    type="number"
                    value={createForm.expectedAttendance}
                    onChange={(e) => setCreateForm({ ...createForm, expectedAttendance: e.target.value })}
                    data-testid="input-create-attendance"
                  />
                </div>
              </div>
            )}

            {createForm.eventType === "online" && (
              <div className="space-y-2">
                <Label htmlFor="create-attendance">Expected Attendance</Label>
                <Input
                  id="create-attendance"
                  type="number"
                  value={createForm.expectedAttendance}
                  onChange={(e) => setCreateForm({ ...createForm, expectedAttendance: e.target.value })}
                  data-testid="input-create-attendance-online"
                />
              </div>
            )}

            <div className="flex items-center gap-2">
              <Switch
                id="create-published"
                checked={createForm.isPublished}
                onCheckedChange={(checked) => setCreateForm({ ...createForm, isPublished: checked })}
                data-testid="switch-create-published"
              />
              <Label htmlFor="create-published">Publish immediately</Label>
            </div>
          </div>

          <DialogFooter className="gap-2 mt-6">
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateEvent}
              disabled={createEventMutation.isPending}
              data-testid="button-submit-create-event"
            >
              {createEventMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Create Event
                </>
              )}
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
                  {formatDateUTC(event.startDate, "short")}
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
              {event.isPublished && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(`/events/${event.slug}`, '_blank');
                  }}
                  data-testid={`button-view-public-${event.id}`}
                >
                  <ExternalLink className="h-4 w-4 mr-1" />
                  View Public Page
                </Button>
              )}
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
