"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import type { Role, Staff } from "@/lib/types";

interface RoleState {
  role: Role;
  staffId: string | null; // フロント担当者として振る舞う担当者ID
  setRole: (r: Role) => void;
  setStaffId: (id: string | null) => void;
  canEdit: boolean; // admin / front
  isAdmin: boolean;
}

const Ctx = createContext<RoleState | null>(null);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<Role>("admin");
  const [staffId, setStaffIdState] = useState<string | null>(null);

  useEffect(() => {
    const r = (localStorage.getItem("role") as Role) || "admin";
    const s = localStorage.getItem("staffId");
    setRoleState(r);
    setStaffIdState(s || null);
  }, []);

  const setRole = (r: Role) => {
    setRoleState(r);
    localStorage.setItem("role", r);
  };
  const setStaffId = (id: string | null) => {
    setStaffIdState(id);
    if (id) localStorage.setItem("staffId", id);
    else localStorage.removeItem("staffId");
  };

  return (
    <Ctx.Provider
      value={{
        role,
        staffId,
        setRole,
        setStaffId,
        canEdit: role === "admin" || role === "front",
        isAdmin: role === "admin",
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useRole(): RoleState {
  const c = useContext(Ctx);
  if (!c) throw new Error("useRole must be used within RoleProvider");
  return c;
}
