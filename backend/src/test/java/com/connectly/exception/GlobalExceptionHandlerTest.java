package com.connectly.exception;

import com.connectly.dto.response.ErrorResponse;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Path;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;

import java.lang.reflect.Method;
import java.util.Map;
import java.util.Set;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class GlobalExceptionHandlerTest {

    private GlobalExceptionHandler exceptionHandler;

    private MockHttpServletRequest request;

    @BeforeEach
    void setUp() {

        exceptionHandler = new GlobalExceptionHandler();

        request = new MockHttpServletRequest();
        request.setRequestURI("/api/users/register");
    }

    @Test
    void handleDuplicateEmail_shouldReturnConflict() {

        DuplicateEmailException exception =
                new DuplicateEmailException("Email already exists");

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleDuplicateEmail(exception, request);

        assertErrorResponse(
                response,
                HttpStatus.CONFLICT,
                "DUPLICATE_EMAIL",
                "Email already exists"
        );

        assertEquals(
                Map.of(),
                response.getBody().getValidationErrors()
        );
    }

    @Test
    void handleDuplicateUsername_shouldReturnConflict() {

        DuplicateUsernameException exception =
                new DuplicateUsernameException("Username already exists");

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleDuplicateUsername(exception, request);

        assertErrorResponse(
                response,
                HttpStatus.CONFLICT,
                "DUPLICATE_USERNAME",
                "Username already exists"
        );

        assertEquals(
                Map.of(),
                response.getBody().getValidationErrors()
        );
    }

    @Test
    void handleUserNotFound_shouldReturnNotFound() {

        UserNotFoundException exception =
                new UserNotFoundException("User not found");

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleUserNotFound(exception, request);

        assertErrorResponse(
                response,
                HttpStatus.NOT_FOUND,
                "USER_NOT_FOUND",
                "User not found"
        );
    }

    @Test
    void handlePostNotFound_shouldReturnNotFound() {

        PostNotFoundException exception =
                new PostNotFoundException("Post not found");

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handlePostNotFound(exception, request);

        assertErrorResponse(
                response,
                HttpStatus.NOT_FOUND,
                "POST_NOT_FOUND",
                "Post not found"
        );
    }

    @Test
    void handleValidationErrors_shouldReturnFieldErrors()
            throws NoSuchMethodException {

        BeanPropertyBindingResult bindingResult =
                new BeanPropertyBindingResult(new Object(), "request");

        bindingResult.addError(
                new FieldError(
                        "request",
                        "username",
                        "Username is required"
                )
        );

        bindingResult.addError(
                new FieldError(
                        "request",
                        "email",
                        "Email must be valid"
                )
        );

        Method method = getClass().getDeclaredMethod(
                "sampleMethod",
                String.class
        );

        MethodParameter methodParameter =
                new MethodParameter(method, 0);

        MethodArgumentNotValidException exception =
                new MethodArgumentNotValidException(
                        methodParameter,
                        bindingResult
                );

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleValidationErrors(
                        exception,
                        request
                );

        assertErrorResponse(
                response,
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR",
                "Request validation failed"
        );

        assertEquals(
                Map.of(
                        "username", "Username is required",
                        "email", "Email must be valid"
                ),
                response.getBody().getValidationErrors()
        );
    }

    @Test
    void handleValidationErrors_shouldUseDefaultMessageWhenNull()
            throws NoSuchMethodException {

        BeanPropertyBindingResult bindingResult =
                new BeanPropertyBindingResult(new Object(), "request");

        bindingResult.addError(
                new FieldError(
                        "request",
                        "username",
                        null
                )
        );

        Method method = getClass().getDeclaredMethod(
                "sampleMethod",
                String.class
        );

        MethodArgumentNotValidException exception =
                new MethodArgumentNotValidException(
                        new MethodParameter(method, 0),
                        bindingResult
                );

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleValidationErrors(
                        exception,
                        request
                );

        assertEquals(
                "Invalid value",
                response.getBody()
                        .getValidationErrors()
                        .get("username")
        );

        assertEquals(
                "VALIDATION_ERROR",
                response.getBody().getCode()
        );
    }

    @Test
    void handleValidationErrors_shouldCombineErrorsForDuplicateField()
            throws NoSuchMethodException {

        BeanPropertyBindingResult bindingResult =
                new BeanPropertyBindingResult(new Object(), "request");

        bindingResult.addError(
                new FieldError(
                        "request",
                        "username",
                        "First error"
                )
        );

        bindingResult.addError(
                new FieldError(
                        "request",
                        "username",
                        "Second error"
                )
        );

        Method method = getClass().getDeclaredMethod(
                "sampleMethod",
                String.class
        );

        MethodArgumentNotValidException exception =
                new MethodArgumentNotValidException(
                        new MethodParameter(method, 0),
                        bindingResult
                );

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleValidationErrors(
                        exception,
                        request
                );

        assertEquals(
                "First error; Second error",
                response.getBody()
                        .getValidationErrors()
                        .get("username")
        );

        assertEquals(
                1,
                response.getBody().getValidationErrors().size()
        );

        assertEquals(
                "VALIDATION_ERROR",
                response.getBody().getCode()
        );
    }

    @Test
    void handleConstraintViolation_shouldReturnBadRequest() {

        ConstraintViolationException exception =
                new ConstraintViolationException(
                        "Invalid request parameter",
                        Set.of()
                );

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleConstraintViolation(
                        exception,
                        request
                );

        assertErrorResponse(
                response,
                HttpStatus.BAD_REQUEST,
                "CONSTRAINT_VIOLATION",
                "Request validation failed"
        );

        assertEquals(
                Map.of(),
                response.getBody().getValidationErrors()
        );
    }

    @Test
    void handleMalformedRequest_shouldReturnBadRequest() {

        HttpMessageNotReadableException exception =
                new HttpMessageNotReadableException(
                        "Malformed JSON",
                        (org.springframework.http.HttpInputMessage) null
                );

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleMalformedRequest(
                        exception,
                        request
                );

        assertErrorResponse(
                response,
                HttpStatus.BAD_REQUEST,
                "MALFORMED_REQUEST",
                "Request body is missing or contains invalid JSON"
        );
    }

    @Test
    void handleAccessDenied_shouldReturnForbidden() {

        AccessDeniedException exception =
                new AccessDeniedException("Access denied");

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleAccessDenied(
                        exception,
                        request
                );

        assertErrorResponse(
                response,
                HttpStatus.FORBIDDEN,
                "FORBIDDEN",
                "You do not have permission to access this resource"
        );
    }

    @Test
    void handleAuthenticationException_shouldReturnUnauthorized() {

        BadCredentialsException exception =
                new BadCredentialsException("Invalid credentials");

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleAuthenticationException(
                        exception,
                        request
                );

        assertErrorResponse(
                response,
                HttpStatus.UNAUTHORIZED,
                "UNAUTHORIZED",
                "Invalid email or password"
        );
    }

    @Test
    void handleIllegalArgument_shouldReturnBadRequest() {

        IllegalArgumentException exception =
                new IllegalArgumentException("Invalid argument");

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleIllegalArgument(
                        exception,
                        request
                );

        assertErrorResponse(
                response,
                HttpStatus.BAD_REQUEST,
                "INVALID_ARGUMENT",
                "Invalid argument"
        );
    }

    @Test
    void handleUnexpectedException_shouldReturnInternalServerError() {

        Exception exception =
                new IllegalStateException("Unexpected internal error");

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleUnexpectedException(
                        exception,
                        request
                );

        assertErrorResponse(
                response,
                HttpStatus.INTERNAL_SERVER_ERROR,
                "INTERNAL_SERVER_ERROR",
                "An unexpected error occurred"
        );
    }

    private void assertErrorResponse(
            ResponseEntity<ErrorResponse> response,
            HttpStatus expectedStatus,
            String expectedCode,
            String expectedMessage
    ) {

        assertEquals(expectedStatus, response.getStatusCode());

        ErrorResponse body = response.getBody();

        assertNotNull(body);
        assertNotNull(body.getTimestamp());

        assertEquals(expectedStatus.value(), body.getStatus());
        assertEquals(expectedStatus.getReasonPhrase(), body.getError());
        assertEquals(expectedCode, body.getCode());
        assertEquals(expectedMessage, body.getMessage());
        assertEquals("/api/users/register", body.getPath());
    }

    private void sampleMethod(String value) {
        // Used to construct MethodParameter for validation tests.
    }

    @Test
    void handleValidationErrors_shouldReturnEmptyMapWhenNoFieldErrors()
            throws NoSuchMethodException {

        BeanPropertyBindingResult bindingResult =
                new BeanPropertyBindingResult(new Object(), "request");

        Method method = getClass().getDeclaredMethod(
                "sampleMethod",
                String.class
        );

        MethodArgumentNotValidException exception =
                new MethodArgumentNotValidException(
                        new MethodParameter(method, 0),
                        bindingResult
                );

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleValidationErrors(
                        exception,
                        request
                );

        assertErrorResponse(
                response,
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR",
                "Request validation failed"
        );

        assertEquals(
                Map.of(),
                response.getBody().getValidationErrors()
        );
    }

    @Test
    void handleConstraintViolation_shouldReturnViolationDetails() {

        @SuppressWarnings("unchecked")
        ConstraintViolation<Object> violation =
                mock(ConstraintViolation.class);

        Path propertyPath = mock(Path.class);

        when(propertyPath.toString()).thenReturn("createUser.email");
        when(violation.getPropertyPath()).thenReturn(propertyPath);
        when(violation.getMessage()).thenReturn("Email must be valid");

        ConstraintViolationException exception =
                new ConstraintViolationException(
                        "Validation failed",
                        Set.of(violation)
                );

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleConstraintViolation(
                        exception,
                        request
                );

        assertErrorResponse(
                response,
                HttpStatus.BAD_REQUEST,
                "CONSTRAINT_VIOLATION",
                "Request validation failed"
        );

        assertEquals(
                Map.of("createUser.email", "Email must be valid"),
                response.getBody().getValidationErrors()
        );
    }

    @Test
    void handleConstraintViolation_shouldCombineMessagesForSameProperty() {

        @SuppressWarnings("unchecked")
        ConstraintViolation<Object> firstViolation =
                mock(ConstraintViolation.class);

        @SuppressWarnings("unchecked")
        ConstraintViolation<Object> secondViolation =
                mock(ConstraintViolation.class);

        Path propertyPath = mock(Path.class);

        when(propertyPath.toString())
                .thenReturn("createUser.email");

        when(firstViolation.getPropertyPath())
                .thenReturn(propertyPath);

        when(firstViolation.getMessage())
                .thenReturn("Email is required");

        when(secondViolation.getPropertyPath())
                .thenReturn(propertyPath);

        when(secondViolation.getMessage())
                .thenReturn("Email must be valid");

        ConstraintViolationException exception =
                new ConstraintViolationException(
                        "Validation failed",
                        Set.of(firstViolation, secondViolation)
                );

        ResponseEntity<ErrorResponse> response =
                exceptionHandler.handleConstraintViolation(
                        exception,
                        request
                );

        assertErrorResponse(
                response,
                HttpStatus.BAD_REQUEST,
                "CONSTRAINT_VIOLATION",
                "Request validation failed"
        );

        String actualMessages = response.getBody()
                .getValidationErrors()
                .get("createUser.email");

        assertNotNull(actualMessages);

        assertEquals(
                Set.of(
                        "Email is required",
                        "Email must be valid"
                ),
                Set.of(actualMessages.split("; "))
        );

        assertEquals(
                1,
                response.getBody()
                        .getValidationErrors()
                        .size()
        );
    }
}
