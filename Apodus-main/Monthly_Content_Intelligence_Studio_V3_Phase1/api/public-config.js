export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const url = process.env.SUPABASE_URL || '';
  const anonKey = process.env.SUPABASE_ANON_KEY || '';
  return res.status(200).json({
    supabaseConfigured: Boolean(url && anonKey),
    supabaseUrl: url || null,
    supabaseAnonKey: anonKey || null
  });
}
