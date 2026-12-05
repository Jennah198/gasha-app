"use client";
import { createContext, useContext } from "react";

export type View = "home" | "analyze" | "vault" | "companion" | "support" | "learn" | "community" | "link" | "privacy";
export const NavCtx = createContext<{ view: View; go: (v: View) => void; exit: () => void }>({ view: "home", go: () => {}, exit: () => {} });
export const useNav = () => useContext(NavCtx);
