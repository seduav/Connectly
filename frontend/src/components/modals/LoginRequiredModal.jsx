import { Link } from 'react-router-dom';

import { ROUTES } from '../../constants/routeConstants';

import './LoginRequiredModal.css';

function LoginRequiredModal({
                                isOpen,
                                onClose,
                                action = 'perform this action',
                            }) {
    if (!isOpen) return null;

    return (
        <div
            className="login-modal-overlay"
            onClick={onClose}
        >
            <div
                className="login-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="login-modal-title"
                onClick={(event) => event.stopPropagation()}
            >
                <button
                    type="button"
                    className="login-modal-close"
                    onClick={onClose}
                    aria-label="Close dialog"
                >
                    ×
                </button>

                <div className="login-modal-icon">
                    ✦
                </div>

                <h2 id="login-modal-title">
                    Join the conversation!
                </h2>

                <p>
                    You need to be logged in to {action}.
                    Sign in or create an account to connect
                    with the Connectly community.
                </p>

                <div className="login-modal-actions">
                    <Link
                        to={ROUTES.LOGIN}
                        className="modal-login-button"
                    >
                        Sign in
                    </Link>

                    <Link
                        to={ROUTES.REGISTER}
                        className="modal-register-button"
                    >
                        Create account
                    </Link>
                </div>

                <button
                    type="button"
                    className="modal-cancel"
                    onClick={onClose}
                >
                    Maybe later
                </button>
            </div>
        </div>
    );
}

export default LoginRequiredModal;
