package com.connectly.controller;

import com.connectly.entity.Comment;
import com.connectly.entity.Post;
import com.connectly.entity.User;
import com.connectly.enums.Role;
import com.connectly.repository.CommentRepository;
import com.connectly.repository.PostRepository;
import com.connectly.repository.UserRepository;
import com.connectly.util.TestJsonLoader;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@ActiveProfiles("test")
class CommentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PostRepository postRepository;

    @Autowired
    private CommentRepository commentRepository;

    private User author;
    private User anotherUser;
    private User thirdUser;

    private Post post;

    private String authorEmail;
    private String anotherUserEmail;
    private String thirdUserEmail;

    @BeforeEach
    void setUp() {

        String uniqueId = UUID.randomUUID()
                .toString()
                .substring(0, 8);

        authorEmail = "commentauthor_" + uniqueId + "@example.com";
        anotherUserEmail = "anothercommentuser_" + uniqueId + "@example.com";
        thirdUserEmail = "thirdcommentuser_" + uniqueId + "@example.com";

        author = createUser(
                "commentauthor_" + uniqueId,
                authorEmail,
                Role.OPERATOR
        );

        anotherUser = createUser(
                "anothercommentuser_" + uniqueId,
                anotherUserEmail,
                Role.OPERATOR
        );

        thirdUser = createUser(
                "thirdcommentuser_" + uniqueId,
                thirdUserEmail,
                Role.OPERATOR
        );

        post = createPost(
                author,
                "Post for comment testing"
        );
    }

    private User createUser(
            String username,
            String email,
            Role role
    ) {

        User user = new User();

        user.setUsername(username);
        user.setEmail(email);
        user.setPassword("encodedPassword");
        user.setRole(role);
        user.setEnabled(true);

        return userRepository.save(user);
    }

    private Post createPost(User postAuthor, String content) {

        Post newPost = new Post();

        newPost.setContent(content);
        newPost.setAuthor(postAuthor);

        return postRepository.save(newPost);
    }

    private Comment createComment(
            User commentAuthor,
            Post targetPost,
            String content
    ) {

        Comment comment = new Comment();

        comment.setContent(content);
        comment.setAuthor(commentAuthor);
        comment.setPost(targetPost);

        return commentRepository.save(comment);
    }

    private RequestPostProcessor authenticatedAs(
            String email,
            Role role
    ) {

        return jwt()
                .jwt(jwt -> jwt.subject(email))
                .authorities(
                        new SimpleGrantedAuthority(
                                "ROLE_" + role.name()
                        )
                );
    }

    private RequestPostProcessor operator() {

        return authenticatedAs(authorEmail, Role.OPERATOR);
    }

    private RequestPostProcessor reader() {

        return authenticatedAs(authorEmail, Role.READER);
    }

    private RequestPostProcessor anotherOperator() {

        return authenticatedAs(anotherUserEmail, Role.OPERATOR);
    }

    // ==============================
    // CREATE COMMENT TESTS
    // ==============================

    @Test
    void createComment_shouldReturnCreated() throws Exception {

        String request = TestJsonLoader.load(
                "testdata/comments/create-comment.json"
        );

        mockMvc.perform(
                        post("/api/posts/{postId}/comments", post.getId())
                                .with(operator())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.content")
                        .value("My first comment"))
                .andExpect(jsonPath("$.authorId")
                        .value(author.getId()))
                .andExpect(jsonPath("$.authorUsername")
                        .value(author.getUsername()))
                .andExpect(jsonPath("$.postId")
                        .value(post.getId()))
                .andExpect(jsonPath("$.createdAt").exists())
                .andExpect(jsonPath("$.updatedAt").exists());
    }

    @Test
    void createComment_shouldReturnBadRequestWhenContentIsBlank()
            throws Exception {

        String request = """
                {
                    "content": "   "
                }
                """;

        mockMvc.perform(
                        post("/api/posts/{postId}/comments", post.getId())
                                .with(operator())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isBadRequest());
    }

    @Test
    void createComment_shouldReturnBadRequestWhenContentExceedsLimit()
            throws Exception {

        String content = "a".repeat(2001);

        String request = """
                {
                    "content": "%s"
                }
                """.formatted(content);

        mockMvc.perform(
                        post("/api/posts/{postId}/comments", post.getId())
                                .with(operator())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isBadRequest());
    }

    @Test
    void createComment_shouldAcceptContentAtMaximumLength()
            throws Exception {

        String content = "a".repeat(2000);

        String request = """
                {
                    "content": "%s"
                }
                """.formatted(content);

        mockMvc.perform(
                        post("/api/posts/{postId}/comments", post.getId())
                                .with(operator())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content").value(content));
    }

    @Test
    void createComment_shouldRejectUnauthenticatedRequest()
            throws Exception {

        String request = TestJsonLoader.load(
                "testdata/comments/create-comment.json"
        );

        mockMvc.perform(
                        post("/api/posts/{postId}/comments", post.getId())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createComment_shouldRejectReaderRole()
            throws Exception {

        String request = TestJsonLoader.load(
                "testdata/comments/create-comment.json"
        );

        mockMvc.perform(
                        post("/api/posts/{postId}/comments", post.getId())
                                .with(reader())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isForbidden());
    }

    @Test
    void createComment_shouldReturnNotFoundWhenPostDoesNotExist()
            throws Exception {

        String request = TestJsonLoader.load(
                "testdata/comments/create-comment.json"
        );

        mockMvc.perform(
                        post("/api/posts/{postId}/comments", 999999L)
                                .with(operator())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isNotFound());
    }

    // ==============================
    // RETRIEVE COMMENTS TESTS
    // ==============================

    @Test
    void getCommentsByPost_shouldReturnComments() throws Exception {

        createComment(author, post, "First comment");
        createComment(anotherUser, post, "Second comment");

        mockMvc.perform(
                        get("/api/posts/{postId}/comments", post.getId())
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void getCommentsByPost_shouldReturnEmptyList() throws Exception {

        mockMvc.perform(
                        get("/api/posts/{postId}/comments", post.getId())
                )
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));
    }

    @Test
    void getCommentsByPost_shouldAllowUnauthenticatedRequest()
            throws Exception {

        createComment(author, post, "Public comment");

        mockMvc.perform(
                        get("/api/posts/{postId}/comments", post.getId())
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].content")
                        .value("Public comment"));
    }

    @Test
    void getCommentsByPost_shouldReturnNotFoundWhenPostDoesNotExist()
            throws Exception {

        mockMvc.perform(
                        get("/api/posts/{postId}/comments", 999999L)
                )
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    // ==============================
    // RETRIEVE INDIVIDUAL COMMENT
    // ==============================

    @Test
    void getCommentById_shouldReturnComment() throws Exception {

        Comment comment = createComment(
                author,
                post,
                "Comment to retrieve"
        );

        mockMvc.perform(
                        get(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id")
                        .value(comment.getId()))
                .andExpect(jsonPath("$.content")
                        .value("Comment to retrieve"))
                .andExpect(jsonPath("$.postId")
                        .value(post.getId()));
    }

    @Test
    void getCommentById_shouldAllowUnauthenticatedRequest()
            throws Exception {

        Comment comment = createComment(
                author,
                post,
                "Public individual comment"
        );

        mockMvc.perform(
                        get(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content")
                        .value("Public individual comment"));
    }

    @Test
    void getCommentById_shouldReturnNotFoundWhenCommentDoesNotExist()
            throws Exception {

        mockMvc.perform(
                        get(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                999999L
                        )
                )
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void getCommentById_shouldReturnNotFoundWhenCommentBelongsToAnotherPost()
            throws Exception {

        Post anotherPost = createPost(
                anotherUser,
                "Another post"
        );

        Comment comment = createComment(
                author,
                anotherPost,
                "Comment on another post"
        );

        mockMvc.perform(
                        get(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                )
                .andExpect(status().isNotFound());
    }

    // ==============================
    // UPDATE COMMENT TESTS
    // ==============================

    @Test
    void updateComment_shouldReturnUpdatedComment() throws Exception {

        Comment comment = createComment(
                author,
                post,
                "Original comment"
        );

        String request = TestJsonLoader.load(
                "testdata/comments/update-comment.json"
        );

        mockMvc.perform(
                        put(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .with(operator())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id")
                        .value(comment.getId()))
                .andExpect(jsonPath("$.content")
                        .value("Updated comment"));
    }

    @Test
    void updateComment_shouldReturnBadRequestWhenContentIsBlank()
            throws Exception {

        Comment comment = createComment(
                author,
                post,
                "Original comment"
        );

        String request = """
                {
                    "content": "   "
                }
                """;

        mockMvc.perform(
                        put(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .with(operator())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isBadRequest());
    }

    @Test
    void updateComment_shouldReturnBadRequestWhenContentExceedsLimit()
            throws Exception {

        Comment comment = createComment(
                author,
                post,
                "Original comment"
        );

        String content = "a".repeat(2001);

        String request = """
                {
                    "content": "%s"
                }
                """.formatted(content);

        mockMvc.perform(
                        put(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .with(operator())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isBadRequest());
    }

    @Test
    void updateComment_shouldAcceptContentAtMaximumLength()
            throws Exception {

        Comment comment = createComment(
                author,
                post,
                "Original comment"
        );

        String content = "a".repeat(2000);

        String request = """
                {
                    "content": "%s"
                }
                """.formatted(content);

        mockMvc.perform(
                        put(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .with(operator())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value(content));
    }

    @Test
    void updateComment_shouldReturnNotFoundWhenUserDoesNotOwnComment()
            throws Exception {

        Comment comment = createComment(
                anotherUser,
                post,
                "Another user's comment"
        );

        String request = TestJsonLoader.load(
                "testdata/comments/update-comment.json"
        );

        mockMvc.perform(
                        put(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .with(operator())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isNotFound());
    }

    @Test
    void updateComment_shouldReturnNotFoundWhenCommentBelongsToAnotherPost()
            throws Exception {

        Post anotherPost = createPost(
                anotherUser,
                "Another post"
        );

        Comment comment = createComment(
                author,
                anotherPost,
                "Comment on another post"
        );

        String request = TestJsonLoader.load(
                "testdata/comments/update-comment.json"
        );

        mockMvc.perform(
                        put(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .with(operator())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isNotFound());
    }

    @Test
    void updateComment_shouldRejectUnauthenticatedRequest()
            throws Exception {

        Comment comment = createComment(
                author,
                post,
                "Original comment"
        );

        String request = TestJsonLoader.load(
                "testdata/comments/update-comment.json"
        );

        mockMvc.perform(
                        put(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isUnauthorized());
    }

    @Test
    void updateComment_shouldRejectReaderRole()
            throws Exception {

        Comment comment = createComment(
                author,
                post,
                "Original comment"
        );

        String request = TestJsonLoader.load(
                "testdata/comments/update-comment.json"
        );

        mockMvc.perform(
                        put(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .with(reader())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(request)
                )
                .andExpect(status().isForbidden());
    }

    // ==============================
    // DELETE COMMENT TESTS
    // ==============================

    @Test
    void deleteComment_shouldReturnNoContent() throws Exception {

        Comment comment = createComment(
                author,
                post,
                "Comment to delete"
        );

        mockMvc.perform(
                        delete(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .with(operator())
                )
                .andExpect(status().isNoContent());

        assertFalse(
                commentRepository.existsById(comment.getId())
        );
    }

    @Test
    void deleteComment_shouldAllowCommentAuthorToDeleteComment()
            throws Exception {

        Comment comment = createComment(
                anotherUser,
                post,
                "Another user's comment"
        );

        mockMvc.perform(
                        delete(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .with(anotherOperator())
                )
                .andExpect(status().isNoContent());

        assertFalse(
                commentRepository.existsById(comment.getId())
        );
    }

    @Test
    void deleteComment_shouldAllowPostOwnerToDeleteAnotherUsersComment()
            throws Exception {

        Comment comment = createComment(
                anotherUser,
                post,
                "Another user's comment"
        );

        mockMvc.perform(
                        delete(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .with(operator())
                )
                .andExpect(status().isNoContent());

        assertFalse(
                commentRepository.existsById(comment.getId())
        );
    }

    @Test
    void deleteComment_shouldReturnNotFoundWhenUserDoesNotOwnComment()
            throws Exception {

        Comment comment = createComment(
                anotherUser,
                post,
                "Another user's comment"
        );

        mockMvc.perform(
                        delete(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .with(authenticatedAs(
                                        thirdUserEmail,
                                        Role.OPERATOR
                                ))
                )
                .andExpect(status().isNotFound());

        assertTrue(
                commentRepository.existsById(comment.getId())
        );
    }

    @Test
    void deleteComment_shouldReturnNotFoundWhenCommentBelongsToAnotherPost()
            throws Exception {

        Post anotherPost = createPost(
                anotherUser,
                "Another post"
        );

        Comment comment = createComment(
                author,
                anotherPost,
                "Comment on another post"
        );

        mockMvc.perform(
                        delete(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .with(operator())
                )
                .andExpect(status().isNotFound());

        assertTrue(
                commentRepository.existsById(comment.getId())
        );
    }

    @Test
    void deleteComment_shouldRejectUnauthenticatedRequest()
            throws Exception {

        Comment comment = createComment(
                author,
                post,
                "Comment to delete"
        );

        mockMvc.perform(
                        delete(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                )
                .andExpect(status().isUnauthorized());

        assertTrue(
                commentRepository.existsById(comment.getId())
        );
    }

    @Test
    void deleteComment_shouldRejectReaderRole()
            throws Exception {

        Comment comment = createComment(
                author,
                post,
                "Comment to delete"
        );

        mockMvc.perform(
                        delete(
                                "/api/posts/{postId}/comments/{commentId}",
                                post.getId(),
                                comment.getId()
                        )
                                .with(reader())
                )
                .andExpect(status().isForbidden());

        assertTrue(
                commentRepository.existsById(comment.getId())
        );
    }
}