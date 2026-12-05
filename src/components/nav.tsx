"use client";
import { createContext, useContext } from "react";

export type View = "home" | "analyze" | "vault" | "companion" | "support" | "learn" | "community" | "link" | "privacy";
export const NavCtx = createContext<{ view: View; go: (v: View, intent?: string) => void; exit: () => void; intent: string | null }>({ view: "home", go: () => {}, exit: () => {}, intent: null });
export const useNav = () => useContext(NavCtx);
