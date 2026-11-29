exports.NETWORKS = ['MTN', 'Vodacom', 'Cell C', 'Telkom'];
// Prices live here (server side) so customers can't change them in the browser.
exports.PLANS = {
  '20GB': { price: 50 }, '50GB': { price: 100 }, '100GB': { price: 200 },
  '150GB': { price: 250 }, 'Unlimited': { price: 350 }
};
exports.cleanNumber = (v) => {
  let d = String(v).replace(/[\s\-()]/g, '');
  if (d.startsWith('+27')) d = '0' + d.slice(3);
  else if (d.startsWith('27') && d.length === 11) d = '0' + d.slice(2);
  return /^0[6-8]\d{8}$/.test(d) ? d : null;
};
// Same encoding PayFast uses when it builds signatures
exports.enc = (v) => encodeURIComponent(String(v).trim()).replace(/%20/g, '+')
  .replace(/[!'()*~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
exports.host = () => (process.env.PAYFAST_SANDBOX === 'true' ? 'https://sandbox.payfast.co.za' : 'https://www.payfast.co.za');
