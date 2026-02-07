import { Link } from "wouter";
import { ArrowRight, Ticket, Users, DollarSign, Calendar, Bell, Package, FileText, Image, Loader2, Copy, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StatCard } from "@/components/ui/stat-card";
import { payoutTiers } from "@/lib/constants";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface PromoCodeStat {
  eventSlug: string;
  eventName: string;
  promoCode: string;
  maxRedemptions: number;
  timesRedeemed: number;
  remaining: number;
}

interface SpeakerStats {
  totalRegistrants: number;
  includedTicketsUsed: number;
  totalAllocation: number;
  currentPayout: number;
  currentTier: number;
  speakerCode: string;
  stripeCreditedTickets?: number;
  stripeOpenRegistrations?: number;
  promoCodeStats?: PromoCodeStat[];
}

interface DashboardProps {
  profile: {
    user: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      role: string;
      title?: string;
      headshotUrl?: string;
    };
    speakerProfile?: {
      speakerCode: string;
    };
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

export default function DashboardPage({ profile }: DashboardProps) {
  const { toast } = useToast();

  const { data: stats, isLoading: statsLoading } = useQuery<SpeakerStats>({
    queryKey: ['/api/speaker/stats'],
  });

  const { data: updates, isLoading: updatesLoading } = useQuery<any[]>({
    queryKey: ['/api/updates'],
  });

  const currentStats = stats || {
    totalRegistrants: 0,
    includedTicketsUsed: 0,
    totalAllocation: 25,
    currentPayout: 0,
    currentTier: 0,
    speakerCode: profile.speakerProfile?.speakerCode || "Loading...",
  };

  const speakerCode = stats?.speakerCode || profile.speakerProfile?.speakerCode || "";
  const trackingUrl = `https://www.goalachieverssummit.com/credited-registration?gasummitspeaker=${speakerCode}`;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: `${label} copied to clipboard`,
    });
  };

  if (statsLoading) {
    return (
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
    );
  }

  const nextTierInfo = getNextTierInfo(currentStats.totalRegistrants);

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display">GOAL ACHIEVERS SUMMIT 2026</h1>
          <h2 className="text-xl md:text-2xl font-semibold text-muted-foreground">National Regional Tour</h2>
          <p className="text-muted-foreground mt-1">An Unparalleled Experience to Elevate Your Success!</p>
        </div>
        
        <div className="flex items-center gap-4 mt-4">
          <Avatar className="h-16 w-16 border-2 border-gold">
            <AvatarImage src={profile.user.headshotUrl} alt={`${profile.user.firstName} ${profile.user.lastName}`} />
            <AvatarFallback className="bg-gold/10 text-gold-dark text-lg">
              {profile.user.firstName[0]}{profile.user.lastName[0]}
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="text-lg font-semibold">{profile.user.firstName} {profile.user.lastName}</h3>
            <p className="text-muted-foreground">{profile.user.title || "Speaker"}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <Card className="p-6">
          <p className="text-sm text-muted-foreground mb-1">Credited Tickets</p>
          <p className="text-3xl font-bold text-gold-dark dark:text-gold">
            {stats?.stripeCreditedTickets !== undefined ? stats.stripeCreditedTickets : currentStats.includedTicketsUsed}
          </p>
          <p className="text-xs text-muted-foreground mt-2">Last updated at {new Date().toLocaleTimeString()}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-muted-foreground mb-1">Open Registrations</p>
          <p className="text-3xl font-bold">
            {stats?.stripeOpenRegistrations !== undefined ? stats.stripeOpenRegistrations : (currentStats.totalAllocation - currentStats.includedTicketsUsed)}
          </p>
          <p className="text-xs text-muted-foreground mt-2">Last updated at {new Date().toLocaleTimeString()}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-muted-foreground mb-1">Completed Registrations</p>
          <p className="text-3xl font-bold">{currentStats.totalRegistrants}</p>
          <p className="text-xs text-muted-foreground mt-2">Last updated at {new Date().toLocaleTimeString()}</p>
        </Card>
        <Card className="p-6 bg-green-600 text-white">
          <p className="text-sm text-green-100 mb-1">Speaker Payout Amount</p>
          <p className="text-3xl font-bold">${currentStats.currentPayout.toLocaleString()}</p>
          <p className="text-xs text-green-100 mt-2">Last updated at {new Date().toLocaleTimeString()}</p>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Your Tracking URL and Promo Code</h3>
        <p className="text-muted-foreground mb-4">Use the Tracking Link and Promo Code to promote registrations.</p>
        
        <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg mb-4">
          <ExternalLink className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <code className="text-sm flex-1 break-all">{trackingUrl}</code>
        </div>
        
        <Button 
          className="bg-gold-dark hover:bg-gold-dark/90 text-white mb-6"
          onClick={() => copyToClipboard(trackingUrl, "Tracking URL")}
          data-testid="button-copy-tracking-url"
        >
          <Copy className="h-4 w-4 mr-2" />
          Copy Tracking Code
        </Button>

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Your Speaker Promo Codes - Instruct users to use during checkout:</p>
          {stats?.promoCodeStats && stats.promoCodeStats.length > 0 ? (
            <div className="space-y-2">
              {stats.promoCodeStats.map((pc) => (
                <div key={pc.promoCode} className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-3">
                    <p className="font-semibold text-lg font-mono text-gold-dark dark:text-gold" data-testid={`text-promo-code-${pc.eventSlug}`}>{pc.promoCode}</p>
                    <Badge variant="secondary" className="text-xs">{pc.eventName}</Badge>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(pc.promoCode, `Promo code for ${pc.eventName}`)}
                    data-testid={`button-copy-promo-${pc.eventSlug}`}
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    Copy
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">No promo codes assigned yet. Codes are created when you are added to events.</p>
          )}
        </div>
      </Card>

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
                    <p className="font-medium truncate">{update.title}</p>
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
    </div>
  );
}
