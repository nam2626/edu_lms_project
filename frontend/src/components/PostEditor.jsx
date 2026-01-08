import { useState, useEffect } from 'react'
import ReactQuill from 'react-quill'
import 'react-quill/dist/quill.snow.css'

function PostEditor({ token, postToEdit, onSave, onCancel }) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')

  useEffect(() => {
    if (postToEdit) {
      setTitle(postToEdit.title)
      setContent(postToEdit.content)
    }
  }, [postToEdit])

  const modules = {
    toolbar: [
      [{ 'header': [1, 2, false] }],
      ['bold', 'italic', 'underline', 'strike', 'blockquote'],
      [{'list': 'ordered'}, {'list': 'bullet'}, {'indent': '-1'}, {'indent': '+1'}],
      ['link', 'image', 'code-block'],
      ['clean']
    ],
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) {
      alert('제목과 내용을 입력해주세요.')
      return
    }

    const url = postToEdit ? `/api/community/posts/${postToEdit.id}` : '/api/community/posts'
    const method = postToEdit ? 'PUT' : 'POST'

    fetch(url, {
      method,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ title, content })
    })
    .then(res => {
      if (res.ok) onSave()
      else alert('저장 실패')
    })
  }

  return (
    <div className="community-container editor card">
      <h2>{postToEdit ? '✏️ 게시글 수정' : '📝 새로운 글 작성'}</h2>
      <form onSubmit={handleSubmit} className="post-form">
        <label>제목</label>
        <input 
          type="text" 
          placeholder="제목을 입력하세요" 
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        
        <label>내용</label>
        <div className="quill-wrapper">
          <ReactQuill 
            theme="snow" 
            value={content} 
            onChange={setContent}
            modules={modules}
            style={{height: '400px', marginBottom: '50px'}}
          />
        </div>

        <div className="editor-actions">
          <button type="submit" className="btn-primary">게시물 저장</button>
          <button type="button" className="btn-outline" onClick={onCancel}>취소</button>
        </div>
      </form>
    </div>
  )
}

export default PostEditor
