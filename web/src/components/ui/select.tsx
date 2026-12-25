import * as React from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface NativeSelectProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value'> {
  value?: string | number;
  onChange?: (e: { target: { value: string }; currentTarget: { value: string } }) => void;
  wrapperClassName?: string;
  compact?: boolean;
  searchable?: boolean;
  children?: React.ReactNode;
}

function extractOptions(children: React.ReactNode): SelectOption[] {
  const opts: SelectOption[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement<{ value?: string | number; children?: React.ReactNode; disabled?: boolean }>(child)) {
      return;
    }
    const text =
      typeof child.props.children === 'string' || typeof child.props.children === 'number'
        ? String(child.props.children)
        : React.Children.toArray(child.props.children)
            .map((c) => (typeof c === 'string' || typeof c === 'number' ? String(c) : ''))
            .join('');
    opts.push({
      value: child.props.value !== undefined ? String(child.props.value) : text,
      label: text,
      disabled: child.props.disabled,
    });
  });
  return opts;
}

function stripVi(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export const NativeSelect = React.forwardRef<HTMLButtonElement, NativeSelectProps>(
  (
    {
      className,
      wrapperClassName,
      compact = false,
      searchable,
      value,
      onChange,
      children,
      disabled,
      title,
      ...props
    },
    ref
  ) => {
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState('');
    const [coords, setCoords] = React.useState<{
      top: number;
      left: number;
      width: number;
      placeAbove: boolean;
      maxHeight: number;
    }>({ top: 0, left: 0, width: 180, placeAbove: false, maxHeight: 280 });

    const triggerRef = React.useRef<HTMLButtonElement | null>(null);
    const menuRef = React.useRef<HTMLDivElement | null>(null);
    const searchRef = React.useRef<HTMLInputElement | null>(null);

    const options = React.useMemo(() => extractOptions(children), [children]);
    const currentVal = value !== undefined && value !== null ? String(value) : '';
    const selectedOption = options.find((o) => o.value === currentVal) ?? options[0];
    const showSearch = searchable ?? options.length > 10;

    const filteredOptions = React.useMemo(() => {
      const q = stripVi(query.trim());
      if (!q) return options;
      return options.filter((o) => stripVi(o.label).includes(q));
    }, [options, query]);

    const setMergedRef = React.useCallback(
      (node: HTMLButtonElement | null) => {
        triggerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref]
    );

    const updatePosition = React.useCallback(() => {
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const minWidth = compact ? Math.max(rect.width, 132) : Math.max(rect.width, 200);
      const maxAllowedWidth = Math.min(340, vw - 16);
      const width = Math.min(minWidth, maxAllowedWidth);
      const spaceBelow = vh - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const placeAbove = spaceBelow < 220 && spaceAbove > spaceBelow;
      const maxHeight = Math.max(160, Math.min(300, placeAbove ? spaceAbove - 6 : spaceBelow - 6));

      let left = rect.left;
      if (left + width > vw - 8) left = vw - width - 8;
      if (left < 8) left = 8;

      setCoords({
        top: placeAbove ? rect.top - 6 : rect.bottom + 6,
        left,
        width,
        placeAbove,
        maxHeight,
      });
    }, [compact]);

    React.useLayoutEffect(() => {
      if (!open) return;
      updatePosition();
      const t = setTimeout(() => {
        if (showSearch) searchRef.current?.focus();
      }, 10);

      const handleOutside = (e: MouseEvent | TouchEvent) => {
        const target = e.target as Node;
        if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
        setOpen(false);
        setQuery('');
      };
      const handleKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setOpen(false);
          setQuery('');
          triggerRef.current?.focus();
        }
      };
      const handleScrollOrResize = () => updatePosition();

      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
      document.addEventListener('keydown', handleKey);
      window.addEventListener('resize', handleScrollOrResize);
      window.addEventListener('scroll', handleScrollOrResize, true);
      return () => {
        clearTimeout(t);
        document.removeEventListener('mousedown', handleOutside);
        document.removeEventListener('touchstart', handleOutside);
        document.removeEventListener('keydown', handleKey);
        window.removeEventListener('resize', handleScrollOrResize);
        window.removeEventListener('scroll', handleScrollOrResize, true);
      };
    }, [open, showSearch, updatePosition]);

    const handleSelect = (opt: SelectOption) => {
      if (opt.disabled) return;
      onChange?.({
        target: { value: opt.value },
        currentTarget: { value: opt.value },
      });
      setOpen(false);
      setQuery('');
    };

    return (
      <div className={cn('relative inline-flex w-full min-w-0', wrapperClassName)}>
        <button
          ref={setMergedRef}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          disabled={disabled}
          title={title || selectedOption?.label}
          onClick={() => {
            if (disabled) return;
            setOpen((v) => !v);
            setQuery('');
          }}
          className={cn(
            'inline-flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-input bg-card text-foreground shadow-2xs outline-none transition-all cursor-pointer',
            'hover:border-primary/45 hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35',
            'disabled:cursor-not-allowed disabled:opacity-50',
            open && 'border-primary/65 ring-2 ring-primary/18 bg-card',
            compact ? 'h-7 px-2.5 text-[11px] font-semibold' : 'h-9 px-3 text-xs font-medium',
            className
          )}
          {...props}
        >
          <span className="min-w-0 flex-1 truncate text-left">{selectedOption?.label ?? '—'}</span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150',
              open && 'rotate-180 text-primary'
            )}
          />
        </button>

        {open &&
          createPortal(
            <div
              ref={menuRef}
              role="listbox"
              style={{
                position: 'fixed',
                left: `${coords.left}px`,
                width: `${coords.width}px`,
                ...(coords.placeAbove
                  ? { bottom: `${window.innerHeight - coords.top}px` }
                  : { top: `${coords.top}px` }),
                maxHeight: `${coords.maxHeight}px`,
              }}
              className="z-[90] flex flex-col overflow-hidden rounded-xl border border-border/90 bg-popover text-popover-foreground shadow-xl ring-1 ring-black/5 dark:ring-white/10"
            >
              {showSearch && (
                <div className="border-b border-border/70 p-1.5">
                  <div className="relative flex items-center">
                    <Search className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      ref={searchRef}
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Tìm lựa chọn..."
                      className="h-7 w-full rounded-md bg-muted/60 pl-7 pr-2 text-xs outline-none placeholder:text-muted-foreground focus:bg-background focus:ring-1 focus:ring-ring"
                    />
                  </div>
                </div>
              )}

              <div className="overflow-y-auto p-1 bctc-scroll">
                {filteredOptions.length === 0 ? (
                  <div className="px-2.5 py-3 text-center text-xs text-muted-foreground">
                    Không có lựa chọn phù hợp
                  </div>
                ) : (
                  filteredOptions.map((opt) => {
                    const isSelected = opt.value === currentVal;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        disabled={opt.disabled}
                        onClick={() => handleSelect(opt)}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer',
                          isSelected
                            ? 'bg-primary/12 font-semibold text-primary'
                            : 'text-foreground hover:bg-accent hover:text-accent-foreground',
                          opt.disabled && 'opacity-45 cursor-not-allowed'
                        )}
                      >
                        <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>,
            document.body
          )}
      </div>
    );
  }
);
NativeSelect.displayName = 'NativeSelect';
