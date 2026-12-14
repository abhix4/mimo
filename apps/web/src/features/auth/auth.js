import { createClient } from "@supabase/supabase-js";

// Supabase may remove OAuth parameters while restoring the session, before
// React Router mounts. Capture them before creating the auth client.
export const initialAuthCallback = typeof window !== 'undefined' && (
  new URLSearchParams(window.location.search).has('code') ||
  new URLSearchParams(window.location.hash.slice(1)).has('access_token')
);

// Assuming you have a function to get environment variables

// Make sure to restart your development server after adding or changing environment variables in .env

if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
  throw new Error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in apps/web/.env.");
}

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
);



export const login = async () => {
  try {
    const {data , error} = await supabase.auth.signInWithOAuth({
      provider:"google",
      options: {
        redirectTo: import.meta.env.VITE_REDIRECT_URL // <- Define this in your .env file
      }
    })
  } catch (e) {
    console.log(e)
  }   
}

export const getUser =async () => {
  try {
    const {data :{user}} = await supabase.auth.getUser()
    return user;
  } catch (e) {
    console.log(e)
  }
}
