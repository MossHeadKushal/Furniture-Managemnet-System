import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let cachedTransporter = null;

const getMailTransporter = () => {
  if (!env.smtp.user || !env.smtp.pass) {
    return null;
  }
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return cachedTransporter;
};

export const sendPasswordResetNotification = async ({ user, resetUrl }) => {
  const results = { emailSent: false, smsSent: false };

  const transporter = getMailTransporter();
  if (transporter && user.email) {
    await transporter.sendMail({
      from: `"Swastik Interior" <${env.smtp.from}>`,
      to: user.email,
      subject: 'Reset your Swastik Interior password',
      text: [
        `Hello ${user.full_name || 'Customer'},`,
        '',
        'We received a request to reset your Swastik Interior password.',
        `Reset link (valid for 30 minutes): ${resetUrl}`,
        '',
        'If you did not request this, you can safely ignore this email.',
      ].join('\n'),
      html: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; color: #222;">
          <h2 style="color: #7B3F00;">Swastik Interior</h2>
          <p>Hello ${user.full_name || 'Customer'},</p>
          <p>We received a request to reset your password. Click the button below within 30 minutes:</p>
          <p style="margin: 24px 0;">
            <a href="${resetUrl}" style="background: #7B3F00; color: #fff; padding: 12px 24px; border-radius: 9999px; text-decoration: none; font-weight: 600;">
              Reset Password
            </a>
          </p>
          <p style="font-size: 13px; color: #555;">If you did not request this, you can safely ignore this email.</p>
        </div>
      `,
    });
    results.emailSent = true;
  }

  if (env.sms.apiUrl && env.sms.apiToken && user.phone) {
    const response = await fetch(env.sms.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: env.sms.apiToken,
        from: env.sms.from,
        to: user.phone,
        text: `Swastik Interior password reset link (valid 30m): ${resetUrl}`,
      }),
    });
    if (response.ok) {
      results.smsSent = true;
    }
  }

  if (!results.emailSent && !results.smsSent && env.nodeEnv !== 'production') {
    console.info(`[PasswordReset] No SMTP/SMS configured. Reset URL for user #${user.id}: ${resetUrl}`);
  }

  return results;
};
