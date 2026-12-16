import { MonogramCP } from './BrandMark';

export default function EditorialDivider({ compact = false }) {
  return (
    <div
      className={`editorial-divider ${compact ? 'editorial-divider--compact' : ''}`}
      aria-hidden="true"
    >
      <span className="editorial-divider__line" />
      <MonogramCP size={24} className="editorial-divider__mark" />
      <span className="editorial-divider__line" />
    </div>
  );
}
