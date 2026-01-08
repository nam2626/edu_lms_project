import { useState, useEffect } from 'react'

function InstructorDashboard({ token, onBack }) {
  const [stats, setStats] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/instructor/dashboard', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setStats(data)
      setLoading(false)
    })
    .catch(err => {
      console.error(err)
      setLoading(false)
    })
  }, [token])

  if (loading) return <div>통계 로딩 중...</div>

  return (
    <div className="dashboard-container">
      <div className="viewer-header">
        <button className="back-btn" onClick={onBack}>← 뒤로가기</button>
        <h2>👨‍🏫 강사 대시보드</h2>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>총 개설 강의</h3>
          <p className="stat-value">{stats.length}개</p>
        </div>
        <div className="stat-card">
          <h3>누적 수강생</h3>
          <p className="stat-value">{stats.reduce((acc, curr) => acc + curr.enrolledCount, 0)}명</p>
        </div>
      </div>

      <div className="course-stats-list">
        <h3>강의별 수료 현황</h3>
        <table className="user-table">
          <thead>
            <tr>
              <th>강의 제목</th>
              <th>수강생 수</th>
              <th>평균 수료율</th>
              <th>상태</th>
            </tr>
          </thead>
          <tbody>
            {stats.map(stat => (
              <tr key={stat.courseId}>
                <td style={{fontWeight: 600}}>{stat.title}</td>
                <td>{stat.enrolledCount}명</td>
                <td>
                  <div style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                    <div className="progress-bar-bg" style={{width: '100px', height: '8px', marginBottom: 0}}>
                      <div className="progress-bar-fill" style={{width: `${stat.completionRate}%`}}></div>
                    </div>
                    <span>{stat.completionRate}%</span>
                  </div>
                </td>
                <td>
                   {stat.completionRate >= 90 ? (
                     <span className="status-badge approved">관리대상 우수</span>
                   ) : (
                     <span className="status-badge pending">학습 독려 중</span>
                   )}
                </td>
              </tr>
            ))}
            {stats.length === 0 && (
              <tr>
                <td colSpan="4" style={{textAlign: 'center', padding: '2rem'}}>개설된 강의가 없습니다.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default InstructorDashboard
