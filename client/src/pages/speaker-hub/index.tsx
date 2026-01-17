import { Link } from "wouter";
import { ArrowRight, Ticket, Users, DollarSign, Calendar, Bell, Package, FileText, Image, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { PortalLayout } from "@/components/layout/portal-layout";
import { StatCard } from "@/components/ui/stat-card";
import { speakerHubLinks, payoutTiers } from "@/lib/constants";
import { useQuery } from "@tanstack/react-query";

interface SpeakerStats {
  totalRegistrants: number;
  includedTicketsUsed: number;
  totalAllocation: number;
  currentPayout: number;
  currentTier: number;
  speakerCode: string;
}

interface UserProfile {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  };
  speakerProfile?: {
    speakerCode: string;
  };
}

function getNextTierInfo(currentRegistrants: number) {
  for (const tier of payoutTiers) {
    if (currentRegistrants < tier.minRegistrants) {
      return { nextTier: tier.payout, requirement: tier.minRegistrants };
    }
  }
  return { nextTier: payoutTiers[payoutTiers.length - 1].payout, requirement: payoutTiers[payoutTiers.length - 1].minRegistrants };
}

export default function SpeakerHubDashboard() {
  const { data: profile, isLoading: profileLoading } = useQuery<UserProfile>({
    queryKey: ['/api/auth/me'],
  });

  const { data: stats, isLoading: statsLoading } = useQuery<SpeakerStats>({
    queryKey: ['/api/speaker/stats'],
    enabled: !!profile?.user,
  });

  const { data: updates, isLoading: updatesLoading } = useQuery<any[]>({
    queryKey: ['/api/updates'],
    enabled: !!profile?.user,
  });

  const isLoading = profileLoading || statsLoading;

  const user = profile?.user ? {
    name: `${profile.user.firstName} ${profile.user.lastName}`,
    email: profile.user.email,
    role: "Speaker",
  } : {
    name: "Loading...",
    email: "",
    role: "Speaker",
  };

  const currentStats = stats || {
    totalRegistrants: 0,
    includedTicketsUsed: 0,
    totalAllocation: 15,
    currentPayout: 0,
    currentTier: 0,
    speakerCode: "Loading...",
  };

  const totalAllocation = currentStats.totalAllocation;
  const nextTierInfo = getNextTierInfo(currentStats.totalRegistrants);
  const progressToNextTier = Math.min((currentStats.totalRegistrants / nextTierInfo.requirement) * 100, 100);
  const ticketProgress = totalAllocation > 0 ? ((currentStats.includedTicketsUsed / totalAllocation) * 100) : 0;

  if (isLoading) {
    return (
      <PortalLayout title="Speaker Hub" navItems={speakerHubLinks} user={user}>
        <div className="p-6 md:p-8 space-y-8">
          <div className="space-y-2">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-5 w-96" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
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
    <PortalLayout title="Speaker Hub" navItems={speakerHubLinks} user={user}>
      <div className="p-6 md:p-8 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold font-display">Welcome back, {profile?.user?.firstName || 'Speaker'}</h1>
          <p className="text-muted-foreground">
            Here's an overview of your speaker activity and performance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          <StatCard
            title="Influenced Registrants"
            value={currentStats.totalRegistrants}
            subtitle="Total across all events"
            icon={Users}
          />
          <StatCard
            title="Current Payout Tier"
            value={currentStats.currentPayout > 0 ? `$${currentStats.currentPayout.toLocaleString()}` : "Not qualified yet"}
            subtitle={currentStats.currentTier > 0 ? `${currentStats.currentTier}+ registrants tier` : "30 registrants needed"}
            icon={DollarSign}
          />
          <StatCard
            title="Included Tickets Used"
            value={`${currentStats.includedTicketsUsed}/${totalAllocation}`}
            subtitle={`${totalAllocation - currentStats.includedTicketsUsed} remaining`}
            icon={Ticket}
          />
          <StatCard
            title="Your Speaker Code"
            value={currentStats.speakerCode}
            subtitle="Share with attendees"
            icon={Calendar}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Progress to Next Tier</h2>
              <Badge variant="secondary">${nextTierInfo.nextTier.toLocaleString()}</Badge>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {currentStats.totalRegistrants} of {nextTierInfo.requirement} registrants
                </span>
                <span className="font-medium">{progressToNextTier.toFixed(0)}%</span>
              </div>
              <Progress value={progressToNextTier} className="h-3" />
              <p className="text-sm text-muted-foreground">
                {nextTierInfo.requirement - currentStats.totalRegistrants > 0 
                  ? `${nextTierInfo.requirement - currentStats.totalRegistrants} more registrants needed to reach $${nextTierInfo.nextTier.toLocaleString()} tier`
                  : "You've reached the maximum tier!"}
              </p>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Included Ticket Allocation</h2>
              <Badge variant={ticketProgress >= 100 ? "destructive" : "secondary"}>
                {ticketProgress >= 100 ? "Exhausted" : "Active"}
              </Badge>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {currentStats.includedTicketsUsed} of {totalAllocation} tickets used
                </span>
                <span className="font-medium">{ticketProgress.toFixed(0)}%</span>
              </div>
              <Progress value={ticketProgress} className="h-3" />
              <p className="text-sm text-muted-foreground">
                {ticketProgress >= 100 
                  ? "All included tickets have been used. Additional registrants still count toward your payout tier."
                  : `${totalAllocation - currentStats.includedTicketsUsed} included tickets remaining for distribution.`
                }
              </p>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-6 lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Recent Updates</h2>
              <Link href="/speaker-hub/updates">
                <Button variant="ghost" size="sm" className="gap-2" data-testid="link-all-updates">
                  View All
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
            <div className="space-y-4">
              {updatesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : updates && updates.length > 0 ? (
                updates.slice(0, 3).map((update: any) => (
                  <div
                    key={update.id}
                    className="flex items-start gap-4 p-4 rounded-lg bg-muted/50 hover-elevate"
                  >
                    <div className="p-2 rounded-lg bg-gold/10">
                      <Bell className="h-4 w-4 text-gold-dark dark:text-gold" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate">{update.title}</p>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {new Date(update.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No updates yet. Check back soon!
                </div>
              )}
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-6">Quick Actions</h2>
            <div className="space-y-3">
              <Link href="/speaker-hub/bundle">
                <Button variant="outline" className="w-full justify-start gap-3" data-testid="link-quick-bundle">
                  <Package className="h-4 w-4 text-gold-dark dark:text-gold" />
                  View Speaker Bundle
                </Button>
              </Link>
              <Link href="/speaker-hub/credited-tickets">
                <Button variant="outline" className="w-full justify-start gap-3" data-testid="link-quick-tickets">
                  <Ticket className="h-4 w-4 text-gold-dark dark:text-gold" />
                  Manage Credited Tickets
                </Button>
              </Link>
              <Link href="/speaker-hub/assets">
                <Button variant="outline" className="w-full justify-start gap-3" data-testid="link-quick-assets">
                  <Image className="h-4 w-4 text-gold-dark dark:text-gold" />
                  Download Promo Assets
                </Button>
              </Link>
              <Link href="/speaker-hub/presentation">
                <Button variant="outline" className="w-full justify-start gap-3" data-testid="link-quick-presentation">
                  <FileText className="h-4 w-4 text-gold-dark dark:text-gold" />
                  Submit Presentation
                </Button>
              </Link>
            </div>
          </Card>
        </div>

        <Card className="p-6 bg-gradient-to-r from-gold/10 to-gold-dark/10 border-gold/20">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-lg mb-1">Share Your Unique Speaker Code</h3>
              <p className="text-sm text-muted-foreground">
                Use your code <span className="font-mono font-semibold text-gold-dark dark:text-gold">{currentStats.speakerCode}</span> to 
                track registrations and unlock included tickets for your guests.
              </p>
            </div>
            <Button 
              className="bg-gold-dark hover:bg-gold-dark/90 text-white flex-shrink-0" 
              data-testid="button-copy-code"
              onClick={() => navigator.clipboard.writeText(currentStats.speakerCode)}
            >
              Copy Code
            </Button>
          </div>
        </Card>
      </div>
    </PortalLayout>
  );
}
