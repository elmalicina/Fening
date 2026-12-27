import type { ButtonHTMLAttributes } from 'react'
import { buttonClass, type ButtonVariant } from '../lib/buttonClass'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
}

function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return <button className={`${buttonClass(variant)} ${className}`} {...props} />
}

export default Button
