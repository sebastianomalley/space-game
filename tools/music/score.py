"""Score-to-audio toolkit for DEFENDER's soundtrack.

Music is written as notes here, played by the FluidR3 GM instrument samples
(MIT license, free for any use), then mixed and mastered. Every track shares
one DEFENDER theme, transposed and re-voiced per world.
"""
import random, subprocess, os
import numpy as np
import mido
import soundfile as sf
from pedalboard import Pedalboard, Compressor, Reverb, Limiter, HighpassFilter, Gain, LowShelfFilter, HighShelfFilter

SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
SR = 44100
MAJOR = [0, 2, 4, 5, 7, 9, 11]
MINOR = [0, 2, 3, 5, 7, 8, 10]
HARM = [0, 2, 3, 5, 7, 8, 11]

def pitch(deg, root, scale):
    """Scale degree (0 = tonic, can be negative or above 6) to a MIDI note."""
    o, d = divmod(deg, 7)
    return root + 12 * o + scale[d]

def triad(deg, root, scale, extra=()):
    return [pitch(deg + i, root, scale) for i in (0, 2, 4) + tuple(extra)]

# The DEFENDER theme: (scale degree, beats). Two 4-bar phrases.
THEME = [
    (0, 1), (4, 2), (3, .5), (2, .5),
    (1, 1), (2, 1), (0, 2),
    (-2, 1), (0, 1), (4, 1), (5, 1),
    (4, 3), (3, .5), (2, .5),
    (0, 1), (4, 2), (3, .5), (2, .5),
    (1, 1), (2, 1), (3, 1), (4, 1),
    (5, 1.5), (4, .5), (3, 1), (1, 1),
    (0, 4),
]
# Chords (scale degree of the root) under the theme, one per bar.
THEME_CHORDS = [0, 4, 5, 4, 0, 4, 3, 0]

class Song:
    def __init__(self, bpm, bars, beats=4):
        self.bpm, self.bars, self.beats = bpm, bars, beats
        self.parts = {}
        self.order = []

    def part(self, name, program, vol=100, pan=64, rev=40, cho=0, drums=False):
        ch = 9 if drums else len([p for p in self.parts.values() if not p['drums']])
        if not drums and ch >= 9: ch += 1
        self.parts[name] = dict(program=program, vol=vol, pan=pan, rev=rev, cho=cho, drums=drums, ch=ch, notes=[])
        return name

    def n(self, name, beat, dur, note, vel=90, human=True):
        if human:
            beat += random.uniform(-0.008, 0.008)
            vel += random.randint(-6, 6)
        self.parts[name]['notes'].append((max(0, beat), max(0.05, dur), int(note), max(1, min(127, int(vel)))))

    def chord(self, name, beat, dur, notes, vel=80):
        for k in notes: self.n(name, beat, dur, k, vel)

    def melody(self, name, start_beat, mel, root, scale, octave=0, vel=96, legato=0.95, shift=0):
        b = start_beat
        for deg, d in mel:
            if deg is not None:
                self.n(name, b, d * legato, pitch(deg + shift, root, scale) + 12 * octave, vel)
            b += d
        return b

    def write_midi(self, path):
        mid = mido.MidiFile(ticks_per_beat=480)
        meta = mido.MidiTrack(); mid.tracks.append(meta)
        meta.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(self.bpm)))
        for p in self.parts.values():
            tr = mido.MidiTrack(); mid.tracks.append(tr)
            ch = p['ch']
            ev = []
            if not p['drums']: ev.append((0, mido.Message('program_change', channel=ch, program=p['program'])))
            for cc, val in ((7, p['vol']), (10, p['pan']), (91, p['rev']), (93, p['cho'])):
                ev.append((0, mido.Message('control_change', channel=ch, control=cc, value=val)))
            for b, d, k, v in p['notes']:
                t0 = int(b * 480); t1 = int((b + d) * 480)
                ev.append((t0, mido.Message('note_on', channel=ch, note=k, velocity=v)))
                ev.append((t1, mido.Message('note_off', channel=ch, note=k, velocity=0)))
            ev.sort(key=lambda e: (e[0], e[1].type == 'note_on'))
            last = 0
            for t, m in ev:
                tr.append(m.copy(time=t - last)); last = t
        mid.save(path)

    def render(self, out_mp3, loop=True, master_gain=0.0, bright=0.0, room=0.18, start_beats=0):
        base = out_mp3.rsplit('.', 1)[0]
        self.write_midi(base + '.mid')
        subprocess.run(['fluidsynth', '-ni', '-g', '0.5', '-r', str(SR), '-R', '1', '-C', '1', '-F', base + '.wav', SF2, base + '.mid'],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x, sr = sf.read(base + '.wav', dtype='float32')
        loop_len = int(round(self.bars * self.beats * 60 / self.bpm * SR))
        if start_beats:
            # Skip the opening (e.g. a boss track's intro): the loop starts at full energy.
            cut = int(round(start_beats * 60 / self.bpm * SR))
            x = x[cut:]; loop_len -= cut
        if loop and len(x) > loop_len:
            # Seamless loop: fold the ringing tail back onto the start.
            tail = x[loop_len:loop_len + loop_len]
            x = x[:loop_len].copy()
            x[:len(tail)] += tail
        else:
            x = x[:loop_len] if loop else x
        board = Pedalboard([
            HighpassFilter(30),
            LowShelfFilter(cutoff_frequency_hz=110, gain_db=2.0),
            HighShelfFilter(cutoff_frequency_hz=6000, gain_db=2.0 + bright),
            Reverb(room_size=0.55, wet_level=room, dry_level=1.0 - room * 0.5, width=1.0),
            Compressor(threshold_db=-18, ratio=2.5, attack_ms=15, release_ms=180),
            Gain(master_gain),
        ])
        y = board(x.T if x.ndim == 2 else x, SR)
        # Even loudness across tracks, then a limiter so nothing clips.
        y = y.T if y.ndim == 2 else y
        rms = np.sqrt(np.mean(y ** 2)) + 1e-9
        y *= 10 ** (-17 / 20) / rms
        y = Limiter(threshold_db=-1.2, release_ms=120)(y.T, SR).T
        if loop:
            # A few ms crossfade at the loop point to avoid any click.
            f = 256; ramp = np.linspace(0, 1, f)[:, None]
            y[:f] = y[:f] * ramp + y[-f:] * (1 - ramp)
        y *= min(1.0, 0.89 / (np.abs(y).max() + 1e-9))   # Peak at -1 dB, never clipping.
        sf.write(base + '.final.wav', y, SR)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', base + '.final.wav', '-b:a', '160k', out_mp3], check=True)
        return len(y) / SR

# GM drum notes.
KICK, SNARE, CLAP, HAT, OHAT, CRASH, RIDE, TOM_L, TOM_M, TOM_H, SPLASH = 36, 38, 39, 42, 46, 49, 51, 41, 45, 48, 55
