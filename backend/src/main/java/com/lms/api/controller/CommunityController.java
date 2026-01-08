package com.lms.api.controller;

import com.lms.api.entity.Comment;
import com.lms.api.entity.Post;
import com.lms.api.entity.User;
import com.lms.api.repository.CommentRepository;
import com.lms.api.repository.PostRepository;
import com.lms.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/community")
@RequiredArgsConstructor
public class CommunityController {

    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final UserRepository userRepository;

    @GetMapping("/posts")
    public ResponseEntity<Page<PostListResponse>> getPosts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search) {
        
        PageRequest pageRequest = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Post> posts;
        if (search != null && !search.isEmpty()) {
            posts = postRepository.findByTitleContainingIgnoreCase(search, pageRequest);
        } else {
            posts = postRepository.findAll(pageRequest);
        }
        
        return ResponseEntity.ok(posts.map(PostListResponse::from));
    }

    @GetMapping("/posts/{id}")
    public ResponseEntity<PostDetailResponse> getPost(@PathVariable Long id) {
        Post post = postRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("게시글을 찾을 수 없습니다."));
        
        post.setViewCount(post.getViewCount() + 1);
        postRepository.save(post);
        
        return ResponseEntity.ok(PostDetailResponse.from(post));
    }

    @PostMapping("/posts")
    public ResponseEntity<PostDetailResponse> createPost(@RequestBody PostRequest request) {
        User user = getCurrentUser();
        Post post = Post.builder()
                .title(request.title())
                .content(request.content())
                .author(user)
                .build();
        
        Post saved = postRepository.save(post);
        return ResponseEntity.ok(PostDetailResponse.from(saved));
    }

    @PutMapping("/posts/{id}")
    public ResponseEntity<PostDetailResponse> updatePost(@PathVariable Long id, @RequestBody PostRequest request) {
        Post post = postRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("게시글을 찾을 수 없습니다."));
        
        User user = getCurrentUser();
        if (!user.getRole().equals("ROLE_ADMIN") && !post.getAuthor().getId().equals(user.getId())) {
            throw new RuntimeException("수정 권한이 없습니다.");
        }
        
        post.setTitle(request.title());
        post.setContent(request.content());
        Post updated = postRepository.save(post);
        
        return ResponseEntity.ok(PostDetailResponse.from(updated));
    }

    @DeleteMapping("/posts/{id}")
    public ResponseEntity<Void> deletePost(@PathVariable Long id) {
        Post post = postRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("게시글을 찾을 수 없습니다."));
        
        User user = getCurrentUser();
        if (!user.getRole().equals("ROLE_ADMIN") && !post.getAuthor().getId().equals(user.getId())) {
            throw new RuntimeException("삭제 권한이 없습니다.");
        }
        
        postRepository.delete(post);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/posts/{postId}/comments")
    public ResponseEntity<CommentResponse> createComment(@PathVariable Long postId, @RequestBody CommentRequest request) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("게시글을 찾을 수 없습니다."));
        
        User user = getCurrentUser();
        Comment comment = Comment.builder()
                .content(request.content())
                .author(user)
                .post(post)
                .build();
        
        Comment saved = commentRepository.save(comment);
        return ResponseEntity.ok(CommentResponse.from(saved));
    }

    @DeleteMapping("/comments/{id}")
    public ResponseEntity<Void> deleteComment(@PathVariable Long id) {
        Comment comment = commentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("댓글을 찾을 수 없습니다."));
        
        User user = getCurrentUser();
        if (!user.getRole().equals("ROLE_ADMIN") && !comment.getAuthor().getId().equals(user.getId())) {
            throw new RuntimeException("삭제 권한이 없습니다.");
        }
        
        commentRepository.delete(comment);
        return ResponseEntity.ok().build();
    }

    private User getCurrentUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));
    }

    // DTOs
    public record PostRequest(String title, String content) {}
    
    public record PostListResponse(Long id, String title, String authorName, int viewCount, int commentCount, String createdAt) {
        public static PostListResponse from(Post post) {
            return new PostListResponse(
                    post.getId(),
                    post.getTitle(),
                    post.getAuthor() != null ? post.getAuthor().getUsername() : "Unknown",
                    post.getViewCount(),
                    post.getComments().size(),
                    post.getCreatedAt().toString()
            );
        }
    }

    public record PostDetailResponse(Long id, String title, String content, String authorName, String authorUsername, int viewCount, String createdAt, List<CommentResponse> comments) {
        public static PostDetailResponse from(Post post) {
            return new PostDetailResponse(
                    post.getId(),
                    post.getTitle(),
                    post.getContent(),
                    post.getAuthor() != null ? post.getAuthor().getUsername() : "Unknown",
                    post.getAuthor() != null ? post.getAuthor().getUsername() : "Unknown",
                    post.getViewCount(),
                    post.getCreatedAt().toString(),
                    post.getComments().stream().map(CommentResponse::from).collect(Collectors.toList())
            );
        }
    }

    public record CommentRequest(String content) {}
    
    public record CommentResponse(Long id, String content, String authorName, String authorUsername, String createdAt) {
        public static CommentResponse from(Comment comment) {
            return new CommentResponse(
                    comment.getId(),
                    comment.getContent(),
                    comment.getAuthor() != null ? comment.getAuthor().getUsername() : "Unknown",
                    comment.getAuthor() != null ? comment.getAuthor().getUsername() : "Unknown",
                    comment.getCreatedAt().toString()
            );
        }
    }
}
