import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Search, 
  Ticket,
  Mail,
  Calendar,
  DollarSign,
  User,
  Code,
  CheckCircle,
  Clock,
  XCircle,
  Download,
  ShoppingCartIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface PurchaseData {
  id: string;
  eventId: string;
  buyerEmail: string;
  buyerName: string;
  ticketTier: string;
  quantity: number;
  totalAmount: string;
  speakerCode: string | null;
  status: string;
  createdAt: string;
  event?: {
    name: string;
    city: string;
    state: string;
  };
  speakerName?: string;
}

interface EventData {
  id: string;
  name: string;
  city: string;
  state: string;
}

const tierColors: Record<string, string> = {
  founders: "bg-gold/10 text-gold border-gold/20",
  early_bird: "bg-green-500/10 text-green-600 border-green-500/20",
  standard: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  special: "bg-purple-500/10 text-purple-600 border-purple-500/20",
};

const statusIcons: Record<string, typeof CheckCircle> = {
  confirmed: CheckCircle,
  pending: Clock,
  abandoned: ShoppingCartIcon,
  failed: XCircle,
};

const statusColors: Record<string, string> = {
  confirmed: "text-green-600",
  pending: "text-yellow-600",
  abandoned: "text-orange-600",
  failed: "text-red-600",
};

export default function AdminTicketsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [eventFilter, setEventFilter] = useState<string>("all");
  const [tierFilter, setTierFilter] = useState<string>("all");
  const { toast } = useToast();

  const { data: purchases, isLoading: purchasesLoading } = useQuery<PurchaseData[]>({
    queryKey: ['/api/admin/purchases-with-details'],
  });

  const { data: events } = useQuery<EventData[]>({
    queryKey: ['/api/admin/events'],
  });

  const markAbandonedMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('/api/admin/purchases/mark-abandoned', { method: 'POST' });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/purchases-with-details'] });
      toast({
        title: "Abandoned Checkouts Marked",
        description: data.message,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to mark abandoned checkouts",
        variant: "destructive",
      });
    },
  });

  const filteredPurchases = purchases?.filter(purchase => {
    const matchesSearch = 
      purchase.buyerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      purchase.buyerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (purchase.speakerCode?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
    
    const matchesEvent = eventFilter === "all" || purchase.eventId === eventFilter;
    const matchesTier = tierFilter === "all" || purchase.ticketTier === tierFilter;
    
    return matchesSearch && matchesEvent && matchesTier;
  }) || [];

  const totalTickets = purchases?.reduce((sum, p) => sum + p.quantity, 0) || 0;
  const confirmedTickets = purchases?.filter(p => p.status === 'confirmed').reduce((sum, p) => sum + p.quantity, 0) || 0;
  const abandonedCount = purchases?.filter(p => p.status === 'abandoned').length || 0;
  const pendingCount = purchases?.filter(p => p.status === 'pending').length || 0;
  const totalRevenue = purchases?.filter(p => p.status === 'confirmed').reduce((sum, p) => sum + parseFloat(p.totalAmount), 0) || 0;
  const ticketsWithCodes = purchases?.filter(p => p.speakerCode).reduce((sum, p) => sum + p.quantity, 0) || 0;

  if (purchasesLoading) {
    return (
      <div className="p-6 md:p-8 space-y-8">
        <div className="space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-5 w-96" />
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  const handleDownloadCSV = () => {
    window.open('/api/admin/export/tickets', '_blank');
  };

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold font-display">Ticket Sales</h1>
          <p className="text-muted-foreground">
            View all ticket purchases and speaker code attributions.
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={() => markAbandonedMutation.mutate()} 
            variant="outline"
            disabled={markAbandonedMutation.isPending}
            data-testid="button-mark-abandoned"
          >
            <ShoppingCartIcon className="h-4 w-4 mr-2" />
            {markAbandonedMutation.isPending ? "Marking..." : "Mark Abandoned Carts"}
          </Button>
          <Button onClick={handleDownloadCSV} variant="outline" data-testid="button-download-tickets-csv">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Ticket className="h-4 w-4" />
            Total Tickets
          </div>
          <p className="text-2xl font-bold">{totalTickets}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm text-green-600 mb-1">
            <CheckCircle className="h-4 w-4" />
            Confirmed
          </div>
          <p className="text-2xl font-bold">{confirmedTickets}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm text-yellow-600 mb-1">
            <Clock className="h-4 w-4" />
            Pending
          </div>
          <p className="text-2xl font-bold">{pendingCount}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm text-orange-600 mb-1">
            <ShoppingCartIcon className="h-4 w-4" />
            Abandoned
          </div>
          <p className="text-2xl font-bold">{abandonedCount}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <DollarSign className="h-4 w-4" />
            Revenue
          </div>
          <p className="text-2xl font-bold">${totalRevenue.toLocaleString()}</p>
        </Card>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="input-search-tickets"
          />
        </div>
        <Select value={eventFilter} onValueChange={setEventFilter}>
          <SelectTrigger className="w-[200px]" data-testid="select-event-filter">
            <SelectValue placeholder="Filter by event" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Events</SelectItem>
            {events?.map(event => (
              <SelectItem key={event.id} value={event.id}>
                {event.city}, {event.state}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={tierFilter} onValueChange={setTierFilter}>
          <SelectTrigger className="w-[150px]" data-testid="select-tier-filter">
            <SelectValue placeholder="Ticket tier" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Tiers</SelectItem>
            <SelectItem value="founders">Founder's Rate</SelectItem>
            <SelectItem value="early_bird">Early Bird</SelectItem>
            <SelectItem value="standard">Standard</SelectItem>
            <SelectItem value="special">Special</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Buyer</TableHead>
              <TableHead>Event</TableHead>
              <TableHead>Tier</TableHead>
              <TableHead>Qty</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Speaker Code</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredPurchases.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  <Ticket className="h-12 w-12 mx-auto mb-4" />
                  No ticket purchases found.
                </TableCell>
              </TableRow>
            ) : (
              filteredPurchases.map((purchase) => {
                const StatusIcon = statusIcons[purchase.status] || Clock;
                return (
                  <TableRow key={purchase.id} data-testid={`purchase-row-${purchase.id}`}>
                    <TableCell>
                      <div className="font-medium">{purchase.buyerName}</div>
                      <div className="text-sm text-muted-foreground flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {purchase.buyerEmail}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {purchase.event?.city || 'Unknown'}, {purchase.event?.state || ''}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={tierColors[purchase.ticketTier]}>
                        {purchase.ticketTier.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{purchase.quantity}</TableCell>
                    <TableCell className="font-medium">
                      ${parseFloat(purchase.totalAmount).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      {purchase.speakerCode ? (
                        <Badge variant="outline" className="font-mono">
                          <Code className="h-3 w-3 mr-1" />
                          {purchase.speakerCode}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className={`flex items-center gap-1 ${statusColors[purchase.status]}`}>
                        <StatusIcon className="h-4 w-4" />
                        <span className="capitalize">{purchase.status}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(purchase.createdAt), "MMM d, yyyy")}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
