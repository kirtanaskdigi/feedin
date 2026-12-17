import { useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Megaphone, Search, Pin, Plus, X, AlertCircle } from 'lucide-react'
import { getAnnouncements, createAnnouncement } from '#/lib/portal.functions'
import { formatDateTime } from '#/lib/format'
import { Avatar } from '#/components/ui/Avatar'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Select } from '#/components/ui/select'
import { Textarea } from '#/components/ui/textarea'
import { authClient } from '#/lib/auth-client'

export const Route = createFileRoute('/announcements')({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData({
      queryKey: ['announcements', '', 'All'],
      queryFn: () => getAnnouncements({ data: { search: '', category: 'All' } }),
    }),
  component: AnnouncementsPage,
})

const CATEGORIES = ['All', 'Company', 'HR', 'Engineering', 'Product']

function AnnouncementsPage() {
  const { data: session } = authClient.useSession()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [formCategory, setFormCategory] = useState('Company')
  const [pinned, setPinned] = useState(false)
  const [formError, setFormError] = useState('')

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['announcements', search, category],
    queryFn: () => getAnnouncements({ data: { search, category } }),
  })

  const createMutation = useMutation({
    mutationFn: (payload: {
      title: string
      content: string
      category: string
      pinned: boolean
    }) => createAnnouncement({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setShowForm(false)
      setTitle('')
      setContent('')
      setPinned(false)
      setFormError('')
    },
    onError: (err) => {
      setFormError(
        err instanceof Error ? err.message : 'Failed to post announcement.',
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
      setFormError('Description must be at least 10 characters.')
      return
    }
    createMutation.mutate({
      title,
      content,
      category: formCategory,
      pinned,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Announcements
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Official company updates, policy changes, and team milestones.
          </p>
        </div>
        {session?.user && (
          <Button type="button" onClick={() => setShowForm((v) => !v)}>
            {showForm ? (
              <>
                <X className="h-4 w-4" /> Cancel
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" /> Post Announcement
              </>
            )}
          </Button>
        )}
      </div>

      {showForm && (
        <Card className="p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="font-display text-base font-semibold">
              New Company Announcement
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
                  placeholder="e.g., Q1 Town Hall Schedule"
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
              <Label>Description</Label>
              <Textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write the full announcement details..."
              />
            </div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="rounded border-input"
                />
                Pin to top
              </label>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Publishing...' : 'Publish'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search announcements..."
            className="pl-9"
          />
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
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="h-36 animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <Card className="p-8 text-center text-sm text-destructive">
          {error instanceof Error
            ? error.message
            : 'Failed to load announcements.'}
        </Card>
      ) : !data || data.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center">
          <Megaphone className="mb-3 h-8 w-8 text-muted-foreground" />
          <h2 className="text-base font-semibold">No announcements found</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Try adjusting your search or category filter.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {data.map((ann) => (
            <Card key={ann.id} className="p-6">
              <div className="flex flex-wrap items-center gap-2">
                {ann.pinned === 1 && (
                  <Badge variant="default">
                    <Pin className="h-3 w-3" />
                    Pinned
                  </Badge>
                )}
                <Badge variant="secondary">{ann.category}</Badge>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {formatDateTime(ann.createdAt)}
                </span>
              </div>
              <h2 className="mt-3 font-display text-lg font-semibold">
                {ann.title}
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {ann.content}
              </p>
              <div className="mt-4 flex items-center gap-2.5 border-t pt-4">
                <Avatar
                  name={ann.author.name}
                  src={ann.author.image}
                  size="sm"
                />
                <div className="text-xs">
                  <span className="font-semibold">{ann.author.name}</span>
                  <span className="text-muted-foreground">
                    {' '}
                    · {ann.author.designation || ann.author.department}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!session?.user && (
        <p className="text-center text-xs text-muted-foreground">
          <Link to="/login" className="font-medium text-foreground hover:underline">
            Sign in
          </Link>{' '}
          to publish new announcements.
        </p>
      )}
    </div>
  )
}
