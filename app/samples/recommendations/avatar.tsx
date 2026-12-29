"use client";

import { createContext, type ReactNode } from "react";
import { STYLES, type AvatarStyle } from "./avatars";

/** Which style the layouts draw the default portraits in, so the two can be
    compared in place with ?avatar=. */
export const AvatarLook = createContext<AvatarStyle>(STYLES[0].id);

export function WithAvatar({ id, children }: { id?: string; children: ReactNode }) {
  const look = STYLES.find((a) => a.id === id) ?? STYLES[0];
  return <AvatarLook value={look.id}>{children}</AvatarLook>;
}
