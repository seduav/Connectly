import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import MessageInput from './MessageInput';

describe('MessageInput', () => {
  const defaultProps = {
    onSend: vi.fn().mockResolvedValue(undefined),
    sending: false,
  };

  function renderInput(props = {}) {
    return render(<MessageInput {...defaultProps} {...props} />);
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders the message textarea', () => {
      renderInput();

      expect(screen.getByRole('textbox', { name: 'Write a message' })).toBeInTheDocument();
    });

    it('renders the send button', () => {
      renderInput();

      expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument();
    });

    it('renders the character counter initially', () => {
      renderInput();

      expect(screen.getByText('0/2000')).toBeInTheDocument();
    });

    it('renders the correct placeholder', () => {
      renderInput();

      expect(screen.getByPlaceholderText('Write a message...')).toBeInTheDocument();
    });

    it('renders the textarea with maximum length of 2000', () => {
      renderInput();

      expect(screen.getByRole('textbox')).toHaveAttribute('maxLength', '2000');
    });

    it('renders the textarea with one row', () => {
      renderInput();

      expect(screen.getByRole('textbox')).toHaveAttribute('rows', '1');
    });
  });

  describe('Input functionality', () => {
    it('updates the textarea when typing', async () => {
      const user = userEvent.setup();

      renderInput();

      const textarea = screen.getByRole('textbox');

      await user.type(textarea, 'Hello world');

      expect(textarea).toHaveValue('Hello world');
    });

    it('updates the character counter when typing', async () => {
      const user = userEvent.setup();

      renderInput();

      await user.type(screen.getByRole('textbox'), 'Hello');

      expect(screen.getByText('5/2000')).toBeInTheDocument();
    });

    it('updates the character counter when text is deleted', async () => {
      const user = userEvent.setup();

      renderInput();

      const textarea = screen.getByRole('textbox');

      await user.type(textarea, 'Hello');
      await user.clear(textarea);

      expect(screen.getByText('0/2000')).toBeInTheDocument();
    });

    it('allows multiline text when using Shift+Enter', async () => {
      const user = userEvent.setup();

      renderInput();

      const textarea = screen.getByRole('textbox');

      await user.type(textarea, 'Hello{shift>}{enter}{/shift}World');

      expect(textarea).toHaveValue('Hello\nWorld');
    });

    it('does not exceed the maximum character length', async () => {
      const user = userEvent.setup();

      renderInput();

      const textarea = screen.getByRole('textbox');

      await user.click(textarea);
      await user.paste('a'.repeat(2001));

      expect(textarea.value).toHaveLength(2000);
    });
  });

  describe('Send button', () => {
    it('is disabled when the input is empty', () => {
      renderInput();

      expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
    });

    it('is enabled when text is entered', async () => {
      const user = userEvent.setup();

      renderInput();

      await user.type(screen.getByRole('textbox'), 'Hello');

      expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled();
    });

    it('is disabled when the input contains only spaces', async () => {
      const user = userEvent.setup();

      renderInput();

      await user.type(screen.getByRole('textbox'), '   ');

      expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
    });

    it('displays sending text when sending is true', () => {
      renderInput({ sending: true });

      expect(screen.getByRole('button', { name: 'Send message' })).toHaveTextContent('Sending...');
    });

    it('disables the send button when sending is true', () => {
      renderInput({ sending: true });

      expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
    });

    it('disables the textarea when sending is true', () => {
      renderInput({ sending: true });

      expect(screen.getByRole('textbox')).toBeDisabled();
    });
  });

  describe('Message submission', () => {
    it('calls onSend with the entered message', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn().mockResolvedValue(undefined);

      renderInput({ onSend });

      await user.type(screen.getByRole('textbox'), 'Hello world');

      await user.click(screen.getByRole('button', { name: 'Send message' }));

      expect(onSend).toHaveBeenCalledWith('Hello world');
    });

    it('clears the textarea after successful submission', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn().mockResolvedValue(undefined);

      renderInput({ onSend });

      const textarea = screen.getByRole('textbox');

      await user.type(textarea, 'Hello world');

      await user.click(screen.getByRole('button', { name: 'Send message' }));

      expect(textarea).toHaveValue('');

      expect(screen.getByText('0/2000')).toBeInTheDocument();
    });

    it('does not send an empty message', () => {
      const onSend = vi.fn();

      renderInput({ onSend });

      fireEvent.submit(screen.getByRole('textbox').closest('form'));

      expect(onSend).not.toHaveBeenCalled();
    });

    it('does not send a message containing only spaces', async () => {
      const onSend = vi.fn();

      renderInput({ onSend });

      fireEvent.change(screen.getByRole('textbox'), {
        target: { value: '   ' },
      });

      fireEvent.submit(screen.getByRole('textbox').closest('form'));

      expect(onSend).not.toHaveBeenCalled();
    });

    it('does not send a message while already sending', () => {
      const onSend = vi.fn();

      renderInput({
        onSend,
        sending: true,
      });

      fireEvent.change(screen.getByRole('textbox'), {
        target: { value: 'Hello' },
      });

      fireEvent.submit(screen.getByRole('textbox').closest('form'));

      expect(onSend).not.toHaveBeenCalled();
    });

    it('restores the message when sending fails', async () => {
      const user = userEvent.setup();

      const onSend = vi.fn().mockRejectedValue(new Error('Failed to send'));

      renderInput({ onSend });

      const textarea = screen.getByRole('textbox');

      await user.type(textarea, 'Hello world');

      await user.click(screen.getByRole('button', { name: 'Send message' }));

      await waitFor(() => {
        expect(textarea).toHaveValue('Hello world');
      });
    });

    it('does not restore the message before submission', () => {
      renderInput();

      expect(screen.getByRole('textbox')).toHaveValue('');
    });
  });

  describe('Keyboard functionality', () => {
    it('submits the message when Enter is pressed', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn().mockResolvedValue(undefined);

      renderInput({ onSend });

      const textarea = screen.getByRole('textbox');

      await user.type(textarea, 'Hello');
      await user.keyboard('{Enter}');

      expect(onSend).toHaveBeenCalledWith('Hello');
    });

    it('does not submit when Shift+Enter is pressed', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();

      renderInput({ onSend });

      const textarea = screen.getByRole('textbox');

      await user.type(textarea, 'Hello');
      await user.keyboard('{Shift>}{Enter}{/Shift}');

      expect(onSend).not.toHaveBeenCalled();
      expect(textarea).toHaveValue('Hello\n');
    });
  });
});
