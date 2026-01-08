package com.lms.api.controller;

import com.lms.api.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @PostMapping("/{courseId}")
    public Map<String, String> chat(@PathVariable Long courseId, @RequestBody Map<String, String> request) {
        String message = request.get("message");
        String response = chatService.chat(courseId, message);
        return Map.of("reply", response);
    }

    /**
     * 테스트용: 수동 인덱싱 트리거
     */
    @PostMapping("/{courseId}/index")
    public String index(@PathVariable Long courseId) {
        chatService.indexCourseContent(courseId);
        return "Indexing complete for course " + courseId;
    }
}
