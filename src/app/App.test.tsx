import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_KEY } from './settings';
import { App } from './App';
import { useSession } from './store';

describe('App navigation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useSession.setState({
      screen: 'title',
      worldView: 'diorama',
      themeId: 'modern-city',
      settings: DEFAULT_SETTINGS,
      graph: null,
    });
  });

  it('opens on a start menu with World and Settings', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'CloudWorld' })).toBeInTheDocument();
    const menu = screen.getByRole('navigation', { name: 'Main menu' });
    expect(within(menu).getByRole('button', { name: /World/ })).toBeInTheDocument();
    expect(within(menu).getByRole('button', { name: /Settings/ })).toBeInTheDocument();
  });

  it('World -> choose a world starts the game, with no mission to pick', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /^World/ }));
    expect(screen.getByRole('heading', { name: 'Choose your world' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Haunted World/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(useSession.getState()).toMatchObject({
      screen: 'world',
      themeId: 'haunted-world',
      worldView: 'diorama',
    });
    expect(screen.getByLabelText('Theme')).toHaveValue('haunted-world');
    expect(screen.getByRole('button', { name: 'World map' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Attack Path' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Showcase' })).toBeNull();

    await user.click(screen.getByRole('button', { name: /Menu/ }));
    expect(screen.getByRole('heading', { name: 'CloudWorld' })).toBeInTheDocument();
  });

  it('offers only the built worlds, with no locked card', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /^World/ }));
    expect(screen.getByRole('button', { name: /^Modern City\./ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /^Haunted World\./ })).toBeEnabled();
    expect(screen.queryByText('Coming soon')).toBeNull();
    expect(screen.queryByRole('button', { name: /Aqua World/ })).toBeNull();
  });

  it('settings change the default world, and it is saved and preselected', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Settings/ }));
    expect(screen.queryByText('Default mission')).toBeNull();
    await user.click(screen.getByRole('radio', { name: 'Haunted World' }));
    expect(screen.getByRole('status')).toHaveTextContent(/Haunted World is now your default world/);

    expect(JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? '{}')).toMatchObject({
      defaultWorld: 'haunted-world',
    });

    await user.click(screen.getByRole('button', { name: /Back/ }));
    expect(screen.getByRole('button', { name: /Quick play/ })).toHaveTextContent('Haunted World');

    await user.click(screen.getByRole('button', { name: /^World/ }));
    const tile = screen.getByRole('button', { name: /Haunted World\./ });
    expect(within(tile).getByText('Default')).toBeInTheDocument();
  });

  it('quick play enters the default world', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Quick play/ }));
    expect(useSession.getState()).toMatchObject({
      screen: 'world',
      themeId: 'modern-city',
    });
  });

  it('switches theme without leaving the world', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Quick play/ }));
    await user.selectOptions(screen.getByLabelText('Theme'), 'haunted-world');
    expect(useSession.getState()).toMatchObject({ themeId: 'haunted-world', screen: 'world' });
  });
});
