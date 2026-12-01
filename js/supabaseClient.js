// 1) Crie um projeto em https://supabase.com
// 2) Em Project Settings > API, copie Project URL e anon/public key.
// 3) Cole os dois valores abaixo. Nunca coloque a service_role key no site.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://pmtuxwsvrpyhsndazhtt.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_1ch5rp9J5HvsBuLf29mR4A_T6xMH5EM";

export const isConfigured =
  SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("COLE_AQUI") &&
  SUPABASE_ANON_KEY.length > 30 &&
  !SUPABASE_ANON_KEY.includes("COLE_AQUI");

export const supabase = isConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;
