import { pool } from './db'
import { auth } from './auth'

let seeded = false
let seedPromise: Promise<void> | null = null

export async function ensureSeeded() {
  if (seeded) return
  if (seedPromise) return seedPromise

  seedPromise = runSeed().finally(() => {
    seedPromise = null
  })
  return seedPromise
}

async function runSeed() {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM "user"')
  if (rows[0]?.count > 0) {
    seeded = true
    return
  }

  seeded = true

  const employees = [
    {
      name: 'Elena Rostova',
      email: 'elena.rostova@acme.internal',
      password: 'password123',
      department: 'Executive',
      designation: 'VP of People & Operations',
      image:
        'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=160&h=160&fit=crop&crop=faces',
      bio: 'Focused on building transparent internal communication and a healthy hybrid culture.',
    },
    {
      name: 'Marcus Chen',
      email: 'marcus.chen@acme.internal',
      password: 'password123',
      department: 'Engineering',
      designation: 'Staff Platform Engineer',
      image:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&h=160&fit=crop&crop=faces',
      bio: 'Working on developer experience, CI/CD pipelines, and internal tooling.',
    },
    {
      name: 'Priya Nair',
      email: 'priya.nair@acme.internal',
      password: 'password123',
      department: 'Product',
      designation: 'Senior Product Manager',
      image:
        'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=160&h=160&fit=crop&crop=faces',
      bio: 'Leading the Q4 customer feedback loop and roadmap prioritization.',
    },
    {
      name: 'David Kim',
      email: 'david.kim@acme.internal',
      password: 'password123',
      department: 'Design',
      designation: 'Design Systems Lead',
      image:
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&h=160&fit=crop&crop=faces',
      bio: 'Obsessed with accessibility, typography, and cohesive component libraries.',
    },
    {
      name: 'Sofia Alvarez',
      email: 'sofia.alvarez@acme.internal',
      password: 'password123',
      department: 'Customer Success',
      designation: 'Enterprise Success Lead',
      image:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&h=160&fit=crop&crop=faces',
      bio: 'Bridging enterprise customer insights directly to product and engineering.',
    },
  ]

  const userIds: Record<string, string> = {}

  for (const emp of employees) {
    try {
      const res = await auth.api.signUpEmail({
        body: {
          name: emp.name,
          email: emp.email,
          password: emp.password,
          department: emp.department,
          designation: emp.designation,
          bio: emp.bio,
        },
      })
      if (res?.user?.id) {
        userIds[emp.email] = res.user.id
        await pool.query('UPDATE "user" SET image = $1 WHERE id = $2', [
          emp.image,
          res.user.id,
        ])
      }
    } catch {
      const existing = await pool.query(
        'SELECT id FROM "user" WHERE email = $1',
        [emp.email],
      )
      if (existing.rows[0]?.id) {
        userIds[emp.email] = existing.rows[0].id
      }
    }
  }

  const now = Date.now()
  const hour = 3600 * 1000
  const day = 24 * hour

  const elenaId = userIds['elena.rostova@acme.internal']
  const marcusId = userIds['marcus.chen@acme.internal']
  const priyaId = userIds['priya.nair@acme.internal']
  const davidId = userIds['david.kim@acme.internal']
  const sofiaId = userIds['sofia.alvarez@acme.internal']

  if (!elenaId || !marcusId || !priyaId || !davidId || !sofiaId) return

  const announcements = [
    {
      id: 'ann-1',
      title: 'Q4 All-Hands & 2027 Roadmap Town Hall',
      content:
        'Join us this Thursday at 10:00 AM PT for our Q4 All-Hands. We will review our 2026 milestones, share the 2027 product and engineering roadmap, and host an open Q&A with leadership. Submit your questions ahead of time in the Discussion Board.',
      category: 'Company',
      authorId: elenaId,
      pinned: 1,
      createdAt: now - 2 * day,
    },
    {
      id: 'ann-2',
      title: 'New Hybrid Work & Focus-Wednesday Policy',
      content:
        'Starting next month, Wednesdays will be designated as company-wide No-Meeting Focus Days. Core collaboration hours remain 10:00 AM – 3:00 PM local time on Mondays, Tuesdays, and Thursdays.',
      category: 'HR',
      authorId: elenaId,
      pinned: 0,
      createdAt: now - 5 * day,
    },
    {
      id: 'ann-3',
      title: 'CI/CD Pipeline Upgrade: 40% Faster Preview Builds',
      content:
        'Platform Engineering has rolled out remote build caching and parallelized test runners across all repositories. Average PR check times dropped from 11 minutes to 6.5 minutes. Let us know if you spot any flaky runners.',
      category: 'Engineering',
      authorId: marcusId,
      pinned: 0,
      createdAt: now - 7 * day,
    },
    {
      id: 'ann-4',
      title: 'Design System v3.2 Token Refresh',
      content:
        'We have updated our semantic surface and contrast tokens to meet WCAG AA across both light and dark themes. Check out the updated Figma library and Storybook docs before starting new feature work.',
      category: 'Product',
      authorId: davidId,
      pinned: 0,
      createdAt: now - 10 * day,
    },
  ]

  for (const a of announcements) {
    await pool.query(
      `INSERT INTO announcements (id, title, content, category, "authorId", pinned, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id) DO NOTHING`,
      [
        a.id,
        a.title,
        a.content,
        a.category,
        a.authorId,
        a.pinned,
        a.createdAt,
        a.createdAt,
      ],
    )
  }

  const discussions = [
    {
      id: 'disc-1',
      title: 'Should we standardize on a single async standup format?',
      content:
        'Right now Engineering uses a Slack bot, Product posts in Notion, and Design does a Monday Loom. It is getting hard to follow cross-functional progress. Would folks be open to a lightweight, unified async update template?',
      category: 'Feedback',
      authorId: priyaId,
      createdAt: now - 4 * hour,
    },
    {
      id: 'disc-2',
      title: 'Proposal: Internal Tech Talks every other Friday',
      content:
        'We have so much deep expertise across teams—from Postgres performance tuning to accessible component patterns. I would love to organize 25-minute lightning talks every other Friday. Who would be interested in presenting or attending?',
      category: 'Culture',
      authorId: marcusId,
      createdAt: now - 1 * day,
    },
    {
      id: 'disc-3',
      title: 'Enterprise customer feedback: Bulk export & audit logs',
      content:
        'Three of our largest enterprise accounts asked for CSV/JSON audit log exports this week. I am gathering requirements for Q1—if you have context on existing export utilities or permissions constraints, please chime in.',
      category: 'Product',
      authorId: sofiaId,
      createdAt: now - 2 * day,
    },
    {
      id: 'disc-4',
      title: 'Improving onboarding docs for new engineers',
      content:
        'Our local dev setup guide has a few outdated environment variable names. I am planning a cleanup sprint next week. Drop any gotchas you hit during your first week so we can fix them all at once.',
      category: 'Engineering',
      authorId: davidId,
      createdAt: now - 4 * day,
    },
    {
      id: 'disc-5',
      title: 'Q4 Offsite location ideas & dietary preferences',
      content:
        'We are narrowing down venues for the Q4 team offsite! Please share any accessibility requirements, travel constraints, or activity ideas you would like the planning committee to consider.',
      category: 'General',
      authorId: elenaId,
      createdAt: now - 6 * day,
    },
  ]

  for (const d of discussions) {
    await pool.query(
      `INSERT INTO discussions (id, title, content, category, "authorId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO NOTHING`,
      [d.id, d.title, d.content, d.category, d.authorId, d.createdAt, d.createdAt],
    )
  }

  const comments = [
    {
      id: 'cmt-1',
      discussionId: 'disc-1',
      authorId: marcusId,
      parentId: null,
      content:
        'Strong +1. A 3-bullet format (Shipped, Next, Blockers) that auto-links PRs or tickets would save everyone at least 20 minutes a day.',
      createdAt: now - 3 * hour,
    },
    {
      id: 'cmt-2',
      discussionId: 'disc-1',
      authorId: davidId,
      parentId: 'cmt-1',
      content:
        'Agreed, as long as we can still attach quick Figma links or screenshots without friction.',
      createdAt: now - 2 * hour,
    },
    {
      id: 'cmt-3',
      discussionId: 'disc-2',
      authorId: elenaId,
      parentId: null,
      content:
        'Love this initiative! People Ops can sponsor lunch/coffee credits for presenters.',
      createdAt: now - 20 * hour,
    },
    {
      id: 'cmt-4',
      discussionId: 'disc-2',
      authorId: sofiaId,
      parentId: null,
      content:
        'I would love to do a session on how enterprise customers actually use our reporting workflows in the wild.',
      createdAt: now - 16 * hour,
    },
    {
      id: 'cmt-5',
      discussionId: 'disc-3',
      authorId: marcusId,
      parentId: null,
      content:
        'We already have a streaming CSV serializer in the reporting worker—happy to pair on wiring it up to the audit log table.',
      createdAt: now - 36 * hour,
    },
  ]

  for (const c of comments) {
    await pool.query(
      `INSERT INTO comments (id, "discussionId", "authorId", "parentId", content, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO NOTHING`,
      [
        c.id,
        c.discussionId,
        c.authorId,
        c.parentId,
        c.content,
        c.createdAt,
        c.createdAt,
      ],
    )
  }
}
