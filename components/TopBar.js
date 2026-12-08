import Link from 'next/link';
import { fileUrl } from '@/lib/storage';

export function Crest({ parish }) {
  return parish.logo_path
    ? <img src={fileUrl(parish.logo_path)} alt="" />
    : <span className="crest">{parish.name.replace(/^(St\.?|Saint|Holy|Our|The)\s+/i, '').charAt(0) || '✝'}</span>;
}

export default function TopBar({ parish, right }) {
  return (
    <header className="topbar">
      <Crest parish={parish} />
      <div><div className="t">{parish.name}</div>{parish.diocese && <div className="s">{parish.diocese}</div>}</div>
      <div className="right">{right}</div>
    </header>
  );
}
