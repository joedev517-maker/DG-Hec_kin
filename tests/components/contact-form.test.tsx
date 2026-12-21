import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContactForm } from '@/components/contact-form';

const fetchMock = vi.fn();
beforeEach(() => { fetchMock.mockReset(); vi.stubGlobal('fetch', fetchMock); });
afterEach(() => vi.unstubAllGlobals());

async function fill(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/Nom complet/), 'Jean Mukendi');
  await user.type(screen.getByLabelText(/Adresse e-mail/), 'jean@example.cd');
  await user.type(screen.getByLabelText(/Objet/), 'Demande de rendez-vous');
  await user.type(screen.getByLabelText(/Message \*/), 'Bonjour, je souhaite solliciter un entretien.');
}

describe('ContactForm', () => {
  it('affiche les erreurs de validation et n’appelle pas le serveur', async () => {
    const user = userEvent.setup();
    render(<ContactForm />);
    await user.click(screen.getByRole('button', { name: /Envoyer le message/ }));
    expect(await screen.findByText(/indiquer votre nom complet/)).toBeInTheDocument();
    expect(screen.getByText(/Adresse e-mail invalide/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('envoie à /api/contact avec honeypot vide et horodatage, puis confirme', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    const user = userEvent.setup();
    render(<ContactForm />);
    await fill(user);
    await user.click(screen.getByRole('button', { name: /Envoyer le message/ }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(fetchMock.mock.calls[0][0]).toBe('/api/contact');
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.website).toBe('');
    expect(typeof body.startedAt).toBe('number');
    expect(await screen.findByText(/Message bien reçu/)).toBeInTheDocument();
  });
  it('affiche l’erreur du serveur (ex. limite atteinte) dans une zone d’alerte', async () => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({ error: 'Limite d’envoi atteinte. Veuillez réessayer plus tard.' }) });
    const user = userEvent.setup();
    render(<ContactForm />);
    await fill(user);
    await user.click(screen.getByRole('button', { name: /Envoyer le message/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Limite d’envoi atteinte/);
  });
  it('gère une coupure réseau sans planter', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));
    const user = userEvent.setup();
    render(<ContactForm />);
    await fill(user);
    await user.click(screen.getByRole('button', { name: /Envoyer le message/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Connexion impossible/);
  });
  it('le champ leurre est masqué aux technologies d’assistance et hors tabulation', () => {
    render(<ContactForm />);
    const trap = document.getElementById('website') as HTMLInputElement;
    expect(trap.tabIndex).toBe(-1);
    expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
