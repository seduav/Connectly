import { describe, it, expect, vi, beforeEach } from 'vitest';

import { render, screen, fireEvent } from '@testing-library/react';

import CommentItem from './CommentItem';

describe('CommentItem', () => {
  let comment;
  let setEditingContent;
  let onStartEdit;
  let onSaveEdit;
  let onCancelEdit;
  let onDelete;

  beforeEach(() => {
    comment = {
      id: 1,
      authorUsername: 'john_doe',
      content: 'This is a test comment.',
    };

    setEditingContent = vi.fn();
    onStartEdit = vi.fn();
    onSaveEdit = vi.fn();
    onCancelEdit = vi.fn();
    onDelete = vi.fn();
  });

  const renderComment = (props = {}) => {
    return render(
      <CommentItem
        comment={comment}
        isAuthor={false}
        canDelete={false}
        editing={false}
        editingContent=""
        setEditingContent={setEditingContent}
        onStartEdit={onStartEdit}
        onSaveEdit={onSaveEdit}
        onCancelEdit={onCancelEdit}
        onDelete={onDelete}
        {...props}
      />,
    );
  };

  // Rendering

  it('renders the comment item', () => {
    const { container } = renderComment();

    expect(container.querySelector('.comment-item')).toBeInTheDocument();
  });

  it('renders the comment author', () => {
    renderComment();

    expect(screen.getByText('john_doe')).toBeInTheDocument();
  });

  it('renders the comment content', () => {
    renderComment();

    expect(screen.getByText('This is a test comment.')).toBeInTheDocument();
  });

  it('renders the comment details container', () => {
    const { container } = renderComment();

    expect(container.querySelector('.comment-details')).toBeInTheDocument();
  });

  // Edit permissions

  it('does not display Edit when the user is not the author', () => {
    renderComment({
      isAuthor: false,
    });

    expect(
      screen.queryByRole('button', {
        name: 'Edit',
      }),
    ).not.toBeInTheDocument();
  });

  it('displays Edit when the user is the author', () => {
    renderComment({
      isAuthor: true,
    });

    expect(
      screen.getByRole('button', {
        name: 'Edit',
      }),
    ).toBeInTheDocument();
  });

  it('calls onStartEdit when Edit is clicked', () => {
    renderComment({
      isAuthor: true,
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit',
      }),
    );

    expect(onStartEdit).toHaveBeenCalledTimes(1);
  });

  // Editing

  it('displays an input when editing is enabled', () => {
    renderComment({
      editing: true,
      isAuthor: true,
      editingContent: 'Updated comment',
    });

    expect(screen.getByDisplayValue('Updated comment')).toBeInTheDocument();
  });

  it('does not display the normal comment text while editing', () => {
    renderComment({
      editing: true,
      isAuthor: true,
      editingContent: 'Updated comment',
    });

    expect(screen.queryByText('This is a test comment.')).not.toBeInTheDocument();
  });

  it('calls setEditingContent when editing input changes', () => {
    renderComment({
      editing: true,
      isAuthor: true,
    });

    fireEvent.change(screen.getByDisplayValue(''), {
      target: {
        value: 'Updated comment',
      },
    });

    expect(setEditingContent).toHaveBeenCalledWith('Updated comment');
  });

  it('displays the Save button while editing', () => {
    renderComment({
      editing: true,
      isAuthor: true,
      editingContent: 'Updated comment',
    });

    expect(
      screen.getByRole('button', {
        name: 'Save',
      }),
    ).toBeInTheDocument();
  });

  it('displays the Cancel button while editing', () => {
    renderComment({
      editing: true,
      isAuthor: true,
    });

    expect(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    ).toBeInTheDocument();
  });

  it('calls onSaveEdit when Save is clicked', () => {
    renderComment({
      editing: true,
      isAuthor: true,
      editingContent: 'Updated comment',
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    );

    expect(onSaveEdit).toHaveBeenCalledTimes(1);
  });

  it('disables Save when editing content is empty', () => {
    renderComment({
      editing: true,
      isAuthor: true,
      editingContent: '',
    });

    expect(
      screen.getByRole('button', {
        name: 'Save',
      }),
    ).toBeDisabled();
  });

  it('disables Save when editing content contains only whitespace', () => {
    renderComment({
      editing: true,
      isAuthor: true,
      editingContent: '   ',
    });

    expect(
      screen.getByRole('button', {
        name: 'Save',
      }),
    ).toBeDisabled();
  });

  it('enables Save when editing content is provided', () => {
    renderComment({
      editing: true,
      isAuthor: true,
      editingContent: 'Updated comment',
    });

    expect(
      screen.getByRole('button', {
        name: 'Save',
      }),
    ).toBeEnabled();
  });

  it('calls onCancelEdit when Cancel is clicked', () => {
    renderComment({
      editing: true,
      isAuthor: true,
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    );

    expect(onCancelEdit).toHaveBeenCalledTimes(1);
  });

  it('does not display Edit while editing', () => {
    renderComment({
      editing: true,
      isAuthor: true,
    });

    expect(
      screen.queryByRole('button', {
        name: 'Edit',
      }),
    ).not.toBeInTheDocument();
  });

  // Delete permissions

  it('does not display Delete when the user cannot delete', () => {
    renderComment({
      canDelete: false,
    });

    expect(
      screen.queryByRole('button', {
        name: 'Delete',
      }),
    ).not.toBeInTheDocument();
  });

  it('displays Delete when the user can delete', () => {
    renderComment({
      canDelete: true,
    });

    expect(
      screen.getByRole('button', {
        name: 'Delete',
      }),
    ).toBeInTheDocument();
  });

  it('calls onDelete when Delete is clicked', () => {
    renderComment({
      canDelete: true,
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Delete',
      }),
    );

    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('allows a user who is both author and moderator to edit and delete', () => {
    renderComment({
      isAuthor: true,
      canDelete: true,
    });

    expect(
      screen.getByRole('button', {
        name: 'Edit',
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', {
        name: 'Delete',
      }),
    ).toBeInTheDocument();
  });

  it('allows a non-author moderator to delete without editing', () => {
    renderComment({
      isAuthor: false,
      canDelete: true,
    });

    expect(
      screen.getByRole('button', {
        name: 'Delete',
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('button', {
        name: 'Edit',
      }),
    ).not.toBeInTheDocument();
  });

  it('does not render comment controls without permissions', () => {
    const { container } = renderComment({
      isAuthor: false,
      canDelete: false,
    });

    expect(container.querySelector('.comment-controls')).not.toBeInTheDocument();
  });
});
