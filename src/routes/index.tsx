import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import {
  MessageSquare,
  Megaphone,
  MessageCircle,
  Users,
  Pin,
  ArrowRight,
  Clock,
  AlertCircle,
} from 'lucide-react'
import { getDashboardData } from '#/lib/portal.functions'
import { formatRelativeTime } from '#/lib/format'
import { Avatar } from '#/components/ui/Avatar'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { authClient } from '#/lib/auth-client'

export const Route = createFileRoute('/')({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData({
      queryKey: ['dashboard'],
      queryFn: () => getDashboardData(),
    }),
  component: DashboardPage,
})

function DashboardPage() {
  const { data: session } = authClient.useSession()
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => getDashboardData(),
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-muted" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="h-24 animate-pulse" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="h-80 animate-pulse lg:col-span-2" />
          <Card className="h-80 animate-pulse" />
        </div>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <Card className="flex flex-col items-center justify-center p-12 text-center">
        <AlertCircle className="mb-3 h-8 w-8 text-destructive" />
        <h2 className="text-base font-semibold">Unable to load dashboard</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : 'Something went wrong.'}
        </p>
        <Button onClick={() => refetch()} className="mt-4">
          Try again
        </Button>
      </Card>
    )
  }

  const statCards = [
    {
      label: 'Discussions',
      value: data.stats.totalDiscussions,
      icon: MessageSquare,
      to: '/discussions' as const,
    },
    {
      label: 'Announcements',
      value: data.stats.totalAnnouncements,
      icon: Megaphone,
      to: '/announcements' as const,
    },
    {
      label: 'Comments',
      value: data.stats.totalComments,
      icon: MessageCircle,
      to: '/discussions' as const,
    },
    {
      label: 'Team Members',
      value: data.stats.totalEmployees,
      icon: Users,
      to: '/directory' as const,
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          {session?.user
            ? `Welcome back, ${session.user.name.split(' ')[0]}`
            : 'Company Portal'}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Stay aligned with company announcements, team feedback, and active
          discussions.
        </p>
      </div>

      <section
        aria-label="Activity statistics"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <Link key={stat.label} to={stat.to} className="group block">
              <Card className="p-4 transition-colors group-hover:border-foreground/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    {stat.label}
                  </span>
                  <Icon className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground" />
                </div>
                <p className="mt-2 font-display text-2xl font-bold tabular-nums">
                  {stat.value}
                </p>
              </Card>
            </Link>
          )
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-foreground" />
                <h2 className="font-display text-base font-semibold">
                  Company Announcements
                </h2>
              </div>
              <Link
                to="/announcements"
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="divide-y">
              {data.recentAnnouncements.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  No announcements yet.
                </p>
              ) : (
                data.recentAnnouncements.map((ann) => (
                  <div key={ann.id} className="p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      {ann.pinned === 1 && (
                        <Badge variant="default">
                          <Pin className="h-3 w-3" />
                          Pinned
                        </Badge>
                      )}
                      <Badge variant="secondary">{ann.category}</Badge>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {formatRelativeTime(ann.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-sm font-semibold">
                      {ann.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {ann.content}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <Avatar
                        name={ann.author.name}
                        src={ann.author.image}
                        size="sm"
                      />
                      <span className="text-xs font-medium">
                        {ann.author.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        · {ann.author.designation || ann.author.department}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-foreground" />
                <h2 className="font-display text-base font-semibold">
                  Recent Discussions
                </h2>
              </div>
              <Link
                to="/discussions"
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="divide-y">
              {data.recentDiscussions.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  No discussions yet. Start the first conversation!
                </p>
              ) : (
                data.recentDiscussions.map((disc) => (
                  <Link
                    key={disc.id}
                    to="/discussions/$id"
                    params={{ id: disc.id }}
                    className="block p-5 transition-colors hover:bg-muted/50"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">{disc.category}</Badge>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {formatRelativeTime(disc.createdAt)}
                          </span>
                        </div>
                        <h3 className="mt-1.5 font-display text-sm font-semibold">
                          {disc.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                          {disc.content}
                        </p>
                        <div className="mt-3 flex items-center gap-2">
                          <Avatar
                            name={disc.author.name}
                            src={disc.author.image}
                            size="sm"
                          />
                          <span className="text-xs font-medium">
                            {disc.author.name}
                          </span>
                        </div>
                      </div>
                      <Badge variant="outline" className="tabular-nums">
                        <MessageCircle className="h-3.5 w-3.5" />
                        {disc.commentCount}
                      </Badge>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </Card>
        </div>

        <Card className="h-fit">
          <div className="flex items-center gap-2 border-b px-5 py-4">
            <Clock className="h-4 w-4 text-foreground" />
            <h2 className="font-display text-base font-semibold">
              Employee Activity
            </h2>
          </div>
          <div className="divide-y">
            {data.recentActivity.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No recent activity.
              </p>
            ) : (
              data.recentActivity.map((act) => (
                <div key={`${act.type}-${act.id}`} className="flex gap-3 p-4">
                  <Avatar
                    name={act.actorName}
                    src={act.actorImage}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {act.actorName}
                      </span>{' '}
                      {act.type === 'discussion' && 'started a discussion'}
                      {act.type === 'comment' && 'commented on'}
                      {act.type === 'announcement' && 'posted an announcement'}
                    </p>
                    <p className="mt-0.5 truncate text-xs font-medium">
                      {act.title}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                      {formatRelativeTime(act.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
