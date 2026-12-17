"use client";
import dynamic from "next/dynamic";
const Doctor = dynamic(() => import("@/components/doctor/Doctor"), { ssr: false });
export default function Page() { return <Doctor />; }
