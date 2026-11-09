#!/usr/bin/env node
/**
 * 把录好的台词塞进游戏，生成可直接上传 Toy 的单文件 HTML。
 *
 * 用法：
 *   node tools/embed-audio.mjs --hit hit.wav --dodge dodge.wav
 *   node tools/embed-audio.mjs --hit hit.mp3            # 只换命中台词
 *   node tools/embed-audio.mjs --hit hit.wav --in game-v0.4-tape.html --out game-v0.5.html
 *   node tools/embed-audio.mjs --hit hit.wav --pitch -4     # 把声音压低 4 个半音
 *   node tools/embed-audio.mjs --hit hit.wav --pitch -4 --tv  # 再加一层"旧电视"音色
 *
 * 会做四件事：
 *   1. 剪掉首尾静音、统一响度
 *   2. 重采样成 22.05kHz 单声道、64kbps mp3（够用且小）
 *   3. 转 base64 内联进 HTML
 *   4. 输出新文件，原文件不动
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync, rmSync } from 'node:fs';
import { dirname, resolve, basename } from 'node:path';

const argv = process.argv.slice(2);
const arg = (name, def) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : def;
};

const hitPath   = arg('hit', null);
const dodgePath = arg('dodge', null);
const inFile    = arg('in', 'game-v0.4-tape.html');
const outFile   = arg('out', null);
const pitchSemi = parseFloat(arg('pitch', '0')) || 0;
const tvMode    = argv.includes('--tv');

if (!hitPath && !dodgePath) {
  console.error('至少给一个：--hit hit.wav 或 --dodge dodge.wav');
  process.exit(1);
}
for (const p of [hitPath, dodgePath].filter(Boolean)) {
  if (!existsSync(p)) { console.error('找不到文件：' + p); process.exit(1); }
}
if (!existsSync(inFile)) { console.error('找不到游戏文件：' + inFile); process.exit(1); }

const out = outFile || inFile.replace(/\.html?$/, '') + '-built.html';
const tmp = resolve(dirname(out), '.audio-tmp');
if (!existsSync(tmp)) mkdirSync(tmp);

function toMp3(src, name) {
  const dst = resolve(tmp, name + '.mp3');
  const parts = [];

  // 变调：先重采样再变速，等于降调但时长不变
  if (pitchSemi !== 0) {
    const ratio = Math.pow(2, pitchSemi / 12);
    parts.push('aresample=22050');
    parts.push(`asetrate=${Math.round(22050 * ratio)}`);
    parts.push('aresample=22050');
    parts.push(`atempo=${(1 / ratio).toFixed(4)}`);
  }

  // 剪掉首尾静音 + 压成 22.05k 单声道 + 统一响度
  // 电视味：削掉低频、掐掉高频、压一下动态，再垫一层底噪
  if (tvMode) {
    parts.push('highpass=f=200');
    parts.push('lowpass=f=3600');
    parts.push('acompressor=threshold=-20dB:ratio=5:attack=4:release=90');
    parts.push('volume=1.15');
  }

  const af = [...parts,
    'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB',
    'areverse',
    'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB',
    'areverse',
    'loudnorm=I=-16:TP=-1.5:LRA=11'
  ].join(',');

  const extra = tvMode ? ['-af', af + ',alimiter=limit=0.95'] : ['-af', af];
  execFileSync('ffmpeg', ['-y', '-i', src, ...extra, '-ar', '22050', '-ac', '1', '-b:a', '64k', dst], {
    stdio: ['ignore', 'ignore', 'pipe']
  });
  return dst;
}

function toDataUri(file) {
  const b = readFileSync(file);
  return 'data:audio/mpeg;base64,' + b.toString('base64');
}

const clips = { hit: null, dodge: null };
if (hitPath)   { console.log('处理命中台词 …'); clips.hit   = toDataUri(toMp3(hitPath, 'hit')); }
if (dodgePath) { console.log('处理躲开台词 …'); clips.dodge = toDataUri(toMp3(dodgePath, 'dodge')); }

let html = readFileSync(inFile, 'utf8');

const line = /const CLIPS = \{[\s\S]*?\};/;
if (!line.test(html)) {
  console.error('没找到 CLIPS 声明，确认你传的是 game-v0.4-tape.html 或之后的版本');
  process.exit(1);
}

const fmt = v => v ? `'${v}'` : 'null';
html = html.replace(line, `const CLIPS = { hit: ${fmt(clips.hit)}, dodge: ${fmt(clips.dodge)} };`);

writeFileSync(out, html, 'utf8');
rmSync(tmp, { recursive: true, force: true });

const kb = n => (n / 1024).toFixed(1) + ' KB';
console.log('');
console.log('完成 → ' + out);
console.log('  命中台词  ' + (clips.hit ? kb(clips.hit.length) : '未替换'));
console.log('  躲开台词  ' + (clips.dodge ? kb(clips.dodge.length) : '未替换'));
console.log('  文件大小  ' + kb(statSync(out).size));
console.log('');
console.log('这个文件双击就能玩，也就是能直接传 Toy 的那份。');
