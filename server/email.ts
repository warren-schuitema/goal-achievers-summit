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

// Send rejection email when application is denied
export async function sendApplicationRejectionEmail(data: {
  email: string;
  firstName: string;
  lastName: string;
  applicationType: string;
}): Promise<boolean> {
  try {
    const resend = getResendClient();
    if (!resend) {
      console.log("Email sending skipped - no API key configured");
      return false;
    }

    const typeLabel = typeLabels[data.applicationType] || data.applicationType;

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #D4AF37 0%, #B8860B 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">Goal Achievers Summit 2026</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Application Update</p>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9;">
          <p style="font-size: 16px; color: #333;">Dear ${data.firstName},</p>
          
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            Thank you for your interest in becoming a <strong>${typeLabel}</strong> at the Goal Achievers Summit 2026. 
            We truly appreciate the time you invested in submitting your application.
          </p>
          
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            After careful consideration, we have decided to go in a different direction for this year's summit. 
            This was a difficult decision, as we received many outstanding applications.
          </p>
          
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            We want you to know that this decision does not reflect on your qualifications or abilities. 
            We encourage you to stay connected with us and consider applying for future events.
          </p>
          
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #D4AF37;">
            <h3 style="color: #333; margin: 0 0 10px 0;">Stay Connected</h3>
            <p style="color: #666; margin: 0; line-height: 1.6;">
              Follow us on social media and subscribe to our newsletter to hear about future opportunities 
              with the Goal Achievers Summit.
            </p>
          </div>
          
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            If you have any questions, please don't hesitate to reach out to us at 
            <a href="mailto:info@goalachieverssummit.com" style="color: #D4AF37;">info@goalachieverssummit.com</a>.
          </p>
          
          <p style="font-size: 16px; color: #333; margin-top: 30px;">
            We wish you continued success in all your endeavors.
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
            You received this email regarding your application to the Goal Achievers Summit.
          </p>
        </div>
      </div>
    `;

    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: data.email,
      subject: `Application Update - Goal Achievers Summit 2026`,
      html: emailHtml,
    });

    if (result.error) {
      console.error(`[EMAIL ALERT] Failed to send rejection email to ${data.email}:`, result.error);
      return false;
    }

    console.log(`Rejection email sent to ${data.email} (id: ${result.data?.id})`);
    return true;
  } catch (error) {
    console.error("[EMAIL ALERT] Error sending rejection email:", error);
    return false;
  }
}

interface AdminWelcomeData {
  firstName: string;
  lastName: string;
  email: string;
  temporaryPassword: string;
}

export async function sendAdminWelcomeEmail(data: AdminWelcomeData): Promise<boolean> {
  try {
    const resend = getResendClient();
    if (!resend) {
      console.log("Email sending skipped - no API key configured");
      return false;
    }

    const loginUrl = `https://www.goalachieverssummit.com/login`;

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #D4AF37 0%, #B8860B 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to Goal Achievers Summit</h1>
          <p style="color: white; margin: 10px 0 0 0; opacity: 0.9;">Admin Dashboard Access</p>
        </div>
        
        <div style="padding: 30px; background: #ffffff;">
          <p style="font-size: 16px; color: #333;">Hello ${data.firstName},</p>
          
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            Your admin account for the Goal Achievers Summit 2026 platform has been set up. 
            You can now access the Admin Dashboard to manage events, applications, speakers, and more.
          </p>
          
          <div style="background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 8px; padding: 25px; margin: 25px 0;">
            <h3 style="color: #333; margin: 0 0 15px 0; font-size: 18px;">Your Login Credentials</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #666; width: 140px;">Email:</td>
                <td style="padding: 8px 0; color: #333;">${data.email}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #666;">Temporary Password:</td>
                <td style="padding: 8px 0; font-family: monospace; background: #fff; padding: 5px 10px; border-radius: 4px; color: #D4AF37; font-weight: bold;">${data.temporaryPassword}</td>
              </tr>
            </table>
          </div>
          
          <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 8px; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; color: #856404; font-weight: bold;">
              ⚠️ Important Security Notice
            </p>
            <p style="margin: 10px 0 0 0; color: #856404;">
              For security, you will be required to change your password on your first login. 
              Please choose a strong, unique password that you'll remember.
            </p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${loginUrl}" style="display: inline-block; background: linear-gradient(135deg, #D4AF37 0%, #B8860B 100%); color: white; padding: 15px 40px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
              Access Admin Dashboard
            </a>
          </div>
          
          <p style="font-size: 14px; color: #666; line-height: 1.6;">
            If the button doesn't work, copy and paste this link into your browser:<br>
            <a href="${loginUrl}" style="color: #D4AF37;">${loginUrl}</a>
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          
          <p style="font-size: 16px; color: #333;">
            If you have any questions, please contact our technical team.
          </p>
          
          <p style="font-size: 16px; color: #333; margin-top: 20px;">
            Best regards,<br>
            <strong>Goal Achievers Summit Team</strong>
          </p>
        </div>
        
        <div style="background: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
          <p style="margin: 0;">Goal Achievers Summit 2026</p>
          <p style="margin: 10px 0 0 0;">
            <a href="https://goalachieverssummit.com" style="color: #D4AF37;">goalachieverssummit.com</a>
          </p>
          <p style="margin: 15px 0 0 0; font-size: 11px; color: #666;">
            This is a secure administrative email. Do not share your login credentials with anyone.
          </p>
        </div>
      </div>
    `;

    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: data.email,
      subject: `Your Admin Access - Goal Achievers Summit 2026`,
      html: emailHtml,
    });

    if (result.error) {
      console.error(`[EMAIL ALERT] Failed to send admin welcome email to ${data.email}:`, result.error);
      return false;
    }

    console.log(`Admin welcome email sent to ${data.email} (id: ${result.data?.id})`);
    return true;
  } catch (error) {
    console.error("[EMAIL ALERT] Error sending admin welcome email:", error);
    return false;
  }
}

// Send welcome email when admin manually creates a portal user
export async function sendPortalWelcomeEmail(data: {
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  temporaryPassword: string;
  baseUrl: string;
}): Promise<boolean> {
  try {
    const resend = getResendClient();
    if (!resend) {
      console.log("Email sending skipped - no API key configured");
      return false;
    }

    const roleLabel = typeLabels[data.role] || data.role.charAt(0).toUpperCase() + data.role.slice(1);
    const loginUrl = `${data.baseUrl}/login`;

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #D4AF37 0%, #B8860B 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">Welcome to Goal Achievers Summit!</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Your ${roleLabel} Account Has Been Created</p>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9;">
          <p style="font-size: 16px; color: #333;">Dear ${data.firstName},</p>
          
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            Great news! You have been added as a <strong>${roleLabel}</strong> for the Goal Achievers Summit 2026. 
            Your account has been created and is ready to use.
          </p>
          
          <div style="background: white; padding: 25px; border-radius: 8px; margin: 25px 0; border: 2px solid #D4AF37;">
            <h3 style="color: #333; margin: 0 0 15px 0; text-align: center;">Your Login Credentials</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px; font-weight: bold; width: 120px; color: #666;">Email:</td>
                <td style="padding: 10px; font-family: monospace; background: #f5f5f5; border-radius: 4px;">${data.email}</td>
              </tr>
              <tr>
                <td style="padding: 10px; font-weight: bold; color: #666;">Password:</td>
                <td style="padding: 10px; font-family: monospace; background: #f5f5f5; border-radius: 4px;">${data.temporaryPassword}</td>
              </tr>
            </table>
          </div>
          
          <div style="text-align: center; margin: 25px 0;">
            <a href="${loginUrl}" style="display: inline-block; background: #D4AF37; color: white; padding: 14px 40px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">
              Log In to Your Portal
            </a>
          </div>
          
          <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #ffc107;">
            <p style="color: #856404; margin: 0; font-weight: bold;">Important Security Note</p>
            <p style="color: #856404; margin: 10px 0 0 0; line-height: 1.5;">
              You will be required to change your password when you first log in. Please choose a strong, unique password.
            </p>
          </div>
          
          <p style="font-size: 14px; color: #666; margin-top: 20px;">
            If you have any questions, please contact us at 
            <a href="mailto:info@goalachieverssummit.com" style="color: #D4AF37;">info@goalachieverssummit.com</a>.
          </p>
          
          <p style="font-size: 16px; color: #333; margin-top: 30px;">
            We're excited to have you on board!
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
            This is a secure email. Do not share your login credentials with anyone.
          </p>
        </div>
      </div>
    `;

    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: data.email,
      subject: `Welcome! Your ${roleLabel} Account - Goal Achievers Summit 2026`,
      html: emailHtml,
    });

    if (result.error) {
      console.error(`[EMAIL ALERT] Failed to send portal welcome email to ${data.email}:`, result.error);
      return false;
    }

    console.log(`Portal welcome email sent to ${data.email} (id: ${result.data?.id})`);
    return true;
  } catch (error) {
    console.error("[EMAIL ALERT] Error sending portal welcome email:", error);
    return false;
  }
}

interface PasswordResetData {
  email: string;
  firstName: string;
  resetToken: string;
}

export async function sendPasswordResetEmail(data: PasswordResetData): Promise<boolean> {
  try {
    const resend = getResendClient();
    if (!resend) {
      console.log("Email sending skipped - no API key configured");
      return false;
    }

    const baseUrl = process.env.NODE_ENV === 'production' 
      ? 'https://www.goalachieverssummit.com'
      : `https://${process.env.REPLIT_DOMAINS?.split(',')[0] || 'localhost:5000'}`;
    
    const resetUrl = `${baseUrl}/reset-password?token=${data.resetToken}`;

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
        <div style="background: linear-gradient(135deg, #D4AF37 0%, #B8860B 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">Password Reset Request</h1>
        </div>
        
        <div style="padding: 40px 30px;">
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            Hi ${data.firstName},
          </p>
          
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            We received a request to reset your password for your Goal Achievers Summit account. Click the button below to create a new password:
          </p>
          
          <div style="text-align: center; margin: 35px 0;">
            <a href="${resetUrl}" style="display: inline-block; background: #D4AF37; color: white; padding: 16px 45px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">
              Reset My Password
            </a>
          </div>
          
          <div style="background: #e8f4e8; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #28a745;">
            <p style="color: #155724; margin: 0 0 10px 0; font-size: 14px; font-weight: bold;">
              Password Requirements:
            </p>
            <ul style="color: #155724; margin: 0; padding-left: 20px; font-size: 14px; line-height: 1.8;">
              <li>Must be at least 6 characters long</li>
              <li>Can include letters, numbers, and special characters</li>
              <li>Make sure to enter it exactly the same in both password fields</li>
            </ul>
          </div>
          
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 25px 0;">
            <p style="color: #666; margin: 0; font-size: 14px; line-height: 1.5;">
              <strong>Important:</strong> This link will expire in 1 hour for security reasons. If you didn't request this password reset, you can safely ignore this email - your password will remain unchanged.
            </p>
          </div>
          
          <p style="font-size: 14px; color: #666; margin-top: 25px;">
            If the button doesn't work, copy and paste this link into your browser:
          </p>
          <p style="font-size: 13px; color: #999; word-break: break-all; background: #f5f5f5; padding: 10px; border-radius: 4px;">
            ${resetUrl}
          </p>
          
          <p style="font-size: 14px; color: #666; margin-top: 30px;">
            If you have any questions, please contact us at 
            <a href="mailto:info@goalachieverssummit.com" style="color: #D4AF37;">info@goalachieverssummit.com</a>.
          </p>
          
          <p style="font-size: 16px; color: #333; margin-top: 30px;">
            Best regards,<br>
            <strong>The Goal Achievers Summit Team</strong>
          </p>
        </div>
        
        <div style="background: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
          <p style="margin: 0;">Goal Achievers Summit 2026</p>
          <p style="margin: 10px 0 0 0;">
            <a href="https://goalachieverssummit.com" style="color: #D4AF37;">goalachieverssummit.com</a>
          </p>
          <p style="margin: 15px 0 0 0; font-size: 11px; color: #666;">
            This is an automated email. Please do not reply directly to this message.
          </p>
        </div>
      </div>
    `;

    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: data.email,
      subject: "Reset Your Password - Goal Achievers Summit",
      html: emailHtml,
    });

    if (result.error) {
      console.error(`[EMAIL ALERT] Failed to send password reset email to ${data.email}:`, result.error);
      return false;
    }

    console.log(`Password reset email sent to ${data.email} (id: ${result.data?.id})`);
    return true;
  } catch (error) {
    console.error("[EMAIL ALERT] Error sending password reset email:", error);
    return false;
  }
}

interface OnlineEventRegistrationData {
  firstName: string;
  lastName: string;
  email: string;
  eventName: string;
  eventDate: string;
  zoomLink: string;
}

export async function sendOnlineEventConfirmation(data: OnlineEventRegistrationData): Promise<boolean> {
  try {
    const resend = getResendClient();
    if (!resend) {
      console.log("Email sending skipped - no API key configured");
      return false;
    }

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
        <div style="background: linear-gradient(135deg, #D4AF37 0%, #B8860B 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">Registration Confirmed!</h1>
        </div>
        
        <div style="padding: 40px 30px;">
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            Hi ${data.firstName},
          </p>
          
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            Thank you for registering for our upcoming online event! You're all set to join us.
          </p>
          
          <div style="background: #f8f9fa; padding: 25px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #D4AF37;">
            <h2 style="color: #333; margin: 0 0 15px 0; font-size: 18px;">${data.eventName}</h2>
            <p style="color: #666; margin: 0 0 10px 0; font-size: 15px;">
              <strong>Date:</strong> ${data.eventDate}
            </p>
            <p style="color: #666; margin: 0; font-size: 15px;">
              <strong>Format:</strong> Online Webinar
            </p>
          </div>
          
          <div style="text-align: center; margin: 35px 0;">
            <a href="${data.zoomLink}" style="display: inline-block; background: #2D8CFF; color: white; padding: 16px 45px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">
              Join Zoom Meeting
            </a>
          </div>
          
          <div style="background: #e8f4fd; padding: 20px; border-radius: 8px; margin: 25px 0;">
            <p style="color: #0066cc; margin: 0; font-size: 14px; line-height: 1.5;">
              <strong>Important:</strong> Save this email! The button above contains your unique meeting link. We recommend adding this event to your calendar and joining a few minutes early.
            </p>
          </div>
          
          <p style="font-size: 14px; color: #666; margin-top: 25px;">
            If the button doesn't work, copy and paste this link into your browser:
          </p>
          <p style="font-size: 13px; color: #999; word-break: break-all; background: #f5f5f5; padding: 10px; border-radius: 4px;">
            ${data.zoomLink}
          </p>
          
          <p style="font-size: 14px; color: #666; margin-top: 30px;">
            If you have any questions, please contact us at 
            <a href="mailto:info@goalachieverssummit.com" style="color: #D4AF37;">info@goalachieverssummit.com</a>.
          </p>
          
          <p style="font-size: 16px; color: #333; margin-top: 30px;">
            See you there!<br>
            <strong>The Goal Achievers Summit Team</strong>
          </p>
        </div>
        
        <div style="background: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
          <p style="margin: 0;">Goal Achievers Summit 2026</p>
          <p style="margin: 10px 0 0 0;">
            <a href="https://goalachieverssummit.com" style="color: #D4AF37;">goalachieverssummit.com</a>
          </p>
          <p style="margin: 15px 0 0 0; font-size: 11px; color: #666;">
            This is an automated email. Please do not reply directly to this message.
          </p>
        </div>
      </div>
    `;

    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: data.email,
      subject: `Registration Confirmed: ${data.eventName}`,
      html: emailHtml,
    });

    if (result.error) {
      console.error(`[EMAIL ALERT] Failed to send online event confirmation to ${data.email}:`, result.error);
      return false;
    }

    console.log(`Online event confirmation sent to ${data.email} (id: ${result.data?.id})`);
    return true;
  } catch (error) {
    console.error("[EMAIL ALERT] Error sending online event confirmation:", error);
    return false;
  }
}

// Promo code ticket confirmation (for free in-person event registrations)
interface PromoTicketConfirmationData {
  firstName: string;
  lastName: string;
  email: string;
  eventName: string;
  eventDate: string;
  eventLocation: string;
  eventVenue?: string;
  quantity: number;
  speakerName?: string;
}

export async function sendPromoTicketConfirmation(data: PromoTicketConfirmationData): Promise<boolean> {
  try {
    const resend = getResendClient();
    if (!resend) {
      console.log("Email sending skipped - no API key configured");
      return false;
    }

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
        <div style="background: linear-gradient(135deg, #D4AF37 0%, #B8860B 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">Registration Confirmed!</h1>
        </div>
        
        <div style="padding: 40px 30px;">
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            Hi ${data.firstName},
          </p>
          
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            Congratulations! Your free ticket registration has been confirmed. We're excited to see you at the event!
          </p>
          
          <div style="background: #f8f9fa; padding: 25px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #D4AF37;">
            <h2 style="color: #333; margin: 0 0 15px 0; font-size: 18px;">${data.eventName}</h2>
            <p style="color: #666; margin: 0 0 10px 0; font-size: 15px;">
              <strong>Date:</strong> ${data.eventDate}
            </p>
            <p style="color: #666; margin: 0 0 10px 0; font-size: 15px;">
              <strong>Location:</strong> ${data.eventLocation}
            </p>
            ${data.eventVenue ? `
            <p style="color: #666; margin: 0 0 10px 0; font-size: 15px;">
              <strong>Venue:</strong> ${data.eventVenue}
            </p>
            ` : ''}
            <p style="color: #666; margin: 0; font-size: 15px;">
              <strong>Tickets:</strong> ${data.quantity} ${data.quantity === 1 ? 'ticket' : 'tickets'}
            </p>
          </div>
          
          ${data.speakerName ? `
          <div style="background: #e8f4ed; padding: 15px 20px; border-radius: 8px; margin: 25px 0;">
            <p style="color: #2d7a4f; margin: 0; font-size: 14px;">
              <strong>Special thanks to ${data.speakerName}</strong> for providing your complimentary ticket!
            </p>
          </div>
          ` : ''}
          
          <div style="text-align: center; margin: 35px 0;">
            <a href="https://goalachieverssummit.com/events" style="display: inline-block; background: #D4AF37; color: white; padding: 16px 45px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">
              View Event Details
            </a>
          </div>
          
          <div style="background: #fff9e6; padding: 20px; border-radius: 8px; margin: 25px 0;">
            <p style="color: #8b6914; margin: 0; font-size: 14px; line-height: 1.5;">
              <strong>What's Next:</strong> Mark your calendar and arrive early to check in. We recommend arriving at least 15 minutes before the event starts.
            </p>
          </div>
          
          <p style="font-size: 14px; color: #666; margin-top: 30px;">
            If you have any questions, please contact us at 
            <a href="mailto:info@goalachieverssummit.com" style="color: #D4AF37;">info@goalachieverssummit.com</a>.
          </p>
          
          <p style="font-size: 16px; color: #333; margin-top: 30px;">
            See you there!<br>
            <strong>The Goal Achievers Summit Team</strong>
          </p>
        </div>
        
        <div style="background: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
          <p style="margin: 0;">Goal Achievers Summit 2026</p>
          <p style="margin: 10px 0 0 0;">
            <a href="https://goalachieverssummit.com" style="color: #D4AF37;">goalachieverssummit.com</a>
          </p>
          <p style="margin: 15px 0 0 0; font-size: 11px; color: #666;">
            This is an automated email. Please do not reply directly to this message.
          </p>
        </div>
      </div>
    `;

    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: data.email,
      subject: `Registration Confirmed: ${data.eventName}`,
      html: emailHtml,
    });

    if (result.error) {
      console.error(`[EMAIL ALERT] Failed to send promo ticket confirmation to ${data.email}:`, result.error);
      return false;
    }

    console.log(`Promo ticket confirmation sent to ${data.email} (id: ${result.data?.id})`);
    return true;
  } catch (error) {
    console.error("[EMAIL ALERT] Error sending promo ticket confirmation:", error);
    return false;
  }
}
