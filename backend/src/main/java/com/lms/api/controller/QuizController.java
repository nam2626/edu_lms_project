package com.lms.api.controller;

import com.lms.api.entity.*;
import com.lms.api.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/quizzes")
@RequiredArgsConstructor
public class QuizController {

    private final QuizRepository quizRepository;
    private final QuizQuestionRepository questionRepository;
    private final LessonRepository lessonRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;

    @GetMapping("/{lessonId}")
    public ResponseEntity<?> getQuiz(@PathVariable Long lessonId) {
        Quiz quiz = quizRepository.findByLessonId(lessonId)
                .orElseThrow(() -> new RuntimeException("퀴즈를 찾을 수 없습니다."));
        
        User user = getCurrentUser();
        boolean canManage = user.getRole().equals("ROLE_ADMIN") || isCourseInstructor(quiz.getLesson().getCourse(), user);

        if (canManage) {
            return ResponseEntity.ok(InstructorQuizResponse.from(quiz));
        }
        return ResponseEntity.ok(QuizResponse.from(quiz));
    }

    private boolean isCourseInstructor(Course course, User user) {
        return course.getInstructor() != null && course.getInstructor().getId().equals(user.getId());
    }

    private User getCurrentUser() {
        String username = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));
    }

    @PostMapping("/{lessonId}")
    public ResponseEntity<InstructorQuizResponse> saveQuiz(@PathVariable Long lessonId, @RequestBody QuizRequest request) {
        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new RuntimeException("레슨을 찾을 수 없습니다."));
        
        User user = getCurrentUser();
        if (!user.getRole().equals("ROLE_ADMIN") && !isCourseInstructor(lesson.getCourse(), user)) {
            throw new RuntimeException("권한이 없습니다.");
        }

        Quiz quiz = quizRepository.findByLessonId(lessonId).orElse(new Quiz());
        quiz.setLesson(lesson);
        quiz.setDescription(request.description());
        
        if (quiz.getId() != null) {
            quiz.getQuestions().clear();
        }
        
        Quiz savedQuiz = quizRepository.save(quiz);

        List<QuizQuestion> questions = request.questions().stream().map(q -> {
            return QuizQuestion.builder()
                    .type(q.type())
                    .questionText(q.questionText())
                    .content(q.content())
                    .correctAnswer(q.correctAnswer())
                    .quiz(savedQuiz)
                    .build();
        }).collect(Collectors.toList());

        questionRepository.saveAll(questions);
        savedQuiz.setQuestions(questions);

        return ResponseEntity.ok(InstructorQuizResponse.from(savedQuiz));
    }

    @PostMapping("/{lessonId}/submit")
    public ResponseEntity<QuizResultResponse> submitQuiz(@PathVariable Long lessonId, @RequestBody QuizSubmissionRequest request) {
        Quiz quiz = quizRepository.findByLessonId(lessonId)
                .orElseThrow(() -> new RuntimeException("퀴즈를 찾을 수 없습니다."));

        List<QuestionResult> results = quiz.getQuestions().stream().map(question -> {
            String studentAnswer = request.answers().get(question.getId().toString());
            boolean isCorrect = checkAnswer(question, studentAnswer);
            return new QuestionResult(question.getId(), isCorrect, question.getCorrectAnswer());
        }).collect(Collectors.toList());

        long correctCount = results.stream().filter(QuestionResult::isCorrect).count();
        double score = (double) correctCount / quiz.getQuestions().size() * 100;

        return ResponseEntity.ok(new QuizResultResponse(score, results));
    }

    private boolean checkAnswer(QuizQuestion question, String studentAnswer) {
        if (studentAnswer == null) return false;
        
        switch (question.getType()) {
            case MULTIPLE_CHOICE:
            case SHORT_ANSWER:
                return question.getCorrectAnswer().trim().equalsIgnoreCase(studentAnswer.trim());
            case CODE:
                return question.getCorrectAnswer().trim().equals(studentAnswer.trim());
            default:
                return false;
        }
    }

    // DTOs
    public record QuizRequest(String description, List<QuestionRequest> questions) {}
    public record QuestionRequest(QuestionType type, String questionText, String content, String correctAnswer) {}
    
    public record QuizResponse(Long id, String description, List<QuestionResponse> questions) {
        public static QuizResponse from(Quiz quiz) {
            return new QuizResponse(
                    quiz.getId(),
                    quiz.getDescription(),
                    quiz.getQuestions().stream().map(QuestionResponse::from).collect(Collectors.toList())
            );
        }
    }

    public record InstructorQuizResponse(Long id, String description, List<InstructorQuestionResponse> questions) {
        public static InstructorQuizResponse from(Quiz quiz) {
            return new InstructorQuizResponse(
                    quiz.getId(),
                    quiz.getDescription(),
                    quiz.getQuestions().stream().map(InstructorQuestionResponse::from).collect(Collectors.toList())
            );
        }
    }

    public record QuestionResponse(Long id, QuestionType type, String questionText, String content) {
        public static QuestionResponse from(QuizQuestion q) {
            return new QuestionResponse(q.getId(), q.getType(), q.getQuestionText(), q.getContent());
        }
    }

    public record InstructorQuestionResponse(Long id, QuestionType type, String questionText, String content, String correctAnswer) {
        public static InstructorQuestionResponse from(QuizQuestion q) {
            return new InstructorQuestionResponse(q.getId(), q.getType(), q.getQuestionText(), q.getContent(), q.getCorrectAnswer());
        }
    }

    public record QuizSubmissionRequest(Map<String, String> answers) {}
    public record QuizResultResponse(double score, List<QuestionResult> results) {}
    public record QuestionResult(Long questionId, boolean isCorrect, String correctAnswer) {}
}
