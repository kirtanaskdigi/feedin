import { useState } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { MessageSquare, AlertCircle } from 'lucide-react'
import { authClient } from '#/lib/auth-client'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'

export const Route = createFileRoute('/login')({
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const res = await authClient.signIn.email({
      email: email.trim(),
      password,
    })
    setLoading(false)
    if (res.error) {
      setError(res.error.message || 'Invalid email or password.')
      return
    }
    navigate({ to: '/' })
  }

  const fillDemo = () => {
    setEmail('elena.rostova@acme.internal')
    setPassword('password123')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md space-y-6 p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <MessageSquare className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight">
            Sign in to Feedin
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Access your internal company portal
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Work Email</Label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@acme.internal"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Password</Label>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <div className="rounded-lg border bg-muted/50 p-3 text-xs text-muted-foreground">
          <div className="flex items-center justify-between">
            <span>Demo account: elena.rostova@acme.internal</span>
            <button
              type="button"
              onClick={fillDemo}
              className="font-medium text-foreground hover:underline"
            >
              Auto-fill
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          New to the team?{' '}
          <Link
            to="/register"
            className="font-medium text-foreground hover:underline"
          >
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  )
}
