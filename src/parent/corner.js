// Settings for Mamah and Ayah: sound, play time, and family voice recordings.
import { saveSettings, settings } from '../core/settings.js';
import { deleteRecording, loadRecordings, saveRecording } from '../core/recordings.js';
import { hasFamilyVoice } from '../core/family-voice.js';
import { indonesianVoice, refreshRecordings, say, voiceKey } from '../core/voice.js';
import { playAmbience } from '../core/ambience.js';
import { HOME_SONG, playMusic } from '../core/music.js';
import { unlockAudio } from '../core/audio.js';
import { useMicrophone } from '../core/first-touch.js';
import { GAMES } from '../games/index.js';
import { PHRASES } from './phrases.js';

const HELP = { title: 'Petunjuk permainan', items: [...new Set(GAMES.map((g) => g.say))] };

const el = (tag, props = {}, ...children) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
};

export class ParentCorner {
  constructor(overlay) {
    this.overlay = overlay;
  }

  async open() {
    unlockAudio();
    const saved = new Set((await loadRecordings()).map(([key]) => key));
    const close = el('button', { type: 'button', className: 'button', textContent: 'Selesai' });
    const inner = el(
      'div',
      { className: 'panel-inner' },
      el('header', {}, el('h1', { textContent: 'Untuk orang tua' }), close),
    );
    const panel = el('div', { className: 'panel' }, inner);
    close.addEventListener('click', () => {
      this.stopRecording?.();
      panel.remove();
    });

    inner.append(el('h2', { textContent: 'Suara dan waktu main' }));
    inner.append(this.toggle('Musik', 'music'), this.toggle('Suara yang berbicara', 'voice'), this.minutes());

    inner.append(
      el('h2', { textContent: 'Rekam suara keluarga' }),
      el('p', {
        textContent:
          'Kina paling suka suara yang dia kenal. Rekaman hanya disimpan di perangkat ini dan menggantikan suara bawaan.',
      }),
    );
    this.message = el('p', { className: 'message', hidden: true });
    if (!hasFamilyVoice() && !indonesianVoice()) {
      this.tell(
        'Perangkat ini belum punya suara bahasa Indonesia, jadi kata yang belum direkam tidak akan terdengar.',
      );
    }
    inner.append(this.message);
    for (const { title, items } of [...PHRASES, HELP]) {
      inner.append(el('h2', { textContent: title }), ...items.map((text) => this.phrase(text, saved)));
    }
    this.overlay.append(panel);
    close.focus();
  }

  tell(text) {
    this.message.textContent = text;
    this.message.hidden = false;
  }

  toggle(text, key) {
    const input = el('input', { type: 'checkbox', id: `set-${key}`, checked: settings[key] });
    input.addEventListener('change', () => {
      saveSettings({ [key]: input.checked });
      // The birds and the song of the menu follow the music switch.
      if (key !== 'music') return;
      playAmbience('meadow');
      playMusic(HOME_SONG);
    });
    return el('div', { className: 'row' }, el('label', { htmlFor: input.id, textContent: text }), input);
  }

  minutes() {
    const select = el('select', { id: 'set-minutes' });
    for (const m of [0, 5, 10, 15, 20, 30]) {
      select.append(
        el('option', {
          value: m,
          textContent: m ? `${m} menit` : 'Tanpa batas',
          selected: settings.minutes === m,
        }),
      );
    }
    select.addEventListener('change', () => saveSettings({ minutes: Number(select.value) }));
    return el(
      'div',
      { className: 'row' },
      el('label', { htmlFor: select.id, textContent: 'Batas waktu main' }),
      select,
    );
  }

  phrase(text, saved) {
    const key = voiceKey(text);
    const small = (label) => el('button', { type: 'button', className: 'small', textContent: label });
    const play = small('Dengar');
    const record = small(saved.has(key) ? 'Rekam ulang' : 'Rekam');
    const remove = small('Hapus');
    remove.hidden = !saved.has(key);
    play.addEventListener('click', () => say(text));
    record.addEventListener('click', () => this.record(key, record, remove));
    remove.addEventListener('click', async () => {
      await deleteRecording(key);
      await refreshRecordings();
      remove.hidden = true;
      record.textContent = 'Rekam';
    });
    return el('div', { className: 'row' }, el('label', { textContent: text }), play, record, remove);
  }

  async record(key, button, remove) {
    if (this.stopRecording) return this.stopRecording();
    let stream;
    useMicrophone(true);
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      useMicrophone(false);
      this.tell(
        'Mikrofon belum bisa dipakai. Izinkan mikrofon untuk halaman ini, dan buka game lewat https.',
      );
      this.message.scrollIntoView({ block: 'center' });
      return;
    }
    const recorder = new MediaRecorder(stream);
    const parts = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    recorder.onstop = async () => {
      clearTimeout(limit);
      this.stopRecording = null;
      stream.getTracks().forEach((t) => t.stop());
      useMicrophone(false);
      button.classList.remove('recording');
      button.textContent = 'Rekam ulang';
      await saveRecording(key, new Blob(parts, { type: recorder.mimeType }));
      await refreshRecordings();
      remove.hidden = false;
    };
    const limit = setTimeout(() => this.stopRecording?.(), 5000);
    this.stopRecording = () => recorder.state === 'recording' && recorder.stop();
    recorder.start();
    button.classList.add('recording');
    button.textContent = 'Berhenti';
  }
}
