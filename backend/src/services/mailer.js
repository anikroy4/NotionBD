import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let cachedTransporter = null;
let transportMode = 'uninitialized';

export function getMailStatus() {
  return {
    mode: transportMode,
    configuredSmtp: Boolean(env.smtp.host && env.smtp.user && env.smtp.pass),
    from: env.smtp.from,
  };
}

async function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  if (env.smtp.host && env.smtp.user && env.smtp.pass) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
    transportMode = 'smtp';
    return cachedTransporter;
  }

  try {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    transportMode = 'ethereal';
    console.log(`[Mail] Using Ethereal test SMTP inbox (${testAccount.user})`);
    return cachedTransporter;
  } catch {
    cachedTransporter = nodemailer.createTransport({
      jsonTransport: true,
    });
    transportMode = 'console-json';
    console.log('[Mail] Offline fallback: using Nodemailer JSON console transport');
    return cachedTransporter;
  }
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderNotionEmailShell({ eyebrow, title, intro, bodyHtml, ctaLabel, ctaUrl, footerNote }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:32px 16px;background-color:#F7F7F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif;color:#37352F;line-height:1.55;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E9E9E7;border-radius:8px;overflow:hidden;">
    <tr>
      <td style="padding:28px 32px 20px;border-bottom:1px solid #EFEFED;">
        <div style="font-size:13px;font-weight:600;letter-spacing:-0.01em;color:#37352F;">
          <span style="display:inline-block;width:20px;height:20px;line-height:20px;text-align:center;border:1.5px solid #37352F;border-radius:4px;margin-right:8px;font-size:12px;font-weight:700;">N</span>
          NotionBD
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px;">
        ${eyebrow ? `<p style="margin:0 0 8px;font-size:11px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:#787774;">${escapeHtml(eyebrow)}</p>` : ''}
        <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;letter-spacing:-0.02em;color:#37352F;">${escapeHtml(title)}</h1>
        ${intro ? `<p style="margin:0 0 20px;font-size:14px;color:#6B6A65;">${escapeHtml(intro)}</p>` : ''}
        ${bodyHtml || ''}
        ${
          ctaLabel && ctaUrl
            ? `<div style="margin-top:24px;">
                 <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:9px 18px;background-color:#2383E2;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:500;border-radius:6px;">${escapeHtml(ctaLabel)}</a>
               </div>`
            : ''
        }
      </td>
    </tr>
    <tr>
      <td style="padding:18px 32px;background:#FBFBFA;border-top:1px solid #EFEFED;font-size:12px;color:#9B9A97;">
        ${escapeHtml(footerNote || 'Sent from your NotionBD workspace.')}
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendMail({ to, subject, html, text }) {
  const transporter = await getTransporter();
  const info = await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    html,
    text,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info) || null;
  if (previewUrl) {
    console.log(`[Mail] Preview URL (${subject}): ${previewUrl}`);
  } else if (transportMode === 'console-json') {
    console.log(`[Mail] JSON output (${subject}) -> ${to}`);
  }

  return {
    messageId: info.messageId,
    previewUrl,
    mode: transportMode,
  };
}

export async function sendWelcomeVerificationEmail({ user, token }) {
  const verifyUrl = `${env.clientUrl}/verify-email/${token}`;
  const html = renderNotionEmailShell({
    eyebrow: 'Welcome to NotionBD',
    title: `Hi ${user.name}, your workspace is ready`,
    intro: 'Verify your email address so you can receive task reminders and daily focus digests.',
    bodyHtml: `<div style="padding:14px 16px;background:#F7F7F5;border:1px solid #E9E9E7;border-radius:6px;font-size:13px;color:#37352F;">
      You can start organizing tasks right away across List, Board, and Table views.
    </div>`,
    ctaLabel: 'Verify email address',
    ctaUrl: verifyUrl,
    footerNote: 'If you did not create this account, you can safely ignore this email.',
  });

  return sendMail({
    to: user.email,
    subject: 'Verify your NotionBD workspace email',
    html,
    text: `Welcome to NotionBD, ${user.name}! Verify your email here: ${verifyUrl}`,
  });
}

export async function sendPasswordResetEmail({ user, token }) {
  const resetUrl = `${env.clientUrl}/reset-password/${token}`;
  const html = renderNotionEmailShell({
    eyebrow: 'Account Security',
    title: 'Reset your password',
    intro: 'We received a request to reset your NotionBD password. This link expires in 30 minutes.',
    ctaLabel: 'Choose a new password',
    ctaUrl: resetUrl,
    footerNote: 'If you did not request a password reset, no changes have been made.',
  });

  return sendMail({
    to: user.email,
    subject: 'Reset your NotionBD password',
    html,
    text: `Reset your NotionBD password (expires in 30 minutes): ${resetUrl}`,
  });
}

export async function sendTaskReminderEmail({ user, task, pageTitle }) {
  const dueText = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'No due date';

  const statusMap = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' };
  const completedSubs = (task.subtasks || []).filter((s) => s.completed).length;
  const totalSubs = (task.subtasks || []).length;

  const bodyHtml = `
    <div style="border:1px solid #E9E9E7;border-radius:6px;padding:16px;background:#FBFBFA;">
      <div style="font-size:16px;font-weight:600;color:#37352F;margin-bottom:10px;">
        ${task.icon ? `${escapeHtml(task.icon)} ` : ''}${escapeHtml(task.title)}
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;color:#6B6A65;">
        <tr><td style="padding:3px 0;width:100px;color:#9B9A97;">Page</td><td style="padding:3px 0;color:#37352F;">${escapeHtml(pageTitle || 'Inbox')}</td></tr>
        <tr><td style="padding:3px 0;color:#9B9A97;">Status</td><td style="padding:3px 0;color:#37352F;">${escapeHtml(statusMap[task.status] || task.status)}</td></tr>
        <tr><td style="padding:3px 0;color:#9B9A97;">Priority</td><td style="padding:3px 0;color:#37352F;text-transform:capitalize;">${escapeHtml(task.priority)}</td></tr>
        <tr><td style="padding:3px 0;color:#9B9A97;">Due date</td><td style="padding:3px 0;color:#37352F;">${escapeHtml(dueText)}</td></tr>
        ${totalSubs > 0 ? `<tr><td style="padding:3px 0;color:#9B9A97;">Subtasks</td><td style="padding:3px 0;color:#37352F;">${completedSubs} of ${totalSubs} done</td></tr>` : ''}
      </table>
      ${task.notes ? `<div style="margin-top:12px;padding-top:12px;border-top:1px solid #EFEFED;font-size:13px;color:#37352F;white-space:pre-wrap;">${escapeHtml(task.notes.slice(0, 600))}</div>` : ''}
    </div>
  `;

  const html = renderNotionEmailShell({
    eyebrow: 'Task Reminder',
    title: `Reminder: ${task.title}`,
    intro: `Hi ${user.name}, here is your scheduled task snapshot from NotionBD.`,
    bodyHtml,
    ctaLabel: 'Open in NotionBD',
    ctaUrl: `${env.clientUrl}/workspace/all`,
    footerNote: 'Manage email reminders anytime in Workspace Settings.',
  });

  return sendMail({
    to: user.email,
    subject: `Reminder: ${task.title}`,
    html,
    text: `Task Reminder: ${task.title}\nPage: ${pageTitle || 'Inbox'}\nPriority: ${task.priority}\nDue: ${dueText}\n${task.notes || ''}`,
  });
}

export async function sendDailyDigestEmail({ user, overdueTasks, todayTasks, upcomingTasks }) {
  const renderSection = (heading, items) => {
    if (!items.length) return '';
    const rows = items
      .slice(0, 8)
      .map(
        (t) => `<li style="padding:6px 0;border-bottom:1px solid #EFEFED;font-size:13px;color:#37352F;">
          <strong>${escapeHtml(t.title)}</strong>
          <span style="color:#9B9A97;margin-left:6px;text-transform:capitalize;">· ${escapeHtml(t.priority)}</span>
        </li>`
      )
      .join('');
    return `<div style="margin-bottom:18px;">
      <p style="margin:0 0 6px;font-size:12px;font-weight:600;color:#787774;text-transform:uppercase;letter-spacing:0.04em;">${escapeHtml(heading)} (${items.length})</p>
      <ul style="margin:0;padding:0;list-style:none;">${rows}</ul>
    </div>`;
  };

  const totalOpen = overdueTasks.length + todayTasks.length + upcomingTasks.length;
  const bodyHtml =
    totalOpen === 0
      ? `<div style="padding:16px;background:#F7F7F5;border:1px solid #E9E9E7;border-radius:6px;font-size:13px;color:#37352F;">You are completely caught up. No open due tasks right now.</div>`
      : `${renderSection('Overdue', overdueTasks)}${renderSection('Due Today', todayTasks)}${renderSection('Upcoming', upcomingTasks)}`;

  const html = renderNotionEmailShell({
    eyebrow: 'Daily Focus Digest',
    title: `Your workspace summary, ${user.name}`,
    intro: `You have ${overdueTasks.length} overdue, ${todayTasks.length} due today, and ${upcomingTasks.length} upcoming tasks.`,
    bodyHtml,
    ctaLabel: 'Open Today View',
    ctaUrl: `${env.clientUrl}/workspace/today`,
    footerNote: 'Sent on demand from NotionBD via Nodemailer.',
  });

  return sendMail({
    to: user.email,
    subject: `NotionBD Digest — ${todayTasks.length} due today, ${overdueTasks.length} overdue`,
    html,
    text: `NotionBD Daily Digest\nOverdue: ${overdueTasks.length}\nDue Today: ${todayTasks.length}\nUpcoming: ${upcomingTasks.length}`,
  });
}
