import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
export function SelectField({ style, ...props }: ComponentProps<'select'>) {
  return (
    <span className="select-wrap" style={style}>
      <select {...props} />
      <ChevronDown size={17} strokeWidth={2} aria-hidden />
    </span>
  )
}
