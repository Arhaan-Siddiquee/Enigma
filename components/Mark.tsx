export function Mark() {
  return (
    <svg
      aria-hidden='true'
      width='32'
      height='32'
      viewBox='0 0 32 32'
      fill='currentColor'
    >
      {[0, 45, 90, 135].map((angle) => (
        <rect
          key={angle}
          x='13.25'
          width='5.5'
          height='32'
          rx='.8'
          transform={`rotate(${angle} 16 16)`}
        />
      ))}
    </svg>
  );
}
