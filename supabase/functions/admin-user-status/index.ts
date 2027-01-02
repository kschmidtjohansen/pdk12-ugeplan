
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { authorizeUserManagement } from '../_shared/policies.ts'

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
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
}

serve(async (req) => {
  const requestId = crypto.randomUUID().substring(0, 8);
  
  console.log(`[${requestId}] REQUEST START - Method: ${req.method}, URL: ${req.url}`);
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log(`[${requestId}] Handling CORS preflight`);
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    console.log(`[${requestId}] Method not allowed: ${req.method}`);
    return new Response(
      JSON.stringify({ error: `Method ${req.method} not allowed` }),
      { 
        status: 405, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }

  try {
    const authHeader = req.headers.get('Authorization');
    console.log(`[${requestId}] Auth header present: ${!!authHeader}`);
    
    if (!authHeader) {
      console.error(`[${requestId}] Missing authorization header`);
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Get environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = SECRET_KEY;
    
    console.log(`[${requestId}] Environment check:`, {
      hasUrl: !!supabaseUrl,
      hasServiceKey: !!supabaseServiceKey,
    });
    
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error(`[${requestId}] Missing environment variables`);
      return new Response(
        JSON.stringify({ error: 'Server configuration error' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Create admin Supabase client
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    // Verify the current user is authenticated and is admin
    const token = authHeader.replace('Bearer ', '');
    console.log(`[${requestId}] Verifying token (length: ${token.length})`);
    
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    
    if (authError || !user) {
      console.error(`[${requestId}] Auth verification error:`, authError);
      return new Response(
        JSON.stringify({ error: 'Authentication failed' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log(`[${requestId}] User authenticated: ${user.id}`);

    // Check if user has admin role (users can have multiple roles — never use .single())
    const { data: roleRows, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);

    const roles = (roleRows || []).map((r: { role: string }) => r.role);

    if (roleError || !roles.some((r) => ['administrator', 'super_admin'].includes(r))) {
      console.error(`[${requestId}] User not admin. Roles: ${roles.join(',') || 'none'}, User: ${user.id}`);
      return new Response(
        JSON.stringify({ error: 'Administrator access required' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Parse request body
    const { userId, action } = await req.json();

    if (!userId || !action) {
      return new Response(
        JSON.stringify({ error: 'User ID and action are required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }


    // Hvem må slette eller deaktivere hvem? Afgøres på serveren ud fra roller og afdelinger
    // (samme regler som nulstilling af adgangskode, men aldrig ens egen konto).
    const loadDeptIds = async (id: string): Promise<string[]> => {
      const [access, profile] = await Promise.all([
        supabaseAdmin.from('user_access').select('department_id').eq('user_id', id),
        supabaseAdmin.from('profiles').select('home_department_id').eq('id', id).maybeSingle(),
      ]);
      if (access.error || profile.error) throw new Error('department_lookup_failed');
      const ids = new Set<string>();
      for (const r of access.data ?? []) if (r.department_id) ids.add(r.department_id as string);
      if (profile.data?.home_department_id) ids.add(profile.data.home_department_id as string);
      return [...ids];
    };
    let decision;
    try {
      const [targetRoleRes, callerDeptIds, targetDeptIds] = await Promise.all([
        supabaseAdmin.from('user_roles').select('role').eq('user_id', userId),
        loadDeptIds(user.id),
        loadDeptIds(userId),
      ]);
      if (targetRoleRes.error) throw new Error('role_lookup_failed');
      decision = authorizeUserManagement({
        callerId: user.id,
        callerRoles: roles,
        callerDeptIds,
        targetId: userId,
        targetRoles: (targetRoleRes.data ?? []).map((r: { role: string }) => r.role),
        targetDeptIds,
      });
    } catch (_lookupError) {
      return new Response(
        JSON.stringify({ error: 'Kunne ikke kontrollere rettigheder. Prøv igen.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (!decision.ok) {
      return new Response(
        JSON.stringify({ error: 'Du må ikke ændre denne bruger.', code: decision.code }),
        { status: decision.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[${requestId}] ${action} user: ${userId}`);

    let result;
    if (action === 'ban') {
      // Ban user for 24 hours
      const banUntil = new Date();
      banUntil.setHours(banUntil.getHours() + 24);
      
      result = await supabaseAdmin.auth.admin.updateUserById(userId, {
        ban_duration: '24h'
      });
    } else if (action === 'unban') {
      // Unban user
      result = await supabaseAdmin.auth.admin.updateUserById(userId, {
        ban_duration: 'none'
      });
    } else {
      return new Response(
        JSON.stringify({ error: 'Invalid action. Use "ban" or "unban"' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (result.error) {
      console.error(`[${requestId}] Failed to ${action} user:`, result.error);
      return new Response(
        JSON.stringify({ error: `Failed to ${action} user` }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log(`[${requestId}] User ${action}ned successfully`);

    return new Response(
      JSON.stringify({ 
        success: true,
        message: `User ${action}ned successfully`
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error(`[${requestId}] Unexpected error:`, error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        requestId
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
