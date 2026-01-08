import { useState, useEffect } from 'react'

function CourseList({ token, role, userId, onSelectCourse }) {
  const [courses, setCourses] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({ title: '', description: '', thumbnailUrl: '' })

  const fetchCourses = () => {
    fetch('/api/courses', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => setCourses(data))
  }

  useEffect(fetchCourses, [token])

  const canCreate = role === 'ROLE_INSTRUCTOR' || role === 'ROLE_ADMIN'

  const handleCreateOrUpdate = async (e) => {
    e.preventDefault()
    const method = editingId ? 'PUT' : 'POST'
    const url = editingId ? `/api/courses/${editingId}` : '/api/courses'

    const res = await fetch(url, {
      method,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(formData)
    })

    if (res.ok) {
      alert(editingId ? '강의가 수정되었습니다.' : '강의가 생성되었습니다.')
      setShowForm(false)
      setEditingId(null)
      setFormData({ title: '', description: '', thumbnailUrl: '' })
      fetchCourses()
    } else {
      const msg = await res.text()
      alert('오류 발생: ' + msg)
    }
  }

  const startEdit = (e, course) => {
    e.stopPropagation()
    setEditingId(course.id)
    setFormData({ 
      title: course.title, 
      description: course.description, 
      thumbnailUrl: course.thumbnailUrl 
    })
    setShowForm(true)
  }

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    if (!confirm('정말 삭제하시겠습니까? 관련 레슨들도 모두 삭제됩니다.')) return

    const res = await fetch(`/api/courses/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    })

    if (res.ok) {
      alert('삭제되었습니다.')
      fetchCourses()
    } else {
      alert('삭제 실패했습니다.')
    }
  }

  if (showForm) {
    return (
      <div className="card full-width">
        <h2>{editingId ? '강의 수정' : '새 강의 만들기'}</h2>
        <form onSubmit={handleCreateOrUpdate} className="profile-form">
          <div className="form-group">
            <label>강의 제목</label>
            <input 
              type="text" 
              value={formData.title} 
              onChange={e => setFormData({...formData, title: e.target.value})} 
              required 
              placeholder="예: Spring Boot AI 고도화"
            />
          </div>
          <div className="form-group">
            <label>상세 설명</label>
            <textarea 
              value={formData.description} 
              onChange={e => setFormData({...formData, description: e.target.value})} 
              required
              placeholder="강의 내용을 상세히 적어주세요."
              rows="4"
              style={{width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0'}}
            ></textarea>
          </div>
          <div className="form-group">
            <label>썸네일 이미지 URL</label>
            <input 
              type="text" 
              value={formData.thumbnailUrl} 
              onChange={e => setFormData({...formData, thumbnailUrl: e.target.value})} 
              placeholder="https://..."
            />
          </div>
          <div className="btn-group" style={{marginTop: '1rem', display: 'flex', gap: '1rem'}}>
            <button type="submit" className="btn-primary" style={{flex: 1}}>
              {editingId ? '수정 완료' : '강의 생성'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => {setShowForm(false); setEditingId(null)}} style={{flex: 1}}>
              취소
            </button>
          </div>
        </form>
      </div>
    )
  }

  return (
    <div className="course-grid">
      {canCreate && (
        <div className="card course-card create-card" onClick={() => setShowForm(true)}>
          <div className="create-icon">＋</div>
          <h3>새 강의 만들기</h3>
          <p>새로운 지식을 공유해 보세요.</p>
        </div>
      )}
      {courses.map(course => (
        <div key={course.id} className="card course-card" onClick={() => onSelectCourse(course.id)}>
          <img src={course.thumbnailUrl || 'https://placehold.co/600x400/gray/white?text=No+Image'} alt={course.title} />
          <div className="course-info">
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
              <h3>{course.title}</h3>
              {(role === 'ROLE_ADMIN' || course.instructorId === userId) && (
                <div className="course-actions">
                  <button className="edit-btn-mini" onClick={(e) => startEdit(e, course)}>수정</button>
                  <button className="delete-btn-mini" onClick={(e) => handleDelete(e, course.id)}>삭제</button>
                </div>
              )}
            </div>
            <p>{course.description}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

export default CourseList
