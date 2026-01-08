package com.lms.api.config;

import com.lms.api.entity.Course;
import com.lms.api.entity.Lesson;
import com.lms.api.repository.CourseRepository;
import com.lms.api.repository.LessonRepository;
import com.lms.api.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;

import java.util.Arrays;

@Configuration
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final com.lms.api.repository.UserRepository userRepository;
    private final org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;
    private final ChatService chatService;

    @Override
    public void run(String... args) {
        // 사용자 각각 존재 여부 확인 후 생성
        // Ensure default users exist and are approved
        setupUser("student", "ROLE_STUDENT");
        setupUser("instructor", "ROLE_INSTRUCTOR");
        setupUser("admin", "ROLE_ADMIN");

        if (courseRepository.count() > 0) return;

        com.lms.api.entity.User instructor = userRepository.findByUsername("instructor").orElse(null);

        Course course1 = Course.builder()
                .title("Spring Boot AI 초급")
                .description("Spring AI와 OpenAI를 활용하여 지능형 웹 서비스를 만드는 기초 과정입니다.")
                .thumbnailUrl("https://placehold.co/600x400/4f46e5/white?text=Spring+AI")
                .instructor(instructor)
                .build();
        courseRepository.save(course1);

        Lesson lesson1 = Lesson.builder()
                .title("Spring AI 설정 및 연동 기초")
                .content("이 수업에서는 Spring AI의 기본 설정 방법과 OpenAI API 연동 방식을 배웁니다. RAG 시스템을 위한 벡터 데이터베이스 개념도 다룹니다. OpenAI API Key는 환경 변수로 관리하는 것이 보안상 유리합니다.")
                .videoUrl("https://www.youtube.com/watch?v=aq60XvO9w_M")
                .course(course1)
                .build();
        
        Lesson lesson2 = Lesson.builder()
                .title("RAG 시스템의 이해와 구축")
                .content("RAG(Retrieval-Augmented Generation)는 외부 지식을 조회하여 LLM의 답변 품질을 높이는 기술입니다. pgvector를 이용한 문서 검색 방법을 학습하며, 코사인 유사도를 통해 가장 관련성 높은 문서를 찾아냅니다.")
                .videoUrl("https://www.youtube.com/watch?v=S3Xpqu5788Y")
                .course(course1)
                .build();

        lessonRepository.saveAll(Arrays.asList(lesson1, lesson2));

        // 초기 데이터 인덱싱 수행 (RAG용)
        try {
            chatService.indexCourseContent(course1.getId());
        } catch (Exception e) {
            System.err.println("Indexing failed: " + e.getMessage());
        }
    }

    private void setupUser(String username, String role) {
        userRepository.findByUsername(username).ifPresentOrElse(
            user -> {
                boolean changed = false;
                if (!user.isApproved()) {
                    user.setApproved(true);
                    changed = true;
                }
                if (user.getEmail() == null) {
                    user.setEmail(username + "@test.com");
                    changed = true;
                }
                if (changed) userRepository.save(user);
            },
            () -> {
                userRepository.save(com.lms.api.entity.User.builder()
                        .username(username)
                        .password(passwordEncoder.encode("1234"))
                        .email(username + "@test.com")
                        .role(role)
                        .approved(true)
                        .build());
            }
        );
    }
}
