import type { ButtonHTMLAttributes } from 'react'
import { buttonClass, type ButtonVariant } from '../lib/buttonClass'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
}

// A normal <button> with the Fening look. Every other prop (type, onClick,
// disabled...) is passed straight to the <button>.
function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return <button className={`${buttonClass(variant)} ${className}`} {...props} />
}

export default Button
