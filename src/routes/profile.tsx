import { useState, useEffect } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, AlertCircle, UserCircle } from 'lucide-react'
import { authClient } from '#/lib/auth-client'
import { updateProfile } from '#/lib/portal.functions'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Select } from '#/components/ui/select'
import { Textarea } from '#/components/ui/textarea'

export const Route = createFileRoute('/profile')({
  component: ProfilePage,
})

const DEPARTMENTS = [
  'Engineering',
  'Product',
  'Design',
  'Executive',
  'Customer Success',
  'HR',
  'Operations',
  'General',
]

function ProfilePage() {
  const { data: session, isPending, refetch } = authClient.useSession()
  const queryClient = useQueryClient()

  const [name, setName] = useState('')
  const [department, setDepartment] = useState('General')
  const [designation, setDesignation] = useState('')
  const [bio, setBio] = useState('')
  const [image, setImage] = useState('')
  const [saved, setSaved] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (session?.user) {
      const u = session.user as any
      setName(u.name ?? '')
      setDepartment(u.department ?? 'General')
      setDesignation(u.designation ?? '')
      setBio(u.bio ?? '')
      setImage(u.image ?? '')
    }
  }, [session?.user])

  const mutation = useMutation({
    mutationFn: () =>
      updateProfile({
        data: { name, department, designation, bio, image },
      }),
    onSuccess: async () => {
      setSaved(true)
      setErrorMsg('')
      await refetch()
      queryClient.invalidateQueries({ queryKey: ['employees'] })
      setTimeout(() => setSaved(false), 3000)
    },
    onError: (err) => {
      setSaved(false)
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to update profile.',
      )
    },
  })

  if (isPending) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <Card className="h-72 animate-pulse" />
      </div>
    )
  }

  if (!session?.user) {
    return (
      <Card className="mx-auto max-w-md p-8 text-center">
        <UserCircle className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
        <h1 className="font-display text-lg font-semibold">
          Sign in to view your profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your department, designation, and profile details.
        </p>
        <Link
          to="/login"
          className="mt-4 inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Sign in
        </Link>
      </Card>
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    mutation.mutate()
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update how your teammates see you across discussions and the directory.
        </p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex items-center gap-4 border-b pb-5">
            <Avatar name={name || session.user.name} src={image} size="xl" />
            <div>
              <p className="font-display text-base font-semibold">
                {name || session.user.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {session.user.email}
              </p>
            </div>
          </div>

          {saved && (
            <div className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-xs font-medium text-foreground">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Profile updated successfully.
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {errorMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Designation / Role</Label>
              <Input
                type="text"
                required
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g., Senior Product Engineer"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Profile Picture URL</Label>
              <Input
                type="url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://..."
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Bio</Label>
            <Textarea
              rows={3}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Share what you're working on..."
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
