/**
 * Auth provider interface. The demo uses a local mock; swap `mockAuthProvider`
 * for a real implementation later without touching the UI.
 */
export interface Session {
  email: string;
  displayName: string;
}

export interface AuthProvider {
  signIn(email: string): Promise<Session>;
  signOut(): Promise<void>;
}

export const mockAuthProvider: AuthProvider = {
  async signIn(email) {
    await new Promise((r) => setTimeout(r, 700));
    const name: string = (email.split("@")[0] ?? "").split(/[._-]/)[0] || "there";
    return { email, displayName: name.charAt(0).toUpperCase() + name.slice(1) };
  },
  async signOut() {},
};
