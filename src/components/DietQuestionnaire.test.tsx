import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DietQuestionnaire } from './DietQuestionnaire';
import { EMPTY_PREFERENCES } from '@/lib/nutrition-preferences';
afterEach(cleanup);
Element.prototype.scrollIntoView = vi.fn();
const saved = { ...EMPTY_PREFERENCES, state: 'Kerala', cuisine_regions: ['South Indian'], favourite_foods: ['Idli', 'Dosa'], max_prep_time_min: '30', nutrition_goals: ['Bone health'], health_information_consent: true, health_conditions: ['Heart disease'] };
describe('five-step saved questionnaire', () => {
  it('retrieves selections, allows editing and saves only after successful completion', async () => {
    const onSave = vi.fn(async () => undefined);
    render(<DietQuestionnaire saved={saved} onSave={onSave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove Dosa' }));
    fireEvent.change(screen.getByLabelText('Favourite foods (optional)'), { target: { value: 'Poha' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add favourite foods (optional)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip health disclosure' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(screen.getByRole('button', { name: 'Update preferences' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ favourite_foods: ['Idli', 'Poha'], health_information_consent: false, health_conditions: [], health_other: '' })));
    expect(await screen.findByRole('status')).toHaveTextContent('saved to your account');
  });
  it('keeps answers available and shows no success when saving fails', async () => {
    render(<DietQuestionnaire saved={saved} onSave={async () => { throw new Error('Saving failed'); }} />);
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(screen.getByRole('button', { name: 'Update preferences' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Saving failed');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByLabelText('Maximum preparation time (minutes)')).toHaveValue(30);
  });
});