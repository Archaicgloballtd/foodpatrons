import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // People stay signed in on their device until they press "Sign out": the
    // session is saved in the browser and renewed automatically. These are the
    // library defaults, written out so nobody changes them by accident.
    persistSession: true,
    autoRefreshToken: true,
    // Signs people in when they arrive from the email confirmation link.
    detectSessionInUrl: true,
  },
});
