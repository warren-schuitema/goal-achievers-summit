import { Link } from "wouter";
import { ArrowRight, Ticket, Users, DollarSign, Calendar, Bell, Package, FileText, Image } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PortalLayout } from "@/components/layout/portal-layout";
import { StatCard } from "@/components/ui/stat-card";
import { speakerHubLinks } from "@/lib/constants";

const mockUser = {
  name: "John Speaker",
  email: "john@example.com",
  role: "Speaker",
};

const mockStats = {
  influencedRegistrants: 45,
  includedTicketsUsed: 12,
  totalAllocation: 15,
  payoutTier: 3200,
  nextTier: 5525,
  nextTierRequirement: 50,
  upcomingEvents: 2,
};

const mockUpdates = [
  { id: "1", title: "New promotional materials available", date: "Jan 15, 2026", isNew: true },
  { id: "2", title: "Orlando event details confirmed", date: "Jan 12, 2026", isNew: true },
  { id: "3", title: "Speaker schedule finalized for Denver", date: "Jan 10, 2026", isNew: false },
];

export default function SpeakerHubDashboard() {
  const progressToNextTier = ((mockStats.influencedRegistrants / mockStats.nextTierRequirement) * 100).toFixed(0);
  const ticketProgress = ((mockStats.includedTicketsUsed / mockStats.totalAllocation) * 100);

  return (
    <PortalLayout title="Speaker Hub" navItems={speakerHubLinks} user={mockUser}>
      <div className="p-6 md:p-8 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold font-display">Welcome back, {mockUser.name.split(" ")[0]}</h1>
          <p className="text-muted-foreground">
            Here's an overview of your speaker activity and performance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          <StatCard
            title="Influenced Registrants"
            value={mockStats.influencedRegistrants}
            subtitle="Total across all events"
            icon={Users}
          />
          <StatCard
            title="Current Payout Tier"
            value={`$${mockStats.payoutTier.toLocaleString()}`}
            subtitle="30+ registrants tier"
            icon={DollarSign}
          />
          <StatCard
            title="Included Tickets Used"
            value={`${mockStats.includedTicketsUsed}/${mockStats.totalAllocation}`}
            subtitle={`${mockStats.totalAllocation - mockStats.includedTicketsUsed} remaining`}
            icon={Ticket}
          />
          <StatCard
            title="Upcoming Events"
            value={mockStats.upcomingEvents}
            subtitle="Events you're speaking at"
            icon={Calendar}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Progress to Next Tier</h2>
              <Badge variant="secondary">${mockStats.nextTier.toLocaleString()}</Badge>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {mockStats.influencedRegistrants} of {mockStats.nextTierRequirement} registrants
                </span>
                <span className="font-medium">{progressToNextTier}%</span>
              </div>
              <Progress value={Number(progressToNextTier)} className="h-3" />
              <p className="text-sm text-muted-foreground">
                {mockStats.nextTierRequirement - mockStats.influencedRegistrants} more registrants 
                needed to reach ${mockStats.nextTier.toLocaleString()} tier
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
                  {mockStats.includedTicketsUsed} of {mockStats.totalAllocation} tickets used
                </span>
                <span className="font-medium">{ticketProgress.toFixed(0)}%</span>
              </div>
              <Progress value={ticketProgress} className="h-3" />
              <p className="text-sm text-muted-foreground">
                {ticketProgress >= 100 
                  ? "All included tickets have been used. Additional registrants still count toward your payout tier."
                  : `${mockStats.totalAllocation - mockStats.includedTicketsUsed} included tickets remaining for distribution.`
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
              {mockUpdates.map((update) => (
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
                      {update.isNew && (
                        <Badge variant="default" className="bg-gold text-foreground text-xs">
                          New
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{update.date}</p>
                  </div>
                </div>
              ))}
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
                Use your code <span className="font-mono font-semibold text-gold-dark dark:text-gold">SPEAKER-JOHN123</span> to 
                track registrations and unlock included tickets for your guests.
              </p>
            </div>
            <Button className="bg-gold-dark hover:bg-gold-dark/90 text-white flex-shrink-0" data-testid="button-copy-code">
              Copy Code
            </Button>
          </div>
        </Card>
      </div>
    </PortalLayout>
  );
}
