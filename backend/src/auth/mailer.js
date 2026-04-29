const nodemailer = require('nodemailer')

let transporterPromise = null

function getTransporter() {
  if (!transporterPromise) {
    const host = process.env.SMTP_HOST
    const port = Number(process.env.SMTP_PORT || 587)
    const secure = String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true'
    const user = process.env.SMTP_USER
    const pass = process.env.SMTP_PASS

    if (!host || !user || !pass) {
      return Promise.reject(new Error('SMTP not configured: set SMTP_HOST, SMTP_USER and SMTP_PASS'))
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass }
    })

    transporterPromise = transporter.verify()
      .then(() => transporter)
      .catch((err) => {
        transporterPromise = null
        throw err
      })
  }
  return transporterPromise
}

function buildHtml(code, appName, appUrl, ttlMinutes, i18n) {
  const title = i18n('mail.code.title')
  const intro = i18n('mail.code.intro')
  const ttl = i18n('mail.code.ttl', { minutes: ttlMinutes })
  const ignore = i18n('mail.code.ignore')
  const footer = i18n('mail.code.footer', { app: appName })

  return `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background:#f5f7fb;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#1a2b4d">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px">
      <tr><td align="center">
        <table role="presentation" width="520" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:16px;box-shadow:0 4px 24px rgba(26,43,77,0.08);overflow:hidden">
          <tr><td style="padding:32px 40px 16px 40px">
            <div style="font-size:13px;letter-spacing:0.08em;color:#2a75bb;font-weight:600;text-transform:uppercase;margin-bottom:8px">${appName}</div>
            <h1 style="margin:0 0 16px 0;font-size:22px;font-weight:700">${title}</h1>
            <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#3b4d6b">${intro}</p>
            <div style="background:linear-gradient(135deg,#1a2b4d 0%,#2a75bb 55%,#5cb4e6 100%);border-radius:12px;padding:24px;text-align:center;margin:0 0 24px 0">
              <div style="font-family:'SF Mono',Menlo,monospace;font-size:36px;letter-spacing:12px;color:#ffffff;font-weight:700">${code}</div>
            </div>
            <p style="margin:0 0 12px 0;font-size:13px;color:#6b7a95">${ttl}</p>
            <p style="margin:0 0 0 0;font-size:13px;color:#6b7a95">${ignore}</p>
          </td></tr>
          <tr><td style="padding:16px 40px 32px 40px;border-top:1px solid #eef2f7;font-size:12px;color:#8a9ab3">
            ${footer} · <a href="${appUrl}" style="color:#2a75bb;text-decoration:none">${appUrl}</a>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`
}

async function sendVerificationCode({ to, code, locale, t }) {
  const ttlMinutes = Number(process.env.AUTH_CODE_TTL_MINUTES || 10)
  const appName = 'Echo'
  const appUrl = process.env.APP_PUBLIC_URL || 'https://echo.app'
  const from = process.env.SMTP_FROM || `${appName} <no-reply@echo.app>`

  const transporter = await getTransporter()

  const subject = t('mail.code.subject', { app: appName })
  const html = buildHtml(code, appName, appUrl, ttlMinutes, t)
  const text =
    `${t('mail.code.title')}\n\n` +
    `${t('mail.code.intro')}\n\n` +
    `    ${code}\n\n` +
    `${t('mail.code.ttl', { minutes: ttlMinutes })}\n` +
    `${t('mail.code.ignore')}\n\n` +
    `-- ${appName}`

  return transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
    headers: { 'Content-Language': locale }
  })
}

// Shared HTML layout used by the deletion emails so the visual style stays
// aligned with the verification-code email.
function buildShell({ appName, headerBadge, title, bodyHtml, footerText, appUrl }) {
  return `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background:#f5f7fb;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#1a2b4d">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px">
      <tr><td align="center">
        <table role="presentation" width="520" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:16px;box-shadow:0 4px 24px rgba(26,43,77,0.08);overflow:hidden">
          <tr><td style="padding:32px 40px 16px 40px">
            <div style="font-size:13px;letter-spacing:0.08em;color:#b33636;font-weight:600;text-transform:uppercase;margin-bottom:8px">${headerBadge}</div>
            <h1 style="margin:0 0 16px 0;font-size:22px;font-weight:700">${title}</h1>
            ${bodyHtml}
          </td></tr>
          <tr><td style="padding:16px 40px 32px 40px;border-top:1px solid #eef2f7;font-size:12px;color:#8a9ab3">
            ${footerText} · <a href="${appUrl}" style="color:#2a75bb;text-decoration:none">${appUrl}</a>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`
}

async function sendDeletionConfirmation({ to, code, ttlMinutes, locale, t }) {
  const appName = 'Echo'
  const appUrl = process.env.APP_PUBLIC_URL || 'https://echo.app'
  const confirmUrl = `${appUrl}/account/delete/confirm?email=${encodeURIComponent(to)}`
  const from = process.env.SMTP_FROM || `${appName} <no-reply@echo.app>`

  const transporter = await getTransporter()
  const subject = t('mail.deletion.subject', { app: appName })

  const bodyHtml = `
    <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#3b4d6b">${t('mail.deletion.intro')}</p>
    <div style="background:#fff3f3;border:1px solid #f5c2c2;border-radius:12px;padding:16px 20px;margin:0 0 20px 0;color:#7a2828">
      <strong>${t('mail.deletion.warningTitle')}</strong><br/>
      <span style="font-size:14px">${t('mail.deletion.warningBody')}</span>
    </div>
    <div style="background:linear-gradient(135deg,#7a2828 0%,#b33636 55%,#e56a6a 100%);border-radius:12px;padding:24px;text-align:center;margin:0 0 20px 0">
      <div style="font-family:'SF Mono',Menlo,monospace;font-size:36px;letter-spacing:12px;color:#ffffff;font-weight:700">${code}</div>
    </div>
    <p style="margin:0 0 12px 0;font-size:13px;color:#6b7a95">${t('mail.deletion.ttl', { minutes: ttlMinutes })}</p>
    <p style="margin:0 0 16px 0;font-size:13px;color:#6b7a95">${t('mail.deletion.alt')} <a href="${confirmUrl}" style="color:#2a75bb;text-decoration:none">${confirmUrl}</a></p>
    <p style="margin:0;font-size:13px;color:#6b7a95">${t('mail.deletion.notYou')}</p>
  `

  const html = buildShell({
    appName,
    headerBadge: t('mail.deletion.badge'),
    title: t('mail.deletion.title'),
    bodyHtml,
    footerText: t('mail.deletion.footer', { app: appName }),
    appUrl
  })

  const text =
    `${t('mail.deletion.title')}\n\n` +
    `${t('mail.deletion.intro')}\n\n` +
    `    ${code}\n\n` +
    `${t('mail.deletion.ttl', { minutes: ttlMinutes })}\n` +
    `${t('mail.deletion.alt')} ${confirmUrl}\n\n` +
    `${t('mail.deletion.notYou')}\n\n` +
    `-- ${appName}`

  return transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
    headers: { 'Content-Language': locale }
  })
}

async function sendDeletionCompleted({ to, locale, t }) {
  const appName = 'Echo'
  const appUrl = process.env.APP_PUBLIC_URL || 'https://echo.app'
  const from = process.env.SMTP_FROM || `${appName} <no-reply@echo.app>`

  const transporter = await getTransporter()
  const subject = t('mail.deletionDone.subject', { app: appName })

  const bodyHtml = `
    <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#3b4d6b">${t('mail.deletionDone.intro')}</p>
    <ul style="margin:0 0 20px 0;padding:0 0 0 20px;font-size:14px;line-height:1.8;color:#3b4d6b">
      <li>${t('mail.deletionDone.l1')}</li>
      <li>${t('mail.deletionDone.l2')}</li>
      <li>${t('mail.deletionDone.l3')}</li>
      <li>${t('mail.deletionDone.l4')}</li>
    </ul>
    <p style="margin:0 0 12px 0;font-size:13px;color:#6b7a95">${t('mail.deletionDone.retention')}</p>
    <p style="margin:0;font-size:13px;color:#6b7a95">${t('mail.deletionDone.thanks')}</p>
  `

  const html = buildShell({
    appName,
    headerBadge: t('mail.deletionDone.badge'),
    title: t('mail.deletionDone.title'),
    bodyHtml,
    footerText: t('mail.deletionDone.footer', { app: appName }),
    appUrl
  })

  const text =
    `${t('mail.deletionDone.title')}\n\n` +
    `${t('mail.deletionDone.intro')}\n\n` +
    `- ${t('mail.deletionDone.l1')}\n` +
    `- ${t('mail.deletionDone.l2')}\n` +
    `- ${t('mail.deletionDone.l3')}\n` +
    `- ${t('mail.deletionDone.l4')}\n\n` +
    `${t('mail.deletionDone.retention')}\n\n` +
    `${t('mail.deletionDone.thanks')}\n\n` +
    `-- ${appName}`

  return transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
    headers: { 'Content-Language': locale }
  })
}

async function sendBetaInvitation({ to, optInUrl, locale, t }) {
  const appName = 'Echo'
  const appUrl = process.env.APP_PUBLIC_URL || 'https://echo.app'
  const from = process.env.SMTP_FROM || `${appName} <no-reply@echo.app>`
  const cta = optInUrl || process.env.BETA_OPT_IN_URL || `${appUrl}/download`

  const transporter = await getTransporter()
  const subject = t('mail.beta.subject', { app: appName })

  const bodyHtml = `
    <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#3b4d6b">${t('mail.beta.intro')}</p>
    <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#3b4d6b">${t('mail.beta.body')}</p>
    <div style="text-align:center;margin:0 0 24px 0">
      <a href="${cta}" style="display:inline-block;background:linear-gradient(135deg,#1a2b4d 0%,#2a75bb 55%,#5cb4e6 100%);color:#ffffff;text-decoration:none;font-weight:700;padding:14px 28px;border-radius:10px;font-size:15px">${t('mail.beta.ctaLabel')}</a>
    </div>
    <p style="margin:0 0 12px 0;font-size:13px;color:#6b7a95">${t('mail.beta.fallback')} <a href="${cta}" style="color:#2a75bb;text-decoration:none;word-break:break-all">${cta}</a></p>
    <p style="margin:0;font-size:13px;color:#6b7a95">${t('mail.beta.unsub')}</p>
  `

  const html = buildShell({
    appName,
    headerBadge: t('mail.beta.badge'),
    title: t('mail.beta.title'),
    bodyHtml,
    footerText: t('mail.beta.footer', { app: appName }),
    appUrl
  }).replace('color:#b33636', 'color:#2a75bb') // primary instead of red

  const text =
    `${t('mail.beta.title')}\n\n` +
    `${t('mail.beta.intro')}\n\n` +
    `${t('mail.beta.body')}\n\n` +
    `${cta}\n\n` +
    `${t('mail.beta.unsub')}\n\n` +
    `-- ${appName}`

  return transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
    headers: { 'Content-Language': locale }
  })
}

module.exports = {
  sendVerificationCode,
  sendDeletionConfirmation,
  sendDeletionCompleted,
  sendBetaInvitation,
  getTransporter
}
