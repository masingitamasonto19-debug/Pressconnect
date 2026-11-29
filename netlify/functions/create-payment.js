const crypto = require('crypto');
const { NETWORKS, PLANS, cleanNumber, enc, host } = require('../lib/shop');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method not allowed' };
  let b;
  try { b = JSON.parse(event.body || '{}'); } catch { return { statusCode: 400, body: 'Bad request' }; }
  const plan = PLANS[b.plan];
  const number = cleanNumber(b.number || '');
  if (!NETWORKS.includes(b.network) || !plan || !number) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid order' }) };
  }
  const site = process.env.URL;
  const fields = [
    ['merchant_id', process.env.PAYFAST_MERCHANT_ID],
    ['merchant_key', process.env.PAYFAST_MERCHANT_KEY],
    ['return_url', site + '/thanks.html'],
    ['cancel_url', site + '/'],
    ['notify_url', site + '/.netlify/functions/payfast-notify'],
    ['m_payment_id', 'PC' + Date.now().toString(36).toUpperCase()],
    ['amount', plan.price.toFixed(2)],
    ['item_name', `${b.network} ${b.plan} data`],
    ['item_description', `Send to ${number}`],
    ['custom_str1', b.network],
    ['custom_str2', b.plan],
    ['custom_str3', number]
  ];
  let str = fields.map(([k, v]) => `${k}=${enc(v)}`).join('&');
  if (process.env.PAYFAST_PASSPHRASE) str += '&passphrase=' + enc(process.env.PAYFAST_PASSPHRASE);
  fields.push(['signature', crypto.createHash('md5').update(str).digest('hex')]);
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: host() + '/eng/process', fields })
  };
};
