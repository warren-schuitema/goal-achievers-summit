import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Loader2, Search, Mail, Package, MapPin, Calendar, Ticket, Info } from "lucide-react";
import { useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";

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

interface ApprovedEvent {
  eventId: string;
  eventName: string;
  city: string;
  state: string;
  eventType: string;
  eventDate: string | null;
  allocation: number;
  usedAllocation: number;
  remainingAllocation: number;
}

interface ApprovedEventsData {
  approvedEvents: ApprovedEvent[];
  totalAllocation: number;
  totalUsed: number;
  totalRemaining: number;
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

  const { data: approvedEventsData, isLoading: eventsLoading } = useQuery<ApprovedEventsData>({
    queryKey: ['/api/speaker/approved-events'],
  });

  const { data: attributions, isLoading: attributionsLoading } = useQuery<Attribution[]>({
    queryKey: ['/api/speaker/attributions'],
  });

  const isLoading = statsLoading || attributionsLoading || eventsLoading;

  const includedTickets = attributions?.filter(a => a.isIncludedTicket) || [];
  const filteredTickets = includedTickets.filter(ticket =>
    ticket.purchase.buyerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ticket.purchase.buyerEmail.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const approvedEvents = approvedEventsData?.approvedEvents || [];
  const totalAllocation = approvedEventsData?.totalAllocation || stats?.totalAllocation || 0;
  const ticketsUsed = approvedEventsData?.totalUsed || stats?.includedTicketsUsed || 0;
  const ticketsRemaining = totalAllocation - ticketsUsed;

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
          Based on your approved event assignments, you receive <strong>{totalAllocation} uniquely coded tickets</strong> tied 
          directly to your speaker profile. These tickets allow you to engage your audience, promote the event, 
          and start earning credit toward your speaker fee.
        </p>

        <div className="grid grid-cols-3 gap-6 mb-8 text-sm">
          <div>
            <p className="text-muted-foreground">Last Name</p>
            <p className="font-medium">{profile.user.lastName}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Approved Events</p>
            <p className="font-medium">{approvedEvents.length}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Total Allocation</p>
            <p className="font-medium">{totalAllocation} tickets</p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Ticket className="h-5 w-5 text-gold-dark" />
          <h2 className="text-xl font-semibold">Your Ticket Allocation Breakdown</h2>
        </div>
        
        {approvedEvents.length > 0 ? (
          <div className="space-y-4">
            <div className="grid gap-3">
              {approvedEvents.map((event) => (
                <div 
                  key={event.eventId}
                  className="flex items-center justify-between p-4 rounded-lg border bg-muted/30"
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-lg ${event.eventType === 'main' ? 'bg-gold/10' : 'bg-blue-500/10'}`}>
                      <MapPin className={`h-4 w-4 ${event.eventType === 'main' ? 'text-gold-dark' : 'text-blue-600'}`} />
                    </div>
                    <div>
                      <p className="font-medium">{event.city}, {event.state}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>
                          {event.eventDate 
                            ? new Date(event.eventDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                            : 'Date TBD'}
                        </span>
                        {event.eventType === 'main' && (
                          <Badge variant="secondary" className="ml-2 text-xs">Main Event</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className="font-semibold text-lg">{event.allocation} tickets</p>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">{event.usedAllocation} used</span>
                      <Separator orientation="vertical" className="h-4" />
                      <span className={event.remainingAllocation > 0 ? "text-green-600" : "text-muted-foreground"}>
                        {event.remainingAllocation} remaining
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="flex items-center gap-2 p-4 bg-gold/5 border border-gold/20 rounded-lg">
              <Info className="h-4 w-4 text-gold-dark flex-shrink-0" />
              <p className="text-sm text-muted-foreground">
                <strong>Regional events</strong> include 15 credited tickets each. 
                The <strong>Orlando main event</strong> includes 25 credited tickets. 
                Your total allocation is calculated based on all approved event assignments.
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Ticket className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p className="font-medium">No approved event assignments yet</p>
            <p className="text-sm mt-1">
              Once your event applications are approved, your ticket allocations will appear here.
            </p>
          </div>
        )}
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-2">Speaker Starter Ticket Bundle</h2>
        <p className="text-muted-foreground mb-4">Track your assigned tickets across all events.</p>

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
              <p className="text-sm text-muted-foreground">{ticketsUsed} of {totalAllocation} tickets assigned</p>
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
                          <p className="text-lg font-bold">{totalAllocation}</p>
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
