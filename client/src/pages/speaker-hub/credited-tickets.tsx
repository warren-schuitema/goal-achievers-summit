import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Copy, ExternalLink, DollarSign, Ticket, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { payoutTiers } from "@/lib/constants";

interface CreditedTicketsProps {
  profile: {
    user: {
      id: string;
      firstName: string;
      lastName: string;
    };
    speakerProfile?: {
      id: string;
      speakerCode: string;
    };
  };
}

interface SpeakerStats {
  totalRegistrants: number;
  includedTicketsUsed: number;
  totalAllocation: number;
  currentPayout: number;
  currentTier: number;
  speakerCode: string;
}

interface Attribution {
  id: string;
  purchaseId: string;
  isIncludedTicket: boolean;
  createdAt: string;
  purchase: {
    buyerName: string;
    buyerEmail: string;
    status: string;
    createdAt: string;
    totalAmount: string;
  };
}

export default function CreditedTicketsPage({ profile }: CreditedTicketsProps) {
  const { toast } = useToast();
  
  const { data: stats, isLoading: statsLoading } = useQuery<SpeakerStats>({
    queryKey: ['/api/speaker/stats'],
  });

  const { data: attributions, isLoading: attributionsLoading } = useQuery<Attribution[]>({
    queryKey: ['/api/speaker/attributions'],
  });

  const isLoading = statsLoading || attributionsLoading;

  const speakerCode = stats?.speakerCode || profile.speakerProfile?.speakerCode || "";
  const trackingUrl = `https://www.goalachieverssummit.com/credited-registration?gasummitspeaker=${speakerCode}`;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: `${label} copied to clipboard`,
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 md:p-8">
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-gold-dark" />
        </div>
      </div>
    );
  }

  const completedRegistrations = stats?.totalRegistrants || 0;
  const currentPayout = stats?.currentPayout || 0;
  const bundleSize = stats?.totalAllocation || 25;

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold font-display">Credited Tickets</h1>
        <p className="text-muted-foreground mt-2 max-w-3xl">
          Use the tracking link and promo code below to ensure you receive credit for registrations. 
          Your <strong>Speaker Starter Bundle</strong> includes {bundleSize} tickets to jump-start your sales, 
          and every additional registrant who signs up using your unique tracking URL or promo code 
          contributes to your tier level. The more registrations you generate, the higher your speaker fee payout!
        </p>
      </div>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Your Tracking URL and Promo Code</h2>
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

        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Your Speaker Promo Code - Instruct users to use during checkout:</p>
          <p className="font-semibold text-lg font-mono text-gold-dark dark:text-gold">GA{profile.user.firstName}{profile.user.lastName}</p>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6">
          <p className="text-sm text-muted-foreground mb-1">Credited Tickets</p>
          <p className="text-3xl font-bold">{completedRegistrations} Completed Registrations</p>
          <p className="text-xs text-muted-foreground mt-2">Last updated at {new Date().toLocaleTimeString()}</p>
        </Card>
        <Card className="p-6 bg-green-600 text-white">
          <p className="text-sm text-green-100 mb-1">Speaker Payout Amount</p>
          <p className="text-3xl font-bold">${currentPayout.toLocaleString()}</p>
          <p className="text-xs text-green-100 mt-2">Last updated at {new Date().toLocaleTimeString()}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-xl font-semibold mb-4">Your Credited Tickets</h2>
          <p className="text-muted-foreground mb-4">These are all of the tickets that are credited to your tier level.</p>
          
          {attributions && attributions.length > 0 ? (
            <div className="space-y-3">
              {attributions.map((attr) => (
                <Card key={attr.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{attr.purchase.buyerName}</p>
                      <p className="text-sm text-muted-foreground">{attr.purchase.buyerEmail}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant={attr.isIncludedTicket ? "secondary" : "default"}>
                        {attr.isIncludedTicket ? "Bundle" : "Paid"}
                      </Badge>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(attr.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground">No credited tickets yet. Share your tracking URL to start earning!</p>
            </Card>
          )}
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-4">Speaker Payout Tiers</h2>
          <p className="text-muted-foreground mb-4">Speaker Bundle + Credited Ticket Registrations</p>
          
          <div className="space-y-3">
            {payoutTiers.map((tier, index) => {
              const isCurrentTier = completedRegistrations >= tier.minRegistrants && 
                (index === payoutTiers.length - 1 || completedRegistrations < payoutTiers[index + 1].minRegistrants);
              const isAchieved = completedRegistrations >= tier.minRegistrants;
              
              return (
                <Card 
                  key={tier.minRegistrants} 
                  className={`p-4 ${isCurrentTier ? 'border-2 border-gold bg-gold/5' : ''} ${isAchieved ? 'bg-green-50 dark:bg-green-900/10' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`h-10 w-10 rounded-full flex items-center justify-center ${isAchieved ? 'bg-green-600 text-white' : 'bg-muted'}`}>
                        <DollarSign className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-semibold">{tier.minRegistrants}+ Registrations</p>
                        <p className="text-sm text-muted-foreground">Tier {index + 1}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-green-600">${tier.payout.toLocaleString()}</p>
                      {isCurrentTier && (
                        <Badge className="bg-gold-dark text-white">Current</Badge>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
