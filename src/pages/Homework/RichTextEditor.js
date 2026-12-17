import React, { useEffect, useRef } from 'react';
import {
  FaBold,
  FaItalic,
  FaListOl,
  FaListUl,
  FaUnderline,
} from 'react-icons/fa';
import { sanitizeRichHtml } from './homeworkService';

function RichTextEditor({
  id = 'hw-description-editor',
  value = '',
  onChange,
  placeholder = 'Write complete homework details, exercises, and notes for students...',
  ariaLabel = 'Homework Description',
}) {
  const editorRef = useRef(null);
  const lastHtmlRef = useRef(value || '');

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const normalized = value || '';
    if (el.innerHTML !== normalized && normalized !== lastHtmlRef.current) {
      el.innerHTML = sanitizeRichHtml(normalized);
      lastHtmlRef.current = normalized;
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const html = sanitizeRichHtml(el.innerHTML);
    lastHtmlRef.current = html;
    onChange?.(html);
  };

  const applyCommand = (command, commandValue = null) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    try {
      document.execCommand(command, false, commandValue);
    } catch (err) {
      console.warn('Rich text formatting command failed:', err);
    }
    emitChange();
  };

  const handleHeadingChange = (event) => {
    const blockTag = event.target.value;
    if (!blockTag) return;
    applyCommand('formatBlock', blockTag);
    event.target.value = '';
  };

  return (
    <div className="hw-rte">
      <div className="hw-rte-toolbar" role="toolbar" aria-label="Text formatting">
        <select
          className="hw-rte-heading-select"
          aria-label="Text heading style"
          defaultValue=""
          onChange={handleHeadingChange}
        >
          <option value="" disabled>
            Text style
          </option>
          <option value="P">Normal text</option>
          <option value="H2">Heading 1</option>
          <option value="H3">Heading 2</option>
          <option value="H4">Heading 3</option>
        </select>

        <span className="hw-rte-sep" aria-hidden="true" />

        <button
          type="button"
          className="hw-rte-btn"
          title="Bold"
          aria-label="Bold"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyCommand('bold')}
        >
          <FaBold aria-hidden="true" />
        </button>
        <button
          type="button"
          className="hw-rte-btn"
          title="Italic"
          aria-label="Italic"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyCommand('italic')}
        >
          <FaItalic aria-hidden="true" />
        </button>
        <button
          type="button"
          className="hw-rte-btn"
          title="Underline"
          aria-label="Underline"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyCommand('underline')}
        >
          <FaUnderline aria-hidden="true" />
        </button>

        <span className="hw-rte-sep" aria-hidden="true" />

        <button
          type="button"
          className="hw-rte-btn"
          title="Bullet list"
          aria-label="Bullet list"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyCommand('insertUnorderedList')}
        >
          <FaListUl aria-hidden="true" />
        </button>
        <button
          type="button"
          className="hw-rte-btn"
          title="Numbered list"
          aria-label="Numbered list"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyCommand('insertOrderedList')}
        >
          <FaListOl aria-hidden="true" />
        </button>
      </div>

      <div
        id={id}
        ref={editorRef}
        className="hw-rte-area"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={ariaLabel}
        data-placeholder={placeholder}
        onInput={emitChange}
        onBlur={emitChange}
      />
    </div>
  );
}

export default RichTextEditor;
