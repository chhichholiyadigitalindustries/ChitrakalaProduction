export default function SectionHeader({
  eyebrow,
  title,
  italicWord,
  description,
  align = 'left',
}) {
  return (
    <div
      className="section-header-animated"
      style={{
        display: 'grid',
        gap: '1.15rem',
        maxWidth: align === 'center' ? '44rem' : '48rem',
        marginInline: align === 'center' ? 'auto' : undefined,
        textAlign: align,
        justifyItems: align === 'center' ? 'center' : 'start',
      }}
    >
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2 className="heading-xl">
        {title}{' '}
        {italicWord && <span className="italic-accent">{italicWord}</span>}
      </h2>
      {description && <p className="lead">{description}</p>}
    </div>
  );
}
