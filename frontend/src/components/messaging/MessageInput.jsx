import { useState } from 'react';

function MessageInput({ onSend, sending }) {
  const [content, setContent] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    if (!content.trim() || sending) return;

    const message = content;
    setContent('');

    try {
      await onSend(message);
    } catch {
      setContent(message);
    }
  }

  return (
    <form className="message-input-form" onSubmit={handleSubmit}>
      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Write a message..."
        maxLength={2000}
        rows={1}
        disabled={sending}
        aria-label="Write a message"
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form.requestSubmit();
          }
        }}
      />

      <span className="message-character-count">{content.length}/2000</span>

      <button type="submit" disabled={!content.trim() || sending} aria-label="Send message">
        {sending ? 'Sending...' : '➤'}
      </button>
    </form>
  );
}

export default MessageInput;
