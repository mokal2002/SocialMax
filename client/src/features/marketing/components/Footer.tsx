import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="relative bg-[#05030A] pt-10 pb-12">
      {/* Glowing gradient divider */}
      <div
        aria-hidden="true"
        className="mx-auto mb-10 h-px max-w-7xl opacity-70"
        style={{
          backgroundImage:
            "linear-gradient(90deg, transparent 0%, #FF6A1A 25%, #FF2E4D 50%, #8B3DFF 75%, transparent 100%)",
        }}
      />

      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-sm text-white/60 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-bold text-white"
            style={{
              backgroundImage: "linear-gradient(135deg, #FF6A1A 0%, #FF2E4D 50%, #8B3DFF 100%)",
            }}
          >
            SM
          </span>
          <span className="font-semibold text-white">SocialMax</span>
          <span className="text-white/35">·</span>
          <span className="text-xs text-white/50">AI Social Media Command</span>
        </div>

        <div className="flex items-center gap-6 text-xs">
          <Link to="/register" className="text-white/75 transition-colors hover:text-white">
            Register
          </Link>
          <Link to="/login" className="text-white/75 transition-colors hover:text-white">
            Sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}
