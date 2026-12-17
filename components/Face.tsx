"use client";
import Avatar from "./Avatar";
import { FACES } from "@/lib/faces";
import type { Look } from "@/lib/cases";

/** Real photo when we have one for this suspect, otherwise the drawn avatar. */
export default function Face({ sid, look, size = 96, talking = false, uid = "a" }: { sid: string; look: Look; size?: number; talking?: boolean; uid?: string }) {
  const f = FACES[sid];
  if (!f) return <Avatar look={look} size={size} talking={talking} uid={uid} />;
  return (
    <div className={`relative ${talking ? "face-talk" : "face-idle"}`} style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={f.src} alt="" draggable={false} style={{ width: size, height: size, objectFit: "cover", objectPosition: f.pos ?? "center" }} />
      {talking && <span className="face-ring" />}
    </div>
  );
}
