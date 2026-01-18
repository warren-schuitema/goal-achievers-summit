import { useState, useEffect } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Eye, EyeOff, Loader2, ArrowLeft, CheckCircle, XCircle } from "lucide-react";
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

const registerSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const token = searchParams.get("token");
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();

  const { data: invitation, isLoading: validating, error: validationError } = useQuery<{
    valid: boolean;
    email: string;
    role: string;
  }>({
    queryKey: ['/api/auth/validate-invitation', token],
    queryFn: async () => {
      if (!token) throw new Error("No invitation token provided");
      const res = await fetch(`/api/auth/validate-invitation?token=${token}`);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Invalid invitation");
      }
      return res.json();
    },
    enabled: !!token,
    retry: false,
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: invitation?.email || "",
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (invitation?.email) {
      registerForm.setValue("email", invitation.email);
    }
  }, [invitation?.email, registerForm]);

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterFormValues) => {
      const response = await apiRequest("POST", "/api/auth/register", {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: data.password,
        invitationToken: token,
      });
      return response.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Account created!",
        description: "Welcome to Goal Achievers Summit.",
      });
      if (data.user?.role === "admin") {
        setLocation("/admin");
      } else if (data.user?.role === "speaker") {
        setLocation("/speaker-hub");
      } else {
        setLocation("/portal");
      }
    },
    onError: (error: any) => {
      toast({
        title: "Registration failed",
        description: error.message || "Please try again later",
        variant: "destructive",
      });
    },
  });

  const onRegister = (data: RegisterFormValues) => {
    registerMutation.mutate(data);
  };

  const roleLabels: Record<string, string> = {
    speaker: "Speaker",
    exhibitor: "Exhibitor",
    vendor: "Vendor",
    partner: "Partner/Sponsor",
    attendee: "Attendee",
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link href="/" className="inline-block mb-6">
              <img src={logoLight} alt="Goal Achievers Summit" className="h-10 mx-auto dark:block hidden" />
              <img src={logoLight} alt="Goal Achievers Summit" className="h-10 mx-auto dark:hidden invert" />
            </Link>
          </div>

          <Card className="p-6 md:p-8 text-center">
            <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Invitation Required</h1>
            <p className="text-muted-foreground mb-6">
              Registration is by invitation only. If you've applied to become a speaker, exhibitor, vendor, or partner, 
              you'll receive an invitation email once your application is approved.
            </p>
            <div className="space-y-3">
              <Link href="/login">
                <Button className="w-full" variant="outline" data-testid="button-go-login">
                  Already have an account? Sign In
                </Button>
              </Link>
              <Link href="/speak">
                <Button className="w-full bg-gold-dark hover:bg-gold-dark/90 text-white" data-testid="button-apply-speaker">
                  Apply to Speak
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (validating) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gold-dark" />
          <p className="text-muted-foreground">Validating your invitation...</p>
        </div>
      </div>
    );
  }

  if (validationError || !invitation?.valid) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link href="/" className="inline-block mb-6">
              <img src={logoLight} alt="Goal Achievers Summit" className="h-10 mx-auto dark:block hidden" />
              <img src={logoLight} alt="Goal Achievers Summit" className="h-10 mx-auto dark:hidden invert" />
            </Link>
          </div>

          <Card className="p-6 md:p-8 text-center">
            <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Invalid Invitation</h1>
            <p className="text-muted-foreground mb-6">
              {(validationError as Error)?.message || "This invitation link is invalid or has expired. Please contact us if you believe this is an error."}
            </p>
            <div className="space-y-3">
              <Link href="/login">
                <Button className="w-full" variant="outline" data-testid="button-go-login-error">
                  Already have an account? Sign In
                </Button>
              </Link>
              <Link href="/contact">
                <Button className="w-full bg-gold-dark hover:bg-gold-dark/90 text-white" data-testid="button-contact">
                  Contact Us
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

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
          <div className="text-center mb-6">
            <CheckCircle className="h-10 w-10 text-green-500 mx-auto mb-3" />
            <h1 className="text-2xl font-bold">Complete Your Registration</h1>
            <p className="text-sm text-muted-foreground mt-2">
              You've been approved as a <span className="font-medium text-gold-dark">{roleLabels[invitation.role] || invitation.role}</span>
            </p>
          </div>

          <Form {...registerForm}>
            <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={registerForm.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John" {...field} data-testid="input-register-firstname" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={registerForm.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Doe" {...field} data-testid="input-register-lastname" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={registerForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        {...field}
                        disabled
                        className="bg-muted"
                        data-testid="input-register-email"
                      />
                    </FormControl>
                    <p className="text-xs text-muted-foreground">
                      Email is pre-filled from your invitation
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={registerForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Create Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          {...field}
                          data-testid="input-register-password"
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

              <FormField
                control={registerForm.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm Password</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        {...field}
                        data-testid="input-register-confirm"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full bg-gold-dark hover:bg-gold-dark/90 text-white"
                disabled={registerMutation.isPending}
                data-testid="button-register-submit"
              >
                {registerMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  "Complete Registration"
                )}
              </Button>
            </form>
          </Form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Already have an account?{" "}
            <Link href="/login" className="text-gold-dark hover:underline">
              Sign In
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
