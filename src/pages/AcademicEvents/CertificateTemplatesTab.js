import React, { useState } from 'react';
import {
  FaCheck,
  FaEdit,
  FaEye,
  FaImage,
  FaPalette,
  FaPlus,
  FaStar,
  FaTrash,
  FaUpload,
} from 'react-icons/fa';
import CertificatePreviewCard from './CertificatePreviewCard';

const COLOR_PRESETS = [
  { name: 'Royal Gold', primary: '#7c5815', accent: '#c69b48', bg: '#fffdf7', text: '#1f2937' },
  { name: 'Navy & Gold', primary: '#03365e', accent: '#d4a84f', bg: '#ffffff', text: '#0f172a' },
  { name: 'Teal Modern', primary: '#0f766e', accent: '#14b8a6', bg: '#f8fffe', text: '#134e4a' },
  { name: 'Maroon Prestige', primary: '#5b1e31', accent: '#c69b48', bg: '#fffafa', text: '#27121b' },
];

const BLANK_TEMPLATE = {
  id: '',
  name: '',
  variant: 'blue-gold',
  titleText: 'CERTIFICATE OF EXCELLENCE',
  subtitleText: 'PROUDLY PRESENTED TO',
  bodyTemplate:
    'For outstanding performance and securing {position} in {eventName} ({category}) held on {eventDate} ({academicYear}).',
  primaryColor: '#03365e',
  accentColor: '#c69b48',
  backgroundColor: '#ffffff',
  textColor: '#0f172a',
  backgroundImage: '',
  schoolLogo: '',
  signatureImage: '',
  isDefault: false,
};

export default function CertificateTemplatesTab({
  templates,
  onSaveTemplate,
  onSetDefault,
  onDeleteTemplate,
  onConfirm,
  onNotify,
}) {
  const [editingId, setEditingId] = useState(templates[0]?.id || '');
  const [draft, setDraft] = useState(templates[0] || BLANK_TEMPLATE);
  const [isNewMode, setIsNewMode] = useState(false);
  const [previewModalTpl, setPreviewModalTpl] = useState(null);

  const selectForEdit = (tpl) => {
    setIsNewMode(false);
    setEditingId(tpl.id);
    setDraft({ ...tpl });
  };

  const handleStartAdd = () => {
    setIsNewMode(true);
    setEditingId('');
    setDraft({
      ...BLANK_TEMPLATE,
      name: `Custom Certificate Template ${templates.length + 1}`,
    });
  };

  const handleFileUpload = (fieldKey, label) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify(`Please select a valid image file for ${label}.`, 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setDraft((prev) => ({ ...prev, [fieldKey]: String(reader.result || '') }));
      onNotify(`${label} uploaded to editor preview.`, 'info');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      onNotify('Template Name is required.', 'error');
      return;
    }
    if (!draft.titleText.trim()) {
      onNotify('Certificate Title text is required.', 'error');
      return;
    }
    const saved = onSaveTemplate({
      ...draft,
      name: draft.name.trim(),
      titleText: draft.titleText.trim(),
    });
    setIsNewMode(false);
    setEditingId(saved.id);
    setDraft(saved);
  };

  return (
    <div className="aem-section-stack">
      <section className="td-panel">
        <div className="td-panel-head">
          <div>
            <h2>Certificate Template Gallery</h2>
            <p>
              Choose from 4 built-in certificate themes or add, customize, and set a default
              template for generator &amp; history previews.
            </p>
          </div>
          <button type="button" className="td-btn td-btn-primary" onClick={handleStartAdd}>
            <FaPlus aria-hidden="true" /> Add Template
          </button>
        </div>

        <div className="aem-template-grid">
          {templates.map((tpl) => {
            const isSelected = !isNewMode && editingId === tpl.id;
            return (
              <article
                key={tpl.id}
                className={`aem-template-card${isSelected ? ' is-selected' : ''}`}
              >
                <div className="aem-template-thumb">
                  <CertificatePreviewCard template={tpl} compact />
                </div>

                <div className="aem-template-info">
                  <div className="aem-template-title-row">
                    <strong>{tpl.name}</strong>
                    {tpl.isDefault && (
                      <span className="aem-badge aem-badge-gold">
                        <FaStar aria-hidden="true" /> Default
                      </span>
                    )}
                  </div>
                  <div className="aem-swatch-row" aria-label="Template color palette">
                    <span style={{ backgroundColor: tpl.primaryColor }} title="Primary color" />
                    <span style={{ backgroundColor: tpl.accentColor }} title="Accent color" />
                    <span style={{ backgroundColor: tpl.backgroundColor }} title="Background" />
                  </div>
                  <div className="aem-template-actions">
                    <button
                      type="button"
                      className="td-btn td-btn-light td-btn-sm"
                      onClick={() => selectForEdit(tpl)}
                    >
                      <FaEdit aria-hidden="true" /> Edit
                    </button>
                    <button
                      type="button"
                      className="td-btn td-btn-light td-btn-sm"
                      onClick={() => setPreviewModalTpl(tpl)}
                    >
                      <FaEye aria-hidden="true" /> Preview
                    </button>
                    {!tpl.isDefault && (
                      <button
                        type="button"
                        className="td-btn td-btn-light td-btn-sm"
                        onClick={() => onSetDefault(tpl.id)}
                      >
                        <FaCheck aria-hidden="true" /> Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      className="td-btn td-btn-danger td-btn-sm"
                      aria-label={`Delete ${tpl.name}`}
                      onClick={() =>
                        onConfirm({
                          title: 'Delete Certificate Template',
                          message: `Are you sure you want to delete "${tpl.name}"?`,
                          confirmLabel: 'Delete Template',
                          onConfirm: () => {
                            onDeleteTemplate(tpl.id);
                            if (editingId === tpl.id) {
                              const next = templates.find((t) => t.id !== tpl.id);
                              if (next) selectForEdit(next);
                            }
                          },
                        })
                      }
                    >
                      <FaTrash aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="td-panel">
        <div className="td-panel-head">
          <div>
            <h2>{isNewMode ? 'Create New Template' : `Visual Template Editor — ${draft.name}`}</h2>
            <p>
              Customize text, theme colors, background, school logo, and signature with instant
              live preview.
            </p>
          </div>
          <div className="aem-preset-pills">
            <span className="aem-preset-label">
              <FaPalette aria-hidden="true" /> Color Presets:
            </span>
            {COLOR_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                className="td-btn td-btn-light td-btn-sm"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    primaryColor: preset.primary,
                    accentColor: preset.accent,
                    backgroundColor: preset.bg,
                    textColor: preset.text,
                  }))
                }
              >
                <span
                  className="aem-preset-dot"
                  style={{ backgroundColor: preset.primary, borderColor: preset.accent }}
                />
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        <div className="aem-editor-split">
          <form className="aem-editor-form" onSubmit={handleSave}>
            <div className="td-form-grid cols-2">
              <label className="td-field">
                <span>Template Name *</span>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g., Annual Merit Gold Template"
                />
              </label>

              <label className="td-field">
                <span>Layout Style</span>
                <select
                  value={draft.variant}
                  onChange={(e) => setDraft((p) => ({ ...p, variant: e.target.value }))}
                >
                  <option value="gold-border">Gold Border Winner</option>
                  <option value="blue-gold">Blue &amp; Gold Achievement</option>
                  <option value="modern-participation">Modern Participation</option>
                  <option value="premium-special">Premium Special Award</option>
                </select>
              </label>

              <label className="td-field">
                <span>Certificate Heading *</span>
                <input
                  type="text"
                  value={draft.titleText}
                  onChange={(e) => setDraft((p) => ({ ...p, titleText: e.target.value }))}
                />
              </label>

              <label className="td-field">
                <span>Subtitle Line</span>
                <input
                  type="text"
                  value={draft.subtitleText}
                  onChange={(e) => setDraft((p) => ({ ...p, subtitleText: e.target.value }))}
                />
              </label>

              <label className="td-field td-field-span-2">
                <span>
                  Body Copy Template (placeholders: {'{position}'}, {'{eventName}'}, {'{category}'},{' '}
                  {'{eventDate}'}, {'{academicYear}'})
                </span>
                <textarea
                  rows={3}
                  value={draft.bodyTemplate}
                  onChange={(e) => setDraft((p) => ({ ...p, bodyTemplate: e.target.value }))}
                />
              </label>
            </div>

            <div className="aem-color-grid">
              <label className="aem-color-field">
                <span>Primary Color</span>
                <input
                  type="color"
                  value={draft.primaryColor}
                  onChange={(e) => setDraft((p) => ({ ...p, primaryColor: e.target.value }))}
                />
              </label>
              <label className="aem-color-field">
                <span>Accent / Gold</span>
                <input
                  type="color"
                  value={draft.accentColor}
                  onChange={(e) => setDraft((p) => ({ ...p, accentColor: e.target.value }))}
                />
              </label>
              <label className="aem-color-field">
                <span>Background</span>
                <input
                  type="color"
                  value={draft.backgroundColor}
                  onChange={(e) => setDraft((p) => ({ ...p, backgroundColor: e.target.value }))}
                />
              </label>
              <label className="aem-color-field">
                <span>Body Text</span>
                <input
                  type="color"
                  value={draft.textColor}
                  onChange={(e) => setDraft((p) => ({ ...p, textColor: e.target.value }))}
                />
              </label>
            </div>

            <div className="aem-upload-grid">
              <div className="aem-upload-box">
                <span>
                  <FaImage aria-hidden="true" /> Upload Background
                </span>
                <div className="aem-upload-btns">
                  <label className="td-btn td-btn-light td-btn-sm">
                    <FaUpload aria-hidden="true" /> Choose Image
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={handleFileUpload('backgroundImage', 'Background Image')}
                    />
                  </label>
                  {draft.backgroundImage && (
                    <button
                      type="button"
                      className="td-btn td-btn-danger td-btn-sm"
                      onClick={() => setDraft((p) => ({ ...p, backgroundImage: '' }))}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="aem-upload-box">
                <span>
                  <FaUpload aria-hidden="true" /> Upload School Logo
                </span>
                <div className="aem-upload-btns">
                  <label className="td-btn td-btn-light td-btn-sm">
                    <FaUpload aria-hidden="true" /> Choose Logo
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={handleFileUpload('schoolLogo', 'School Logo')}
                    />
                  </label>
                  {draft.schoolLogo && (
                    <button
                      type="button"
                      className="td-btn td-btn-danger td-btn-sm"
                      onClick={() => setDraft((p) => ({ ...p, schoolLogo: '' }))}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="aem-upload-box">
                <span>
                  <FaUpload aria-hidden="true" /> Upload Signature
                </span>
                <div className="aem-upload-btns">
                  <label className="td-btn td-btn-light td-btn-sm">
                    <FaUpload aria-hidden="true" /> Choose Signature
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={handleFileUpload('signatureImage', 'Principal Signature')}
                    />
                  </label>
                  {draft.signatureImage && (
                    <button
                      type="button"
                      className="td-btn td-btn-danger td-btn-sm"
                      onClick={() => setDraft((p) => ({ ...p, signatureImage: '' }))}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="td-form-actions">
              <button type="submit" className="td-btn td-btn-primary">
                <FaCheck aria-hidden="true" /> {isNewMode ? 'Save New Template' : 'Save Template'}
              </button>
              <button
                type="button"
                className="td-btn td-btn-light"
                onClick={() => setPreviewModalTpl(draft)}
              >
                <FaEye aria-hidden="true" /> Full Preview
              </button>
            </div>
          </form>

          <div className="aem-editor-live-pane">
            <div className="aem-live-label">Live Template Preview</div>
            <CertificatePreviewCard template={draft} />
          </div>
        </div>
      </section>

      {previewModalTpl && (
        <div
          className="td-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreviewModalTpl(null);
          }}
        >
          <div
            className="td-modal td-modal-lg"
            role="dialog"
            aria-modal="true"
            aria-label="Template Full Preview"
          >
            <div className="td-modal-head">
              <div>
                <h2>{previewModalTpl.name || 'Certificate Template Preview'}</h2>
                <p>Sample preview rendered with live template styling.</p>
              </div>
              <button
                type="button"
                className="td-icon-close"
                aria-label="Close preview"
                onClick={() => setPreviewModalTpl(null)}
              >
                ×
              </button>
            </div>
            <CertificatePreviewCard template={previewModalTpl} />
          </div>
        </div>
      )}
    </div>
  );
}
