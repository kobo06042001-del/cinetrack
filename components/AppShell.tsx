"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";

import AppFooter from "@/components/AppFooter";
import AppHeader from "@/components/AppHeader";
import GlobalSidebar from "@/components/GlobalSidebar";
import PageTransition from "@/components/PageTransition";
import { useWatchlistStore } from "@/store/watchlistStore";

interface AppShellProps {
  children: ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
  const hydrateFromServer = useWatchlistStore((state) => state.hydrateFromServer);

  useEffect(() => {
    void hydrateFromServer();
  }, [hydrateFromServer]);

  return (
    <>
      <div className="grid h-[3px] grid-cols-3">
        <div className="bg-[var(--red)]" />
        <div className="bg-[var(--yel)]" />
        <div className="bg-[var(--blu)]" />
      </div>
      <AppHeader />
      <div className="mx-auto flex w-full max-w-[1400px]">
        <GlobalSidebar />
        <div className="min-w-0 flex-1">
          <PageTransition>{children}</PageTransition>
        </div>
      </div>
      <AppFooter />
    </>
  );
}
