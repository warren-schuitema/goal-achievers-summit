import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Loader2, Calendar, MapPin, CheckCircle, AlertCircle, Gift, CreditCard, ArrowLeft } from "lucide-react";
import { calculateTicketTier, getTicketPrice, getTicketTierLabel, type Event } from "@shared/schema";
import { formatDateUTC } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";

// Helper function to format time for display (e.g., "09:00" -> "9:00 AM")
function formatTimeForDisplay(time: string | null | undefined): string | null {
  if (!time) return null;
  const [hours, minutes] = time.split(':').map(Number);
  if (isNaN(hours) || isNaN(minutes)) return null;
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  return `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`;
}

const checkoutFormSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(50, "First name too long"),
  lastName: z.string().min(1, "Last name is required").max(50, "Last name too long"),
  email: z.string().email("Invalid email address"),
  speakerCode: z.string().optional(),
});

type CheckoutFormData = z.infer<typeof checkoutFormSchema>;

interface CodeValidationResult {
  valid: boolean;
  hasFreeTicketsAvailable?: boolean;
  remainingFreeTickets?: number;
  totalAllocation?: number;
  usedAllocation?: number;
  speakerName?: string;
  message: string;
  // New fields for event-specific promo codes
  isFreeTicket?: boolean;
  isPromoCode?: boolean;
  speakerCode?: string;
}

interface ChallengeResponse {
  challengeId: string;
  question: string;
}

export default function Checkout() {
  const { slug } = useParams<{ slug: string }>();
  const [, setLocation] = useLocation();
  const [codeValidation, setCodeValidation] = useState<CodeValidationResult | null>(null);
  const [isValidatingCode, setIsValidatingCode] = useState(false);
  const [challenge, setChallenge] = useState<ChallengeResponse | null>(null);
  const [challengeAnswer, setChallengeAnswer] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const { data: event, isLoading: eventLoading, error: eventError } = useQuery<Event>({
    queryKey: ['/api/events', slug],
    enabled: !!slug,
  });

  const form = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      speakerCode: "",
    },
  });

  const speakerCode = form.watch("speakerCode");

  const currentTier = event?.startDate 
    ? calculateTicketTier(new Date(event.startDate)) 
    : "standard";

  const basePrice = event ? getTicketPrice(event, currentTier) : 0;
  const tierLabel = getTicketTierLabel(currentTier);

  const effectivePrice = codeValidation?.valid && codeValidation.hasFreeTicketsAvailable 
    ? 0 
    : basePrice;

  useEffect(() => {
    const validateCode = async () => {
      if (!speakerCode || speakerCode.length < 3 || !event) {
        setCodeValidation(null);
        return;
      }

      setIsValidatingCode(true);
      try {
        // First, try the new event-specific promo code format (SPEAKERNAME-EVENTSLUG-YEAR)
        const promoResponse = await apiRequest("POST", "/api/checkout/validate-promo", {
          promoCode: speakerCode.toUpperCase(),
          eventId: event.id,
        });
        const promoResult = await promoResponse.json();
        
        if (promoResult.valid) {
          // Found a valid event-specific promo code
          setCodeValidation({
            valid: true,
            hasFreeTicketsAvailable: promoResult.isFreeTicket,
            remainingFreeTickets: promoResult.remainingRedemptions,
            totalAllocation: promoResult.maxRedemptions,
            usedAllocation: promoResult.timesRedeemed,
            speakerName: promoResult.speakerName,
            message: promoResult.message,
            isFreeTicket: promoResult.isFreeTicket,
            isPromoCode: true,
            speakerCode: promoResult.speakerCode,
          });
          return;
        }

        // Fall back to the legacy speaker code validation
        const response = await apiRequest("POST", "/api/checkout/validate-code", {
          speakerCode: speakerCode.toUpperCase(),
          eventId: event.id,
        });
        const result: CodeValidationResult = await response.json();
        setCodeValidation(result);
      } catch (error) {
        console.error("Error validating code:", error);
        setCodeValidation({ valid: false, message: "Error validating code" });
      } finally {
        setIsValidatingCode(false);
      }
    };

    const debounce = setTimeout(validateCode, 500);
    return () => clearTimeout(debounce);
  }, [speakerCode, event]);

  useEffect(() => {
    const fetchChallenge = async () => {
      try {
        const response = await fetch("/api/stripe/checkout-challenge");
        const data: ChallengeResponse = await response.json();
        setChallenge(data);
      } catch (error) {
        console.error("Error fetching challenge:", error);
      }
    };
    fetchChallenge();
  }, []);

  // Check if this is an online/webinar event (free registration)
  const isOnlineEvent = event?.eventType === 'online';

  const handleSubmit = async (data: CheckoutFormData) => {
    if (!event) return;

    setIsProcessing(true);
    try {
      // Check if this is an online event (free, no payment required)
      if (isOnlineEvent) {
        const onlineResponse = await apiRequest("POST", "/api/checkout/online-registration", {
          eventId: event.id,
          buyerFirstName: data.firstName.trim(),
          buyerLastName: data.lastName.trim(),
          buyerEmail: data.email.trim(),
        });

        const onlineResult = await onlineResponse.json();

        if (onlineResult.success) {
          setSuccessMessage(onlineResult.message || "Registration successful! Check your email for the Zoom link.");
          setIsProcessing(false);
          return;
        } else {
          throw new Error(onlineResult.error || "Failed to process registration");
        }
      }

      // Check if this is a free registration via event-specific promo code
      if (codeValidation?.isPromoCode && codeValidation?.isFreeTicket) {
        // Use the free registration endpoint (bypasses Stripe entirely)
        const freeResponse = await apiRequest("POST", "/api/checkout/free-registration", {
          promoCode: data.speakerCode?.toUpperCase(),
          eventId: event.id,
          buyerFirstName: data.firstName.trim(),
          buyerLastName: data.lastName.trim(),
          buyerEmail: data.email.trim(),
          quantity: 1,
        });

        const freeResult = await freeResponse.json();

        if (freeResult.success) {
          setSuccessMessage(freeResult.message || "Your free ticket has been confirmed!");
          setIsProcessing(false);
          return;
        } else {
          throw new Error(freeResult.error || "Failed to process free registration");
        }
      }

      // For paid tickets, proceed with Stripe checkout
      if (!challenge) {
        alert("Please complete the verification question.");
        setIsProcessing(false);
        return;
      }

      const intentResponse = await apiRequest("POST", "/api/stripe/checkout-intent", {
        eventId: event.id,
        ticketTier: currentTier,
        challengeId: challenge.challengeId,
        challengeAnswer: parseInt(challengeAnswer),
      });

      if (!intentResponse.ok) {
        const error = await intentResponse.json();
        alert(error.error || "Failed to verify. Please try again.");
        const refreshResponse = await fetch("/api/stripe/checkout-challenge");
        const newChallenge: ChallengeResponse = await refreshResponse.json();
        setChallenge(newChallenge);
        setChallengeAnswer("");
        setIsProcessing(false);
        return;
      }

      const { intentToken } = await intentResponse.json();

      const buyerName = `${data.firstName.trim()} ${data.lastName.trim()}`;
      
      const checkoutResponse = await apiRequest("POST", "/api/stripe/create-checkout-session", {
        eventId: event.id,
        ticketTier: currentTier,
        quantity: 1,
        buyerEmail: data.email.trim(),
        buyerName,
        speakerCode: data.speakerCode?.toUpperCase() || "",
        intentToken,
      });

      const result = await checkoutResponse.json();

      if (result.success) {
        setSuccessMessage(result.message || "Your free ticket has been confirmed!");
        setIsProcessing(false);
      } else if (result.url) {
        window.location.href = result.url;
      } else {
        throw new Error(result.error || "Failed to process checkout");
      }
    } catch (error) {
      console.error("Checkout error:", error);
      alert("An error occurred during checkout. Please try again.");
      const refreshResponse = await fetch("/api/stripe/checkout-challenge");
      const newChallenge: ChallengeResponse = await refreshResponse.json();
      setChallenge(newChallenge);
      setChallengeAnswer("");
      setIsProcessing(false);
    }
  };

  if (eventLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  if (eventError || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Event Not Found</h2>
            <p className="text-muted-foreground mb-4">The event you're looking for doesn't exist or is no longer available.</p>
            <Button onClick={() => setLocation("/events")} data-testid="button-back-events">
              View All Events
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (successMessage) {
    return (
      <div className="min-h-screen bg-background py-12 px-4">
        <div className="max-w-lg mx-auto">
          <Card>
            <CardContent className="pt-8 pb-8 text-center">
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Registration Complete</h2>
              <p className="text-muted-foreground mb-6">{successMessage}</p>
              <div className="bg-muted/50 rounded-lg p-4 mb-6 text-left">
                <p className="font-medium">{event.name}</p>
                <p className="text-sm text-muted-foreground">
                  {isOnlineEvent ? "Online Webinar" : `${event.city}, ${event.state}`} • {formatDateUTC(event.startDate)}
                  {event.startTime && ` at ${formatTimeForDisplay(event.startTime)}`}
                  {event.startTime && event.endTime && ` - ${formatTimeForDisplay(event.endTime)}`}
                  {isOnlineEvent && event.startTime && ' EST'}
                </p>
              </div>
              <div className="flex gap-3 justify-center">
                <Button variant="outline" onClick={() => setLocation(`/events/${slug}`)} data-testid="button-view-event">
                  View Event
                </Button>
                <Button onClick={() => setLocation("/events")} data-testid="button-browse-events">
                  Browse More Events
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <Button 
          variant="ghost" 
          className="mb-6" 
          onClick={() => setLocation(`/events/${slug}`)}
          data-testid="button-back"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Event
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Complete Your Registration</CardTitle>
                <CardDescription>Enter your details to secure your spot at {event.name}</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>First Name</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="John" 
                                {...field} 
                                data-testid="input-first-name"
                              />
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
                            <FormLabel>Last Name</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="Doe" 
                                {...field} 
                                data-testid="input-last-name"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address</FormLabel>
                          <FormControl>
                            <Input 
                              type="email"
                              placeholder="john@example.com" 
                              {...field} 
                              data-testid="input-email"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Hide promo code field for online events (they're always free) */}
                    {!isOnlineEvent && (
                      <>
                        <Separator />

                        <FormField
                          control={form.control}
                          name="speakerCode"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Speaker Promotion Code (Optional)</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input 
                                    placeholder="Enter code if you have one"
                                    {...field}
                                    onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                                    data-testid="input-speaker-code"
                                  />
                                  {isValidatingCode && (
                                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                                  )}
                                </div>
                              </FormControl>
                              {codeValidation && (
                                <div className={`text-sm mt-2 flex items-start gap-2 ${codeValidation.valid ? 'text-green-600' : 'text-destructive'}`}>
                                  {codeValidation.valid ? (
                                    codeValidation.hasFreeTicketsAvailable ? (
                                      <Gift className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                    ) : (
                                      <CheckCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                    )
                                  ) : (
                                    <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                  )}
                                  <span>{codeValidation.message}</span>
                                </div>
                              )}
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </>
                    )}

                    <Separator />

                    {/* Free online event message */}
                    {isOnlineEvent && (
                      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                        <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                          <Gift className="h-5 w-5" />
                          <span className="font-medium">FREE Online Event</span>
                        </div>
                        <p className="text-sm text-blue-600 dark:text-blue-500 mt-1">
                          Register below to receive the Zoom link via email. No payment required.
                        </p>
                      </div>
                    )}

                    {/* Only show challenge verification for paid tickets (not online events, not promo codes) */}
                    {!isOnlineEvent && !(codeValidation?.isPromoCode && codeValidation?.isFreeTicket) && challenge && (
                      <div className="bg-muted/50 rounded-lg p-4">
                        <Label className="text-sm font-medium">Security Verification</Label>
                        <p className="text-sm text-muted-foreground mb-2">{challenge.question}</p>
                        <Input
                          type="number"
                          value={challengeAnswer}
                          onChange={(e) => setChallengeAnswer(e.target.value)}
                          placeholder="Your answer"
                          className="max-w-[120px]"
                          data-testid="input-challenge-answer"
                        />
                      </div>
                    )}

                    {/* Free ticket confirmation message for promo codes */}
                    {codeValidation?.isPromoCode && codeValidation?.isFreeTicket && (
                      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                        <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                          <Gift className="h-5 w-5" />
                          <span className="font-medium">Free Ticket - No Payment Required</span>
                        </div>
                        <p className="text-sm text-green-600 dark:text-green-500 mt-1">
                          Your promo code entitles you to a free ticket. Click below to complete your registration.
                        </p>
                      </div>
                    )}

                    <Button 
                      type="submit" 
                      className="w-full" 
                      size="lg"
                      disabled={isProcessing || (!isOnlineEvent && !(codeValidation?.isPromoCode && codeValidation?.isFreeTicket) && !challengeAnswer)}
                      data-testid="button-submit-checkout"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Processing...
                        </>
                      ) : isOnlineEvent ? (
                        <>
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Register for Free Event
                        </>
                      ) : codeValidation?.isPromoCode && codeValidation?.isFreeTicket ? (
                        <>
                          <Gift className="mr-2 h-4 w-4" />
                          Complete Free Registration
                        </>
                      ) : effectivePrice === 0 ? (
                        <>
                          <Gift className="mr-2 h-4 w-4" />
                          Claim Free Ticket
                        </>
                      ) : (
                        <>
                          <CreditCard className="mr-2 h-4 w-4" />
                          Proceed to Payment - ${effectivePrice.toFixed(2)}
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card className="sticky top-8">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold">{event.name}</h3>
                  {isOnlineEvent ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                      <CheckCircle className="h-3 w-3" />
                      <span>Online Webinar</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                      <MapPin className="h-3 w-3" />
                      <span>{event.city}, {event.state}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    <span>
                      {formatDateUTC(event.startDate, "weekdayFull")}
                      {event.startTime && ` at ${formatTimeForDisplay(event.startTime)}`}
                      {event.startTime && event.endTime && ` - ${formatTimeForDisplay(event.endTime)}`}
                      {isOnlineEvent && event.startTime && ' EST'}
                    </span>
                  </div>
                  {!isOnlineEvent && event.venue && (
                    <p className="text-sm text-muted-foreground mt-1">{event.venue}</p>
                  )}
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Ticket Type</span>
                    <Badge variant="secondary">{isOnlineEvent ? "Online Access" : tierLabel}</Badge>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Quantity</span>
                    <span>1</span>
                  </div>
                  {!isOnlineEvent && (
                    <>
                      <div className="flex justify-between text-sm">
                        <span>Price per ticket</span>
                        <span>${basePrice.toFixed(2)}</span>
                      </div>
                      {codeValidation?.valid && codeValidation.hasFreeTicketsAvailable && (
                        <div className="flex justify-between text-sm text-green-600">
                          <span>Speaker Code Discount</span>
                          <span>-${basePrice.toFixed(2)}</span>
                        </div>
                      )}
                    </>
                  )}
                </div>

                <Separator />

                <div className="flex justify-between font-semibold text-lg">
                  <span>Total</span>
                  <span className={(isOnlineEvent || effectivePrice === 0) ? "text-green-600" : ""}>
                    {isOnlineEvent || effectivePrice === 0 ? "FREE" : `$${effectivePrice.toFixed(2)}`}
                  </span>
                </div>

                {codeValidation?.valid && codeValidation.hasFreeTicketsAvailable && (
                  <div className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 rounded-lg p-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Gift className="h-4 w-4" />
                      <span className="font-medium">Free ticket with speaker code</span>
                    </div>
                    {codeValidation.speakerName && (
                      <p className="text-xs mt-1 opacity-80">
                        Courtesy of {codeValidation.speakerName}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
