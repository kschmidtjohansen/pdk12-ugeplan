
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
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Create Supabase admin client
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      SECRET_KEY
    )

    // Verify the requesting user is an admin
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'No authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check if user is admin (users can have multiple roles — never use .single())
    const { data: roleRows } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);

    const roles = (roleRows || []).map((r: { role: string }) => r.role)

    if (!roles.some((r) => ['administrator', 'super_admin'].includes(r))) {
      return new Response(
        JSON.stringify({ error: 'Insufficient permissions' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { userId } = await req.json()

    if (!userId || typeof userId !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Invalid user ID provided' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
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

    // Log the deletion attempt
    await supabaseAdmin.rpc('log_security_event_safe', {
      event_type: 'admin_user_delete_attempt',
      event_message: `Admin ${user.email} attempting to delete user ${userId}`,
      event_details: { target_user_id: userId, admin_user_id: user.id },
      severity: 'warning'
    })

    // Clear references that block deletion (FKs without ON DELETE CASCADE/SET NULL)
    const blockingRefs: Array<{ table: string; column: string }> = [
      { table: 'warehouse_items', column: 'created_by' },
      { table: 'case_folder_mappings', column: 'created_by' },
      { table: 'case_onedrive_mappings', column: 'created_by' },
    ]

    for (const ref of blockingRefs) {
      const { error: refError } = await supabaseAdmin
        .from(ref.table)
        .update({ [ref.column]: null })
        .eq(ref.column, userId)
      if (refError) {
        console.error(`Failed clearing ${ref.table}.${ref.column}:`, refError.message)
      }
    }

    // Delete user from auth.users (this will cascade to related tables)
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId)

    if (deleteError) {
      console.error('Error deleting user:', deleteError)
      
      // Log the failed deletion
      await supabaseAdmin.rpc('log_security_event_safe', {
        event_type: 'admin_user_delete_failed',
        event_message: `Failed to delete user ${userId}: ${deleteError.message}`,
        event_details: { target_user_id: userId, admin_user_id: user.id, error: deleteError.message },
        severity: 'error'
      })

      return new Response(
        JSON.stringify({ error: deleteError.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Log successful deletion
    await supabaseAdmin.rpc('log_security_event_safe', {
      event_type: 'admin_user_delete_success',
      event_message: `User ${userId} successfully deleted by admin ${user.email}`,
      event_details: { target_user_id: userId, admin_user_id: user.id },
      severity: 'info'
    })

    return new Response(
      JSON.stringify({ message: 'User deleted successfully' }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error in admin-user-delete function:', error)
    
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
