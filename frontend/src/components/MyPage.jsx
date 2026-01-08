import { useState, useEffect } from 'react'

function MyPage({ token, onLogout }) {
  const [user, setUser] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetch('/api/users/me', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setUser(data)
      setEmail(data.email || '')
    })
    .catch(err => console.error('프로필 로딩 실패:', err))
  }, [token])

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (password && password !== confirmPassword) {
      alert('비밀번호가 일치하지 않습니다.')
      return
    }

    const body = { email }
    if (password) body.password = password

    const res = await fetch('/api/users/me', {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    })

    if (res.ok) {
      alert('정보가 수정되었습니다.')
      setPassword('')
      setConfirmPassword('')
    } else {
      const msg = await res.text()
      alert('수정 실패: ' + msg)
    }
  }

  const handleDelete = async () => {
    if (!confirm('정말 탈퇴하시겠습니까? 모든 정보가 사라집니다.')) return
    
    const res = await fetch('/api/users/me', {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    })

    if (res.ok) {
      alert('탈퇴 처리가 완료되었습니다. 그동안 이용해 주셔서 감사합니다.')
      onLogout()
    } else {
      alert('탈퇴 처리 중 오류가 발생했습니다.')
    }
  }

  if (!user) return <div className="loading">로딩 중...</div>

  return (
    <div className="card full-width">
      <h2>마이페이지</h2>
      <div className="mypage-layout">
        <form onSubmit={handleUpdate} className="profile-form">
          <div className="form-group">
            <label>아이디</label>
            <input type="text" value={user.username} disabled className="disabled-input" />
          </div>
          <div className="form-group">
            <label>이메일</label>
            <input 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              required 
            />
          </div>
          <div className="form-group">
            <label>새 비밀번호 (변경할 경우만 입력)</label>
            <input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)}
              placeholder="새 비밀번호"
            />
          </div>
          <div className="form-group">
            <label>새 비밀번호 확인</label>
            <input 
              type="password" 
              value={confirmPassword} 
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="새 비밀번호 확인"
            />
          </div>
          <button type="submit" className="btn-primary">정보 수정</button>
        </form>

        <div className="danger-zone">
          <h3>계정 위험 구역</h3>
          <p>탈퇴 시 모든 학습 데이터와 정보가 즉시 삭제되며 복구할 수 없습니다.</p>
          <button onClick={handleDelete} className="btn-danger">회원 탈퇴</button>
        </div>
      </div>
    </div>
  )
}

export default MyPage
