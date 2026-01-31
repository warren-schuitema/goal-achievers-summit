import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Calendar, MapPin, CheckCircle2, XCircle, Clock, FileText, Building, LogIn, Home, LogOut } from "lucide-react";
import { format } from "date-fns";
import { Link, Redirect, useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface UserProfile {
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    role: string;
  };
}

interface EventDecision {
  eventId: string;
  eventName: string;
  city: string;
  state: string;
  eventType: string;
  eventDate: string | null;
  status: string;
  reviewNotes: string | null;
  decidedAt: string | null;
}

interface Application {
  id: string;
  applicationType: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string | null;
  status: string;
  createdAt: string;
  eventDecisions: EventDecision[];
  summary: {
    total: number;
    approved: number;
    denied: number;
    pending: number;
  };
}

const typeLabels: Record<string, string> = {
  speaker: "Speaker",
  exhibitor: "Exhibitor",
  vendor: "Vendor",
  partner: "Partner",
  sponsor: "Sponsor",
};

function StatusBadge({ status }: { status: string }) {
  if (status === 'approved') {
    return (
      <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
        <CheckCircle2 className="w-3 h-3 mr-1" />
        Approved
      </Badge>
    );
  }
  if (status === 'denied') {
    return (
      <Badge className="bg-red-500/10 text-red-600 border-red-500/20">
        <XCircle className="w-3 h-3 mr-1" />
        Denied
      </Badge>
    );
  }
  return (
    <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20">
      <Clock className="w-3 h-3 mr-1" />
      Pending Review
    </Badge>
  );
}

function ApplicationStatusCard({ application }: { application: Application }) {
  const { summary, eventDecisions } = application;
  
  return (
    <Card className="overflow-hidden">
      <div className="p-6 border-b border-border/50">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline" className="text-xs">
                {typeLabels[application.applicationType] || application.applicationType}
              </Badge>
              <StatusBadge status={application.status} />
            </div>
            <h3 className="text-lg font-semibold">
              {application.firstName} {application.lastName}
            </h3>
            {application.company && (
              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                <Building className="w-3 h-3" />
                {application.company}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-2">
              Applied on {format(new Date(application.createdAt), 'MMMM d, yyyy')}
            </p>
          </div>
          
          <div className="flex gap-3 text-center">
            <div className="px-3">
              <p className="text-2xl font-bold text-emerald-600">{summary.approved}</p>
              <p className="text-xs text-muted-foreground">Approved</p>
            </div>
            <div className="px-3 border-l border-r border-border">
              <p className="text-2xl font-bold text-amber-600">{summary.pending}</p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
            <div className="px-3">
              <p className="text-2xl font-bold text-red-600">{summary.denied}</p>
              <p className="text-xs text-muted-foreground">Denied</p>
            </div>
          </div>
        </div>
      </div>
      
      <div className="p-6">
        <h4 className="font-medium mb-4 flex items-center gap-2">
          <FileText className="w-4 h-4" />
          Event Decisions
        </h4>
        
        {eventDecisions.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">
            No event decisions yet. Your application is being reviewed.
          </p>
        ) : (
          <div className="space-y-3">
            {eventDecisions.map((decision) => (
              <div 
                key={decision.eventId}
                className="flex flex-wrap items-center justify-between gap-3 p-4 bg-muted/30 rounded-lg"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{decision.eventName}</p>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mt-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {decision.city}, {decision.state}
                    </span>
                    {decision.eventDate && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {format(new Date(decision.eventDate), 'MMM d, yyyy')}
                      </span>
                    )}
                    <Badge variant="secondary" className="text-xs">
                      {decision.eventType === 'main' ? 'Main Event' : 'Regional'}
                    </Badge>
                  </div>
                  {decision.reviewNotes && (
                    <p className="text-sm text-muted-foreground mt-2 italic">
                      Note: {decision.reviewNotes}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={decision.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

export default function MyApplicationsPage() {
  const [, setLocation] = useLocation();
  const { data: profile, isLoading: profileLoading } = useQuery<UserProfile>({
    queryKey: ['/api/auth/me'],
  });
  
  const { data: applications, isLoading: applicationsLoading, error } = useQuery<Application[]>({
    queryKey: ['/api/my-applications'],
    enabled: !!profile?.user,
  });
  
  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/auth/logout");
    },
    onSuccess: () => {
      setLocation("/");
    },
  });
  
  const isLoading = profileLoading || applicationsLoading;

  // Redirect to login if not authenticated
  if (!profileLoading && !profile?.user) {
    return <Redirect to="/login" />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-gold-dark" data-testid="loading-spinner" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <Card className="p-8 text-center">
            <p className="text-muted-foreground">Unable to load your applications. Please try again later.</p>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 text-foreground hover:text-gold-dark transition-colors">
            <Home className="h-5 w-5" />
            <span className="font-medium">Return to Home</span>
          </Link>
          <div className="flex items-center gap-2">
            {profile?.user && (
              <span className="text-sm text-muted-foreground hidden sm:inline">
                {profile.user.firstName} {profile.user.lastName}
              </span>
            )}
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              data-testid="button-logout"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>
      
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold font-display" data-testid="page-title">
            My Applications
          </h1>
          <p className="text-muted-foreground mt-2">
            Track the status of your applications and see which events you've been approved for.
          </p>
        </div>

        {!applications || applications.length === 0 ? (
          <Card className="p-8 text-center">
            <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-semibold mb-2">No Applications Found</h3>
            <p className="text-muted-foreground">
              You haven't submitted any applications yet. Visit our application pages to apply as a speaker, exhibitor, vendor, or partner.
            </p>
          </Card>
        ) : (
          <div className="space-y-6">
            {applications.map((application) => (
              <ApplicationStatusCard key={application.id} application={application} />
            ))}
          </div>
        )}
        
        <div className="mt-8 p-4 bg-muted/30 rounded-lg">
          <h4 className="font-medium mb-2">Understanding Your Status</h4>
          <div className="grid gap-3 text-sm">
            <div className="flex items-start gap-2">
              <StatusBadge status="pending" />
              <span className="text-muted-foreground">Your application for this event is still under review by our team.</span>
            </div>
            <div className="flex items-start gap-2">
              <StatusBadge status="approved" />
              <span className="text-muted-foreground">Congratulations! You've been approved for this event. Check your email for next steps.</span>
            </div>
            <div className="flex items-start gap-2">
              <StatusBadge status="denied" />
              <span className="text-muted-foreground">Unfortunately, your application for this event was not selected this time.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
