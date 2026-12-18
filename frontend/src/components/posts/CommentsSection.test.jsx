import { describe, it, expect, vi, beforeEach } from 'vitest';

import { render, screen, fireEvent } from '@testing-library/react';

import CommentsSection from './CommentsSection';

describe('CommentsSection', () => {
  let comments;
  let setCommentContent;
  let setEditingContent;
  let onCreateComment;
  let onStartEdit;
  let onSaveEdit;
  let onCancelEdit;
  let onDelete;
  let isCommentAuthor;
  let canDeleteComment;

  beforeEach(() => {
    comments = [
      {
        id: 1,
        authorUsername: 'john_doe',
        content: 'First comment',
      },
      {
        id: 2,
        authorUsername: 'jane_doe',
        content: 'Second comment',
      },
    ];

    setCommentContent = vi.fn();
    setEditingContent = vi.fn();
    onCreateComment = vi.fn((event) => event.preventDefault());
    onStartEdit = vi.fn();
    onSaveEdit = vi.fn();
    onCancelEdit = vi.fn();
    onDelete = vi.fn();

    isCommentAuthor = vi.fn((comment) => comment.authorUsername === 'john_doe');

    canDeleteComment = vi.fn(() => false);
  });

  const renderSection = (props = {}) => {
    return render(
      <CommentsSection
        comments={comments}
        loading={false}
        error=""
        commentContent=""
        setCommentContent={setCommentContent}
        submittingComment={false}
        onCreateComment={onCreateComment}
        editingCommentId={null}
        editingContent=""
        setEditingContent={setEditingContent}
        onStartEdit={onStartEdit}
        onSaveEdit={onSaveEdit}
        onCancelEdit={onCancelEdit}
        onDelete={onDelete}
        isCommentAuthor={isCommentAuthor}
        canDeleteComment={canDeleteComment}
        {...props}
      />,
    );
  };

  // Rendering

  it('renders the comments section', () => {
    const { container } = renderSection();

    expect(container.querySelector('.comments-section')).toBeInTheDocument();
  });

  it('renders all comments', () => {
    renderSection();

    expect(screen.getByText('First comment')).toBeInTheDocument();

    expect(screen.getByText('Second comment')).toBeInTheDocument();
  });

  it('renders comment authors', () => {
    renderSection();

    expect(screen.getByText('john_doe')).toBeInTheDocument();

    expect(screen.getByText('jane_doe')).toBeInTheDocument();
  });

  it('renders the AddCommentForm', () => {
    renderSection();

    expect(screen.getByPlaceholderText('Add a comment...')).toBeInTheDocument();
  });

  // Loading

  it('displays the loading message when loading', () => {
    renderSection({
      loading: true,
    });

    expect(screen.getByText('Loading comments...')).toBeInTheDocument();
  });

  it('does not display the loading message when not loading', () => {
    renderSection({
      loading: false,
    });

    expect(screen.queryByText('Loading comments...')).not.toBeInTheDocument();
  });

  // Empty state

  it('displays the empty state when there are no comments', () => {
    renderSection({
      comments: [],
    });

    expect(screen.getByText('No comments yet. Start the conversation!')).toBeInTheDocument();
  });

  it('does not display the empty state when comments exist', () => {
    renderSection();

    expect(screen.queryByText('No comments yet. Start the conversation!')).not.toBeInTheDocument();
  });

  it('does not display the empty state while loading', () => {
    renderSection({
      comments: [],
      loading: true,
    });

    expect(screen.queryByText('No comments yet. Start the conversation!')).not.toBeInTheDocument();
  });

  // Errors

  it('displays an error message when an error exists', () => {
    renderSection({
      error: 'Unable to load comments.',
    });

    expect(screen.getByText('Unable to load comments.')).toBeInTheDocument();
  });

  it('applies the feed-error class to the error message', () => {
    const { container } = renderSection({
      error: 'Something went wrong.',
    });

    expect(container.querySelector('.feed-error')).toHaveTextContent('Something went wrong.');
  });

  it('does not display an error message when error is empty', () => {
    renderSection({
      error: '',
    });

    expect(document.querySelector('.feed-error')).not.toBeInTheDocument();
  });

  // Comment permissions

  it('calls isCommentAuthor for each comment', () => {
    renderSection();

    expect(isCommentAuthor).toHaveBeenCalledTimes(2);

    expect(isCommentAuthor).toHaveBeenCalledWith(comments[0]);
    expect(isCommentAuthor).toHaveBeenCalledWith(comments[1]);
  });

  it('calls canDeleteComment for each comment', () => {
    renderSection();

    expect(canDeleteComment).toHaveBeenCalledTimes(2);

    expect(canDeleteComment).toHaveBeenCalledWith(comments[0]);
    expect(canDeleteComment).toHaveBeenCalledWith(comments[1]);
  });

  it('displays Edit for comments authored by the current user', () => {
    renderSection();

    expect(
      screen.getAllByRole('button', {
        name: 'Edit',
      }),
    ).toHaveLength(1);
  });

  it('displays Delete for comments the user can delete', () => {
    canDeleteComment.mockReturnValue(true);

    renderSection();

    expect(
      screen.getAllByRole('button', {
        name: 'Delete',
      }),
    ).toHaveLength(2);
  });

  // Editing

  it('starts editing the selected comment', () => {
    renderSection();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit',
      }),
    );

    expect(onStartEdit).toHaveBeenCalledWith(comments[0]);
  });

  it('passes the correct comment ID when saving', () => {
    renderSection({
      editingCommentId: 1,
      editingContent: 'Updated comment',
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    );

    expect(onSaveEdit).toHaveBeenCalledWith(1);
  });

  it('displays the editing input for the selected comment', () => {
    renderSection({
      editingCommentId: 1,
      editingContent: 'Updated comment',
    });

    expect(screen.getByDisplayValue('Updated comment')).toBeInTheDocument();
  });

  it('does not put other comments into edit mode', () => {
    renderSection({
      editingCommentId: 1,
      editingContent: 'Updated comment',
    });

    expect(screen.getByText('Second comment')).toBeInTheDocument();

    expect(screen.getByDisplayValue('Updated comment')).toBeInTheDocument();
  });

  it('calls setEditingContent when the edit input changes', () => {
    renderSection({
      editingCommentId: 1,
      editingContent: 'Updated comment',
    });

    fireEvent.change(screen.getByDisplayValue('Updated comment'), {
      target: {
        value: 'New comment',
      },
    });

    expect(setEditingContent).toHaveBeenCalledWith('New comment');
  });

  it('calls onCancelEdit when Cancel is clicked', () => {
    renderSection({
      editingCommentId: 1,
      editingContent: 'Updated comment',
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    );

    expect(onCancelEdit).toHaveBeenCalledTimes(1);
  });

  // Deletion

  it('passes the correct comment ID when deleting', () => {
    canDeleteComment.mockReturnValue(true);

    renderSection();

    fireEvent.click(
      screen.getAllByRole('button', {
        name: 'Delete',
      })[0],
    );

    expect(onDelete).toHaveBeenCalledWith(1);
  });

  it('deletes the correct second comment', () => {
    canDeleteComment.mockReturnValue(true);

    renderSection();

    fireEvent.click(
      screen.getAllByRole('button', {
        name: 'Delete',
      })[1],
    );

    expect(onDelete).toHaveBeenCalledWith(2);
  });

  // Add comment form

  it('passes the comment content to AddCommentForm', () => {
    renderSection({
      commentContent: 'New comment',
    });

    expect(screen.getByPlaceholderText('Add a comment...')).toHaveValue('New comment');
  });

  it('calls setCommentContent when the comment input changes', () => {
    renderSection();

    fireEvent.change(screen.getByPlaceholderText('Add a comment...'), {
      target: {
        value: 'New comment',
      },
    });

    expect(setCommentContent).toHaveBeenCalledWith('New comment');
  });

  it('submits a new comment', () => {
    renderSection({
      commentContent: 'New comment',
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Post',
      }),
    );

    expect(onCreateComment).toHaveBeenCalledTimes(1);
  });

  it('disables the Post button while submitting', () => {
    renderSection({
      commentContent: 'New comment',
      submittingComment: true,
    });

    expect(
      screen.getByRole('button', {
        name: 'Posting...',
      }),
    ).toBeDisabled();
  });

  it('disables the Post button when comment content is empty', () => {
    renderSection({
      commentContent: '',
    });

    expect(
      screen.getByRole('button', {
        name: 'Post',
      }),
    ).toBeDisabled();
  });
});
