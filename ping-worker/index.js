// Supabase keepalive worker
// Runs every 3 days via cron trigger to prevent free-tier project pause.

export default {
  async scheduled(event, env, ctx) {
    const url = `${env.SUPABASE_URL}/rest/v1/posts?select=id&limit=1`
    const res = await fetch(url, {
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
      },
    })
    console.log(`[ping] ${new Date().toISOString()} → ${res.status}`)
  },
}
