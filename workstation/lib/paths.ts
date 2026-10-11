import path from "path";

export const WORKSTATION_ROOT = process.cwd();
export const LOCAL_AI_ROOT = path.resolve(WORKSTATION_ROOT, "..");

export const PATHS = {
  jobsDir: path.join(WORKSTATION_ROOT, "data", "jobs"),
  logsDir: path.join(WORKSTATION_ROOT, "data", "logs"),
  workJobs: path.join(LOCAL_AI_ROOT, "work", "jobs"),
  voices: path.join(LOCAL_AI_ROOT, "models", "voices"),
  rvcWeights: path.join(LOCAL_AI_ROOT, "models", "rvc", "weights"),
  rvcIndexes: path.join(LOCAL_AI_ROOT, "models", "rvc", "indexes"),
  uvrWeights: path.join(LOCAL_AI_ROOT, "models", "uvr"),
  comfy: path.join(LOCAL_AI_ROOT, "tools", "ComfyUI"),
  indexTts: path.join(LOCAL_AI_ROOT, "tools", "IndexTTS"),
  indexPython: path.join(LOCAL_AI_ROOT, "tools", "IndexTTS", ".venv", "Scripts", "python.exe"),
  rvc: path.join(LOCAL_AI_ROOT, "tools", "RVC"),
  rvcPython: "D:\\anaconda3\\envs\\rvc\\python.exe",
  gptsovits: path.join(LOCAL_AI_ROOT, "tools", "GPT-SoVITS"),
  gptsovitsPython: "D:\\anaconda3\\envs\\GPTSoVits\\python.exe",
  pythonDir: path.join(WORKSTATION_ROOT, "python"),
  ffmpegDir: "C:\\Users\\95166\\AppData\\Local\\ffmpeg\\ffmpeg-9.0.2-essentials_build\\bin",
};

export function jobWorkDir(id: string) {
  return path.join(PATHS.workJobs, id);
}
