package com.connectly.controller;

import com.connectly.dto.request.CommentCreateRequest;
import com.connectly.dto.request.CommentUpdateRequest;
import com.connectly.dto.response.CommentResponse;
import com.connectly.service.CommentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/posts/{postId}/comments")
@RequiredArgsConstructor
public class CommentController {

    private final CommentService commentService;

    // Authenticated users can create comments
    @PostMapping
    @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
    public ResponseEntity<CommentResponse> createComment(
            @PathVariable Long postId,
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CommentCreateRequest request
    ) {

        CommentResponse response = commentService.createComment(
                postId,
                jwt.getSubject(),
                request
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // Anyone can view comments
    @GetMapping
    public ResponseEntity<List<CommentResponse>> getCommentsByPost(
            @PathVariable Long postId
    ) {

        return ResponseEntity.ok(
                commentService.getCommentsByPost(postId)
        );
    }

    // Anyone can view an individual comment
    @GetMapping("/{commentId}")
    public ResponseEntity<CommentResponse> getCommentById(
            @PathVariable Long postId,
            @PathVariable Long commentId
    ) {

        return ResponseEntity.ok(
                commentService.getCommentByIdAndPost(
                        commentId,
                        postId
                )
        );
    }

    // Authenticated users can update their comments
    @PutMapping("/{commentId}")
    @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
    public ResponseEntity<CommentResponse> updateComment(
            @PathVariable Long postId,
            @PathVariable Long commentId,
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CommentUpdateRequest request
    ) {

        return ResponseEntity.ok(
                commentService.updateComment(
                        postId,
                        commentId,
                        jwt.getSubject(),
                        request
                )
        );
    }

    // Authenticated users can delete comments
    @DeleteMapping("/{commentId}")
    @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
    public ResponseEntity<Void> deleteComment(
            @PathVariable Long postId,
            @PathVariable Long commentId,
            @AuthenticationPrincipal Jwt jwt
    ) {

        commentService.deleteComment(
                postId,
                commentId,
                jwt.getSubject()
        );

        return ResponseEntity.noContent().build();
    }
}
