import Image from "next/image";
import Link from "next/link";
import { logoBlanco } from "@/components/marketing/ui/logoBlanco";
import styles from "./LogoPanel.module.css";

export default function LogoPanel({ size }: { linkes: boolean; size: "sm" | "md" }) {
  return (
    <Link href="/" aria-label="Linkes.bio, ir al inicio"
      className={`relative inline-flex max-w-full shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 ${size === "md" ? "h-12 w-48" : "h-10 w-36 sm:w-40"}`}>
      <Image src="/logo-linkes.bio/logo.png" alt="" fill unoptimized className={styles.claro} />
      <Image src={logoBlanco} alt="" fill unoptimized className={styles.oscuro} />
    </Link>
  );
}
