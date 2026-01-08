import { useState, useEffect } from 'react'

function PostDetail({ token, postId, onBack, onEdit, currentUser }) {
  const [post, setPost] = useState(null)
  const [commentContent, setCommentContent] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchPost()
  }, [postId])

  const fetchPost = () => {
    setLoading(true)
    fetch(`/api/community/posts/${postId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setPost(data)
      setLoading(false)
    })
    .catch(() => setLoading(false))
  }

  const handleDelete = async () => {
    if (!confirm('정말 삭제하시겠습니까?')) return
    const res = await fetch(`/api/community/posts/${postId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    })
    if (res.ok) {
      alert('삭제되었습니다.')
      onBack()
    }
  }

  const handleCommentSubmit = async (e) => {
    e.preventDefault()
    if (!commentContent.trim()) return

    const res = await fetch(`/api/community/posts/${postId}/comments`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ content: commentContent })
    })

    if (res.ok) {
      setCommentContent('')
      fetchPost()
    }
  }

  const handleCommentDelete = async (commentId) => {
    if (!confirm('댓글을 삭제하시겠습니까?')) return
    const res = await fetch(`/api/community/comments/${commentId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    })
    if (res.ok) fetchPost()
  }

  if (loading) return <div className="community-container">로딩 중...</div>
  if (!post) return <div className="community-container">게시글을 찾을 수 없습니다.</div>

  const isAuthor = currentUser === post.authorUsername

  return (
    <div className="community-container post-detail card">
      <div className="detail-header">
        <button className="back-btn-mini" onClick={onBack}>← 목록으로</button>
        <div className="detail-meta">
          <span className="author">👤 {post.authorName}</span>
          <span className="date">📅 {new Date(post.createdAt).toLocaleString()}</span>
          <span className="views">👁️ {post.viewCount}</span>
        </div>
      </div>

      <h2 className="post-title">{post.title}</h2>
      
      <div className="post-content-view ql-editor" dangerouslySetInnerHTML={{ __html: post.content }}></div>

      {isAuthor && (
        <div className="post-actions">
          <button className="btn-outline-mini" onClick={() => onEdit(post)}>수정</button>
          <button className="btn-outline-mini del" onClick={handleDelete}>삭제</button>
        </div>
      )}

      <hr className="divider" />

      <div className="comments-section">
        <h3>💬 댓글 {post.comments.length}개</h3>
        <div className="comments-list">
          {post.comments.map(c => (
            <div key={c.id} className="comment-item">
              <div className="comment-meta">
                <strong>{c.authorName}</strong>
                <span>{new Date(c.createdAt).toLocaleString()}</span>
                {currentUser === c.authorUsername && (
                  <button className="text-del-btn" onClick={() => handleCommentDelete(c.id)}>삭제</button>
                )}
              </div>
              <p className="comment-body">{c.content}</p>
            </div>
          ))}
        </div>

        <form className="comment-form" onSubmit={handleCommentSubmit}>
          <textarea 
            placeholder="따뜻한 댓글을 남겨주세요..." 
            value={commentContent}
            onChange={(e) => setCommentContent(e.target.value)}
            rows="3"
          />
          <button type="submit" className="btn-primary">댓글 작성</button>
        </form>
      </div>
    </div>
  )
}

export default PostDetail
