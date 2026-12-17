"use client";
import dynamic from "next/dynamic";
const LG = dynamic(() => import("@/components/lastguest/LG"), { ssr: false, loading: () => <div className="fixed inset-0 grid place-items-center bg-black text-gold">Entering the palace…</div> });
export default function Page() { return <LG />; }
