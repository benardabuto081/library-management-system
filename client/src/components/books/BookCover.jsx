const PALETTE = [
  ['#1f5e4b', '#e6f0eb'], ['#7a3b2e', '#f8e9e4'], ['#27406b', '#e6edf8'],
  ['#5b3f78', '#efe8f6'], ['#8a5a14', '#fbf1dc'], ['#2f4f4f', '#e3eeee'],
];

function hash(text) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

// Generated typographic cover: the catalog has no cover images, so we never fake photos.
export default function BookCover({ title, author, size = 'md' }) {
  const [bg, fg] = PALETTE[hash(title || '') % PALETTE.length];
  return (
    <div className={`cover cover-${size}`} style={{ background: bg, color: fg }} aria-hidden="true">
      <span className="cover-title">{title}</span>
      <span className="cover-author">{author}</span>
    </div>
  );
}