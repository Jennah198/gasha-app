// Assembles video/out/gasha-demo.mp4 from the recorded scene clips.
//   node video/build.mjs            build everything from clips/ + narration/
//   SCENES=01,02,03 NAME=short node video/build.mjs   build a subset
// Per scene: frames → 30 fps, a browser address bar showing the page's real URL (with an
// "Offline" badge while the network is off), burned-in captions, narration placed at its cue.
// If a narration file is longer than the recorded scene, the last frame is held.
// Replace narration/NN.wav with your own recordings and re-run: no re-recording needed.
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(ROOT, "out"), TMP = path.join(ROOT, "out", "tmp");
mkdirSync(TMP, { recursive: true });
const SCENES = (process.env.SCENES || "01,02,03,04,05,06,07,08,09,10,11,12,13,14").split(",");
const NAME = process.env.NAME || "gasha-demo";
const LINES = JSON.parse(readFileSync(path.join(ROOT, "narration/lines.json"), "utf8"));
const FONT = "/usr/share/fonts/noto/NotoSans-Regular.ttf";
const FONT_B = "/usr/share/fonts/noto/NotoSans-SemiBold.ttf";
const ff = (args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: ["ignore", "inherit", "inherit"] });
const dur = (f) => +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim();
const ts = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return `${h}:${String(m).padStart(2, "0")}:${x.toFixed(2).padStart(5, "0")}`; };
const srtTs = (s) => { const ms = Math.round(s * 1000); const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), x = Math.floor((ms % 60000) / 1000); return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`; };
const assEsc = (t) => t.replace(/\\/g, "\\\\").replace(/\{/g, "(").replace(/\}/g, ")").replace(/\n/g, "\\N");

const STILL_SECS = 4.5;
const srt = [];
let offset = 0;
const parts = [];

for (const id of SCENES) {
  const dir = path.join(ROOT, "clips", id);
  const sc = JSON.parse(readFileSync(path.join(dir, "scene.json"), "utf8"));
  const end = sc.end / 1000;

  // 1. Frames → constant 30 fps video, 1920×1020.
  const list = sc.frames.map(([ms, f], i) => {
    const next = i + 1 < sc.frames.length ? sc.frames[i + 1][0] : sc.end;
    const start = i === 0 ? 0 : ms;
    return `file '${path.join(dir, "frames", f)}'\nduration ${Math.max(0.001, (next - start) / 1000).toFixed(3)}`;
  });
  list.push(`file '${path.join(dir, "frames", sc.frames[sc.frames.length - 1][1])}'`);
  writeFileSync(path.join(TMP, `${id}.txt`), list.join("\n"));

  // Still (scene 7: the exported Word file).
  let still = null;
  if (id === "07" && existsSync(path.join(dir, "export.docx"))) {
    const png = path.join(dir, "export-page1.png");
    if (!existsSync(png)) {
      execFileSync(process.env.SOFFICE || "soffice", ["--headless", "--convert-to", "pdf", "--outdir", dir, path.join(dir, "export.docx")], { stdio: "ignore", timeout: 180_000 });
      execFileSync("pdftoppm", ["-png", "-r", "120", "-f", "1", "-l", "1", "-singlefile", path.join(dir, "export.pdf"), path.join(dir, "export-page1")]);
    }
    still = png;
  }

  // 2. Length: the recording, any still, and the narration must all fit.
  const narr = path.join(ROOT, "narration", `${id}.wav`);
  const nStart = sc.narration != null ? sc.narration / 1000 : null;
  const nLen = nStart != null && existsSync(narr) ? dur(narr) : 0;
  const videoLen = end + (still ? STILL_SECS : 0);
  const L = Math.max(videoLen, nStart != null ? nStart + nLen + 0.6 : 0);

  // 3. Captions (+ keycaps) as ASS.
  const caps = [...sc.captions];
  if (still) caps.push({ t0: sc.end, t1: sc.end + STILL_SECS * 1000, text: "The exported Word file, opened in a word processor." });
  const ass = [
    "[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "WrapStyle: 0", "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    "Style: Cap,Noto Sans,34,&H00FFFFFF,&H00FFFFFF,&H4A2E1A1F,&H00000000,0,0,0,0,100,100,0,0,3,16,0,2,240,240,64,1",
    "Style: Key,Noto Sans,54,&H002E1A1F,&H002E1A1F,&H10FFFFFF,&H00000000,1,0,0,0,100,100,0,0,3,22,0,9,0,90,130,1",
    "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ...caps.map((c) => `Dialogue: 0,${ts(c.t0 / 1000)},${ts((c.t1 ?? sc.end) / 1000 + (c.t1 == null || c.t1 >= sc.end ? L - end : 0))},Cap,,0,0,0,,${assEsc(c.text)}`),
    ...(sc.keys ?? []).map((k) => `Dialogue: 0,${ts(k.t / 1000)},${ts(k.t / 1000 + 0.9)},Key,,0,0,0,,${assEsc(k.label)}`),
  ];
  const assFile = path.join(TMP, `${id}.ass`);
  writeFileSync(assFile, ass.join("\n"));

  // 4. Address bar text (the page's real URL) and offline badge windows.
  const url = (sc.url || "").replace(/^https?:\/\//, "");
  const urlFile = path.join(TMP, `${id}.url.txt`); writeFileSync(urlFile, url);
  const offFile = path.join(TMP, "offline.txt"); writeFileSync(offFile, "Offline");
  const offExpr = (sc.offline ?? []).map(([a, b]) => `between(t,${(a / 1000).toFixed(2)},${(b >= sc.end ? L : b / 1000).toFixed(2)})`).join("+") || "0";

  const vf = [
    "fps=30",
    "pad=1920:1080:0:60:color=0xDEE1E6",
    "drawbox=x=170:y=11:w=1580:h=38:color=white@1:t=fill",
    `drawtext=fontfile=${FONT}:text='‹  ›  ⟳':x=40:y=14:fontsize=26:fontcolor=0x5F6368`,
    `drawtext=fontfile=${FONT}:textfile=${urlFile}:x=196:y=19:fontsize=22:fontcolor=0x202124`,
    `drawbox=x=1622:y=16:w=118:h=28:color=0xB8325E@1:t=fill:enable='${offExpr}'`,
    `drawtext=fontfile=${FONT_B}:textfile=${offFile}:x=1645:y=19:fontsize=19:fontcolor=white:enable='${offExpr}'`,
    `tpad=stop_mode=clone:stop_duration=${Math.max(0, L - videoLen).toFixed(3)}`,
    `ass=${assFile}`,
    "scale=in_range=pc:out_range=tv",
    "format=yuv420p",
  ].join(",");

  const vin = ["-f", "concat", "-safe", "0", "-i", path.join(TMP, `${id}.txt`)];
  let filterV;
  const inputs = [...vin];
  if (still) {
    inputs.push("-loop", "1", "-t", String(STILL_SECS), "-i", still);
    filterV = `[0:v]trim=duration=${end.toFixed(3)},setpts=PTS-STARTPTS,fps=30,scale=1920:1020,setsar=1,format=yuvj420p[a];[1:v]crop=iw:ih*0.36:0:ih*0.04,scale=1700:-2,pad=1920:1020:(ow-iw)/2:(oh-ih)/2:color=0x8A8494,fps=30,setsar=1,format=yuvj420p[b];[a][b]concat=n=2:v=1:a=0[c];[c]${vf}[v]`;
  } else filterV = `[0:v]trim=duration=${end.toFixed(3)},setpts=PTS-STARTPTS,scale=1920:1020,setsar=1,${vf}[v]`;

  // 5. Audio: narration at its cue, plus any in-app audio (read-aloud) at its time.
  const aIn = [], aLabels = [];
  let idx = still ? 2 : 1;
  const audioFilters = [];
  if (nLen) { aIn.push("-i", narr); audioFilters.push(`[${idx}:a]aformat=sample_rates=48000:channel_layouts=mono,adelay=${Math.round(nStart * 1000)}:all=1[n]`); aLabels.push("[n]"); idx++; }
  let prevEnd = 0; // in-app audio pieces play one after another
  (sc.audio ?? []).forEach((a0, i) => {
    const f = path.join(ROOT, a0.file);
    if (!existsSync(f) || statSync(f).size < 1000) return; // failed responses (no voice for that piece)
    const a = { ...a0, t: Math.max(a0.t, prevEnd) };
    prevEnd = a.t + dur(f) * 1000;
    const cut = sc.audioCut != null ? Math.max(0, (sc.audioCut - a.t) / 1000) : null;
    if (cut === 0) return;
    aIn.push("-i", f);
    audioFilters.push(`[${idx}:a]aformat=sample_rates=48000:channel_layouts=mono,${cut ? `atrim=0:${cut.toFixed(3)},afade=t=out:st=${Math.max(0, cut - 0.15).toFixed(3)}:d=0.15,` : ""}volume=${a.gain * 0.8},adelay=${a.t}:all=1[x${i}]`);
    aLabels.push(`[x${i}]`); idx++;
  });
  aIn.push("-f", "lavfi", "-t", L.toFixed(3), "-i", "anullsrc=r=48000:cl=mono");
  audioFilters.push(`[${idx}:a]anull[s]`); aLabels.push("[s]");
  const filterA = `${audioFilters.join(";")};${aLabels.join("")}amix=inputs=${aLabels.length}:normalize=0:duration=longest,atrim=0:${L.toFixed(3)},aresample=48000,pan=stereo|c0=c0|c1=c0[a]`;

  const part = path.join(TMP, `${id}.mp4`);
  ff([...inputs, ...aIn, "-filter_complex", `${filterV};${filterA}`, "-map", "[v]", "-map", "[a]",
    "-t", L.toFixed(3), "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", "30", "-pix_fmt", "yuv420p", "-color_range", "tv",
    "-c:a", "aac", "-b:a", "160k", "-ar", "48000", part]);
  parts.push(part);

  // 6. Narration subtitles (SRT), split into sentences timed by length.
  if (nLen && LINES[id]) {
    const sents = LINES[id].match(/[^.!?]+[.!?]+/g) ?? [LINES[id]];
    const total = sents.reduce((a, s) => a + s.length, 0);
    let t = offset + nStart;
    for (const s of sents) { const d = (s.length / total) * nLen; srt.push([t, t + d, s.trim()]); t += d; }
  }
  console.log(`${id}: ${L.toFixed(1)}s (recorded ${end.toFixed(1)}s, narration ${nLen.toFixed(1)}s)`);
  offset += L;
}

writeFileSync(path.join(TMP, "parts.txt"), parts.map((p) => `file '${p}'`).join("\n"));
ff(["-f", "concat", "-safe", "0", "-i", path.join(TMP, "parts.txt"), "-c", "copy", "-movflags", "+faststart", path.join(OUT, `${NAME}.mp4`)]);
writeFileSync(path.join(OUT, `${NAME}.srt`), srt.map(([a, b, t], i) => `${i + 1}\n${srtTs(a)} --> ${srtTs(b)}\n${t}\n`).join("\n"));
console.log(`total ${offset.toFixed(1)}s → out/${NAME}.mp4, out/${NAME}.srt`);
if (!process.env.KEEP_TMP) rmSync(TMP, { recursive: true, force: true });
