import Link from "next/link";
import { appPath } from "@/lib/utils";

export function OpenFlatBand() {
  return (
    <section id="openflat" className="container-main py-6" aria-labelledby="openflat-heading">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-white/20 bg-dark-gray p-4 sm:px-6">
        <div>
          <p className="text-sm text-muted">2026/11/17 賽事回顧</p>
          <h2 id="openflat-heading" className="mt-1 text-xl">詐騙來電，Whoscall 開扁</h2>
        </div>
        <Link href={appPath("/punchboard")} className="btn-dark-outline text-sm">
          查拳擊機成績
        </Link>
      </div>
    </section>
  );
}
