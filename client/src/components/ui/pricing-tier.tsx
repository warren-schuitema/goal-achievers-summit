import { Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface PricingTierProps {
  name: string;
  price: number;
  originalPrice?: number;
  description: string;
  features: string[];
  isPopular?: boolean;
  isDisabled?: boolean;
  ctaText?: string;
  onSelect?: () => void;
}

export function PricingTier({
  name,
  price,
  originalPrice,
  description,
  features,
  isPopular = false,
  isDisabled = false,
  ctaText = "Get Tickets",
  onSelect,
}: PricingTierProps) {
  return (
    <Card
      className={`relative p-6 ${
        isPopular ? "border-gold ring-2 ring-gold/20" : ""
      } ${isDisabled ? "opacity-60" : ""}`}
      data-testid={`pricing-tier-${name.toLowerCase().replace(/\s+/g, "-")}`}
    >
      {isPopular && (
        <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gold text-foreground">
          Most Popular
        </Badge>
      )}

      <div className="space-y-4">
        <div>
          <h3 className="text-xl font-bold">{name}</h3>
          <p className="text-sm text-muted-foreground mt-1">{description}</p>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-bold">${price}</span>
          {originalPrice && originalPrice > price && (
            <span className="text-lg text-muted-foreground line-through">
              ${originalPrice}
            </span>
          )}
        </div>

        <ul className="space-y-3">
          {features.map((feature, index) => (
            <li key={index} className="flex items-start gap-3">
              <Check className="h-5 w-5 text-gold-dark dark:text-gold flex-shrink-0 mt-0.5" />
              <span className="text-sm">{feature}</span>
            </li>
          ))}
        </ul>

        <Button
          className={`w-full ${
            isPopular ? "bg-gold-dark hover:bg-gold-dark/90 text-white" : ""
          }`}
          variant={isPopular ? "default" : "outline"}
          disabled={isDisabled}
          onClick={onSelect}
          data-testid={`button-select-tier-${name.toLowerCase().replace(/\s+/g, "-")}`}
        >
          {isDisabled ? "Not Available" : ctaText}
        </Button>
      </div>
    </Card>
  );
}
