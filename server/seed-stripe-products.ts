import { getUncachableStripeClient } from './stripeClient';
import { db } from './db';
import { events } from '../shared/schema';

interface EventData {
  slug: string;
  name: string;
  city: string;
  eventType: 'regional' | 'main';
  founderPrice: string;
  earlyBirdPrice: string;
  standardPrice: string;
}

const PRICING_TIERS = ['founders', 'early_bird', 'standard'] as const;

const TIER_LABELS: Record<typeof PRICING_TIERS[number], string> = {
  founders: "Founder's Rate",
  early_bird: "Early Bird",
  standard: "Standard"
};

async function seedStripeProducts() {
  console.log('Starting Stripe product seeding...');
  
  const stripe = await getUncachableStripeClient();
  
  const allEvents = await db.select().from(events);
  
  if (allEvents.length === 0) {
    console.log('No events found in database. Please seed events first.');
    return;
  }
  
  console.log(`Found ${allEvents.length} events. Creating ${allEvents.length * 3} products...`);
  
  const createdProducts: Array<{
    eventSlug: string;
    tier: string;
    productId: string;
    priceId: string;
    amount: number;
  }> = [];
  
  for (const event of allEvents) {
    const eventData: EventData = {
      slug: event.slug,
      name: event.name,
      city: event.city,
      eventType: event.eventType as 'regional' | 'main',
      founderPrice: event.founderPrice,
      earlyBirdPrice: event.earlyBirdPrice,
      standardPrice: event.standardPrice,
    };
    
    const prices = {
      founders: parseFloat(eventData.founderPrice),
      early_bird: parseFloat(eventData.earlyBirdPrice),
      standard: parseFloat(eventData.standardPrice),
    };
    
    for (const tier of PRICING_TIERS) {
      const productName = `Goal Achievers Summit ${eventData.city} 2026 - ${TIER_LABELS[tier]}`;
      const productDescription = `${TIER_LABELS[tier]} ticket for Goal Achievers Summit ${eventData.city} 2026`;
      
      const existingProducts = await stripe.products.search({
        query: `metadata["event_slug"]:"${eventData.slug}" AND metadata["pricing_tier"]:"${tier}"`
      });
      
      if (existingProducts.data.length > 0) {
        console.log(`Product already exists: ${productName}`);
        
        const existingPrices = await stripe.prices.list({
          product: existingProducts.data[0].id,
          active: true,
          limit: 1
        });
        
        if (existingPrices.data.length > 0) {
          createdProducts.push({
            eventSlug: eventData.slug,
            tier,
            productId: existingProducts.data[0].id,
            priceId: existingPrices.data[0].id,
            amount: existingPrices.data[0].unit_amount! / 100
          });
        }
        continue;
      }
      
      console.log(`Creating product: ${productName}`);
      
      const product = await stripe.products.create({
        name: productName,
        description: productDescription,
        metadata: {
          event_slug: eventData.slug,
          event_city: eventData.city,
          event_type: eventData.eventType,
          pricing_tier: tier,
          year: '2026'
        }
      });
      
      const priceAmount = Math.round(prices[tier] * 100);
      
      const price = await stripe.prices.create({
        product: product.id,
        unit_amount: priceAmount,
        currency: 'usd',
        metadata: {
          event_slug: eventData.slug,
          pricing_tier: tier
        }
      });
      
      createdProducts.push({
        eventSlug: eventData.slug,
        tier,
        productId: product.id,
        priceId: price.id,
        amount: prices[tier]
      });
      
      console.log(`Created: ${productName} - $${prices[tier]} (${price.id})`);
    }
  }
  
  console.log('\n=== Summary ===');
  console.log(`Total products created/found: ${createdProducts.length}`);
  console.log('\nProduct/Price mapping:');
  
  for (const p of createdProducts) {
    console.log(`  ${p.eventSlug} / ${p.tier}: ${p.priceId} ($${p.amount})`);
  }
  
  console.log('\nStripe product seeding complete!');
  console.log('Products will sync to database via webhooks.');
}

seedStripeProducts()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Error seeding products:', error);
    process.exit(1);
  });
