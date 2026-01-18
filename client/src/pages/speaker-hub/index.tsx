import { useParams, useLocation, Redirect } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { PortalLayout } from "@/components/layout/portal-layout";
import { speakerHubLinks } from "@/lib/constants";
import { Loader2 } from "lucide-react";

import DashboardPage from "./dashboard";
import AccountSettingsPage from "./account-settings";
import SchedulePage from "./schedule";
import UpdatesPage from "./updates";
import BundlePage from "./bundle";
import CreditedTicketsPage from "./credited-tickets";
import AssetsPage from "./assets";
import PresentationPage from "./presentation";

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
  speakerProfile?: {
    id: string;
    speakerCode: string;
    presentationTitle?: string;
    presentationDescription?: string;
    presentationFile?: string;
    socialLinks?: string;
    speakingTopics?: string;
  };
}

export default function SpeakerHubRouter() {
  const params = useParams<{ page?: string }>();
  const [location] = useLocation();
  
  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ['/api/auth/me'],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-gold-dark" />
      </div>
    );
  }

  if (!profile?.user) {
    return <Redirect to="/login" />;
  }

  if (profile.user.role !== "speaker") {
    return <Redirect to="/" />;
  }

  const user = {
    name: `${profile.user.firstName} ${profile.user.lastName}`,
    email: profile.user.email,
    imageUrl: profile.user.headshotUrl,
    role: "Speaker",
  };

  const page = params.page || "";
  
  let content;
  switch (page) {
    case "":
      content = <DashboardPage profile={profile} />;
      break;
    case "account-settings":
    case "registration":
      content = <AccountSettingsPage profile={profile} />;
      break;
    case "schedule":
      content = <SchedulePage profile={profile} />;
      break;
    case "updates":
      content = <UpdatesPage profile={profile} />;
      break;
    case "bundle":
      content = <BundlePage profile={profile} />;
      break;
    case "credited-tickets":
      content = <CreditedTicketsPage profile={profile} />;
      break;
    case "assets":
      content = <AssetsPage profile={profile} />;
      break;
    case "presentation":
      content = <PresentationPage profile={profile} />;
      break;
    default:
      content = <DashboardPage profile={profile} />;
  }

  return (
    <PortalLayout 
      title="Speaker Hub" 
      navItems={speakerHubLinks} 
      user={user}
    >
      {content}
    </PortalLayout>
  );
}
