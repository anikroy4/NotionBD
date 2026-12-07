import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import ModalDialog from '../ui/ModalDialog';
import { addToast, setCreatePageModalOpen } from '../../store/slices/uiSlice';
import { createPage } from '../../store/slices/pagesSlice';
import { COVER_PRESETS, EMOJI_PRESETS, PAGE_ACCENTS } from '../../lib/constants';

export default function CreatePageModal() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const open = useSelector((s) => s.ui.createPageModalOpen);

  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState('⚡');
  const [accentColor, setAccentColor] = useState('indigo');
  const [cover, setCover] = useState(null);
  const [description, setDescription] = useState('');
  const [defaultView, setDefaultView] = useState('list');
  const [submitting, setSubmitting] = useState(false);

  const close = () => dispatch(setCreatePageModalOpen(false));

  const reset = () => {
    setTitle('');
    setIcon('⚡');
    setAccentColor('indigo');
    setCover(null);
    setDescription('');
    setDefaultView('list');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    const res = await dispatch(
      createPage({
        title: title.trim(),
        icon,
        accentColor,
        cover,
        description: description.trim(),
        defaultView,
      })
    );
    setSubmitting(false);

    if (createPage.fulfilled.match(res)) {
      dispatch(addToast({ message: `Created space "${res.payload.title}"` }));
      reset();
      close();
      navigate(`/workspace/page/${res.payload.id}`);
    } else {
      dispatch(addToast({ message: res.payload || 'Could not create space', tone: 'error' }));
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={close}
      labelledBy="create-page-heading"
      className="w-[470px]"
    >
      <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
        <h1 id="create-page-heading" className="text-[15px] font-bold text-ink">
          New Space
        </h1>
        <button
          type="button"
          onClick={close}
          aria-label="Close modal"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-hover hover:text-ink"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
        <div>
          <label htmlFor="page-title-input" className="block text-[12px] font-semibold text-ink-secondary mb-1.5">
            Space name
          </label>
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-hairline bg-subtle text-[18px]"
            >
              {icon}
            </span>
            <input
              id="page-title-input"
              type="text"
              autoFocus
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Launch Sprint, Fitness, Study Plan"
              className="h-9 flex-1 rounded-lg border border-hairline bg-canvas px-3 text-[14px] text-ink placeholder:text-ink-muted focus:border-accent"
            />
          </div>
        </div>

        <div>
          <span className="block text-[12px] font-semibold text-ink-secondary mb-1.5">Accent dot</span>
          <div className="flex items-center gap-2">
            {Object.values(PAGE_ACCENTS).map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => setAccentColor(acc.id)}
                aria-label={`Accent ${acc.label}`}
                title={acc.label}
                style={{ backgroundColor: acc.dot }}
                className={`h-6 w-6 rounded-full transition-transform ${
                  accentColor === acc.id
                    ? 'scale-110 ring-2 ring-accent ring-offset-2 ring-offset-[var(--bg-elevated)]'
                    : 'opacity-75 hover:opacity-100'
                }`}
              />
            ))}
          </div>
        </div>

        <div>
          <span className="block text-[12px] font-semibold text-ink-secondary mb-1.5">Icon</span>
          <div className="grid grid-cols-8 gap-1">
            {EMOJI_PRESETS.slice(0, 16).map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setIcon(em)}
                aria-label={`Use icon ${em}`}
                className={`flex h-8 w-8 items-center justify-center rounded-lg text-[16px] transition-colors hover:bg-hover ${
                  icon === em ? 'bg-active ring-1 ring-accent' : ''
                }`}
              >
                {em}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-[12px] font-semibold text-ink-secondary mb-1.5">Optional cover banner</span>
          <div className="grid grid-cols-7 gap-1.5">
            {COVER_PRESETS.map((preset) => (
              <button
                key={String(preset.id)}
                type="button"
                onClick={() => setCover(preset.id)}
                aria-label={`Cover ${preset.label}`}
                title={preset.label}
                className={`h-7 rounded-md ${preset.className} ${
                  cover === preset.id ? 'ring-2 ring-accent ring-offset-1 ring-offset-[var(--bg-elevated)]' : ''
                }`}
              />
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="page-desc-input" className="block text-[12px] font-semibold text-ink-secondary mb-1.5">
            Subtitle <span className="text-ink-muted font-normal">(optional)</span>
          </label>
          <input
            id="page-desc-input"
            type="text"
            maxLength={400}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What belongs in this space?"
            className="h-9 w-full rounded-lg border border-hairline bg-canvas px-3 text-[13.5px] text-ink placeholder:text-ink-muted focus:border-accent"
          />
        </div>

        <div>
          <span className="block text-[12px] font-semibold text-ink-secondary mb-1.5">Default layout</span>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { id: 'list', label: 'List' },
              { id: 'board', label: 'Board' },
              { id: 'week', label: 'Week' },
              { id: 'table', label: 'Table' },
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setDefaultView(v.id)}
                className={`h-8 rounded-lg border text-[12.5px] font-medium transition-colors ${
                  defaultView === v.id
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-hairline bg-canvas text-ink-secondary hover:bg-hover hover:text-ink'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-hairline">
          <button
            type="button"
            onClick={close}
            className="h-8.5 rounded-lg border border-hairline bg-canvas px-3.5 text-[13px] font-medium text-ink hover:bg-hover"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!title.trim() || submitting}
            className="h-8.5 rounded-lg bg-accent px-4 text-[13px] font-medium text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {submitting ? 'Creating…' : 'Create space'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
