import { useState, useEffect } from 'react'

function CommunityBoard({ token, onWrite, onSelectPost }) {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    fetchPosts()
  }, [page])

  const fetchPosts = () => {
    setLoading(true)
    fetch(`/api/community/posts?page=${page}&search=${search}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setPosts(data.content)
      setTotalPages(data.totalPages)
      setLoading(false)
    })
    .catch(() => setLoading(false))
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setPage(0)
    fetchPosts()
  }

  if (loading) return <div className="community-container">로딩 중...</div>

  return (
    <div className="community-container card">
      <div className="board-header">
        <h2>🤝 학습 커뮤니티</h2>
        <button className="btn-primary" onClick={onWrite}>📝 글쓰기</button>
      </div>

      <form className="search-bar" onSubmit={handleSearch}>
        <input 
          type="text" 
          placeholder="제목으로 검색..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="submit" className="btn-outline-mini">검색</button>
      </form>

      <div className="board-table-wrapper">
        <table className="board-table">
          <thead>
            <tr>
              <th style={{width: '60px'}}>No.</th>
              <th>제목</th>
              <th style={{width: '120px'}}>작성자</th>
              <th style={{width: '100px'}}>조회수</th>
              <th style={{width: '150px'}}>작성일</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post, idx) => (
              <tr key={post.id} onClick={() => onSelectPost(post.id)}>
                <td>{post.id}</td>
                <td className="title-cell">
                  {post.title} 
                  {post.commentCount > 0 && <span className="comment-count">[{post.commentCount}]</span>}
                </td>
                <td>{post.authorName}</td>
                <td>{post.viewCount}</td>
                <td>{new Date(post.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        {Array.from({ length: totalPages }, (_, i) => (
          <button 
            key={i} 
            className={`page-btn ${page === i ? 'active' : ''}`}
            onClick={() => setPage(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}

export default CommunityBoard
