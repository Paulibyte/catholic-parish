'use client';
export default function PrintButton({ label = 'Print / Save as PDF' }) {
  return <button className="btn sm" onClick={() => window.print()}>{label}</button>;
}
