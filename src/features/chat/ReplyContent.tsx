import { Copy } from 'lucide-react';
import Markdown from 'react-markdown';
import highlighter from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import typescript from 'highlight.js/lib/languages/typescript';
import { codeBody } from './code-block';

const languages = { bash, javascript, json, python, typescript };
for (const [name, language] of Object.entries(languages)) highlighter.registerLanguage(name, language);
const aliases = { py: 'python', js: 'javascript', ts: 'typescript', sh: 'bash' } as Record<string, string>;
const labels: Record<string, string> = { python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript', json: 'JSON', bash: 'Shell' };

export function ReplyContent({ text, copy }: { text: string; copy: (text: string) => void }) {
  return <div className="reply-markdown"><Markdown skipHtml disallowedElements={['img']} components={{
    pre({ node, children }) {
      const code = node?.children.find(child => child.type === 'element' && child.tagName === 'code');
      if (!code || code.type !== 'element') return <pre>{children}</pre>;
      const tag = (Array.isArray(code.properties.className) ? code.properties.className : [])
        .map(String).find(name => name.startsWith('language-'))?.slice(9).toLowerCase() ?? '';
      const language = Object.hasOwn(aliases, tag) ? aliases[tag] : tag;
      const fallback = code.children.map(child => child.type === 'text' ? child.value : '').join('');
      const start = node?.position?.start.offset;
      const end = node?.position?.end.offset;
      const raw = start !== undefined && end !== undefined ? codeBody(text.slice(start, end), fallback) : fallback;
      const highlighted = Object.hasOwn(languages, language)
        ? highlighter.highlight(raw, { language, ignoreIllegals: true }).value : null;
      return <div className="code-block">
        <div className="code-header"><span>{labels[language] || 'Code'}</span>
          <button className="plain-button" onClick={() => copy(raw)}><Copy size={15} aria-hidden="true" /> Copy code</button></div>
        <pre tabIndex={0} aria-label="Code block">{highlighted
          ? <code dangerouslySetInnerHTML={{ __html: highlighted }} />
          : <code>{raw}</code>}</pre>
      </div>;
    },
  }}>{text}</Markdown></div>;
}
