import { Router } from "express";
import { requireAuth, requireWorkspaceRole } from "../../middleware/auth.js";
import { AnalyticsSnapshotModel } from "../../models/AnalyticsSnapshot.js";
import { SocialAccountModel } from "../../models/SocialAccount.js";

export const workspaceAnalyticsRouter = Router({ mergeParams: true });

workspaceAnalyticsRouter.use(requireAuth);

workspaceAnalyticsRouter.get(
  "/",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  async (req, res, next) => {
    try {
      const workspaceId = String(req.params.workspaceId);
      const from = typeof req.query.from === "string" ? new Date(req.query.from) : null;
      const to = typeof req.query.to === "string" ? new Date(req.query.to) : null;
      const provider = typeof req.query.provider === "string" ? req.query.provider : undefined;

      const query: Record<string, unknown> = { workspaceId };
      if (provider && provider !== "all") query.provider = provider;
      if (from || to) {
        const dateFilter: Record<string, Date> = {};
        if (from && !Number.isNaN(from.getTime())) dateFilter.$gte = from;
        if (to && !Number.isNaN(to.getTime())) dateFilter.$lte = to;
        if (Object.keys(dateFilter).length > 0) query.metricDate = dateFilter;
      }

      const [snapshots, accounts] = await Promise.all([
        AnalyticsSnapshotModel.find(query).sort({ metricDate: 1 }).limit(180),
        SocialAccountModel.find({ workspaceId }),
      ]);

      const formatted = snapshots.map((s) => ({
        id: String(s._id),
        provider: s.provider,
        metricDate: s.metricDate.toISOString().slice(0, 10),
        metrics: s.metrics,
        source: s.source,
        fetchedAt: s.fetchedAt.toISOString(),
      }));

      res.status(200).json({
        snapshots: formatted,
        accountCapabilities: accounts.map((a) => ({
          id: String(a._id),
          provider: a.provider,
          displayName: a.displayName,
          analyticsSupported: a.capabilities.analytics,
        })),
      });
    } catch (err) {
      next(err);
    }
  },
);

workspaceAnalyticsRouter.get(
  "/export.csv",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  async (req, res, next) => {
    try {
      const workspaceId = String(req.params.workspaceId);
      const snapshots = await AnalyticsSnapshotModel.find({ workspaceId }).sort({ metricDate: 1 });
      const header =
        "date,provider,impressions,reach,engagements,clicks,followers,source,fetchedAt\n";
      const rows = snapshots
        .map(
          (s) =>
            `${s.metricDate.toISOString().slice(0, 10)},${s.provider},${s.metrics.impressions},${s.metrics.reach},${s.metrics.engagements},${s.metrics.clicks},${s.metrics.followers},"${s.source.replace(/"/g, '""')}",${s.fetchedAt.toISOString()}`,
        )
        .join("\n");

      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="socialmax-analytics.csv"');
      res.status(200).send(header + rows);
    } catch (err) {
      next(err);
    }
  },
);
