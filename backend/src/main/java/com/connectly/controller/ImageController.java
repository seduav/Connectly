package com.connectly.controller;

import com.connectly.entity.Image;
import com.connectly.exception.UserNotFoundException;
import com.connectly.repository.ImageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/images")
@RequiredArgsConstructor
public class ImageController {

  private final ImageRepository imageRepository;

  @GetMapping("/{imageId}")
  public ResponseEntity<byte[]> getImage(@PathVariable Long imageId) {

    Image image =
        imageRepository
            .findById(imageId)
            .orElseThrow(() -> new UserNotFoundException("Image not found"));

    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType(image.getContentType()))
        .cacheControl(CacheControl.noCache())
        .body(image.getImageData());
  }
}
