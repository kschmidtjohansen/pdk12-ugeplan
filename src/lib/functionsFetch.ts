import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '@/integrations/supabase/client';

/** Adresse til en edge function med query-parametre. */
export const functionUrl = (name: string, params: Record<string, string>) =>
  `${SUPABASE_URL}/functions/v1/${name}?${new URLSearchParams(params).toString()}`;

/**
 * GET mod en edge function som den indloggede bruger.
 * Brugerens session-token sendes som Authorization; publishable-nøglen kun som apikey
 * (de nye nøgler må ikke stå i Authorization). Uden session kaldes funktionen ikke.
 */
export const fetchAsUser = async (url: string, init: RequestInit = {}): Promise<Response | null> => {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) return null;
  return fetch(url, {
    ...init,
    headers: { ...(init.headers ?? {}), Authorization: `Bearer ${session.access_token}`, apikey: SUPABASE_PUBLISHABLE_KEY },
  });
};
