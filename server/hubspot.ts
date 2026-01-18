// HubSpot CRM Integration Service
// Uses Replit's HubSpot connector for secure OAuth-based access

import { Client } from '@hubspot/api-client';
import { FilterOperatorEnum } from '@hubspot/api-client/lib/codegen/crm/contacts';
import { AssociationSpecAssociationCategoryEnum } from '@hubspot/api-client/lib/codegen/crm/associations/v4';

let connectionSettings: any;

async function getAccessToken() {
  if (connectionSettings && connectionSettings.settings.expires_at && new Date(connectionSettings.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings.settings.access_token;
  }
  
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=hubspot',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error('HubSpot not connected');
  }
  return accessToken;
}

// WARNING: Never cache this client.
// Access tokens expire, so a new client must be created each time.
export async function getHubSpotClient() {
  const accessToken = await getAccessToken();
  return new Client({ accessToken });
}

// Application status values in HubSpot
export const HUBSPOT_STATUS = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
} as const;

// Sync a new application to HubSpot as a contact
export async function syncApplicationToHubSpot(application: {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  title?: string | null;
  website?: string | null;
  bio?: string | null;
  applicationType: string;
  selectedEvents: string;
  status: string;
}) {
  try {
    const client = await getHubSpotClient();
    
    // Create or update contact in HubSpot
    const properties: Record<string, string> = {
      email: application.email,
      firstname: application.firstName,
      lastname: application.lastName,
      gas_application_id: application.id,
      gas_application_type: application.applicationType,
      gas_application_status: application.status === 'pending' ? HUBSPOT_STATUS.PENDING : application.status,
      gas_selected_events: application.selectedEvents,
    };
    
    if (application.phone) properties.phone = application.phone;
    if (application.company) properties.company = application.company;
    if (application.title) properties.jobtitle = application.title;
    if (application.website) properties.website = application.website;
    if (application.bio) properties.gas_bio = application.bio;
    
    // Try to find existing contact by email first
    try {
      const searchResponse = await client.crm.contacts.searchApi.doSearch({
        filterGroups: [{
          filters: [{
            propertyName: 'email',
            operator: FilterOperatorEnum.Eq,
            value: application.email,
          }]
        }],
        properties: ['email', 'gas_application_id'],
        limit: 1,
      });
      
      if (searchResponse.results.length > 0) {
        // Update existing contact
        const contactId = searchResponse.results[0].id;
        await client.crm.contacts.basicApi.update(contactId, { properties });
        console.log(`[HubSpot] Updated contact ${contactId} for application ${application.id}`);
        return contactId;
      }
    } catch (searchError) {
      // Contact doesn't exist, will create new one
    }
    
    // Create new contact
    const response = await client.crm.contacts.basicApi.create({ properties });
    console.log(`[HubSpot] Created contact ${response.id} for application ${application.id}`);
    return response.id;
    
  } catch (error) {
    console.error('[HubSpot] Error syncing application:', error);
    throw error;
  }
}

// Get all approved applicants from HubSpot
export async function getApprovedApplicants() {
  try {
    const client = await getHubSpotClient();
    
    const searchResponse = await client.crm.contacts.searchApi.doSearch({
      filterGroups: [{
        filters: [{
          propertyName: 'gas_application_status',
          operator: FilterOperatorEnum.Eq,
          value: HUBSPOT_STATUS.APPROVED,
        }]
      }],
      properties: [
        'email',
        'firstname',
        'lastname',
        'gas_application_id',
        'gas_application_type',
        'gas_application_status',
        'gas_selected_events',
        'phone',
        'company',
        'jobtitle',
      ],
      limit: 100,
    });
    
    return searchResponse.results.map(contact => ({
      hubspotId: contact.id,
      email: contact.properties.email,
      firstName: contact.properties.firstname,
      lastName: contact.properties.lastname,
      applicationId: contact.properties.gas_application_id,
      applicationType: contact.properties.gas_application_type,
      status: contact.properties.gas_application_status,
      selectedEvents: contact.properties.gas_selected_events,
      phone: contact.properties.phone,
      company: contact.properties.company,
      title: contact.properties.jobtitle,
    }));
    
  } catch (error) {
    console.error('[HubSpot] Error fetching approved applicants:', error);
    throw error;
  }
}

// Sync ticket purchase to HubSpot as a deal
export async function syncPurchaseToHubSpot(purchase: {
  id: string;
  buyerEmail: string;
  buyerName: string;
  eventId: string;
  quantity: number;
  totalAmount: number;
  speakerCode?: string | null;
  status: string;
}) {
  try {
    const client = await getHubSpotClient();
    
    // Find or create contact for buyer
    let contactId: string | null = null;
    try {
      const searchResponse = await client.crm.contacts.searchApi.doSearch({
        filterGroups: [{
          filters: [{
            propertyName: 'email',
            operator: FilterOperatorEnum.Eq,
            value: purchase.buyerEmail,
          }]
        }],
        properties: ['email'],
        limit: 1,
      });
      
      if (searchResponse.results.length > 0) {
        contactId = searchResponse.results[0].id;
      } else {
        // Create new contact for ticket buyer
        const nameParts = purchase.buyerName.split(' ');
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || '';
        
        const newContact = await client.crm.contacts.basicApi.create({
          properties: {
            email: purchase.buyerEmail,
            firstname: firstName,
            lastname: lastName,
          }
        });
        contactId = newContact.id;
      }
    } catch (contactError) {
      console.error('[HubSpot] Error finding/creating contact for purchase:', contactError);
    }
    
    // Create deal for the purchase
    const dealProperties: Record<string, string> = {
      dealname: `Ticket Purchase - ${purchase.eventId} (${purchase.quantity} tickets)`,
      amount: (purchase.totalAmount / 100).toString(), // Convert cents to dollars
      dealstage: purchase.status === 'completed' ? 'closedwon' : 'appointmentscheduled',
      gas_purchase_id: purchase.id,
      gas_event_id: purchase.eventId,
      gas_ticket_quantity: purchase.quantity.toString(),
    };
    
    if (purchase.speakerCode) {
      dealProperties.gas_speaker_code = purchase.speakerCode;
    }
    
    const deal = await client.crm.deals.basicApi.create({ properties: dealProperties });
    console.log(`[HubSpot] Created deal ${deal.id} for purchase ${purchase.id}`);
    
    // Associate deal with contact if we have one
    if (contactId) {
      try {
        await client.crm.associations.v4.basicApi.create('deals', deal.id, 'contacts', contactId, [{
          associationCategory: AssociationSpecAssociationCategoryEnum.HubspotDefined,
          associationTypeId: 3, // Deal to Contact association
        }]);
        console.log(`[HubSpot] Associated deal ${deal.id} with contact ${contactId}`);
      } catch (assocError) {
        console.error('[HubSpot] Error associating deal with contact:', assocError);
      }
    }
    
    return deal.id;
    
  } catch (error) {
    console.error('[HubSpot] Error syncing purchase:', error);
    throw error;
  }
}

// Get ticket sales by speaker code from HubSpot
export async function getSpeakerCodeSales() {
  try {
    const client = await getHubSpotClient();
    
    const searchResponse = await client.crm.deals.searchApi.doSearch({
      filterGroups: [{
        filters: [{
          propertyName: 'gas_speaker_code',
          operator: FilterOperatorEnum.HasProperty,
        }]
      }],
      properties: [
        'gas_speaker_code',
        'gas_ticket_quantity',
        'amount',
        'gas_event_id',
        'dealstage',
      ],
      limit: 100,
    });
    
    // Group by speaker code
    const salesByCode: Record<string, { totalTickets: number; totalAmount: number; deals: any[] }> = {};
    
    for (const deal of searchResponse.results) {
      const code = deal.properties.gas_speaker_code;
      if (!code) continue;
      
      if (!salesByCode[code]) {
        salesByCode[code] = { totalTickets: 0, totalAmount: 0, deals: [] };
      }
      
      salesByCode[code].totalTickets += parseInt(deal.properties.gas_ticket_quantity || '0', 10);
      salesByCode[code].totalAmount += parseFloat(deal.properties.amount || '0');
      salesByCode[code].deals.push({
        id: deal.id,
        eventId: deal.properties.gas_event_id,
        quantity: deal.properties.gas_ticket_quantity,
        amount: deal.properties.amount,
        stage: deal.properties.dealstage,
      });
    }
    
    return salesByCode;
    
  } catch (error) {
    console.error('[HubSpot] Error fetching speaker code sales:', error);
    throw error;
  }
}

// Sync per-event decisions to HubSpot contact
export async function syncEventDecisionsToHubSpot(
  email: string, 
  eventDecisions: Array<{ eventName: string; city: string; status: string }>
) {
  try {
    const client = await getHubSpotClient();
    
    // Format event decisions as a readable string
    const decisionsString = eventDecisions
      .map(d => `${d.eventName} (${d.city}): ${d.status.charAt(0).toUpperCase() + d.status.slice(1)}`)
      .join('; ');
    
    // Find existing contact by email
    const searchResponse = await client.crm.contacts.searchApi.doSearch({
      filterGroups: [{
        filters: [{
          propertyName: 'email',
          operator: FilterOperatorEnum.Eq,
          value: email,
        }]
      }],
      properties: ['email'],
      limit: 1,
    });
    
    if (searchResponse.results.length > 0) {
      const contactId = searchResponse.results[0].id;
      
      // Update contact with event decisions
      await client.crm.contacts.basicApi.update(contactId, {
        properties: {
          gas_event_decisions: decisionsString,
        }
      });
      
      console.log(`[HubSpot] Updated event decisions for contact ${contactId}: ${decisionsString}`);
      return contactId;
    } else {
      console.log(`[HubSpot] Contact not found for email ${email}, skipping event decision sync`);
      return null;
    }
    
  } catch (error) {
    console.error('[HubSpot] Error syncing event decisions:', error);
    // Don't throw - this is not critical
    return null;
  }
}

// Check if HubSpot is properly configured
export async function isHubSpotConfigured(): Promise<boolean> {
  try {
    await getHubSpotClient();
    return true;
  } catch {
    return false;
  }
}
