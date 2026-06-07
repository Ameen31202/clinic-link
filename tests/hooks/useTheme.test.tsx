import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import { ThemeProvider, useTheme } from '@/hooks/useTheme';
import * as apiModule from '@/lib/api';

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof apiModule>('@/lib/api');
  return {
    ...actual,
    apiGet: vi.fn().mockResolvedValue({ theme: 'dark' }),
    apiPut: vi.fn().mockResolvedValue({}),
  };
});

function ThemeTestComponent() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-value">{theme}</span>
      <button onClick={toggleTheme}>toggle-theme</button>
    </div>
  );
}

describe('useTheme', () => {
  it('loads initial theme from API and toggles it', async () => {
    render(
      <ThemeProvider>
        <ThemeTestComponent />
      </ThemeProvider>
    );

    await waitFor(() => expect(screen.getByTestId('theme-value')).toHaveTextContent('dark'));

    fireEvent.click(screen.getByRole('button', { name: /toggle-theme/i }));

    expect(screen.getByTestId('theme-value')).toHaveTextContent('light');
    expect(apiModule.apiPut).toHaveBeenCalledWith('/preferences/theme', { theme: 'light' });
  });
});
