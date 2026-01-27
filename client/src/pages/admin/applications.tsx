import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card } from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Search, 
  Loader2, 
  User, 
  Mail, 
  Phone, 
  Building, 
  Globe, 
  MapPin,
  Check,
  X,
  ChevronRight,
  ExternalLink,
  Calendar,
  Download,
  UserSearch,
  ArrowRight,
  Trash2,
  Mic,
  Store,
  Handshake
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { events2026 } from "@/lib/constants";

interface EventAssignment {
  id: string;
  applicationId: string;
  eventId: string;
  status: "pending" | "approved" | "denied";
  reviewerId: string | null;
  reviewNotes: string | null;
  decidedAt: string | null;
  event?: {
    id: string;
    name: string;
    city: string;
    state: string;
    eventType: string;
  };
}

interface Application {
  id: string;
  applicationType: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  company: string | null;
  title: string | null;
  bio: string | null;
  website: string | null;
  socialLinks: string | null;
  message: string | null;
  selectedEvents: string | null;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  eventAssignments?: EventAssignment[];
}

const typeColors: Record<string, string> = {
  speaker: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  exhibitor: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  vendor: "bg-orange-500/10 text-orange-600 border-orange-500/20",
  partner: "bg-green-500/10 text-green-600 border-green-500/20",
  potential_lead: "bg-amber-500/10 text-amber-600 border-amber-500/20",
};

interface PotentialLead {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  company: string | null;
  title: string | null;
  createdAt: string;
}

const statusColors: Record<string, string> = {
  pending: "bg-amber-500",
  approved: "bg-green-500",
  rejected: "bg-red-500",
  denied: "bg-red-500",
};

export default function AdminApplicationsPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [reviewNotes, setReviewNotes] = useState("");

  const { data: applications, isLoading } = useQuery<Application[]>({
    queryKey: ['/api/admin/applications-with-events'],
  });

  const { data: allEvents } = useQuery<any[]>({
    queryKey: ['/api/admin/events'],
  });

  // Potential leads query
  const { data: potentialLeads } = useQuery<PotentialLead[]>({
    queryKey: ['/api/admin/potential-leads'],
  });

  // Convert potential lead to a role
  const convertLeadMutation = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: string }) => {
      return apiRequest("PATCH", `/api/admin/potential-leads/${id}/role`, { role });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/potential-leads'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/speakers-with-details'] });
      toast({ 
        title: "Lead converted", 
        description: `Potential lead converted to ${variables.role}. Welcome email sent.` 
      });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to convert potential lead.", variant: "destructive" });
    }
  });

  // Delete potential lead
  const deleteLeadMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/admin/potential-leads/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/potential-leads'] });
      toast({ title: "Lead deleted", description: "Potential lead has been removed." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete potential lead.", variant: "destructive" });
    }
  });

  const approveMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: string; status: string; notes?: string }) => {
      return apiRequest("PATCH", `/api/admin/applications/${id}`, { status, notes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/applications-with-events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/applications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      toast({ title: "Application updated", description: "The application status has been changed." });
      setShowDetailDialog(false);
      setSelectedApplication(null);
      setReviewNotes("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update application status.", variant: "destructive" });
    }
  });

  const eventDecisionMutation = useMutation({
    mutationFn: async ({ applicationId, assignmentId, status, notes }: { 
      applicationId: string; 
      assignmentId: string; 
      status: string; 
      notes?: string 
    }) => {
      return apiRequest("PATCH", `/api/admin/applications/${applicationId}/events/${assignmentId}`, { status, notes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/applications-with-events'] });
      toast({ title: "Event decision updated", description: "The event assignment status has been changed." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update event decision.", variant: "destructive" });
    }
  });

  const createAssignmentsMutation = useMutation({
    mutationFn: async (applicationId: string) => {
      return apiRequest("POST", `/api/admin/applications/${applicationId}/create-event-assignments`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/applications-with-events'] });
      toast({ title: "Event assignments created", description: "Event assignments have been created for review." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create event assignments.", variant: "destructive" });
    }
  });

  const filteredApplications = applications?.filter(app => {
    const matchesSearch = 
      app.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (app.company?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
    
    const matchesType = typeFilter === "all" || app.applicationType === typeFilter;
    const matchesStatus = statusFilter === "all" || app.status === statusFilter;
    
    return matchesSearch && matchesType && matchesStatus;
  }) || [];

  const groupedByStatus = {
    pending: filteredApplications.filter(a => a.status === "pending"),
    approved: filteredApplications.filter(a => a.status === "approved"),
    rejected: filteredApplications.filter(a => a.status === "rejected"),
  };

  const handleViewDetails = (app: Application) => {
    setSelectedApplication(app);
    setShowDetailDialog(true);
    setReviewNotes("");
  };

  const handleQuickApprove = (app: Application, e: React.MouseEvent) => {
    e.stopPropagation();
    approveMutation.mutate({ id: app.id, status: "approved" });
  };

  const handleQuickReject = (app: Application, e: React.MouseEvent) => {
    e.stopPropagation();
    approveMutation.mutate({ id: app.id, status: "rejected" });
  };

  const getSelectedEventsDisplay = (app: Application) => {
    const selectedEventIds = app.selectedEvents?.split(',').filter(Boolean) || [];
    return events2026.filter(e => selectedEventIds.includes(e.slug || e.id));
  };

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="space-y-4">
              <Skeleton className="h-6 w-32" />
              {[1, 2].map(j => (
                <Card key={j} className="p-4">
                  <Skeleton className="h-20 w-full" />
                </Card>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const handleDownloadCSV = () => {
    const url = typeFilter === 'all' 
      ? '/api/admin/export/applications' 
      : `/api/admin/export/applications?type=${typeFilter}`;
    window.open(url, '_blank');
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold font-display">Applications Management</h1>
          <p className="text-muted-foreground">
            Review and manage speaker, exhibitor, vendor, and partner applications.
          </p>
        </div>
        <Button onClick={handleDownloadCSV} variant="outline" data-testid="button-download-applications-csv">
          <Download className="h-4 w-4 mr-2" />
          Export {typeFilter === 'all' ? 'All' : typeFilter.charAt(0).toUpperCase() + typeFilter.slice(1) + 's'} CSV
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or company..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="input-search-applications"
          />
        </div>
        
        <Tabs value={typeFilter} onValueChange={setTypeFilter}>
          <TabsList>
            <TabsTrigger value="all" data-testid="tab-filter-all">All</TabsTrigger>
            <TabsTrigger value="speaker" data-testid="tab-filter-speaker">Speakers</TabsTrigger>
            <TabsTrigger value="exhibitor" data-testid="tab-filter-exhibitor">Exhibitors</TabsTrigger>
            <TabsTrigger value="vendor" data-testid="tab-filter-vendor">Vendors</TabsTrigger>
            <TabsTrigger value="partner" data-testid="tab-filter-partner">Partners</TabsTrigger>
            <TabsTrigger value="potential_lead" data-testid="tab-filter-leads" className="text-amber-600">
              <UserSearch className="h-4 w-4 mr-1" />
              Leads ({potentialLeads?.length || 0})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {typeFilter !== "potential_lead" && (
          <Tabs value={statusFilter} onValueChange={setStatusFilter}>
            <TabsList>
              <TabsTrigger value="all">All Status</TabsTrigger>
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="approved">Approved</TabsTrigger>
              <TabsTrigger value="rejected">Rejected</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
      </div>

      {/* Potential Leads Section */}
      {typeFilter === "potential_lead" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-amber-500" />
            <h2 className="font-semibold">Potential Leads</h2>
            <Badge variant="secondary" className="ml-2">
              {potentialLeads?.length || 0}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Track prospective speakers, exhibitors, vendors, and partners. Convert them to portal users when ready.
          </p>
          
          {(!potentialLeads || potentialLeads.length === 0) ? (
            <Card className="p-8 text-center text-muted-foreground border-dashed">
              <UserSearch className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No potential leads yet.</p>
              <p className="text-sm mt-1">Add leads from the Users page.</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {potentialLeads
                .filter(lead => 
                  lead.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  lead.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  lead.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  (lead.company?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false)
                )
                .map(lead => (
                <Card key={lead.id} className="p-4" data-testid={`card-lead-${lead.id}`}>
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium">{lead.firstName} {lead.lastName}</p>
                        <p className="text-sm text-muted-foreground">{lead.email}</p>
                      </div>
                      <Badge className={`${typeColors.potential_lead} border`}>
                        <UserSearch className="h-3 w-3 mr-1" />
                        Lead
                      </Badge>
                    </div>
                    
                    {lead.company && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Building className="h-3 w-3" />
                        <span>{lead.company}</span>
                        {lead.title && <span className="text-xs">({lead.title})</span>}
                      </div>
                    )}
                    
                    {lead.phone && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        <span>{lead.phone}</span>
                      </div>
                    )}
                    
                    <div className="flex flex-wrap gap-2 pt-2 border-t">
                      <Button 
                        size="sm" 
                        variant="outline"
                        className="flex-1"
                        onClick={() => convertLeadMutation.mutate({ id: lead.id, role: "speaker" })}
                        disabled={convertLeadMutation.isPending}
                        data-testid={`button-convert-speaker-${lead.id}`}
                      >
                        <Mic className="h-3 w-3 mr-1" />
                        Speaker
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        className="flex-1"
                        onClick={() => convertLeadMutation.mutate({ id: lead.id, role: "exhibitor" })}
                        disabled={convertLeadMutation.isPending}
                        data-testid={`button-convert-exhibitor-${lead.id}`}
                      >
                        <Building className="h-3 w-3 mr-1" />
                        Exhibitor
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        className="flex-1"
                        onClick={() => convertLeadMutation.mutate({ id: lead.id, role: "vendor" })}
                        disabled={convertLeadMutation.isPending}
                        data-testid={`button-convert-vendor-${lead.id}`}
                      >
                        <Store className="h-3 w-3 mr-1" />
                        Vendor
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        className="flex-1"
                        onClick={() => convertLeadMutation.mutate({ id: lead.id, role: "partner" })}
                        disabled={convertLeadMutation.isPending}
                        data-testid={`button-convert-partner-${lead.id}`}
                      >
                        <Handshake className="h-3 w-3 mr-1" />
                        Partner
                      </Button>
                    </div>
                    <Button 
                      size="sm" 
                      variant="destructive"
                      className="w-full"
                      onClick={() => {
                        if (confirm(`Delete ${lead.firstName} ${lead.lastName} from potential leads?`)) {
                          deleteLeadMutation.mutate(lead.id);
                        }
                      }}
                      disabled={deleteLeadMutation.isPending}
                      data-testid={`button-delete-lead-${lead.id}`}
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      Delete Lead
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Applications Section - only show when not viewing potential leads */}
      {typeFilter !== "potential_lead" && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {(["pending", "approved", "rejected"] as const).map(status => (
          <div key={status} className="space-y-4">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${statusColors[status]}`} />
              <h2 className="font-semibold capitalize">{status}</h2>
              <Badge variant="secondary" className="ml-auto">
                {groupedByStatus[status].length}
              </Badge>
            </div>
            
            <div className="space-y-3 min-h-[200px]">
              {groupedByStatus[status].length === 0 ? (
                <Card className="p-6 text-center text-muted-foreground border-dashed">
                  No {status} applications
                </Card>
              ) : (
                groupedByStatus[status].map(app => (
                  <Card 
                    key={app.id} 
                    className="p-4 hover-elevate cursor-pointer"
                    onClick={() => handleViewDetails(app)}
                    data-testid={`card-application-${app.id}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium">{app.firstName} {app.lastName}</p>
                          <p className="text-sm text-muted-foreground">{app.email}</p>
                        </div>
                        <Badge className={`${typeColors[app.applicationType]} border`}>
                          {app.applicationType}
                        </Badge>
                      </div>
                      
                      {app.company && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Building className="h-3 w-3" />
                          <span>{app.company}</span>
                        </div>
                      )}
                      
                      <div className="flex flex-wrap gap-1">
                        {getSelectedEventsDisplay(app).slice(0, 3).map(event => (
                          <Badge key={event.id} variant="outline" className="text-xs">
                            {event.city}
                          </Badge>
                        ))}
                        {getSelectedEventsDisplay(app).length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{getSelectedEventsDisplay(app).length - 3} more
                          </Badge>
                        )}
                      </div>
                      
                      {status === "pending" && (
                        <div className="flex gap-2 pt-2">
                          <Button 
                            size="sm" 
                            className="flex-1 bg-green-600 hover:bg-green-700"
                            onClick={(e) => handleQuickApprove(app, e)}
                            disabled={approveMutation.isPending}
                            data-testid={`button-quick-approve-${app.id}`}
                          >
                            <Check className="h-3 w-3 mr-1" />
                            Approve
                          </Button>
                          <Button 
                            size="sm" 
                            variant="destructive"
                            className="flex-1"
                            onClick={(e) => handleQuickReject(app, e)}
                            disabled={approveMutation.isPending}
                            data-testid={`button-quick-reject-${app.id}`}
                          >
                            <X className="h-3 w-3 mr-1" />
                            Reject
                          </Button>
                        </div>
                      )}
                      
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="w-full text-xs"
                        data-testid={`button-view-details-${app.id}`}
                      >
                        View Details
                        <ChevronRight className="h-3 w-3 ml-1" />
                      </Button>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
      )}

      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedApplication && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <span>{selectedApplication.firstName} {selectedApplication.lastName}</span>
                  <Badge className={`${typeColors[selectedApplication.applicationType]} border`}>
                    {selectedApplication.applicationType}
                  </Badge>
                  <Badge className={`${
                    selectedApplication.status === "pending" ? "bg-amber-500/10 text-amber-600" :
                    selectedApplication.status === "approved" ? "bg-green-500/10 text-green-600" :
                    "bg-red-500/10 text-red-600"
                  }`}>
                    {selectedApplication.status}
                  </Badge>
                </DialogTitle>
                <DialogDescription>
                  Application submitted {new Date(selectedApplication.createdAt).toLocaleDateString()}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedApplication.email}</span>
                  </div>
                  {selectedApplication.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedApplication.phone}</span>
                    </div>
                  )}
                  {selectedApplication.company && (
                    <div className="flex items-center gap-2 text-sm">
                      <Building className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedApplication.company}</span>
                      {selectedApplication.title && <span className="text-muted-foreground">- {selectedApplication.title}</span>}
                    </div>
                  )}
                  {selectedApplication.website && (
                    <div className="flex items-center gap-2 text-sm">
                      <Globe className="h-4 w-4 text-muted-foreground" />
                      <a href={selectedApplication.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                        Website <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>

                {selectedApplication.bio && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Bio</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedApplication.bio}</p>
                  </div>
                )}

                {selectedApplication.socialLinks && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Social Links</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedApplication.socialLinks}</p>
                  </div>
                )}

                {selectedApplication.message && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Additional Message</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedApplication.message}</p>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-sm flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Requested Events
                    </h4>
                    {(!selectedApplication.eventAssignments || selectedApplication.eventAssignments.length === 0) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => createAssignmentsMutation.mutate(selectedApplication.id)}
                        disabled={createAssignmentsMutation.isPending}
                      >
                        {createAssignmentsMutation.isPending ? (
                          <Loader2 className="h-3 w-3 animate-spin mr-1" />
                        ) : null}
                        Create Event Assignments
                      </Button>
                    )}
                  </div>
                  
                  {selectedApplication.eventAssignments && selectedApplication.eventAssignments.length > 0 ? (
                    <div className="space-y-2">
                      {selectedApplication.eventAssignments.map(assignment => (
                        <div 
                          key={assignment.id} 
                          className="flex items-center justify-between p-3 rounded-lg border bg-muted/30"
                        >
                          <div className="flex items-center gap-3">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="text-sm font-medium">
                                {assignment.event?.city}, {assignment.event?.state}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {assignment.event?.eventType === 'main' ? '25 tickets' : '15 tickets'}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            {assignment.status === 'pending' ? (
                              <>
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700 h-7"
                                  onClick={() => eventDecisionMutation.mutate({
                                    applicationId: selectedApplication.id,
                                    assignmentId: assignment.id,
                                    status: 'approved'
                                  })}
                                  disabled={eventDecisionMutation.isPending}
                                  data-testid={`button-approve-event-${assignment.id}`}
                                >
                                  <Check className="h-3 w-3" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  className="h-7"
                                  onClick={() => eventDecisionMutation.mutate({
                                    applicationId: selectedApplication.id,
                                    assignmentId: assignment.id,
                                    status: 'denied'
                                  })}
                                  disabled={eventDecisionMutation.isPending}
                                  data-testid={`button-deny-event-${assignment.id}`}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </>
                            ) : (
                              <Badge className={`${
                                assignment.status === 'approved' ? 'bg-green-500/10 text-green-600' : 'bg-red-500/10 text-red-600'
                              }`}>
                                {assignment.status}
                              </Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {getSelectedEventsDisplay(selectedApplication).map(event => (
                        <Badge key={event.id} variant="outline" className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {event.city}, {event.state}
                          <span className="text-muted-foreground ml-1">
                            ({event.type === 'main' ? '25 tickets' : '15 tickets'})
                          </span>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {selectedApplication.status === "pending" && (
                  <div className="space-y-3 pt-4 border-t">
                    <Textarea
                      placeholder="Add review notes (optional)..."
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      className="min-h-[80px]"
                      data-testid="textarea-review-notes"
                    />
                  </div>
                )}
              </div>

              {selectedApplication.status === "pending" && (
                <DialogFooter className="gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowDetailDialog(false)}
                    data-testid="button-cancel-review"
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => approveMutation.mutate({ 
                      id: selectedApplication.id, 
                      status: "rejected",
                      notes: reviewNotes 
                    })}
                    disabled={approveMutation.isPending}
                    data-testid="button-reject-application"
                  >
                    {approveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                    Reject Application
                  </Button>
                  <Button
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => approveMutation.mutate({ 
                      id: selectedApplication.id, 
                      status: "approved",
                      notes: reviewNotes 
                    })}
                    disabled={approveMutation.isPending}
                    data-testid="button-approve-application"
                  >
                    {approveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                    Approve Application
                  </Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
