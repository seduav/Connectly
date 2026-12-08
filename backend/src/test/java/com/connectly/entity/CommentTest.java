package com.connectly.entity;

import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

class CommentTest {

    @Test
    void shouldInitializeTimestampsOnCreate() {
        Comment comment = new Comment();

        LocalDateTime before = LocalDateTime.now();

        comment.onCreate();

        LocalDateTime after = LocalDateTime.now();

        assertNotNull(comment.getCreatedAt());
        assertNotNull(comment.getUpdatedAt());

        assertEquals(comment.getCreatedAt(), comment.getUpdatedAt());

        assertFalse(comment.getCreatedAt().isBefore(before));
        assertFalse(comment.getCreatedAt().isAfter(after));
    }

    @Test
    void shouldUpdateUpdatedAtOnUpdate() {
        Comment comment = new Comment();

        comment.onCreate();

        LocalDateTime originalCreatedAt = comment.getCreatedAt();

        comment.onUpdate();

        assertEquals(originalCreatedAt, comment.getCreatedAt());
        assertNotNull(comment.getUpdatedAt());
    }

    @Test
    void shouldAllowSettingAuthor() {
        Comment comment = new Comment();
        User user = new User();

        comment.setAuthor(user);

        assertSame(user, comment.getAuthor());
    }

    @Test
    void shouldAllowSettingPost() {
        Comment comment = new Comment();
        Post post = new Post();

        comment.setPost(post);

        assertSame(post, comment.getPost());
    }

    @Test
    void shouldAllowNullAuthor() {
        Comment comment = new Comment();

        comment.setAuthor(null);

        assertNull(comment.getAuthor());
    }

    @Test
    void shouldAllowNullPost() {
        Comment comment = new Comment();

        comment.setPost(null);

        assertNull(comment.getPost());
    }

    @Test
    void shouldCreateCommentWithNullFieldsByDefault() {
        Comment comment = new Comment();

        assertNull(comment.getId());
        assertNull(comment.getContent());
        assertNull(comment.getCreatedAt());
        assertNull(comment.getUpdatedAt());
        assertNull(comment.getAuthor());
        assertNull(comment.getPost());
    }
}
