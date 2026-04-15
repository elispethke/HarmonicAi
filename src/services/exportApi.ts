import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { MusicAnalysis } from '@/features/analysis/types';

export interface ExportOptions {
  title?: string;     // overrides analysis.title in the PDF
  fontSize?: number;
}

export interface ExportResult {
  uri: string;
  filename: string;
}

// ─── HTML builder ─────────────────────────────────────────────────────────────

function buildHtml(analysis: MusicAnalysis, options: ExportOptions = {}): string {
  const fontSize   = options.fontSize ?? 15;
  const title      = options.title ?? analysis.title ?? 'Análise Vocal';
  const artist     = analysis.artist ?? '';
  const date       = new Date(analysis.createdAt).toLocaleDateString('pt-BR');
  const confidence = Math.round(analysis.confidence * 100);

  const SECTION_PT: Record<string, string> = {
    Intro: 'Intro', Verse: 'Verso', 'Pre-Chorus': 'Pré-Refrão',
    Chorus: 'Refrão', Bridge: 'Ponte', Solo: 'Solo', Outro: 'Outro',
  };

  // Bar-organised display when BPM + chord timeline are available (4/4 assumed)
  const barDur    = analysis.bpm ? (4 * 60) / analysis.bpm : null;
  const rawChords = analysis.chords ?? [];

  const sectionsHtml = analysis.sections && analysis.sections.length > 0
    ? analysis.sections.map(s => {
        const label = SECTION_PT[s.name] ?? s.name;
        let chordsHtml: string;

        if (barDur !== null && rawChords.length > 0) {
          const sb = Math.round(s.startTime / barDur);
          const eb = Math.max(sb + 1, Math.round(s.endTime / barDur));
          const bars: string[] = [];
          for (let b = sb; b < eb; b++) {
            const t = b * barDur;
            let active = rawChords[0].chord;
            for (const c of rawChords) {
              if (c.time <= t) active = c.chord;
              else break;
            }
            bars.push(active);
          }
          chordsHtml = `<div class="bars-row">${bars.map(c => `<span class="bar">${c}</span>`).join('')}</div>`;
        } else {
          chordsHtml = `<div class="chords">${s.chords.join('  ')}</div>`;
        }

        return `
        <div class="section">
          <div class="section-label">${label}</div>
          ${chordsHtml}
        </div>`;
      }).join('\n')
    : `<div class="section"><div class="chords">${
        (analysis.fullCifra ?? '').replace(/\n/g, '<br/>')
      }</div></div>`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body {
    font-family: -apple-system, Helvetica, Arial, sans-serif;
    font-size: ${fontSize}px;
    color: #1A1040;
    background: #fff;
    padding: 40px 36px;
  }
  .title {
    font-size: 28px;
    font-weight: 800;
    color: #170D42;
    text-align: center;
    letter-spacing: -0.5px;
    margin-bottom: 4px;
  }
  .artist {
    font-size: 15px;
    color: #6B62A0;
    text-align: center;
    margin-bottom: 20px;
  }
  .meta {
    display: flex;
    justify-content: center;
    gap: 32px;
    padding: 12px 0;
    border-top: 1px solid #E0DCF8;
    border-bottom: 2px solid #7763ED;
    margin-bottom: 28px;
  }
  .meta-item { display: flex; flex-direction: column; align-items: center; gap: 2px; }
  .meta-label { font-size: 9px; text-transform: uppercase; letter-spacing: 1.2px; color: #9882F8; font-weight: 700; }
  .meta-value { font-size: 20px; font-weight: 800; color: #170D42; }
  .section { margin-bottom: 22px; }
  .section-label {
    font-size: 10px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 1.8px;
    color: #7763ED;
    margin-bottom: 8px;
    padding-left: 2px;
  }
  .chords {
    font-family: 'Courier New', monospace;
    font-size: ${fontSize + 3}px;
    font-weight: 700;
    letter-spacing: 3px;
    color: #170D42;
    line-height: 1.7;
  }
  .bars-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 4px;
  }
  .bar {
    font-family: 'Courier New', monospace;
    font-size: ${fontSize + 1}px;
    font-weight: 700;
    color: #170D42;
    border: 1.5px solid #7763ED;
    border-radius: 4px;
    padding: 5px 10px;
    min-width: 44px;
    text-align: center;
    letter-spacing: 1px;
  }
  .footer {
    margin-top: 40px;
    padding-top: 14px;
    border-top: 1px solid #E0DCF8;
    text-align: center;
    font-size: 10px;
    color: #9882F8;
  }
</style>
</head>
<body>
  <div class="title">${title}</div>
  ${artist ? `<div class="artist">${artist}</div>` : ''}
  <div class="meta">
    <div class="meta-item"><span class="meta-label">Tom</span><span class="meta-value">${analysis.key}</span></div>
    ${analysis.bpm ? `<div class="meta-item"><span class="meta-label">BPM</span><span class="meta-value">${analysis.bpm}</span></div>` : ''}
    <div class="meta-item"><span class="meta-label">Precisão</span><span class="meta-value">${confidence}%</span></div>
    <div class="meta-item"><span class="meta-label">Data</span><span class="meta-value" style="font-size:13px">${date}</span></div>
  </div>
  ${sectionsHtml}
  <div class="footer">Gerado por HarmoniqAI · harmoniqai.app</div>
</body>
</html>`;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Generate a real PDF using expo-print and optionally share it.
 * 🔌 STRIPE: gate behind plan check before calling this function.
 */
export async function exportToPdf(
  analysis: MusicAnalysis,
  options: ExportOptions = {},
): Promise<ExportResult> {
  const html = buildHtml(analysis, options);
  const { uri } = await Print.printToFileAsync({ html, base64: false });

  const rawTitle = options.title ?? analysis.title ?? 'vocal';
  const titleSlug = rawTitle.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '');
  const keySlug   = analysis.key.replace(/\s+/g, '_');
  const filename  = `${titleSlug}_${keySlug}.pdf`;

  return { uri, filename };
}

/**
 * Share a PDF file via the native share sheet.
 */
export async function shareFile(uri: string, _filename: string): Promise<void> {
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
  }
}

/**
 * Build a plain-text cifra string for clipboard/sharing.
 */
export function buildPlainTextCifra(analysis: MusicAnalysis): string {
  const lines: string[] = [
    analysis.title ?? 'Análise Vocal',
    analysis.artist ?? '',
    '',
    `Tom: ${analysis.key}`,
    analysis.bpm ? `BPM: ${analysis.bpm}` : '',
    `Precisão: ${Math.round(analysis.confidence * 100)}%`,
    '',
    '─'.repeat(40),
    '',
  ];

  if (analysis.sections) {
    for (const section of analysis.sections) {
      lines.push(`[${section.name}]`);
      lines.push(section.chords.join('  '));
      lines.push('');
    }
  } else if (analysis.fullCifra) {
    lines.push(analysis.fullCifra);
  }

  lines.push('─'.repeat(40));
  lines.push('Gerado por HarmoniqAI · harmoniqai.app');
  return lines.filter((l, i) => l !== '' || lines[i - 1] !== '').join('\n');
}
