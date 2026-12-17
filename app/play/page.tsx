"use client";
import dynamic from "next/dynamic";

const Game = dynamic(() => import("@/components/palace/Game"), { ssr: false, loading: () => <div className="fixed inset-0 grid place-items-center bg-black text-gold">Building the palace…</div> });
export default function Play() { return <Game />; }
