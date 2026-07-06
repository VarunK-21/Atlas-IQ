import ReactMarkdown from "react-markdown";
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
import bash from "react-syntax-highlighter/dist/esm/languages/prism/bash";
import css from "react-syntax-highlighter/dist/esm/languages/prism/css";
import javascript from "react-syntax-highlighter/dist/esm/languages/prism/javascript";
import json from "react-syntax-highlighter/dist/esm/languages/prism/json";
import markdown from "react-syntax-highlighter/dist/esm/languages/prism/markdown";
import python from "react-syntax-highlighter/dist/esm/languages/prism/python";
import sql from "react-syntax-highlighter/dist/esm/languages/prism/sql";
import typescript from "react-syntax-highlighter/dist/esm/languages/prism/typescript";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import remarkGfm from "remark-gfm";
import { CopyButton } from "./CopyButton";

type MarkdownMessageProps = {
  content: string;
};

SyntaxHighlighter.registerLanguage("bash", bash);
SyntaxHighlighter.registerLanguage("css", css);
SyntaxHighlighter.registerLanguage("javascript", javascript);
SyntaxHighlighter.registerLanguage("json", json);
SyntaxHighlighter.registerLanguage("markdown", markdown);
SyntaxHighlighter.registerLanguage("python", python);
SyntaxHighlighter.registerLanguage("sql", sql);
SyntaxHighlighter.registerLanguage("typescript", typescript);

export function MarkdownMessage({ content }: MarkdownMessageProps) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        a: ({ children, ...props }) => (
          <a
            className="text-secondary underline decoration-secondary/30 underline-offset-4 hover:text-primary"
            rel="noreferrer"
            target="_blank"
            {...props}
          >
            {children}
          </a>
        ),
        code: ({ children, className, ...props }) => {
          const match = /language-(\w+)/.exec(className ?? "");
          const code = String(children).replace(/\n$/, "");

          if (!match) {
            return (
              <code
                className="rounded-md border border-white/10 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[0.9em] text-primary"
                {...props}
              >
                {children}
              </code>
            );
          }

          return (
            <div className="my-4 overflow-hidden rounded-2xl border border-white/10 bg-[#0b0c10]">
              <div className="flex items-center justify-between border-b border-white/8 px-4 py-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-outline">
                  {match[1]}
                </span>
                <CopyButton label="Copy code" value={code} />
              </div>
              <SyntaxHighlighter
                PreTag="div"
                customStyle={{
                  margin: 0,
                  background: "transparent",
                  padding: "1rem",
                }}
                language={match[1]}
                style={oneDark}
              >
                {code}
              </SyntaxHighlighter>
            </div>
          );
        },
        h1: ({ children }) => (
          <h1 className="mb-3 mt-2 font-display text-2xl font-semibold text-primary">
            {children}
          </h1>
        ),
        h2: ({ children }) => (
          <h2 className="mb-3 mt-5 font-display text-xl font-semibold text-primary">
            {children}
          </h2>
        ),
        h3: ({ children }) => (
          <h3 className="mb-2 mt-4 font-display text-lg font-semibold text-primary">
            {children}
          </h3>
        ),
        li: ({ children }) => <li className="my-1 pl-1">{children}</li>,
        ol: ({ children }) => (
          <ol className="my-3 list-decimal space-y-1 pl-5">{children}</ol>
        ),
        p: ({ children }) => <p className="my-2 first:mt-0 last:mb-0">{children}</p>,
        table: ({ children }) => (
          <div className="my-4 overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full border-collapse text-left text-sm">
              {children}
            </table>
          </div>
        ),
        tbody: ({ children }) => <tbody className="divide-y divide-white/8">{children}</tbody>,
        td: ({ children }) => (
          <td className="px-4 py-3 align-top text-primary-muted/80">{children}</td>
        ),
        th: ({ children }) => (
          <th className="border-b border-white/10 bg-white/[0.045] px-4 py-3 font-semibold text-primary">
            {children}
          </th>
        ),
        ul: ({ children }) => (
          <ul className="my-3 list-disc space-y-1 pl-5">{children}</ul>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
