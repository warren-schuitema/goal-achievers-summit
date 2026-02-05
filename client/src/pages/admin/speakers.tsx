import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Search, 
  Mic,
  Eye,
  EyeOff,
  Ticket,
  Calendar,
  Code,
  User,
  Download,
  Star
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";

interface SpeakerWithDetails {
  id: string;
  userId: string;
  speakerCode: string;
  presentationTitle: string | null;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
  user?: {
    firstName: string;
    lastName: string;
    email: string;
    company: string | null;
  };
  totalAllocations?: number;
  usedAllocations?: number;
  totalAttributions?: number;
  eventCount?: number;
}

interface EventData {
  id: string;
  name: string;
  city: string;
  state: string;
}

export default function AdminSpeakersPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [eventFilter, setEventFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: speakers, isLoading: speakersLoading } = useQuery<SpeakerWithDetails[]>({
    queryKey: ['/api/admin/speakers-with-details'],
  });

  const { data: events } = useQuery<EventData[]>({
    queryKey: ['/api/admin/events'],
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await apiRequest('PATCH', `/api/admin/speakers/${id}`, { isActive });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/speakers-with-details'] });
      queryClient.invalidateQueries({ queryKey: ['/api/speakers'] });
      toast({
        title: "Speaker Updated",
        description: "Speaker visibility has been updated.",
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

  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ id, isFeatured }: { id: string; isFeatured: boolean }) => {
      const res = await apiRequest('PATCH', `/api/admin/speakers/${id}`, { isFeatured });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/speakers-with-details'] });
      queryClient.invalidateQueries({ queryKey: ['/api/speakers'] });
      queryClient.invalidateQueries({ queryKey: ['/api/public/featured-speakers'] });
      toast({
        title: "Speaker Updated",
        description: "Speaker featured status has been updated.",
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

  const filteredSpeakers = speakers?.filter(speaker => {
    const fullName = `${speaker.user?.firstName || ''} ${speaker.user?.lastName || ''}`.toLowerCase();
    const matchesSearch = 
      fullName.includes(searchTerm.toLowerCase()) ||
      speaker.speakerCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (speaker.user?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
    
    const matchesStatus = statusFilter === "all" || 
      (statusFilter === "active" && speaker.isActive) ||
      (statusFilter === "inactive" && !speaker.isActive);
    
    return matchesSearch && matchesStatus;
  }) || [];

  const activeSpeakers = speakers?.filter(s => s.isActive).length || 0;
  const inactiveSpeakers = speakers?.filter(s => !s.isActive).length || 0;

  if (speakersLoading) {
    return (
      <div className="p-6 md:p-8 space-y-8">
        <div className="space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-5 w-96" />
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  const handleDownloadCSV = () => {
    window.open('/api/admin/export/speakers', '_blank');
  };

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold font-display">Speaker Management</h1>
          <p className="text-muted-foreground">
            Manage speakers, their visibility on the public website, and track allocations.
          </p>
        </div>
        <Button onClick={handleDownloadCSV} variant="outline" data-testid="button-download-speakers-csv">
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Mic className="h-4 w-4" />
            Total Speakers
          </div>
          <p className="text-2xl font-bold">{speakers?.length || 0}</p>
        </Card>
        <Card 
          className={`p-4 cursor-pointer hover-elevate ${statusFilter === 'active' ? 'ring-2 ring-primary' : ''}`}
          onClick={() => setStatusFilter(statusFilter === 'active' ? 'all' : 'active')}
          data-testid="filter-active-speakers"
        >
          <div className="flex items-center gap-2 text-sm text-green-600 mb-1">
            <Eye className="h-4 w-4" />
            Active (Public)
          </div>
          <p className="text-2xl font-bold">{activeSpeakers}</p>
        </Card>
        <Card 
          className={`p-4 cursor-pointer hover-elevate ${statusFilter === 'inactive' ? 'ring-2 ring-primary' : ''}`}
          onClick={() => setStatusFilter(statusFilter === 'inactive' ? 'all' : 'inactive')}
          data-testid="filter-inactive-speakers"
        >
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <EyeOff className="h-4 w-4" />
            Inactive (Hidden)
          </div>
          <p className="text-2xl font-bold">{inactiveSpeakers}</p>
        </Card>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search speakers or codes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="input-search-speakers"
          />
        </div>
        <Select value={eventFilter} onValueChange={setEventFilter}>
          <SelectTrigger className="w-[200px]" data-testid="select-event-filter">
            <SelectValue placeholder="Filter by event" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Events</SelectItem>
            {events?.map(event => (
              <SelectItem key={event.id} value={event.id}>
                {event.city}, {event.state}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Speaker</TableHead>
              <TableHead>Speaker Code</TableHead>
              <TableHead>Events</TableHead>
              <TableHead>Allocations</TableHead>
              <TableHead>Attributions</TableHead>
              <TableHead>Public</TableHead>
              <TableHead>Featured</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredSpeakers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  <Mic className="h-12 w-12 mx-auto mb-4" />
                  No speakers found matching your criteria.
                </TableCell>
              </TableRow>
            ) : (
              filteredSpeakers.map((speaker) => (
                <TableRow key={speaker.id} data-testid={`speaker-row-${speaker.id}`}>
                  <TableCell>
                    <Link href={`/admin/speakers/${speaker.id}`} className="hover:underline">
                      <div className="font-medium text-gold-dark dark:text-gold">
                        {speaker.user?.firstName} {speaker.user?.lastName}
                      </div>
                    </Link>
                    <div className="text-sm text-muted-foreground">
                      {speaker.user?.email}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono">
                      <Code className="h-3 w-3 mr-1" />
                      {speaker.speakerCode}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      <Calendar className="h-3 w-3 mr-1" />
                      {speaker.eventCount || 0}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Ticket className="h-4 w-4 text-muted-foreground" />
                      {speaker.usedAllocations || 0} / {speaker.totalAllocations || 0}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {speaker.totalAttributions || 0} tickets
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={speaker.isActive}
                        onCheckedChange={(checked) => 
                          toggleActiveMutation.mutate({ id: speaker.id, isActive: checked })
                        }
                        disabled={toggleActiveMutation.isPending}
                        data-testid={`switch-speaker-active-${speaker.id}`}
                      />
                      <span className="text-sm text-muted-foreground">
                        {speaker.isActive ? "Visible" : "Hidden"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={speaker.isFeatured}
                        onCheckedChange={(checked) => 
                          toggleFeaturedMutation.mutate({ id: speaker.id, isFeatured: checked })
                        }
                        disabled={toggleFeaturedMutation.isPending}
                        data-testid={`switch-speaker-featured-${speaker.id}`}
                      />
                      <Star className={`h-4 w-4 ${speaker.isFeatured ? 'text-gold fill-gold' : 'text-muted-foreground'}`} />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
