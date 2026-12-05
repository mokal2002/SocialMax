import {
  Camera,
  Globe,
  Hash,
  Linkedin,
  MessageSquare,
  PlayCircle,
  Share2,
  Video,
} from "lucide-react";
import { SUPPORTED_PLATFORMS } from "../config/copy";

const PLATFORM_ICONS = [Camera, Globe, Linkedin, PlayCircle, Hash, Video, Share2, MessageSquare];

export function LogoMarquee() {
  const items = [...SUPPORTED_PLATFORMS, ...SUPPORTED_PLATFORMS];

  return (
    <section
      aria-label="Supported social platforms"
      className="relative border-y border-white/10 bg-[#0B0614]/60 py-10"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="mb-6 text-center text-xs font-medium tracking-widest text-white/50 uppercase">
          Built for every major social channel
        </p>

        <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
          <div className="marketing-marquee-track flex w-max gap-4">
            {items.map((platform, idx) => {
              const Icon = PLATFORM_ICONS[idx % PLATFORM_ICONS.length]!;
              return (
                <div
                  key={`${platform.name}-${idx}`}
                  className="marketing-glass flex shrink-0 items-center gap-3 rounded-xl px-5 py-3"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#B26BFF]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="text-left">
                    <div className="text-sm font-medium text-white">{platform.name}</div>
                    <div className="text-[11px] text-white/50">{platform.handle}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
