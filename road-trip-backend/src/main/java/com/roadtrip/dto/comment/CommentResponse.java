package com.roadtrip.dto.comment;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
@AllArgsConstructor
public class CommentResponse {
    private Long id;
    private Long userId;
    private String content;
    private String userName;
    private LocalDateTime createdAt;
}
