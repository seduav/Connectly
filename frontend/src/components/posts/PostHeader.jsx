import { Link } from 'react-router-dom';

import Avatar from '../common/Avatar';
import PostMenu from './PostMenu';

import { getInitials } from '../../utils/userUtils';
import { getProfileRoute } from '../../constants/routeConstants';
import { APP_CONFIG } from '../../constants/appConstants';

import { formatPostDate, hasBeenEdited } from '../../utils/dateUtils';

function PostHeader({
  post,
  isPostAuthor,
  showPostMenu,
  onToggleMenu,
  onEdit,
  onDelete,
  postLoading,
}) {
  return (
    <div className="post-header">
      <Link
        to={getProfileRoute(post.authorUsername)}
        className="post-avatar-link"
        style={{
          display: 'flex',
          alignItems: 'center',
          textDecoration: 'none',
          color: 'inherit',
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        <Avatar
          initials={getInitials(post.authorUsername) || APP_CONFIG.DEFAULT_AVATAR_INITIALS}
          profilePictureUrl={post.authorProfilePictureUrl}
          color="lavender"
        />
      </Link>

      <div className="post-author">
        <strong>{post.authorUsername}</strong>

        <span className="post-date">
          {formatPostDate(post.createdAt)}

          {hasBeenEdited(post.createdAt, post.updatedAt) && (
            <span className="edited-indicator">· Edited</span>
          )}
        </span>
      </div>

      {isPostAuthor && (
        <PostMenu
          show={showPostMenu}
          onToggle={onToggleMenu}
          onEdit={onEdit}
          onDelete={onDelete}
          loading={postLoading}
        />
      )}
    </div>
  );
}

export default PostHeader;
