import { useEffect, useRef, useState } from 'react';

import postService from '../../services/postService';

import { getErrorMessage } from '../../utils/errorUtils';

import { VALIDATION } from '../../constants/validationConstants';
import { ERROR_MESSAGES } from '../../constants/messages';

function CreatePostModal({ onClose, onPostCreated }) {
  const [content, setContent] = useState('');
  const [selectedImages, setSelectedImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [createdPostId, setCreatedPostId] = useState(null);
  const [imagesUploaded, setImagesUploaded] = useState(false);

  const MAX_IMAGES = 10;
  const MAX_FILE_SIZE = 5 * 1024 * 1024;

  const previewUrls = useRef(new Set());

  // Clean up all preview URLs when the modal unmounts.
  useEffect(() => {
    const urls = previewUrls.current;

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  function handleImageSelection(event) {
    const files = Array.from(event.target.files || []);

    if (selectedImages.length + files.length > MAX_IMAGES) {
      setError(`You can attach a maximum of ${MAX_IMAGES} images.`);
      event.target.value = '';
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    const invalidFile = files.find(
      (file) => !allowedTypes.includes(file.type) || file.size > MAX_FILE_SIZE || file.size === 0,
    );

    if (invalidFile) {
      setError('Images must be JPEG or PNG and cannot exceed 5 MB each.');
      event.target.value = '';
      return;
    }

    setError('');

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

    setSelectedImages((previous) => [...previous, ...files]);

    setPreviews((previous) => [...previous, ...newPreviews]);

    // Allow selecting the same file again.
    event.target.value = '';
  }

  function handleRemoveImage(index) {
    const preview = previews[index];

    if (preview) {
      URL.revokeObjectURL(preview.url);
      previewUrls.current.delete(preview.url);
    }

    setSelectedImages((previous) => previous.filter((_, i) => i !== index));

    setPreviews((previous) => previous.filter((_, i) => i !== index));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedContent = content.trim();

    if (!createdPostId && !trimmedContent) {
      setError(ERROR_MESSAGES.POST_EMPTY);
      return;
    }

    if (loading) return;

    try {
      setLoading(true);
      setError('');

      let postId = createdPostId;

      // Step 1: Create the post only once.
      if (!postId) {
        const createdPost = await postService.createPost(trimmedContent);

        postId = createdPost.id;

        setCreatedPostId(postId);
      }

      // Step 2: Upload images.
      if (!imagesUploaded && selectedImages.length > 0) {
        await postService.uploadPostImages(postId, selectedImages);

        setImagesUploaded(true);
      } else if (!imagesUploaded) {
        setImagesUploaded(true);
      }

      // Step 3: Refresh posts.
      await onPostCreated();

      onClose();
    } catch (err) {
      console.error('Unable to create post:', err);

      setError(
        getErrorMessage(
          err,
          createdPostId
            ? 'Your post was created, but the images could not be uploaded. Please try again.'
            : ERROR_MESSAGES.POST_CREATE_FAILED,
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  function handleOverlayClick(event) {
    if (event.target === event.currentTarget && !loading && !createdPostId) {
      onClose();
    }
  }

  return (
    <div className="modal-overlay" onMouseDown={handleOverlayClick}>
      <div
        className="create-post-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-post-title"
      >
        <div className="modal-header">
          <h2 id="create-post-title">
            {createdPostId ? 'Finish publishing post' : 'Create a post'}
          </h2>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={loading || !!createdPostId}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-user">
            <div className="brand-symbol">c.</div>

            <div>
              <strong>Share with your community</strong>
              <span>Express yourself on Connectly</span>
            </div>
          </div>

          <textarea
            className="create-post-textarea"
            placeholder="What's on your mind?"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={VALIDATION.POST.MAX_LENGTH}
            autoFocus
            disabled={loading || !!createdPostId}
          />

          <div className="character-counter">
            {content.length} / {VALIDATION.POST.MAX_LENGTH} characters
          </div>

          {/* Image previews */}
          {previews.length > 0 && (
            <div className="create-post-image-grid">
              {previews.map((preview, index) => (
                <div className="create-post-image-preview" key={preview.url}>
                  <img src={preview.url} alt={`Selected image ${index + 1}`} />

                  <button
                    type="button"
                    onClick={() => handleRemoveImage(index)}
                    disabled={loading || !!createdPostId}
                    aria-label="Remove image"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Image selector */}
          {selectedImages.length < MAX_IMAGES && !createdPostId && (
            <label className="create-post-image-button">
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

          <div className="create-post-image-counter">
            {selectedImages.length} / {MAX_IMAGES} images
          </div>

          {createdPostId && (
            <p className="post-upload-notice">
              Your post has been created. You can retry the image upload.
            </p>
          )}

          {error && (
            <div className="modal-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="modal-submit"
            disabled={loading || (!content.trim() && !createdPostId)}
          >
            {loading ? 'Publishing...' : createdPostId ? 'Retry publishing' : 'Share post'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreatePostModal;
