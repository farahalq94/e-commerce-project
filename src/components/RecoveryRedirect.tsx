"use client";

import { useEffect } from "react";
import { recoveryTokens, RESET_PATH } from "@shared/passwordReset";

/**
 * Supabase opens the home page when a reset link names no page (as from the
 * phone app) or one it isn't set up to allow. This sends those on to the reset page.
 */
export function RecoveryRedirect() {
  useEffect(() => {
    const { hash, pathname } = window.location;
    if (pathname !== RESET_PATH && recoveryTokens(hash)) window.location.replace(RESET_PATH + hash);
  }, []);
  return null;
}
