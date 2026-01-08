import { useState, useEffect } from 'react'

function UserManagement({ token }) {
  const [users, setUsers] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ username: '', role: '', password: '' })

  const fetchUsers = () => {
    fetch('/api/admin/users', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => setUsers(data))
  }

  useEffect(fetchUsers, [token])

  const startEdit = (u) => {
    setEditingId(u.id)
    setEditForm({ username: u.username, email: u.email || '', role: u.role, password: '', approved: u.approved })
  }

  const handleUpdate = async (id, updatedData = null) => {
    const dataToSend = updatedData || editForm
    const res = await fetch(`/api/admin/users/${id}`, {
      method: 'PUT',
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({...dataToSend, approved: String(dataToSend.approved)})
    })
    if (res.ok) {
      setEditingId(null)
      fetchUsers()
    }
  }

  const toggleApproval = (u) => {
    handleUpdate(u.id, { ...u, approved: !u.approved })
  }

  const handleDelete = async (id) => {
    if (!confirm('정말 삭제하시겠습니까?')) return
    const res = await fetch(`/api/admin/users/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    })
    if (res.ok) {
      fetchUsers()
    } else {
      const msg = await res.text()
      alert('삭제 실패: ' + msg)
    }
  }

  return (
    <div className="card full-width">
      <h2>회원 관리</h2>
      <table className="user-table">
        <thead>
          <tr>
            <th>사용자명</th>
            <th>이메일</th>
            <th>역할</th>
            <th>승인 상태</th>
            <th>비밀번호 변경</th>
            <th>관리</th>
          </tr>
        </thead>
        <tbody>
          {users.map(u => (
            <tr key={u.id}>
              <td>
                <span className={editingId === u.id ? 'editing-txt' : ''}>{u.username}</span>
              </td>
              <td>
                {editingId === u.id ? (
                  <input 
                    type="email" 
                    value={editForm.email} 
                    onChange={e => setEditForm({...editForm, email: e.target.value})}
                    className="edit-input"
                  />
                ) : u.email}
              </td>
              <td>
                {editingId === u.id ? (
                  <select 
                    value={editForm.role} 
                    onChange={e => setEditForm({...editForm, role: e.target.value})}
                    className="edit-select"
                  >
                    <option value="ROLE_STUDENT">STUDENT</option>
                    <option value="ROLE_INSTRUCTOR">INSTRUCTOR</option>
                    <option value="ROLE_ADMIN">ADMIN</option>
                  </select>
                ) : (
                  <span className={`role-badge ${u.role.toLowerCase()}`}>{u.role.replace('ROLE_', '')}</span>
                )}
              </td>
              <td>
                <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
                  <span className={`status-badge ${u.approved ? 'approved' : 'pending'}`}>
                    {u.approved ? '승인됨' : '대기중'}
                  </span>
                  {u.role === 'ROLE_INSTRUCTOR' && (
                    <button className="approve-toggle-btn" onClick={() => toggleApproval(u)}>
                      {u.approved ? '해제' : '승인'}
                    </button>
                  )}
                </div>
              </td>
              <td>
                {editingId === u.id ? (
                  <input 
                    type="password" 
                    placeholder="새 비밀번호 (비우면 유지)" 
                    value={editForm.password}
                    onChange={e => setEditForm({...editForm, password: e.target.value})}
                    className="edit-input"
                  />
                ) : '********'}
              </td>
              <td>
                {editingId === u.id ? (
                  <div className="btn-group-mini">
                    <button className="save-btn-mini" onClick={() => handleUpdate(u.id)}>저장</button>
                    <button className="cancel-btn-mini" onClick={() => setEditingId(null)}>취소</button>
                  </div>
                ) : (
                  <div className="btn-group-mini">
                    <button className="edit-btn-mini" onClick={() => startEdit(u)}>수정</button>
                    <button className="delete-btn-mini" onClick={() => handleDelete(u.id)}>삭제</button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
export default UserManagement
