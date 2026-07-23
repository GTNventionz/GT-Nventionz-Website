"use client";

import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  applicationHref,
  AUDIENCE_SESSION_KEY,
  isAudiencePath,
  type AudiencePath,
} from "@/lib/audience";

export interface AudiencePreferenceValue {
  audience: AudiencePath | null;
  chooseAudience: (audience: AudiencePath) => void;
  applyHref: "/apply" | `/apply?audience=${AudiencePath}`;
}

const AudiencePreferenceContext =
  createContext<AudiencePreferenceValue | null>(null);

export function AudiencePreferenceProvider({ children }: PropsWithChildren) {
  const [audience, setAudience] = useState<AudiencePath | null>(null);

  useEffect(() => {
    try {
      const stored = window.sessionStorage.getItem(AUDIENCE_SESSION_KEY);

      if (isAudiencePath(stored)) {
        // The generic server render is deliberate; restore the cache only after mount.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAudience(stored);
      }
    } catch {
      // Audience state remains usable when storage is unavailable.
    }
  }, []);

  const value = useMemo<AudiencePreferenceValue>(
    () => ({
      audience,
      chooseAudience(nextAudience) {
        setAudience(nextAudience);

        try {
          window.sessionStorage.setItem(
            AUDIENCE_SESSION_KEY,
            nextAudience,
          );
        } catch {
          // Session storage is an optional cache, not a conversion dependency.
        }
      },
      applyHref: applicationHref(audience),
    }),
    [audience],
  );

  return (
    <AudiencePreferenceContext.Provider value={value}>
      {children}
    </AudiencePreferenceContext.Provider>
  );
}

export function useAudiencePreference(): AudiencePreferenceValue {
  const value = useContext(AudiencePreferenceContext);

  if (!value) {
    throw new Error(
      "useAudiencePreference must be used inside AudiencePreferenceProvider",
    );
  }

  return value;
}
