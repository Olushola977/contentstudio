import { useState } from 'react';
import { fmtDuration, sceneSeconds, useStore, VOICES, type Lesson, type VoiceId } from '../store';
import { Dialog } from './Common';
import { cx, Icon } from './ui';

/** Replaces the voice of scenes that already have audio, with a voice of the user's choice. The old audio is saved first. */
export function ReVoiceDialog({ l, sceneIds, onClose }: { l: Lesson; sceneIds?: string[]; onClose: () => void }) {
  const s = useStore();
  const eff = s.effectiveVoice(l);
  const [voice, setVoice] = useState<VoiceId>(eff.id);
  const targets = l.scenes.filter((x) => x.text.trim() && (!sceneIds || sceneIds.includes(x.id)) && x.voicedSeconds !== undefined);
  const spoken = targets.reduce((a, x) => a + (x.clips?.reduce((n, c) => n + c.seconds, 0) ?? sceneSeconds(x)), 0);
  const brand = s.courseOf(l)?.kind === 'brand';
  const where = l.project ? 'voiceover-sets/' + l.number + '-replaced-<date and time>' : `projects/${l.courseId}/videos/${l.exportDir ?? '…'}/voiceover-backups/<date and time>`;
  const go = () => {
    if (voice !== eff.id) s.updateLesson(l.id, { voice });
    void s.startVoice(l, targets.map((x) => x.id), { replace: true, voice });
    onClose();
  };
  return (
    <Dialog wide title={sceneIds?.length === 1 ? 'Re-voice this scene' : 'Re-voice with another voice'} onClose={onClose} footer={<>
      <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
      <button type="button" className="btn-blue" disabled={!targets.length} onClick={go}><Icon name="graphic_eq" size={16} /> Replace {targets.length} scene{targets.length === 1 ? '' : 's'} with {VOICES[voice].name.split(' (')[0]}</button>
    </>}>
      <p className="text-body-sm text-on-surface">
        {sceneIds?.length === 1 ? `This scene of ${s.label(l)} already has a voice.` : `${targets.length} scene${targets.length === 1 ? '' : 's'} of ${s.label(l)} already ${targets.length === 1 ? 'has' : 'have'} a voice.`} Pick the voice that should replace {targets.length === 1 ? 'it' : 'them'}.
      </p>
      <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Voice">
        {(Object.keys(VOICES) as VoiceId[]).map((id) => {
          const v = VOICES[id];
          const on = voice === id;
          return (
            <button key={id} type="button" role="radio" aria-checked={on} onClick={() => setVoice(id)}
              className={cx('text-left rounded-lg border p-3 flex items-center justify-between gap-3 transition-colors', on ? 'border-primary ring-1 ring-primary bg-primary/5' : 'border-outline hover:bg-surface-container-low')}>
              <span className="flex flex-col"><span className="font-label text-label-lg text-on-surface">{v.name}{id === eff.id ? ' · current' : ''}</span><span className="text-body-sm text-on-surface-variant">{v.blurb}</span></span>
              <span className="font-mono text-mono-sm text-on-surface-variant num whitespace-nowrap">about {fmtDuration(spoken * v.speed)}</span>
            </button>
          );
        })}
      </div>
      {voice === 'clone' && <p className="text-body-sm text-on-surface-variant flex items-start gap-1.5"><Icon name="info" size={16} className="shrink-0 mt-0.5 text-primary" /> Your cloned voice uses <span className="font-mono text-mono-sm">voice-samples/realvoice-ref.wav</span> and is slow on this laptop. Use only your own voice.</p>}
      <p className="text-body-sm text-on-surface rounded-md bg-surface-container-low border border-outline-variant px-3 py-2.5 flex items-start gap-1.5">
        <Icon name="history" size={16} className="shrink-0 mt-0.5 text-primary" /> <span>Nothing is lost: the current audio is copied to <span className="font-mono text-mono-sm">{where}</span> before it is replaced, so you can put it back.{brand ? '' : ' Captions are synced to the new voice automatically.'} A render you made earlier keeps the old voice until you render again.</span>
      </p>
    </Dialog>
  );
}
