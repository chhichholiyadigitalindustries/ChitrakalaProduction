import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { sanitizeBlogHtml } from '../../lib/blogContent.js';

const BlogRichEditor = forwardRef(function BlogRichEditor(
  { value = '', onChange, disabled = false },
  ref
) {
  const editorRef = useRef(null);
  const savedRangeRef = useRef(null);
  const lastHtmlRef = useRef(value || '');

  const [mode, setMode] = useState('write'); // 'write' | 'preview'
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');

  useEffect(() => {
    const el = editorRef.current;
    if (!el || mode !== 'write') return;
    if (value !== lastHtmlRef.current && el.innerHTML !== value) {
      el.innerHTML = value || '<p><br></p>';
      lastHtmlRef.current = value || '';
    }
  }, [value, mode]);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (savedRangeRef.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const emitChange = () => {
    if (!editorRef.current) return;
    const nextHtml = editorRef.current.innerHTML;
    lastHtmlRef.current = nextHtml;
    onChange(nextHtml);
  };

  const exec = (cmd, arg = null) => {
    if (disabled || mode !== 'write') return;
    restoreSelection();
    document.execCommand(cmd, false, arg);
    emitChange();
    saveSelection();
  };

  useImperativeHandle(ref, () => ({
    insertFigure({ id, src, alt, caption }) {
      if (!src) return;
      if (mode !== 'write') {
        setMode('write');
      }

      const safeAlt = String(alt || 'Chitrakala Production photograph')
        .replace(/"/g, '&quot;');
      const captionHtml = caption?.trim()
        ? `<figcaption>${caption
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')}</figcaption>`
        : '';

      const figureMarkup = `<figure class="blog-inline-figure" data-blog-image-id="${
        id || ''
      }"><img src="${src}" alt="${safeAlt}" />${captionHtml}</figure><p><br></p>`;

      window.requestAnimationFrame(() => {
        const el = editorRef.current;
        if (!el) return;
        restoreSelection();
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
          document.execCommand('insertHTML', false, figureMarkup);
        } else {
          el.insertAdjacentHTML('beforeend', figureMarkup);
        }
        emitChange();
        saveSelection();
      });
    },
  }));

  const handleApplyLink = (e) => {
    e.preventDefault();
    const clean = linkUrl.trim();
    if (!/^https?:\/\//i.test(clean) && !clean.startsWith('/')) {
      return;
    }
    exec('createLink', clean);
    setLinkOpen(false);
    setLinkUrl('https://');
  };

  return (
    <div className="blog-editor-wrap">
      <div className="blog-editor-toolbar">
        <div className="blog-editor-toolbar__group">
          <button
            type="button"
            className="admin-btn-sm"
            disabled={disabled || mode !== 'write'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('formatBlock', 'P')}
            title="Paragraph"
          >
            Paragraph
          </button>
          <button
            type="button"
            className="admin-btn-sm"
            disabled={disabled || mode !== 'write'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('formatBlock', 'H2')}
            title="Heading 2"
          >
            H2
          </button>
          <button
            type="button"
            className="admin-btn-sm"
            disabled={disabled || mode !== 'write'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('formatBlock', 'H3')}
            title="Heading 3"
          >
            H3
          </button>
        </div>

        <div className="blog-editor-toolbar__group">
          <button
            type="button"
            className="admin-btn-sm"
            disabled={disabled || mode !== 'write'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('bold')}
            title="Bold"
          >
            <strong>B</strong>
          </button>
          <button
            type="button"
            className="admin-btn-sm"
            disabled={disabled || mode !== 'write'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('italic')}
            title="Italic"
          >
            <em>I</em>
          </button>
          <button
            type="button"
            className="admin-btn-sm"
            disabled={disabled || mode !== 'write'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('underline')}
            title="Underline"
          >
            <u>U</u>
          </button>
        </div>

        <div className="blog-editor-toolbar__group">
          <button
            type="button"
            className="admin-btn-sm"
            disabled={disabled || mode !== 'write'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('insertUnorderedList')}
            title="Bullet List"
          >
            • List
          </button>
          <button
            type="button"
            className="admin-btn-sm"
            disabled={disabled || mode !== 'write'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('insertOrderedList')}
            title="Numbered List"
          >
            1. List
          </button>
        </div>

        <div className="blog-editor-toolbar__group">
          <button
            type="button"
            className="admin-btn-sm"
            disabled={disabled || mode !== 'write'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('justifyLeft')}
            title="Align Left"
          >
            Left
          </button>
          <button
            type="button"
            className="admin-btn-sm"
            disabled={disabled || mode !== 'write'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('justifyCenter')}
            title="Align Center"
          >
            Center
          </button>
          <button
            type="button"
            className="admin-btn-sm"
            disabled={disabled || mode !== 'write'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('justifyRight')}
            title="Align Right"
          >
            Right
          </button>
        </div>

        <div className="blog-editor-toolbar__group">
          <button
            type="button"
            className="admin-btn-sm"
            disabled={disabled || mode !== 'write'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              saveSelection();
              setLinkOpen((o) => !o);
            }}
          >
            Insert Link
          </button>
        </div>

        <div className="blog-editor-toolbar__group" style={{ marginLeft: 'auto' }}>
          <button
            type="button"
            className={`admin-btn-sm ${mode === 'write' ? 'admin-btn-sm--active' : ''}`}
            onClick={() => setMode('write')}
          >
            Write
          </button>
          <button
            type="button"
            className={`admin-btn-sm ${mode === 'preview' ? 'admin-btn-sm--active' : ''}`}
            onClick={() => setMode('preview')}
          >
            Preview
          </button>
        </div>
      </div>

      {linkOpen && mode === 'write' && (
        <div className="blog-editor-linkbar">
          <input
            type="url"
            className="field__control"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://... or /portfolio"
            style={{ minHeight: '36px', padding: '0.35rem 0.7rem' }}
          />
          <button
            type="button"
            className="admin-btn-sm"
            onClick={handleApplyLink}
          >
            Apply Link
          </button>
          <button
            type="button"
            className="admin-btn-sm"
            onClick={() => setLinkOpen(false)}
          >
            Cancel
          </button>
        </div>
      )}

      {mode === 'write' ? (
        <div
          ref={editorRef}
          className="blog-editor-surface blog-prose"
          contentEditable={!disabled}
          suppressContentEditableWarning
          onInput={emitChange}
          onBlur={() => {
            saveSelection();
            emitChange();
          }}
          onKeyUp={saveSelection}
          onMouseUp={saveSelection}
          aria-label="Blog article content editor"
        />
      ) : (
        <div
          className="blog-editor-preview blog-prose"
          dangerouslySetInnerHTML={{
            __html:
              sanitizeBlogHtml(value) ||
              '<p>Start writing in Write mode to preview your formatted article here.</p>',
          }}
        />
      )}
    </div>
  );
});

export default BlogRichEditor;
