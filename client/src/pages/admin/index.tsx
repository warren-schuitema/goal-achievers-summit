import { useState } from "react";
import { Link, useParams, Redirect } from "wouter";
import { ArrowRight, Users, Calendar, DollarSign, Ticket, FileText, TrendingUp, Mic, Building, Loader2, KeyRound, Send, Settings } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PortalLayout } from "@/components/layout/portal-layout";
import { StatCard } from "@/components/ui/stat-card";
import { adminLinks } from "@/lib/constants";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import AdminApplicationsPage from "./applications";
import AdminEventsPage from "./events";
import AdminUsersPage from "./users";
import AdminSpeakersPage from "./speakers";
import AdminPartnersPage from "./partners";
import AdminTicketsPage from "./tickets";
import AdminAssetsPage from "./assets";
import AdminReportsPage from "./reports";

interface AdminStats {
  totalEvents: number;
  totalSpeakers: number;
  totalApplications: number;
  pendingApplications: number;
  totalPurchases: number;
  totalRevenue: number;
}

interface UserProfile {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  };
}

export default function AdminDashboard() {
  const params = useParams<{ page?: string }>();
  const page = params.page || "";
  
  const { data: profile, isLoading: profileLoading } = useQuery<UserProfile>({
    queryKey: ['/api/auth/me'],
  });

  const { data: stats, isLoading: statsLoading } = useQuery<AdminStats>({
    queryKey: ['/api/admin/stats'],
    enabled: !!profile?.user && profile.user.role === 'admin',
  });

  const { data: applications, isLoading: applicationsLoading } = useQuery<any[]>({
    queryKey: ['/api/admin/applications'],
    enabled: !!profile?.user && profile.user.role === 'admin',
  });

  const isLoading = profileLoading || statsLoading;

  const user = profile?.user ? {
    name: `${profile.user.firstName} ${profile.user.lastName}`,
    email: profile.user.email,
    role: "Administrator",
  } : {
    name: "Loading...",
    email: "",
    role: "Administrator",
  };
  
  // Check for authentication and admin role
  if (!profileLoading && !profile?.user) {
    return <Redirect to="/login" />;
  }
  
  if (!profileLoading && profile?.user && profile.user.role !== 'admin') {
    return <Redirect to="/" />;
  }
  
  // Route to different pages based on the page parameter
  if (page === "applications") {
    return (
      <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
        <AdminApplicationsPage />
      </PortalLayout>
    );
  }
  
  if (page === "events") {
    return (
      <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
        <AdminEventsPage />
      </PortalLayout>
    );
  }
  
  if (page === "users") {
    return (
      <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
        <AdminUsersPage />
      </PortalLayout>
    );
  }
  
  if (page === "speakers") {
    return (
      <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
        <AdminSpeakersPage />
      </PortalLayout>
    );
  }
  
  if (page === "partners") {
    return (
      <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
        <AdminPartnersPage />
      </PortalLayout>
    );
  }
  
  if (page === "tickets") {
    return (
      <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
        <AdminTicketsPage />
      </PortalLayout>
    );
  }
  
  if (page === "assets") {
    return (
      <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
        <AdminAssetsPage />
      </PortalLayout>
    );
  }
  
  if (page === "reports") {
    return (
      <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
        <AdminReportsPage />
      </PortalLayout>
    );
  }
  
  if (page === "settings") {
    return (
      <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
        <AdminSettingsPage />
      </PortalLayout>
    );
  }

  const currentStats = stats || {
    totalRevenue: 0,
    totalPurchases: 0,
    totalSpeakers: 0,
    pendingApplications: 0,
    totalEvents: 0,
    totalApplications: 0,
  };

  const recentApplications = applications?.slice(0, 5) || [];

  if (isLoading) {
    return (
      <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
        <div className="p-6 md:p-8 space-y-8">
          <div className="space-y-2">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-5 w-96" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="p-6">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-16 mb-1" />
                <Skeleton className="h-3 w-32" />
              </Card>
            ))}
          </div>
        </div>
      </PortalLayout>
    );
  }

  return (
    <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
      <div className="p-6 md:p-8 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold font-display">Admin Dashboard</h1>
          <p className="text-muted-foreground">
            Overview of Goal Achievers Summit operations and performance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          <StatCard
            title="Total Revenue"
            value={`$${currentStats.totalRevenue.toLocaleString()}`}
            subtitle="All events combined"
            icon={DollarSign}
          />
          <StatCard
            title="Total Registrations"
            value={currentStats.totalPurchases}
            subtitle="Across all 2026 events"
            icon={Ticket}
          />
          <StatCard
            title="Active Speakers"
            value={currentStats.totalSpeakers}
            subtitle="Confirmed for 2026"
            icon={Mic}
          />
          <StatCard
            title="Pending Applications"
            value={currentStats.pendingApplications}
            subtitle="Awaiting review"
            icon={FileText}
          />
          <StatCard
            title="Total Events"
            value={currentStats.totalEvents}
            subtitle="In the 2026 tour"
            icon={Calendar}
          />
          <StatCard
            title="Total Applications"
            value={currentStats.totalApplications}
            subtitle="All time"
            icon={Building}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Recent Applications</h2>
              <Link href="/admin/applications">
                <Button variant="ghost" size="sm" className="gap-2">
                  View All
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
            <div className="space-y-4">
              {applicationsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : recentApplications.length > 0 ? (
                recentApplications.map((app: any) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${
                        app.status === "pending" ? "bg-amber-500" :
                        app.status === "approved" ? "bg-green-500" :
                        "bg-red-500"
                      }`} />
                      <div>
                        <p className="text-sm font-medium">{app.firstName} {app.lastName}</p>
                        <p className="text-xs text-muted-foreground">{app.applicationType} application</p>
                      </div>
                    </div>
                    <Badge variant={app.status === "pending" ? "secondary" : app.status === "approved" ? "default" : "destructive"}>
                      {app.status}
                    </Badge>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No applications yet.
                </div>
              )}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Quick Stats</h2>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <span className="text-sm">Pending Speaker Applications</span>
                <Badge variant="secondary">
                  {applications?.filter((a: any) => a.status === 'pending' && a.applicationType === 'speaker').length || 0}
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <span className="text-sm">Pending Exhibitor Applications</span>
                <Badge variant="secondary">
                  {applications?.filter((a: any) => a.status === 'pending' && a.applicationType === 'exhibitor').length || 0}
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <span className="text-sm">Pending Partner Applications</span>
                <Badge variant="secondary">
                  {applications?.filter((a: any) => a.status === 'pending' && a.applicationType === 'partner').length || 0}
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <span className="text-sm">Approved Speakers</span>
                <Badge className="bg-green-500/10 text-green-600">
                  {applications?.filter((a: any) => a.status === 'approved' && a.applicationType === 'speaker').length || 0}
                </Badge>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Link href="/admin/events">
            <Card className="p-6 hover-elevate cursor-pointer h-full">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-3 rounded-xl bg-gold/10">
                  <Calendar className="h-6 w-6 text-gold-dark dark:text-gold" />
                </div>
                <h3 className="font-semibold">Manage Events</h3>
                <p className="text-xs text-muted-foreground">Create, edit, and publish events</p>
              </div>
            </Card>
          </Link>

          <Link href="/admin/applications">
            <Card className="p-6 hover-elevate cursor-pointer h-full relative">
              {currentStats.pendingApplications > 0 && (
                <Badge className="absolute -top-2 -right-2 bg-destructive">{currentStats.pendingApplications}</Badge>
              )}
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-3 rounded-xl bg-gold/10">
                  <FileText className="h-6 w-6 text-gold-dark dark:text-gold" />
                </div>
                <h3 className="font-semibold">Review Applications</h3>
                <p className="text-xs text-muted-foreground">Speaker, exhibitor, partner apps</p>
              </div>
            </Card>
          </Link>

          <Link href="/admin/users">
            <Card className="p-6 hover-elevate cursor-pointer h-full">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-3 rounded-xl bg-gold/10">
                  <Users className="h-6 w-6 text-gold-dark dark:text-gold" />
                </div>
                <h3 className="font-semibold">Manage Users</h3>
                <p className="text-xs text-muted-foreground">User roles and permissions</p>
              </div>
            </Card>
          </Link>

          <Link href="/admin/reports">
            <Card className="p-6 hover-elevate cursor-pointer h-full">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-3 rounded-xl bg-gold/10">
                  <TrendingUp className="h-6 w-6 text-gold-dark dark:text-gold" />
                </div>
                <h3 className="font-semibold">View Reports</h3>
                <p className="text-xs text-muted-foreground">Analytics and payout reports</p>
              </div>
            </Card>
          </Link>
        </div>
      </div>
    </PortalLayout>
  );
}

function AdminSettingsPage() {
  const { toast } = useToast();
  const [targetEmail, setTargetEmail] = useState('');
  const [seedResult, setSeedResult] = useState<{ success: boolean; message: string; details: string[] } | null>(null);
  
  const resetPasswordMutation = useMutation({
    mutationFn: async (email: string) => {
      const res = await apiRequest('POST', '/api/admin/reset-admin-password', { email });
      return res.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Password Reset Sent",
        description: data.emailSent 
          ? `Temporary password sent to ${targetEmail}`
          : "Password reset but email delivery failed - contact admin directly",
      });
      setTargetEmail('');
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  const seedProductionMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/admin/seed-production', {});
      return res.json();
    },
    onSuccess: (data) => {
      setSeedResult(data);
      toast({
        title: data.success ? "Seed Completed" : "Seed Failed",
        description: data.message,
        variant: data.success ? "default" : "destructive",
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
  
  const handleResetPassword = (email: string) => {
    setTargetEmail(email);
    resetPasswordMutation.mutate(email);
  };
  
  const adminAccounts = [
    { email: 'phil@goalachieverssummit.com', name: 'Phil' },
    { email: 'warren@goalachieverssummit.com', name: 'Warren' },
  ];
  
  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold font-display">Admin Settings</h1>
        <p className="text-muted-foreground">
          System settings and administrator account management.
        </p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" />
            Admin Password Management
          </CardTitle>
          <CardDescription>
            Reset admin account passwords. A temporary password will be generated and emailed to the admin.
            They will be required to change it on first login.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {adminAccounts.map((admin) => (
            <div 
              key={admin.email} 
              className="flex items-center justify-between p-4 border rounded-lg"
              data-testid={`admin-account-${admin.email}`}
            >
              <div>
                <p className="font-medium">{admin.name}</p>
                <p className="text-sm text-muted-foreground">{admin.email}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleResetPassword(admin.email)}
                disabled={resetPasswordMutation.isPending}
                data-testid={`button-reset-password-${admin.email}`}
              >
                {resetPasswordMutation.isPending && targetEmail === admin.email ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Reset Password
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Production Database Setup
          </CardTitle>
          <CardDescription>
            Initialize the production database with the 2026 event schedule, admin accounts, and speaker profiles.
            This will only create data that doesn't already exist.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={() => seedProductionMutation.mutate()}
            disabled={seedProductionMutation.isPending}
            data-testid="button-seed-production"
          >
            {seedProductionMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Seeding Production Data...
              </>
            ) : (
              "Seed Production Data"
            )}
          </Button>
          
          {seedResult && (
            <div className={`mt-4 p-4 rounded-lg ${seedResult.success ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
              <p className={`font-medium ${seedResult.success ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
                {seedResult.message}
              </p>
              <ul className="mt-2 text-sm space-y-1">
                {seedResult.details.map((detail, i) => (
                  <li key={i} className="text-muted-foreground">{detail}</li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
