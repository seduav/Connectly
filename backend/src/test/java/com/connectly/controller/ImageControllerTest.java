package com.connectly.controller;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.connectly.entity.Image;
import com.connectly.exception.UserNotFoundException;
import com.connectly.repository.ImageRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

class ImageControllerTest {

  private ImageRepository imageRepository;
  private ImageController imageController;

  @BeforeEach
  void setUp() {
    imageRepository = mock(ImageRepository.class);
    imageController = new ImageController(imageRepository);
  }

  @Test
  void getImage_shouldReturnImageSuccessfully() {

    Long imageId = 1L;
    byte[] imageBytes = {1, 2, 3, 4, 5};

    Image image = new Image();
    image.setId(imageId);
    image.setImageData(imageBytes);
    image.setContentType("image/jpeg");

    when(imageRepository.findById(imageId)).thenReturn(Optional.of(image));

    ResponseEntity<byte[]> response = imageController.getImage(imageId);

    assertEquals(200, response.getStatusCode().value());
    assertEquals(MediaType.IMAGE_JPEG, response.getHeaders().getContentType());
    assertArrayEquals(imageBytes, response.getBody());

    assertEquals("no-cache", response.getHeaders().getCacheControl());

    verify(imageRepository).findById(imageId);
  }

  @Test
  void getImage_shouldReturnPngSuccessfully() {

    Long imageId = 2L;
    byte[] imageBytes = {10, 20, 30};

    Image image = new Image();
    image.setId(imageId);
    image.setImageData(imageBytes);
    image.setContentType("image/png");

    when(imageRepository.findById(imageId)).thenReturn(Optional.of(image));

    ResponseEntity<byte[]> response = imageController.getImage(imageId);

    assertEquals(200, response.getStatusCode().value());
    assertEquals(MediaType.IMAGE_PNG, response.getHeaders().getContentType());
    assertArrayEquals(imageBytes, response.getBody());

    verify(imageRepository).findById(imageId);
  }

  @Test
  void getImage_shouldThrowExceptionWhenImageDoesNotExist() {

    Long imageId = 999L;

    when(imageRepository.findById(imageId)).thenReturn(Optional.empty());

    assertThrows(UserNotFoundException.class, () -> imageController.getImage(imageId));

    verify(imageRepository).findById(imageId);
  }
}
