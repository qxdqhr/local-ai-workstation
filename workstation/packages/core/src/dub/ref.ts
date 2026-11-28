/**
 * 推理配置里的固定参考音。
 *
 * 界面不管理 wav。api_v2 的 /tts 仍然要 ref_audio_path，
 * 所以从 GPT_SoVITS/configs/tts_infer.yaml 的 custom 段读这三项。
 * 缺任何一项，试听和导出都在开声前失败。
 */

export interface ParsedRef {
  present: { ref_audio_path: boolean; prompt_text: boolean; prompt_lang: boolean };
  refAudioPath: string;
  promptText: string;
  promptLang: string;
}

export function parseInferRef(yaml: string): ParsedRef {
  const present = { ref_audio_path: false, prompt_text: false, prompt_lang: false };
  let section = "";
  const values: Record<string, string> = {};
  for (const line of yaml.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      section = line.replace(/:.*/, "").trim();
      continue;
    }
    if (section !== "custom") continue;
    const matched = line.match(/^\s+([A-Za-z0-9_]+):\s*(.*)$/);
    if (!matched) continue;
    let value = matched[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[matched[1]] = value;
    if (matched[1] in present) present[matched[1] as keyof typeof present] = true;
  }
  return {
    present,
    refAudioPath: values.ref_audio_path ?? "",
    promptText: values.prompt_text ?? "",
    promptLang: values.prompt_lang ?? "",
  };
}

export function refProblems(parsed: ParsedRef, fileExists: (file: string) => boolean): string[] {
  const problems: string[] = [];
  const where = "GPT_SoVITS/configs/tts_infer.yaml 的 custom 段";
  if (!parsed.present.ref_audio_path || !parsed.refAudioPath.trim()) {
    problems.push(`${where}缺少 ref_audio_path`);
  } else if (!fileExists(parsed.refAudioPath)) {
    problems.push(`参考音文件不存在：${parsed.refAudioPath}`);
  }
  if (!parsed.present.prompt_text || !parsed.promptText.trim()) {
    problems.push(`${where}缺少 prompt_text`);
  }
  if (!parsed.present.prompt_lang || !parsed.promptLang.trim()) {
    problems.push(`${where}缺少 prompt_lang`);
  }
  return problems;
}
