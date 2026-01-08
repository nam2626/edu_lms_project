import { useState } from 'react'
import Login from './components/Login'
import CourseList from './components/CourseList'
import CourseViewer from './components/CourseViewer'
import UserManagement from './components/UserManagement'
import MyPage from './components/MyPage'
import InstructorDashboard from './components/InstructorDashboard'
import CommunityBoard from './components/CommunityBoard'
import PostDetail from './components/PostDetail'
import PostEditor from './components/PostEditor'
import './index.css'

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [role, setRole] = useState(localStorage.getItem('role'))
  const [userId, setUserId] = useState(null)
  const [username, setUsername] = useState(null)
  const [selectedCourseId, setSelectedCourseId] = useState(null)
  const [showUserAdmin, setShowUserAdmin] = useState(false)
  const [showMyPage, setShowMyPage] = useState(false)
  const [showDashboard, setShowDashboard] = useState(false)
  const [showCommunity, setShowCommunity] = useState(false)
  const [communityView, setCommunityView] = useState('list') // list, detail, write, edit
  const [selectedPostId, setSelectedPostId] = useState(null)
  const [postToEdit, setPostToEdit] = useState(null)

  const fetchUserInfo = (t) => {
    fetch('/api/users/me', {
      headers: { 'Authorization': `Bearer ${t}` }
    })
    .then(res => res.json())
    .then(data => {
      setUserId(data.id)
      setUsername(data.username)
    })
    .catch(() => handleLogout())
  }

  useState(() => {
    if (token) fetchUserInfo(token)
  }, [])

  const handleLogin = (newToken, newRole) => {
    localStorage.setItem('token', newToken)
    localStorage.setItem('role', newRole)
    setToken(newToken)
    setRole(newRole)
    setShowMyPage(false)
    fetchUserInfo(newToken)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    setToken(null)
    setRole(null)
    setUserId(null)
    setSelectedCourseId(null)
    setShowUserAdmin(false)
    setShowMyPage(false)
    setShowDashboard(false)
    setShowCommunity(false)
  }

  const toggleAdmin = () => {
    setShowUserAdmin(!showUserAdmin)
    setSelectedCourseId(null)
    setShowMyPage(false)
  }

  const toggleMyPage = () => {
    setShowMyPage(!showMyPage)
    setSelectedCourseId(null)
    setShowUserAdmin(false)
    setShowDashboard(false)
    setShowCommunity(false)
  }

  const toggleDashboard = () => {
    setShowDashboard(!showDashboard)
    setSelectedCourseId(null)
    setShowUserAdmin(false)
    setShowMyPage(false)
    setShowCommunity(false)
  }

  const toggleCommunity = () => {
    setShowCommunity(!showCommunity)
    setCommunityView('list')
    setSelectedCourseId(null)
    setShowUserAdmin(false)
    setShowMyPage(false)
    setShowDashboard(false)
  }

  return (
    <div className="app-container">
      <header className="navbar">
        <h1 onClick={() => {setSelectedCourseId(null); setShowUserAdmin(false)}} style={{cursor: 'pointer'}}>LMS EDU</h1>
        <div className="nav-right">
          {token && role === 'ROLE_ADMIN' && (
            <button onClick={toggleAdmin} className="admin-nav-btn">
              {showUserAdmin ? '강의 목록' : '회원 관리'}
            </button>
          )}
          {token && (role === 'ROLE_INSTRUCTOR' || role === 'ROLE_ADMIN') && (
            <button onClick={toggleDashboard} className={`admin-nav-btn ${showDashboard ? 'active' : ''}`} style={{background: '#e0f2fe', color: '#0369a1', borderColor: '#7dd3fc'}}>
              {showDashboard ? '강의 목록' : '📊 대시보드'}
            </button>
          )}
          {token && (
            <button onClick={toggleCommunity} className={`admin-nav-btn ${showCommunity ? 'active' : ''}`} style={{background: '#f1f5f9', color: '#475569'}}>
              🤝 커뮤니티
            </button>
          )}
          {token && (
            <button onClick={toggleMyPage} className={`admin-nav-btn ${showMyPage ? 'active' : ''}`} style={{background: '#f8fafc', color: '#1e293b'}}>
              마이페이지
            </button>
          )}
          {token && role && (
            <span className={`role-badge ${role.toLowerCase()}`}>
              {role.replace('ROLE_', '')}
            </span>
          )}
          {token && <button onClick={handleLogout} className="logout-btn">로그아웃</button>}
        </div>
      </header>
      
      <main className="main-content">
        {!token ? (
          <Login onLogin={handleLogin} />
        ) : showMyPage ? (
          <MyPage token={token} onLogout={handleLogout} />
        ) : showUserAdmin ? (
          <UserManagement token={token} />
        ) : showDashboard ? (
          <InstructorDashboard token={token} onBack={() => setShowDashboard(false)} />
        ) : showCommunity ? (
          communityView === 'list' ? (
            <CommunityBoard 
              token={token} 
              onWrite={() => {setCommunityView('write'); setPostToEdit(null)}} 
              onSelectPost={(id) => {setSelectedPostId(id); setCommunityView('detail')}} 
            />
          ) : communityView === 'detail' ? (
            <PostDetail 
              token={token} 
              postId={selectedPostId} 
              currentUser={username}
              onBack={() => setCommunityView('list')} 
              onEdit={(post) => {setPostToEdit(post); setCommunityView('edit')}}
            />
          ) : (
            <PostEditor 
              token={token} 
              postToEdit={postToEdit} 
              onSave={() => setCommunityView('list')} 
              onCancel={() => setCommunityView('list')} 
            />
          )
        ) : selectedCourseId ? (
          <CourseViewer 
            token={token} 
            role={role}
            courseId={selectedCourseId} 
            onBack={() => setSelectedCourseId(null)} 
          />
        ) : (
          <CourseList 
            token={token} 
            role={role}
            userId={userId}
            onSelectCourse={(id) => setSelectedCourseId(id)} 
          />
        )}
      </main>
    </div>
  )
}

export default App
