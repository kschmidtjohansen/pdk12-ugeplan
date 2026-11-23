import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Supabase-nøgler: de nye (SUPABASE_SECRET_KEYS / SUPABASE_PUBLISHABLE_KEYS, navn "default") bruges først;
// de gamle (service_role / anon) kun som reserve, indtil de slås fra. Se docs/security/supabase-noegler.md.
const envKey = (json: string, legacy: string): string => {
  try {
    const keys = JSON.parse(Deno.env.get(json) ?? '') as Record<string, string>;
    const key = keys?.default ?? Object.values(keys ?? {})[0];
    if (typeof key === 'string' && key) return key;
  } catch { /* ikke sat */ }
  return Deno.env.get(legacy) ?? '';
};
const SECRET_KEY = envKey('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Validate CRON_SECRET for system-only access
  const cronSecret = Deno.env.get('CRON_SECRET');
  const providedSecret = req.headers.get('x-cron-secret');
  if (!cronSecret || providedSecret !== cronSecret) {
    return new Response(
      JSON.stringify({ error: 'Unauthorized' }),
      { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      SECRET_KEY
    );

    console.log('[cleanup-change-logs] Starting cleanup...');

    const { data, error } = await supabase.rpc('cleanup_old_change_logs');

    if (error) {
      console.error('[cleanup-change-logs] Error:', error);
      throw error;
    }

    console.log('[cleanup-change-logs] Cleanup result:', data);

    return new Response(
      JSON.stringify({ success: true, result: data, timestamp: new Date().toISOString() }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error) {
    console.error('[cleanup-change-logs] Fatal error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Internal server error', timestamp: new Date().toISOString() }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
