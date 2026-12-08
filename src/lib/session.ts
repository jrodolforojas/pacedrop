"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCavos } from "@cavos/kit/react";
import type { CavosStellar } from "@cavos/kit/stellar";
import { saveProfile } from "./account";
import { OTHER_ROLE, ROLE_HOME, type Role, isRole } from "./role";
import { supabase } from "./supabase/browser";
import type { Tables } from "./supabase/database.types";

export type Profile = Tables<"profiles">;

export type Session = {
  wallet: CavosStellar;
  profile: Profile;
  signOut: () => void;
  switchRole: () => Promise<void>;
};

export function useSession(requiredRole: Role): Session | null {
  const { isLoading, wallet, logout } = useCavos();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);

  const stellar = wallet?.chain === "stellar" ? wallet : null;
  const address = stellar?.address;

  useEffect(() => {
    if (isLoading) return;
    if (!address) {
      router.replace("/");
      return;
    }

    let active = true;
    supabase
      .from("profiles")
      .select()
      .eq("stellar_address", address)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        if (!data || !isRole(data.role)) return router.replace("/");
        if (data.role !== requiredRole) {
          return router.replace(ROLE_HOME[data.role]);
        }
        setProfile(data);
      });
    return () => {
      active = false;
    };
  }, [isLoading, address, requiredRole, router]);

  if (!stellar || !profile) return null;

  return {
    wallet: stellar,
    profile,
    signOut: () => {
      logout();
      router.replace("/");
    },
    switchRole: async () => {
      const role = OTHER_ROLE[requiredRole];
      await saveProfile({
        cavosUserId: profile.cavos_user_id,
        role,
        name: profile.name,
        stellarAddress: stellar.address,
      });
      router.replace(ROLE_HOME[role]);
    },
  };
}
