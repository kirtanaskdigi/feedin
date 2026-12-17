import { useState, useEffect } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  MessageSquare,
  MessageCircle,
  Search,
  Plus,
  X,
  AlertCircle,
  Calendar,
} from 'lucide-react'
import { z } from 'zod'
import { getDiscussions, createDiscussion } from '#/lib/portal.functions'
import { formatRelativeTime } from '#/lib/format'
import { Avatar } from '#/components/ui/Avatar'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Select } from '#/components/ui/select'
import { Textarea } from '#/components/ui/textarea'
import { authClient } from '#/lib/auth-client'

const searchSchema = z.object({
  q: z.string().optional(),
  new: z.boolean().optional(),
})

export const Route = createFileRoute('/discussions/')({
  validateSearch: searchSchema,
  loader: ({ context }) =>
    context.queryClient.ensureQueryData({
      queryKey: ['discussions', '', 'All', 'all'],
      queryFn: () =>
        getDiscussions({
          data: { search: '', category: 'All', dateRange: 'all' },
        }),
    }),
  component: DiscussionsPage,
})

const CATEGORIES = [
  'All',
  'Feedback',
  'Engineering',
  'Product',
  'Culture',
  'General',
]

function DiscussionsPage() {
  const { q, new: openNew } = Route.useSearch()
  const navigate = useNavigate()
  const { data: session } = authClient.useSession()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState(q ?? '')
  const [category, setCategory] = useState('All')
  const [dateRange, setDateRange] = useState<'all' | 'today' | 'week' | 'month'>(
    'all',
  )
  const [showForm, setShowForm] = useState(Boolean(openNew))
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [formCategory, setFormCategory] = useState('Feedback')
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (q !== undefined) setSearch(q)
  }, [q])

  useEffect(() => {
    if (openNew) setShowForm(true)
  }, [openNew])

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['discussions', search, category, dateRange],
    queryFn: () =>
      getDiscussions({ data: { search, category, dateRange } }),
  })

  const createMutation = useMutation({
    mutationFn: (payload: {
      title: string
      content: string
      category: string
    }) => createDiscussion({ data: payload }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['discussions'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setShowForm(false)
      setTitle('')
      setContent('')
      setFormError('')
      navigate({ to: '/discussions/$id', params: { id: res.id } })
    },
    onError: (err) => {
      setFormError(
        err instanceof Error ? err.message : 'Failed to create discussion.',
      )
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    if (title.trim().length < 3) {
      setFormError('Title must be at least 3 characters.')
      return
    }
    if (content.trim().length < 10) {
      setFormError('Post content must be at least 10 characters.')
      return
    }
    createMutation.mutate({ title, content, category: formCategory })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Discussion Board
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Share feedback, propose ideas, and collaborate across teams.
          </p>
        </div>
        {session?.user ? (
          <Button type="button" onClick={() => setShowForm((v) => !v)}>
            {showForm ? (
              <>
                <X className="h-4 w-4" /> Cancel
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" /> New Discussion
              </>
            )}
          </Button>
        ) : (
          <Link
            to="/login"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
          >
            Sign in to post
          </Link>
        )}
      </div>

      {showForm && (
        <Card className="p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="font-display text-base font-semibold">
              Start a New Discussion
            </h2>
            {formError && (
              <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {formError}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Title</Label>
                <Input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="What would you like to discuss?"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Details</Label>
              <Textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Provide context, questions, or feedback..."
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Posting...' : 'Post Discussion'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search discussions by title, content, or author..."
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <Select
              aria-label="Filter by date"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as any)}
              className="w-auto text-xs"
            >
              <option value="all">All time</option>
              <option value="today">Last 24 hours</option>
              <option value="week">Past 7 days</option>
              <option value="month">Past 30 days</option>
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <Button
              key={cat}
              type="button"
              size="sm"
              variant={category === cat ? 'default' : 'outline'}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="h-32 animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <Card className="p-8 text-center text-sm text-destructive">
          {error instanceof Error
            ? error.message
            : 'Failed to load discussions.'}
        </Card>
      ) : !data || data.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center">
          <MessageSquare className="mb-3 h-8 w-8 text-muted-foreground" />
          <h2 className="text-base font-semibold">No discussions found</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing your filters or start a new discussion.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {data.map((disc) => (
            <Link
              key={disc.id}
              to="/discussions/$id"
              params={{ id: disc.id }}
              className="block"
            >
              <Card className="p-5 transition-colors hover:border-foreground/20">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{disc.category}</Badge>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {formatRelativeTime(disc.createdAt)}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-base font-semibold">
                      {disc.title}
                    </h2>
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
                      <span className="text-xs text-muted-foreground">
                        · {disc.author.designation || disc.author.department}
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" className="tabular-nums">
                    <MessageCircle className="h-3.5 w-3.5" />
                    {disc.commentCount}
                  </Badge>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
