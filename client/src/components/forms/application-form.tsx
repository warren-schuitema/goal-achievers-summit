import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { events2026 } from "@/lib/constants";

const applicationSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(10, "Please enter a valid phone number"),
  company: z.string().optional(),
  title: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  bio: z.string().min(50, "Bio must be at least 50 characters"),
  socialLinks: z.string().optional(),
  message: z.string().optional(),
  selectedEvents: z.array(z.string()).min(1, "Please select at least one event"),
  agreeToTerms: z.boolean().refine((val) => val === true, "You must agree to the terms"),
});

type ApplicationFormValues = z.infer<typeof applicationSchema>;

interface ApplicationFormProps {
  type: "speaker" | "exhibitor" | "vendor" | "partner";
}

export function ApplicationForm({ type }: ApplicationFormProps) {
  const { toast } = useToast();

  const form = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      company: "",
      title: "",
      website: "",
      bio: "",
      socialLinks: "",
      message: "",
      selectedEvents: [],
      agreeToTerms: false,
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: ApplicationFormValues) => {
      const response = await apiRequest("POST", "/api/applications", {
        ...data,
        applicationType: type,
        selectedEvents: data.selectedEvents.join(","),
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Application submitted!",
        description: "We'll review your application and get back to you soon.",
      });
      form.reset();
    },
    onError: () => {
      toast({
        title: "Something went wrong",
        description: "Please try again later.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ApplicationFormValues) => {
    mutation.mutate(data);
  };

  const typeLabels = {
    speaker: "Speaker",
    exhibitor: "Exhibitor",
    vendor: "Vendor",
    partner: "Partner/Sponsor",
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>First Name *</FormLabel>
                <FormControl>
                  <Input placeholder="John" {...field} data-testid="input-app-firstname" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Last Name *</FormLabel>
                <FormControl>
                  <Input placeholder="Doe" {...field} data-testid="input-app-lastname" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email *</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="john@example.com" {...field} data-testid="input-app-email" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone *</FormLabel>
                <FormControl>
                  <Input type="tel" placeholder="(555) 123-4567" {...field} data-testid="input-app-phone" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="company"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Company/Organization</FormLabel>
                <FormControl>
                  <Input placeholder="Your Company" {...field} data-testid="input-app-company" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title/Position</FormLabel>
                <FormControl>
                  <Input placeholder="CEO, Speaker, etc." {...field} data-testid="input-app-title" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="website"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Website</FormLabel>
              <FormControl>
                <Input type="url" placeholder="https://yourwebsite.com" {...field} data-testid="input-app-website" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="bio"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bio/Description *</FormLabel>
              <FormControl>
                <Textarea
                  placeholder={
                    type === "speaker"
                      ? "Tell us about your speaking experience, expertise, and what makes you uniquely qualified..."
                      : "Tell us about your organization and what you bring to the Summit..."
                  }
                  className="min-h-[150px] resize-none"
                  {...field}
                  data-testid="input-app-bio"
                />
              </FormControl>
              <FormDescription>Minimum 50 characters</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="socialLinks"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Social Media Links</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="LinkedIn, Twitter, Instagram, etc. (one per line)"
                  className="min-h-[80px] resize-none"
                  {...field}
                  data-testid="input-app-social"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="selectedEvents"
          render={() => (
            <FormItem>
              <FormLabel>Select Events *</FormLabel>
              <FormDescription>
                Choose the events you're interested in
              </FormDescription>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                {events2026.map((event) => (
                  <FormField
                    key={event.id}
                    control={form.control}
                    name="selectedEvents"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-3 space-y-0 p-3 rounded-lg border border-border hover-elevate">
                        <FormControl>
                          <Checkbox
                            checked={field.value?.includes(event.id)}
                            onCheckedChange={(checked) => {
                              const current = field.value || [];
                              if (checked) {
                                field.onChange([...current, event.id]);
                              } else {
                                field.onChange(current.filter((id) => id !== event.id));
                              }
                            }}
                            data-testid={`checkbox-event-${event.id}`}
                          />
                        </FormControl>
                        <div className="leading-none">
                          <FormLabel className="font-medium cursor-pointer">
                            {event.city}, {event.state}
                          </FormLabel>
                          <p className="text-xs text-muted-foreground mt-1">{event.date}</p>
                        </div>
                      </FormItem>
                    )}
                  />
                ))}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Additional Information</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Anything else you'd like us to know?"
                  className="min-h-[100px] resize-none"
                  {...field}
                  data-testid="input-app-message"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="agreeToTerms"
          render={({ field }) => (
            <FormItem className="flex items-start space-x-3 space-y-0">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  data-testid="checkbox-terms"
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel className="cursor-pointer">
                  I agree to the terms and conditions *
                </FormLabel>
                <FormDescription>
                  By submitting this application, you agree to our application review process and communication policies.
                </FormDescription>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          className="w-full bg-gold-dark hover:bg-gold-dark/90 text-white"
          disabled={mutation.isPending}
          data-testid="button-app-submit"
        >
          {mutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Submitting...
            </>
          ) : (
            `Submit ${typeLabels[type]} Application`
          )}
        </Button>
      </form>
    </Form>
  );
}
