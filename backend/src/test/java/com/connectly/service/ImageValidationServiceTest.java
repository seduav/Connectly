package com.connectly.service;

import static org.junit.jupiter.api.Assertions.*;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ImageValidationServiceTest {

  private ImageValidationService imageValidationService;

  @BeforeEach
  void setUp() {
    imageValidationService = new ImageValidationService();
  }

  private byte[] createImage(String format, int width, int height) throws IOException {

    BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);

    ByteArrayOutputStream output = new ByteArrayOutputStream();

    assertTrue(ImageIO.write(image, format, output));

    image.flush();

    return output.toByteArray();
  }

  @Test
  void validate_shouldRejectNullImage() {
    assertThrows(IllegalArgumentException.class, () -> imageValidationService.validate(null));
  }

  @Test
  void validate_shouldRejectEmptyImage() {
    assertThrows(
        IllegalArgumentException.class, () -> imageValidationService.validate(new byte[0]));
  }

  @Test
  void validate_shouldRejectImageLargerThanFiveMB() {

    byte[] image = new byte[5 * 1024 * 1024 + 1];

    assertThrows(IllegalArgumentException.class, () -> imageValidationService.validate(image));
  }

  @Test
  void validate_shouldRejectInvalidImageInput() {

    byte[] invalidImage = "not an image".getBytes();

    assertThrows(
        IllegalArgumentException.class, () -> imageValidationService.validate(invalidImage));
  }

  @Test
  void validate_shouldAcceptValidJpeg() throws IOException {

    byte[] image = createImage("JPEG", 100, 100);

    String result = imageValidationService.validate(image);

    assertEquals("image/jpeg", result);
  }

  @Test
  void validate_shouldAcceptValidPng() throws IOException {

    byte[] image = createImage("PNG", 100, 100);

    String result = imageValidationService.validate(image);

    assertEquals("image/png", result);
  }

  @Test
  void validate_shouldRejectUnsupportedImageFormat() throws IOException {

    byte[] image = createImage("GIF", 100, 100);

    assertThrows(IllegalArgumentException.class, () -> imageValidationService.validate(image));
  }

  @Test
  void validate_shouldRejectImageExceedingMaximumWidth() throws IOException {

    byte[] image = createImage("PNG", 3001, 1);

    assertThrows(IllegalArgumentException.class, () -> imageValidationService.validate(image));
  }

  @Test
  void validate_shouldRejectImageExceedingMaximumHeight() throws IOException {

    byte[] image = createImage("PNG", 1, 3001);

    assertThrows(IllegalArgumentException.class, () -> imageValidationService.validate(image));
  }

  @Test
  void validate_shouldAcceptImageAtMaximumPixelCount() throws IOException {

    byte[] image = createImage("PNG", 3000, 3000);

    assertEquals("image/png", imageValidationService.validate(image));
  }
}
