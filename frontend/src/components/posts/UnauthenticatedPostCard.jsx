import { useState } from 'react';

import PostHeader from './PostHeader';
import PostContent from './PostContent';
import PostActions from './PostActions';

import LoginRequiredModal from '../../components/modals/LoginRequiredModal';

function UnauthenticatedPostCard({ post }) {
    const [modalOpen, setModalOpen] = useState(false);
    const [requestedAction, setRequestedAction] = useState('');

    function requireLogin(action) {
        setRequestedAction(action);
        setModalOpen(true);
    }

    const likesCount = post.likesCount ?? 0;
    const commentsCount = post.commentsCount ?? 0;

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

                <div className="post-engagement-summary">
                    <span>
                        {likesCount}{' '}
                        {likesCount === 1 ? 'like' : 'likes'}
                    </span>

                    <button
                        type="button"
                        onClick={handleComment}
                    >
                        {commentsCount}{' '}
                        {commentsCount === 1
                            ? 'comment'
                            : 'comments'}
                    </button>
                </div>

                <PostActions
                    liked={false}
                    likeLoading={false}
                    onToggleLike={handleLike}
                    onToggleComments={handleComment}
                    commentsOpen={false}
                />

            </article>

            <LoginRequiredModal
                isOpen={modalOpen}
                action={requestedAction}
                onClose={() => setModalOpen(false)}
            />
        </>
    );
}

export default UnauthenticatedPostCard;
