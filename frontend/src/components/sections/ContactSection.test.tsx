import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ContactSection from './ContactSection';
import { publicService } from '../../services/publicService';
import { OFFLINE_PROFILE } from '../../utils/offlineSnapshot';
import { apiError, renderWithToast } from '../../test/utils';

vi.mock('../../services/publicService', () => ({
  publicService: { submitContact: vi.fn() },
}));

const submitContact = vi.mocked(publicService.submitContact);

function setup(source: 'network' | 'offline' | 'cache' = 'network') {
  const user = userEvent.setup();
  renderWithToast(<ContactSection profile={OFFLINE_PROFILE} source={source} />);
  return { user };
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^Name/), 'Ada Lovelace');
  await user.type(screen.getByLabelText(/^Email/), 'ada@example.com');
  await user.type(screen.getByLabelText(/^Subject/), 'Collaboration idea');
  await user.type(screen.getByLabelText(/^Message/), 'I would love to collaborate on a new project with you.');
}

describe('ContactSection', () => {
  beforeEach(() => {
    submitContact.mockReset();
  });

  it('validates required fields before sending anything', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /Send Message/i }));

    expect(await screen.findByText('Please enter your name.')).toBeInTheDocument();
    expect(screen.getByText('Please enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Please enter a subject.')).toBeInTheDocument();
    expect(screen.getByText('Please enter a message.')).toBeInTheDocument();
    expect(screen.getByTestId('contact-status')).toHaveTextContent('Please fix the highlighted fields before sending.');
    expect(submitContact).not.toHaveBeenCalled();
  });

  it('rejects an invalid email and a too-short message', async () => {
    const { user } = setup();
    await user.type(screen.getByLabelText(/^Name/), 'Ada Lovelace');
    await user.type(screen.getByLabelText(/^Email/), 'not-an-email');
    await user.type(screen.getByLabelText(/^Subject/), 'Hi there');
    await user.type(screen.getByLabelText(/^Message/), 'Too short');
    await user.click(screen.getByRole('button', { name: /Send Message/i }));

    expect(await screen.findByText('Please enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText('Message must be at least 10 characters.')).toBeInTheDocument();
    expect(submitContact).not.toHaveBeenCalled();
  });

  it('submits trimmed values, shows the server confirmation and resets the form', async () => {
    submitContact.mockResolvedValue('Thanks! Your message has been sent.');
    const { user } = setup();
    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: /Send Message/i }));

    await waitFor(() =>
      expect(submitContact).toHaveBeenCalledWith({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        subject: 'Collaboration idea',
        message: 'I would love to collaborate on a new project with you.',
      }),
    );
    expect(await screen.findByTestId('contact-status')).toHaveTextContent('Thanks! Your message has been sent.');
    expect(screen.getByLabelText(/^Name/)).toHaveValue('');
    expect(screen.getByLabelText(/^Message/)).toHaveValue('');
  });

  it('surfaces server errors (e.g. rate limiting) without losing the typed message', async () => {
    submitContact.mockRejectedValue(apiError(429, 'Too many messages sent from this address. Please try again later.'));
    const { user } = setup();
    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: /Send Message/i }));

    expect(await screen.findByTestId('contact-status')).toHaveTextContent(
      'Too many messages sent from this address. Please try again later.',
    );
    expect(screen.getByLabelText(/^Message/)).toHaveValue(
      'I would love to collaborate on a new project with you.',
    );
  });

  it('maps backend field errors onto the matching inputs', async () => {
    submitContact.mockRejectedValue(
      apiError(400, 'Validation failed.', { email: 'Email must be a well-formed email address.' }),
    );
    const { user } = setup();
    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: /Send Message/i }));

    expect(await screen.findByText('Email must be a well-formed email address.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute('aria-invalid', 'true');
  });

  it('warns visitors when live sending may fail and copies the email address', async () => {
    const { user } = setup('offline');
    expect(screen.getByText(/The live service is currently unreachable/)).toBeInTheDocument();

    // userEvent installs its own clipboard stub during setup(), so spy on it afterwards.
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    await user.click(screen.getByRole('button', { name: /Copy email address/i }));
    expect(writeText).toHaveBeenCalledWith('puravasher1415@gmail.com');
    expect(await screen.findByRole('button', { name: /Copy email address/i })).toHaveTextContent('Copied');
  });
});
