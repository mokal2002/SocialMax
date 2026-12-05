import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-all duration-300",
        scrolled ? "bg-[#0E0918]/75 backdrop-blur-xl" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          <span className="marketing-display text-lg font-medium tracking-tight text-white">
            SocialMax
          </span>
          <span className="rounded-full border border-white/25 px-2 py-0.5 text-[10px] font-medium tracking-[0.08em] text-white/80">
            BETA
          </span>
        </Link>

        <Link
          to="/register"
          className="inline-flex h-9 items-center justify-center rounded-full bg-white px-5 text-sm font-medium text-black shadow-[0_0_24px_rgba(255,255,255,0.18)] transition-all duration-200 hover:scale-[1.03] hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          Register
        </Link>
      </div>
    </header>
  );
}
