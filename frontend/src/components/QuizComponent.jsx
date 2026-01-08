import { useState, useEffect } from 'react'

function QuizComponent({ token, lessonId, isAdmin }) {
  const [quiz, setQuiz] = useState(null)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchQuiz()
  }, [lessonId])

  const fetchQuiz = () => {
    setLoading(true)
    fetch(`/api/quizzes/${lessonId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => {
      if (res.ok) return res.json()
      return null
    })
    .then(data => {
      setQuiz(data)
      setResult(null)
      setAnswers({})
      setLoading(false)
    })
    .catch(() => setLoading(false))
  }

  const handleAnswerChange = (questionId, value) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }))
  }

  const handleSubmit = async () => {
    const res = await fetch(`/api/quizzes/${lessonId}/submit`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ answers })
    })

    if (res.ok) {
      const data = await res.json()
      setResult(data)
    } else {
      alert('제출 실패')
    }
  }

  if (loading) return <div className="quiz-container">퀴즈 로딩 중...</div>
  if (!quiz) return null

  return (
    <div className="quiz-container card">
      <h3>📝 레슨 퀴즈</h3>
      <p className="quiz-desc">{quiz.description}</p>
      
      <div className="questions-list">
        {quiz.questions.map((q, idx) => {
          const options = q.type === 'MULTIPLE_CHOICE' ? JSON.parse(q.content || '[]') : []
          const questionResult = result?.results.find(r => r.questionId === q.id)

          return (
            <div key={q.id} className={`question-item ${questionResult ? (questionResult.isCorrect ? 'correct' : 'incorrect') : ''}`}>
              <p className="question-text"><strong>Q{idx + 1}.</strong> {q.questionText}</p>
              
              <div className="answer-input">
                {q.type === 'MULTIPLE_CHOICE' ? (
                  <div className="options-grid">
                    {options.map((opt, oIdx) => (
                      <label key={oIdx} className="option-label">
                        <input 
                          type="radio" 
                          name={`q-${q.id}`} 
                          value={oIdx + 1}
                          checked={answers[q.id] === (oIdx + 1).toString()}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          disabled={!!result}
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                ) : q.type === 'SHORT_ANSWER' ? (
                  <input 
                    type="text" 
                    placeholder="정답 입력" 
                    value={answers[q.id] || ''}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    disabled={!!result}
                  />
                ) : (
                  <div className="code-window">
                    <div className="code-header">
                      <div className="code-dots">
                        <span></span><span></span><span></span>
                      </div>
                      <div className="code-lang">JavaScript / Code</div>
                    </div>
                    <textarea 
                      className="code-editor-input"
                      placeholder="여기에 코드를 작성하세요..." 
                      value={answers[q.id] || ''}
                      onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                      rows="10"
                      disabled={!!result}
                    />
                  </div>
                )}
              </div>

              {questionResult && (
                <div className="answer-feedback">
                  {questionResult.isCorrect ? '✅ 정답입니다!' : `❌ 틀렸습니다. (정답: ${questionResult.correctAnswer})`}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {!result ? (
        <button className="btn-primary" onClick={handleSubmit} style={{width: '100%', marginTop: '1rem'}}>
          퀴즈 제출하기
        </button>
      ) : (
        <div className="quiz-score-summary">
          <h4>최종 점수: <span className="score">{result.score}점</span></h4>
          <button className="btn-outline" onClick={fetchQuiz}>다시 풀기</button>
        </div>
      )}
    </div>
  )
}

export default QuizComponent
