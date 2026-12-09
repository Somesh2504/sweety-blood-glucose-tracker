import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import ReadingForm from './ReadingForm.jsx';
import { api } from '../api.js';

vi.mock('../api.js', () => ({
  api: {
    createReading: vi.fn(() => Promise.resolve({})),
    updateReading: vi.fn(() => Promise.resolve({})),
  },
}));

function renderForm(onSaved = vi.fn()) {
  render(<ReadingForm editing={null} onSaved={onSaved} onCancel={vi.fn()} />);
  return onSaved;
}

test('asks for a value when the form is submitted empty', async () => {
  renderForm();
  await userEvent.click(screen.getByRole('button', { name: 'Add reading' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Please enter a glucose value.');
});

test('rejects a value outside 40-600', async () => {
  renderForm();
  await userEvent.type(screen.getByLabelText('Value (mg/dl)'), '700');
  await userEvent.click(screen.getByRole('button', { name: 'Add reading' }));

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Value must be between 40 and 600 mg/dl.'
  );
});

test('submits a valid reading', async () => {
  const onSaved = renderForm();

  await userEvent.type(screen.getByLabelText('Value (mg/dl)'), '112');
  await userEvent.click(screen.getByRole('button', { name: 'Add reading' }));

  await waitFor(() => expect(api.createReading).toHaveBeenCalled());
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith('Reading added.'));
});

test('shows the server error when a slot is already taken', async () => {
  api.createReading.mockRejectedValueOnce(new Error('You already have an After lunch reading for this date.'));
  renderForm();

  await userEvent.selectOptions(screen.getByLabelText('Time slot'), 'after_lunch');
  await userEvent.type(screen.getByLabelText('Value (mg/dl)'), '140');
  await userEvent.click(screen.getByRole('button', { name: 'Add reading' }));

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'You already have an After lunch reading for this date.'
  );
});
