package com.lms.api.controller;

import com.lms.api.entity.Course;
import com.lms.api.entity.Lesson;
import com.lms.api.entity.User;
import com.lms.api.repository.CourseRepository;
import com.lms.api.repository.LessonRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/courses")
@RequiredArgsConstructor
public class CourseController {

    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final com.lms.api.repository.UserRepository userRepository;
    private final com.lms.api.repository.EnrollmentRepository enrollmentRepository;

    @GetMapping
    public List<CourseResponse> getAllCourses() {
        return courseRepository.findAll().stream()
                .map(CourseResponse::from)
                .collect(Collectors.toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<CourseDetailResponse> getCourseDetail(@PathVariable Long id) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("강의를 찾을 수 없습니다."));
        
        List<Lesson> lessons = lessonRepository.findByCourseId(id);
        User user = getCurrentUser();
        
        var enrollment = enrollmentRepository.findByUserIdAndCourseId(user.getId(), id);
        boolean isEnrolled = enrollment.isPresent();
        java.util.Set<Long> completedLessonIds = isEnrolled ? enrollment.get().getCompletedLessonIds() : java.util.Collections.emptySet();

        return ResponseEntity.ok(CourseDetailResponse.from(course, lessons, isEnrolled, completedLessonIds));
    }

    @PostMapping("/{id}/enroll")
    public ResponseEntity<?> enrollCourse(@PathVariable Long id) {
        User user = getCurrentUser();
        if (enrollmentRepository.findByUserIdAndCourseId(user.getId(), id).isPresent()) {
            return ResponseEntity.badRequest().body("이미 수강 중인 강의입니다.");
        }
        
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("강의를 찾을 수 없습니다."));
        
        com.lms.api.entity.CourseEnrollment enrollment = com.lms.api.entity.CourseEnrollment.builder()
                .user(user)
                .course(course)
                .completedLessonIds(new java.util.HashSet<>())
                .build();
        
        enrollmentRepository.save(enrollment);
        return ResponseEntity.ok("수강 신청이 완료되었습니다.");
    }

    @PostMapping("/{id}/lessons/{lessonId}/complete")
    public ResponseEntity<?> completeLesson(@PathVariable Long id, @PathVariable Long lessonId) {
        User user = getCurrentUser();
        var enrollment = enrollmentRepository.findByUserIdAndCourseId(user.getId(), id)
                .orElseThrow(() -> new RuntimeException("수강 중인 강의가 아닙니다."));
        
        enrollment.getCompletedLessonIds().add(lessonId);
        enrollmentRepository.save(enrollment);
        return ResponseEntity.ok("학습 완료 처리되었습니다.");
    }

    @PostMapping
    public ResponseEntity<CourseResponse> createCourse(@RequestBody CourseRequest request) {
        User user = getCurrentUser();
        Course course = Course.builder()
                .title(request.title())
                .description(request.description())
                .thumbnailUrl(request.thumbnailUrl())
                .instructor(user)
                .build();
        return ResponseEntity.ok(CourseResponse.from(courseRepository.save(course)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateCourse(@PathVariable Long id, @RequestBody CourseRequest request) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("강의를 찾을 수 없습니다."));
        
        checkOwnership(course);

        course.setTitle(request.title());
        course.setDescription(request.description());
        course.setThumbnailUrl(request.thumbnailUrl());
        
        return ResponseEntity.ok(CourseResponse.from(courseRepository.save(course)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCourse(@PathVariable Long id) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("강의를 찾을 수 없습니다."));
        
        checkOwnership(course);
        courseRepository.delete(course);
        return ResponseEntity.ok("강의가 삭제되었습니다.");
    }

    @PostMapping("/{id}/lessons")
    public ResponseEntity<LessonResponse> createLesson(@PathVariable Long id, @RequestBody LessonRequest request) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("강의를 찾을 수 없습니다."));
        
        checkOwnership(course);

        Lesson lesson = Lesson.builder()
                .title(request.title())
                .content(request.content())
                .script(request.script())
                .videoUrl(request.videoUrl())
                .course(course)
                .build();
        
        return ResponseEntity.ok(LessonResponse.from(lessonRepository.save(lesson)));
    }

    @PutMapping("/{id}/lessons/{lessonId}")
    public ResponseEntity<LessonResponse> updateLesson(@PathVariable Long id, @PathVariable Long lessonId, @RequestBody LessonRequest request) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("강의를 찾을 수 없습니다."));
        
        checkOwnership(course);

        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new RuntimeException("레슨을 찾을 수 없습니다."));
        
        if (!lesson.getCourse().getId().equals(id)) {
            throw new RuntimeException("잘못된 접근입니다.");
        }

        lesson.setTitle(request.title());
        lesson.setContent(request.content());
        lesson.setScript(request.script());
        lesson.setVideoUrl(request.videoUrl());
        
        return ResponseEntity.ok(LessonResponse.from(lessonRepository.save(lesson)));
    }

    @DeleteMapping("/{id}/lessons/{lessonId}")
    public ResponseEntity<?> deleteLesson(@PathVariable Long id, @PathVariable Long lessonId) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("강의를 찾을 수 없습니다."));
        
        checkOwnership(course);

        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new RuntimeException("레슨을 찾을 수 없습니다."));

        if (!lesson.getCourse().getId().equals(id)) {
            throw new RuntimeException("잘못된 접근입니다.");
        }

        lessonRepository.delete(lesson);
        return ResponseEntity.ok("레슨이 삭제되었습니다.");
    }

    private User getCurrentUser() {
        String username = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));
    }

    private void checkOwnership(Course course) {
        User user = getCurrentUser();
        if (!user.getRole().equals("ROLE_ADMIN") && !course.getInstructor().getId().equals(user.getId())) {
            throw new RuntimeException("권한이 없습니다.");
        }
    }

    // DTOs
    public record CourseRequest(String title, String description, String thumbnailUrl) {}

    public record LessonRequest(String title, String content, String script, String videoUrl) {}

    public record CourseResponse(Long id, String title, String description, String thumbnailUrl, Long instructorId) {
        public static CourseResponse from(Course course) {
            return new CourseResponse(
                course.getId(), 
                course.getTitle(), 
                course.getDescription(), 
                course.getThumbnailUrl(),
                course.getInstructor() != null ? course.getInstructor().getId() : null
            );
        }
    }

    public record CourseDetailResponse(
            Long id, 
            String title, 
            String description, 
            List<LessonResponse> lessons,
            boolean isEnrolled,
            java.util.Set<Long> completedLessonIds
    ) {
        public static CourseDetailResponse from(
                Course course, 
                List<Lesson> lessons, 
                boolean isEnrolled, 
                java.util.Set<Long> completedLessonIds
        ) {
            return new CourseDetailResponse(
                    course.getId(),
                    course.getTitle(),
                    course.getDescription(),
                    lessons.stream().map(LessonResponse::from).collect(Collectors.toList()),
                    isEnrolled,
                    completedLessonIds
            );
        }
    }

    public record LessonResponse(Long id, String title, String content, String script, String videoUrl) {
        public static LessonResponse from(Lesson lesson) {
            return new LessonResponse(lesson.getId(), lesson.getTitle(), lesson.getContent(), lesson.getScript(), lesson.getVideoUrl());
        }
    }
}
