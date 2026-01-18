import { useEffect, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

export default function CheckoutSuccess() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const sessionId = new URLSearchParams(search).get("session_id");
  
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const confirmPayment = async () => {
      if (!sessionId) {
        setStatus("error");
        setMessage("No session ID found. Please contact support if you completed a purchase.");
        return;
      }

      try {
        const response = await apiRequest("POST", "/api/stripe/confirm-payment", {
          sessionId,
        });

        const result = await response.json();

        if (result.success) {
          setStatus("success");
          setMessage("Your payment was successful and your ticket has been confirmed.");
        } else {
          setStatus("error");
          setMessage(`Payment status: ${result.status}. Please contact support if you believe this is an error.`);
        }
      } catch (error) {
        console.error("Error confirming payment:", error);
        setStatus("error");
        setMessage("Unable to confirm payment status. Please check your email for confirmation.");
      }
    };

    confirmPayment();
  }, [sessionId]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md">
          <CardContent className="pt-8 pb-8 text-center">
            <Loader2 className="h-12 w-12 animate-spin text-gold mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Confirming Your Payment</h2>
            <p className="text-muted-foreground">Please wait while we verify your purchase...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background py-12 px-4">
        <Card className="max-w-md">
          <CardContent className="pt-8 pb-8 text-center">
            <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="h-8 w-8 text-amber-600" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Payment Status Unknown</h2>
            <p className="text-muted-foreground mb-6">{message}</p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={() => setLocation("/contact")} data-testid="button-contact">
                Contact Support
              </Button>
              <Button onClick={() => setLocation("/events")} data-testid="button-events">
                View Events
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background py-12 px-4">
      <Card className="max-w-md">
        <CardContent className="pt-8 pb-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Thank You!</h2>
          <p className="text-muted-foreground mb-6">{message}</p>
          <p className="text-sm text-muted-foreground mb-6">
            A confirmation email has been sent to your email address with your ticket details.
          </p>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={() => setLocation("/")} data-testid="button-home">
              Go Home
            </Button>
            <Button onClick={() => setLocation("/events")} data-testid="button-browse-events">
              Browse More Events
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
