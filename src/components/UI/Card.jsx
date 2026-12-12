export default function Card({ children, className = '', style }) {
  return (
    <div className={`surface p-4 ${className}`} style={style}>
      {children}
    </div>
  );
}
