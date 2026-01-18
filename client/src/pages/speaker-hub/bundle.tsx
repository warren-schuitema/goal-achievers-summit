import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Loader2, Search, ChevronDown, Mail, Package } from "lucide-react";
import { useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface BundleProps {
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
  };
}

interface SpeakerStats {
  totalRegistrants: number;
  includedTicketsUsed: number;
  totalAllocation: number;
}

export default function BundlePage({ profile }: BundleProps) {
  const [searchTerm, setSearchTerm] = useState("");
  
  const { data: stats, isLoading: statsLoading } = useQuery<SpeakerStats>({
    queryKey: ['/api/speaker/stats'],
  });

  const { data: attributions, isLoading: attributionsLoading } = useQuery<Attribution[]>({
    queryKey: ['/api/speaker/attributions'],
  });

  const isLoading = statsLoading || attributionsLoading;

  const includedTickets = attributions?.filter(a => a.isIncludedTicket) || [];
  const filteredTickets = includedTickets.filter(ticket =>
    ticket.purchase.buyerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ticket.purchase.buyerEmail.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const bundleSize = stats?.totalAllocation || 25;
  const ticketsUsed = stats?.includedTicketsUsed || 0;
  const ticketsRemaining = bundleSize - ticketsUsed;

  if (isLoading) {
    return (
      <div className="p-6 md:p-8">
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-gold-dark" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold font-display">Speaker Bundle</h1>
      </div>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Speaker Starter Registration Bundle</h2>
        <p className="text-muted-foreground mb-6">
          The <strong>Speaker Starter Registration Bundle</strong> is an essential package for all Goal Achievers Summit speakers. 
          This bundle includes <strong>{bundleSize} uniquely coded tickets</strong> priced at $2,500 (or $100 per ticket), 
          which are tied directly to your speaker profile. These tickets allow you to engage your audience, promote the event, 
          and start earning credit toward your speaker fee.
        </p>

        <div className="grid grid-cols-3 gap-6 mb-8 text-sm">
          <div>
            <p className="text-muted-foreground">Last Name</p>
            <p className="font-medium">{profile.user.lastName}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Purchase Date</p>
            <p className="font-medium">-</p>
          </div>
          <div>
            <p className="text-muted-foreground">Stripe Payment ID</p>
            <p className="font-medium text-muted-foreground">-</p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-2">Speaker Starter Ticket Bundle</h2>
        <p className="text-muted-foreground mb-4">Assign your first {bundleSize} tickets.</p>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="input-search-bundle"
          />
        </div>

        <div className="mb-6 p-4 bg-muted/50 rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Package className="h-5 w-5 text-gold-dark" />
            <div>
              <p className="font-medium">Bundle Status</p>
              <p className="text-sm text-muted-foreground">{ticketsUsed} of {bundleSize} tickets assigned</p>
            </div>
          </div>
          <Badge variant={ticketsRemaining > 0 ? "secondary" : "destructive"}>
            {ticketsRemaining} Remaining
          </Badge>
        </div>

        {filteredTickets.length > 0 ? (
          <div className="space-y-3">
            {filteredTickets.map((ticket) => (
              <Accordion key={ticket.id} type="single" collapsible>
                <AccordionItem value={ticket.id} className="border rounded-lg">
                  <AccordionTrigger className="px-4 py-3 hover:no-underline">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="h-14 w-14 bg-gray-800 rounded flex items-center justify-center flex-shrink-0">
                        <div className="text-center text-white">
                          <p className="text-xs">AVA</p>
                          <p className="text-lg font-bold">{bundleSize}</p>
                          <p className="text-[10px]">BUNDLE</p>
                        </div>
                      </div>
                      <Badge 
                        variant={ticket.purchase.status === "confirmed" ? "default" : "secondary"}
                        className={ticket.purchase.status === "confirmed" ? "bg-green-600" : ""}
                      >
                        {ticket.purchase.status === "confirmed" ? "Registered" : ticket.purchase.status}
                      </Badge>
                      <span className="font-medium">{ticket.purchase.buyerName}</span>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-4 w-4" />
                        <a href={`mailto:${ticket.purchase.buyerEmail}`} className="text-sm hover:underline">
                          {ticket.purchase.buyerEmail}
                        </a>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-4 pb-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Registration Date</p>
                        <p className="font-medium">
                          {new Date(ticket.purchase.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Ticket Type</p>
                        <p className="font-medium">Included Bundle Ticket</p>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            {searchTerm ? "No matching tickets found." : "No bundle tickets have been used yet."}
          </div>
        )}
      </Card>
    </div>
  );
}
