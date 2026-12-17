import { useState } from 'react';

import useLikes from '../../hooks/useLikes';
import useComments from '../../hooks/useComments';

import PostHeader from './PostHeader';
import PostContent from './PostContent';
import PostActions from './PostActions';

import LoginRequiredModal from '../../components/modals/LoginRequiredModal';

function UnauthenticatedPostCard({ post }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [requestedAction, setRequestedAction] = useState('');

  // Get the actual likes count
  const { likesCount, loading: likeLoading } = useLikes(post.id);

  // Get the actual comments count
  const { commentsCount } = useComments(post.id);

  function requireLogin(action) {
    setRequestedAction(action);
    setModalOpen(true);
  }

  function handleLike() {
    requireLogin('like posts');
  }

  function handleComment() {
    requireLogin('comment on posts');
  }

  return (
    <>
      <article className="post-card">
        <PostHeader
          post={post}
          isPostAuthor={false}
          showPostMenu={false}
          onToggleMenu={() => {}}
          onEdit={() => {}}
          onDelete={() => {}}
          postLoading={false}
        />

        <PostContent
          post={post}
          editing={false}
          editContent=""
          setEditContent={() => {}}
          loading={false}
          error=""
          onSave={() => {}}
          onCancel={() => {}}
        />

        {/* Likes and comments counts */}
        <div className="post-engagement-summary">
          <span>
            {likesCount ?? 0} {(likesCount ?? 0) === 1 ? 'like' : 'likes'}
          </span>

          <button type="button" onClick={handleComment}>
            {commentsCount ?? 0} {(commentsCount ?? 0) === 1 ? 'comment' : 'comments'}
          </button>
        </div>

        {/* Actions require login */}
        <PostActions
          liked={false}
          likeLoading={likeLoading}
          onToggleLike={handleLike}
          onToggleComments={handleComment}
          commentsOpen={false}
        />
      </article>

      <LoginRequiredModal
        isOpen={modalOpen}
        action={requestedAction}
        onClose={() => setModalOpen(false)}
        onLogin={() => {
          setModalOpen(false);
        }}
      />
    </>
  );
}

export default UnauthenticatedPostCard;
