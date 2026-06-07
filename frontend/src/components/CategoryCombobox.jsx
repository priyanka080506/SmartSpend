import { useEffect, useRef, useState } from 'react';
import { filterCategories, findCategoryByInput, normalizeCategoryKey } from '../utils/categorySearch';

export default function CategoryCombobox({
  categories,
  value,
  onChange,
  onSelectCategory,
  placeholder = 'Type to search category...',
  allowEmpty = false,
  emptyLabel = 'All categories',
  id,
}) {
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const wrapperRef = useRef(null);

  const filtered = filterCategories(categories, value);
  const showEmptyOption = allowEmpty && !value?.trim();

  const options = showEmptyOption
    ? [{ id: '', name: emptyLabel, _empty: true }, ...filtered]
    : filtered;

  useEffect(() => {
    setHighlightIndex(0);
  }, [value, filtered.length]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const pickOption = (option) => {
    if (option._empty) {
      onChange('');
      onSelectCategory?.(null);
    } else {
      onChange(option.name);
      onSelectCategory?.(option);
    }
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && options.length > 0) {
      e.preventDefault();
      pickOption(options[highlightIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const handleBlur = () => {
    setTimeout(() => {
      if (!value?.trim()) {
        if (allowEmpty) onSelectCategory?.(null);
        return;
      }
      const match = findCategoryByInput(categories, value);
      if (match && normalizeCategoryKey(value) !== normalizeCategoryKey(match.name)) {
        onChange(match.name);
      }
      onSelectCategory?.(match || null);
    }, 150);
  };

  return (
    <div className="category-combobox" ref={wrapperRef}>
      <input
        id={id}
        type="text"
        className="form-control"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
      />
      {open && options.length > 0 && (
        <ul className="category-combobox-list" role="listbox">
          {options.map((option, index) => (
            <li
              key={option._empty ? '__all__' : option.id}
              role="option"
              aria-selected={index === highlightIndex}
              className={`category-combobox-option ${index === highlightIndex ? 'highlighted' : ''} ${option._empty ? 'muted' : ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pickOption(option)}
              onMouseEnter={() => setHighlightIndex(index)}
            >
              {!option._empty && (
                <span
                  className="category-combobox-dot"
                  style={{ background: option.color || '#4F46E5' }}
                />
              )}
              {option.name}
            </li>
          ))}
        </ul>
      )}
      {open && value?.trim() && filtered.length === 0 && (
        <ul className="category-combobox-list">
          <li className="category-combobox-option muted">No matching category — a new one will be created on save</li>
        </ul>
      )}
    </div>
  );
}
