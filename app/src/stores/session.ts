type Account = {
  name: string | null;
  email: string;
  image: string | null;
  role: string | null;
};
import { apiFetch } from "../api/client";
import { defineStore } from "pinia";

type SessionUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  type?: string;
};
type AuthSession = { user?: SessionUser; expires?: string };

export const useSessionStore = defineStore("session", {
  state: () => ({
    session: null as AuthSession | null,
    profile: null as Account | null,
    loaded: false,
    loading: null as Promise<void> | null,
  }),
  getters: {
    isAuthenticated: (state) => Boolean(state.session?.user?.id),
    user: (state) => state.session?.user ?? null,
  },
  actions: {
    async loadProfile() {
      try {
        const result = await apiFetch<{ profile: { account: Account } }>(
          "/api/profile",
        );
        this.profile = result.profile.account;
      } catch {
        this.profile = null;
      }
    },
    async load(force = false) {
      if (this.loaded && !force) return;
      if (this.loading) return this.loading;
      this.loading = (async () => {
        try {
          const response = await fetch("/api/auth/session", {
            credentials: "include",
            headers: { Accept: "application/json" },
          });
          if (!response.ok) throw new Error("Unable to load session");
          this.session = (await response.json()) as AuthSession;
          this.loaded = true;
        } finally {
          this.loading = null;
        }
      })();
      return this.loading;
    },
    async signIn(email: string, password: string) {
      const csrfResponse = await fetch("/api/auth/csrf", {
        credentials: "include",
      });
      if (!csrfResponse.ok) throw new Error("Unable to initialize sign-in");
      const { csrfToken } = (await csrfResponse.json()) as {
        csrfToken: string;
      };
      const body = new URLSearchParams({
        csrfToken,
        email,
        password,
        callbackUrl: window.location.origin + "/",
      });
      const response = await fetch("/api/auth/callback/credentials", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "X-Auth-Return-Redirect": "1",
        },
        body,
      });
      if (!response.ok) throw new Error("Sign-in request failed");
      await this.load(true);
      if (!this.isAuthenticated) throw new Error("Invalid email or password");
    },
    async signOut() {
      const response = await fetch("/api/auth/csrf", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Unable to initialize sign-out");
      const { csrfToken } = (await response.json()) as { csrfToken: string };
      await fetch("/api/auth/signout", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ csrfToken, callbackUrl: "/login" }),
      });
      this.profile = null;
      this.session = null;
      this.loaded = true;
    },
  },
});
