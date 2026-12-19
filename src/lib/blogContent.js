const ALLOWED_TAGS = new Set([
  'p',
  'h2',
  'h3',
  'strong',
  'b',
  'em',
  'i',
  'u',
  'ul',
  'ol',
  'li',
  'a',
  'br',
  'blockquote',
  'figure',
  'figcaption',
  'img',
  'div',
  'span',
]);

const ALLOWED_ALIGNMENTS = new Set(['left', 'center', 'right', 'justify']);

function isSafeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  return /^https?:\/\//i.test(trimmed);
}

/**
 * Sanitizes rich blog HTML deterministically in-browser using DOMParser
 * to strip unsafe scripts/handlers while preserving headings, lists, links,
 * text alignment, and inline uploaded article figures cleanly.
 */
export function sanitizeBlogHtml(rawHtml = '') {
  if (!rawHtml || typeof rawHtml !== 'string') return '';

  if (typeof DOMParser === 'undefined') {
    return rawHtml.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');

  const cleanNode = (node) => {
    if (node.nodeType === Node.TEXT_NODE) return;
    if (node.nodeType !== Node.ELEMENT_NODE) {
      node.remove();
      return;
    }

    const tag = node.tagName.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) {
      if (['script', 'style', 'iframe', 'object', 'embed'].includes(tag)) {
        node.remove();
        return;
      }
      // Unwrap unsupported formatting tags (e.g. font/h1) cleanly into children
      const parent = node.parentNode;
      if (parent) {
        while (node.firstChild) {
          parent.insertBefore(node.firstChild, node);
        }
        node.remove();
      }
      return;
    }

    // Strip all attributes first except strictly allowlisted ones
    const attrs = Array.from(node.attributes);
    const preserved = {};
    attrs.forEach((attr) => {
      const name = attr.name.toLowerCase();
      if (name === 'style') {
        const alignMatch = attr.value.match(/text-align\s*:\s*(left|center|right|justify)/i);
        if (alignMatch && ALLOWED_ALIGNMENTS.has(alignMatch[1].toLowerCase())) {
          preserved.style = `text-align: ${alignMatch[1].toLowerCase()}`;
        }
      } else if (tag === 'a' && name === 'href' && isSafeUrl(attr.value)) {
        preserved.href = attr.value.trim();
      } else if (tag === 'img') {
        if (name === 'src' && isSafeUrl(attr.value)) {
          preserved.src = attr.value.trim();
        } else if (name === 'alt') {
          preserved.alt = attr.value;
        }
      } else if (tag === 'figure' && name === 'class' && attr.value.includes('blog-inline-figure')) {
        preserved.class = 'blog-inline-figure';
      } else if (name === 'data-blog-image-id') {
        preserved['data-blog-image-id'] = attr.value;
      }
    });

    attrs.forEach((attr) => node.removeAttribute(attr.name));
    Object.entries(preserved).forEach(([k, v]) => node.setAttribute(k, v));

    if (tag === 'a' && preserved.href) {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }

    if (tag === 'img') {
      if (!preserved.src) {
        node.remove();
        return;
      }
      if (!preserved.alt) {
        node.setAttribute('alt', 'Chitrakala Production photography');
      }
      node.setAttribute('loading', 'lazy');
      node.setAttribute('decoding', 'async');
    }

    Array.from(node.childNodes).forEach(cleanNode);
  };

  Array.from(doc.body.childNodes).forEach(cleanNode);
  return doc.body.innerHTML;
}

export function extractPlainTextFromHtml(html = '') {
  if (!html) return '';
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  }
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function estimateReadingTimeMinutes(html = '') {
  const text = extractPlainTextFromHtml(html);
  const words = text ? text.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(words / 200));
}

export function formatBlogDate(isoDate) {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function normalizeBlogTags(rawTags) {
  if (Array.isArray(rawTags)) {
    return rawTags.map((t) => String(t).trim()).filter(Boolean);
  }
  if (typeof rawTags === 'string') {
    return rawTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}
