import { useState, useEffect } from 'react'
import ChatBot from './ChatBot'
import QuizComponent from './QuizComponent'

function CourseViewer({ token, role, courseId, onBack }) {
  const [course, setCourse] = useState(null)
  const [activeLesson, setActiveLesson] = useState(null)
  const [indexing, setIndexing] = useState(false)
  const [completedIds, setCompletedIds] = useState(new Set())
  const [showLessonForm, setShowLessonForm] = useState(false)
  const [lessonEditingId, setLessonEditingId] = useState(null)
  const [lessonFormData, setLessonFormData] = useState({ title: '', content: '', videoUrl: '', script: '' })
  const [showQuizEditor, setShowQuizEditor] = useState(false)
  const [quizQuestions, setQuizQuestions] = useState([])
  const [quizDesc, setQuizDesc] = useState('')

  const fetchCourse = () => {
    fetch(`/api/courses/${courseId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setCourse(data)
      setCompletedIds(new Set(data.completedLessonIds || []))
      if (data.lessons.length > 0 && !activeLesson) setActiveLesson(data.lessons[0])
    })
  }

  useEffect(fetchCourse, [courseId, token])

  const handleCompleteLesson = async (lessonId) => {
    if (!course?.isEnrolled) {
      alert('먼저 수강 신청을 해주세요.')
      return
    }

    const res = await fetch(`/api/courses/${courseId}/lessons/${lessonId}/complete`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    })

    if (res.ok) {
      const newCompleted = new Set(completedIds)
      newCompleted.add(lessonId)
      setCompletedIds(newCompleted)
    }
  }

  const handleEnroll = async () => {
    const res = await fetch(`/api/courses/${courseId}/enroll`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    })
    if (res.ok) {
      alert('수강 신청되었습니다!')
      fetchCourse()
    } else {
      const msg = await res.text()
      alert('수강 신청 실패: ' + msg)
    }
  }

  const handleIndexContent = async () => {
    setIndexing(true)
    try {
      const res = await fetch(`/api/chat/${courseId}/index`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) alert('AI 학습 처리가 완료되었습니다!')
    } catch (err) {
      alert('인덱싱 실패')
    } finally {
      setIndexing(false)
    }
  }

  const handleSaveLesson = async (e) => {
    e.preventDefault()
    const method = lessonEditingId ? 'PUT' : 'POST'
    const url = lessonEditingId 
      ? `/api/courses/${courseId}/lessons/${lessonEditingId}` 
      : `/api/courses/${courseId}/lessons`

    const res = await fetch(url, {
      method,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(lessonFormData)
    })

    if (res.ok) {
      alert(lessonEditingId ? '레슨이 수정되었습니다.' : '레슨이 등록되었습니다.')
      setShowLessonForm(false)
      setLessonEditingId(null)
      setLessonFormData({ title: '', content: '', videoUrl: '' })
      fetchCourse()
    } else {
      alert('레슨 저장 실패')
    }
  }

  const handleDeleteLesson = async (e, lessonId) => {
    e.stopPropagation()
    if (!confirm('정말 삭제하시겠습니까?')) return

    const res = await fetch(`/api/courses/${courseId}/lessons/${lessonId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    })

    if (res.ok) {
      alert('삭제되었습니다.')
      if (activeLesson?.id === lessonId) setActiveLesson(null)
      fetchCourse()
    }
  }

  const startEditLesson = (e, lesson) => {
    e.stopPropagation()
    setLessonEditingId(lesson.id)
    setLessonFormData({ title: lesson.title, content: lesson.content, script: lesson.script, videoUrl: lesson.videoUrl })
    setShowLessonForm(true)
    setShowQuizEditor(false)
    // Fetch quiz data if exists
    fetch(`/api/quizzes/${lesson.id}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setQuizDesc(data.description || '')
      setQuizQuestions(data.questions.map(q => ({
        ...q,
        options: q.type === 'MULTIPLE_CHOICE' ? JSON.parse(q.content || '[]') : [],
        correctAnswer: q.correctAnswer || '' // Backend QuizResponse doesn't include correctAnswer for students, but it should for instructors. 
        // I need to update QuizResponse or create a separate InstructorQuizResponse.
      })))
    })
    .catch(() => {
      setQuizDesc('')
      setQuizQuestions([])
    })
  }

  const handleSaveQuiz = async () => {
    const formattedQuestions = quizQuestions.map(q => ({
      type: q.type,
      questionText: q.questionText,
      content: q.type === 'MULTIPLE_CHOICE' ? JSON.stringify(q.options) : q.content,
      correctAnswer: q.correctAnswer
    }))

    const res = await fetch(`/api/quizzes/${lessonEditingId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ description: quizDesc, questions: formattedQuestions })
    })

    if (res.ok) {
      alert('퀴즈가 저장되었습니다.')
      setShowQuizEditor(false)
    } else {
      alert('퀴즈 저장 실패')
    }
  }

  if (!course) return <div>로딩 중...</div>

  const canManage = role === 'ROLE_INSTRUCTOR' || role === 'ROLE_ADMIN'

  const getYouTubeEmbedUrl = (url) => {
    if (!url) return '';
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) 
      ? `https://www.youtube.com/embed/${match[2]}` 
      : url;
  };

  return (
    <div className="viewer-container">
      <div className="viewer-header">
        <button className="back-btn" onClick={onBack}>← 뒤로가기</button>
        {canManage && (
          <button className="index-btn" onClick={handleIndexContent} disabled={indexing}>
            {indexing ? '처리 중...' : '⚙️ AI 인덱싱'}
          </button>
        )}
      </div>
      <div className="main-layout">
        <div className="content-area">
          {course && !course.isEnrolled && role === 'ROLE_STUDENT' && (
            <div className="enroll-overlay">
              <div className="enroll-message">
                <h3>학습을 시작할 준비가 되셨나요?</h3>
                <p>수강 신청을 하시면 진도 관리와 AI 학습 도우미를 이용할 수 있습니다.</p>
                <button className="btn-primary" onClick={handleEnroll}>수강 신청하기</button>
              </div>
            </div>
          )}
          {activeLesson ? (
            <>
              <h2>{activeLesson.title}</h2>
              <div className="video-wrapper">
                {activeLesson.videoUrl?.includes('youtube.com') || activeLesson.videoUrl?.includes('youtu.be') ? (
                  <iframe 
                    width="100%" 
                    height="450" 
                    src={getYouTubeEmbedUrl(activeLesson.videoUrl)} 
                    title="YouTube video player" 
                    frameBorder="0" 
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                    allowFullScreen
                    style={{ borderRadius: '12px' }}
                  ></iframe>
                ) : (
                  <video src={activeLesson.videoUrl} controls autoPlay width="100%"></video>
                )}
              </div>
              <div className="lesson-content">
                <p>{activeLesson.content}</p>
              </div>
              <QuizComponent token={token} lessonId={activeLesson.id} isAdmin={canManage} />
            </>
          ) : (
            <p>레슨이 없습니다.</p>
          )}
        </div>
        <div className="sidebar">
          {canManage && !showLessonForm && (
            <button className="btn-primary" onClick={() => {setShowLessonForm(true); setLessonFormData({ title: '', content: '', videoUrl: '', script: '' }); setLessonEditingId(null); setQuizQuestions([]); setQuizDesc('');}} style={{width: '100%', marginBottom: '1rem', fontSize: '0.85rem'}}>
              ＋ 새 레슨 추가
            </button>
          )}

          {course && course.isEnrolled && (
            <div className="progress-section">
              <div style={{display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '5px'}}>
                <span>학습 진도율</span>
                <span>{Math.round((completedIds.size / (course.lessons.length || 1)) * 100)}%</span>
              </div>
              <div className="progress-bar-bg">
                <div className="progress-bar-fill" style={{width: `${(completedIds.size / (course.lessons.length || 1)) * 100}%`}}></div>
              </div>
            </div>
          )}
          <h3>수업 목록</h3>
          <ul className="lesson-list">
            {course?.lessons.map(lesson => (
              <li 
                key={lesson.id} 
                className={`${activeLesson?.id === lesson.id ? 'active' : ''} lesson-item`}
                onClick={() => setActiveLesson(lesson)}
              >
                <div style={{display: 'flex', alignItems: 'center', gap: '10px', width: '100%'}}>
                  {role === 'ROLE_STUDENT' && (
                    <input 
                      type="checkbox" 
                      checked={completedIds.has(lesson.id)} 
                      onChange={(e) => {
                        e.stopPropagation();
                        if (!completedIds.has(lesson.id)) handleCompleteLesson(lesson.id);
                      }}
                      disabled={!course.isEnrolled || completedIds.has(lesson.id)}
                      className="lesson-checkbox"
                    />
                  )}
                  <span style={{flex: 1}}>{lesson.title}</span>
                  {canManage && (
                    <div className="lesson-actions-mini">
                      <span onClick={(e) => startEditLesson(e, lesson)} style={{cursor: 'pointer', fontSize: '0.8rem'}}>✏️</span>
                      <span onClick={(e) => handleDeleteLesson(e, lesson.id)} style={{cursor: 'pointer', fontSize: '0.8rem'}}>🗑️</span>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <div className="chatbot-wrapper">
            <h4>🤖 AI 학습 도우미</h4>
            <ChatBot token={token} courseId={courseId} />
          </div>
        </div>
      </div>
      {showLessonForm && (
        <div className="modal-overlay">
          <div className="modal-content lesson-editor-modal">
            <div className="modal-header">
              <h3>{lessonEditingId ? '📖 레슨 및 퀴즈 편집' : '➕ 새 레슨 생성'}</h3>
              <button className="close-btn" onClick={() => {setShowLessonForm(false); setLessonEditingId(null); setShowQuizEditor(false);}}>✕</button>
            </div>
            
            <div className="modal-body">
              <div className="editor-tabs">
                <button className={`tab-btn ${!showQuizEditor ? 'active' : ''}`} onClick={() => setShowQuizEditor(false)}>강의 정보</button>
                {lessonEditingId && (
                  <button className={`tab-btn ${showQuizEditor ? 'active' : ''}`} onClick={() => setShowQuizEditor(true)}>🎯 퀴즈 관리</button>
                )}
              </div>

              {!showQuizEditor ? (
                <form onSubmit={handleSaveLesson} className="large-lesson-form">
                  <div className="input-group">
                    <label>레슨 제목</label>
                    <input 
                      type="text" 
                      placeholder="강의 제목을 입력하세요" 
                      value={lessonFormData.title} 
                      onChange={e => setLessonFormData({...lessonFormData, title: e.target.value})}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label>레슨 요약 설명</label>
                    <textarea 
                      placeholder="레슨에 대한 간단한 설명을 작성하세요" 
                      value={lessonFormData.content} 
                      onChange={e => setLessonFormData({...lessonFormData, content: e.target.value})}
                      rows="3"
                    />
                  </div>
                  <div className="input-group">
                    <label>상세 강의 스크립트 (AI 학습용)</label>
                    <textarea 
                      placeholder="AI가 학생의 질문에 답변할 때 참고할 상세 스크립트를 입력하세요" 
                      value={lessonFormData.script || ''} 
                      onChange={e => setLessonFormData({...lessonFormData, script: e.target.value})}
                      rows="12"
                    />
                  </div>
                  <div className="input-group">
                    <label>영상 URL (YouTube 등)</label>
                    <input 
                      type="text" 
                      placeholder="https://www.youtube.com/watch?v=..." 
                      value={lessonFormData.videoUrl} 
                      onChange={e => setLessonFormData({...lessonFormData, videoUrl: e.target.value})}
                    />
                  </div>
                  <div className="modal-footer">
                    <button type="submit" className="btn-primary larger">강의 정보 저장</button>
                  </div>
                </form>
              ) : (
                <div className="large-quiz-editor">
                  <div className="input-group">
                    <label>퀴즈 설명</label>
                    <input 
                      type="text" 
                      placeholder="학생들에게 보여줄 퀴즈 설명을 입력하세요" 
                      value={quizDesc} 
                      onChange={e => setQuizDesc(e.target.value)} 
                    />
                  </div>
                  
                  <div className="quiz-questions-list">
                    {quizQuestions.map((q, qIdx) => (
                      <div key={qIdx} className="q-edit-card">
                        <div className="q-card-header">
                          <strong>문제 {qIdx + 1}</strong>
                          <button className="del-btn-mini" onClick={() => setQuizQuestions(quizQuestions.filter((_, i) => i !== qIdx))}>✕ 삭제</button>
                        </div>
                        <div className="q-card-body">
                          <select className="type-select" value={q.type} onChange={e => {
                            const newQs = [...quizQuestions];
                            newQs[qIdx].type = e.target.value;
                            setQuizQuestions(newQs);
                          }}>
                            <option value="MULTIPLE_CHOICE">객관식</option>
                            <option value="SHORT_ANSWER">주관식</option>
                            <option value="CODE">코드 제출</option>
                          </select>
                          <div className="input-group">
                            <label>문제 발문 및 내용</label>
                            <textarea 
                              className="q-text-area"
                              placeholder="문제 내용을 상세히 입력하세요 (예: 다음 중 올바른 설명은?)" 
                              value={q.questionText} 
                              onChange={e => {
                                const newQs = [...quizQuestions];
                                newQs[qIdx].questionText = e.target.value;
                                setQuizQuestions(newQs);
                              }}
                            />
                          </div>
                          {q.type === 'MULTIPLE_CHOICE' && (
                            <div className="options-edit-grid">
                              {q.options.map((opt, oIdx) => (
                                <div key={oIdx} className="opt-input-wrapper">
                                  <span>{oIdx + 1}.</span>
                                  <input 
                                    type="text" 
                                    placeholder={`보기 ${oIdx + 1} 내용`} 
                                    value={opt}
                                    onChange={e => {
                                      const newQs = [...quizQuestions];
                                      newQs[qIdx].options[oIdx] = e.target.value;
                                      setQuizQuestions(newQs);
                                    }}
                                  />
                                </div>
                              ))}
                              <button type="button" className="btn-outline-mini" onClick={() => {
                                const newQs = [...quizQuestions];
                                newQs[qIdx].options.push('');
                                setQuizQuestions(newQs);
                              }}>+ 보기 추가</button>
                            </div>
                          )}
                          <div className="correct-answer-input">
                            <label>{q.type === 'CODE' ? '모범 답안 코드' : '정답 설정'}</label>
                            {q.type === 'CODE' ? (
                              <div className="code-window">
                                <div className="code-header">
                                  <div className="code-dots">
                                    <span></span><span></span><span></span>
                                  </div>
                                  <div className="code-lang">JavaScript / Code</div>
                                </div>
                                <textarea 
                                  className="code-editor-input"
                                  placeholder="모범 답안 코드를 입력하세요" 
                                  value={q.correctAnswer}
                                  onChange={e => {
                                    const newQs = [...quizQuestions];
                                    newQs[qIdx].correctAnswer = e.target.value;
                                    setQuizQuestions(newQs);
                                  }}
                                  rows="8"
                                />
                              </div>
                            ) : (
                              <input 
                                type="text" 
                                placeholder={q.type === 'MULTIPLE_CHOICE' ? "정답 번호를 입력하세요 (예: 1)" : "정답 문자열을 입력하세요"} 
                                value={q.correctAnswer}
                                onChange={e => {
                                  const newQs = [...quizQuestions];
                                  newQs[qIdx].correctAnswer = e.target.value;
                                  setQuizQuestions(newQs);
                                }}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    <button className="btn-add-q" onClick={() => setQuizQuestions([...quizQuestions, {type: 'MULTIPLE_CHOICE', questionText: '', options: ['', '', '', ''], correctAnswer: ''}])}>
                      ＋ 새로운 문제 추가
                    </button>
                  </div>
                  <div className="modal-footer">
                    <button className="btn-primary larger" onClick={handleSaveQuiz}>전체 퀴즈 저장하기</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CourseViewer
