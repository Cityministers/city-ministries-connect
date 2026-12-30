import { supabase } from "@/integrations/supabase/client";

/** Creates an email account. Returns false when the member must confirm their email before they are signed in. */
export async function createAccount(
  email: string,
  password: string,
  returnTo: string | undefined,
): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: returnTo ? { emailRedirectTo: returnTo } : undefined,
  });
  if (error) throw error;
  return data.session !== null;
}

/** Emails a link to choose a new password; the link opens the website's reset page. */
export async function sendPasswordReset(
  email: string,
  resetUrl: string | undefined,
): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(
    email,
    resetUrl ? { redirectTo: resetUrl } : undefined,
  );
  if (error) throw error;
}
