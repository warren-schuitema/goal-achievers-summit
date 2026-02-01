import { useRoute, Link, Redirect } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { PortalLayout } from "@/components/layout/portal-layout";
import { adminLinks } from "@/lib/constants";
import { 
  ArrowLeft,
  Building,
  Mail,
  Phone,
  Globe,
  Eye,
  EyeOff,
  User,
  Briefcase,
  Calendar,
  Image,
  ExternalLink
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";

interface PartnerDetail {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string | null;
  title: string | null;
  phone: string | null;
  bio: string | null;
  headshotUrl: string | null;
  role: string;
  createdAt: string;
  branding: {
    id: string;
    logoUrl: string | null;
    websiteUrl: string | null;
    facebookUrl: string | null;
    instagramUrl: string | null;
    linkedinUrl: string | null;
    twitterUrl: string | null;
    youtubeUrl: string | null;
    displayOnWebsite: boolean;
    approvedForDisplay: boolean;
  } | null;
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

export default function PartnerDetailPage() {
  const [, params] = useRoute("/admin/partners/:id");
  const { toast } = useToast();

  const { data: profile, isLoading: profileLoading } = useQuery<UserProfile>({
    queryKey: ['/api/auth/me'],
  });

  const { data: partner, isLoading } = useQuery<PartnerDetail>({
    queryKey: ['/api/admin/partners', params?.id],
    enabled: !!params?.id && !!profile?.user && profile.user.role === 'admin',
  });

  const user = profile?.user ? {
    name: `${profile.user.firstName} ${profile.user.lastName}`,
    email: profile.user.email,
    role: "Administrator",
  } : {
    name: "Loading...",
    email: "",
    role: "Administrator",
  };

  if (!profileLoading && !profile?.user) {
    return <Redirect to="/login" />;
  }
  
  if (!profileLoading && profile?.user && profile.user.role !== 'admin') {
    return <Redirect to="/" />;
  }

  const toggleVisibilityMutation = useMutation({
    mutationFn: async ({ id, approvedForDisplay }: { id: string; approvedForDisplay: boolean }) => {
      return apiRequest("PATCH", `/api/admin/partners/${id}/visibility`, { approvedForDisplay });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/partners', params?.id] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/partners'] });
      toast({
        title: "Partner updated",
        description: "Public visibility has been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update partner visibility.",
        variant: "destructive",
      });
    },
  });

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'partner': return 'Partner';
      case 'exhibitor': return 'Exhibitor';
      case 'vendor': return 'Vendor';
      default: return role;
    }
  };

  const getRoleBadgeVariant = (role: string): "default" | "secondary" | "outline" => {
    switch (role) {
      case 'partner': return 'default';
      case 'exhibitor': return 'secondary';
      case 'vendor': return 'outline';
      default: return 'outline';
    }
  };

  if (isLoading || profileLoading) {
    return (
      <PortalLayout user={user} navItems={adminLinks} title="Admin Dashboard">
        <div className="p-6 md:p-8 space-y-8">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-[400px] w-full" />
        </div>
      </PortalLayout>
    );
  }

  if (!partner) {
    return (
      <PortalLayout user={user} navItems={adminLinks} title="Admin Dashboard">
        <div className="p-6 md:p-8">
          <Card className="p-8 text-center">
            <User className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold mb-2">Partner Not Found</h2>
            <p className="text-muted-foreground mb-4">
              The partner you're looking for doesn't exist or has been removed.
            </p>
            <Link href="/admin/partners">
              <Button data-testid="button-back-to-partners">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Partners
              </Button>
            </Link>
          </Card>
        </div>
      </PortalLayout>
    );
  }

  const socialLinks = [
    { url: partner.branding?.websiteUrl, label: 'Website', icon: Globe },
    { url: partner.branding?.facebookUrl, label: 'Facebook' },
    { url: partner.branding?.instagramUrl, label: 'Instagram' },
    { url: partner.branding?.linkedinUrl, label: 'LinkedIn' },
    { url: partner.branding?.twitterUrl, label: 'X/Twitter' },
    { url: partner.branding?.youtubeUrl, label: 'YouTube' },
  ].filter(link => link.url);

  return (
    <PortalLayout user={user} navItems={adminLinks} title="Admin Dashboard">
      <div className="p-6 md:p-8 space-y-8">
        <div className="flex items-center gap-4">
          <Link href="/admin/partners">
            <Button variant="ghost" size="icon" data-testid="button-back-to-partners">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold font-display" data-testid="heading-partner-name">
              {partner.firstName} {partner.lastName}
            </h1>
            <p className="text-muted-foreground">Partner Details</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col items-center gap-4">
                <Avatar className="h-24 w-24">
                  {partner.branding?.logoUrl ? (
                    <AvatarImage src={partner.branding.logoUrl} alt={partner.company || `${partner.firstName} ${partner.lastName}`} />
                  ) : null}
                  <AvatarFallback className="text-2xl">
                    {partner.firstName.charAt(0)}{partner.lastName.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="text-center">
                  <h2 className="text-xl font-semibold">{partner.firstName} {partner.lastName}</h2>
                  {partner.title && (
                    <p className="text-muted-foreground">{partner.title}</p>
                  )}
                  <Badge variant={getRoleBadgeVariant(partner.role)} className="mt-2">
                    {getRoleLabel(partner.role)}
                  </Badge>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t">
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <a href={`mailto:${partner.email}`} className="hover:underline text-primary">
                    {partner.email}
                  </a>
                </div>
                {partner.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span>{partner.phone}</span>
                  </div>
                )}
                {partner.company && (
                  <div className="flex items-center gap-2 text-sm">
                    <Building className="h-4 w-4 text-muted-foreground" />
                    <span>{partner.company}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>Joined {format(new Date(partner.createdAt), 'MMM d, yyyy')}</span>
                </div>
              </div>

              {partner.bio && (
                <div className="pt-4 border-t">
                  <h3 className="text-sm font-medium mb-2">Bio</h3>
                  <p className="text-sm text-muted-foreground">{partner.bio}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-5 w-5" />
                Branding & Visibility
              </CardTitle>
              <CardDescription>
                Manage how this partner appears on the public website
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  {partner.branding?.approvedForDisplay ? (
                    <Eye className="h-5 w-5 text-green-600" />
                  ) : (
                    <EyeOff className="h-5 w-5 text-muted-foreground" />
                  )}
                  <div>
                    <Label htmlFor="visibility-toggle" className="text-base font-medium">
                      Public Visibility
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {partner.branding?.approvedForDisplay 
                        ? "This partner is visible on the public website" 
                        : "This partner is hidden from the public website"}
                    </p>
                  </div>
                </div>
                <Switch
                  id="visibility-toggle"
                  checked={partner.branding?.approvedForDisplay ?? false}
                  onCheckedChange={(checked) => 
                    toggleVisibilityMutation.mutate({ id: partner.id, approvedForDisplay: checked })
                  }
                  disabled={toggleVisibilityMutation.isPending}
                  data-testid="switch-partner-visibility"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Image className="h-4 w-4 text-muted-foreground" />
                    <h3 className="font-medium">Logo</h3>
                  </div>
                  {partner.branding?.logoUrl ? (
                    <div className="space-y-2">
                      <img 
                        src={partner.branding.logoUrl} 
                        alt="Partner logo" 
                        className="max-w-[200px] max-h-[100px] object-contain rounded"
                        data-testid="img-partner-logo"
                      />
                      <Badge variant="secondary">
                        <Eye className="h-3 w-3 mr-1" />
                        Uploaded
                      </Badge>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No logo uploaded</p>
                  )}
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    <h3 className="font-medium">Social Links</h3>
                  </div>
                  {socialLinks.length > 0 ? (
                    <div className="space-y-2">
                      {socialLinks.map((link) => (
                        <a
                          key={link.label}
                          href={link.url!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-sm text-primary hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          {link.label}
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No social links added</p>
                  )}
                </div>
              </div>

              <div className="p-4 border rounded-lg bg-muted/30">
                <h3 className="font-medium mb-2">Partner Portal Access</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  This partner can manage their own branding and profile through their portal.
                </p>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Self-display enabled:</span>
                  <Badge variant={partner.branding?.displayOnWebsite ? "secondary" : "outline"}>
                    {partner.branding?.displayOnWebsite ? "Yes" : "No"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PortalLayout>
  );
}
