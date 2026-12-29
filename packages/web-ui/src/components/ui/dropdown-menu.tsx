"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 *
 * State is styled from Base UI's data attributes inside stylex.create
 * (`[data-highlighted]`, `[data-disabled]`, `[data-popup-open]`,
 * `[data-starting-style]`, `[data-ending-style]`), never from a className or
 * render callback. Trigger uses Base UI's render prop, so
 * `<DropdownMenuTrigger render={<Button />} />` keeps Button's styling.
 */

import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import { CheckIcon, ChevronRightIcon, CircleIcon } from "lucide-react";
import * as React from "react";

import { colors, layout, motion, typography } from "@monorepo-template/web-ui/lib/tokens.stylex";
import { popupStyles, usePopupLayer } from "@monorepo-template/web-ui/lib/popup";
/* niway-ui dropdown-menu @ 16f20f3d7a9d */

const styles = stylex.create({
  content: {
    // The enter/exit scale lives in a variable so the reduced-motion media
    // query can neutralise it: the data-attribute rules compile into a higher
    // StyleX priority layer than media queries.
    "--menu-enter-scale": {
      "@media (prefers-reduced-motion: reduce)": "scale(1)",
      default: "scale(0.95)",
    },
    boxSizing: "border-box",
    maxHeight: "var(--available-height)",
    minWidth: 128,
    opacity: {
      "[data-ending-style]": 0,
      "[data-starting-style]": 0,
      default: 1,
    },
    overflowX: "hidden",
    overflowY: "auto",
    padding: layout.space1,
    transform: {
      "[data-ending-style]": "var(--menu-enter-scale)",
      "[data-starting-style]": "var(--menu-enter-scale)",
      default: "scale(1)",
    },
    transformOrigin: "var(--transform-origin)",
    transitionDuration: {
      "@media (prefers-reduced-motion: reduce)": motion.durationFast,
      default: motion.durationBase,
    },
    transitionProperty: "opacity, transform",
    transitionTimingFunction: motion.easeStandard,
  },
  positioner: {
    isolation: "isolate",
    outline: "none",
  },
  destructive: {
    backgroundColor: {
      "[data-highlighted]": `color-mix(in oklab, ${colors.destructive} 12%, transparent)`,
      default: "transparent",
    },
    color: {
      "[data-highlighted]": colors.destructive,
      default: colors.destructive,
    },
  },
  inset: {
    paddingInlineStart: layout.space8,
  },
  indicator: {
    alignItems: "center",
    color: colors.primaryText,
    display: "flex",
    height: 16,
    insetInlineStart: layout.space2,
    justifyContent: "center",
    pointerEvents: "none",
    position: "absolute",
    width: 16,
  },
  icon: {
    pointerEvents: "none",
  },
  subTriggerOpen: {
    backgroundColor: {
      "[data-highlighted]": colors.accent,
      "[data-popup-open]": colors.accent,
      default: "transparent",
    },
    color: {
      "[data-highlighted]": colors.accentForeground,
      "[data-popup-open]": colors.accentForeground,
      default: colors.popoverForeground,
    },
  },
  withIndicator: {
    paddingInlineStart: layout.space8,
  },
  shortcut: {
    color: colors.mutedForeground,
    fontFamily: typography.fontSans,
    fontSize: 12,
    letterSpacing: "0.05em",
    marginInlineStart: "auto",
  },
  subTriggerIcon: {
    marginInlineStart: "auto",
    pointerEvents: "none",
  },
});

type RootProps = MenuPrimitive.Root.Props;
type TriggerProps = MenuPrimitive.Trigger.Props;

export type DropdownMenuProps = RootProps;
export type DropdownMenuTriggerProps = TriggerProps;
export type DropdownMenuPortalProps = MenuPrimitive.Portal.Props;
export type DropdownMenuGroupProps = MenuPrimitive.Group.Props;
export type DropdownMenuRadioGroupProps = MenuPrimitive.RadioGroup.Props;
export type DropdownMenuSubProps = MenuPrimitive.SubmenuRoot.Props;

const InGroupContext = React.createContext(false);

const DropdownMenu = (props: DropdownMenuProps) => (
  <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />
);

const DropdownMenuPortal = ({ ...props }: DropdownMenuPortalProps) => (
  <MenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />
);

const DropdownMenuTrigger = ({ ...props }: DropdownMenuTriggerProps) => (
  <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />
);

const DropdownMenuGroup = ({ children, ...props }: DropdownMenuGroupProps) => (
  <InGroupContext.Provider value>
    <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props}>
      {children}
    </MenuPrimitive.Group>
  </InGroupContext.Provider>
);

const DropdownMenuRadioGroup = ({ children, ...props }: DropdownMenuRadioGroupProps) => (
  <InGroupContext.Provider value>
    <MenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...props}>
      {children}
    </MenuPrimitive.RadioGroup>
  </InGroupContext.Provider>
);

const DropdownMenuSub = ({ ...props }: DropdownMenuSubProps) => (
  <MenuPrimitive.SubmenuRoot data-slot="dropdown-menu-sub" {...props} />
);

export type DropdownMenuContentProps = Omit<MenuPrimitive.Popup.Props, "className" | "style"> &
  Pick<
    MenuPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "anchor" | "collisionPadding"
  > & {
    /** Consumer overrides. StyleX styles, never a className string. */
    style?: StyleXStyles;
    /** Where the portal mounts; pass an element to keep a scoped theme's tokens. */
    container?: MenuPrimitive.Portal.Props["container"];
  };

const DropdownMenuContent = ({
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  collisionPadding,
  anchor,
  container,
  style,
  children,
  ...props
}: DropdownMenuContentProps) => {
  const layer = usePopupLayer();
  return (
    <MenuPrimitive.Portal container={container}>
      <MenuPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        collisionPadding={collisionPadding}
        side={side}
        sideOffset={sideOffset}
        {...stylex.props(styles.positioner, layer)}
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          {...stylex.props(popupStyles.surface, popupStyles.menuShape, styles.content, style)}
          {...props}
        >
          {children}
        </MenuPrimitive.Popup>
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
};

export type DropdownMenuItemProps = Omit<MenuPrimitive.Item.Props, "className" | "style"> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
  /** Extra start padding, for a row in line with one that has an indicator. */
  inset?: boolean;
  variant?: "default" | "destructive";
};

const DropdownMenuItem = ({
  style,
  inset = false,
  variant = "default",
  ...props
}: DropdownMenuItemProps) => (
  <MenuPrimitive.Item
    data-inset={inset ? "" : undefined}
    data-slot="dropdown-menu-item"
    data-variant={variant}
    {...stylex.props(
      popupStyles.option,
      variant === "destructive" && styles.destructive,
      inset && styles.inset,
      style,
    )}
    {...props}
  />
);

export type DropdownMenuCheckboxItemProps = Omit<
  MenuPrimitive.CheckboxItem.Props,
  "className" | "style"
> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
  /** The checked mark; a lucide `CheckIcon` at 14 px by default. */
  indicatorIcon?: React.ReactNode;
};

const DropdownMenuCheckboxItem = ({
  style,
  indicatorIcon,
  children,
  ...props
}: DropdownMenuCheckboxItemProps) => (
  <MenuPrimitive.CheckboxItem
    data-slot="dropdown-menu-checkbox-item"
    {...stylex.props(popupStyles.option, styles.withIndicator, style)}
    {...props}
  >
    <span data-slot="dropdown-menu-checkbox-item-indicator" {...stylex.props(styles.indicator)}>
      <MenuPrimitive.CheckboxItemIndicator>
        {indicatorIcon ?? <CheckIcon aria-hidden="true" size={14} {...stylex.props(styles.icon)} />}
      </MenuPrimitive.CheckboxItemIndicator>
    </span>
    {children}
  </MenuPrimitive.CheckboxItem>
);

export type DropdownMenuRadioItemProps = Omit<
  MenuPrimitive.RadioItem.Props,
  "className" | "style"
> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
  /** The selected mark; a filled dot by default. */
  indicatorIcon?: React.ReactNode;
};

const DropdownMenuRadioItem = ({
  style,
  indicatorIcon,
  children,
  ...props
}: DropdownMenuRadioItemProps) => (
  <MenuPrimitive.RadioItem
    data-slot="dropdown-menu-radio-item"
    {...stylex.props(popupStyles.option, styles.withIndicator, style)}
    {...props}
  >
    <span data-slot="dropdown-menu-radio-item-indicator" {...stylex.props(styles.indicator)}>
      <MenuPrimitive.RadioItemIndicator>
        {indicatorIcon ?? (
          <CircleIcon
            aria-hidden="true"
            fill="currentColor"
            size={8}
            strokeWidth={0}
            {...stylex.props(styles.icon)}
          />
        )}
      </MenuPrimitive.RadioItemIndicator>
    </span>
    {children}
  </MenuPrimitive.RadioItem>
);

export type DropdownMenuLabelProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  style?: StyleXStyles;
  inset?: boolean;
};

const DropdownMenuLabel = ({ style, inset = false, ...props }: DropdownMenuLabelProps) => {
  const inGroup = React.useContext(InGroupContext);
  const labelProps = {
    "data-inset": inset ? "" : undefined,
    "data-slot": "dropdown-menu-label",
    ...stylex.props(popupStyles.optionLabel, inset && styles.inset, style),
    ...props,
  };
  return inGroup ? <MenuPrimitive.GroupLabel {...labelProps} /> : <div {...labelProps} />;
};

export type DropdownMenuSeparatorProps = Omit<
  MenuPrimitive.Separator.Props,
  "className" | "style"
> & {
  style?: StyleXStyles;
};

const DropdownMenuSeparator = ({ style, ...props }: DropdownMenuSeparatorProps) => (
  <MenuPrimitive.Separator
    data-slot="dropdown-menu-separator"
    {...stylex.props(popupStyles.separator, style)}
    {...props}
  />
);

export type DropdownMenuShortcutProps = Omit<
  React.ComponentProps<"span">,
  "className" | "style"
> & {
  style?: StyleXStyles;
};

const DropdownMenuShortcut = ({ style, ...props }: DropdownMenuShortcutProps) => (
  <span data-slot="dropdown-menu-shortcut" {...stylex.props(styles.shortcut, style)} {...props} />
);

export type DropdownMenuSubTriggerProps = Omit<
  MenuPrimitive.SubmenuTrigger.Props,
  "className" | "style"
> & {
  style?: StyleXStyles;
  inset?: boolean;
  /** The submenu chevron; a lucide `ChevronRightIcon` at 14 px by default. */
  submenuIcon?: React.ReactNode;
};

const DropdownMenuSubTrigger = ({
  style,
  inset = false,
  submenuIcon,
  children,
  ...props
}: DropdownMenuSubTriggerProps) => (
  <MenuPrimitive.SubmenuTrigger
    data-inset={inset ? "" : undefined}
    data-slot="dropdown-menu-sub-trigger"
    {...stylex.props(popupStyles.option, styles.subTriggerOpen, inset && styles.inset, style)}
    {...props}
  >
    {children}
    {submenuIcon ?? (
      <ChevronRightIcon aria-hidden="true" size={14} {...stylex.props(styles.subTriggerIcon)} />
    )}
  </MenuPrimitive.SubmenuTrigger>
);

export type DropdownMenuSubContentProps = Omit<MenuPrimitive.Popup.Props, "className" | "style"> & {
  style?: StyleXStyles;
  /** Where the portal mounts; pass an element to keep a scoped theme's tokens. */
  container?: MenuPrimitive.Portal.Props["container"];
};

const DropdownMenuSubContent = ({
  style,
  container,
  children,
  ...props
}: DropdownMenuSubContentProps) => {
  const layer = usePopupLayer();
  return (
    <MenuPrimitive.Portal container={container}>
      <MenuPrimitive.Positioner {...stylex.props(styles.positioner, layer)}>
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-sub-content"
          {...stylex.props(popupStyles.surface, popupStyles.menuShape, styles.content, style)}
          {...props}
        >
          <InGroupContext.Provider value={false}>{children}</InGroupContext.Provider>
        </MenuPrimitive.Popup>
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
};

export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
};
