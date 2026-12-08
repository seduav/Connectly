package com.connectly.controller;

import com.connectly.entity.Post;
import com.connectly.entity.User;
import com.connectly.enums.Role;
import com.connectly.repository.PostRepository;
import com.connectly.repository.UserRepository;
import com.connectly.util.TestJsonLoader;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PostControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PostRepository postRepository;

    private User author;
    private User anotherUser;

    private static final String AUTHOR_EMAIL =
            "postauthor@example.com";

    private static final String ANOTHER_USER_EMAIL =
            "anotheruser@example.com";

    private static final String CREATE_POST_REQUEST =
            "testdata/posts/create-post.json";

    private static final String UPDATE_POST_REQUEST =
            "testdata/posts/update-post.json";

    @BeforeEach
    void setUp() {

        postRepository.deleteAll();
        userRepository.deleteAll();

        author = createUser(
                "postauthor",
                AUTHOR_EMAIL,
                Role.OPERATOR
        );

        anotherUser = createUser(
                "anotheruser",
                ANOTHER_USER_EMAIL,
                Role.OPERATOR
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

        Post post = new Post();

        post.setContent(content);
        post.setAuthor(postAuthor);

        return postRepository.save(post);
    }

    private org.springframework.test.web.servlet.request
            .RequestPostProcessor authenticatedAs(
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

    private org.springframework.test.web.servlet.request
            .RequestPostProcessor authenticatedAs(String email) {

        return authenticatedAs(email, Role.OPERATOR);
    }

    private String createContentRequest(String content) {

        return """
                {
                    "content": "%s"
                }
                """.formatted(content);
    }

    // CREATE POST

    @Test
    void createPost_shouldReturnCreated() throws Exception {

        String request = TestJsonLoader.load(
                CREATE_POST_REQUEST
        );

        mockMvc.perform(post("/api/posts")
                        .with(authenticatedAs(AUTHOR_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.content")
                        .value("My first Connectly post"))
                .andExpect(jsonPath("$.authorId")
                        .value(author.getId()))
                .andExpect(jsonPath("$.authorUsername")
                        .value("postauthor"))
                .andExpect(jsonPath("$.createdAt").exists())
                .andExpect(jsonPath("$.updatedAt").exists());
    }

    @Test
    void createPost_shouldTrimContent() throws Exception {

        String request = createContentRequest(
                "  Trimmed post content  "
        );

        mockMvc.perform(post("/api/posts")
                        .with(authenticatedAs(AUTHOR_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content")
                        .value("Trimmed post content"));
    }

    @Test
    void createPost_shouldReturnBadRequestWhenContentIsBlank()
            throws Exception {

        String request = createContentRequest("   ");

        mockMvc.perform(post("/api/posts")
                        .with(authenticatedAs(AUTHOR_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createPost_shouldReturnBadRequestWhenContentIsNull()
            throws Exception {

        String request = """
                {
                    "content": null
                }
                """;

        mockMvc.perform(post("/api/posts")
                        .with(authenticatedAs(AUTHOR_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createPost_shouldReturnBadRequestWhenContentExceedsMaximumLength()
            throws Exception {

        String content = "a".repeat(5001);

        mockMvc.perform(post("/api/posts")
                        .with(authenticatedAs(AUTHOR_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createContentRequest(content)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createPost_shouldAcceptContentAtMaximumLength()
            throws Exception {

        String content = "a".repeat(5000);

        mockMvc.perform(post("/api/posts")
                        .with(authenticatedAs(AUTHOR_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createContentRequest(content)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content").value(content));
    }

    @Test
    void createPost_shouldRejectUnauthenticatedRequest()
            throws Exception {

        String request = TestJsonLoader.load(
                CREATE_POST_REQUEST
        );

        mockMvc.perform(post("/api/posts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createPost_shouldRejectReaderRole()
            throws Exception {

        String request = TestJsonLoader.load(
                CREATE_POST_REQUEST
        );

        mockMvc.perform(post("/api/posts")
                        .with(authenticatedAs(
                                AUTHOR_EMAIL,
                                Role.READER
                        ))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isForbidden());
    }

    // GET POST BY ID

    @Test
    void getPostById_shouldReturnPost() throws Exception {

        Post post = createPost(
                author,
                "Post to retrieve"
        );

        mockMvc.perform(get("/api/posts/{postId}", post.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id")
                        .value(post.getId()))
                .andExpect(jsonPath("$.content")
                        .value("Post to retrieve"))
                .andExpect(jsonPath("$.authorUsername")
                        .value("postauthor"));
    }

    @Test
    void getPostById_shouldAllowUnauthenticatedRequest()
            throws Exception {

        Post post = createPost(
                author,
                "Public post"
        );

        mockMvc.perform(get("/api/posts/{postId}", post.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content")
                        .value("Public post"));
    }

    @Test
    void getPostById_shouldReturnNotFoundWhenPostDoesNotExist()
            throws Exception {

        mockMvc.perform(get("/api/posts/{postId}", 999999L))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    // GET ALL POSTS

    @Test
    void getAllPosts_shouldReturnPosts() throws Exception {

        createPost(author, "First post");
        createPost(anotherUser, "Second post");

        mockMvc.perform(get("/api/posts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void getAllPosts_shouldReturnEmptyListWhenNoPostsExist()
            throws Exception {

        mockMvc.perform(get("/api/posts"))
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));
    }

    // GET POSTS BY USER

    @Test
    void getPostsByUser_shouldReturnUserPosts() throws Exception {

        createPost(author, "Author first post");
        createPost(author, "Author second post");
        createPost(anotherUser, "Another user's post");

        mockMvc.perform(
                        get("/api/posts/user/{userId}", author.getId())
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void getPostsByUser_shouldAllowUnauthenticatedRequest()
            throws Exception {

        createPost(author, "Public user post");

        mockMvc.perform(
                        get("/api/posts/user/{userId}", author.getId())
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void getPostsByUser_shouldReturnEmptyListWhenUserHasNoPosts()
            throws Exception {

        mockMvc.perform(
                        get("/api/posts/user/{userId}", author.getId())
                )
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));
    }

    // UPDATE POST

    @Test
    void updatePost_shouldReturnUpdatedPost() throws Exception {

        Post post = createPost(
                author,
                "Original content"
        );

        String request = TestJsonLoader.load(
                UPDATE_POST_REQUEST
        );

        mockMvc.perform(put("/api/posts/{postId}", post.getId())
                        .with(authenticatedAs(AUTHOR_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id")
                        .value(post.getId()))
                .andExpect(jsonPath("$.content")
                        .value("Updated content"));
    }

    @Test
    void updatePost_shouldTrimContent() throws Exception {

        Post post = createPost(
                author,
                "Original content"
        );

        String request = createContentRequest(
                "  Updated trimmed content  "
        );

        mockMvc.perform(put("/api/posts/{postId}", post.getId())
                        .with(authenticatedAs(AUTHOR_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content")
                        .value("Updated trimmed content"));
    }

    @Test
    void updatePost_shouldReturnBadRequestWhenContentIsBlank()
            throws Exception {

        Post post = createPost(author, "Original content");

        mockMvc.perform(put("/api/posts/{postId}", post.getId())
                        .with(authenticatedAs(AUTHOR_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createContentRequest("   ")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void updatePost_shouldReturnBadRequestWhenContentExceedsMaximumLength()
            throws Exception {

        Post post = createPost(author, "Original content");

        String content = "a".repeat(5001);

        mockMvc.perform(put("/api/posts/{postId}", post.getId())
                        .with(authenticatedAs(AUTHOR_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createContentRequest(content)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void updatePost_shouldAcceptContentAtMaximumLength()
            throws Exception {

        Post post = createPost(author, "Original content");

        String content = "a".repeat(5000);

        mockMvc.perform(put("/api/posts/{postId}", post.getId())
                        .with(authenticatedAs(AUTHOR_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createContentRequest(content)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value(content));
    }

    @Test
    void updatePost_shouldRejectUnauthenticatedRequest()
            throws Exception {

        Post post = createPost(author, "Original content");

        String request = TestJsonLoader.load(
                UPDATE_POST_REQUEST
        );

        mockMvc.perform(put("/api/posts/{postId}", post.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void updatePost_shouldRejectReaderRole()
            throws Exception {

        Post post = createPost(author, "Original content");

        mockMvc.perform(put("/api/posts/{postId}", post.getId())
                        .with(authenticatedAs(
                                AUTHOR_EMAIL,
                                Role.READER
                        ))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(TestJsonLoader.load(
                                UPDATE_POST_REQUEST
                        )))
                .andExpect(status().isForbidden());
    }

    @Test
    void updatePost_shouldReturnNotFoundWhenUserDoesNotOwnPost()
            throws Exception {

        Post post = createPost(
                anotherUser,
                "Another user's post"
        );

        String request = TestJsonLoader.load(
                UPDATE_POST_REQUEST
        );

        mockMvc.perform(put("/api/posts/{postId}", post.getId())
                        .with(authenticatedAs(AUTHOR_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void updatePost_shouldNotAllowAdminToModifyAnotherUsersPost()
            throws Exception {

        Post post = createPost(
                anotherUser,
                "Another user's post"
        );

        mockMvc.perform(put("/api/posts/{postId}", post.getId())
                        .with(authenticatedAs(
                                AUTHOR_EMAIL,
                                Role.ADMIN
                        ))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(TestJsonLoader.load(
                                UPDATE_POST_REQUEST
                        )))
                .andExpect(status().isNotFound());
    }

    // DELETE POST

    @Test
    void deletePost_shouldReturnNoContent() throws Exception {

        Post post = createPost(
                author,
                "Post to delete"
        );

        mockMvc.perform(delete("/api/posts/{postId}", post.getId())
                        .with(authenticatedAs(AUTHOR_EMAIL)))
                .andExpect(status().isNoContent());

        assertFalse(
                postRepository.existsById(post.getId())
        );
    }

    @Test
    void deletePost_shouldRejectUnauthenticatedRequest()
            throws Exception {

        Post post = createPost(author, "Post to delete");

        mockMvc.perform(delete("/api/posts/{postId}", post.getId()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deletePost_shouldRejectReaderRole()
            throws Exception {

        Post post = createPost(author, "Post to delete");

        mockMvc.perform(delete("/api/posts/{postId}", post.getId())
                        .with(authenticatedAs(
                                AUTHOR_EMAIL,
                                Role.READER
                        )))
                .andExpect(status().isForbidden());
    }

    @Test
    void deletePost_shouldReturnNotFoundWhenUserDoesNotOwnPost()
            throws Exception {

        Post post = createPost(
                anotherUser,
                "Another user's post"
        );

        mockMvc.perform(delete("/api/posts/{postId}", post.getId())
                        .with(authenticatedAs(AUTHOR_EMAIL)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void deletePost_shouldNotAllowAdminToDeleteAnotherUsersPost()
            throws Exception {

        Post post = createPost(
                anotherUser,
                "Another user's post"
        );

        mockMvc.perform(delete("/api/posts/{postId}", post.getId())
                        .with(authenticatedAs(
                                AUTHOR_EMAIL,
                                Role.ADMIN
                        )))
                .andExpect(status().isNotFound());
    }
}
