# -*- coding: utf-8 -*-
"""Melody wav -> notes -> MIDI / VSQX / VPR. Run with the rvc interpreter."""
import argparse
import copy
import json
import os
import struct
import sys
import wave
import zipfile

import numpy as np

RVC_ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "tools", "RVC")
sys.path.insert(0, os.path.abspath(RVC_ROOT))

HOP = 0.01
PPQ = 480
PRE_BARS = 4


def sec_to_tick(sec, bpm):
    return int(round(float(sec) * float(bpm) / 60.0 * PPQ))


def varlen(value):
    out = [value & 0x7F]
    value >>= 7
    while value:
        out.append((value & 0x7F) | 0x80)
        value >>= 7
    return bytes(reversed(out))


def extract_f0(melody_wav, model_path):
    import librosa
    from infer.rmvpe import RMVPE

    audio, _sr = librosa.load(melody_wav, sr=16000, mono=True)
    device = "cuda:0"
    try:
        import torch

        if not torch.cuda.is_available():
            device = "cpu"
    except Exception:
        device = "cpu"
    print(f"rmvpe device={device} samples={len(audio)}", flush=True)
    model = RMVPE(model_path, is_half=(device != "cpu"), device=device)
    f0 = np.asarray(model.infer_from_audio(audio, thred=0.03), dtype=np.float32)
    times = np.arange(len(f0), dtype=np.float64) * HOP
    return times, f0


def hz_to_midi(f0):
    midi = np.zeros(len(f0), dtype=np.float64)
    voiced = f0 > 0
    midi[voiced] = 69.0 + 12.0 * np.log2(f0[voiced] / 440.0)
    return midi


def smooth_runs(midi, size=5):
    from scipy.ndimage import median_filter

    out = midi.copy()
    i = 0
    n = len(midi)
    while i < n:
        if out[i] <= 0:
            i += 1
            continue
        j = i
        while j < n and out[j] > 0:
            j += 1
        if j - i >= size:
            out[i:j] = median_filter(out[i:j], size=size)
        i = j
    return out


def correct_octave(midi):
    out = midi.copy()
    history = []
    for i in range(len(out)):
        if out[i] <= 0:
            continue
        if len(history) >= 8:
            ref = float(np.median(history[-12:]))
            shifted = out[i]
            while shifted - ref > 7:
                shifted -= 12
            while ref - shifted > 7:
                shifted += 12
            if 40 <= shifted <= 88:
                out[i] = shifted
        history.append(float(out[i]))
    return out


def snap_islands(quant, min_len=6):
    out = quant.copy()
    i = 0
    n = len(out)
    while i < n:
        if out[i] <= 0:
            i += 1
            continue
        j = i
        pitch = out[i]
        while j < n and out[j] == pitch:
            j += 1
        if j - i < min_len:
            left = out[i - 1] if i > 0 else 0
            right = out[j] if j < n else 0
            fill = right if right > 0 else left
            if fill > 0:
                out[i:j] = fill
        i = j
    return out


def segment_notes(times, f0):
    midi = correct_octave(smooth_runs(hz_to_midi(f0)))
    quant = np.rint(midi).astype(np.int16)
    quant[midi <= 0] = 0
    quant[(quant < 40) | (quant > 88)] = 0
    quant = snap_islands(quant, min_len=6)

    raw = []
    i = 0
    n = len(quant)
    while i < n:
        if quant[i] <= 0:
            i += 1
            continue
        j = i + 1
        while j < n and quant[j] == quant[i]:
            j += 1
        dur = times[j - 1] + HOP - times[i]
        if dur >= 0.08:
            bend = []
            for k in range(i, j, 5):
                bend.append(
                    {
                        "t": round(float(times[k] - times[i]), 3),
                        "cents": int(round((midi[k] - quant[i]) * 100)),
                    }
                )
            raw.append(
                {
                    "start": float(times[i]),
                    "end": float(times[i] + dur),
                    "midi": int(quant[i]),
                    "bend": bend,
                }
            )
        i = j

    merged = []
    for note in raw:
        if (
            merged
            and note["midi"] == merged[-1]["midi"]
            and note["start"] - merged[-1]["end"] <= 0.05
        ):
            merged[-1]["end"] = note["end"]
            gap = note["start"] - merged[-1]["start"]
            for point in note["bend"]:
                merged[-1]["bend"].append(
                    {"t": round(point["t"] + gap, 3), "cents": point["cents"]}
                )
        else:
            merged.append(note)
    for idx in range(len(merged) - 1):
        if merged[idx]["end"] > merged[idx + 1]["start"]:
            merged[idx]["end"] = merged[idx + 1]["start"]
    return [note for note in merged if note["end"] - note["start"] >= 0.08]


def estimate_bpm(accompaniment):
    import librosa

    audio, sr = librosa.load(accompaniment, sr=22050, mono=True)
    tempo, _beats = librosa.beat.beat_track(y=audio, sr=sr)
    bpm = float(np.atleast_1d(tempo)[0])
    if bpm < 70 or bpm > 200:
        bpm = 120.0
    return round(bpm, 2)


def attach_ticks(notes, bpm):
    offset = PRE_BARS * 4 * PPQ
    for note in notes:
        start = sec_to_tick(note["start"], bpm)
        end = max(start + 1, sec_to_tick(note["end"], bpm))
        note["tick"] = start
        note["dur_tick"] = end - start
        note["abs_tick"] = offset + start
    return offset


def write_f0(path, times, f0):
    np.savez(path, time=times, f0_hz=f0, voiced=(f0 > 0))


def write_midi(path, notes, bpm, title):
    mpqn = int(round(60_000_000 / bpm))
    events = bytearray()
    events += varlen(0) + bytes([0xFF, 0x51, 0x03]) + struct.pack(">I", mpqn)[1:]
    name = title.encode("ascii", "ignore") or b"Melody"
    events += varlen(0) + bytes([0xFF, 0x03]) + varlen(len(name)) + name
    cursor = 0
    timed = []
    for note in notes:
        timed.append((note["abs_tick"], 1, note["midi"], "あ"))
        timed.append((note["abs_tick"] + note["dur_tick"], 0, note["midi"], None))
    timed.sort(key=lambda item: (item[0], item[1]))
    for tick, on, pitch, lyric in timed:
        events += varlen(max(0, tick - cursor))
        cursor = tick
        if lyric:
            raw = lyric.encode("utf-8")
            events += bytes([0xFF, 0x05]) + varlen(len(raw)) + raw
        if on:
            events += bytes([0x90, pitch & 0x7F, 64])
        else:
            events += bytes([0x80, pitch & 0x7F, 0])
    events += varlen(0) + bytes([0xFF, 0x2F, 0x00])
    track = b"MTrk" + struct.pack(">I", len(events)) + events
    header = b"MThd" + struct.pack(">IHHH", 6, 0, 1, PPQ)
    with open(path, "wb") as handle:
        handle.write(header + track)


def write_vsqx(path, notes, bpm, title):
    offset = PRE_BARS * 4 * PPQ
    play = max(note["tick"] + note["dur_tick"] for note in notes) + PPQ
    tempo = int(round(bpm * 100))
    lines = [
        '<?xml version="1.0" encoding="UTF-8" standalone="no"?>',
        '<vsq4 xmlns="http://www.yamaha.co.jp/vocaloid/schema/vsq4/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.yamaha.co.jp/vocaloid/schema/vsq4/ vsq4.xsd">',
        "  <vender><![CDATA[Yamaha corporation]]></vender>",
        "  <version><![CDATA[4.0.0.3]]></version>",
        "  <vVoiceTable>",
        "    <vVoice>",
        "      <bs>0</bs><pc>0</pc>",
        "      <id><![CDATA[BCXDC6CZLSZHZCB4]]></id>",
        "      <name><![CDATA[VY2V3]]></name>",
        "      <vPrm><bre>0</bre><bri>0</bri><cle>0</cle><gen>0</gen><ope>0</ope></vPrm>",
        "    </vVoice>",
        "  </vVoiceTable>",
        "  <mixer>",
        "    <masterUnit><oDev>0</oDev><rLvl>0</rLvl><vol>0</vol></masterUnit>",
        "    <vsUnit><tNo>0</tNo><iGin>0</iGin><sLvl>-898</sLvl><sEnable>0</sEnable><m>0</m><s>0</s><pan>64</pan><vol>0</vol></vsUnit>",
        "    <monoUnit><iGin>0</iGin><sLvl>-898</sLvl><sEnable>0</sEnable><m>0</m><s>0</s><pan>64</pan><vol>0</vol></monoUnit>",
        "    <stUnit><iGin>0</iGin><m>0</m><s>0</s><vol>-129</vol></stUnit>",
        "  </mixer>",
        "  <masterTrack>",
        f"    <seqName><![CDATA[{title}]]></seqName>",
        "    <comment><![CDATA[melody test]]></comment>",
        "    <resolution>480</resolution>",
        "    <preMeasure>4</preMeasure>",
        "    <timeSig><m>0</m><nu>4</nu><de>4</de></timeSig>",
        f"    <tempo><t>0</t><v>{tempo}</v></tempo>",
        "  </masterTrack>",
        "  <vsTrack>",
        "    <tNo>0</tNo>",
        "    <name><![CDATA[Melody]]></name>",
        "    <comment><![CDATA[Melody]]></comment>",
        "    <vsPart>",
        f"      <t>{offset}</t>",
        f"      <playTime>{play}</playTime>",
        "      <name><![CDATA[Melody]]></name>",
        "      <comment><![CDATA[New Musical Part]]></comment>",
        "      <sPlug>",
        "        <id><![CDATA[ACA9C502-A04B-42b5-B2EB-5CEA36D16FCE]]></id>",
        "        <name><![CDATA[VOCALOID2 Compatible Style]]></name>",
        "        <version><![CDATA[3.0.0.1]]></version>",
        "      </sPlug>",
        "      <pStyle>",
        '        <v id="accent">50</v><v id="bendDep">8</v><v id="bendLen">0</v>',
        '        <v id="decay">50</v><v id="fallPort">0</v><v id="opening">127</v><v id="risePort">0</v>',
        "      </pStyle>",
        "      <singer><t>0</t><bs>0</bs><pc>0</pc></singer>",
    ]
    style = (
        "<nStyle>"
        '<v id="accent">50</v><v id="bendDep">8</v><v id="bendLen">0</v>'
        '<v id="decay">50</v><v id="fallPort">0</v><v id="opening">127</v><v id="risePort">0</v>'
        "</nStyle>"
    )
    for note in notes:
        lines.append("      <note>")
        lyric = note.get("lyric") or "あ"
        phoneme = note.get("phoneme") or "a"
        lines.append(f"        <t>{note['tick']}</t><dur>{note['dur_tick']}</dur><n>{note['midi']}</n><v>64</v>")
        lines.append(f"        <y><![CDATA[{lyric}]]></y><p><![CDATA[{phoneme}]]></p>")
        lines.append(f"        {style}")
        lines.append("      </note>")
    lines.append('      <cc><t>0</t><v id="PBS">2</v></cc>')
    for note in notes:
        lines.append(f'      <cc><t>{note["tick"]}</t><v id="PIT">0</v></cc>')
        for point in note["bend"][::2]:
            pit = int(round(max(-200, min(200, point["cents"])) / 200.0 * 8192))
            at = note["tick"] + sec_to_tick(point["t"], bpm)
            lines.append(f'      <cc><t>{at}</t><v id="PIT">{pit}</v></cc>')
        lines.append(f'      <cc><t>{note["tick"] + note["dur_tick"]}</t><v id="PIT">0</v></cc>')
    lines += [
        "    </vsPart>",
        "  </vsTrack>",
        "  <monoTrack><tNo>1</tNo><name><![CDATA[]]></name><comment><![CDATA[]]></comment></monoTrack>",
        "  <stTrack><tNo>2</tNo><name><![CDATA[Accompaniment]]></name><comment><![CDATA[]]></comment></stTrack>",
        "  <aux><id><![CDATA[]]></id><content><![CDATA[]]></content></aux>",
        "</vsq4>",
    ]
    with open(path, "w", encoding="utf-8", newline="\n") as handle:
        handle.write("\n".join(lines))


def clone_note(proto, note):
    item = copy.deepcopy(proto)
    item["lyric"] = note.get("lyric") or "あ"
    item["phoneme"] = note.get("phoneme") or "a"
    item["langID"] = 0
    item["isProtected"] = False
    item["pos"] = note["tick"]
    item["duration"] = note["dur_tick"]
    item["number"] = note["midi"]
    item["velocity"] = 64
    if "singingSkill" in item:
        item["singingSkill"]["duration"] = max(1, int(round(note["dur_tick"] * 158 / 480)))
    return item


def audio_track(proto_track, wav_path, bpm, seconds):
    offset = PRE_BARS * 4 * PPQ
    frames = 0
    with wave.open(wav_path, "rb") as handle:
        frames = handle.getnframes()
        seconds = frames / float(handle.getframerate())
    ticks = max(1, sec_to_tick(seconds, bpm))
    abs_path = os.path.abspath(wav_path)
    part = {
        "name": "accompaniment",
        "pos": offset,
        "duration": ticks,
        "begin": offset,
        "end": offset + ticks,
        "wavFilePath": abs_path,
        "waveFilePath": abs_path,
        "originalWaveFileName": os.path.basename(abs_path),
        "originalWaveFilePath": abs_path,
        "region": {"beginSample": 0, "endSample": frames},
    }
    track = {
        "type": 0,
        "name": "伴奏",
        "color": 1,
        "busNo": 0,
        "isFolded": False,
        "height": 0.0,
        "volume": copy.deepcopy(proto_track["volume"]),
        "panpot": copy.deepcopy(proto_track["panpot"]),
        "isMuted": False,
        "isSoloMode": False,
        "parts": [part],
    }
    return track, offset + ticks


def write_vpr(path, template_json, notes, bpm, title, accompaniment=None):
    with open(template_json, "r", encoding="utf-8") as handle:
        project = json.load(handle)
    proto_track = next(track for track in project["tracks"] if not track.get("isMuted") and track.get("parts"))
    proto = copy.deepcopy(proto_track["parts"][0]["notes"][0])
    part = copy.deepcopy(proto_track["parts"][0])
    offset = PRE_BARS * 4 * PPQ
    play = max(note["tick"] + note["dur_tick"] for note in notes) + PPQ
    part["name"] = "Melody"
    part["pos"] = offset
    part["duration"] = play
    part["notes"] = [clone_note(proto, note) for note in notes]
    track = copy.deepcopy(proto_track)
    track["name"] = "Melody"
    track["isMuted"] = False
    track["parts"] = [part]
    tracks = [track]
    loop_end = offset + play
    if accompaniment:
        audio, audio_end = audio_track(proto_track, accompaniment, bpm, 0)
        tracks.append(audio)
        loop_end = max(loop_end, audio_end)
    project["title"] = title
    project["tracks"] = tracks
    project["masterTrack"]["tempo"]["global"]["isEnabled"] = False
    project["masterTrack"]["tempo"]["events"] = [{"pos": 0, "value": int(round(bpm * 100))}]
    project["masterTrack"]["timeSig"]["events"] = [{"bar": 0, "numer": 4, "denom": 4}]
    project["masterTrack"]["loop"] = {"isEnabled": False, "begin": 0, "end": loop_end}
    payload = json.dumps(project, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("Project/sequence.json", payload)


def write_preview(path, notes, seconds, sr=22050):
    audio = np.zeros(int(seconds * sr), dtype=np.float32)
    for note in notes:
        start = int(note["start"] * sr)
        end = min(len(audio), int(note["end"] * sr))
        if end <= start:
            continue
        freq = 440.0 * (2.0 ** ((note["midi"] - 69) / 12.0))
        t = np.arange(end - start) / sr
        audio[start:end] = 0.2 * np.sin(2 * np.pi * freq * t)
    pcm = np.clip(audio * 32767, -32768, 32767).astype(np.int16)
    with wave.open(path, "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(sr)
        handle.writeframes(pcm.tobytes())


def energy_alignment(melody_wav, notes):
    import librosa

    audio, sr = librosa.load(melody_wav, sr=22050, mono=True)
    mask = np.zeros(len(audio), dtype=bool)
    for note in notes:
        mask[int(note["start"] * sr) : int(note["end"] * sr)] = True
    if not mask.any() or mask.all():
        return None
    on = float(np.mean(np.abs(audio[mask])))
    off = float(np.mean(np.abs(audio[~mask])))
    return {"note_abs": round(on, 5), "rest_abs": round(off, 5), "ratio": round(on / max(off, 1e-8), 2)}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--melody", required=True)
    parser.add_argument("--accompaniment", required=True)
    parser.add_argument("--out-dir", required=True)
    parser.add_argument("--rmvpe", required=True)
    parser.add_argument("--vpr-template", required=True)
    parser.add_argument("--title", default="Try it now")
    args = parser.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    times, f0 = extract_f0(args.melody, args.rmvpe)
    write_f0(os.path.join(args.out_dir, "f0.npz"), times, f0)
    np.save(os.path.join(args.out_dir, "f0.npy"), np.stack([times, f0], axis=1))
    notes = segment_notes(times, f0)
    bpm = estimate_bpm(args.accompaniment)
    attach_ticks(notes, bpm)
    align = energy_alignment(args.melody, notes)
    summary = {
        "title": args.title,
        "bpm": bpm,
        "time_sig": "4/4",
        "pre_bars": PRE_BARS,
        "frames": int(len(f0)),
        "voiced_ratio": round(float(np.mean(f0 > 0)), 3),
        "notes": len(notes),
        "midi_min": min(note["midi"] for note in notes),
        "midi_max": max(note["midi"] for note in notes),
        "energy_alignment": align,
        "lyric": "あ",
        "voice_in_vpr": "asa",
    }
    with open(os.path.join(args.out_dir, "notes.json"), "w", encoding="utf-8") as handle:
        json.dump({"summary": summary, "notes": notes}, handle, ensure_ascii=False, indent=2)
    write_midi(os.path.join(args.out_dir, "melody.mid"), notes, bpm, args.title)
    write_vsqx(os.path.join(args.out_dir, "melody.vsqx"), notes, bpm, args.title)
    write_vpr(
        os.path.join(args.out_dir, "melody.vpr"),
        args.vpr_template,
        notes,
        bpm,
        args.title,
    )
    duration = float(times[-1] + HOP) if len(times) else 0
    write_preview(os.path.join(args.out_dir, "preview_notes.wav"), notes, duration)
    print(json.dumps(summary, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
