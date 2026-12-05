import nodemailer from 'nodemailer';
import { getServerConfig } from '../config/env.ts';
import { ApiError } from '../middleware/errorHandler.ts';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isEmailConfigured(): boolean {
  const config = getServerConfig();
  return Boolean(config.emailHost && config.emailUser && config.emailPassword);
}

export async function sendPasswordResetEmail(params: {
  to: string;
  fullName: string;
  resetUrl: string;
}): Promise<void> {
  const config = getServerConfig();

  if (!isEmailConfigured()) {
    throw new ApiError(
      503,
      'EMAIL_NOT_CONFIGURED',
      'Password reset email service is not configured. Please set EMAIL_HOST, EMAIL_PORT, EMAIL_USER, and EMAIL_PASSWORD in your server environment variables.'
    );
  }

  const transporter = nodemailer.createTransport({
    host: config.emailHost,
    port: config.emailPort,
    secure: config.emailPort === 465,
    auth: {
      user: config.emailUser,
      pass: config.emailPassword,
    },
  });

  const safeName = escapeHtml(params.fullName);
  const safeUrl = escapeHtml(params.resetUrl);

  try {
    await transporter.sendMail({
      from: `"BriefReady" <${config.emailUser}>`,
      to: params.to,
      subject: 'Reset your BriefReady password',
      text: [
        `Hi ${params.fullName},`,
        '',
        'We received a request to reset your BriefReady password.',
        `Reset your password using this link (valid for 1 hour):`,
        params.resetUrl,
        '',
        'If you did not request this, you can safely ignore this email.',
      ].join('\n'),
      html: `
        <div style="font-family: 'DM Sans', Arial, sans-serif; background-color: #F5F0E8; padding: 32px; color: #3B2F29;">
          <div style="max-width: 520px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E4DDD3; border-radius: 14px; padding: 32px;">
            <h1 style="margin: 0 0 12px; font-size: 22px; color: #55443B;">Reset your password</h1>
            <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #55443B;">
              Hi ${safeName}, we received a request to reset your BriefReady account password.
            </p>
            <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #78685F;">
              This link expires in 1 hour and can only be used once.
            </p>
            <a href="${safeUrl}" style="display: inline-block; background-color: #B87555; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 22px; border-radius: 8px;">
              Reset Password
            </a>
            <p style="margin: 24px 0 0; font-size: 12px; color: #78685F; word-break: break-all;">
              If the button does not work, copy and paste this link into your browser:<br />
              ${safeUrl}
            </p>
          </div>
        </div>
      `,
    });
  } catch (err) {
    console.error('[Email] Failed to send password reset email:', err instanceof Error ? err.message : err);
    throw new ApiError(
      502,
      'EMAIL_DELIVERY_FAILED',
      'Unable to send the password reset email. Please verify your SMTP server credentials and try again.'
    );
  }
}
