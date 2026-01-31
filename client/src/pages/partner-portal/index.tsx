import { useParams, Redirect } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { PortalLayout } from "@/components/layout/portal-layout";
import { partnerPortalLinks } from "@/lib/constants";
import { Loader2 } from "lucide-react";

import DashboardPage from "./dashboard";
import BrandingPage from "./branding";
import AccountSettingsPage from "./account-settings";
import MaterialsPage from "./materials";

interface UserProfile {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    phone?: string;
    company?: string;
    title?: string;
    bio?: string;
    headshotUrl?: string;
  };
}

export default function PartnerPortalRouter() {
  const params = useParams<{ page?: string }>();
  
  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ['/api/auth/me'],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-gold-dark" data-testid="loading-spinner" />
      </div>
    );
  }

  if (!profile?.user) {
    return <Redirect to="/login" />;
  }

  if (!["exhibitor", "vendor", "partner"].includes(profile.user.role)) {
    return <Redirect to="/" />;
  }

  const roleLabel = profile.user.role === "exhibitor" ? "Exhibitor" : 
                    profile.user.role === "vendor" ? "Vendor" : "Partner";

  const user = {
    name: `${profile.user.firstName} ${profile.user.lastName}`,
    email: profile.user.email,
    imageUrl: profile.user.headshotUrl,
    role: roleLabel,
  };

  const page = params.page || "";
  
  let content;
  switch (page) {
    case "":
      content = <DashboardPage profile={profile} />;
      break;
    case "branding":
      content = <BrandingPage profile={profile} />;
      break;
    case "account-settings":
      content = <AccountSettingsPage profile={profile} />;
      break;
    case "materials":
      content = <MaterialsPage profile={profile} />;
      break;
    default:
      content = <DashboardPage profile={profile} />;
  }

  return (
    <PortalLayout 
      title="Partner Portal" 
      navItems={partnerPortalLinks} 
      user={user}
    >
      {content}
    </PortalLayout>
  );
}
