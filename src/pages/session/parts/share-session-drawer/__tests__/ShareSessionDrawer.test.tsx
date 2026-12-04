import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { stringToPin } from '../../../../../lib/pin';
import { ShareSessionDrawer } from '../ShareSessionDrawer';

const renderDrawer = () => {
  const onClose = vi.fn();
  render(
    <ShareSessionDrawer
      pin={stringToPin('4821')}
      url="https://mypisnicka.cz/session?pin=4821"
      onClose={onClose}
    />
  );
  return { onClose };
};

describe('ShareSessionDrawer', () => {
  it('shows the pin read-only by default', () => {
    renderDrawer();

    const digits = screen.getAllByRole('textbox', { name: /pin číslice/ });
    expect(digits.map((digit) => (digit as HTMLInputElement).value)).toEqual(['4', '8', '2', '1']);
    expect(digits[0]).toHaveAttribute('readonly');
    expect(screen.queryByRole('img', { name: 'MyPísnička' })).not.toBeInTheDocument();
  });

  it('switches to the QR code', async () => {
    const user = userEvent.setup();
    renderDrawer();

    await user.click(screen.getByText('QR'));

    expect(screen.getByRole('img', { name: 'MyPísnička' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /pin číslice/ })).not.toBeInTheDocument();
  });

  it('closes from the close button', async () => {
    const user = userEvent.setup();
    const { onClose } = renderDrawer();

    await user.click(screen.getByText('Zavřít'));

    expect(onClose).toHaveBeenCalled();
  });
});
