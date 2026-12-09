import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { SLOTS, todayISO } from '../slots.js';

function validate(date, slot, value) {
  if (String(value).trim() === '') return 'Please enter a glucose value.';

  const number = Number(value);
  if (!Number.isInteger(number) || number < 40 || number > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  if (!date) return 'Please choose a date.';
  if (!slot) return 'Please choose a time slot.';

  return '';
}

export default function ReadingForm({ editing, onSaved, onCancel }) {
  const [date, setDate] = useState(todayISO());
  const [slot, setSlot] = useState('morning');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (editing) {
      setDate(editing.date);
      setSlot(editing.slot);
      setValue(String(editing.value));
      setError('');
    }
  }, [editing]);

  function resetForm() {
    setDate(todayISO());
    setSlot('morning');
    setValue('');
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const message = validate(date, slot, value);
    if (message) {
      setError(message);
      return;
    }

    setError('');
    setBusy(true);
    try {
      if (editing) {
        await api.updateReading(editing.id, { date, slot, value: Number(value) });
      } else {
        await api.createReading({ date, slot, value: Number(value) });
      }
      resetForm();
      onSaved(editing ? 'Reading updated.' : 'Reading added.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleCancel() {
    resetForm();
    onCancel();
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <h2>{editing ? 'Edit reading' : 'Add a reading'}</h2>

      {error && <p className="alert" role="alert">{error}</p>}

      <div className="form-row">
        <label>
          Date
          <input
            type="date"
            value={date}
            max={todayISO()}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>

        <label>
          Time slot
          <select value={slot} onChange={(event) => setSlot(event.target.value)}>
            {SLOTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Value (mg/dl)
          <input
            type="number"
            inputMode="numeric"
            value={value}
            placeholder="e.g. 110"
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
      </div>

      <div className="form-actions">
        <button type="submit" disabled={busy}>
          {busy ? 'Saving...' : editing ? 'Save changes' : 'Add reading'}
        </button>
        {editing && (
          <button type="button" className="secondary" onClick={handleCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
