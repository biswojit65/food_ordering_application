"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { io, Socket } from "socket.io-client";
import { env } from "@/lib/env";
import { tokenStore } from "@/lib/tokenStore";
import { useAuthStore } from "@/stores/authStore";

interface SocketCtx {
  socket: Socket | null;
  connected: boolean;
}
const Ctx = createContext<SocketCtx>({ socket: null, connected: false });

export function useSocket() {
  return useContext(Ctx);
}

export default function SocketProvider({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const token = tokenStore.getAccess();
    if (!user || !token) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      setConnected(false);
      return;
    }

    const s = io(env.wsUrl, {
      path: "/ws",
      auth: { token },
      transports: ["websocket"],
      reconnection: true,
      reconnectionDelay: 500,
      reconnectionDelayMax: 5_000,
    });

    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));

    socketRef.current = s;
    return () => {
      s.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [user?.id]);

  return <Ctx.Provider value={{ socket: socketRef.current, connected }}>{children}</Ctx.Provider>;
}
