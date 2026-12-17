import { useEffect, useRef, useState } from 'react';

// Stable fallback prevents unnecessary renders.
const EMPTY_IMAGES = [];

function PostContent({
  post,
  editing,
  editContent = '',
  setEditContent = () => {},
  loading = false,
  error = '',
  onSave = () => {},
  onCancel = () => {},
  selectedImages,
  onSelectImages = () => {},
  onRemoveSelectedImage = () => {},
  onDeleteExistingImage = () => {},
}) {
  const [previews, setPreviews] = useState([]);

  const previewUrls = useRef(new Set());

  const safeSelectedImages = Array.isArray(selectedImages) ? selectedImages : EMPTY_IMAGES;

  const existingImages = Array.isArray(post?.images) ? post.images : EMPTY_IMAGES;

  const safeEditContent = typeof editContent === 'string' ? editContent : '';

  // Clean up preview URLs when the component unmounts.
  useEffect(() => {
    const urls = previewUrls.current;

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  function handleImageSelection(event) {
    const files = Array.from(event.target.files || []);

    const totalImages = existingImages.length + safeSelectedImages.length;

    const remainingSlots = Math.max(0, 10 - totalImages);

    if (files.length > remainingSlots) {
      alert(`You can attach only ${remainingSlots} more images.`);
      event.target.value = '';
      return;
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];

    const invalidFile = files.find(
      (file) => !validTypes.includes(file.type) || file.size > 5 * 1024 * 1024 || file.size === 0,
    );

    if (invalidFile) {
      alert('Images must be JPEG, PNG or WebP and cannot exceed 5 MB.');
      event.target.value = '';
      return;
    }

    // Create preview URLs inside the event handler.
    const newPreviews = files.map((file) => {
      const url = URL.createObjectURL(file);

      previewUrls.current.add(url);

      return {
        name: file.name,
        file,
        url,
      };
    });

    setPreviews((previous) => [...previous, ...newPreviews]);

    onSelectImages(files);

    event.target.value = '';
  }

  function handleRemoveSelectedImage(index) {
    const preview = previews[index];

    if (preview) {
      URL.revokeObjectURL(preview.url);
      previewUrls.current.delete(preview.url);
    }

    setPreviews((previous) => previous.filter((_, i) => i !== index));

    onRemoveSelectedImage(index);
  }

  const totalImages = existingImages.length + safeSelectedImages.length;

  const remainingSlots = Math.max(0, 10 - totalImages);

  return (
    <div className="post-content post-content-updated">
      {editing ? (
        <div className="post-edit-form">
          <textarea
            value={safeEditContent}
            onChange={(event) => setEditContent(event.target.value)}
            maxLength={5000}
            placeholder="What's on your mind?"
            disabled={loading}
          />

          <div className="character-counter">{safeEditContent.length} / 5000 characters</div>

          {/* Existing images */}
          {existingImages.length > 0 && (
            <div className="post-image-editor">
              <p>Current images</p>

              <div className="post-image-grid">
                {existingImages.map((image) => (
                  <div className="post-image-preview" key={image.id}>
                    <img src={image.imageUrl} alt="Post attachment" />

                    <button
                      type="button"
                      onClick={() => onDeleteExistingImage(image.id)}
                      disabled={loading}
                      aria-label="Remove image"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Newly selected images */}
          {previews.length > 0 && (
            <div className="post-image-grid">
              {previews.map((preview, index) => (
                <div className="post-image-preview" key={preview.url}>
                  <img src={preview.url} alt="Image preview" />

                  <button
                    type="button"
                    onClick={() => handleRemoveSelectedImage(index)}
                    disabled={loading}
                    aria-label="Remove selected image"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Image selector */}
          {remainingSlots > 0 && (
            <label className="add-post-image-button">
              <span>＋ Add photos</span>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                hidden
                onChange={handleImageSelection}
                disabled={loading}
              />
            </label>
          )}

          {error && <p className="interaction-error">{error}</p>}

          {/* Image count and actions */}
          <div className="post-edit-footer">
            <span className="post-image-count">{totalImages} / 10 images</span>

            <div className="post-edit-actions">
              <button
                type="button"
                className="cancel-edit-button"
                onClick={onCancel}
                disabled={loading}
              >
                Cancel
              </button>

              <button
                type="button"
                className="save-post-button"
                onClick={onSave}
                disabled={loading || !safeEditContent.trim()}
              >
                {loading ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {post?.content && (
            <div className="post-body">
              <p>{post.content}</p>
            </div>
          )}

          {/* Display existing images */}
          {existingImages.length > 0 && (
            <div className="post-image-grid post-image-display">
              {existingImages.map((image) => (
                <img
                  key={image.id}
                  src={image.imageUrl}
                  alt="Post attachment"
                  className="post-image"
                  loading="lazy"
                />
              ))}
            </div>
          )}

          {error && <p className="interaction-error">{error}</p>}
        </>
      )}
    </div>
  );
}

export default PostContent;
