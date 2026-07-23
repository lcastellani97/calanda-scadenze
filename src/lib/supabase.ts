import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL;

const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl) {
  throw new Error(
    "Variabile NEXT_PUBLIC_SUPABASE_URL mancante."
  );
}

if (!supabasePublishableKey) {
  throw new Error(
    "Variabile NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY mancante."
  );
}

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey
);