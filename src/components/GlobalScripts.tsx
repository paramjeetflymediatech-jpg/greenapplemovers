import React from "react";

type ParsedTag =
  | { kind: "element"; tag: "script" | "style" | "noscript" | "meta" | "link"; props: Record<string, string | boolean>; innerHtml?: string }
  | { kind: "html"; html: string };

const ATTR_MAP: Record<string, string> = {
  crossorigin: "crossOrigin",
  referrerpolicy: "referrerPolicy",
  charset: "charSet",
  "http-equiv": "httpEquiv",
  fetchpriority: "fetchPriority",
  nomodule: "noModule",
  class: "className",
};

const BOOLEAN_ATTRS = new Set(["async", "defer", "noModule", "nomodule"]);

function parseAttributes(rawAttrs: string): Record<string, string | boolean> {
  const props: Record<string, string | boolean> = {};
  const attrRe = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRe.exec(rawAttrs))) {
    const rawName = match[1];
    const reactName = ATTR_MAP[rawName.toLowerCase()] || rawName;
    const val = match[2] ?? match[3] ?? match[4];
    if (val === undefined) {
      props[reactName] = BOOLEAN_ATTRS.has(rawName.toLowerCase()) ? true : "";
    } else if (BOOLEAN_ATTRS.has(rawName.toLowerCase())) {
      props[reactName] = val !== "false";
    } else {
      props[reactName] = val;
    }
  }
  return props;
}

export function parseGlobalScriptHtml(raw: string, allowBodyHtml: boolean): ParsedTag[] {
  const input = raw.trim();
  if (!input) return [];

  const nodes: ParsedTag[] = [];
  const tokenRe =
    /<!--[\s\S]*?-->|<(script|style|noscript)\b([^>]*)>([\s\S]*?)<\/\1\s*>|<(meta|link)\b([^>]*?)\/?>/gi;

  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(input))) {
    if (allowBodyHtml && match.index > lastIdx) {
      const gap = input.slice(lastIdx, match.index).trim();
      if (gap) nodes.push({ kind: "html", html: gap });
    }

    if (match[1]) {
      const tag = match[1].toLowerCase() as "script" | "style" | "noscript";
      const props = parseAttributes(match[2] || "");
      const innerHtml = match[3] ?? "";
      nodes.push({ kind: "element", tag, props, innerHtml });
    } else if (match[4]) {
      const tag = match[4].toLowerCase() as "meta" | "link";
      const props = parseAttributes(match[5] || "");
      nodes.push({ kind: "element", tag, props });
    }

    lastIdx = tokenRe.lastIndex;
  }

  if (lastIdx === 0) {
    if (!input.startsWith("<")) {
      return [{ kind: "element", tag: "script", props: {}, innerHtml: input }];
    }
    if (allowBodyHtml) {
      return [{ kind: "html", html: input }];
    }
    return [];
  }

  if (allowBodyHtml && lastIdx < input.length) {
    const tail = input.slice(lastIdx).trim();
    if (tail) nodes.push({ kind: "html", html: tail });
  }

  return nodes;
}

export function GlobalScripts({
  html,
  position,
}: {
  html: string;
  position: "header" | "footer";
}) {
  const nodes = parseGlobalScriptHtml(html, position === "footer");
  if (nodes.length === 0) return null;

  return (
    <>
      {nodes.map((node, idx) => {
        const key = `gam-global-${position}-${idx}`;
        if (node.kind === "html") {
          return (
            <div
              key={key}
              data-gam-global-footer-html="1"
              dangerouslySetInnerHTML={{ __html: node.html }}
            />
          );
        }

        const Tag = node.tag;
        if (Tag === "meta" || Tag === "link") {
          return <Tag key={key} {...node.props} data-gam-global-script={position} />;
        }

        if (node.innerHtml && node.innerHtml.trim().length > 0) {
          return (
            <Tag
              key={key}
              {...node.props}
              data-gam-global-script={position}
              dangerouslySetInnerHTML={{ __html: node.innerHtml }}
            />
          );
        }

        return <Tag key={key} {...node.props} data-gam-global-script={position} />;
      })}
    </>
  );
}
