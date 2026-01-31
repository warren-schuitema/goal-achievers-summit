import { Link } from "wouter";
import { ArrowRight, Image, Settings, Download, Building, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";

interface DashboardProps {
  profile: {
    user: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      role: string;
      company?: string;
      title?: string;
      headshotUrl?: string;
    };
  };
}

interface PartnerBranding {
  id: string;
  userId: string;
  logoUrl: string | null;
  websiteUrl: string | null;
  displayOnWebsite: boolean;
  approvedForDisplay: boolean;
}

export default function DashboardPage({ profile }: DashboardProps) {
  const { data: branding } = useQuery<PartnerBranding>({
    queryKey: ['/api/partner/branding'],
  });

  const roleLabel = profile.user.role === "exhibitor" ? "Exhibitor" : 
                    profile.user.role === "vendor" ? "Vendor" : "Partner";

  const quickActions = [
    {
      title: "Logo & Branding",
      description: "Upload your company logo and add social media links",
      icon: Image,
      href: "/partner-portal/branding",
      status: branding?.logoUrl ? "Complete" : "Incomplete",
    },
    {
      title: "Account Settings",
      description: "Update your contact information and company details",
      icon: Settings,
      href: "/partner-portal/account-settings",
    },
    {
      title: "Promotional Materials",
      description: "Download event banners, social graphics, and more",
      icon: Download,
      href: "/partner-portal/materials",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-gold-light flex items-center justify-center">
          {branding?.logoUrl ? (
            <img 
              src={branding.logoUrl} 
              alt="Company logo" 
              className="w-12 h-12 object-contain rounded"
            />
          ) : (
            <Building className="w-8 h-8 text-gold-dark" />
          )}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground" data-testid="text-welcome">
            Welcome, {profile.user.firstName}!
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="secondary" data-testid="badge-role">{roleLabel}</Badge>
            {profile.user.company && (
              <span className="text-muted-foreground" data-testid="text-company">
                {profile.user.company}
              </span>
            )}
          </div>
        </div>
      </div>

      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">Branding Status</h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Logo uploaded</span>
            {branding?.logoUrl ? (
              <Badge variant="default" className="bg-green-600" data-testid="status-logo">Yes</Badge>
            ) : (
              <Badge variant="secondary" data-testid="status-logo">Not yet</Badge>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Display on website</span>
            {branding?.displayOnWebsite ? (
              <Badge variant="default" className="bg-green-600" data-testid="status-display">Enabled</Badge>
            ) : (
              <Badge variant="secondary" data-testid="status-display">Disabled</Badge>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Approved for display</span>
            {branding?.approvedForDisplay ? (
              <Badge variant="default" className="bg-green-600" data-testid="status-approved">Approved</Badge>
            ) : (
              <Badge variant="outline" data-testid="status-approved">Pending Review</Badge>
            )}
          </div>
        </div>
        {!branding?.logoUrl && (
          <div className="mt-4 pt-4 border-t">
            <p className="text-sm text-muted-foreground mb-3">
              Upload your logo to be featured on our website's Event Partners section.
            </p>
            <Link href="/partner-portal/branding">
              <Button data-testid="button-upload-logo">
                Upload Logo
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        )}
      </Card>

      <div>
        <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {quickActions.map((action) => (
            <Link key={action.href} href={action.href}>
              <Card className="p-4 h-full hover-elevate cursor-pointer" data-testid={`card-action-${action.title.toLowerCase().replace(/\s+/g, '-')}`}>
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-gold-light">
                    <action.icon className="h-5 w-5 text-gold-dark" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{action.title}</h3>
                      {action.status && (
                        <Badge 
                          variant={action.status === "Complete" ? "default" : "secondary"}
                          className={action.status === "Complete" ? "bg-green-600" : ""}
                        >
                          {action.status}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {action.description}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      <Card className="p-6 bg-gold-light/30 border-gold-dark/20">
        <h2 className="text-lg font-semibold mb-2">Need Help?</h2>
        <p className="text-muted-foreground mb-4">
          If you have questions about your partnership or need assistance, our team is here to help.
        </p>
        <a href="mailto:info@goalachieverssummit.com">
          <Button variant="outline" data-testid="button-contact-support">
            <ExternalLink className="mr-2 h-4 w-4" />
            Contact Support
          </Button>
        </a>
      </Card>
    </div>
  );
}
