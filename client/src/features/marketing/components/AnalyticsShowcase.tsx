import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CountUp } from "../ui/CountUp";
import { GradientText } from "../ui/GradientText";
import { Reveal } from "../ui/Reveal";

const SAMPLE_SERIES = [
  { day: "Mon", impressions: 4200, engagements: 380 },
  { day: "Tue", impressions: 5800, engagements: 520 },
  { day: "Wed", impressions: 5100, engagements: 470 },
  { day: "Thu", impressions: 7900, engagements: 740 },
  { day: "Fri", impressions: 9400, engagements: 910 },
  { day: "Sat", impressions: 8800, engagements: 860 },
  { day: "Sun", impressions: 11200, engagements: 1180 },
];

export function AnalyticsShowcase() {
  return (
    <section className="relative border-y border-white/10 bg-[#0B0614]/50 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-widest text-[#FF2E4D] uppercase">
              Verified Analytics
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              Clear metrics, <GradientText>zero guesswork.</GradientText>
            </h2>
          </div>
          <span className="self-start rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/75 sm:self-auto">
            Sample data
          </span>
        </Reveal>

        <Reveal delay={0.08} className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            { label: "Total Impressions", value: 52400, suffix: "" },
            { label: "Engagements", value: 5060, suffix: "" },
            { label: "Scheduled Reliability", value: 99, suffix: "%" },
          ].map((stat) => (
            <div key={stat.label} className="marketing-glass rounded-2xl p-5">
              <div className="text-xs font-medium text-white/55 uppercase tracking-wider">
                {stat.label}
              </div>
              <div className="marketing-display mt-2 text-3xl font-semibold text-white">
                <CountUp end={stat.value} suffix={stat.suffix} />
              </div>
            </div>
          ))}
        </Reveal>

        <Reveal delay={0.14} className="mt-6">
          <div className="marketing-glass rounded-2xl p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-white">
                Impressions &amp; Engagements
              </span>
              <span className="text-xs text-white/55">Sample data · Exportable CSV</span>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={SAMPLE_SERIES}>
                  <defs>
                    <linearGradient id="mkNeonImpressions" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FF6A1A" stopOpacity={0.45} />
                      <stop offset="50%" stopColor="#FF2E4D" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#8B3DFF" stopOpacity={0.04} />
                    </linearGradient>
                    <linearGradient id="mkNeonEngagements" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#B26BFF" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#8B3DFF" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="day" stroke="rgba(255,255,255,0.45)" fontSize={12} />
                  <YAxis stroke="rgba(255,255,255,0.45)" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(11, 6, 20, 0.94)",
                      borderColor: "rgba(255, 106, 26, 0.4)",
                      borderRadius: "0.75rem",
                      color: "#fff",
                      boxShadow: "0 0 24px rgba(139, 61, 255, 0.35)",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="impressions"
                    stroke="#FF6A1A"
                    strokeWidth={2.2}
                    fill="url(#mkNeonImpressions)"
                  />
                  <Area
                    type="monotone"
                    dataKey="engagements"
                    stroke="#B26BFF"
                    strokeWidth={2}
                    fill="url(#mkNeonEngagements)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
