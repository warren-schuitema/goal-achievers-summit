import { getUncachableStripeClient } from './stripeClient';
import { db } from './db';
import { eventSpeakers, speakers, events } from '../shared/schema';
import { eq, and } from 'drizzle-orm';

interface CreatePromoCodeResult {
  success: boolean;
  couponId?: string;
  promotionCodeId?: string;
  promotionCode?: string;
  maxRedemptions?: number;
  error?: string;
}

export async function createSpeakerPromoCode(
  speakerId: string,
  eventId: string
): Promise<CreatePromoCodeResult> {
  try {
    const stripe = await getUncachableStripeClient();

    const [speaker] = await db.select().from(speakers).where(eq(speakers.id, speakerId));
    if (!speaker) {
      return { success: false, error: 'Speaker not found' };
    }

    const [event] = await db.select().from(events).where(eq(events.id, eventId));
    if (!event) {
      return { success: false, error: 'Event not found' };
    }

    const maxRedemptions = event.eventType === 'main' ? 25 : 15;
    
    const promoCodeString = `${speaker.speakerCode}-${event.slug}`.toUpperCase();

    const existingPromoCodes = await stripe.promotionCodes.list({
      code: promoCodeString,
      limit: 1,
    });

    if (existingPromoCodes.data.length > 0) {
      const existing = existingPromoCodes.data[0] as any;
      return {
        success: true,
        couponId: typeof existing.coupon === 'string' ? existing.coupon : existing.coupon?.id,
        promotionCodeId: existing.id,
        promotionCode: existing.code,
        maxRedemptions: existing.max_redemptions || maxRedemptions,
      };
    }

    // Get event-specific Stripe products to restrict the coupon
    const stripeProducts = await stripe.products.list({
      limit: 100,
      active: true,
    });

    const eventProducts = stripeProducts.data.filter(
      (p) => p.metadata?.event_slug === event.slug
    );

    // Require event-specific products to exist for proper scoping
    if (eventProducts.length === 0) {
      return { 
        success: false, 
        error: `No Stripe products found for event ${event.slug}. Please run the Stripe product seeding script.` 
      };
    }

    // Create coupon with product restriction
    const couponParams: any = {
      percent_off: 100,
      duration: 'forever',
      name: `Speaker Free Ticket - ${speaker.speakerCode} - ${event.name}`,
      metadata: {
        speakerId: speaker.id,
        speakerCode: speaker.speakerCode,
        eventId: event.id,
        eventSlug: event.slug,
      },
      // Restrict coupon to event-specific products only
      applies_to: {
        products: eventProducts.map((p) => p.id),
      },
    };

    const coupon = await stripe.coupons.create(couponParams);

    const promotionCode = await stripe.promotionCodes.create({
      coupon: coupon.id,
      code: promoCodeString,
      max_redemptions: maxRedemptions,
      metadata: {
        speakerId: speaker.id,
        speakerCode: speaker.speakerCode,
        eventId: event.id,
        eventSlug: event.slug,
        eventType: event.eventType || 'regional',
      },
    } as any);

    return {
      success: true,
      couponId: coupon.id,
      promotionCodeId: promotionCode.id,
      promotionCode: promotionCode.code,
      maxRedemptions,
    };
  } catch (error: any) {
    console.error('Error creating Stripe promo code:', error);
    return {
      success: false,
      error: error.message || 'Failed to create promotion code',
    };
  }
}

export async function getPromoCodeRedemptions(promotionCodeId: string): Promise<number> {
  try {
    const stripe = await getUncachableStripeClient();
    const promotionCode = await stripe.promotionCodes.retrieve(promotionCodeId);
    return promotionCode.times_redeemed || 0;
  } catch (error) {
    console.error('Error getting promo code redemptions:', error);
    return 0;
  }
}

export async function deactivatePromoCode(promotionCodeId: string): Promise<boolean> {
  try {
    const stripe = await getUncachableStripeClient();
    await stripe.promotionCodes.update(promotionCodeId, {
      active: false,
    });
    return true;
  } catch (error) {
    console.error('Error deactivating promo code:', error);
    return false;
  }
}

export async function lookupPromoCodeByCode(code: string): Promise<{
  valid: boolean;
  promotionCodeId?: string;
  couponId?: string;
  maxRedemptions?: number;
  timesRedeemed?: number;
  remainingRedemptions?: number;
  eventSlug?: string;
  speakerCode?: string;
} | null> {
  try {
    const stripe = await getUncachableStripeClient();
    
    const promoCodes = await stripe.promotionCodes.list({
      code: code.toUpperCase(),
      active: true,
      limit: 1,
    });

    if (promoCodes.data.length === 0) {
      return { valid: false };
    }

    const promoCode = promoCodes.data[0] as any;
    const maxRedemptions = promoCode.max_redemptions || 0;
    const timesRedeemed = promoCode.times_redeemed || 0;
    const remainingRedemptions = maxRedemptions - timesRedeemed;

    return {
      valid: remainingRedemptions > 0,
      promotionCodeId: promoCode.id,
      couponId: typeof promoCode.coupon === 'string' ? promoCode.coupon : promoCode.coupon?.id,
      maxRedemptions,
      timesRedeemed,
      remainingRedemptions,
      eventSlug: promoCode.metadata?.eventSlug,
      speakerCode: promoCode.metadata?.speakerCode,
    };
  } catch (error) {
    console.error('Error looking up promo code:', error);
    return null;
  }
}
