import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { z } from 'zod'
import crypto from 'node:crypto'
import { pool } from './db'
import { auth } from './auth'
import { ensureSeeded } from './seed'

async function getSessionUser() {
  const headers = getRequestHeaders()
  const session = await auth.api.getSession({ headers })
  return session?.user ?? null
}

async function requireUser() {
  const user = await getSessionUser()
  if (!user) {
    throw new Error('Unauthorized: Please sign in to continue.')
  }
  return user
}

export interface AuthorSummary {
  id: string
  name: string
  email: string
  image: string | null
  department: string | null
  designation: string | null
}

export interface AnnouncementItem {
  id: string
  title: string
  content: string
  category: string
  pinned: number
  createdAt: number
  updatedAt: number
  author: AuthorSummary
}

export interface DiscussionItem {
  id: string
  title: string
  content: string
  category: string
  createdAt: number
  updatedAt: number
  commentCount: number
  author: AuthorSummary
}

export interface CommentItem {
  id: string
  discussionId: string
  parentId: string | null
  content: string
  createdAt: number
  updatedAt: number
  author: AuthorSummary
}

export const getDashboardData = createServerFn({ method: 'GET' }).handler(
  async () => {
    await ensureSeeded()

    const [discCount, annCount, cmtCount, empCount] = await Promise.all([
      pool.query('SELECT COUNT(*)::int AS c FROM discussions'),
      pool.query('SELECT COUNT(*)::int AS c FROM announcements'),
      pool.query('SELECT COUNT(*)::int AS c FROM comments'),
      pool.query('SELECT COUNT(*)::int AS c FROM "user"'),
    ])

    const stats = {
      totalDiscussions: discCount.rows[0].c as number,
      totalAnnouncements: annCount.rows[0].c as number,
      totalComments: cmtCount.rows[0].c as number,
      totalEmployees: empCount.rows[0].c as number,
    }

    const announcementsRes = await pool.query(`
      SELECT a.*, u.name AS "authorName", u.email AS "authorEmail", u.image AS "authorImage",
             u.department AS "authorDepartment", u.designation AS "authorDesignation"
      FROM announcements a
      JOIN "user" u ON a."authorId" = u.id
      ORDER BY a.pinned DESC, a."createdAt" DESC
      LIMIT 4
    `)

    const recentAnnouncements: AnnouncementItem[] = announcementsRes.rows.map(
      (r) => ({
        id: r.id,
        title: r.title,
        content: r.content,
        category: r.category,
        pinned: r.pinned,
        createdAt: Number(r.createdAt),
        updatedAt: Number(r.updatedAt),
        author: {
          id: r.authorId,
          name: r.authorName,
          email: r.authorEmail,
          image: r.authorImage,
          department: r.authorDepartment,
          designation: r.authorDesignation,
        },
      }),
    )

    const discussionsRes = await pool.query(`
      SELECT d.*, u.name AS "authorName", u.email AS "authorEmail", u.image AS "authorImage",
             u.department AS "authorDepartment", u.designation AS "authorDesignation",
             (SELECT COUNT(*)::int FROM comments c WHERE c."discussionId" = d.id) AS "commentCount"
      FROM discussions d
      JOIN "user" u ON d."authorId" = u.id
      ORDER BY d."createdAt" DESC
      LIMIT 5
    `)

    const recentDiscussions: DiscussionItem[] = discussionsRes.rows.map(
      (r) => ({
        id: r.id,
        title: r.title,
        content: r.content,
        category: r.category,
        createdAt: Number(r.createdAt),
        updatedAt: Number(r.updatedAt),
        commentCount: r.commentCount,
        author: {
          id: r.authorId,
          name: r.authorName,
          email: r.authorEmail,
          image: r.authorImage,
          department: r.authorDepartment,
          designation: r.authorDesignation,
        },
      }),
    )

    const activityRes = await pool.query(`
      SELECT 'discussion' AS type, d.id AS id, d.title AS title, d."createdAt" AS "createdAt",
             u.name AS "actorName", u.image AS "actorImage", u.department AS "actorDepartment", d.id AS "targetId"
      FROM discussions d
      JOIN "user" u ON d."authorId" = u.id
      UNION ALL
      SELECT 'comment' AS type, c.id AS id, disc.title AS title, c."createdAt" AS "createdAt",
             u.name AS "actorName", u.image AS "actorImage", u.department AS "actorDepartment", c."discussionId" AS "targetId"
      FROM comments c
      JOIN "user" u ON c."authorId" = u.id
      JOIN discussions disc ON c."discussionId" = disc.id
      UNION ALL
      SELECT 'announcement' AS type, a.id AS id, a.title AS title, a."createdAt" AS "createdAt",
             u.name AS "actorName", u.image AS "actorImage", u.department AS "actorDepartment", a.id AS "targetId"
      FROM announcements a
      JOIN "user" u ON a."authorId" = u.id
      ORDER BY "createdAt" DESC
      LIMIT 8
    `)

    const recentActivity = activityRes.rows.map((r) => ({
      type: r.type as 'discussion' | 'comment' | 'announcement',
      id: r.id as string,
      title: r.title as string,
      createdAt: Number(r.createdAt),
      actorName: r.actorName as string,
      actorImage: r.actorImage as string | null,
      actorDepartment: r.actorDepartment as string | null,
      targetId: r.targetId as string,
    }))

    return {
      stats,
      recentAnnouncements,
      recentDiscussions,
      recentActivity,
    }
  },
)

export const getAnnouncements = createServerFn({ method: 'GET' })
  .validator(
    z
      .object({
        search: z.string().optional(),
        category: z.string().optional(),
      })
      .optional(),
  )
  .handler(async ({ data }) => {
    await ensureSeeded()
    const search = data?.search?.trim().toLowerCase() ?? ''
    const category = data?.category ?? 'All'

    let query = `
      SELECT a.*, u.name AS "authorName", u.email AS "authorEmail", u.image AS "authorImage",
             u.department AS "authorDepartment", u.designation AS "authorDesignation"
      FROM announcements a
      JOIN "user" u ON a."authorId" = u.id
      WHERE 1=1
    `
    const params: any[] = []

    if (category && category !== 'All') {
      params.push(category)
      query += ` AND a.category = $${params.length}`
    }

    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      query += ` AND (LOWER(a.title) LIKE $${idx} OR LOWER(a.content) LIKE $${idx})`
    }

    query += ' ORDER BY a.pinned DESC, a."createdAt" DESC'

    const { rows } = await pool.query(query, params)
    return rows.map(
      (r): AnnouncementItem => ({
        id: r.id,
        title: r.title,
        content: r.content,
        category: r.category,
        pinned: r.pinned,
        createdAt: Number(r.createdAt),
        updatedAt: Number(r.updatedAt),
        author: {
          id: r.authorId,
          name: r.authorName,
          email: r.authorEmail,
          image: r.authorImage,
          department: r.authorDepartment,
          designation: r.authorDesignation,
        },
      }),
    )
  })

export const createAnnouncement = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      title: z.string().min(3, 'Title must be at least 3 characters'),
      content: z.string().min(10, 'Description must be at least 10 characters'),
      category: z.string().min(1),
      pinned: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireUser()
    const id = `ann-${crypto.randomUUID().slice(0, 8)}`
    const now = Date.now()
    await pool.query(
      `INSERT INTO announcements (id, title, content, category, "authorId", pinned, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        id,
        data.title.trim(),
        data.content.trim(),
        data.category,
        user.id,
        data.pinned ? 1 : 0,
        now,
        now,
      ],
    )
    return { id }
  })

export const getDiscussions = createServerFn({ method: 'GET' })
  .validator(
    z
      .object({
        search: z.string().optional(),
        category: z.string().optional(),
        dateRange: z.enum(['all', 'today', 'week', 'month']).optional(),
      })
      .optional(),
  )
  .handler(async ({ data }) => {
    await ensureSeeded()
    const search = data?.search?.trim().toLowerCase() ?? ''
    const category = data?.category ?? 'All'
    const dateRange = data?.dateRange ?? 'all'

    let query = `
      SELECT d.*, u.name AS "authorName", u.email AS "authorEmail", u.image AS "authorImage",
             u.department AS "authorDepartment", u.designation AS "authorDesignation",
             (SELECT COUNT(*)::int FROM comments c WHERE c."discussionId" = d.id) AS "commentCount"
      FROM discussions d
      JOIN "user" u ON d."authorId" = u.id
      WHERE 1=1
    `
    const params: any[] = []

    if (category && category !== 'All') {
      params.push(category)
      query += ` AND d.category = $${params.length}`
    }

    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      query += ` AND (LOWER(d.title) LIKE $${idx} OR LOWER(d.content) LIKE $${idx} OR LOWER(u.name) LIKE $${idx})`
    }

    const now = Date.now()
    if (dateRange === 'today') {
      params.push(now - 24 * 3600 * 1000)
      query += ` AND d."createdAt" >= $${params.length}`
    } else if (dateRange === 'week') {
      params.push(now - 7 * 24 * 3600 * 1000)
      query += ` AND d."createdAt" >= $${params.length}`
    } else if (dateRange === 'month') {
      params.push(now - 30 * 24 * 3600 * 1000)
      query += ` AND d."createdAt" >= $${params.length}`
    }

    query += ' ORDER BY d."createdAt" DESC'

    const { rows } = await pool.query(query, params)
    return rows.map(
      (r): DiscussionItem => ({
        id: r.id,
        title: r.title,
        content: r.content,
        category: r.category,
        createdAt: Number(r.createdAt),
        updatedAt: Number(r.updatedAt),
        commentCount: r.commentCount,
        author: {
          id: r.authorId,
          name: r.authorName,
          email: r.authorEmail,
          image: r.authorImage,
          department: r.authorDepartment,
          designation: r.authorDesignation,
        },
      }),
    )
  })

export const getDiscussionById = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    await ensureSeeded()
    const discRes = await pool.query(
      `SELECT d.*, u.name AS "authorName", u.email AS "authorEmail", u.image AS "authorImage",
              u.department AS "authorDepartment", u.designation AS "authorDesignation"
       FROM discussions d
       JOIN "user" u ON d."authorId" = u.id
       WHERE d.id = $1`,
      [data.id],
    )

    const row = discRes.rows[0]
    if (!row) {
      return null
    }

    const commentsRes = await pool.query(
      `SELECT c.*, u.name AS "authorName", u.email AS "authorEmail", u.image AS "authorImage",
              u.department AS "authorDepartment", u.designation AS "authorDesignation"
       FROM comments c
       JOIN "user" u ON c."authorId" = u.id
       WHERE c."discussionId" = $1
       ORDER BY c."createdAt" ASC`,
      [data.id],
    )

    const comments: CommentItem[] = commentsRes.rows.map((c) => ({
      id: c.id,
      discussionId: c.discussionId,
      parentId: c.parentId,
      content: c.content,
      createdAt: Number(c.createdAt),
      updatedAt: Number(c.updatedAt),
      author: {
        id: c.authorId,
        name: c.authorName,
        email: c.authorEmail,
        image: c.authorImage,
        department: c.authorDepartment,
        designation: c.authorDesignation,
      },
    }))

    return {
      discussion: {
        id: row.id,
        title: row.title,
        content: row.content,
        category: row.category,
        createdAt: Number(row.createdAt),
        updatedAt: Number(row.updatedAt),
        commentCount: comments.length,
        author: {
          id: row.authorId,
          name: row.authorName,
          email: row.authorEmail,
          image: row.authorImage,
          department: row.authorDepartment,
          designation: row.authorDesignation,
        },
      } satisfies DiscussionItem,
      comments,
    }
  })

export const createDiscussion = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      title: z.string().min(3, 'Title must be at least 3 characters'),
      content: z.string().min(10, 'Post content must be at least 10 characters'),
      category: z.string().min(1),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireUser()
    const id = `disc-${crypto.randomUUID().slice(0, 8)}`
    const now = Date.now()
    await pool.query(
      `INSERT INTO discussions (id, title, content, category, "authorId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, data.title.trim(), data.content.trim(), data.category, user.id, now, now],
    )
    return { id }
  })

export const createComment = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      discussionId: z.string(),
      content: z.string().min(1, 'Comment cannot be empty'),
      parentId: z.string().nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireUser()
    const id = `cmt-${crypto.randomUUID().slice(0, 8)}`
    const now = Date.now()
    await pool.query(
      `INSERT INTO comments (id, "discussionId", "authorId", "parentId", content, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        id,
        data.discussionId,
        user.id,
        data.parentId ?? null,
        data.content.trim(),
        now,
        now,
      ],
    )
    return { id }
  })

export const updateComment = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: z.string(),
      content: z.string().min(1, 'Comment cannot be empty'),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireUser()
    const existingRes = await pool.query(
      'SELECT "authorId" FROM comments WHERE id = $1',
      [data.id],
    )
    const existing = existingRes.rows[0]

    if (!existing) {
      throw new Error('Comment not found')
    }
    if (existing.authorId !== user.id) {
      throw new Error('You can only edit your own comments')
    }

    await pool.query(
      'UPDATE comments SET content = $1, "updatedAt" = $2 WHERE id = $3',
      [data.content.trim(), Date.now(), data.id],
    )
    return { ok: true }
  })

export const deleteComment = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    const user = await requireUser()
    const existingRes = await pool.query(
      'SELECT "authorId" FROM comments WHERE id = $1',
      [data.id],
    )
    const existing = existingRes.rows[0]

    if (!existing) {
      throw new Error('Comment not found')
    }
    if (existing.authorId !== user.id) {
      throw new Error('You can only delete your own comments')
    }

    await pool.query('DELETE FROM comments WHERE "parentId" = $1', [data.id])
    await pool.query('DELETE FROM comments WHERE id = $1', [data.id])
    return { ok: true }
  })

export const getEmployees = createServerFn({ method: 'GET' }).handler(
  async () => {
    await ensureSeeded()
    const { rows } = await pool.query(`
      SELECT id, name, email, image, department, designation, bio, "createdAt"
      FROM "user"
      ORDER BY name ASC
    `)
    return rows.map((r) => ({
      id: r.id as string,
      name: r.name as string,
      email: r.email as string,
      image: r.image as string | null,
      department: r.department as string | null,
      designation: r.designation as string | null,
      bio: r.bio as string | null,
      createdAt: new Date(r.createdAt).getTime(),
    }))
  },
)

export const updateProfile = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      name: z.string().min(2, 'Name must be at least 2 characters'),
      department: z.string().min(1, 'Department is required'),
      designation: z.string().min(1, 'Designation is required'),
      bio: z.string().max(300, 'Bio must be under 300 characters').optional(),
      image: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireUser()
    await pool.query(
      `UPDATE "user"
       SET name = $1, department = $2, designation = $3, bio = $4, image = $5, "updatedAt" = NOW()
       WHERE id = $6`,
      [
        data.name.trim(),
        data.department.trim(),
        data.designation.trim(),
        (data.bio ?? '').trim(),
        data.image?.trim() || null,
        user.id,
      ],
    )
    return { ok: true }
  })
