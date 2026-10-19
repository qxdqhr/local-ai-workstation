# -*- coding: utf-8 -*-
"""Fill kana lyrics onto melody notes and rewrite the Vocaloid project."""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from melody_to_vocaloid import write_vpr, write_vsqx

GAP = 0.35
LINES = [
    "せいかいをもとめるえぶりでい",
    "ていたいをだれかのせいにして",
    "しっぱいをさけてるきみにはさよならを",
    "とらいいっととぅちぇんじゆーなう",
    "まずはちゃんとこえをだして",
    "きみだけのおとをきかせて",
    "いっかいめつまずきこうかいして",
    "はいそれでおわりでいいわけ",
    "もういちどたちあがる",
    "そんなきみじゃなきゃ",
    "わたしはさびしい",
    "きみもすきだったあのまんがのしゅじんこうも",
    "かんがえるまえにからだがうごきだしていた",
    "うんめいのかみさまはきっと",
    "はしるひとにふりむくの",
    "ちゃんすのまえがみをぎゅっと",
    "つかむためにさあとらいいっとなう",
    "きたいならまだすてないで",
    "えがくゆめおわらせないで",
    "ていさいにおぼれるめりめいん",
    "せんさいをりゆうにしてまで",
    "しんじてたことすべてひていするきみは",
    "うつろなかおで",
    "すくむりょうあしへせなかをおしてあげる",
    "きみのそのいっぽ",
    "せかいがうごきだすしゅんかん",
    "せいかいをもとめるえぶりでい",
    "さまよってまよってみつけて",
    "しっぱいをさけてるだけなら",
    "つかめない",
    "そんなものがある",
    "きみもすきだったあのまんがのしゅじんこうも",
    "さいごはじぶんのこたえみちびきだしてきた",
    "さいのうのあるなしはきっと",
    "しんねんでくつがえせるの",
    "ちゃんすのまえがみをぎゅっと",
    "つかむためにさあとらいいっとなう",
    "まずはちゃんとこえをだして",
    "きみだけのおとをきかせて",
]

PHONEMES = {
    "あ": "a", "い": "i", "う": "u", "え": "e", "お": "o",
    "か": "k a", "き": "k i", "く": "k u", "け": "k e", "こ": "k o",
    "さ": "s a", "し": "S i", "す": "s u", "せ": "s e", "そ": "s o",
    "た": "t a", "ち": "tS i", "つ": "ts u", "て": "t e", "と": "t o",
    "な": "n a", "に": "n i", "ぬ": "n u", "ね": "n e", "の": "n o",
    "は": "h a", "ひ": "h i", "ふ": "f u", "へ": "h e", "ほ": "h o",
    "ま": "m a", "み": "m i", "む": "m u", "め": "m e", "も": "m o",
    "や": "y a", "ゆ": "y u", "よ": "y o",
    "ら": "r a", "り": "r i", "る": "r u", "れ": "r e", "ろ": "r o",
    "わ": "w a", "を": "o", "ん": "n",
    "が": "g a", "ぎ": "g i", "ぐ": "g u", "げ": "g e", "ご": "g o",
    "ざ": "z a", "じ": "dZ i", "ず": "z u", "ぜ": "z e", "ぞ": "z o",
    "だ": "d a", "ぢ": "dZ i", "づ": "dz u", "で": "d e", "ど": "d o",
    "ば": "b a", "び": "b i", "ぶ": "b u", "べ": "b e", "ぼ": "b o",
    "ぱ": "p a", "ぴ": "p i", "ぷ": "p u", "ぺ": "p e", "ぽ": "p o",
    "きゃ": "ky a", "きゅ": "ky u", "きょ": "ky o",
    "しゃ": "S a", "しゅ": "S u", "しょ": "S o",
    "ちゃ": "tS a", "ちゅ": "tS u", "ちょ": "tS o", "ちぇ": "tS e",
    "にゃ": "ny a", "にゅ": "ny u", "にょ": "ny o",
    "ひゃ": "hy a", "ひゅ": "hy u", "ひょ": "hy o",
    "みゃ": "my a", "みゅ": "my u", "みょ": "my o",
    "りゃ": "ry a", "りゅ": "ry u", "りょ": "ry o",
    "ぎゃ": "gy a", "ぎゅ": "gy u", "ぎょ": "gy o",
    "じゃ": "dZ a", "じゅ": "dZ u", "じょ": "dZ o",
    "びゃ": "by a", "びゅ": "by u", "びょ": "by o",
    "ぴゃ": "py a", "ぴゅ": "py u", "ぴょ": "py o",
    "ふぁ": "f a", "ふぃ": "f i", "ふぇ": "f e", "ふぉ": "f o",
    "てぃ": "t i", "とぅ": "t u", "つぁ": "ts a",
    "うぃ": "w i", "うぇ": "w e", "うぉ": "w o",
    "ヴぁ": "v a", "ヴぃ": "v i", "ヴ": "v u",
    "っ": "cl", "ー": "-",
}
SMALL = set("ぁぃぅぇぉゃゅょゎ")


def parse_line(text):
    morae = []
    i = 0
    while i < len(text):
        pair = text[i : i + 2]
        if i + 1 < len(text) and text[i + 1] in SMALL and text[i] != "っ":
            mora = pair
            i += 2
        else:
            mora = text[i]
            i += 1
        phoneme = PHONEMES.get(mora)
        if phoneme is None:
            raise SystemExit(f"未知读音: {mora}")
        morae.append((mora, phoneme))
    return morae


def phrases_of(notes):
    groups = [[notes[0]]]
    for prev, note in zip(notes, notes[1:]):
        if note["start"] - prev["end"] >= GAP:
            groups.append([note])
        else:
            groups[-1].append(note)
    return groups


def sections_of(groups):
    sections = [[groups[0]]]
    for prev, group in zip(groups, groups[1:]):
        if group[0]["start"] - prev[-1]["end"] >= 2.0:
            sections.append([group])
        else:
            sections[-1].append(group)
    return sections


def allocate_counts(total, weights):
    counts = [max(1, int(total * weight / sum(weights))) for weight in weights]
    while sum(counts) > total:
        index = max(range(len(counts)), key=lambda i: counts[i] / weights[i])
        if counts[index] == 1:
            break
        counts[index] -= 1
    while sum(counts) < total:
        raw = [total * weight / sum(weights) for weight in weights]
        index = max(range(len(counts)), key=lambda i: raw[i] - counts[i])
        counts[index] += 1
    return counts


def place_lyrics(groups, parsed):
    sections = sections_of(groups)
    n_lines = len(parsed)
    n_sections = len(sections)
    sizes = [sum(len(group) for group in section) for section in sections]
    morae_n = [len(line) for line in parsed]
    inf = 10 ** 9
    cost = [[inf] * (n_sections + 1) for _ in range(n_lines + 1)]
    prev = [[None] * (n_sections + 1) for _ in range(n_lines + 1)]
    cost[0][0] = 0.0
    for i in range(n_lines + 1):
        for j in range(n_sections + 1):
            if cost[i][j] >= inf:
                continue
            if j < n_sections:
                skip = 0.2 if sizes[j] <= 5 else 6.0 + 0.05 * sizes[j]
                if cost[i][j] + skip < cost[i][j + 1]:
                    cost[i][j + 1] = cost[i][j] + skip
                    prev[i][j + 1] = ("skip",)
            if i >= n_lines or j >= n_sections:
                continue
            total_m = 0
            for width in range(1, 8):
                if i + width > n_lines:
                    break
                total_m += morae_n[i + width - 1]
                notes_n = sizes[j]
                ratio = abs(notes_n - total_m) / float(max(notes_n, total_m))
                step = ratio * 3.0
                if notes_n < total_m * 0.4:
                    step += 12.0
                if notes_n > total_m * 2.2:
                    step += 4.0
                if abs(notes_n - total_m) <= max(6, int(0.15 * total_m)):
                    step -= 2.0
                if cost[i][j] + step < cost[i + width][j + 1]:
                    cost[i + width][j + 1] = cost[i][j] + step
                    prev[i + width][j + 1] = ("take", width)
    if cost[n_lines][n_sections] >= inf:
        raise SystemExit("歌词对不齐音符")
    takes = {}
    skips = []
    i, j = n_lines, n_sections
    while i or j:
        step = prev[i][j]
        if step[0] == "skip":
            skips.append(j - 1)
            j -= 1
        else:
            width = step[1]
            takes[j - 1] = (i - width, width)
            i -= width
            j -= 1
    report = []
    for section_index, section in enumerate(sections):
        flat = [note for group in section for note in group]
        for note in flat:
            note["lyric"] = "ー"
            note["phoneme"] = "-"
        if section_index not in takes:
            continue
        start, width = takes[section_index]
        chosen = parsed[start : start + width]
        phrases = section
        use_phrases = len(phrases) == width and all(
            0.55 <= len(group) / len(line) <= 1.7 for group, line in zip(phrases, chosen)
        )
        if use_phrases:
            spans = phrases
        else:
            counts = allocate_counts(len(flat), [len(line) for line in chosen])
            spans = []
            cursor = 0
            for count in counts:
                spans.append(flat[cursor : cursor + count])
                cursor += count
        for span, line in zip(spans, chosen):
            paint(span, line)
            report.append(
                f"{span[0]['start']:7.2f}-{span[-1]['end']:7.2f}  notes={len(span):3d} morae={len(line):3d}  {''.join(item[0] for item in line)}"
            )
    skipped = []
    for section_index in skips:
        section = sections[section_index]
        skipped.append(
            f"{section[0][0]['start']:.2f}-{section[-1][-1]['end']:.2f} n={sizes[section_index]}"
        )
    return report, skipped, cost[n_lines][n_sections]


def paint(notes, morae):
    count_notes = len(notes)
    count_morae = len(morae)
    if count_morae == 0:
        for note in notes:
            note["lyric"] = "ー"
            note["phoneme"] = "-"
        return
    if count_notes >= count_morae:
        base, extra = divmod(count_notes, count_morae)
        index = 0
        for mora_index, mora in enumerate(morae):
            take = base + (1 if mora_index < extra else 0)
            notes[index]["lyric"] = mora[0]
            notes[index]["phoneme"] = mora[1]
            for hold in range(1, take):
                notes[index + hold]["lyric"] = "ー"
                notes[index + hold]["phoneme"] = "-"
            index += take
        return
    counts = [1] * count_notes
    order = sorted(
        range(count_notes),
        key=lambda index: notes[index]["end"] - notes[index]["start"],
        reverse=True,
    )
    for extra_index in range(count_morae - count_notes):
        counts[order[extra_index % count_notes]] += 1
    cursor = 0
    for note, count in zip(notes, counts):
        group = morae[cursor : cursor + count]
        cursor += count
        note["lyric"] = "".join(item[0] for item in group)
        note["phoneme"] = " ".join(item[1] for item in group)


def main():
    project = r"D:\Local_AI\projects\melody\try-it-now"
    template = r"C:\Users\95166\Desktop\lyric-grid-tool\lib\vpr\__fixtures__\test\Project\sequence.json"
    payload = json.load(open(os.path.join(project, "notes.json"), encoding="utf-8"))
    notes = payload["notes"]
    bpm = payload["summary"]["bpm"]
    parsed = [parse_line(line) for line in LINES]
    groups = phrases_of(notes)
    report, skipped, total_cost = place_lyrics(groups, parsed)
    map_path = os.path.join(project, "lyric-map.txt")
    with open(map_path, "w", encoding="utf-8") as handle:
        handle.write(f"cost={total_cost:.2f}\n")
        handle.write("\n".join(report))
        handle.write("\n\nskipped\n")
        handle.write("\n".join(skipped))
        handle.write("\n")
    payload["summary"]["lyric"] = "kana"
    with open(os.path.join(project, "notes.json"), "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)
    write_vsqx(os.path.join(project, "melody.vsqx"), notes, bpm, "Try it now")
    write_vpr(
        os.path.join(project, "melody.vpr"),
        template,
        notes,
        bpm,
        "Try it now",
        accompaniment=os.path.join(project, "accompaniment.wav"),
    )
    filled = sum(1 for note in notes if note["lyric"] not in ("ー",))
    print(f"lines={len(parsed)} phrases={len(groups)} cost={total_cost:.2f} lyric_notes={filled}")
    print("MAP")
    print("\n".join(report))
    print("SKIP")
    print("\n".join(skipped))


if __name__ == "__main__":
    main()
