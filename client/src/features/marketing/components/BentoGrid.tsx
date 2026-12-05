import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  FolderLock,
  Inbox,
  PenSquare,
  Sparkles,
  Workflow,
} from "lucide-react";
import { motion } from "motion/react";
import { BENTO_FEATURES } from "../config/features";
import { GradientText } from "../ui/GradientText";
import { Reveal } from "../ui/Reveal";
import { SpotlightCard } from "../ui/SpotlightCard";

function BentoMiniGraphic({ id }: { id: string }) {
  switch (id) {
    case "ai-studio":
      return (
        <div className="mt-4 rounded-xl border border-white/10 bg-[#05030A]/75 p-3">
          <div className="flex items-center justify-between text-[11px] text-white/60">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-[#FF6A1A]" aria-hidden="true" />
              Brand Voice Output
            </span>
            <span className="text-[#B26BFF]">Gemini</span>
          </div>
          <p className="mt-2 truncate text-xs text-white/85">
            &ldquo;Launch faster with unified multi-channel scheduling...&rdquo;
          </p>
          <div className="mt-2 flex gap-1.5">
            {["#SocialOps", "#Launch", "#AI"].map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-white/70"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      );
    case "composer":
      return (
        <div className="mt-4 rounded-xl border border-white/10 bg-[#05030A]/75 p-3">
          <div className="flex items-center justify-between text-[11px] text-white/60">
            <span>Variant Validation</span>
            <span className="text-emerald-400">Ready</span>
          </div>
          <div className="mt-2.5 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-white/75">LinkedIn · 210 / 3,000</span>
              <span className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
                <span className="block h-full w-1/4 rounded-full bg-[#8B3DFF]" />
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-white/75">X · 148 / 280</span>
              <span className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
                <span className="block h-full w-1/2 rounded-full bg-[#FF6A1A]" />
              </span>
            </div>
          </div>
        </div>
      );
    case "calendar":
      return (
        <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#05030A]/75 p-2.5">
          {["Mon", "Tue", "Wed"].map((day, idx) => (
            <div key={day} className="rounded-lg border border-white/8 bg-white/[0.03] p-2">
              <div className="text-[10px] text-white/50">{day}</div>
              <div
                className={`mt-1.5 h-2 w-full rounded-full ${
                  idx === 1 ? "bg-[#FF6A1A]" : "bg-[#8B3DFF]/60"
                }`}
              />
            </div>
          ))}
        </div>
      );
    case "inbox":
      return (
        <div className="mt-4 space-y-1.5 rounded-xl border border-white/10 bg-[#05030A]/75 p-3">
          {["@maya.designs · Instagram", "David Chen · LinkedIn"].map((row, idx) => (
            <div key={row} className="flex items-center justify-between text-[11px] text-white/80">
              <span className="truncate">{row}</span>
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  idx === 0 ? "bg-[#FF2E4D] animate-pulse" : "bg-emerald-400"
                }`}
              />
            </div>
          ))}
        </div>
      );
    case "analytics":
      return (
        <div className="mt-4 flex h-16 items-end gap-1.5 rounded-xl border border-white/10 bg-[#05030A]/75 p-3">
          {[35, 52, 46, 78, 64, 92].map((h, i) => (
            <motion.span
              key={i}
              initial={{ scaleY: 0.35 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.06 }}
              style={{
                height: `${h}%`,
                transformOrigin: "bottom",
                backgroundImage: "linear-gradient(180deg, #FF6A1A 0%, #FF2E4D 55%, #8B3DFF 100%)",
              }}
              className="flex-1 rounded-t-sm opacity-85"
            />
          ))}
        </div>
      );
    case "automations":
      return (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-[#05030A]/75 px-3 py-2.5 text-[11px]">
          <span className="text-white/80">Weekly Tips Rule</span>
          <span className="rounded-full border border-[#FF6A1A]/40 bg-[#FF6A1A]/15 px-2 py-0.5 text-[10px] text-[#FF6A1A]">
            Approval Required
          </span>
        </div>
      );
    case "approvals":
      return (
        <div className="mt-4 flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#05030A]/75 px-3 py-2.5 text-[11px]">
          {["Editor", "Admin", "Live"].map((step, i) => (
            <div key={step} className="flex items-center gap-1.5">
              <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-white/80">
                {step}
              </span>
              {i < 2 ? <span className="text-white/40">&rarr;</span> : null}
            </div>
          ))}
        </div>
      );
    default:
      return (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-[#05030A]/75 px-3 py-2.5 text-[11px]">
          <span className="text-white/80">Private Workspace Vault</span>
          <span className="text-[#B26BFF]">Drive Sync</span>
        </div>
      );
  }
}

const ICON_MAP: Record<string, typeof Sparkles> = {
  "ai-studio": Sparkles,
  composer: PenSquare,
  calendar: CalendarDays,
  inbox: Inbox,
  analytics: BarChart3,
  automations: Workflow,
  approvals: CheckCircle2,
  media: FolderLock,
};

export function BentoGrid() {
  return (
    <section id="features" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-widest text-[#FF6A1A] uppercase">
            Platform Architecture
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            Everything your team needs, <GradientText>without the noise.</GradientText>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/68 sm:text-base">
            Every workflow lives in one unified workspace—from AI drafting and role-gated approvals
            to scheduling and analytics.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-12">
          {BENTO_FEATURES.map((feature, idx) => {
            const Icon = ICON_MAP[feature.id] ?? Sparkles;
            return (
              <Reveal key={feature.id} delay={idx * 0.04} className={feature.span}>
                <SpotlightCard className="h-full p-6">
                  <div className="flex h-full flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-[#FF6A1A]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-white/70">
                          {feature.tag}
                        </span>
                      </div>
                      <h3 className="mt-4 text-lg font-semibold text-white">{feature.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-white/65">
                        {feature.description}
                      </p>
                    </div>
                    <BentoMiniGraphic id={feature.id} />
                  </div>
                </SpotlightCard>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
