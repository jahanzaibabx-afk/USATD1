type U1LogoProps = {
  size?: number
  label?: string
}

export function U1Logo({ size = 40, label = 'USTAD1' }: U1LogoProps) {
  return (
    <img
      className="u1-logo"
      src="/favicon.svg"
      width={size}
      height={size}
      alt={`${label} U1 logo`}
    />
  )
}
