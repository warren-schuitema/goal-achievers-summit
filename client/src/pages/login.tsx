import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Eye, EyeOff, Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { apiRequest } from "@/lib/queryClient";
import logoLight from "@assets/Goal_Achievers_Summit_2025_-_Light_1768681808284.png";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function getRedirectPath(role: string | undefined): string {
  if (role === "admin") return "/admin";
  if (role === "speaker") return "/speaker-hub";
  if (role === "exhibitor" || role === "vendor" || role === "partner") return "/partner-portal";
  return "/my-applications";
}

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const { toast } = useToast();

  // Check if user is already logged in
  const { data: profile } = useQuery<{ user?: { role: string; requirePasswordChange?: boolean } }>({
    queryKey: ['/api/auth/me'],
  });

  // Redirect already authenticated users to their dashboard (or password change if required)
  useEffect(() => {
    if (profile?.user) {
      if (profile.user.requirePasswordChange) {
        setLocation("/change-password");
      } else {
        const redirectPath = getRedirectPath(profile.user.role);
        setLocation(redirectPath);
      }
    }
  }, [profile, setLocation]);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginFormValues) => {
      setLoginError(null);
      const response = await apiRequest("POST", "/api/auth/login", data);
      return response.json();
    },
    onSuccess: (data: any) => {
      // Check if user needs to change password first
      if (data.user?.requirePasswordChange) {
        toast({
          title: "Password Change Required",
          description: "Please set a new password to continue.",
        });
        setLocation("/change-password");
        return;
      }
      
      // Determine the redirect path based on role
      const role = data.user?.role;
      const redirectPath = getRedirectPath(role);
      
      // Debug logging for production troubleshooting
      console.log("[Login] User role:", role);
      console.log("[Login] Redirect path:", redirectPath);
      
      toast({
        title: "Welcome back!",
        description: "Redirecting to your dashboard...",
      });
      
      // Navigate to the appropriate portal based on user role
      setLocation(redirectPath);
    },
    onError: (error: any) => {
      const errorMessage = error.message || "Invalid email or password";
      setLoginError(errorMessage);
      toast({
        title: "Login failed",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const onLogin = (data: LoginFormValues) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-block mb-6">
            <img src={logoLight} alt="Goal Achievers Summit" className="h-10 mx-auto dark:block hidden" />
            <img src={logoLight} alt="Goal Achievers Summit" className="h-10 mx-auto dark:hidden invert" />
          </Link>
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>

        <Card className="p-6 md:p-8">
          <div className="space-y-2 mb-6">
            <h1 className="text-2xl font-bold">Welcome Back</h1>
            <p className="text-sm text-muted-foreground">
              Sign in to access your portal
            </p>
          </div>

          {loginError && (
            <div 
              className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-md text-sm text-destructive"
              role="alert"
              data-testid="alert-login-error"
            >
              {loginError}
            </div>
          )}

          <Form {...loginForm}>
            <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
              <FormField
                control={loginForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        {...field}
                        data-testid="input-login-email"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={loginForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          {...field}
                          data-testid="input-login-password"
                        />
                        <button
                          type="button"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex items-center justify-end">
                <Link href="/forgot-password" className="text-sm text-gold-dark dark:text-gold hover:underline">
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                className="w-full bg-gold-dark hover:bg-gold-dark/90 text-white"
                disabled={loginMutation.isPending}
                data-testid="button-login-submit"
              >
                {loginMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
          </Form>

          <div className="mt-8 pt-6 border-t border-border">
            <p className="text-sm text-muted-foreground text-center mb-4">
              Don't have an account? Registration is by invitation only.
            </p>
            <div className="space-y-2">
              <Link href="/speak" className="block">
                <Button variant="outline" className="w-full" data-testid="button-apply-speaker">
                  Apply to Speak
                </Button>
              </Link>
              <div className="flex gap-2">
                <Link href="/exhibit" className="flex-1">
                  <Button variant="ghost" size="sm" className="w-full text-xs" data-testid="button-apply-exhibitor">
                    Exhibit
                  </Button>
                </Link>
                <Link href="/vendor" className="flex-1">
                  <Button variant="ghost" size="sm" className="w-full text-xs" data-testid="button-apply-vendor">
                    Vendor
                  </Button>
                </Link>
                <Link href="/partnerships" className="flex-1">
                  <Button variant="ghost" size="sm" className="w-full text-xs" data-testid="button-apply-partner">
                    Partner
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
