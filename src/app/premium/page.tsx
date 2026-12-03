import type { Metadata } from "next";
import { Archivo, DM_Mono, Inter_Tight, Yellowtail } from "next/font/google";
import Site from "@/components/premium/Site";
import "./premium.css";

const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--mj-display" });
const sans = Inter_Tight({ subsets: ["latin"], variable: "--mj-sans" });
const mono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--mj-mono" });
const script = Yellowtail({ subsets: ["latin"], weight: "400", variable: "--mj-script" });

export const metadata: Metadata = {
  title: "Majestic Car Wash | Hand Car Wash & Detailing in Beverly Grove, LA",
  description:
    "Beverly Grove's hand car wash and complete auto detailing. Washes from $31.99, full detail services, Majestic Club member pricing from $24.99/mo. One block west of Fairfax.",
};

export default function Page() {
  return (
    <div className={`${display.variable} ${sans.variable} ${mono.variable} ${script.variable}`}>
      <Site />
    </div>
  );
}
