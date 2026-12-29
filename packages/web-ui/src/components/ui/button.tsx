"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 */

import type { Button as ButtonPrimitive } from "@base-ui/react/button";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import * as React from "react";

import {
  colors,
  layout,
  motion,
  radius,
  shadows,
  shift,
  typography,
} from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui button @ 7a954c2520fb */

const styles = stylex.create({
  base: {
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: radius.button,
    borderStyle: "solid",
    borderWidth: layout.borderWidth,
    boxSizing: "border-box",
    cursor: {
      ":disabled": "not-allowed",
      default: "pointer",
    },
    display: "inline-flex",
    flexShrink: 0,
    fontFamily: typography.fontSans,
    fontWeight: typography.weightButton,
    fontVariantCaps: typography.labelCaps,
    letterSpacing: typography.labelLetterSpacing,
    textTransform: typography.labelTransform,
    justifyContent: "center",
    lineHeight: "20px",
    opacity: {
      ":disabled": 0.5,
      default: 1,
    },
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: {
      ":focus-visible": "solid",
      default: "none",
    },
    outlineWidth: 2,
    scale: {
      ":active:not(:disabled)": layout.pressScale,
      default: null,
    },
    pointerEvents: {
      ":disabled": "none",
      default: null,
    },
    transitionDuration: {
      "@media (prefers-reduced-motion: reduce)": "0s",
      default: motion.durationFast,
    },
    transitionProperty: "background-color, border-color, box-shadow, color, opacity, translate",
    transitionTimingFunction: motion.easeStandard,
    userSelect: "none",
    whiteSpace: "nowrap",
  },
  disabled: {
    cursor: "not-allowed",
    opacity: 0.5,
  },
  // A link is inline text with no box; this applies after the size.
  linkBox: {
    borderWidth: 0,
    height: "auto",
    paddingBlock: layout.space1,
    paddingInline: 0,
  },
});

/*
 * A button that sinks into its shadow. The element moves, so a press near its
 * left or top edge would end outside it and lose the click. `::after` moves the
 * opposite way by the same amount and so stays where the button rested.
 * `--button-offset` is set per variant, in `hovers`.
 */
const offset = "var(--button-offset) var(--button-offset)";
const counterOffset = "calc(-1 * var(--button-offset)) calc(-1 * var(--button-offset))";

const pressable = stylex.create({
  base: {
    position: "relative",
    translate: {
      default: "none",
      ":hover": offset,
      ":active": offset,
    },
    "::after": {
      borderRadius: "inherit",
      content: '""',
      inset: `calc(-1 * ${layout.borderWidth})`,
      position: "absolute",
      transitionDuration: {
        "@media (prefers-reduced-motion: reduce)": "0s",
        default: motion.durationFast,
      },
      transitionProperty: "translate",
      transitionTimingFunction: motion.easeStandard,
      translate: counterOffset,
      // Behind the label, so it never covers what is inside the button.
      zIndex: -1,
    },
  },
});

/*
 * The outline of a filled button, its shadow and how far it moves into the
 * shadow are optional tokens: with none set, a button is flat and still.
 */
const variants = stylex.create({
  default: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryBorder,
    boxShadow: shadows.primaryButton,
    color: colors.primaryForeground,
  },
  destructive: {
    backgroundColor: `color-mix(in oklab, ${colors.destructive} 10%, transparent)`,
    borderColor: colors.filledBorder,
    boxShadow: shadows.button,
    color: colors.destructive,
  },
  outline: {
    backgroundColor: "transparent",
    borderColor: colors.border,
    boxShadow: shadows.button,
    color: colors.foreground,
  },
  secondary: {
    backgroundColor: colors.secondary,
    borderColor: colors.filledBorder,
    boxShadow: shadows.button,
    color: colors.secondaryForeground,
  },
  ghost: {
    backgroundColor: "transparent",
    color: colors.foreground,
  },
  link: {
    backgroundColor: "transparent",
    color: colors.primaryText,
    textDecorationLine: "none",
  },
});

/*
 * Hover is a separate layer applied only while the button is enabled, so a
 * disabled button keeps its variant fill and disabled opacity. Each `default`
 * repeats the variant's own value and must: a later style that names a property
 * replaces it whole, so `default: null` erases the variant's fill instead of
 * leaving it alone.
 */
const hovers = stylex.create({
  default: {
    "--button-offset": {
      default: "0px",
      ":hover": shift.primaryButtonHover,
      ":active": shift.primaryButtonActive,
    },
    backgroundColor: {
      default: colors.primary,
      ":hover": `color-mix(in oklab, ${colors.primary} 90%, transparent)`,
    },
    boxShadow: {
      default: shadows.primaryButton,
      ":hover": shadows.primaryButtonHover,
      ":active": shadows.primaryButtonActive,
    },
  },
  destructive: {
    "--button-offset": {
      default: "0px",
      ":hover": shift.buttonHover,
      ":active": shift.buttonActive,
    },
    backgroundColor: {
      default: `color-mix(in oklab, ${colors.destructive} 10%, transparent)`,
      ":hover": `color-mix(in oklab, ${colors.destructive} 18%, transparent)`,
    },
    boxShadow: {
      default: shadows.button,
      ":hover": shadows.buttonHover,
      ":active": shadows.buttonActive,
    },
  },
  outline: {
    "--button-offset": {
      default: "0px",
      ":hover": shift.buttonHover,
      ":active": shift.buttonActive,
    },
    backgroundColor: {
      default: "transparent",
      ":hover": colors.accent,
    },
    boxShadow: {
      default: shadows.button,
      ":hover": shadows.buttonHover,
      ":active": shadows.buttonActive,
    },
  },
  secondary: {
    "--button-offset": {
      default: "0px",
      ":hover": shift.buttonHover,
      ":active": shift.buttonActive,
    },
    backgroundColor: {
      default: colors.secondary,
      ":hover": `color-mix(in oklab, ${colors.secondary} 80%, transparent)`,
    },
    boxShadow: {
      default: shadows.button,
      ":hover": shadows.buttonHover,
      ":active": shadows.buttonActive,
    },
  },
  ghost: {
    backgroundColor: {
      default: "transparent",
      ":hover": colors.accent,
    },
    color: {
      default: colors.foreground,
      ":hover": colors.accentForeground,
    },
  },
  link: {
    textDecorationLine: {
      default: "none",
      ":hover": "underline",
    },
  },
});

const sizes = stylex.create({
  default: {
    fontSize: 13,
    gap: layout.space2,
    height: layout.controlHeight,
    paddingBlock: 0,
    paddingInline: layout.space3,
  },
  xs: {
    borderRadius: radius.buttonSm,
    fontSize: 12,
    gap: layout.space1,
    height: 24,
    paddingBlock: 0,
    paddingInline: layout.space2,
  },
  sm: {
    borderRadius: radius.buttonSm,
    fontSize: 12,
    gap: layout.space1,
    height: 28,
    paddingBlock: 0,
    paddingInline: layout.space2,
  },
  lg: {
    fontSize: 14,
    gap: layout.space2,
    height: 36,
    paddingBlock: 0,
    paddingInline: layout.space4,
  },
  icon: {
    height: layout.controlHeight,
    paddingBlock: 0,
    paddingInline: 0,
    width: layout.controlHeight,
  },
  "icon-xs": {
    borderRadius: radius.buttonSm,
    height: 24,
    paddingBlock: 0,
    paddingInline: 0,
    width: 24,
  },
  "icon-sm": {
    borderRadius: radius.buttonSm,
    height: 28,
    paddingBlock: 0,
    paddingInline: 0,
    width: 28,
  },
  "icon-lg": {
    height: 36,
    paddingBlock: 0,
    paddingInline: 0,
    width: 36,
  },
});

export type ButtonVariant = "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";

export type ButtonSize =
  | "default"
  | "xs"
  | "sm"
  | "lg"
  | "icon"
  | "icon-xs"
  | "icon-sm"
  | "icon-lg";

export type ButtonProps = Omit<React.ComponentProps<"button">, "className" | "style"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
  render?: ButtonPrimitive.Props["render"];
  /**
   * Whether the rendered element is a native `<button>`.
   *
   * Defaults to `false` only when `render` is an intrinsic DOM element other
   * than `<button>` (`<a>`, `<div>`, ...). Components (`<DialogTrigger />`,
   * `<SomeComponent />`) and render functions count as native by default, so
   * `disabled` and `type="button"` are forwarded to them unchanged. Pass
   * `nativeButton={false}` when `render` is a component that renders a link or
   * another non-button element.
   *
   * When non-native and `disabled`: an intrinsic `<a>` loses its `href`, and
   * the element gets `aria-disabled`, `tabIndex={-1}` (unless
   * `focusableWhenDisabled`) and `preventDefault` on `click` and `auxclick`.
   * Any other render (for example a router `<Link>`) keeps its `href`, because
   * router links throw without one, so it may still open in a new tab on a
   * middle click. A non-native non-link render (`<div>`) gets no
   * `role="button"` and no Enter/Space handling: `render` must be a button or a
   * link, or the caller adds role and key handling.
   */
  nativeButton?: boolean;
  /** Keep a disabled non-native button focusable; `aria-disabled` is still set. */
  focusableWhenDisabled?: boolean;
};

/**
 * Only an intrinsic DOM element other than `<button>` (an `<a>`, `<div>`, ...)
 * is non-native by default. Components, render functions and `<button>` itself
 * count as native.
 */
function isNativeRender(render: ButtonProps["render"]): boolean {
  return !(
    React.isValidElement(render) &&
    typeof render.type === "string" &&
    render.type !== "button"
  );
}

const blockDisabledEvent = (event: React.SyntheticEvent) => {
  event.preventDefault();
};

const Button = ({
  variant = "default",
  size = "default",
  type = "button",
  disabled = false,
  focusableWhenDisabled = false,
  nativeButton,
  style,
  render,
  onClick,
  tabIndex,
  ...restProps
}: ButtonProps) => {
  const native = nativeButton ?? isNativeRender(render);

  // A disabled intrinsic link must stop being a link: drop its href so it
  // cannot be focused or followed. Any rendered element's own click handlers
  // are replaced with a blocking handler while disabled, so an `onClick` on
  // the rendered element does not fire either. Router links are not intrinsic
  // `<a>` elements, so their href is never touched.
  let resolvedRender = render;
  if (!native && disabled && React.isValidElement(resolvedRender)) {
    const element = resolvedRender as React.ReactElement<Record<string, unknown>>;
    const elementProps = element.props;
    const override: Record<string, unknown> = {};
    if (element.type === "a" && elementProps["href"] !== undefined) {
      override["href"] = undefined;
    }
    if (typeof elementProps["onClick"] === "function") override["onClick"] = blockDisabledEvent;
    if (typeof elementProps["onAuxClick"] === "function") {
      override["onAuxClick"] = blockDisabledEvent;
    }
    if (Object.keys(override).length > 0) {
      resolvedRender = React.cloneElement(element, override);
    }
  }

  const styleProps = stylex.props(
    styles.base,
    variants[variant],
    sizes[size],
    !disabled && hovers[variant],
    !disabled && variant !== "ghost" && variant !== "link" && pressable.base,
    disabled && styles.disabled,
    variant === "link" && styles.linkBox,
    style,
  );

  const props: Record<string, unknown> = {
    className: styleProps.className,
    "data-size": size,
    "data-slot": "button",
    "data-variant": variant,
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      if (disabled) {
        event.preventDefault();
        return;
      }
      onClick?.(event as React.MouseEvent<HTMLButtonElement>);
    },
    style: styleProps.style,
  };

  if (native) {
    props["disabled"] = disabled;
    props["type"] = type;
    if (tabIndex !== undefined) props["tabIndex"] = tabIndex;
  } else if (disabled) {
    props["aria-disabled"] = true;
    props["onAuxClick"] = blockDisabledEvent;
    props["tabIndex"] = focusableWhenDisabled ? (tabIndex ?? 0) : -1;
  } else if (tabIndex !== undefined) {
    props["tabIndex"] = tabIndex;
  }

  return useRender({
    defaultTagName: "button",
    props: mergeProps(props, restProps),
    render: resolvedRender,
    state: {
      disabled,
      size,
      slot: "button" as const,
      variant,
    },
  });
};

export { Button };
