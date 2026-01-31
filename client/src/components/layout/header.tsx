import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X, ChevronDown, User, FileText, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { navigationLinks } from "@/lib/constants";
import { useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import logoLight from "@assets/Goal_Achievers_Summit_2025_-_Light_1768681808284.png";

interface UserProfile {
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    role: string;
  };
}

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [location, setLocation] = useLocation();
  
  const { data: profile } = useQuery<UserProfile>({
    queryKey: ['/api/auth/me'],
  });
  
  const isLoggedIn = !!profile?.user;
  
  const handleLogout = async () => {
    try {
      await apiRequest('POST', '/api/auth/logout');
      // Clear the auth cache completely so UI updates immediately
      queryClient.setQueryData(['/api/auth/me'], null);
      await queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      setLocation('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };
  
  const getPortalLink = () => {
    if (!profile?.user) return '/login';
    switch (profile.user.role) {
      case 'admin':
        return '/admin';
      case 'speaker':
        return '/speaker-hub';
      case 'partner':
      case 'exhibitor':
      case 'vendor':
        return '/partner-portal';
      default:
        return '/my-applications';
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
      <div className="max-w-7xl mx-auto px-6 md:px-8">
        <div className="flex h-20 items-center justify-between">
          <Link href="/" className="flex items-center gap-2" data-testid="link-home-logo">
            <img src={logoLight} alt="Goal Achievers Summit" className="h-10 dark:block hidden" />
            <img src={logoLight} alt="Goal Achievers Summit" className="h-10 dark:hidden invert" />
          </Link>

          <nav className="hidden lg:flex items-center gap-1" data-testid="nav-desktop">
            {navigationLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`px-4 py-2 text-sm font-medium transition-colors hover-elevate rounded-md ${
                  location === link.href
                    ? "text-gold-dark dark:text-gold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                data-testid={`link-nav-${link.label.toLowerCase()}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            {isLoggedIn ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2" data-testid="button-user-menu">
                    <User className="w-4 h-4" />
                    {profile?.user?.firstName}
                    <ChevronDown className="w-3 h-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <Link href={getPortalLink()}>
                    <DropdownMenuItem data-testid="link-portal">
                      <User className="w-4 h-4 mr-2" />
                      My Portal
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/my-applications">
                    <DropdownMenuItem data-testid="link-my-applications">
                      <FileText className="w-4 h-4 mr-2" />
                      My Applications
                    </DropdownMenuItem>
                  </Link>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} data-testid="button-logout">
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" data-testid="button-login">
                    Login
                  </Button>
                </Link>
                <Link href="/events">
                  <Button className="bg-gold-dark hover:bg-gold-dark/90 text-white" data-testid="button-register-cta">
                    Register Now
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            className="lg:hidden p-2 rounded-md hover-elevate"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            data-testid="button-mobile-menu"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-border bg-background" data-testid="nav-mobile">
          <nav className="flex flex-col p-4 gap-1">
            {navigationLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`px-4 py-3 text-sm font-medium rounded-md hover-elevate ${
                  location === link.href
                    ? "text-gold-dark dark:text-gold bg-muted"
                    : "text-muted-foreground"
                }`}
                onClick={() => setMobileMenuOpen(false)}
                data-testid={`link-mobile-${link.label.toLowerCase()}`}
              >
                {link.label}
              </Link>
            ))}
            <div className="flex flex-col gap-2 mt-4 pt-4 border-t border-border">
              {isLoggedIn ? (
                <>
                  <Link href={getPortalLink()} onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full gap-2" data-testid="button-mobile-portal">
                      <User className="w-4 h-4" />
                      My Portal
                    </Button>
                  </Link>
                  <Link href="/my-applications" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full gap-2" data-testid="button-mobile-applications">
                      <FileText className="w-4 h-4" />
                      My Applications
                    </Button>
                  </Link>
                  <Button 
                    variant="ghost" 
                    className="w-full gap-2 text-muted-foreground" 
                    onClick={() => { handleLogout(); setMobileMenuOpen(false); }}
                    data-testid="button-mobile-logout"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full" data-testid="button-mobile-login">
                      Login
                    </Button>
                  </Link>
                  <Link href="/events" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full bg-gold-dark hover:bg-gold-dark/90 text-white" data-testid="button-mobile-register">
                      Register Now
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
