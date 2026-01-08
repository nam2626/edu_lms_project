package com.lms.api.config;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AIConfig {

    @Bean
    public ChatClient chatClient(ChatClient.Builder builder) {
        return builder
            .defaultSystem("당신은 온라인 교육 시스템의 학습 보조 AI입니다. " +
                           "제공된 강의 내용을 바탕으로 학생의 질문에 친절하고 정확하게 답변하세요. " +
                           "강의 내용과 관련 없는 질문에는 정중히 답변을 거절하세요.")
            .build();
    }
}
