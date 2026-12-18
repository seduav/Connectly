import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';

import PostCard from './PostCard';

import postService from '../../services/postService';
import useLikes from '../../hooks/useLikes';
import useComments from '../../hooks/useComments';
import { getErrorMessage } from '../../utils/errorUtils';

vi.mock('../../services/postService', () => ({
  default: {
    updatePost: vi.fn(),
    deletePost: vi.fn(),
    uploadPostImages: vi.fn(),
    deletePostImage: vi.fn(),
  },
}));

vi.mock('../../hooks/useLikes', () => ({
  default: vi.fn(),
}));

vi.mock('../../hooks/useComments', () => ({
  default: vi.fn(),
}));

vi.mock('../../utils/errorUtils', () => ({
  getErrorMessage: vi.fn((error, fallback) => fallback),
}));

vi.mock('./PostHeader', () => ({
  default: ({ post, isPostAuthor, onEdit, onDelete, showPostMenu, onToggleMenu }) => (
    <div>
      <span>{post.authorUsername}</span>

      {isPostAuthor && (
        <>
          <button onClick={onToggleMenu}>Menu</button>

          {showPostMenu && (
            <>
              <button onClick={onEdit}>Edit post</button>
              <button onClick={onDelete}>Delete post</button>
            </>
          )}
        </>
      )}
    </div>
  ),
}));

vi.mock('./PostContent', () => ({
  default: ({
    post,
    editing,
    editContent,
    setEditContent,
    onSave,
    onCancel,
    error,
    loading,
    onSelectImages,
    onDeleteExistingImage,
  }) => (
    <div>
      {editing ? (
        <>
          <textarea
            aria-label="Edit post content"
            value={editContent}
            onChange={(event) => setEditContent(event.target.value)}
            disabled={loading}
          />

          <button onClick={onSave}>Save changes</button>
          <button onClick={onCancel}>Cancel edit</button>

          <button
            onClick={() =>
              onSelectImages([
                new File(['image'], 'photo.png', {
                  type: 'image/png',
                }),
              ])
            }
          >
            Select image
          </button>

          <button onClick={() => onDeleteExistingImage(10)}>Remove existing image</button>
        </>
      ) : (
        <p>{post.content}</p>
      )}

      {error && <p role="alert">{error}</p>}
    </div>
  ),
}));

vi.mock('./PostActions', () => ({
  default: ({ liked, likeLoading, onToggleLike, onToggleComments, commentsOpen }) => (
    <div>
      <button onClick={onToggleLike} disabled={likeLoading}>
        {liked ? 'Liked' : 'Like'}
      </button>

      <button onClick={onToggleComments}>{commentsOpen ? 'Hide comments' : 'Comment'}</button>
    </div>
  ),
}));

vi.mock('./CommentsSection', () => ({
  default: ({
    comments,
    loading,
    error,
    commentContent,
    setCommentContent,
    onCreateComment,
    editingCommentId,
    editingContent,
    setEditingContent,
    onStartEdit,
    onSaveEdit,
    onCancelEdit,
    onDelete,
  }) => (
    <div>
      {loading && <p>Loading comments...</p>}

      {error && <p>{error}</p>}

      {comments.map((comment) => (
        <div key={comment.id}>
          <span>{comment.content}</span>

          <button onClick={() => onStartEdit(comment)}>Edit comment</button>

          <button onClick={() => onSaveEdit(comment.id)}>Save comment</button>

          <button onClick={onCancelEdit}>Cancel comment</button>

          <button onClick={() => onDelete(comment.id)}>Delete comment</button>
        </div>
      ))}

      {editingCommentId !== null && (
        <input
          aria-label="Edit comment"
          value={editingContent}
          onChange={(event) => setEditingContent(event.target.value)}
        />
      )}

      <form onSubmit={onCreateComment}>
        <input
          aria-label="New comment"
          value={commentContent}
          onChange={(event) => setCommentContent(event.target.value)}
        />

        <button type="submit">Post comment</button>
      </form>
    </div>
  ),
}));

describe('PostCard', () => {
  let post;
  let user;
  let onPostUpdated;
  let onPostDeleted;

  let toggleLike;
  let loadComments;
  let createComment;
  let updateComment;
  let deleteComment;

  beforeEach(() => {
    vi.clearAllMocks();

    cleanup();

    post = {
      id: 1,
      content: 'Hello Connectly!',
      authorUsername: 'johnsmith',
      images: [],
    };

    user = {
      username: 'johnsmith',
    };

    onPostUpdated = vi.fn().mockResolvedValue(undefined);
    onPostDeleted = vi.fn().mockResolvedValue(undefined);

    toggleLike = vi.fn();

    loadComments = vi.fn().mockResolvedValue(undefined);

    createComment = vi.fn().mockResolvedValue({
      id: 10,
    });

    updateComment = vi.fn().mockResolvedValue({
      id: 10,
    });

    deleteComment = vi.fn().mockResolvedValue(undefined);

    useLikes.mockReturnValue({
      liked: false,
      likesCount: 5,
      loading: false,
      toggleLike,
    });

    useComments.mockReturnValue({
      comments: [
        {
          id: 10,
          content: 'Great post!',
          authorUsername: 'johnsmith',
        },
      ],
      commentsCount: 1,
      loading: false,
      submitting: false,
      error: '',
      loadComments,
      createComment,
      updateComment,
      deleteComment,
    });

    postService.updatePost.mockResolvedValue({});
    postService.deletePost.mockResolvedValue({});
    postService.uploadPostImages.mockResolvedValue({});
    postService.deletePostImage.mockResolvedValue({});

    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const renderPostCard = (postOverrides = {}, userOverride = user) => {
    return render(
      <PostCard
        post={{ ...post, ...postOverrides }}
        user={userOverride}
        onPostUpdated={onPostUpdated}
        onPostDeleted={onPostDeleted}
      />,
    );
  };

  // Initial rendering

  it('renders the post card', () => {
    renderPostCard();

    expect(screen.getByRole('article')).toBeInTheDocument();

    expect(screen.getByText('Hello Connectly!')).toBeInTheDocument();
  });

  it('renders the post author', () => {
    renderPostCard();

    expect(screen.getByText('johnsmith')).toBeInTheDocument();
  });

  it('renders the likes count', () => {
    renderPostCard();

    expect(screen.getByText('5 likes')).toBeInTheDocument();
  });

  it('renders singular like count', () => {
    useLikes.mockReturnValue({
      liked: false,
      likesCount: 1,
      loading: false,
      toggleLike,
    });

    renderPostCard();

    expect(screen.getByText('1 like')).toBeInTheDocument();
  });

  it('renders the comments count', () => {
    renderPostCard();

    expect(screen.getByText('1 comment')).toBeInTheDocument();
  });

  it('renders plural comments count', () => {
    useComments.mockReturnValue({
      comments: [],
      commentsCount: 5,
      loading: false,
      submitting: false,
      error: '',
      loadComments,
      createComment,
      updateComment,
      deleteComment,
    });

    renderPostCard();

    expect(screen.getByText('5 comments')).toBeInTheDocument();
  });

  it('adds own-post class when the current user is the author', () => {
    renderPostCard();

    expect(screen.getByRole('article')).toHaveClass('own-post');
  });

  it('does not add own-post class for another user post', () => {
    renderPostCard({}, { username: 'anotheruser' });

    expect(screen.getByRole('article')).not.toHaveClass('own-post');
  });

  it('does not render post menu for another user', () => {
    renderPostCard({}, { username: 'anotheruser' });

    expect(
      screen.queryByRole('button', {
        name: 'Menu',
      }),
    ).not.toBeInTheDocument();
  });

  // Likes

  it('calls toggleLike when the like button is clicked', () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Like',
      }),
    );

    expect(toggleLike).toHaveBeenCalledTimes(1);
  });

  it('displays Liked when the post is liked', () => {
    useLikes.mockReturnValue({
      liked: true,
      likesCount: 6,
      loading: false,
      toggleLike,
    });

    renderPostCard();

    expect(
      screen.getByRole('button', {
        name: 'Liked',
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('6 likes')).toBeInTheDocument();
  });

  it('disables the like button while like request is loading', () => {
    useLikes.mockReturnValue({
      liked: false,
      likesCount: 5,
      loading: true,
      toggleLike,
    });

    renderPostCard();

    expect(
      screen.getByRole('button', {
        name: 'Like',
      }),
    ).toBeDisabled();
  });

  // Comments

  it('opens comments when the comment button is clicked', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    expect(
      screen.getByRole('button', {
        name: 'Hide comments',
      }),
    ).toBeInTheDocument();

    expect(loadComments).toHaveBeenCalledTimes(1);
  });

  it('opens comments from the comments count button', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: '1 comment',
      }),
    );

    await waitFor(() => {
      expect(loadComments).toHaveBeenCalledTimes(1);
    });
  });

  it('closes comments when the toggle button is clicked again', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Hide comments',
      }),
    );

    expect(
      screen.queryByRole('button', {
        name: 'Post comment',
      }),
    ).not.toBeInTheDocument();
  });

  it('does not reload comments when closing them', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    await waitFor(() => {
      expect(loadComments).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Hide comments',
      }),
    );

    expect(loadComments).toHaveBeenCalledTimes(1);
  });

  it('displays comments when the comments section is opened', () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    expect(screen.getByText('Great post!')).toBeInTheDocument();
  });

  // Creating comments

  it('creates a comment with trimmed content', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    fireEvent.change(
      screen.getByRole('textbox', {
        name: 'New comment',
      }),
      {
        target: {
          value: '  Nice post!  ',
        },
      },
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Post comment',
      }),
    );

    await waitFor(() => {
      expect(createComment).toHaveBeenCalledWith('Nice post!');
    });
  });

  it('clears comment content after successful creation', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    const input = screen.getByRole('textbox', {
      name: 'New comment',
    });

    fireEvent.change(input, {
      target: {
        value: 'New comment',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Post comment',
      }),
    );

    await waitFor(() => {
      expect(input).toHaveValue('');
    });
  });

  it('does not create an empty comment', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Post comment',
      }),
    );

    expect(createComment).not.toHaveBeenCalled();
  });

  it('does not create a comment while another submission is in progress', async () => {
    useComments.mockReturnValue({
      comments: [],
      commentsCount: 0,
      loading: false,
      submitting: true,
      error: '',
      loadComments,
      createComment,
      updateComment,
      deleteComment,
    });

    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    const input = screen.getByRole('textbox', {
      name: 'New comment',
    });

    fireEvent.change(input, {
      target: {
        value: 'Another comment',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Post comment',
      }),
    );

    expect(createComment).not.toHaveBeenCalled();
  });

  it('does not clear comment content when creation fails', async () => {
    createComment.mockResolvedValue(null);

    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    const input = screen.getByRole('textbox', {
      name: 'New comment',
    });

    fireEvent.change(input, {
      target: {
        value: 'Failed comment',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Post comment',
      }),
    );

    await waitFor(() => {
      expect(input).toHaveValue('Failed comment');
    });
  });

  // Editing comments

  it('starts editing a comment', () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit comment',
      }),
    );

    expect(
      screen.getByRole('textbox', {
        name: 'Edit comment',
      }),
    ).toHaveValue('Great post!');
  });

  it('updates a comment with trimmed content', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit comment',
      }),
    );

    const input = screen.getByRole('textbox', {
      name: 'Edit comment',
    });

    fireEvent.change(input, {
      target: {
        value: '  Updated comment  ',
      },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save comment',
      }),
    );

    await waitFor(() => {
      expect(updateComment).toHaveBeenCalledWith(10, 'Updated comment');
    });
  });

  it('exits comment editing after a successful update', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit comment',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save comment',
      }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole('textbox', {
          name: 'Edit comment',
        }),
      ).not.toBeInTheDocument();
    });
  });

  it('does not update an empty comment', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit comment',
      }),
    );

    fireEvent.change(
      screen.getByRole('textbox', {
        name: 'Edit comment',
      }),
      {
        target: {
          value: '   ',
        },
      },
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save comment',
      }),
    );

    expect(updateComment).not.toHaveBeenCalled();
  });

  it('cancels comment editing', () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit comment',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Cancel comment',
      }),
    );

    expect(
      screen.queryByRole('textbox', {
        name: 'Edit comment',
      }),
    ).not.toBeInTheDocument();
  });

  it('does not exit editing when comment update fails', async () => {
    updateComment.mockResolvedValue(null);

    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit comment',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save comment',
      }),
    );

    expect(
      screen.getByRole('textbox', {
        name: 'Edit comment',
      }),
    ).toBeInTheDocument();
  });

  // Deleting comments

  it('deletes a comment after confirmation', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Delete comment',
      }),
    );

    await waitFor(() => {
      expect(deleteComment).toHaveBeenCalledWith(10);
    });

    expect(window.confirm).toHaveBeenCalledWith('Delete this comment?');
  });

  it('does not delete a comment when confirmation is cancelled', async () => {
    window.confirm.mockReturnValue(false);

    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Comment',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Delete comment',
      }),
    );

    expect(deleteComment).not.toHaveBeenCalled();
  });

  // Post editing

  it('opens the post menu', () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    expect(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    ).toBeInTheDocument();
  });

  it('closes the post menu after selecting edit', () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    );

    expect(
      screen.queryByRole('button', {
        name: 'Edit post',
      }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole('textbox', {
        name: 'Edit post content',
      }),
    ).toHaveValue('Hello Connectly!');
  });

  it('allows editing the post content', () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    );

    fireEvent.change(
      screen.getByRole('textbox', {
        name: 'Edit post content',
      }),
      {
        target: {
          value: 'Updated post',
        },
      },
    );

    expect(
      screen.getByRole('textbox', {
        name: 'Edit post content',
      }),
    ).toHaveValue('Updated post');
  });

  it('updates the post with trimmed content', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    );

    fireEvent.change(
      screen.getByRole('textbox', {
        name: 'Edit post content',
      }),
      {
        target: {
          value: '  Updated post  ',
        },
      },
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save changes',
      }),
    );

    await waitFor(() => {
      expect(postService.updatePost).toHaveBeenCalledWith(1, 'Updated post');
    });

    expect(onPostUpdated).toHaveBeenCalledTimes(1);
  });

  it('closes editing after a successful post update', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save changes',
      }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole('textbox', {
          name: 'Edit post content',
        }),
      ).not.toBeInTheDocument();
    });
  });

  it('does not update an empty post', async () => {
    renderPostCard();

    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    );

    fireEvent.change(
      screen.getByRole('textbox', {
        name: 'Edit post content',
      }),
      {
        target: {
          value: '   ',
        },
      },
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save changes',
      }),
    );

    expect(postService.updatePost).not.toHaveBeenCalled();
  });

  it('cancels post editing', () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    );

    fireEvent.change(
      screen.getByRole('textbox', {
        name: 'Edit post content',
      }),
      {
        target: {
          value: 'Temporary content',
        },
      },
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Cancel edit',
      }),
    );

    expect(
      screen.queryByRole('textbox', {
        name: 'Edit post content',
      }),
    ).not.toBeInTheDocument();

    expect(screen.getByText('Hello Connectly!')).toBeInTheDocument();
  });

  // Image selection and upload

  it('uploads selected images when updating a post', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Select image',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save changes',
      }),
    );

    await waitFor(() => {
      expect(postService.uploadPostImages).toHaveBeenCalledWith(
        1,
        expect.arrayContaining([
          expect.objectContaining({
            name: 'photo.png',
          }),
        ]),
      );
    });
  });

  it('does not upload images when none are selected', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save changes',
      }),
    );

    await waitFor(() => {
      expect(onPostUpdated).toHaveBeenCalled();
    });

    expect(postService.uploadPostImages).not.toHaveBeenCalled();
  });

  it('does not refresh posts if post update fails', async () => {
    postService.updatePost.mockRejectedValue(new Error('Update failed'));

    vi.spyOn(console, 'error').mockImplementation(() => {});

    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save changes',
      }),
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Unable to update your post.');
    });

    expect(onPostUpdated).not.toHaveBeenCalled();
  });

  // Deleting existing images

  it('deletes an existing image after confirmation', async () => {
    post.images = [
      {
        id: 10,
        imageUrl: 'https://example.com/image.png',
      },
    ];

    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove existing image',
      }),
    );

    await waitFor(() => {
      expect(postService.deletePostImage).toHaveBeenCalledWith(1, 10);
    });

    expect(window.confirm).toHaveBeenCalledWith('Remove this image from your post?');

    expect(onPostUpdated).toHaveBeenCalled();
  });

  it('does not delete an image when confirmation is cancelled', async () => {
    window.confirm.mockReturnValue(false);

    post.images = [
      {
        id: 10,
        imageUrl: 'https://example.com/image.png',
      },
    ];

    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove existing image',
      }),
    );

    expect(postService.deletePostImage).not.toHaveBeenCalled();
  });

  it('displays an error when deleting an image fails', async () => {
    postService.deletePostImage.mockRejectedValue(new Error('Delete failed'));

    vi.spyOn(console, 'error').mockImplementation(() => {});

    post.images = [
      {
        id: 10,
        imageUrl: 'https://example.com/image.png',
      },
    ];

    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove existing image',
      }),
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Unable to remove this image.');
    });
  });

  // Post deletion

  it('deletes the post after confirmation', async () => {
    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Delete post',
      }),
    );

    await waitFor(() => {
      expect(postService.deletePost).toHaveBeenCalledWith(1);
    });

    expect(window.confirm).toHaveBeenCalledWith('Are you sure you want to delete this post?');

    expect(onPostDeleted).toHaveBeenCalledTimes(1);
  });

  it('does not delete the post when confirmation is cancelled', async () => {
    window.confirm.mockReturnValue(false);

    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Delete post',
      }),
    );

    expect(postService.deletePost).not.toHaveBeenCalled();
    expect(onPostDeleted).not.toHaveBeenCalled();
  });

  it('displays an error when deleting the post fails', async () => {
    postService.deletePost.mockRejectedValue(new Error('Delete failed'));

    vi.spyOn(console, 'error').mockImplementation(() => {});

    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Delete post',
      }),
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Unable to delete your post.');
    });

    expect(onPostDeleted).not.toHaveBeenCalled();
  });

  // Error handling

  it('uses getErrorMessage when post update fails', async () => {
    const error = new Error('Server error');

    postService.updatePost.mockRejectedValue(error);

    vi.spyOn(console, 'error').mockImplementation(() => {});

    renderPostCard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit post',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save changes',
      }),
    );

    await waitFor(() => {
      expect(getErrorMessage).toHaveBeenCalledWith(error, 'Unable to update your post.');
    });
  });

  // Optional callbacks

  it('does not throw when onPostUpdated is not provided', async () => {
    render(<PostCard post={post} user={user} />);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Delete post',
      }),
    );

    await waitFor(() => {
      expect(postService.deletePost).toHaveBeenCalled();
    });
  });

  it('does not throw when onPostDeleted is not provided', async () => {
    render(<PostCard post={post} user={user} />);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Menu',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Delete post',
      }),
    );

    await waitFor(() => {
      expect(postService.deletePost).toHaveBeenCalled();
    });
  });
});
