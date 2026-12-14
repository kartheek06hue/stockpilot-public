"use client";

import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from "react";
import { createSession, inventoryReducer, type Session, type SessionAction } from "@/domain/transitions";

const SessionContext = createContext<{ state: Session; dispatch: Dispatch<SessionAction> } | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(inventoryReducer, undefined, createSession);
  return <SessionContext.Provider value={{ state, dispatch }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error("StockPilot requires a session provider.");
  return context;
}
