import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

import PostEditForm from './PostEditForm';

describe('PostEditForm', () => {
  const defaultProps = {
    content: 'Original post',
    setContent: vi.fn(),
    loading: false,
    onSave: vi.fn(),
    onCancel: vi.fn(),
  };

  it('renders the textarea', () => {
    render(<PostEditForm {...defaultProps} />);

    expect(screen.getByPlaceholderText('Edit your post...')).toBeInTheDocument();
  });

  it('displays the current content', () => {
    render(<PostEditForm {...defaultProps} />);

    expect(screen.getByPlaceholderText('Edit your post...')).toHaveValue('Original post');
  });

  it('calls setContent when text changes', () => {
    const setContent = vi.fn();

    render(<PostEditForm {...defaultProps} setContent={setContent} />);

    fireEvent.change(screen.getByPlaceholderText('Edit your post...'), {
      target: { value: 'Updated content' },
    });

    expect(setContent).toHaveBeenCalledWith('Updated content');
  });

  it('sets the maximum textarea length', () => {
    render(<PostEditForm {...defaultProps} />);

    expect(screen.getByPlaceholderText('Edit your post...')).toHaveAttribute('maxLength', '5000');
  });

  it('displays the character counter', () => {
    render(<PostEditForm {...defaultProps} />);

    expect(screen.getByText('13 / 5000')).toBeInTheDocument();
  });

  it('displays zero characters for empty content', () => {
    render(<PostEditForm {...defaultProps} content="" />);

    expect(screen.getByText('0 / 5000')).toBeInTheDocument();
  });

  it('renders the Cancel button', () => {
    render(<PostEditForm {...defaultProps} />);

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('renders the Save changes button', () => {
    render(<PostEditForm {...defaultProps} />);

    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
  });

  it('calls onCancel when Cancel is clicked', () => {
    const onCancel = vi.fn();

    render(<PostEditForm {...defaultProps} onCancel={onCancel} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('calls onSave when Save changes is clicked', () => {
    const onSave = vi.fn();

    render(<PostEditForm {...defaultProps} onSave={onSave} />);

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('disables Save changes when content is empty', () => {
    render(<PostEditForm {...defaultProps} content="" />);

    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });

  it('disables Save changes when content contains only whitespace', () => {
    render(<PostEditForm {...defaultProps} content="   " />);

    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });

  it('disables buttons when loading', () => {
    render(<PostEditForm {...defaultProps} loading={true} />);

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();

    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
  });

  it('disables textarea when loading', () => {
    render(<PostEditForm {...defaultProps} loading={true} />);

    expect(screen.getByPlaceholderText('Edit your post...')).toBeDisabled();
  });

  it('displays Saving while loading', () => {
    render(<PostEditForm {...defaultProps} loading={true} />);

    expect(screen.getByRole('button', { name: 'Saving...' })).toBeInTheDocument();
  });

  it('enables buttons when loading finishes', () => {
    render(<PostEditForm {...defaultProps} />);

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();

    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
  });
});
