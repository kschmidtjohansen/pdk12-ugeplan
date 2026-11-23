
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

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

// Genererer en stærk tilfældig adgangskode til midlertidige brugere (vikarer),
// som aldrig indtaster en kode selv. Sikrer mindst ét tegn fra hver gruppe.
function generateStrongPassword(length = 24): string {
  const groups = [
    'ABCDEFGHJKLMNPQRSTUVWXYZ',
    'abcdefghijkmnopqrstuvwxyz',
    '23456789',
    '!@#$%^&*()-_=+',
  ];
  const all = groups.join('');
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);

  const chars: string[] = groups.map((g, i) => g[bytes[i] % g.length]);
  for (let i = groups.length; i < length; i++) {
    chars.push(all[bytes[i] % all.length]);
  }

  // Fisher-Yates shuffle med kryptografisk tilfældighed
  const shuffle = new Uint32Array(chars.length);
  crypto.getRandomValues(shuffle);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = shuffle[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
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

    // Check if user has admin role (user may have multiple roles)
    const { data: roleRows, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .in('role', ['administrator', 'super_admin']);

    if (roleError || !roleRows || roleRows.length === 0) {
      console.error(`[${requestId}] User not admin. Roles: ${JSON.stringify(roleRows)}, Error: ${roleError?.message}, User: ${user.id}`);
      return new Response(
        JSON.stringify({ error: 'Administrator access required' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Parse request body
    const body = await req.json();
    const { email, password, name, role, userData } = body;
    const roles: string[] = Array.isArray(body.roles) && body.roles.length > 0
      ? body.roles
      : (role ? [role] : []);

    const VALID_ROLES = ['administrator', 'skadeleder', 'servicemedarbejder', 'vikar', 'super_admin', 'fugttekniker'];
    if (roles.some((r) => typeof r !== 'string' || !VALID_ROLES.includes(r))) {
      return new Response(
        JSON.stringify({ error: 'Invalid role' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    const callerIsSuperAdmin = roleRows.some((r: { role: string }) => r.role === 'super_admin');
    if (roles.includes('super_admin') && !callerIsSuperAdmin) {
      return new Response(
        JSON.stringify({ error: 'Only IT Support can assign this role' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    const isTemporary = userData?.is_temporary || false;

    // Validate required fields based on user type
    if (!name) {
      return new Response(
        JSON.stringify({ error: 'Name is required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }
    
    if (!isTemporary && (!email || !password)) {
      return new Response(
        JSON.stringify({ error: 'Email and password are required for non-temporary users' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log(`[${requestId}] Creating user - temporary: ${isTemporary}, hasEmail: ${!!email}, role: ${role}`);

    let userId: string;
    let finalEmail: string;
    
    if (isTemporary) {
      // For temporary users, generate UUID and temporary email
      userId = crypto.randomUUID();
      finalEmail = email || `vikar-${Date.now()}-${userId.substring(0, 8)}@temp.local`;
      console.log(`[${requestId}] Generated UUID for temporary user: ${userId}`);
    } else {
      finalEmail = email;
    }
    
    // Create the user in auth for both regular and temporary users
    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: finalEmail,
      password: isTemporary ? generateStrongPassword() : password, // Stærk auto-genereret kode til vikarer
      email_confirm: true,
      user_metadata: { 
        name,
        phone: userData?.phone,
        job_title: userData?.job_title,
        is_temporary: isTemporary
      }
    });

    if (createError) {
      console.error(`[${requestId}] User creation error:`, createError);

      const msg = (createError.message || '').toLowerCase();
      const code = (createError as any)?.code;

      // Kun reelle e-mail-dubletter må meldes som dublet
      const isEmailExists =
        code === 'email_exists' ||
        msg.includes('already been registered') ||
        msg.includes('user already registered');

      if (isEmailExists) {
        return new Response(
          JSON.stringify({
            error: 'En bruger med denne email findes allerede i systemet. Find brugeren under "Brugere" og tildel afdelingen i stedet.',
            code: 'email_exists',
          }),
          { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Svag eller lækket adgangskode — kun relevant når en kode er indtastet manuelt
      if (code === 'weak_password' || msg.includes('weak') || msg.includes('pwned')) {
        if (isTemporary) {
          console.error(`[${requestId}] Auto-genereret kode afvist af auth:`, createError.message);
          return new Response(
            JSON.stringify({
              error: 'Vikaren kunne ikke oprettes på grund af en systemfejl. Prøv igen.',
              code: 'internal_password_error',
            }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            error: 'Adgangskoden er for usikker eller kendt fra datalæk — vælg en anden adgangskode.',
            code: 'weak_password',
          }),
          { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Adgangskode for kort
      if (msg.includes('password should be at least') || msg.includes('password is too short')) {
        return new Response(
          JSON.stringify({
            error: 'Adgangskoden er for kort — vælg en længere adgangskode.',
            code: 'password_too_short',
          }),
          { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Ugyldig e-mail
      if (code === 'email_address_invalid' || msg.includes('invalid email') || msg.includes('unable to validate email')) {
        return new Response(
          JSON.stringify({
            error: 'E-mailadressen er ugyldig — kontrollér stavningen.',
            code: 'email_invalid',
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ error: `Oprettelse mislykkedes: ${createError.message}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!newUser.user?.id) {
      console.error(`[${requestId}] No user ID returned from auth creation`);
      return new Response(
        JSON.stringify({ error: 'User creation failed: No user ID returned' }),
        { status: 500, headers: corsHeaders }
      );
    }

    // Use the auth-generated user ID for consistency
    userId = newUser.user.id;
    console.log(`[${requestId}] User created:`, { userId, temporary: isTemporary });

    // Create profile entry
    if (userId) {
      // Enhanced phone validation using the same logic as frontend
      let sanitizedPhone = null;
      if (userData?.phone && typeof userData.phone === 'string') {
        const trimmed = userData.phone.trim();
        
        // Skip empty or very short values
        if (!trimmed || trimmed.length < 3) {
          sanitizedPhone = null;
        } else {
          // Validate against database constraint pattern: ^\+?[0-9\s\-\(\)]{8,}$
          const phonePattern = /^\+?[0-9\s\-\(\)]{8,}$/;
          if (phonePattern.test(trimmed)) {
            sanitizedPhone = trimmed;
          } else {
            console.error(`[admin-create-user] Invalid phone format (length ${trimmed.length})`);
            // Return error instead of proceeding with invalid phone
            return new Response(
              JSON.stringify({ 
                error: 'Phone number format is invalid. Use only numbers, spaces, dashes, parentheses, and optional + prefix (minimum 8 characters)' 
              }),
              { status: 400, headers: corsHeaders }
            );
          }
        }
      }
      
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .insert({
          id: userId,
          name: name,
          email: finalEmail,
          phone: sanitizedPhone,
          job_title: userData?.job_title || null,
          status: 'active',
          is_temporary: userData?.is_temporary || false,
          expires_at: userData?.is_temporary && userData?.expires_at ? userData.expires_at : null,
          has_asbestos_certificate: !!userData?.has_asbestos_certificate,
          has_pcb_certificate: !!userData?.has_pcb_certificate,
          has_trailer_license: !!userData?.has_trailer_license,
          has_forklift_license: !!userData?.has_forklift_license,
          home_postcode: userData?.home_postcode || null,
          home_address: userData?.home_address || null,
          lat: userData?.lat || null,
          lng: userData?.lng || null,
        });

      if (profileError) {
        console.error(`[${requestId}] Profile creation error:`, profileError);
        
        // Check if it's a phone format constraint violation
        if (profileError.message?.includes('check_phone_format') || profileError.code === '23514') {
          return new Response(
            JSON.stringify({ 
              error: 'Phone number format is invalid. Please use a valid phone number format.' 
            }),
            { status: 400, headers: corsHeaders }
          );
        }
        
        // For other profile errors, don't fail completely - the user was created
        console.log(`[${requestId}] User created but profile update failed, continuing...`);
      }

      // Create user role entries (multi-role support)
      if (roles.length > 0) {
        // Clear any existing rows (defensive) then insert all selected roles
        await supabaseAdmin.from('user_roles').delete().eq('user_id', userId);
        const uniqueRoles = Array.from(new Set(roles));
        const { error: roleError } = await supabaseAdmin
          .from('user_roles')
          .insert(uniqueRoles.map(r => ({ user_id: userId, role: r })));

        if (roleError) {
          console.error(`[${requestId}] Role assignment error:`, roleError);
          // Don't fail completely — user + profile are created
          console.log(`[${requestId}] User and profile created but role assignment failed`);
        }
      }
    }

    return new Response(
      JSON.stringify({ 
        id: userId,
        user: { id: userId },
        message: 'User created successfully',
        temporary: isTemporary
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
