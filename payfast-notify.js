const crypto = require('crypto');
const { PLANS, enc, host } = require('../lib/shop');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: '' };
  const raw = event.body || '';
  const entries = [...new URLSearchParams(raw).entries()];
  const data = Object.fromEntries(entries);

  // 1. Signature check
  let str = entries.filter(([k]) => k !== 'signature').map(([k, v]) => `${k}=${enc(v)}`).join('&');
  if (process.env.PAYFAST_PASSPHRASE) str += '&passphrase=' + enc(process.env.PAYFAST_PASSPHRASE);
  const sig = crypto.createHash('md5').update(str).digest('hex');
  if (sig !== (data.signature || '').toLowerCase()) return { statusCode: 400, body: 'Bad signature' };

  // 2. Amount must match our own price list
  const plan = PLANS[data.custom_str2];
  if (!plan || Math.abs(parseFloat(data.amount_gross) - plan.price) > 0.01) {
    return { statusCode: 400, body: 'Amount mismatch' };
  }

  // 3. Ask PayFast to confirm the notification is real
  const v = await fetch(host() + '/eng/query/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: raw
  });
  if ((await v.text()).trim() !== 'VALID') return { statusCode: 400, body: 'Not valid' };

  // 4. Only act on completed payments
  if (data.payment_status !== 'COMPLETE') return { statusCode: 200, body: 'Ignored' };

  // 5. Email you the order to recharge
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'PresConnect <onboarding@resend.dev>',
      to: process.env.NOTIFY_EMAIL,
      subject: `PAID: ${data.custom_str1} ${data.custom_str2} to ${data.custom_str3}`,
      text: `Recharge now\n\nNetwork: ${data.custom_str1}\nBundle: ${data.custom_str2}\nNumber: ${data.custom_str3}\nPaid: R${data.amount_gross}\nOrder: ${data.m_payment_id}\nPayFast ref: ${data.pf_payment_id}`
    })
  });
  if (!r.ok) return { statusCode: 500, body: 'Email failed' }; // PayFast will retry
  return { statusCode: 200, body: 'OK' };
};
