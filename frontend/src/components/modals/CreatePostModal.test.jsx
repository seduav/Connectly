import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';

import CreatePostModal from './CreatePostModal';

import postService from '../../services/postService';

import { VALIDATION } from '../../constants/validationConstants';
import { ERROR_MESSAGES } from '../../constants/messageConstants.js';

vi.mock('../../services/postService', () => ({
  default: {
    createPost: vi.fn(),
    uploadPostImages: vi.fn(),
  },
}));

vi.mock('../../utils/errorUtils', () => ({
  getErrorMessage: vi.fn((error, fallback) => fallback),
}));

describe('CreatePostModal', () => {
  let onClose;
  let onPostCreated;

  beforeEach(() => {
    vi.clearAllMocks();

    onClose = vi.fn();
    onPostCreated = vi.fn().mockResolvedValue(undefined);

    postService.createPost.mockResolvedValue({
      id: 123,
    });

    postService.uploadPostImages.mockResolvedValue(undefined);

    vi.spyOn(URL, 'createObjectURL').mockImplementation(vi.fn(() => `blob:test-${Math.random()}`));

    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(vi.fn());
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const renderModal = () => {
    return render(<CreatePostModal onClose={onClose} onPostCreated={onPostCreated} />);
  };

  const getTextarea = () => {
    return screen.getByPlaceholderText("What's on your mind?");
  };

  const getFileInput = () => {
    return document.querySelector('input[type="file"]');
  };

  const createImageFile = (name = 'test-image.png', type = 'image/png', size = 1024) => {
    return new File([new Uint8Array(size)], name, { type });
  };

  // Initial rendering

  it('renders the create post modal', () => {
    renderModal();

    expect(screen.getByRole('dialog')).toBeInTheDocument();

    expect(
      screen.getByRole('heading', {
        name: 'Create a post',
      }),
    ).toBeInTheDocument();
  });

  it('renders the post textarea', () => {
    renderModal();

    expect(getTextarea()).toBeInTheDocument();
  });

  it('renders the image selector', () => {
    renderModal();

    expect(screen.getByText('＋ Add photos')).toBeInTheDocument();

    expect(getFileInput()).toBeInTheDocument();
  });

  it('renders the share post button', () => {
    renderModal();

    expect(
      screen.getByRole('button', {
        name: 'Share post',
      }),
    ).toBeInTheDocument();
  });

  it('renders the initial character counter', () => {
    renderModal();

    expect(screen.getByText(`0 / ${VALIDATION.POST.MAX_LENGTH} characters`)).toBeInTheDocument();
  });

  it('renders the initial image counter', () => {
    renderModal();

    expect(screen.getByText('0 / 10 images')).toBeInTheDocument();
  });

  // Content handling

  it('updates the textarea when the user types', () => {
    renderModal();

    fireEvent.change(getTextarea(), {
      target: {
        value: 'Hello Connectly!',
      },
    });

    expect(getTextarea()).toHaveValue('Hello Connectly!');
  });

  it('updates the character counter when content changes', () => {
    renderModal();

    fireEvent.change(getTextarea(), {
      target: {
        value: 'Hello',
      },
    });

    expect(screen.getByText(`5 / ${VALIDATION.POST.MAX_LENGTH} characters`)).toBeInTheDocument();
  });

  it('sets the maximum textarea length', () => {
    renderModal();

    expect(getTextarea()).toHaveAttribute('maxLength', String(VALIDATION.POST.MAX_LENGTH));
  });

  it('disables submission when content is empty', () => {
    renderModal();

    expect(
      screen.getByRole('button', {
        name: 'Share post',
      }),
    ).toBeDisabled();
  });

  it('displays an error when submitting empty content', () => {
    renderModal();

    fireEvent.submit(screen.getByRole('dialog').querySelector('form'));

    expect(screen.getByRole('alert')).toHaveTextContent(ERROR_MESSAGES.POST_EMPTY);

    expect(postService.createPost).not.toHaveBeenCalled();
  });

  // Successful post creation

  it('creates a post with trimmed content', async () => {
    renderModal();

    fireEvent.change(getTextarea(), {
      target: {
        value: '  Hello Connectly!  ',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Share post',
      }),
    );

    await waitFor(() => {
      expect(postService.createPost).toHaveBeenCalledWith('Hello Connectly!');
    });
  });

  it('refreshes posts after successful creation', async () => {
    renderModal();

    fireEvent.change(getTextarea(), {
      target: {
        value: 'Hello Connectly!',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Share post',
      }),
    );

    await waitFor(() => {
      expect(onPostCreated).toHaveBeenCalledTimes(1);
    });
  });

  it('closes the modal after successful submission', async () => {
    renderModal();

    fireEvent.change(getTextarea(), {
      target: {
        value: 'Hello Connectly!',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Share post',
      }),
    );

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('does not upload images when none are selected', async () => {
    renderModal();

    fireEvent.change(getTextarea(), {
      target: {
        value: 'Hello Connectly!',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Share post',
      }),
    );

    await waitFor(() => {
      expect(onPostCreated).toHaveBeenCalled();
    });

    expect(postService.uploadPostImages).not.toHaveBeenCalled();
  });

  // Image selection

  it('selects a valid image', () => {
    renderModal();

    const file = createImageFile();

    fireEvent.change(getFileInput(), {
      target: {
        files: [file],
      },
    });

    expect(URL.createObjectURL).toHaveBeenCalledWith(file);

    expect(screen.getByText('1 / 10 images')).toBeInTheDocument();

    expect(screen.getByAltText('Selected image 1')).toBeInTheDocument();
  });

  it('accepts JPEG images', () => {
    renderModal();

    const file = createImageFile('photo.jpg', 'image/jpeg');

    fireEvent.change(getFileInput(), {
      target: {
        files: [file],
      },
    });

    expect(screen.getByText('1 / 10 images')).toBeInTheDocument();
  });

  it('accepts PNG images', () => {
    renderModal();

    const file = createImageFile('photo.png', 'image/png');

    fireEvent.change(getFileInput(), {
      target: {
        files: [file],
      },
    });

    expect(screen.getByText('1 / 10 images')).toBeInTheDocument();
  });

  it('allows selecting multiple images', () => {
    renderModal();

    const files = [createImageFile('first.png'), createImageFile('second.jpg', 'image/jpeg')];

    fireEvent.change(getFileInput(), {
      target: {
        files,
      },
    });

    expect(screen.getByText('2 / 10 images')).toBeInTheDocument();

    expect(screen.getAllByRole('img')).toHaveLength(2);
  });

  it('clears the file input after selection', () => {
    renderModal();

    const file = createImageFile();

    fireEvent.change(getFileInput(), {
      target: {
        files: [file],
      },
    });

    expect(getFileInput().value).toBe('');
  });

  // Image validation

  it('rejects unsupported image formats', () => {
    renderModal();

    const file = createImageFile('document.gif', 'image/gif');

    fireEvent.change(getFileInput(), {
      target: {
        files: [file],
      },
    });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Images must be JPEG or PNG and cannot exceed 5 MB each.',
    );

    expect(screen.getByText('0 / 10 images')).toBeInTheDocument();

    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('rejects images larger than 5 MB', () => {
    renderModal();

    const file = createImageFile('large.png', 'image/png', 5 * 1024 * 1024 + 1);

    fireEvent.change(getFileInput(), {
      target: {
        files: [file],
      },
    });

    expect(screen.getByRole('alert')).toBeInTheDocument();

    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('accepts images exactly 5 MB in size', () => {
    renderModal();

    const file = createImageFile('large.png', 'image/png', 5 * 1024 * 1024);

    fireEvent.change(getFileInput(), {
      target: {
        files: [file],
      },
    });

    expect(screen.getByText('1 / 10 images')).toBeInTheDocument();
  });

  it('rejects empty image files', () => {
    renderModal();

    const file = createImageFile('empty.png', 'image/png', 0);

    fireEvent.change(getFileInput(), {
      target: {
        files: [file],
      },
    });

    expect(screen.getByRole('alert')).toBeInTheDocument();

    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('rejects selections exceeding the maximum image count', () => {
    renderModal();

    const files = Array.from({ length: 11 }, (_, index) => createImageFile(`image-${index}.png`));

    fireEvent.change(getFileInput(), {
      target: {
        files,
      },
    });

    expect(screen.getByRole('alert')).toHaveTextContent('You can attach a maximum of 10 images.');

    expect(screen.getByText('0 / 10 images')).toBeInTheDocument();

    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('rejects additional images when the maximum is reached', () => {
    renderModal();

    const files = Array.from({ length: 10 }, (_, index) => createImageFile(`image-${index}.png`));

    fireEvent.change(getFileInput(), {
      target: {
        files,
      },
    });

    expect(screen.getByText('10 / 10 images')).toBeInTheDocument();

    expect(screen.queryByText('＋ Add photos')).not.toBeInTheDocument();

    expect(document.querySelector('input[type="file"]')).not.toBeInTheDocument();
  });

  // Image removal and cleanup

  it('removes a selected image', () => {
    renderModal();

    const file = createImageFile();

    fireEvent.change(getFileInput(), {
      target: {
        files: [file],
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove image',
      }),
    );

    expect(screen.getByText('0 / 10 images')).toBeInTheDocument();

    expect(screen.queryByAltText('Selected image 1')).not.toBeInTheDocument();
  });

  it('allows selecting images again after removing one at the maximum', () => {
    renderModal();

    const files = Array.from({ length: 10 }, (_, index) => createImageFile(`image-${index}.png`));

    fireEvent.change(getFileInput(), {
      target: {
        files,
      },
    });

    expect(screen.queryByText('＋ Add photos')).not.toBeInTheDocument();

    fireEvent.click(
      screen.getAllByRole('button', {
        name: 'Remove image',
      })[0],
    );

    expect(screen.getByText('＋ Add photos')).toBeInTheDocument();

    expect(screen.getByText('9 / 10 images')).toBeInTheDocument();
  });

  it('revokes the preview URL when an image is removed', () => {
    renderModal();

    fireEvent.change(getFileInput(), {
      target: {
        files: [createImageFile()],
      },
    });

    const previewUrl = URL.createObjectURL.mock.results[0].value;

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove image',
      }),
    );

    expect(URL.revokeObjectURL).toHaveBeenCalledWith(previewUrl);
  });

  it('revokes remaining preview URLs when the modal unmounts', () => {
    const { unmount } = renderModal();

    fireEvent.change(getFileInput(), {
      target: {
        files: [createImageFile('first.png'), createImageFile('second.png')],
      },
    });

    const urls = URL.createObjectURL.mock.results.map((result) => result.value);

    unmount();

    urls.forEach((url) => {
      expect(URL.revokeObjectURL).toHaveBeenCalledWith(url);
    });
  });

  // Image upload

  it('uploads selected images after creating the post', async () => {
    renderModal();

    const file = createImageFile();

    fireEvent.change(getFileInput(), {
      target: {
        files: [file],
      },
    });

    fireEvent.change(getTextarea(), {
      target: {
        value: 'Post with an image',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Share post',
      }),
    );

    await waitFor(() => {
      expect(postService.uploadPostImages).toHaveBeenCalledWith(123, [file]);
    });
  });

  it('uploads images before refreshing posts', async () => {
    const callOrder = [];

    postService.createPost.mockImplementation(async () => ({
      id: 123,
    }));

    postService.uploadPostImages.mockImplementation(async () => {
      callOrder.push('upload');
    });

    onPostCreated.mockImplementation(async () => {
      callOrder.push('refresh');
    });

    renderModal();

    fireEvent.change(getFileInput(), {
      target: {
        files: [createImageFile()],
      },
    });

    fireEvent.change(getTextarea(), {
      target: {
        value: 'Post with image',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Share post',
      }),
    );

    await waitFor(() => {
      expect(callOrder).toEqual(['upload', 'refresh']);
    });
  });

  // Loading state

  it('displays the publishing state while submitting', async () => {
    let resolvePost;

    postService.createPost.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePost = resolve;
        }),
    );

    renderModal();

    fireEvent.change(getTextarea(), {
      target: {
        value: 'Hello Connectly!',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Share post',
      }),
    );

    expect(
      screen.getByRole('button', {
        name: 'Publishing...',
      }),
    ).toBeDisabled();

    resolvePost({ id: 123 });

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('prevents closing the modal while publishing', async () => {
    let resolvePost;

    postService.createPost.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePost = resolve;
        }),
    );

    const { container } = renderModal();

    fireEvent.change(getTextarea(), {
      target: {
        value: 'Hello Connectly!',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Share post',
      }),
    );

    fireEvent.mouseDown(container.querySelector('.modal-overlay'));

    expect(onClose).not.toHaveBeenCalled();

    resolvePost({ id: 123 });

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  // API errors

  it('displays an error when image upload fails', async () => {
    postService.uploadPostImages.mockRejectedValue(new Error('Upload failed'));

    vi.spyOn(console, 'error').mockImplementation(() => {});

    renderModal();

    fireEvent.change(getFileInput(), {
      target: {
        files: [createImageFile()],
      },
    });

    fireEvent.change(getTextarea(), {
      target: {
        value: 'Hello Connectly!',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Share post',
      }),
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Your post was created, but the images could not be uploaded. Please try again.',
      );
    });

    expect(
      screen.getByRole('heading', {
        name: 'Finish publishing post',
      }),
    ).toBeInTheDocument();

    expect(onClose).not.toHaveBeenCalled();
  });

  it('allows retrying image upload without creating a duplicate post', async () => {
    postService.uploadPostImages
      .mockRejectedValueOnce(new Error('Upload failed'))
      .mockResolvedValueOnce(undefined);

    vi.spyOn(console, 'error').mockImplementation(() => {});

    renderModal();

    fireEvent.change(getFileInput(), {
      target: {
        files: [createImageFile()],
      },
    });

    fireEvent.change(getTextarea(), {
      target: {
        value: 'Hello Connectly!',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Share post',
      }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          name: 'Finish publishing post',
        }),
      ).toBeInTheDocument();
    });

    expect(postService.createPost).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Retry publishing',
      }),
    );

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    expect(postService.createPost).toHaveBeenCalledTimes(1);

    expect(postService.uploadPostImages).toHaveBeenCalledTimes(2);
  });

  it('does not allow closing after the post has been created but upload failed', async () => {
    postService.uploadPostImages.mockRejectedValue(new Error('Upload failed'));

    vi.spyOn(console, 'error').mockImplementation(() => {});

    const { container } = renderModal();

    fireEvent.change(getFileInput(), {
      target: {
        files: [createImageFile()],
      },
    });

    fireEvent.change(getTextarea(), {
      target: {
        value: 'Hello Connectly!',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Share post',
      }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          name: 'Finish publishing post',
        }),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByRole('button', {
        name: 'Close modal',
      }),
    ).toBeDisabled();

    fireEvent.mouseDown(container.querySelector('.modal-overlay'));

    expect(onClose).not.toHaveBeenCalled();
  });

  // Accessibility

  it('has the correct dialog accessibility attributes', () => {
    renderModal();

    const dialog = screen.getByRole('dialog');

    expect(dialog).toHaveAttribute('aria-modal', 'true');

    expect(dialog).toHaveAttribute('aria-labelledby', 'create-post-title');
  });

  it('renders images with descriptive alternative text', () => {
    renderModal();

    fireEvent.change(getFileInput(), {
      target: {
        files: [createImageFile('first.png'), createImageFile('second.png')],
      },
    });

    expect(screen.getByAltText('Selected image 1')).toBeInTheDocument();

    expect(screen.getByAltText('Selected image 2')).toBeInTheDocument();
  });
});
