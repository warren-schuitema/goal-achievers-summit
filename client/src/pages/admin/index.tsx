import { Link } from "wouter";
import { ArrowRight, Users, Calendar, DollarSign, Ticket, FileText, TrendingUp, Mic, Building } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PortalLayout } from "@/components/layout/portal-layout";
import { StatCard } from "@/components/ui/stat-card";
import { adminLinks } from "@/lib/constants";

const mockUser = {
  name: "Admin User",
  email: "admin@goalachieverssummit.com",
  role: "Administrator",
};

const mockStats = {
  totalRevenue: 125750,
  totalRegistrations: 423,
  activeSpeakers: 28,
  pendingApplications: 12,
  upcomingEvents: 5,
  exhibitors: 15,
};

const recentActivity = [
  { id: "1", action: "New speaker application", user: "Sarah Johnson", time: "5 minutes ago", type: "application" },
  { id: "2", action: "Ticket purchase", user: "Mike Chen", time: "15 minutes ago", type: "purchase" },
  { id: "3", action: "Event updated", user: "Admin User", time: "1 hour ago", type: "event" },
  { id: "4", action: "Exhibitor approved", user: "Admin User", time: "2 hours ago", type: "approval" },
  { id: "5", action: "New registration", user: "Emma Davis", time: "3 hours ago", type: "purchase" },
];

const topSpeakers = [
  { id: "1", name: "Phil Taylor", registrants: 87, tier: "$9,200" },
  { id: "2", name: "Sarah Smith", registrants: 52, tier: "$5,525" },
  { id: "3", name: "John Doe", registrants: 45, tier: "$3,200" },
  { id: "4", name: "Jane Wilson", registrants: 38, tier: "$3,200" },
];

export default function AdminDashboard() {
  return (
    <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={mockUser}>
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
            value={`$${mockStats.totalRevenue.toLocaleString()}`}
            subtitle="All events combined"
            icon={DollarSign}
            trend={{ value: 12.5, isPositive: true }}
          />
          <StatCard
            title="Total Registrations"
            value={mockStats.totalRegistrations}
            subtitle="Across all 2026 events"
            icon={Ticket}
            trend={{ value: 8.3, isPositive: true }}
          />
          <StatCard
            title="Active Speakers"
            value={mockStats.activeSpeakers}
            subtitle="Confirmed for 2026"
            icon={Mic}
          />
          <StatCard
            title="Pending Applications"
            value={mockStats.pendingApplications}
            subtitle="Awaiting review"
            icon={FileText}
          />
          <StatCard
            title="Upcoming Events"
            value={mockStats.upcomingEvents}
            subtitle="In the next 6 months"
            icon={Calendar}
          />
          <StatCard
            title="Exhibitors"
            value={mockStats.exhibitors}
            subtitle="Confirmed for tour"
            icon={Building}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Recent Activity</h2>
              <Button variant="ghost" size="sm" className="gap-2">
                View All
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-4">
              {recentActivity.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      activity.type === "purchase" ? "bg-green-500" :
                      activity.type === "application" ? "bg-blue-500" :
                      activity.type === "approval" ? "bg-gold" :
                      "bg-muted-foreground"
                    }`} />
                    <div>
                      <p className="text-sm font-medium">{activity.action}</p>
                      <p className="text-xs text-muted-foreground">{activity.user}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">{activity.time}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Top Performing Speakers</h2>
              <Link href="/admin/speakers">
                <Button variant="ghost" size="sm" className="gap-2" data-testid="link-all-speakers">
                  View All
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
            <div className="space-y-4">
              {topSpeakers.map((speaker, index) => (
                <div
                  key={speaker.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gold/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-gold-dark dark:text-gold">
                        {index + 1}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium">{speaker.name}</p>
                      <p className="text-xs text-muted-foreground">{speaker.registrants} registrants</p>
                    </div>
                  </div>
                  <Badge variant="secondary">{speaker.tier}</Badge>
                </div>
              ))}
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
              {mockStats.pendingApplications > 0 && (
                <Badge className="absolute -top-2 -right-2 bg-destructive">{mockStats.pendingApplications}</Badge>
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
