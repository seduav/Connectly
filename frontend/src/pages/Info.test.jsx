import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import Info from './Info';

function renderInfo(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/info/:pageName" element={<Info />} />
        <Route path="/home" element={<h1>Home Page</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Info page', () => {
  beforeEach(() => {
    document.title = 'Test';
  });

  afterEach(() => {
    cleanup();
  });

  describe('About page', () => {
    it('renders the About Connectly page', () => {
      renderInfo('/info/about');

      expect(
        screen.getByRole('heading', { level: 1, name: 'About Connectly' }),
      ).toBeInTheDocument();

      expect(screen.getByText('A place to connect, share and grow together.')).toBeInTheDocument();
    });

    it('renders the About page description', () => {
      renderInfo('/info/about');

      expect(screen.getByText(/social networking application/i)).toBeInTheDocument();
    });

    it('sets the correct document title', () => {
      renderInfo('/info/about');

      expect(document.title).toBe('About Connectly | Connectly');
    });
  });

  describe('Help page', () => {
    it('renders the Help Center page', () => {
      renderInfo('/info/help');

      expect(screen.getByRole('heading', { level: 1, name: 'Help Center' })).toBeInTheDocument();

      expect(screen.getByText('How can we help you?')).toBeInTheDocument();
    });

    it('renders the available help topics', () => {
      renderInfo('/info/help');

      expect(screen.getByText(/Account registration and login/)).toBeInTheDocument();

      expect(screen.getByText(/Creating and managing posts/)).toBeInTheDocument();
    });

    it('sets the correct document title', () => {
      renderInfo('/info/help');

      expect(document.title).toBe('Help Center | Connectly');
    });
  });

  describe('Privacy page', () => {
    it('renders the Privacy Policy page', () => {
      renderInfo('/info/privacy');

      expect(screen.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeInTheDocument();

      expect(screen.getByText('Your privacy matters to us.')).toBeInTheDocument();
    });

    it('renders the privacy description', () => {
      renderInfo('/info/privacy');

      expect(screen.getByText(/protecting your personal information/i)).toBeInTheDocument();
    });

    it('sets the correct document title', () => {
      renderInfo('/info/privacy');

      expect(document.title).toBe('Privacy Policy | Connectly');
    });
  });

  describe('Terms page', () => {
    it('renders the Terms of Service page', () => {
      renderInfo('/info/terms');

      expect(
        screen.getByRole('heading', { level: 1, name: 'Terms of Service' }),
      ).toBeInTheDocument();

      expect(screen.getByText('The guidelines for using Connectly.')).toBeInTheDocument();
    });

    it('renders the user guidelines', () => {
      renderInfo('/info/terms');

      expect(screen.getByText(/Respect other members of the community/)).toBeInTheDocument();

      expect(screen.getByText(/Keep their account information secure/)).toBeInTheDocument();
    });

    it('sets the correct document title', () => {
      renderInfo('/info/terms');

      expect(document.title).toBe('Terms of Service | Connectly');
    });
  });

  describe('Navigation', () => {
    it('renders a Back to Home link', () => {
      renderInfo('/info/about');

      expect(screen.getByRole('link', { name: /Back to Home/i })).toHaveAttribute('href', '/home');
    });

    it('navigates to the home page when Back to Home is clicked', async () => {
      const user = userEvent.setup();

      renderInfo('/info/about');

      await user.click(screen.getByRole('link', { name: /Back to Home/i }));

      expect(screen.getByRole('heading', { name: 'Home Page' })).toBeInTheDocument();
    });
  });

  describe('Invalid page', () => {
    it('renders Page not found for an unknown page', () => {
      renderInfo('/info/unknown');

      expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    });

    it('sets the fallback document title for an unknown page', () => {
      renderInfo('/info/unknown');

      expect(document.title).toBe('Connectly | Connectly');
    });
  });
});
