import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { actions, STORAGE_KEY, useAppState } from '@/lib/store';

function storedRecords() {
  const raw = localStorage.getItem(STORAGE_KEY);
  expect(raw).not.toBeNull();
  return JSON.parse(raw!) as ReturnType<typeof useAppState>;
}

describe('Private on-device persistence', () => {
  beforeEach(() => localStorage.clear());

  it('saves a food log in browser storage without an account', async () => {
    renderHook(() => useAppState());
    await act(async () => {
      await actions.saveMeal({
        id: 'local-meal-1', date: '2026-11-28', time: '08:30', type: 'breakfast',
        items: [{ id: 'local-item-1', name: 'Idli', qty: 3, unit: 'piece', calories: 174, protein: 6, carbs: 36, fat: 1, fiber: 2 }],
      });
    });
    const meal = storedRecords().meals.find(item => item.id === 'local-meal-1');
    expect(meal?.items[0]).toMatchObject({ name: 'Idli', qty: 3, calories: 174 });
  });

  it('saves an activity record in browser storage without an account', async () => {
    renderHook(() => useAppState());
    await act(async () => {
      await actions.saveActivities([{ id: 'local-activity-1', date: '2026-11-28', time: '09:00', type: 'walking', durationMin: 30, distanceKm: 2, intensity: 'moderate', calories: 112 }]);
    });
    expect(storedRecords().activities.find(item => item.id === 'local-activity-1')).toMatchObject({ type: 'walking', durationMin: 30, calories: 112 });
  });

  it('saves profile and language settings in browser storage without an account', async () => {
    renderHook(() => useAppState());
    await act(async () => { await actions.updateProfile({ name: 'Device User', language: 'ta' }); });
    expect(storedRecords().profile).toMatchObject({ name: 'Device User', language: 'ta' });
  });
});
