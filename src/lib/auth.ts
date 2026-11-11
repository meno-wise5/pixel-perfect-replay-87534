import { supabase } from "@/integrations/supabase/client";
import { CONTEXT_TAGS, type ContextTag } from "./symptoms";

export interface Session {
  id: string;
  email: string;
  displayName: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  displayName: string;
  lifeStage: ContextTag;
}

export interface AuthProvider {
  signIn(email: string, password: string): Promise<void>;
  signUp(input: SignUpInput): Promise<{ needsConfirmation: boolean }>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
}

export const supabaseAuthProvider: AuthProvider = {
  async signIn(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  },
  async signUp({ email, password, displayName, lifeStage }) {
    if (!CONTEXT_TAGS.includes(lifeStage)) throw new Error("Please choose a journey stage.");
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { display_name: displayName, life_stage: lifeStage },
      },
    });
    if (error) throw new Error(error.message);
    return { needsConfirmation: data.session === null };
  },
  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },
  async requestPasswordReset(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new Error(error.message);
  },
  async updatePassword(password) {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(error.message);
  },
};
