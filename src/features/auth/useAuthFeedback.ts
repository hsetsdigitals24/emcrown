// Client feedback: show the latest form result in the shared admin toast stack.
"use client";
import { useEffect } from "react";
import { useToast } from "@/components/ui/ToastProvider";
import type { AuthState } from "@/types/auth";

export function useAuthFeedback(state: AuthState, pending: boolean) {
  const notify = useToast();

  useEffect(() => {
    // Clear this form's notice when another attempt starts or the form unmounts.
    if (!pending && state.message) return notify(state.message, state.success);
  }, [notify, pending, state]);
}
