import { useId } from 'react';

export default function Input({ label, type = 'text', value, onChange, placeholder, autoComplete, className = '' }) {
  const id = useId();
  return (
    <div>
      {label && <label htmlFor={id} className="label">{label}</label>}
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={`field ${className}`}
      />
    </div>
  );
}
