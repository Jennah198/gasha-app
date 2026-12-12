"use client";
import { createContext, useContext } from "react";

export type View = "home" | "analyze" | "vault" | "companion" | "support" | "learn" | "community" | "link" | "privacy";
/** Views behind sign-in and the second lock. Everything else is open after the calculator. */
export const PRIVATE: View[] = ["analyze", "vault", "companion", "community"];
export const PUBLIC: View[] = ["support", "link", "learn", "privacy"];
export const NavCtx = createContext<{ view: View; go: (v: View, intent?: string) => void; exit: () => void; intent: string | null }>({ view: "home", go: () => {}, exit: () => {}, intent: null });
export const useNav = () => useContext(NavCtx);
