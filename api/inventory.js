import { getLiveAuthoritativeInventory } from './_inventory.js';

export default async function handler(req, res) {
  // CORS and client caching headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'public, s-maxage=5, stale-while-revalidate=15');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  const { inventory, source } = await getLiveAuthoritativeInventory();

  return res.status(200).json({
    success: true,
    source,
    inventory,
  });
}
