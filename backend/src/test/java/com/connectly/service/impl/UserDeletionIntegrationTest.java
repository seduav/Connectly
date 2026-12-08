package com.connectly.service.impl;

import com.connectly.entity.Comment;
import com.connectly.entity.Post;
import com.connectly.entity.PostLike;
import com.connectly.entity.User;
import com.connectly.enums.Role;
import com.connectly.repository.CommentRepository;
import com.connectly.repository.PostLikeRepository;
import com.connectly.repository.PostRepository;
import com.connectly.repository.UserRepository;
import com.connectly.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class UserDeletionIntegrationTest {

    @Autowired
    private UserService userService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PostRepository postRepository;

    @Autowired
    private CommentRepository commentRepository;

    @Autowired
    private PostLikeRepository postLikeRepository;

    private User createUser(String username, String email) {

        User user = new User();

        user.setUsername(username);
        user.setEmail(email);
        user.setPassword("encoded-password");
        user.setRole(Role.OPERATOR);
        user.setEnabled(true);

        return userRepository.saveAndFlush(user);
    }

    private Post createPost(User author) {

        Post post = new Post();

        post.setContent("Integration test post");
        post.setAuthor(author);

        return postRepository.saveAndFlush(post);
    }

    @Test
    void deleteUser_shouldDeleteUserWithoutDependencies() {

        User user = createUser(
                "deleteuser",
                "delete@example.com"
        );

        Long userId = user.getId();

        assertTrue(userRepository.existsById(userId));

        userService.deleteUser(userId);

        userRepository.flush();

        assertFalse(userRepository.existsById(userId));
    }

    @Test
    void deleteUser_shouldRejectUserWithPosts() {

        User user = createUser(
                "postuser",
                "post@example.com"
        );

        Post post = createPost(user);

        Long userId = user.getId();

        assertThrows(
                IllegalStateException.class,
                () -> userService.deleteUser(userId)
        );

        assertTrue(userRepository.existsById(userId));
        assertTrue(postRepository.existsById(post.getId()));
        assertTrue(postRepository.existsByAuthorId(userId));
    }

    @Test
    void deleteUser_shouldRejectUserWithComments() {

        User user = createUser(
                "commentuser",
                "comment@example.com"
        );

        User postAuthor = createUser(
                "postauthor",
                "postauthor@example.com"
        );

        Post post = createPost(postAuthor);

        Comment comment = new Comment();

        comment.setContent("Integration test comment");
        comment.setAuthor(user);
        comment.setPost(post);

        commentRepository.saveAndFlush(comment);

        Long userId = user.getId();

        assertThrows(
                IllegalStateException.class,
                () -> userService.deleteUser(userId)
        );

        assertTrue(userRepository.existsById(userId));
        assertTrue(
                commentRepository.existsByAuthorId(userId)
        );
    }

    @Test
    void deleteUser_shouldRejectUserWithLikes() {

        User user = createUser(
                "likeuser",
                "like@example.com"
        );

        User postAuthor = createUser(
                "likepostauthor",
                "likepostauthor@example.com"
        );

        Post post = createPost(postAuthor);

        PostLike like = new PostLike();

        like.setUser(user);
        like.setPost(post);

        postLikeRepository.saveAndFlush(like);

        Long userId = user.getId();

        assertThrows(
                IllegalStateException.class,
                () -> userService.deleteUser(userId)
        );

        assertTrue(userRepository.existsById(userId));
        assertTrue(postLikeRepository.existsByUserId(userId));
    }
}
