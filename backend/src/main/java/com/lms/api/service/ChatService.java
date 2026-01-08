package com.lms.api.service;

import com.lms.api.entity.Lesson;
import com.lms.api.repository.LessonRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.QuestionAnswerAdvisor;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class ChatService {

    private final ChatClient chatClient;
    private final VectorStore vectorStore;
    private final LessonRepository lessonRepository;

    /**
     * 강의의 모든 레슨 내용을 벡터 스토어에 저장 (인덱싱)
     */
    public void indexCourseContent(Long courseId) {
        List<Lesson> lessons = lessonRepository.findByCourseId(courseId);
        
        List<Document> documents = lessons.stream()
                .map(lesson -> {
                    // content와 script를 결합하여 더 풍부한 문맥 제공
                    String combinedContent = String.format("Title: %s\nSummary: %s\nFull Script: %s", 
                            lesson.getTitle(), lesson.getContent(), 
                            lesson.getScript() != null ? lesson.getScript() : "");
                    
                    return new Document(combinedContent, Map.of(
                            "courseId", courseId,
                            "lessonId", lesson.getId(),
                            "title", lesson.getTitle()
                    ));
                })
                .collect(Collectors.toList());

        vectorStore.add(documents);
        log.info("Indexed {} lessons with scripts for course {}", documents.size(), courseId);
    }

    /**
     * RAG 기반 채팅 답변 생성 (200자 제한)
     */
    public String chat(Long courseId, String message) {
        String systemPrompt = "당신은 친절한 LMS 학습 도우미입니다. 제공된 강의 스크립트 정보를 바탕으로 학생의 질문에 답변하세요. " +
                             "답변은 반드시 한국어로 작성하고, 공백 포함 200자 이내로 간결하면서도 핵심 내용을 포함해야 합니다.";

        return chatClient.prompt()
                .system(systemPrompt)
                .advisors(new QuestionAnswerAdvisor(vectorStore, SearchRequest.defaults()
                        .withFilterExpression("courseId == " + courseId)
                        .withTopK(3)))
                .user(message)
                .call()
                .content();
    }
}
