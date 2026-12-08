import { useEffect, useMemo, useState } from 'react';
import { studioRegistry } from '../registry/studioRegistry';
import { MarkdownView } from '../components/MarkdownView';

interface SkillsDocsViewProps {
  initialDocId?: string;
}

export function SkillsDocsView({ initialDocId }: SkillsDocsViewProps) {
  const { rootDocs, skills } = studioRegistry;
  const allDocs = useMemo(() => [...rootDocs, ...skills], [rootDocs, skills]);
  const [selectedId, setSelectedId] = useState<string>(initialDocId || rootDocs[0]?.id || 'agents');

  useEffect(() => {
    if (initialDocId) setSelectedId(initialDocId);
  }, [initialDocId]);

  const activeDoc = allDocs.find((d) => d.id === selectedId) ?? allDocs[0];

  return (
    <div className="space-y-8 pb-16">
      <header className="space-y-3 border-b border-white/[0.08] pb-6">
        <p className="font-mono text-xs text-[#E5A93B]">
          ChatGPT & GitHub Filmmaking Environment · Read-Only Reference
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F4F0]">
          Agent Skills &amp; Workflow Documentation
        </h1>
        <p className="text-sm text-[#A1A1AA] max-w-[70ch] leading-relaxed">
          Cinema Studio separates creative direction from playback. External coding agents (ChatGPT via GitHub) read these repository guides and Agent Skills to author treatments, deterministic renderers, audio tracks, and QA reviews before committing new Production Packages.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Document Selector Rail */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="space-y-2">
            <h2 className="font-display text-xs font-semibold text-[#A1A1AA] px-2">
              Repository Specifications
            </h2>
            <div className="space-y-1">
              {rootDocs.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => setSelectedId(doc.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                    activeDoc?.id === doc.id
                      ? 'bg-[#191815] border-[#E5A93B]/60 text-[#F4F4F0]'
                      : 'bg-[#121216] border-white/[0.06] text-[#A1A1AA] hover:text-[#F4F4F0]'
                  }`}
                >
                  <p className="font-mono text-xs font-medium text-[#F4F4F0]">{doc.title}</p>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5">{doc.role}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-xs font-semibold text-[#A1A1AA] px-2">
              Agent Skills ({skills.length})
            </h2>
            <div className="space-y-1">
              {skills.map((sk) => (
                <button
                  key={sk.id}
                  onClick={() => setSelectedId(sk.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                    activeDoc?.id === sk.id
                      ? 'bg-[#191815] border-[#E5A93B]/60 text-[#F4F4F0]'
                      : 'bg-[#121216] border-white/[0.06] text-[#A1A1AA] hover:text-[#F4F4F0]'
                  }`}
                >
                  <p className="text-xs font-semibold text-[#F4F4F0]">{sk.title}</p>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5">{sk.role}</p>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Rendered Document Reader */}
        <article className="lg:col-span-8 rounded-2xl bg-[#121216] border border-white/[0.08] p-6 sm:p-8 space-y-4">
          {activeDoc && (
            <>
              <div className="border-b border-white/[0.08] pb-4">
                <p className="font-mono text-xs text-[#E5A93B]">{activeDoc.path}</p>
                <h2 className="font-display text-2xl font-semibold text-[#F4F4F0] mt-1">
                  {activeDoc.title}
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-1">{activeDoc.role}</p>
              </div>
              <MarkdownView content={activeDoc.content} />
            </>
          )}
        </article>
      </div>
    </div>
  );
}
