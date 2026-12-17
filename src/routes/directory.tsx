import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Users, Search } from 'lucide-react'
import { getEmployees } from '#/lib/portal.functions'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/card'
import { Input } from '#/components/ui/input'

export const Route = createFileRoute('/directory')({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData({
      queryKey: ['employees'],
      queryFn: () => getEmployees(),
    }),
  component: DirectoryPage,
})

function DirectoryPage() {
  const [search, setSearch] = useState('')
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['employees'],
    queryFn: () => getEmployees(),
  })

  const filtered = (data ?? []).filter((emp) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      emp.name.toLowerCase().includes(q) ||
      (emp.department ?? '').toLowerCase().includes(q) ||
      (emp.designation ?? '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Employee Directory
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Connect with teammates across departments.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, department, or role..."
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="h-36 animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <Card className="p-8 text-center text-sm text-destructive">
          {error instanceof Error ? error.message : 'Failed to load directory.'}
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center">
          <Users className="mb-3 h-8 w-8 text-muted-foreground" />
          <h2 className="text-base font-semibold">No employees found</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different search term.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((emp) => (
            <Card key={emp.id} className="p-5">
              <div className="flex items-center gap-3.5">
                <Avatar name={emp.name} src={emp.image} size="lg" />
                <div className="min-w-0">
                  <h2 className="truncate font-display text-sm font-semibold">
                    {emp.name}
                  </h2>
                  <p className="truncate text-xs font-medium text-foreground">
                    {emp.designation || 'Team Member'}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {emp.department || 'General'}
                  </p>
                </div>
              </div>
              {emp.bio && (
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {emp.bio}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
