import { useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  MessageCircle,
  Pencil,
  Trash2,
  Reply,
  AlertCircle,
  Send,
} from 'lucide-react'
import {
  getDiscussionById,
  createComment,
  updateComment,
  deleteComment,
  type CommentItem,
} from '#/lib/portal.functions'
import { formatDateTime, formatRelativeTime } from '#/lib/format'
import { Avatar } from '#/components/ui/Avatar'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { Textarea } from '#/components/ui/textarea'
import { authClient } from '#/lib/auth-client'

export const Route = createFileRoute('/discussions/$id')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData({
      queryKey: ['discussion', params.id],
      queryFn: () => getDiscussionById({ data: { id: params.id } }),
    }),
  component: DiscussionDetailPage,
})

function DiscussionDetailPage() {
  const { id } = Route.useParams()
  const { data: session } = authClient.useSession()
  const queryClient = useQueryClient()

  const [newComment, setNewComment] = useState('')
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['discussion', id],
    queryFn: () => getDiscussionById({ data: { id } }),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['discussion', id] })
    queryClient.invalidateQueries({ queryKey: ['discussions'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const commentMutation = useMutation({
    mutationFn: (payload: {
      discussionId: string
      content: string
      parentId?: string | null
    }) => createComment({ data: payload }),
    onSuccess: () => {
      setNewComment('')
      setReplyTo(null)
      setErrorMsg('')
      invalidate()
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to post comment.')
    },
  })

  const editMutation = useMutation({
    mutationFn: (payload: { id: string; content: string }) =>
      updateComment({ data: payload }),
    onSuccess: () => {
      setEditingId(null)
      setEditContent('')
      setErrorMsg('')
      invalidate()
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to update comment.',
      )
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (commentId: string) => deleteComment({ data: { id: commentId } }),
    onSuccess: () => {
      setErrorMsg('')
      invalidate()
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to delete comment.',
      )
    },
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-32 animate-pulse rounded bg-muted" />
        <Card className="h-48 animate-pulse" />
        <Card className="h-40 animate-pulse" />
      </div>
    )
  }

  if (isError) {
    return (
      <Card className="p-8 text-center text-sm text-destructive">
        {error instanceof Error ? error.message : 'Failed to load discussion.'}
      </Card>
    )
  }

  if (!data) {
    return (
      <Card className="p-12 text-center">
        <h2 className="font-display text-lg font-semibold">
          Discussion not found
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          This discussion may have been removed.
        </p>
        <Link
          to="/discussions"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to discussions
        </Link>
      </Card>
    )
  }

  const { discussion, comments } = data

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) return
    commentMutation.mutate({
      discussionId: discussion.id,
      content: newComment,
      parentId: replyTo?.id ?? null,
    })
  }

  const topLevelComments = comments.filter((c) => !c.parentId)
  const repliesByParent = new Map<string, CommentItem[]>()
  for (const c of comments) {
    if (c.parentId) {
      const list = repliesByParent.get(c.parentId) ?? []
      list.push(c)
      repliesByParent.set(c.parentId, list)
    }
  }

  const renderComment = (comment: CommentItem, isReply = false) => {
    const isOwner = session?.user?.id === comment.author.id
    const isEditing = editingId === comment.id
    const replies = repliesByParent.get(comment.id) ?? []

    return (
      <div
        key={comment.id}
        className={isReply ? 'ml-8 border-l-2 pl-4' : ''}
      >
        <Card className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Avatar
                name={comment.author.name}
                src={comment.author.image}
                size="sm"
              />
              <div>
                <p className="text-xs font-semibold">{comment.author.name}</p>
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  {comment.author.designation || comment.author.department} ·{' '}
                  {formatRelativeTime(comment.createdAt)}
                  {comment.updatedAt > comment.createdAt && ' (edited)'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {session?.user && !isReply && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setReplyTo(comment)}
                  title="Reply"
                >
                  <Reply className="h-3.5 w-3.5" />
                </Button>
              )}
              {isOwner && !isEditing && (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setEditingId(comment.id)
                      setEditContent(comment.content)
                    }}
                    title="Edit comment"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      if (window.confirm('Delete this comment?')) {
                        deleteMutation.mutate(comment.id)
                      }
                    }}
                    className="hover:text-destructive"
                    title="Delete comment"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
            </div>
          </div>

          {isEditing ? (
            <div className="mt-3 space-y-2">
              <Textarea
                rows={3}
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingId(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={editMutation.isPending}
                  onClick={() =>
                    editMutation.mutate({
                      id: comment.id,
                      content: editContent,
                    })
                  }
                >
                  Save
                </Button>
              </div>
            </div>
          ) : (
            <div
              className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground"
              dangerouslySetInnerHTML={{ __html: comment.content }}
            />
          )}
        </Card>

        {replies.length > 0 && (
          <div className="mt-3 space-y-3">
            {replies.map((r) => renderComment(r, true))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Link
        to="/discussions"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Discussion Board
      </Link>

      <Card className="p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default">{discussion.category}</Badge>
          <span className="text-xs text-muted-foreground tabular-nums">
            {formatDateTime(discussion.createdAt)}
          </span>
        </div>

        <h1 className="mt-3 font-display text-2xl font-bold tracking-tight">
          {discussion.title}
        </h1>

        <div className="mt-4 flex items-center gap-3">
          <Avatar
            name={discussion.author.name}
            src={discussion.author.image}
            size="md"
          />
          <div>
            <p className="text-sm font-semibold">{discussion.author.name}</p>
            <p className="text-xs text-muted-foreground">
              {discussion.author.designation || 'Team Member'} ·{' '}
              {discussion.author.department || 'General'}
            </p>
          </div>
        </div>

        <div className="mt-5 border-t pt-5">
          <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
            {discussion.content}
          </p>
        </div>
      </Card>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-4 w-4" />
          <h2 className="font-display text-base font-semibold tabular-nums">
            Comments ({comments.length})
          </h2>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {topLevelComments.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            No comments yet. Be the first to share your thoughts.
          </Card>
        ) : (
          <div className="space-y-3">
            {topLevelComments.map((c) => renderComment(c))}
          </div>
        )}

        {session?.user ? (
          <Card className="p-4">
            <form onSubmit={handlePostComment} className="space-y-3">
              {replyTo && (
                <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-1.5 text-xs text-muted-foreground">
                  <span>
                    Replying to <strong>{replyTo.author.name}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="hover:text-foreground"
                  >
                    Cancel
                  </button>
                </div>
              )}
              <Textarea
                rows={3}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..."
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={commentMutation.isPending || !newComment.trim()}
                >
                  <Send className="h-3.5 w-3.5" />
                  {commentMutation.isPending ? 'Posting...' : 'Post Comment'}
                </Button>
              </div>
            </form>
          </Card>
        ) : (
          <Card className="p-4 text-center text-sm text-muted-foreground">
            <Link to="/login" className="font-medium text-foreground hover:underline">
              Sign in
            </Link>{' '}
            to join the discussion and post comments.
          </Card>
        )}
      </section>
    </div>
  )
}
