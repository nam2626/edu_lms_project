import { useState } from 'react'

function Login({ onLogin }) {
  const [isSignup, setIsSignup] = useState(false)
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('ROLE_STUDENT')

  const handleAuth = async () => {
    const url = isSignup ? '/api/auth/signup' : '/api/auth/login'
    const body = isSignup ? { username, password, email, role } : { username, password }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      
      if (!response.ok) {
        const msg = await response.text()
        throw new Error(msg || '요청 실패')
      }

      if (isSignup) {
        alert('회원가입이 완료되었습니다. 로그인해 주세요.')
        // 폼 필드 초기화
        setUsername('')
        setEmail('')
        setPassword('')
        setIsSignup(false)
      } else {
        const data = await response.json()
        onLogin(data.token, data.role)
      }
    } catch (err) {
      // 서버 에러 메시지 매핑 (필요시)
      const errorMsg = err.message === 'Username already exists' ? '이미 존재하는 아이디입니다.' 
                    : err.message === 'Email already exists' ? '이미 사용 중인 이메일입니다.'
                    : err.message === 'Invalid credentials' ? '아이디 또는 비밀번호가 올바르지 않습니다.'
                    : err.message === 'Account pending approval. Please contact admin.' ? '승인 대기 중인 계정입니다. 관리자에게 문의하세요.'
                    : err.message;
      alert(errorMsg)
    }
  }

  return (
    <div className="card auth-card">
      <h2>{isSignup ? '회원가입' : '로그인'}</h2>
      <input 
        type="text" 
        placeholder="아이디" 
        value={username} 
        onChange={(e) => setUsername(e.target.value)} 
      />
      {isSignup && (
        <input 
          type="email" 
          placeholder="이메일" 
          value={email} 
          onChange={(e) => setEmail(e.target.value)} 
        />
      )}
      <input 
        type="password" 
        placeholder="비밀번호" 
        value={password} 
        onChange={(e) => setPassword(e.target.value)} 
      />
      
      {isSignup && (
        <div className="role-selector-group">
          <p className="selector-label">가입 유형 선택</p>
          <div className="role-options">
            <button 
              className={`role-opt-btn ${role === 'ROLE_STUDENT' ? 'active' : ''}`}
              onClick={() => setRole('ROLE_STUDENT')}
            >
              🎓 학생으로 가입
            </button>
            <button 
              className={`role-opt-btn ${role === 'ROLE_INSTRUCTOR' ? 'active' : ''}`}
              onClick={() => setRole('ROLE_INSTRUCTOR')}
            >
              👨‍🏫 강사로 가입
            </button>
          </div>
        </div>
      )}

      <button onClick={handleAuth}>{isSignup ? '가입하기' : '로그인'}</button>
      
      <p className="auth-toggle" onClick={() => setIsSignup(!isSignup)}>
        {isSignup ? '이미 계정이 있으신가요? 로그인' : '계정이 없으신가요? 회원가입'}
      </p>
    </div>
  )
}

export default Login
