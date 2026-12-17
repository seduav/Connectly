import { useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';

import Avatar from '../components/common/Avatar';
import { getInitials } from '../utils/userUtils';

import { getProfileRoute } from '../constants/routeConstants';

function Explore() {
  const { suggestions = [], posts = [] } = useOutletContext();

  useEffect(() => {
    document.title = 'Explore | Connectly';
  }, []);

  return (
    <section className="page-section">
      <div className="welcome-heading">
        <div>
          <span className="welcome-label">DISCOVER</span>

          <h1>Explore Connectly ✦</h1>

          <p>Discover people and new communities.</p>
        </div>
      </div>

      <div className="suggestions-list explore-list">
        {suggestions.map((person) => {
          const postCount = posts.filter((post) => post.authorUsername === person.username).length;

          return (
            <Link
              to={getProfileRoute(person.username)}
              className="suggestion explore-suggestion"
              key={person.username}
            >
              <Avatar
                initials={getInitials(person.firstName, person.lastName)}
                profilePictureUrl={person.profilePictureUrl}
                color="lavender"
              />

              <div className="suggestion-info explore-user-info">
                <strong>{person.username}</strong>

                <span>
                  {person.firstName} {person.lastName}
                </span>
              </div>

              <div className="explore-post-count">
                <strong>{postCount}</strong>
                <span>{postCount === 1 ? ' Post' : ' Posts'}</span>
              </div>
            </Link>
          );
        })}

        {suggestions.length === 0 && <p>No suggestions available.</p>}
      </div>
    </section>
  );
}

export default Explore;
