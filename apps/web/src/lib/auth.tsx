"use client";

import {
  ClerkProvider,
  SignInButton,
  SignedIn,
  SignedOut,
  UserButton,
  useAuth,
} from "@clerk/nextjs";
import type { ReactNode } from "react";

const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
export const isClerkEnabled = Boolean(publishableKey && !publishableKey.includes("replace_me"));

export function AuthProvider({ children }: { children: ReactNode }) {
  if (!isClerkEnabled) {
    return <>{children}</>;
  }
  return <ClerkProvider>{children}</ClerkProvider>;
}

export function useAppAuth() {
  if (!isClerkEnabled) {
    return {
      isLoaded: true,
      isSignedIn: false,
      userId: null as string | null,
      getToken: async () => null as string | null,
    };
  }
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const auth = useAuth();
  return {
    isLoaded: auth.isLoaded,
    isSignedIn: Boolean(auth.isSignedIn),
    userId: auth.userId ?? null,
    getToken: () => auth.getToken(),
  };
}

export function AppAuthControls({ signInLabel }: { signInLabel: string }) {
  if (!isClerkEnabled) {
    return null;
  }
  return (
    <>
      <SignedOut>
        <SignInButton mode="modal">
          <button
            type="button"
            style={{
              background: "#1e5233",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "6px 14px",
              fontWeight: 600,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            {signInLabel}
          </button>
        </SignInButton>
      </SignedOut>
      <SignedIn>
        <UserButton />
      </SignedIn>
    </>
  );
}
