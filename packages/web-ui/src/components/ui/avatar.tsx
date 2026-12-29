"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 *
 * A picture with a text fallback while it loads or when it fails. Group parts
 * overlap through two custom properties the group sets, not through cloned
 * children.
 */

import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import type * as React from "react";

import { colors, radius, typography } from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui avatar @ d21e9bbff005 */

const styles = stylex.create({
  root: {
    borderRadius: radius.full,
    boxShadow: "var(--avatar-ring, none)",
    display: "inline-flex",
    flexShrink: 0,
    fontFamily: typography.fontSans,
    marginInlineStart: "var(--avatar-overlap, 0px)",
    position: "relative",
    userSelect: "none",
    verticalAlign: "middle",
  },
  image: {
    borderRadius: radius.full,
    height: "100%",
    objectFit: "cover",
    width: "100%",
  },
  fallback: {
    alignItems: "center",
    backgroundColor: colors.muted,
    borderRadius: radius.full,
    color: colors.mutedForeground,
    display: "flex",
    fontWeight: 500,
    height: "100%",
    justifyContent: "center",
    width: "100%",
  },
  badge: {
    backgroundColor: colors.primaryText,
    borderRadius: radius.full,
    bottom: 0,
    boxShadow: `0 0 0 2px ${colors.background}`,
    height: "28%",
    insetInlineEnd: 0,
    position: "absolute",
    width: "28%",
  },
  group: {
    "--avatar-overlap": "-8px",
    "--avatar-ring": `0 0 0 2px ${colors.background}`,
    alignItems: "center",
    display: "flex",
    // Gives back the first child's negative margin.
    paddingInlineStart: 8,
  },
  count: {
    alignItems: "center",
    backgroundColor: colors.muted,
    color: colors.mutedForeground,
    fontWeight: 500,
    justifyContent: "center",
  },
});

const sizes = stylex.create({
  sm: { fontSize: 11, height: 24, width: 24 },
  default: { fontSize: 13, height: 32, width: 32 },
  lg: { fontSize: 15, height: 40, width: 40 },
});

export type AvatarSize = keyof typeof sizes;

export type AvatarProps = Omit<AvatarPrimitive.Root.Props, "className" | "style"> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
  size?: AvatarSize;
};

const Avatar = ({ size = "default", style, ...props }: AvatarProps) => (
  <AvatarPrimitive.Root
    data-slot="avatar"
    data-size={size}
    {...stylex.props(styles.root, sizes[size], style)}
    {...props}
  />
);

export type AvatarImageProps = Omit<AvatarPrimitive.Image.Props, "className" | "style"> & {
  style?: StyleXStyles;
};

const AvatarImage = ({ style, ...props }: AvatarImageProps) => (
  <AvatarPrimitive.Image
    data-slot="avatar-image"
    {...stylex.props(styles.image, style)}
    {...props}
  />
);

export type AvatarFallbackProps = Omit<AvatarPrimitive.Fallback.Props, "className" | "style"> & {
  style?: StyleXStyles;
};

const AvatarFallback = ({ style, ...props }: AvatarFallbackProps) => (
  <AvatarPrimitive.Fallback
    data-slot="avatar-fallback"
    {...stylex.props(styles.fallback, style)}
    {...props}
  />
);

export type AvatarBadgeProps = Omit<React.ComponentProps<"span">, "className" | "style"> & {
  style?: StyleXStyles;
};

/** A status dot. Give it `role="img"` and an `aria-label` when it means something. */
const AvatarBadge = ({ style, ...props }: AvatarBadgeProps) => (
  <span data-slot="avatar-badge" {...stylex.props(styles.badge, style)} {...props} />
);

export type AvatarGroupProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  style?: StyleXStyles;
};

const AvatarGroup = ({ style, ...props }: AvatarGroupProps) => (
  <div data-slot="avatar-group" {...stylex.props(styles.group, style)} {...props} />
);

export type AvatarGroupCountProps = Omit<React.ComponentProps<"span">, "className" | "style"> & {
  style?: StyleXStyles;
  size?: AvatarSize;
};

const AvatarGroupCount = ({ size = "default", style, ...props }: AvatarGroupCountProps) => (
  <span
    data-slot="avatar-group-count"
    {...stylex.props(styles.root, styles.count, sizes[size], style)}
    {...props}
  />
);

export { Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage };
