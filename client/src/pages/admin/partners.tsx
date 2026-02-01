import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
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
  Building,
  Eye,
  EyeOff,
  Globe,
  Mail,
  User,
  Download,
  Users
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface PartnerWithDetails {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string | null;
  title: string | null;
  phone: string | null;
  role: string;
  createdAt: string;
  branding: {
    id: string;
    logoUrl: string | null;
    websiteUrl: string | null;
    displayOnWebsite: boolean;
    approvedForDisplay: boolean;
  } | null;
}

export default function AdminPartnersPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: partners, isLoading: partnersLoading } = useQuery<PartnerWithDetails[]>({
    queryKey: ['/api/admin/partners'],
  });

  const toggleVisibilityMutation = useMutation({
    mutationFn: async ({ id, approvedForDisplay }: { id: string; approvedForDisplay: boolean }) => {
      const res = await apiRequest('PATCH', `/api/admin/partners/${id}/visibility`, { approvedForDisplay });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/partners'] });
      toast({
        title: "Partner Updated",
        description: "Partner visibility has been updated.",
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

  const filteredPartners = partners?.filter(partner => {
    const fullName = `${partner.firstName} ${partner.lastName}`.toLowerCase();
    const matchesSearch = 
      fullName.includes(searchTerm.toLowerCase()) ||
      (partner.company?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
      partner.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = roleFilter === "all" || partner.role === roleFilter;
    
    const isApproved = partner.branding?.approvedForDisplay ?? false;
    const matchesStatus = statusFilter === "all" || 
      (statusFilter === "approved" && isApproved) ||
      (statusFilter === "hidden" && !isApproved);
    
    return matchesSearch && matchesRole && matchesStatus;
  }) || [];

  const approvedPartners = partners?.filter(p => p.branding?.approvedForDisplay).length || 0;
  const hiddenPartners = (partners?.length || 0) - approvedPartners;

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'partner': return 'default';
      case 'exhibitor': return 'secondary';
      case 'vendor': return 'outline';
      default: return 'outline';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'partner': return 'Partner';
      case 'exhibitor': return 'Exhibitor';
      case 'vendor': return 'Vendor';
      default: return role;
    }
  };

  if (partnersLoading) {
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

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold font-display" data-testid="heading-partner-management">Partner Management</h1>
          <p className="text-muted-foreground">
            Manage partners, exhibitors, and vendors. Toggle their visibility on the public website.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Building className="h-4 w-4" />
            Total Partners
          </div>
          <p className="text-2xl font-bold" data-testid="text-total-partners">{partners?.length || 0}</p>
        </Card>
        <Card 
          className={`p-4 cursor-pointer hover-elevate ${statusFilter === 'approved' ? 'ring-2 ring-primary' : ''}`}
          onClick={() => setStatusFilter(statusFilter === 'approved' ? 'all' : 'approved')}
          data-testid="filter-approved-partners"
        >
          <div className="flex items-center gap-2 text-sm text-green-600 mb-1">
            <Eye className="h-4 w-4" />
            Visible (Public)
          </div>
          <p className="text-2xl font-bold">{approvedPartners}</p>
        </Card>
        <Card 
          className={`p-4 cursor-pointer hover-elevate ${statusFilter === 'hidden' ? 'ring-2 ring-primary' : ''}`}
          onClick={() => setStatusFilter(statusFilter === 'hidden' ? 'all' : 'hidden')}
          data-testid="filter-hidden-partners"
        >
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <EyeOff className="h-4 w-4" />
            Hidden
          </div>
          <p className="text-2xl font-bold">{hiddenPartners}</p>
        </Card>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, company, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="input-search-partners"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-[180px]" data-testid="select-role-filter">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="partner">Partners</SelectItem>
            <SelectItem value="exhibitor">Exhibitors</SelectItem>
            <SelectItem value="vendor">Vendors</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Partner</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Website</TableHead>
              <TableHead>Logo</TableHead>
              <TableHead>Public</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredPartners.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  <Building className="h-12 w-12 mx-auto mb-4" />
                  No partners found matching your criteria.
                </TableCell>
              </TableRow>
            ) : (
              filteredPartners.map((partner) => (
                <TableRow key={partner.id} data-testid={`partner-row-${partner.id}`}>
                  <TableCell>
                    <Link href={`/admin/partners/${partner.id}`} className="hover:underline">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          {partner.branding?.logoUrl ? (
                            <AvatarImage src={partner.branding.logoUrl} alt={partner.company || `${partner.firstName} ${partner.lastName}`} />
                          ) : null}
                          <AvatarFallback>
                            {partner.firstName.charAt(0)}{partner.lastName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium text-gold-dark dark:text-gold">
                            {partner.firstName} {partner.lastName}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {partner.email}
                          </div>
                        </div>
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Building className="h-4 w-4 text-muted-foreground" />
                      {partner.company || "—"}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getRoleBadgeVariant(partner.role)}>
                      {getRoleLabel(partner.role)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {partner.branding?.websiteUrl ? (
                      <a 
                        href={partner.branding.websiteUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-sm text-primary hover:underline"
                      >
                        <Globe className="h-4 w-4" />
                        Visit
                      </a>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {partner.branding?.logoUrl ? (
                      <Badge variant="secondary">
                        <Eye className="h-3 w-3 mr-1" />
                        Uploaded
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">No logo</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={partner.branding?.approvedForDisplay ?? false}
                        onCheckedChange={(checked) => 
                          toggleVisibilityMutation.mutate({ id: partner.id, approvedForDisplay: checked })
                        }
                        disabled={toggleVisibilityMutation.isPending}
                        data-testid={`switch-partner-visibility-${partner.id}`}
                      />
                      <span className="text-sm text-muted-foreground">
                        {partner.branding?.approvedForDisplay ? "Visible" : "Hidden"}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
