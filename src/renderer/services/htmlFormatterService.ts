/**
 * htmlFormatterService.ts
 * Pretty-prints HTML/CSS code and provides a VS Code-style collapsible tag tree
 * so users can edit visible text cleanly or expand tags to modify CSS/attributes.
 */

export interface HtmlAttr {
  name: string;
  value: string;
}

export interface HtmlTreeNode {
  id: string;
  type: 'element' | 'text';
  tagName?: string;
  attributes?: HtmlAttr[];
  children?: HtmlTreeNode[];
  text?: string;
}

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

const INLINE_TAGS = new Set([
  'a', 'abbr', 'b', 'bdo', 'br', 'cite', 'code', 'dfn', 'em',
  'i', 'kbd', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong',
  'sub', 'sup', 'time', 'u', 'var',
]);

/**
 * Pretty-prints HTML string with 2-space indentation so tags, CSS styles,
 * and text content are clearly structured and easy to read/edit.
 */
export function formatHtmlCode(rawHtml: string): string {
  if (!rawHtml || !rawHtml.trim()) return rawHtml || '';

  // Tokenize into tags and text segments
  const tokens = rawHtml
    .replace(/>\s+</g, '><')
    .match(/<[^>]+>|[^<]+/g);

  if (!tokens) return rawHtml;

  const lines: string[] = [];
  let indent = 0;

  const pushLine = (text: string, level: number) => {
    const pad = '  '.repeat(Math.max(0, level));
    lines.push(`${pad}${text}`);
  };

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i].trim();
    if (!token) continue;

    if (token.startsWith('</')) {
      indent = Math.max(0, indent - 1);
      pushLine(token, indent);
    } else if (token.startsWith('<')) {
      const tagMatch = token.match(/^<\s*([a-zA-Z0-9-]+)/);
      const tagName = tagMatch ? tagMatch[1].toLowerCase() : '';
      const isSelfClosing = token.endsWith('/>') || VOID_TAGS.has(tagName) || token.startsWith('<!');

      // Inline empty paired tags (<div ...></div>) or short single-text-node elements onto one line
      const nextToken = tokens[i + 1]?.trim();
      const afterToken = tokens[i + 2]?.trim();
      if (!isSelfClosing && nextToken && nextToken.toLowerCase() === `</${tagName}>`) {
        pushLine(`${token}${nextToken}`, indent);
        i += 1;
        continue;
      }
      if (
        !isSelfClosing &&
        nextToken &&
        !nextToken.startsWith('<') &&
        afterToken &&
        afterToken.toLowerCase() === `</${tagName}>` &&
        nextToken.length <= 70
      ) {
        pushLine(`${token}${nextToken}${afterToken}`, indent);
        i += 2;
        continue;
      }

      pushLine(token, indent);
      if (!isSelfClosing) {
        indent += 1;
      }
    } else {
      pushLine(token, indent);
    }
  }

  return lines.join('\n');
}

/**
 * Parses HTML string into a collapsible tree of elements and text nodes.
 * Uses DOMParser in browser/Electron, with a lightweight regex fallback in Node tests.
 */
export function parseHtmlToTree(rawHtml: string): HtmlTreeNode[] {
  let seq = 0;
  const nextId = () => `html_node_${++seq}`;

  if (typeof DOMParser !== 'undefined') {
    try {
      const doc = new DOMParser().parseFromString(`<div data-root="1">${rawHtml}</div>`, 'text/html');
      const root = doc.body.firstElementChild;
      if (root) {
        const convert = (node: ChildNode): HtmlTreeNode | null => {
          if (node.nodeType === 3) {
            const txt = node.textContent || '';
            if (!txt.trim()) return null;
            return { id: nextId(), type: 'text', text: txt.trim() };
          }
          if (node.nodeType === 1) {
            const el = node as Element;
            const attrs: HtmlAttr[] = [];
            for (let i = 0; i < el.attributes.length; i++) {
              const a = el.attributes[i];
              attrs.push({ name: a.name, value: a.value });
            }
            const children: HtmlTreeNode[] = [];
            el.childNodes.forEach((child) => {
              const converted = convert(child);
              if (converted) children.push(converted);
            });
            return {
              id: nextId(),
              type: 'element',
              tagName: el.tagName.toLowerCase(),
              attributes: attrs,
              children,
            };
          }
          return null;
        };

        const result: HtmlTreeNode[] = [];
        root.childNodes.forEach((child) => {
          const converted = convert(child);
          if (converted) result.push(converted);
        });
        return result;
      }
    } catch {
      // Fallback below
    }
  }

  // Lightweight fallback parser for non-DOM environments (e.g. Node unit tests)
  const tokens = rawHtml.match(/<[^>]+>|[^<]+/g) || [];
  const rootChildren: HtmlTreeNode[] = [];
  const stack: HtmlTreeNode[] = [];

  const appendNode = (n: HtmlTreeNode) => {
    if (stack.length > 0) {
      stack[stack.length - 1].children!.push(n);
    } else {
      rootChildren.push(n);
    }
  };

  for (const raw of tokens) {
    const t = raw.trim();
    if (!t) continue;
    if (t.startsWith('</')) {
      if (stack.length > 0) stack.pop();
    } else if (t.startsWith('<')) {
      const m = t.match(/^<\s*([a-zA-Z0-9-]+)([\s\S]*?)(\/?)>$/);
      if (!m) continue;
      const tagName = m[1].toLowerCase();
      const attrStr = m[2] || '';
      const selfClose = Boolean(m[3]) || VOID_TAGS.has(tagName);
      const attrs: HtmlAttr[] = [];
      const attrRegex = /([a-zA-Z0-9:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
      let am: RegExpExecArray | null;
      while ((am = attrRegex.exec(attrStr)) !== null) {
        attrs.push({ name: am[1], value: am[2] ?? am[3] ?? '' });
      }
      const elNode: HtmlTreeNode = {
        id: nextId(),
        type: 'element',
        tagName,
        attributes: attrs,
        children: [],
      };
      appendNode(elNode);
      if (!selfClose) {
        stack.push(elNode);
      }
    } else {
      const decoded = t
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&');
      appendNode({ id: nextId(), type: 'text', text: decoded });
    }
  }

  return rootChildren;
}

function escapeAttr(val: string): string {
  return val.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function escapeText(val: string): string {
  return val.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Serializes an HtmlTreeNode[] tree back into formatted HTML string.
 */
export function serializeHtmlTree(nodes: HtmlTreeNode[], indentLevel = 0): string {
  const pad = '  '.repeat(indentLevel);
  const lines: string[] = [];

  for (const node of nodes) {
    if (node.type === 'text') {
      if (node.text !== undefined && node.text !== '') {
        lines.push(`${pad}${escapeText(node.text)}`);
      }
      continue;
    }

    const tag = node.tagName || 'div';
    const attrsStr = (node.attributes || [])
      .filter((a) => a.name.trim().length > 0)
      .map((a) => `${a.name}="${escapeAttr(a.value)}"`)
      .join(' ');
    const openTag = attrsStr ? `<${tag} ${attrsStr}>` : `<${tag}>`;

    if (VOID_TAGS.has(tag)) {
      lines.push(`${pad}${openTag.slice(0, -1)} />`);
      continue;
    }

    const children = node.children || [];
    if (children.length === 0) {
      lines.push(`${pad}${openTag}</${tag}>`);
    } else if (children.length === 1 && children[0].type === 'text' && (children[0].text || '').length <= 70) {
      lines.push(`${pad}${openTag}${escapeText(children[0].text || '')}</${tag}>`);
    } else {
      lines.push(`${pad}${openTag}`);
      lines.push(serializeHtmlTree(children, indentLevel + 1));
      lines.push(`${pad}</${tag}>`);
    }
  }

  return lines.join('\n');
}

export function isInlineTag(tagName?: string): boolean {
  return Boolean(tagName && INLINE_TAGS.has(tagName.toLowerCase()));
}
