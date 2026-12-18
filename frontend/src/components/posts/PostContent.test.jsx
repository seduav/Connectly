import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { render, screen, fireEvent, cleanup } from '@testing-library/react';

import PostContent from './PostContent';

describe('PostContent', () => {
  let defaultProps;

  beforeEach(() => {
    vi.clearAllMocks();

    vi.spyOn(URL, 'createObjectURL').mockImplementation(vi.fn(() => `blob:test-${Math.random()}`));

    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(vi.fn());

    vi.spyOn(window, 'alert').mockImplementation(vi.fn());

    defaultProps = {
      post: {
        id: 1,
        content: 'This is a test post',
        images: [],
      },
      editing: false,
      editContent: '',
      setEditContent: vi.fn(),
      loading: false,
      error: '',
      onSave: vi.fn(),
      onCancel: vi.fn(),
      selectedImages: [],
      onSelectImages: vi.fn(),
      onRemoveSelectedImage: vi.fn(),
      onDeleteExistingImage: vi.fn(),
    };
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const renderComponent = (props = {}) => {
    return render(<PostContent {...defaultProps} {...props} />);
  };

  const createImageFile = (name = 'test.png', type = 'image/png', size = 1024) => {
    return new File([new Uint8Array(size)], name, { type });
  };

  const getFileInput = () => {
    return document.querySelector('input[type="file"]');
  };

  // Normal display

  it('renders post content', () => {
    renderComponent();

    expect(screen.getByText('This is a test post')).toBeInTheDocument();
  });

  it('renders existing post images', () => {
    renderComponent({
      post: {
        ...defaultProps.post,
        images: [
          { id: 1, imageUrl: '/image1.png' },
          { id: 2, imageUrl: '/image2.png' },
        ],
      },
    });

    expect(screen.getAllByAltText('Post attachment')).toHaveLength(2);
  });

  it('does not render empty post content', () => {
    renderComponent({
      post: {
        ...defaultProps.post,
        content: '',
      },
    });

    expect(document.querySelector('.post-body')).not.toBeInTheDocument();
  });

  it('displays an error message', () => {
    renderComponent({
      error: 'Unable to load post.',
    });

    expect(screen.getByText('Unable to load post.')).toBeInTheDocument();
  });

  // Editing

  it('renders the edit textarea', () => {
    renderComponent({
      editing: true,
      editContent: 'Updated post',
    });

    expect(screen.getByPlaceholderText("What's on your mind?")).toHaveValue('Updated post');
  });

  it('calls setEditContent when textarea changes', () => {
    const setEditContent = vi.fn();

    renderComponent({
      editing: true,
      setEditContent,
    });

    fireEvent.change(screen.getByPlaceholderText("What's on your mind?"), {
      target: { value: 'New content' },
    });

    expect(setEditContent).toHaveBeenCalledWith('New content');
  });

  it('displays the character counter', () => {
    renderComponent({
      editing: true,
      editContent: 'Hello',
    });

    expect(screen.getByText('5 / 5000 characters')).toBeInTheDocument();
  });

  it('disables textarea while loading', () => {
    renderComponent({
      editing: true,
      loading: true,
    });

    expect(screen.getByPlaceholderText("What's on your mind?")).toBeDisabled();
  });

  it('renders the Cancel button', () => {
    renderComponent({ editing: true });

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('calls onCancel when Cancel is clicked', () => {
    const onCancel = vi.fn();

    renderComponent({
      editing: true,
      onCancel,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('calls onSave when Save changes is clicked', () => {
    const onSave = vi.fn();

    renderComponent({
      editing: true,
      editContent: 'Updated post',
      onSave,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('disables saving when content is empty', () => {
    renderComponent({
      editing: true,
      editContent: '',
    });

    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });

  it('displays Saving while loading', () => {
    renderComponent({
      editing: true,
      editContent: 'Updated post',
      loading: true,
    });

    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
  });

  // Existing images

  it('displays the Current images heading', () => {
    renderComponent({
      editing: true,
      post: {
        ...defaultProps.post,
        images: [{ id: 1, imageUrl: '/image.png' }],
      },
    });

    expect(screen.getByText('Current images')).toBeInTheDocument();
  });

  it('calls onDeleteExistingImage when an existing image is removed', () => {
    const onDeleteExistingImage = vi.fn();

    renderComponent({
      editing: true,
      post: {
        ...defaultProps.post,
        images: [{ id: 123, imageUrl: '/image.png' }],
      },
      onDeleteExistingImage,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Remove image' }));

    expect(onDeleteExistingImage).toHaveBeenCalledWith(123);
  });

  it('disables existing image removal while loading', () => {
    renderComponent({
      editing: true,
      loading: true,
      post: {
        ...defaultProps.post,
        images: [{ id: 1, imageUrl: '/image.png' }],
      },
    });

    expect(screen.getByRole('button', { name: 'Remove image' })).toBeDisabled();
  });

  // New image selection

  it('renders the image selector while editing', () => {
    renderComponent({ editing: true });

    expect(screen.getByText('＋ Add photos')).toBeInTheDocument();
  });

  it('selects a valid image', () => {
    const onSelectImages = vi.fn();

    renderComponent({
      editing: true,
      onSelectImages,
    });

    const file = createImageFile();

    fireEvent.change(getFileInput(), {
      target: { files: [file] },
    });

    expect(onSelectImages).toHaveBeenCalledWith([file]);

    expect(screen.getByAltText('Image preview')).toBeInTheDocument();
  });

  it('allows selecting multiple images', () => {
    const onSelectImages = vi.fn();

    renderComponent({
      editing: true,
      onSelectImages,
    });

    const files = [createImageFile('first.png'), createImageFile('second.png')];

    fireEvent.change(getFileInput(), {
      target: { files },
    });

    expect(onSelectImages).toHaveBeenCalledWith(files);

    expect(screen.getAllByAltText('Image preview')).toHaveLength(2);
  });

  it('clears file input after selection', () => {
    renderComponent({ editing: true });

    fireEvent.change(getFileInput(), {
      target: {
        files: [createImageFile()],
      },
    });

    expect(getFileInput().value).toBe('');
  });

  it('accepts JPEG images', () => {
    const onSelectImages = vi.fn();

    renderComponent({
      editing: true,
      onSelectImages,
    });

    const file = createImageFile('photo.jpg', 'image/jpeg');

    fireEvent.change(getFileInput(), {
      target: { files: [file] },
    });

    expect(onSelectImages).toHaveBeenCalledWith([file]);
  });

  it('accepts WebP images', () => {
    const onSelectImages = vi.fn();

    renderComponent({
      editing: true,
      onSelectImages,
    });

    const file = createImageFile('photo.webp', 'image/webp');

    fireEvent.change(getFileInput(), {
      target: { files: [file] },
    });

    expect(onSelectImages).toHaveBeenCalledWith([file]);
  });

  it('rejects unsupported image formats', () => {
    renderComponent({ editing: true });

    fireEvent.change(getFileInput(), {
      target: {
        files: [createImageFile('document.gif', 'image/gif')],
      },
    });

    expect(window.alert).toHaveBeenCalledWith(
      'Images must be JPEG, PNG or WebP and cannot exceed 5 MB.',
    );

    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('rejects images larger than 5 MB', () => {
    renderComponent({ editing: true });

    fireEvent.change(getFileInput(), {
      target: {
        files: [createImageFile('large.png', 'image/png', 5 * 1024 * 1024 + 1)],
      },
    });

    expect(window.alert).toHaveBeenCalled();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('rejects empty images', () => {
    renderComponent({ editing: true });

    fireEvent.change(getFileInput(), {
      target: {
        files: [createImageFile('empty.png', 'image/png', 0)],
      },
    });

    expect(window.alert).toHaveBeenCalled();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('rejects more images than the remaining slots', () => {
    renderComponent({
      editing: true,
      post: {
        ...defaultProps.post,
        images: Array.from({ length: 9 }, (_, index) => ({
          id: index,
          imageUrl: `/image${index}.png`,
        })),
      },
    });

    const files = [createImageFile('first.png'), createImageFile('second.png')];

    fireEvent.change(getFileInput(), {
      target: { files },
    });

    expect(window.alert).toHaveBeenCalledWith('You can attach only 1 more images.');

    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('does not display image selector when maximum is reached', () => {
    renderComponent({
      editing: true,
      post: {
        ...defaultProps.post,
        images: Array.from({ length: 10 }, (_, index) => ({
          id: index,
          imageUrl: `/image${index}.png`,
        })),
      },
    });

    expect(screen.queryByText('＋ Add photos')).not.toBeInTheDocument();
  });

  // Removing newly selected images

  it('calls onRemoveSelectedImage when selected image is removed', () => {
    const onRemoveSelectedImage = vi.fn();

    renderComponent({
      editing: true,
      onRemoveSelectedImage,
    });

    fireEvent.change(getFileInput(), {
      target: {
        files: [createImageFile('first.png'), createImageFile('second.png')],
      },
    });

    fireEvent.click(
      screen.getAllByRole('button', {
        name: 'Remove selected image',
      })[0],
    );

    expect(onRemoveSelectedImage).toHaveBeenCalledWith(0);
  });

  it('revokes preview URL when selected image is removed', () => {
    renderComponent({ editing: true });

    fireEvent.change(getFileInput(), {
      target: {
        files: [createImageFile()],
      },
    });

    const previewUrl = URL.createObjectURL.mock.results[0].value;

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove selected image',
      }),
    );

    expect(URL.revokeObjectURL).toHaveBeenCalledWith(previewUrl);
  });

  it('revokes remaining preview URLs on unmount', () => {
    const { unmount } = renderComponent({ editing: true });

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

  // Image counter

  it('displays the correct image counter', () => {
    renderComponent({
      editing: true,
      post: {
        ...defaultProps.post,
        images: [{ id: 1, imageUrl: '/image.png' }],
      },
      selectedImages: [createImageFile()],
    });

    expect(screen.getByText('2 / 10 images')).toBeInTheDocument();
  });

  // Non-editing state

  it('does not render editing controls when not editing', () => {
    renderComponent();

    expect(screen.queryByText('＋ Add photos')).not.toBeInTheDocument();

    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  });
});
