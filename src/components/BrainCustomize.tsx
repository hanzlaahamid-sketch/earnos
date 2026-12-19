"use client";
/** Compact live customization menu for Brain (backdrop style, intensity, accent, motion, custom AI instructions, clear chat). */
import { useState } from "react";
import { SlidersHorizontal, Trash2, X } from "lucide-react";
import {
  ACCENT_HEX,
  useBrainPrefs,
  writeBrainPrefs,
  type BackdropLevel,
  type BackdropStyle,
  type BrainAccent,
} from "./BrainBackdrop";

const STYLES: [BackdropStyle, string][] = [
  ["space", "Space & AI"],
  ["nebula", "Nebula"],
  ["mono", "Mono"],
  ["clean", "Clean"],
];
const LEVELS: [BackdropLevel, string][] = [
  ["subtle", "Subtle"],
  ["medium", "Medium"],
  ["vivid", "Vivid"],
];
const ACCENTS: [BrainAccent, string][] = [
  ["gold", "Gold"],
  ["cyan", "Cyan"],
  ["violet", "Violet"],
  ["emerald", "Emerald"],
  ["mono", "Mono"],
];

export function BrainCustomize({ onClearChat, clearLabel = "Clear chat" }: { onClearChat?: () => void; clearLabel?: string }) {
  const prefs = useBrainPrefs();
  const [open, setOpen] = useState(false);

  const patch = (part: Partial<typeof prefs>) => writeBrainPrefs({ ...prefs, ...part });

  return (
    <div className="brain-custom-wrap">
      <button
        type="button"
        className="brain-custom-btn"
        aria-expanded={open}
        aria-label="Customize Brain"
        title="Customize Brain appearance & instructions"
        onClick={() => setOpen((o) => !o)}
      >
        <SlidersHorizontal size={17} strokeWidth={1.7} />
        <span className="brain-custom-lbl">Customize</span>
      </button>

      {open && (
        <div className="brain-custom-panel" role="dialog" aria-label="Customize Brain">
          <div className="brain-custom-head">
            <strong>Customize Brain</strong>
            <button type="button" aria-label="Close" onClick={() => setOpen(false)}><X size={16} /></button>
          </div>

          <div className="brain-custom-group">
            <span>Background</span>
            <div className="chip-row">
              {STYLES.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={prefs.style === id} onClick={() => patch({ style: id })}>{label}</button>
              ))}
            </div>
          </div>

          {prefs.style !== "clean" && (
            <>
              <div className="brain-custom-group">
                <span>Doodle glow</span>
                <div className="chip-row">
                  {LEVELS.map(([id, label]) => (
                    <button key={id} type="button" aria-pressed={prefs.level === id} onClick={() => patch({ level: id })}>{label}</button>
                  ))}
                </div>
              </div>
              <div className="brain-custom-group">
                <span>Live motion</span>
                <div className="chip-row">
                  <button type="button" aria-pressed={prefs.motion} onClick={() => patch({ motion: true })}>On</button>
                  <button type="button" aria-pressed={!prefs.motion} onClick={() => patch({ motion: false })}>Still</button>
                </div>
              </div>
            </>
          )}

          <div className="brain-custom-group">
            <span>Accent colour</span>
            <div className="swatch-row">
              {ACCENTS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={prefs.accent === id}
                  style={{ background: ACCENT_HEX[id] }}
                  onClick={() => patch({ accent: id })}
                />
              ))}
            </div>
          </div>

          <label className="brain-custom-group">
            <span>Custom instructions</span>
            <textarea
              rows={2}
              maxLength={400}
              placeholder="e.g. Always be direct, use Roman Urdu, give numbers first…"
              value={prefs.customPrompt}
              onChange={(e) => patch({ customPrompt: e.target.value })}
            />
          </label>

          {onClearChat && (
            <button
              type="button"
              className="brain-clear-btn"
              onClick={() => { onClearChat(); setOpen(false); }}
            >
              <Trash2 size={14} /> {clearLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
