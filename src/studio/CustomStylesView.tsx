import { Play } from 'lucide-react';
import { studioRegistry } from '../registry/studioRegistry';
import { MarkdownView } from '../components/MarkdownView';
import type { StudioRoute } from './router';

interface CustomStylesViewProps {
  onNavigate: (route: StudioRoute) => void;
}

export function CustomStylesView({ onNavigate }: CustomStylesViewProps) {
  const { customStyles } = studioRegistry;

  return (
    <div className="space-y-8 pb-16">
      <header className="space-y-3 border-b border-white/[0.08] pb-6">
        <p className="font-mono text-xs text-[#E5A93B]">
          Auto-Discovered Packages · styles/custom/*/style.json
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F4F0]">
          Custom Styles
        </h1>
        <p className="text-sm text-[#A1A1AA] max-w-[70ch] leading-relaxed">
          Independently developed reusable Style Packages authored using the studio&apos;s{' '}
          <code className="font-mono text-[#E5A93B]">STYLE-PACKAGE.md</code> specification. Adding a new folder under{' '}
          <code className="font-mono text-[#D4D4D8]">styles/custom/</code> automatically registers it here.
        </p>
      </header>

      <div className="space-y-8">
        {customStyles.map((entry) => {
          const m = entry.manifest;
          return (
            <article
              key={m.id}
              className="rounded-2xl bg-[#121216] border border-white/[0.08] p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
                <div className="space-y-1.5">
                  <p className="font-mono text-xs text-[#E5A93B]">
                    {m.id} · v{m.version} · {m.category}
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F4F4F0]">
                    {m.name}
                  </h2>
                  <p className="text-sm text-[#A1A1AA] max-w-[65ch]">{m.description}</p>
                </div>

                {m.exampleProductionId && (
                  <button
                    onClick={() =>
                      onNavigate({ view: 'player', kind: 'production', id: m.exampleProductionId! })
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#09090B] bg-[#E5A93B] rounded-lg hover:bg-[#EEB850] transition-colors cursor-pointer shrink-0"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Screen Example Production</span>
                  </button>
                )}
              </div>

              {/* Palette Swatches */}
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-semibold text-[#F4F4F0]">Color System</h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {m.palette.map((swatch) => (
                    <div
                      key={swatch.role}
                      className="rounded-lg bg-[#0D0D11] border border-white/[0.07] p-3 space-y-2"
                    >
                      <div
                        className="h-10 w-full rounded-md border border-white/[0.08]"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <div>
                        <p className="text-xs font-medium text-[#F4F4F0]">{swatch.role}</p>
                        <p className="font-mono text-[11px] text-[#A1A1AA]">{swatch.hex}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Camera & Animation Rules */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div className="space-y-2">
                  <h3 className="font-display text-sm font-semibold text-[#F4F4F0]">Camera Rules</h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#D4D4D8] leading-relaxed">
                    {m.cameraRules.map((rule, idx) => (
                      <li key={idx}>{rule}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-2">
                  <h3 className="font-display text-sm font-semibold text-[#F4F4F0]">Animation Rules</h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#D4D4D8] leading-relaxed">
                    {m.animationRules.map((rule, idx) => (
                      <li key={idx}>{rule}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Style Guide Markdown */}
              <div className="pt-4 border-t border-white/[0.08]">
                <MarkdownView content={entry.guideMarkdown} />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
