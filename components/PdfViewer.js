'use client';
// Shows a PDF (e.g. the parish bulletin) page by page. Works inside the Android app, where the
// built-in browser cannot open PDFs. Uses Mozilla pdf.js served from /pdfjs.
import { useEffect, useRef, useState } from 'react';

export default function PdfViewer({ url }) {
  const box = useRef(null);
  const [state, setState] = useState({ phase: 'loading', pages: 0 });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await import(/* webpackIgnore: true */ '/pdfjs/pdf.min.mjs');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
        const doc = await pdfjs.getDocument({ url }).promise;
        if (cancelled) return;
        setState({ phase: 'ok', pages: doc.numPages });
        const width = box.current.clientWidth || 360;
        for (let n = 1; n <= doc.numPages && !cancelled; n++) {
          const page = await doc.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const ratio = Math.min(window.devicePixelRatio || 1, 2);
          const vp = page.getViewport({ scale: (width / base.width) * ratio });
          const canvas = document.createElement('canvas');
          canvas.width = vp.width; canvas.height = vp.height;
          canvas.style.cssText = 'width:100%;display:block;margin:0 0 10px;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.15);background:#fff';
          canvas.setAttribute('aria-label', `Page ${n}`);
          box.current.appendChild(canvas);
          await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp, canvas }).promise;
        }
      } catch (e) { if (!cancelled) setState({ phase: 'error', pages: 0 }); }
    })();
    return () => { cancelled = true; };
  }, [url]);
  return (
    <div style={{ marginTop: 14 }}>
      <div className="section-label" style={{ display: 'flex', alignItems: 'center' }}>
        <span style={{ flex: 1 }}>Document{state.pages ? ` \u00B7 ${state.pages} page${state.pages > 1 ? 's' : ''}` : ''}</span>
        <a href={url} download className="small">Download PDF</a>
      </div>
      {state.phase === 'loading' && <p className="small muted">Opening document&hellip;</p>}
      {state.phase === 'error' && <p className="small">This document could not be shown here. <a href={url} download>Download it</a> instead.</p>}
      <div ref={box} />
    </div>
  );
}
