"use client";

import { createContext, useContext } from "react";
import type { Role } from "@/lib/roles";

type Ctx = { role: Role; canWrite: boolean; isAdmin: boolean };
const RoleCtx = createContext<Ctx>({ role: "viewer", canWrite: false, isAdmin: false });

export function RoleProvider({ role, children }: { role: Role; children: React.ReactNode }) {
  return (
    <RoleCtx.Provider value={{ role, canWrite: role !== "viewer", isAdmin: role === "admin" }}>
      {children}
    </RoleCtx.Provider>
  );
}

export const useRole = () => useContext(RoleCtx);
