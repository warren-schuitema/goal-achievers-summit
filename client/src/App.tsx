import { useEffect } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

function ScrollToTop() {
  const [location] = useLocation();
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);
  
  return null;
}

import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home";
import AboutPage from "@/pages/about";
import EventsPage from "@/pages/events";
import EventDetailPage from "@/pages/event-detail";
import AgendaPage from "@/pages/agenda";
import SpeakersPage from "@/pages/speakers";
import ContactPage from "@/pages/contact";
import PartnershipsPage from "@/pages/partnerships";
import SpeakPage from "@/pages/speak";
import ExhibitPage from "@/pages/exhibit";
import VendorPage from "@/pages/vendor";
import SponsorPage from "@/pages/sponsor";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import ChangePasswordPage from "@/pages/change-password";
import ForgotPasswordPage from "@/pages/forgot-password";
import ResetPasswordPage from "@/pages/reset-password";
import SpeakerHubDashboard from "@/pages/speaker-hub/index";
import PartnerPortal from "@/pages/partner-portal/index";
import AdminDashboard from "@/pages/admin/index";
import AdminSpeakerDetailPage from "@/pages/admin/speaker-detail";
import AdminPartnerDetailPage from "@/pages/admin/partner-detail";
import MyApplicationsPage from "@/pages/my-applications";
import CheckoutPage from "@/pages/checkout";
import CheckoutSuccessPage from "@/pages/checkout-success";

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/about" component={AboutPage} />
      <Route path="/events" component={EventsPage} />
      <Route path="/events/:slug" component={EventDetailPage} />
      <Route path="/agenda" component={AgendaPage} />
      <Route path="/speakers" component={SpeakersPage} />
      <Route path="/contact" component={ContactPage} />
      <Route path="/partnerships" component={PartnershipsPage} />
      <Route path="/speak" component={SpeakPage} />
      <Route path="/exhibit" component={ExhibitPage} />
      <Route path="/vendor" component={VendorPage} />
      <Route path="/sponsor" component={SponsorPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/change-password" component={ChangePasswordPage} />
      <Route path="/forgot-password" component={ForgotPasswordPage} />
      <Route path="/reset-password" component={ResetPasswordPage} />
      <Route path="/speaker-hub" component={SpeakerHubDashboard} />
      <Route path="/speaker-hub/:page" component={SpeakerHubDashboard} />
      <Route path="/partner-portal" component={PartnerPortal} />
      <Route path="/partner-portal/:page" component={PartnerPortal} />
      <Route path="/admin/speakers/:id" component={AdminSpeakerDetailPage} />
      <Route path="/admin/partners/:id" component={AdminPartnerDetailPage} />
      <Route path="/admin/:page" component={AdminDashboard} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/my-applications" component={MyApplicationsPage} />
      <Route path="/events/:slug/checkout" component={CheckoutPage} />
      <Route path="/checkout/success" component={CheckoutSuccessPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ScrollToTop />
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
