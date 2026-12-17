import { useState } from 'react';

function Avatar({ initials, color = 'lavender', size = 'normal', profilePictureUrl }) {
  const [failedImageUrl, setFailedImageUrl] = useState(null);

  const showImage = profilePictureUrl && failedImageUrl !== profilePictureUrl;

  return (
    <div className={`avatar avatar-${color} avatar-${size}`}>
      {showImage && (
        <img
          src={profilePictureUrl}
          alt="Profile"
          className="avatar-image"
          onError={() => setFailedImageUrl(profilePictureUrl)}
        />
      )}

      {!showImage && <span className="avatar-initials">{initials || '?'}</span>}
    </div>
  );
}

export default Avatar;
