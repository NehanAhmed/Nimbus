import { useMemo } from "react";
import { Link, useParams } from "react-router";
import { motion } from "framer-motion";
import {
  ArrowLeftIcon,
  BarChart3Icon,
  CheckCircle2Icon,
  CircleIcon,
  ClockIcon,
  GaugeIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type {
  Burndown,
  LabelDistributionRow,
  WorkloadRow,
} from "../../features/analytics/api/analytics-api";
import { useWorkspaceAnalytics } from "../../features/analytics/queries/use-analytics";
import { useWorkspace } from "../../features/workspaces/queries/use-workspace";
import { ApiError } from "../../lib/api";

const STATUS_LABELS: Record<string, string> = {
  todo: "To do",
  in_progress: "In progress",
  in_review: "In review",
  done: "Done",
};

const PRIORITY_LABELS: Record<string, string> = {
  none: "None",
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

const TYPE_LABELS: Record<string, string> = {
  bug: "Bug",
  task: "Task",
  feature: "Feature",
  epic: "Epic",
  story: "Story",
};

export function AnalyticsPage() {
  const { workspaceSlug } = useParams();
  const { data: workspace, isPending: isWorkspacePending } =
    useWorkspace(workspaceSlug);
  const {
    data: analytics,
    isPending: isAnalyticsPending,
    isError: isAnalyticsError,
    error: analyticsError,
    refetch: refetchAnalytics,
  } = useWorkspaceAnalytics(workspaceSlug);

  return (
    <div className="flex flex-col gap-6">
      {isWorkspacePending && <AnalyticsPageSkeleton />}

      {isAnalyticsError && (
        <Alert variant="destructive">
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>
              {analyticsError instanceof ApiError
                ? analyticsError.message
                : "Failed to load analytics."}
            </span>
            <Button variant="outline" size="sm" onClick={() => refetchAnalytics()}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {!isWorkspacePending && workspace && (
        <>
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="mr-auto -ml-2 text-muted-foreground"
              >
                <Link to={`/workspaces/${workspace.slug}`}>
                  <ArrowLeftIcon className="size-4" aria-hidden="true" />
                  Back to {workspace.name}
                </Link>
              </Button>
              <h1 className="font-heading text-2xl font-semibold tracking-tight">
                Analytics
              </h1>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <BarChart3Icon className="size-3.5" aria-hidden="true" />
                Workspace health, delivery, and workload
              </p>
            </div>
          </header>

          {isAnalyticsPending && <AnalyticsChartsSkeleton />}

          {!isAnalyticsPending && analytics && (
            <AnalyticsCharts analytics={analytics} />
          )}
        </>
      )}
    </div>
  );
}

function AnalyticsCharts({
  analytics,
}: {
  analytics: NonNullable<ReturnType<typeof useWorkspaceAnalytics>["data"]>;
}) {
  const { overview, burndown } = analytics;
  const statCards = [
    {
      label: "Total issues",
      value: overview.total,
      icon: CircleIcon,
    },
    {
      label: "Open",
      value: overview.open,
      icon: GaugeIcon,
    },
    {
      label: "Done",
      value: overview.done,
      icon: CheckCircle2Icon,
    },
    {
      label: "Completion rate",
      value: `${overview.completionRate}%`,
      icon: SparklesIcon,
    },
    {
      label: "Avg cycle time",
      value: `${overview.avgCycleTimeDays}d`,
      icon: ClockIcon,
    },
    {
      label: "Open estimate",
      value: overview.openEstimateTotal,
      icon: UsersIcon,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card, index) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.3 }}
          >
            <Card>
              <CardContent className="flex flex-col gap-2 py-4">
                <span className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                  <card.icon className="size-3.5" aria-hidden="true" />
                  {card.label}
                </span>
                <span className="font-heading text-2xl font-semibold tabular-nums">
                  {card.value}
                </span>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DistributionCard
          title="By status"
          description="Issues in each workflow state"
          rows={analytics.statusDistribution.map((bucket) => ({
            label: STATUS_LABELS[bucket.key] ?? bucket.key,
            count: bucket.count,
          }))}
          total={overview.total}
        />
        <DistributionCard
          title="By priority"
          description="Open and closed issues by priority"
          rows={analytics.priorityDistribution.map((bucket) => ({
            label: PRIORITY_LABELS[bucket.key] ?? bucket.key,
            count: bucket.count,
          }))}
          total={overview.total}
        />
        <DistributionCard
          title="By type"
          description="Issue mix across the workspace"
          rows={analytics.typeDistribution.map((bucket) => ({
            label: TYPE_LABELS[bucket.key] ?? bucket.key,
            count: bucket.count,
          }))}
          total={overview.total}
        />
        <LabelDistributionCard rows={analytics.labelDistribution} total={overview.total} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <WorkloadCard rows={analytics.workload} />
        <VelocityCard
          weeks={analytics.velocity.map((row) => ({
            week: row.week,
            count: row.count,
          }))}
          max={Math.max(1, ...analytics.velocity.map((row) => row.count))}
        />
      </div>

      {burndown && <BurndownCard burndown={burndown} />}
    </div>
  );
}

function DistributionCard({
  title,
  description,
  rows,
  total,
}: {
  title: string;
  description: string;
  rows: { label: string; count: number }[];
  total: number;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {rows.length === 0 && (
          <p className="text-sm text-muted-foreground">No issues yet.</p>
        )}
        {rows.map((row) => (
          <DistributionBar key={row.label} label={row.label} count={row.count} total={total} />
        ))}
      </CardContent>
    </Card>
  );
}

function DistributionBar({
  label,
  count,
  total,
}: {
  label: string;
  count: number;
  total: number;
}) {
  const percent = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-28 shrink-0 text-sm">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-primary/10">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="w-10 shrink-0 text-right text-sm tabular-nums text-muted-foreground">
        {count}
      </span>
    </div>
  );
}

function LabelDistributionCard({
  rows,
  total,
}: {
  rows: LabelDistributionRow[];
  total: number;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>By label</CardTitle>
        <CardDescription>Issues tagged with each label</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {rows.length === 0 && (
          <p className="text-sm text-muted-foreground">No labels in use yet.</p>
        )}
        {rows.map((row) => (
          <div key={row.labelId} className="flex items-center gap-3">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: row.color }}
              aria-hidden="true"
            />
            <span className="w-28 shrink-0 truncate text-sm">{row.name}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-primary/10">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500"
                style={{
                  width: `${total > 0 ? Math.round((row.count / total) * 100) : 0}%`,
                }}
              />
            </div>
            <span className="w-10 shrink-0 text-right text-sm tabular-nums text-muted-foreground">
              {row.count}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function WorkloadCard({ rows }: { rows: WorkloadRow[] }) {
  const maxCount = Math.max(1, ...rows.map((row) => row.count));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Workload</CardTitle>
        <CardDescription>Open issues per assignee</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {rows.length === 0 && (
          <p className="text-sm text-muted-foreground">Nothing assigned yet.</p>
        )}
        {rows.map((row) => (
          <div key={row.assigneeId} className="flex items-center gap-3">
            <Avatar className="size-6 shrink-0">
              <AvatarImage src={row.avatarUrl ?? undefined} alt="" />
              <AvatarFallback className="text-xs">
                {row.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="w-32 shrink-0 truncate text-sm">{row.name}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-primary/10">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500"
                style={{ width: `${(row.count / maxCount) * 100}%` }}
              />
            </div>
            <span className="w-16 shrink-0 text-right text-sm tabular-nums text-muted-foreground">
              {row.count} · {row.estimateTotal} pts
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function VelocityCard({
  weeks,
  max,
}: {
  weeks: { week: string; count: number }[];
  max: number;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Velocity</CardTitle>
        <CardDescription>Issues completed per week, last 8 weeks</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex h-40 items-end gap-3">
          {weeks.map((row) => (
            <div
              key={row.week}
              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
            >
              <span className="text-xs tabular-nums text-muted-foreground">
                {row.count}
              </span>
              <div
                className="w-full rounded-t-md bg-primary/70"
                style={{ height: `${(row.count / max) * 100}%` }}
              />
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {row.week.replace("W", "W")}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function BurndownCard({ burndown }: { burndown: Burndown }) {
  const points = useMemo(() => {
    const { actual, ideal, totalPoints } = burndown;
    const maxY = Math.max(totalPoints, 1);
    const width = 720;
    const height = 240;
    const pad = 24;
    const innerW = width - pad * 2;
    const innerH = height - pad * 2;
    const toPoint = (value: number, index: number, length: number) => {
      const x = pad + (innerW * index) / Math.max(1, length - 1);
      const y = pad + innerH * (1 - value / maxY);
      return { x, y };
    };
    const idealLine = ideal.map((value, index) =>
      toPoint(value, index, ideal.length),
    );
    const actualLine = actual.map((value, index) =>
      toPoint(value, index, actual.length),
    );
    const path = (line: { x: number; y: number }[]) =>
      line.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
    return {
      width,
      height,
      pad,
      maxY,
      idealLine,
      actualLine,
      idealPath: path(idealLine),
      actualPath: path(actualLine),
    };
  }, [burndown]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-4">
          <div>
            <CardTitle>Burndown</CardTitle>
            <CardDescription>
              {burndown.name} · {burndown.totalPoints} total points
            </CardDescription>
          </div>
          <Badge variant="outline">Active sprint</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2">
          <svg
            viewBox={`0 0 ${points.width} ${points.height}`}
            className="h-56 w-full"
            role="img"
            aria-label={`Burndown chart for ${burndown.name}`}
          >
            <line
              x1={points.pad}
              y1={points.pad}
              x2={points.width - points.pad}
              y2={points.pad}
              stroke="currentColor"
              className="text-hairline"
              strokeWidth={1}
            />
            <line
              x1={points.pad}
              y1={points.height - points.pad}
              x2={points.width - points.pad}
              y2={points.height - points.pad}
              stroke="currentColor"
              className="text-hairline"
              strokeWidth={1}
            />
            <line
              x1={points.pad}
              y1={points.pad}
              x2={points.pad}
              y2={points.height - points.pad}
              stroke="currentColor"
              className="text-hairline"
              strokeWidth={1}
            />
            <line
              x1={points.width - points.pad}
              y1={points.pad}
              x2={points.width - points.pad}
              y2={points.height - points.pad}
              stroke="currentColor"
              className="text-hairline"
              strokeWidth={1}
            />
            <path
              d={points.idealPath}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeDasharray="6 4"
              className="text-muted-foreground"
            />
            <path
              d={points.actualPath}
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              className="text-primary"
            />
            {points.actualLine.map((point, index) => (
              <circle
                key={index}
                cx={point.x}
                cy={point.y}
                r={3.5}
                fill="currentColor"
                className="text-primary"
              />
            ))}
          </svg>
          <div className="flex items-center justify-center gap-6 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full bg-primary" aria-hidden="true" />
              Actual
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="h-0.5 w-4 rounded-full border-t-2 border-dashed border-current"
                aria-hidden="true"
              />
              Ideal
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AnalyticsPageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-24 w-full" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

function AnalyticsChartsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-24 w-full" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    </div>
  );
}
