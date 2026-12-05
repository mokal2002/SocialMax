import { ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { GradientText } from "../ui/GradientText";
import { Reveal } from "../ui/Reveal";

const ROLES = [
  {
    role: "Owner",
    summary: "Full workspace control, billing/keys, member roles, and deletion.",
    badge: "Full Control",
  },
  {
    role: "Admin",
    summary: "Approve or reject drafts, manage channels, and configure automations.",
    badge: "Approve & Publish",
  },
  {
    role: "Editor",
    summary: "Create AI-assisted drafts, upload media, and submit posts for review.",
    badge: "Draft & Submit",
  },
  {
    role: "Viewer",
    summary: "Read-only access to calendar, approved queue, and analytics exports.",
    badge: "Read Only",
  },
] as const;

export function WorkflowSection() {
  const reduced = useReducedMotion();

  return (
    <section id="workflow" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-widest text-[#B26BFF] uppercase">
            Team Governance &amp; RBAC
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            Built for teams that <GradientText>review before publishing.</GradientText>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/68 sm:text-base">
            Every workspace enforces role-based permissions and approval gates across Composer,
            Calendar, Automations, and Settings.
          </p>
        </Reveal>

        {/* Animated SVG Approval Pipeline */}
        <div className="marketing-glass relative mt-12 overflow-hidden rounded-2xl p-6 sm:p-8">
          <div className="hidden items-center justify-between gap-2 md:flex">
            {[
              "Draft Created",
              "Submitted for Review",
              "Admin Approved",
              "Scheduled / Published",
            ].map((node, i) => (
              <div key={node} className="flex flex-1 items-center">
                <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#05030A]/80 px-4 py-2.5 text-xs font-medium text-white">
                  <ShieldCheck className="h-4 w-4 text-[#FF6A1A]" aria-hidden="true" />
                  <span>{node}</span>
                </div>
                {i < 3 ? (
                  <svg viewBox="0 0 80 12" className="mx-2 h-3 flex-1" aria-hidden="true">
                    <motion.path
                      d="M 2 6 L 78 6"
                      stroke="url(#mkWorkflowGrad)"
                      strokeWidth="2"
                      strokeLinecap="round"
                      initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
                      whileInView={{ pathLength: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7, delay: i * 0.2 }}
                    />
                    <defs>
                      <linearGradient id="mkWorkflowGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#FF6A1A" />
                        <stop offset="50%" stopColor="#FF2E4D" />
                        <stop offset="100%" stopColor="#8B3DFF" />
                      </linearGradient>
                    </defs>
                  </svg>
                ) : null}
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES.map((item, idx) => (
              <Reveal key={item.role} delay={idx * 0.06}>
                <div className="h-full rounded-xl border border-white/10 bg-[#05030A]/75 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-semibold text-white">{item.role}</span>
                    <span className="rounded-full border border-[#8B3DFF]/35 bg-[#8B3DFF]/15 px-2 py-0.5 text-[10px] font-medium text-[#B26BFF]">
                      {item.badge}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-white/65">{item.summary}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
