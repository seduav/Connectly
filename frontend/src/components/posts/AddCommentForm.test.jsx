import { describe, it, expect, vi, beforeEach } from 'vitest';

import { render, screen, fireEvent } from '@testing-library/react';

import AddCommentForm from './AddCommentForm';

describe('AddCommentForm', () => {
  let setContent;
  let onSubmit;

  beforeEach(() => {
    setContent = vi.fn();
    onSubmit = vi.fn((event) => event.preventDefault());
  });

  const renderForm = (props = {}) => {
    return render(
      <AddCommentForm
        content=""
        setContent={setContent}
        loading={false}
        onSubmit={onSubmit}
        {...props}
      />,
    );
  };

  // Rendering

  it('renders the comment form', () => {
    const { container } = renderForm();

    expect(container.querySelector('.add-comment')).toBeInTheDocument();
  });

  it('renders the comment input', () => {
    renderForm();

    expect(screen.getByPlaceholderText('Add a comment...')).toBeInTheDocument();
  });

  it('renders the Post button', () => {
    renderForm();

    expect(
      screen.getByRole('button', {
        name: 'Post',
      }),
    ).toBeInTheDocument();
  });

  it('renders the current comment content', () => {
    renderForm({
      content: 'Hello Connectly!',
    });

    expect(screen.getByPlaceholderText('Add a comment...')).toHaveValue('Hello Connectly!');
  });

  // Input handling

  it('calls setContent when the user types', () => {
    renderForm();

    fireEvent.change(screen.getByPlaceholderText('Add a comment...'), {
      target: {
        value: 'Nice post!',
      },
    });

    expect(setContent).toHaveBeenCalledWith('Nice post!');
  });

  it('allows an empty comment input', () => {
    renderForm();

    expect(screen.getByPlaceholderText('Add a comment...')).toHaveValue('');
  });

  it('sets the maximum input length to 2000', () => {
    renderForm();

    expect(screen.getByPlaceholderText('Add a comment...')).toHaveAttribute('maxLength', '2000');
  });

  // Submission

  it('submits the form', () => {
    const { container } = renderForm({
      content: 'Hello!',
    });

    fireEvent.submit(container.querySelector('form'));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('disables the Post button when content is empty', () => {
    renderForm({
      content: '',
    });

    expect(
      screen.getByRole('button', {
        name: 'Post',
      }),
    ).toBeDisabled();
  });

  it('disables the Post button when content contains only whitespace', () => {
    renderForm({
      content: '   ',
    });

    expect(
      screen.getByRole('button', {
        name: 'Post',
      }),
    ).toBeDisabled();
  });

  it('enables the Post button when content is provided', () => {
    renderForm({
      content: 'This is a comment',
    });

    expect(
      screen.getByRole('button', {
        name: 'Post',
      }),
    ).toBeEnabled();
  });

  it('disables the Post button while loading', () => {
    renderForm({
      content: 'Hello!',
      loading: true,
    });

    expect(
      screen.getByRole('button', {
        name: 'Posting...',
      }),
    ).toBeDisabled();
  });

  it('displays Posting while loading', () => {
    renderForm({
      content: 'Hello!',
      loading: true,
    });

    expect(
      screen.getByRole('button', {
        name: 'Posting...',
      }),
    ).toBeInTheDocument();
  });

  it('displays Post when not loading', () => {
    renderForm({
      content: 'Hello!',
      loading: false,
    });

    expect(
      screen.getByRole('button', {
        name: 'Post',
      }),
    ).toBeInTheDocument();
  });

  it('does not submit when the Post button is disabled', () => {
    renderForm({
      content: '',
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Post',
      }),
    );

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('does not submit while loading', () => {
    renderForm({
      content: 'Hello!',
      loading: true,
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Posting...',
      }),
    );

    expect(onSubmit).not.toHaveBeenCalled();
  });
});
