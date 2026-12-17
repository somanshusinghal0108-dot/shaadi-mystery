"use client";
import dynamic from "next/dynamic";
const Drive = dynamic(() => import("@/components/drive/Drive"), { ssr: false });
export default function Page() { return <Drive />; }
