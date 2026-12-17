package com.connectly.service;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.springframework.stereotype.Service;

@Service
public class ImageValidationService {

  private static final long MAX_IMAGE_SIZE = 5 * 1024 * 1024;

  private static final int MAX_WIDTH = 3000;
  private static final int MAX_HEIGHT = 3000;
  private static final long MAX_PIXELS = 9_000_000L;

  private static final Map<String, String> SUPPORTED_TYPES =
      Map.of(
          "JPEG", "image/jpeg",
          "PNG", "image/png");

  public String validate(byte[] imageBytes) throws IOException {

    if (imageBytes == null || imageBytes.length == 0) {
      throw new IllegalArgumentException("Image cannot be empty");
    }

    if (imageBytes.length > MAX_IMAGE_SIZE) {
      throw new IllegalArgumentException("Image must not exceed 5 MB");
    }

    try (ImageInputStream input =
        ImageIO.createImageInputStream(new ByteArrayInputStream(imageBytes))) {

      if (input == null) {
        throw new IllegalArgumentException("Invalid image");
      }

      Iterator<ImageReader> readers = ImageIO.getImageReaders(input);

      if (!readers.hasNext()) {
        throw new IllegalArgumentException("Unsupported or invalid image");
      }

      ImageReader reader = readers.next();

      try {
        reader.setInput(input, true, true);

        String format = reader.getFormatName().toUpperCase(Locale.ROOT);

        String contentType = SUPPORTED_TYPES.get(format);

        if (contentType == null) {
          throw new IllegalArgumentException("Only JPEG and PNG images are allowed");
        }

        int width = reader.getWidth(0);
        int height = reader.getHeight(0);

        if (width <= 0
            || height <= 0
            || width > MAX_WIDTH
            || height > MAX_HEIGHT
            || (long) width * height > MAX_PIXELS) {

          throw new IllegalArgumentException("Image dimensions are too large");
        }

        BufferedImage decoded = reader.read(0);

        if (decoded == null) {
          throw new IllegalArgumentException("Invalid image content");
        }

        decoded.flush();

        return contentType;

      } finally {
        reader.dispose();
      }
    }
  }
}
