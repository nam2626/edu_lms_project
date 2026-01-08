package com.lms.api.controller;

import com.lms.api.entity.Course;
import com.lms.api.entity.CourseEnrollment;
import com.lms.api.entity.Lesson;
import com.lms.api.entity.User;
import com.lms.api.repository.CourseRepository;
import com.lms.api.repository.EnrollmentRepository;
import com.lms.api.repository.LessonRepository;
import com.lms.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/instructor/dashboard")
@RequiredArgsConstructor
public class InstructorDashboardController {

    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LessonRepository lessonRepository;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<List<CourseStat>> getDashboardStats() {
        User instructor = getCurrentUser();
        List<Course> courses = courseRepository.findAll().stream()
                .filter(c -> c.getInstructor() != null && c.getInstructor().getId().equals(instructor.getId()))
                .collect(Collectors.toList());

        List<CourseStat> stats = courses.stream().map(this::calculateStat).collect(Collectors.toList());

        return ResponseEntity.ok(stats);
    }

    private CourseStat calculateStat(Course course) {
        List<CourseEnrollment> enrollments = enrollmentRepository.findByCourseId(course.getId());
        int enrolledCount = enrollments.size();
        
        List<Lesson> lessons = lessonRepository.findByCourseId(course.getId());
        int totalLessonCount = lessons.size();
        
        double avgCompletionRate = 0;
        if (enrolledCount > 0 && totalLessonCount > 0) {
            long totalCompletedLessons = enrollments.stream()
                    .mapToLong(e -> e.getCompletedLessonIds().size())
                    .sum();
            avgCompletionRate = (double) totalCompletedLessons / (enrolledCount * totalLessonCount) * 100;
        }

        return new CourseStat(course.getId(), course.getTitle(), enrolledCount, Math.round(avgCompletionRate * 10) / 10.0);
    }

    private User getCurrentUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));
    }

    public record CourseStat(Long courseId, String title, int enrolledCount, double completionRate) {}
}
