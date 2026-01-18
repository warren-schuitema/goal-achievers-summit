import { Resend } from "resend";

const OWNER_EMAILS = [
  "phil@goalachieverssummit.com",
  "info@goalachieverssummit.com",
  "warren@goalachieverssummit.com",
];

const FROM_EMAIL = "Goal Achievers Summit <noreply@goalachieverssummit.com>";

interface ApplicationData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  company?: string;
  title?: string;
  website?: string;
  bio?: string;
  socialLinks?: string;
  message?: string;
  selectedEvents: string;
  applicationType: "speaker" | "exhibitor" | "vendor" | "partner";
}

const typeLabels: Record<string, string> = {
  speaker: "Speaker",
  exhibitor: "Exhibitor",
  vendor: "Vendor",
  partner: "Partner/Sponsor",
};

const typeNextSteps: Record<string, string> = {
  speaker: "Our team will review your speaking experience and topics. If approved, you'll receive login credentials to access the Speaker Hub where you can manage your speaker profile and track registrations using your unique speaker code.",
  exhibitor: "Our team will review your application and reach out with exhibitor packages and booth pricing for your selected events.",
  vendor: "Our team will review your application and contact you with vendor booth options and pricing for your selected events.",
  partner: "Our partnerships team will review your inquiry and reach out with customized sponsorship packages tailored to your goals.",
};

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("RESEND_API_KEY not configured - email sending disabled");
    return null;
  }
  return new Resend(apiKey);
}

export async function sendApplicationNotification(data: ApplicationData): Promise<boolean> {
  try {
    const resend = getResendClient();
    if (!resend) {
      console.log("Email sending skipped - no API key configured");
      return false;
    }

    const typeLabel = typeLabels[data.applicationType] || data.applicationType;
    
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #D4AF37 0%, #B8860B 100%); padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">New ${typeLabel} Application</h1>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9;">
          <h2 style="color: #333; border-bottom: 2px solid #D4AF37; padding-bottom: 10px;">Applicant Information</h2>
          
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 10px 0; font-weight: bold; width: 140px;">Name:</td>
              <td style="padding: 10px 0;">${data.firstName} ${data.lastName}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Email:</td>
              <td style="padding: 10px 0;"><a href="mailto:${data.email}">${data.email}</a></td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Phone:</td>
              <td style="padding: 10px 0;">${data.phone || "Not provided"}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Company:</td>
              <td style="padding: 10px 0;">${data.company || "Not provided"}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Title:</td>
              <td style="padding: 10px 0;">${data.title || "Not provided"}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Website:</td>
              <td style="padding: 10px 0;">${data.website ? `<a href="${data.website}">${data.website}</a>` : "Not provided"}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Events:</td>
              <td style="padding: 10px 0;">${data.selectedEvents}</td>
            </tr>
          </table>
          
          <h3 style="color: #333; margin-top: 20px;">Bio/Description</h3>
          <p style="background: white; padding: 15px; border-radius: 5px; border-left: 3px solid #D4AF37;">
            ${data.bio || "Not provided"}
          </p>
          
          ${data.socialLinks ? `
            <h3 style="color: #333; margin-top: 20px;">Social Links</h3>
            <p style="background: white; padding: 15px; border-radius: 5px; border-left: 3px solid #D4AF37;">
              ${data.socialLinks.replace(/\n/g, "<br>")}
            </p>
          ` : ""}
          
          ${data.message ? `
            <h3 style="color: #333; margin-top: 20px;">Additional Information</h3>
            <p style="background: white; padding: 15px; border-radius: 5px; border-left: 3px solid #D4AF37;">
              ${data.message}
            </p>
          ` : ""}
          
          <div style="margin-top: 30px; padding: 20px; background: #fff3cd; border-radius: 5px;">
            <p style="margin: 0; font-weight: bold; color: #856404;">Action Required</p>
            <p style="margin: 10px 0 0 0; color: #856404;">
              Please review this application in the Admin Dashboard and approve or decline accordingly.
            </p>
          </div>
        </div>
        
        <div style="background: #333; color: #999; padding: 15px; text-align: center; font-size: 12px;">
          Goal Achievers Summit 2026 | <a href="https://goalachieverssummit.com" style="color: #D4AF37;">goalachieverssummit.com</a>
        </div>
      </div>
    `;

    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: OWNER_EMAILS,
      subject: `New ${typeLabel} Application: ${data.firstName} ${data.lastName}`,
      html: emailHtml,
    });

    if (result.error) {
      console.error(`[EMAIL ALERT] Failed to send notification email for ${data.email}:`, result.error);
      return false;
    }

    console.log(`Application notification sent to owners for ${data.email} (id: ${result.data?.id})`);
    return true;
  } catch (error) {
    console.error("[EMAIL ALERT] Error sending application notification:", error);
    return false;
  }
}

export async function sendInvitationEmail(data: {
  email: string;
  firstName: string;
  lastName: string;
  applicationType: string;
  invitationToken: string;
  baseUrl: string;
}): Promise<boolean> {
  try {
    const resend = getResendClient();
    if (!resend) {
      console.log("Email sending skipped - no API key configured");
      return false;
    }

    const typeLabel = typeLabels[data.applicationType] || data.applicationType;
    const registrationUrl = `${data.baseUrl}/register?token=${data.invitationToken}`;

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #D4AF37 0%, #B8860B 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">You're Approved!</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Goal Achievers Summit 2026</p>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9;">
          <p style="font-size: 16px; color: #333;">Dear ${data.firstName},</p>
          
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            Congratulations! Your application to become a <strong>${typeLabel}</strong> at the Goal Achievers Summit 2026 has been approved!
          </p>
          
          <div style="background: #d4edda; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #28a745;">
            <h3 style="color: #155724; margin: 0 0 10px 0;">Complete Your Registration</h3>
            <p style="color: #155724; margin: 0 0 15px 0; line-height: 1.6;">
              Click the button below to create your account and access your ${typeLabel} portal.
            </p>
            <a href="${registrationUrl}" style="display: inline-block; background: #D4AF37; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">
              Create Your Account
            </a>
          </div>
          
          <p style="font-size: 14px; color: #666; margin-top: 20px;">
            This invitation link will expire in 7 days. If you have any questions, please contact us at 
            <a href="mailto:info@goalachieverssummit.com" style="color: #D4AF37;">info@goalachieverssummit.com</a>.
          </p>
          
          <p style="font-size: 16px; color: #333; margin-top: 30px;">
            We're excited to have you join us!
          </p>
          
          <p style="font-size: 16px; color: #333;">
            Warm regards,<br>
            <strong>The Goal Achievers Summit Team</strong>
          </p>
        </div>
        
        <div style="background: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
          <p style="margin: 0;">Goal Achievers Summit 2026</p>
          <p style="margin: 10px 0 0 0;">
            <a href="https://goalachieverssummit.com" style="color: #D4AF37;">goalachieverssummit.com</a>
          </p>
        </div>
      </div>
    `;

    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: data.email,
      subject: `You're Approved! Complete Your Registration - Goal Achievers Summit 2026`,
      html: emailHtml,
    });

    if (result.error) {
      console.error(`[EMAIL ALERT] Failed to send invitation email to ${data.email}:`, result.error);
      return false;
    }

    console.log(`Invitation email sent to ${data.email} (id: ${result.data?.id})`);
    return true;
  } catch (error) {
    console.error("[EMAIL ALERT] Error sending invitation email:", error);
    return false;
  }
}

export async function sendApplicationConfirmation(data: ApplicationData): Promise<boolean> {
  try {
    const resend = getResendClient();
    if (!resend) {
      console.log("Email sending skipped - no API key configured");
      return false;
    }

    const typeLabel = typeLabels[data.applicationType] || data.applicationType;
    const nextSteps = typeNextSteps[data.applicationType] || "Our team will review your application and be in touch soon.";

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #D4AF37 0%, #B8860B 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">Thank You for Applying!</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Goal Achievers Summit 2026</p>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9;">
          <p style="font-size: 16px; color: #333;">Dear ${data.firstName},</p>
          
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            Thank you for your interest in becoming a <strong>${typeLabel}</strong> at the Goal Achievers Summit 2026! 
            We've received your application and appreciate you taking the time to share your information with us.
          </p>
          
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #D4AF37;">
            <h3 style="color: #333; margin: 0 0 10px 0;">What Happens Next?</h3>
            <p style="color: #666; margin: 0; line-height: 1.6;">
              ${nextSteps}
            </p>
          </div>
          
          <div style="background: #e8f4f8; padding: 20px; border-radius: 8px; margin: 25px 0;">
            <h3 style="color: #333; margin: 0 0 10px 0;">Your Application Details</h3>
            <p style="color: #666; margin: 5px 0;"><strong>Application Type:</strong> ${typeLabel}</p>
            <p style="color: #666; margin: 5px 0;"><strong>Selected Events:</strong> ${data.selectedEvents}</p>
            <p style="color: #666; margin: 5px 0;"><strong>Status:</strong> Under Review</p>
          </div>
          
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            If you have any questions in the meantime, please don't hesitate to reach out to us at 
            <a href="mailto:info@goalachieverssummit.com" style="color: #D4AF37;">info@goalachieverssummit.com</a>.
          </p>
          
          <p style="font-size: 16px; color: #333; margin-top: 30px;">
            We look forward to potentially working with you!
          </p>
          
          <p style="font-size: 16px; color: #333;">
            Warm regards,<br>
            <strong>The Goal Achievers Summit Team</strong>
          </p>
        </div>
        
        <div style="background: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
          <p style="margin: 0;">Goal Achievers Summit 2026</p>
          <p style="margin: 10px 0 0 0;">
            <a href="https://goalachieverssummit.com" style="color: #D4AF37;">goalachieverssummit.com</a>
          </p>
          <p style="margin: 15px 0 0 0; font-size: 11px; color: #666;">
            You received this email because you submitted an application to the Goal Achievers Summit.
          </p>
        </div>
      </div>
    `;

    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: data.email,
      subject: `Application Received - Goal Achievers Summit 2026`,
      html: emailHtml,
    });

    if (result.error) {
      console.error(`[EMAIL ALERT] Failed to send confirmation email to ${data.email}:`, result.error);
      return false;
    }

    console.log(`Confirmation email sent to ${data.email} (id: ${result.data?.id})`);
    return true;
  } catch (error) {
    console.error("[EMAIL ALERT] Error sending confirmation email:", error);
    return false;
  }
}
