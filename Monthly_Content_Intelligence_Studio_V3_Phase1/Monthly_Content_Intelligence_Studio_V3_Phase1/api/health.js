export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  return res.status(200).json({
    ok: true,
    app: 'Monthly Content Intelligence Studio',
    version: '4.0.0',
    timestamp: new Date().toISOString(),
    services: {
      frontend: 'ready',
      api: 'ready',
      database: process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY ? 'configured' : 'not_configured',
      ai: process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY ? 'configured' : 'not_configured'
    }
  });
}
