import * as stylex from "@stylexjs/stylex";
/* niway-ui tokens @ b9bccdbb804c */

export const colors = stylex.defineConsts({
  accent: "var(--accent)",
  accentForeground: "var(--accent-foreground)",
  background: "var(--background)",
  border: "var(--border)",
  card: "var(--card)",
  cardForeground: "var(--card-foreground)",
  chart1: "var(--chart-1)",
  chart2: "var(--chart-2)",
  chart3: "var(--chart-3)",
  chart4: "var(--chart-4)",
  chart5: "var(--chart-5)",
  destructive: "var(--destructive)",
  fieldBackground: "var(--field-background, var(--background))",
  filledBorder: "var(--filled-border, transparent)",
  foreground: "var(--foreground)",
  input: "var(--input)",
  muted: "var(--muted)",
  mutedForeground: "var(--muted-foreground)",
  overlay: "var(--overlay)",
  popover: "var(--popover)",
  popoverForeground: "var(--popover-foreground)",
  primary: "var(--primary)",
  primaryBorder: "var(--primary-border, transparent)",
  primaryForeground: "var(--primary-foreground)",
  primaryOutline: "var(--primary-border, var(--primary))",
  primaryText: "var(--primary-text, var(--primary))",
  ring: "var(--ring)",
  secondary: "var(--secondary)",
  secondaryForeground: "var(--secondary-foreground)",
  switchTrack: "var(--switch-track, var(--input))",
});

export const radius = stylex.defineConsts({
  badge: "var(--radius-badge, var(--radius-full, 9999px))",
  button: "var(--radius-button, var(--radius-md))",
  buttonSm: "var(--radius-button, var(--radius-sm))",
  field: "var(--radius-field, var(--radius-md))",
  full: "var(--radius-full, 9999px)",
  lg: "var(--radius-lg)",
  md: "var(--radius-md)",
  sm: "var(--radius-sm)",
  xl: "var(--radius-xl)",
});

export const shadows = stylex.defineConsts({
  button: "var(--button-shadow, none)",
  buttonActive: "var(--button-shadow-active, var(--button-shadow, none))",
  buttonHover: "var(--button-shadow-hover, var(--button-shadow, none))",
  card: "var(--shadow-card, var(--shadow-sm))",
  field: "var(--field-shadow, none)",
  lg: "var(--shadow-lg)",
  md: "var(--shadow-md)",
  primaryButton: "var(--primary-button-shadow, var(--button-shadow, none))",
  primaryButtonActive:
    "var(--primary-button-shadow-active, var(--primary-button-shadow, var(--button-shadow-active, var(--button-shadow, none))))",
  primaryButtonHover:
    "var(--primary-button-shadow-hover, var(--primary-button-shadow, var(--button-shadow-hover, var(--button-shadow, none))))",
  sm: "var(--shadow-sm)",
});

/* How far a button moves down and right into its shadow: one length. */
export const shift = stylex.defineConsts({
  buttonActive: "var(--button-shift-active, 0px)",
  buttonHover: "var(--button-shift-hover, 0px)",
  primaryButtonActive: "var(--primary-button-shift-active, var(--button-shift-active, 0px))",
  primaryButtonHover: "var(--primary-button-shift-hover, var(--button-shift-hover, 0px))",
});

export const layout = stylex.defineConsts({
  borderWidth: "var(--border-width)",
  cardBorderStyle: "var(--card-border-style, solid)",
  cardBorderWidth: "var(--card-border-width, var(--border-width))",
  chartStrokeWidth: "var(--chart-stroke-width, 0px)",
  controlHeight: "var(--control-height, 32px)",
  fieldBorderWidth: "var(--field-border-width, var(--border-width))",
  overlayBlur: "var(--overlay-blur, 4px)",
  pressScale: "var(--press-scale, none)",
  space1: "var(--space-1)",
  space2: "var(--space-2)",
  space3: "var(--space-3)",
  space4: "var(--space-4)",
  space5: "var(--space-5)",
  space6: "var(--space-6)",
  space7: "var(--space-7)",
  space8: "var(--space-8)",
  surfaceFilter: "var(--surface-filter, none)",
});

export const typography = stylex.defineConsts({
  fontBadge: "var(--font-badge, var(--font-sans))",
  fontMono: "var(--font-mono)",
  fontSans: "var(--font-sans)",
  fontTitle: "var(--font-title, var(--font-sans))",
  labelCaps: "var(--label-caps, normal)",
  labelLetterSpacing: "var(--label-letter-spacing, normal)",
  labelTransform: "var(--label-transform, none)",
  titleLetterSpacing: "var(--title-letter-spacing, normal)",
  titleTransform: "var(--title-transform, none)",
  weightButton: "var(--font-weight-button, 500)",
  weightTitle: "var(--font-weight-title, 600)",
});

/* The page behind the components, for the app's own stylesheet or styles. */
export const page = stylex.defineConsts({
  backgroundImage: "var(--background-image, none)",
  backgroundSize: "var(--background-size, auto)",
});

export const motion = stylex.defineConsts({
  durationBase: "var(--duration-base)",
  durationFast: "var(--duration-fast)",
  durationSlow: "var(--duration-slow)",
  easeEmphasized: "var(--ease-emphasized)",
  easeStandard: "var(--ease-standard)",
});
