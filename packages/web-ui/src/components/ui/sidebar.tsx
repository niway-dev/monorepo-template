"use client";

/*
 * The registry has no sidebar, so this one stays in the template. It is derived
 * from shadcn/ui and shadcn-labs/shadcn-cssinjs (see ../../../NOTICE) and follows
 * the registry's convention: overrides go through `style` (StyleX), not
 * `className`.
 */

import { useRender } from "@base-ui/react/use-render";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import { PanelLeftIcon } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type * as React from "react";

import { Button, type ButtonProps } from "@monorepo-template/web-ui/components/ui/button";
import { Input, type InputProps } from "@monorepo-template/web-ui/components/ui/input";
import { Separator, type SeparatorProps } from "@monorepo-template/web-ui/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@monorepo-template/web-ui/components/ui/sheet";
import { Skeleton } from "@monorepo-template/web-ui/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  type TooltipContentProps,
  TooltipProvider,
  TooltipTrigger,
} from "@monorepo-template/web-ui/components/ui/tooltip";
import { useIsMobile } from "@monorepo-template/web-ui/hooks/use-mobile";
import { colors, layout, radius, typography } from "@monorepo-template/web-ui/lib/tokens.stylex";

const SIDEBAR_COOKIE_NAME = "sidebar_state";
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const SIDEBAR_WIDTH = "16rem";
const SIDEBAR_WIDTH_ICON = "3rem";
const SIDEBAR_KEYBOARD_SHORTCUT = "b";

const s = stylex.create({
  container: {
    bottom: 0,
    display: "flex",
    height: "100svh",
    position: "fixed",
    top: 0,
    transition: "left 0.2s ease-in-out, right 0.2s ease-in-out, width 0.2s ease-in-out",
    zIndex: 10,
  },
  content: {
    display: "flex",
    flex: 1,
    flexDirection: "column",
    gap: "0.5rem",
    minHeight: 0,
    overflow: "auto",
  },
  footer: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
    padding: "0.5rem",
  },
  gap: {
    backgroundColor: "transparent",
    position: "relative",
    transition: "width 0.2s ease-in-out",
  },
  group: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    padding: "0.5rem",
    position: "relative",
    width: "100%",
  },
  groupContent: {
    fontSize: "0.875rem",
    width: "100%",
  },
  groupLabel: {
    alignItems: "center",
    borderRadius: radius.md,
    color: `color-mix(in oklab, ${colors.foreground} 70%, transparent)`,
    display: "flex",
    flexShrink: 0,
    fontSize: "0.75rem",
    fontWeight: 500,
    height: "2rem",
    outline: "none",
    boxShadow: { ":focus-visible": `0 0 0 2px ${colors.ring}`, default: "none" },
    paddingInline: "0.5rem",
  },
  header: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
    padding: "0.5rem",
  },
  inner: {
    backgroundColor: colors.muted,
    color: colors.foreground,
    display: "flex",
    flexDirection: "column",
    fontFamily: typography.fontSans,
    height: "100%",
    width: "100%",
  },
  inset: {
    backgroundColor: colors.background,
    display: "flex",
    flex: 1,
    flexDirection: "column",
    position: "relative",
    width: "100%",
  },
  menu: {
    display: "flex",
    flexDirection: "column",
    gap: "0.25rem",
    listStyle: "none",
    margin: 0,
    minWidth: 0,
    padding: 0,
    width: "100%",
  },
  menuAction: {
    alignItems: "center",
    aspectRatio: "1",
    backgroundColor: { ":hover": colors.accent, default: "transparent" },
    borderRadius: radius.md,
    borderWidth: 0,
    color: colors.foreground,
    cursor: "pointer",
    display: "flex",
    insetInlineEnd: "0.25rem",
    justifyContent: "center",
    outline: "none",
    boxShadow: { ":focus-visible": `0 0 0 2px ${colors.ring}`, default: "none" },
    padding: 0,
    position: "absolute",
    top: "0.375rem",
    width: "1.25rem",
  },
  menuBadge: {
    alignItems: "center",
    borderRadius: radius.md,
    color: colors.foreground,
    display: "flex",
    fontSize: "0.75rem",
    fontVariantNumeric: "tabular-nums",
    fontWeight: 500,
    height: "1.25rem",
    insetInlineEnd: "0.25rem",
    justifyContent: "center",
    minWidth: "1.25rem",
    paddingInline: "0.25rem",
    pointerEvents: "none",
    position: "absolute",
    top: "0.375rem",
    userSelect: "none",
  },
  menuButton: {
    alignItems: "center",
    backgroundColor: { ":hover": colors.accent, default: "transparent" },
    borderRadius: radius.md,
    borderWidth: 0,
    color: {
      ":hover": colors.accentForeground,
      default: colors.foreground,
    },
    cursor: "pointer",
    display: "flex",
    fontSize: "0.875rem",
    fontWeight: 400,
    gap: "0.5rem",
    outline: "none",
    boxShadow: { ":focus-visible": `0 0 0 2px ${colors.ring}`, default: "none" },
    overflow: "hidden",
    padding: "0.5rem",
    textAlign: "start",
    transition: "background-color 0.1s ease, color 0.1s ease",
    width: "100%",
  },
  menuButtonActive: {
    backgroundColor: colors.accent,
    color: colors.accentForeground,
    fontWeight: 500,
  },
  menuButtonLg: { height: "3rem" },
  menuButtonSm: { fontSize: "0.75rem", height: "1.75rem" },
  menuItem: {
    position: "relative",
  },
  menuSkeleton: {
    alignItems: "center",
    borderRadius: radius.md,
    display: "flex",
    gap: "0.5rem",
    height: "2rem",
    paddingInline: "0.5rem",
  },
  menuSub: {
    borderInlineStartColor: colors.border,
    borderInlineStartStyle: "solid",
    borderInlineStartWidth: layout.borderWidth,
    display: "flex",
    flexDirection: "column",
    gap: "0.25rem",
    listStyle: "none",
    marginInlineStart: "0.875rem",
    minWidth: 0,
    paddingBottom: "0.125rem",
    paddingInlineStart: "0.625rem",
    paddingTop: "0.125rem",
  },
  menuSubButton: {
    alignItems: "center",
    backgroundColor: { ":hover": colors.accent, default: "transparent" },
    borderRadius: radius.md,
    color: {
      ":hover": colors.accentForeground,
      default: colors.foreground,
    },
    cursor: "pointer",
    display: "flex",
    gap: "0.5rem",
    height: "1.75rem",
    minWidth: 0,
    outline: "none",
    boxShadow: { ":focus-visible": `0 0 0 2px ${colors.ring}`, default: "none" },
    overflow: "hidden",
    paddingInline: "0.5rem",
    textDecorationLine: "none",
    transition: "background-color 0.1s ease, color 0.1s ease",
  },
  menuSubButtonActive: {
    backgroundColor: colors.accent,
    color: colors.accentForeground,
  },
  menuSubItem: {
    position: "relative",
  },
  mobileContent: {
    "--sidebar-width": SIDEBAR_WIDTH,
    gap: 0,
    padding: 0,
    width: "var(--sidebar-width)",
  },
  mobileInner: {
    backgroundColor: "transparent",
  },
  mobileHeader: {
    display: "none",
  },
  rail: {
    background: "transparent",
    borderWidth: 0,
    cursor: "ew-resize",
    insetBlock: 0,
    position: "absolute",
    width: "1rem",
    zIndex: 20,
  },
  separator: {
    backgroundColor: colors.border,
    marginInline: "0.5rem",
    width: "auto",
  },
  sidebarInput: {
    backgroundColor: colors.background,
    height: "2rem",
    width: "100%",
  },
  skeletonIcon: {
    borderRadius: radius.md,
    height: "1rem",
    width: "1rem",
  },
  skeletonText: {
    flex: 1,
    height: "1rem",
  },
  skeletonWidth: (maxWidth: string) => ({
    maxWidth,
  }),
  widthFull: { width: "var(--sidebar-width)" },
  widthIcon: { width: "var(--sidebar-width-icon)" },
  widthNone: { width: 0 },
  left: { left: 0 },
  right: { right: 0 },
  // An off-canvas panel keeps its full width and moves out by that width.
  offcanvasLeft: { left: "calc(var(--sidebar-width) * -1)" },
  offcanvasRight: { right: "calc(var(--sidebar-width) * -1)" },
  wrapper: {
    "--sidebar-width": SIDEBAR_WIDTH,
    "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
    display: "flex",
    minHeight: "100svh",
    width: "100%",
  },
});

type ElementProps<T extends React.ElementType> = Omit<
  React.ComponentProps<T>,
  "className" | "style"
> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

interface SidebarContextProps {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextProps | null>(null);

const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }
  return context;
};

const SidebarProvider = ({
  defaultOpen = true,
  open: openProp,
  onOpenChange: setOpenProp,
  style,
  children,
  ...props
}: ElementProps<"div"> & {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) => {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = useState(false);
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = openProp ?? internalOpen;

  const setOpen = useCallback(
    (value: boolean | ((value: boolean) => boolean)) => {
      const openState = typeof value === "function" ? value(open) : value;
      if (setOpenProp) {
        setOpenProp(openState);
      } else {
        setInternalOpen(openState);
      }
      // oxlint-disable-next-line unicorn/no-document-cookie
      document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
    },
    [setOpenProp, open],
  );

  const toggleSidebar = useCallback(
    () => (isMobile ? setOpenMobile((prev) => !prev) : setOpen((prev) => !prev)),
    [isMobile, setOpen],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === SIDEBAR_KEYBOARD_SHORTCUT && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  const state = open ? "expanded" : "collapsed";

  const contextValue = useMemo<SidebarContextProps>(
    () => ({
      isMobile,
      open,
      openMobile,
      setOpen,
      setOpenMobile,
      state,
      toggleSidebar,
    }),
    [state, open, openMobile, setOpen, isMobile, toggleSidebar],
  );
  return (
    <SidebarContext.Provider value={contextValue}>
      <TooltipProvider delay={0}>
        <div data-slot="sidebar-wrapper" {...stylex.props(s.wrapper, style)} {...props}>
          {children}
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  );
};

const Sidebar = ({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  style,
  children,
  ...props
}: ElementProps<"div"> & {
  side?: "left" | "right";
  variant?: "sidebar" | "floating" | "inset";
  collapsible?: "offcanvas" | "icon" | "none";
}) => {
  const { isMobile, state, openMobile, setOpenMobile } = useSidebar();

  if (collapsible === "none") {
    return (
      <div data-slot="sidebar" {...stylex.props(s.inner, s.widthFull, style)} {...props}>
        {children}
      </div>
    );
  }

  if (isMobile) {
    return (
      <Sheet onOpenChange={setOpenMobile} open={openMobile}>
        <SheetContent
          {...props}
          data-mobile="true"
          data-sidebar="sidebar"
          data-slot="sidebar"
          side={side}
          style={[s.mobileContent, style]}
        >
          <SheetHeader style={s.mobileHeader}>
            <SheetTitle>Sidebar</SheetTitle>
            <SheetDescription>Displays the mobile sidebar.</SheetDescription>
          </SheetHeader>
          <div {...stylex.props(s.inner, s.mobileInner)}>{children}</div>
        </SheetContent>
      </Sheet>
    );
  }

  const collapsed = state === "collapsed";
  const offcanvas = collapsed && collapsible === "offcanvas";
  const width = collapsed && collapsible === "icon" ? s.widthIcon : s.widthFull;
  const offcanvasPosition = side === "left" ? s.offcanvasLeft : s.offcanvasRight;
  const dockedPosition = side === "left" ? s.left : s.right;

  return (
    <div
      data-collapsible={collapsed ? collapsible : ""}
      data-side={side}
      data-slot="sidebar"
      data-state={state}
      data-variant={variant}
    >
      {/* The gap reserves layout space; an off-canvas panel reserves none. */}
      <div data-slot="sidebar-gap" {...stylex.props(s.gap, offcanvas ? s.widthNone : width)} />
      <div
        data-slot="sidebar-container"
        {...stylex.props(s.container, width, offcanvas ? offcanvasPosition : dockedPosition, style)}
        {...props}
      >
        <div data-sidebar="sidebar" data-slot="sidebar-inner" {...stylex.props(s.inner)}>
          {children}
        </div>
      </div>
    </div>
  );
};

const SidebarTrigger = ({ onClick, ...props }: ButtonProps) => {
  const { toggleSidebar } = useSidebar();
  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      onClick={(event) => {
        onClick?.(event);
        toggleSidebar();
      }}
      size="icon-sm"
      variant="ghost"
      {...props}
    >
      <PanelLeftIcon size={16} />
    </Button>
  );
};

const SidebarRail = ({ style, ...props }: ElementProps<"button">) => {
  const { toggleSidebar } = useSidebar();
  return (
    <button
      aria-label="Toggle Sidebar"
      data-sidebar="rail"
      data-slot="sidebar-rail"
      onClick={toggleSidebar}
      tabIndex={-1}
      title="Toggle Sidebar"
      type="button"
      {...stylex.props(s.rail, style)}
      {...props}
    />
  );
};

const SidebarInset = ({ style, ...props }: ElementProps<"main">) => (
  <main data-slot="sidebar-inset" {...stylex.props(s.inset, style)} {...props} />
);

const SidebarInput = ({ style, ...props }: InputProps) => (
  <Input
    data-sidebar="input"
    data-slot="sidebar-input"
    style={[s.sidebarInput, style]}
    {...props}
  />
);

const makeDiv =
  (slot: string, sidebar: string, style: StyleXStyles) =>
  ({ style: styleProp, ...props }: ElementProps<"div">) => (
    <div data-sidebar={sidebar} data-slot={slot} {...stylex.props(style, styleProp)} {...props} />
  );

const SidebarHeader = makeDiv("sidebar-header", "header", s.header);
const SidebarFooter = makeDiv("sidebar-footer", "footer", s.footer);
const SidebarContent = makeDiv("sidebar-content", "content", s.content);
const SidebarGroup = makeDiv("sidebar-group", "group", s.group);
const SidebarGroupLabel = makeDiv("sidebar-group-label", "group-label", s.groupLabel);
const SidebarGroupContent = makeDiv("sidebar-group-content", "group-content", s.groupContent);

const SidebarSeparator = ({ style, ...props }: SeparatorProps) => (
  <Separator
    data-sidebar="separator"
    data-slot="sidebar-separator"
    style={[s.separator, style]}
    {...props}
  />
);

const SidebarGroupAction = ({ style, ...props }: ElementProps<"button">) => (
  <button
    type="button"
    data-sidebar="group-action"
    data-slot="sidebar-group-action"
    {...stylex.props(s.menuAction, style)}
    {...props}
  />
);

const SidebarMenu = ({ style, ...props }: ElementProps<"ul">) => (
  <ul data-sidebar="menu" data-slot="sidebar-menu" {...stylex.props(s.menu, style)} {...props} />
);

const SidebarMenuItem = ({ style, ...props }: ElementProps<"li">) => (
  <li
    data-sidebar="menu-item"
    data-slot="sidebar-menu-item"
    {...stylex.props(s.menuItem, style)}
    {...props}
  />
);

const SidebarMenuButton = ({
  isActive = false,
  size = "default",
  tooltip,
  style,
  render,
  children,
  ...props
}: ElementProps<"button"> & {
  isActive?: boolean;
  tooltip?: string | TooltipContentProps;
  size?: "sm" | "default" | "lg";
  render?: useRender.RenderProp;
}) => {
  const { isMobile, state } = useSidebar();
  const element = useRender({
    props: {
      ...stylex.props(
        s.menuButton,
        size === "sm" && s.menuButtonSm,
        size === "lg" && s.menuButtonLg,
        isActive && s.menuButtonActive,
        style,
      ),
      children,
      "data-active": isActive,
      "data-sidebar": "menu-button",
      "data-size": size,
      "data-slot": "sidebar-menu-button",
      ...props,
    },
    render: render ?? <button type="button" />,
  });

  if (!tooltip) {
    return element;
  }

  const tooltipProps = typeof tooltip === "string" ? { children: tooltip } : tooltip;

  return (
    <Tooltip>
      <TooltipTrigger render={element} />
      <TooltipContent
        align="center"
        hidden={state !== "collapsed" || isMobile}
        side="right"
        {...tooltipProps}
      />
    </Tooltip>
  );
};

const SidebarMenuAction = ({ style, ...props }: ElementProps<"button">) => (
  <button
    type="button"
    data-sidebar="menu-action"
    data-slot="sidebar-menu-action"
    {...stylex.props(s.menuAction, style)}
    {...props}
  />
);

const SidebarMenuBadge = makeDiv("sidebar-menu-badge", "menu-badge", s.menuBadge);

const SidebarMenuSkeleton = ({
  style,
  showIcon = false,
  ...props
}: ElementProps<"div"> & { showIcon?: boolean }) => {
  const width = useMemo(() => `${Math.floor(Math.random() * 40) + 50}%`, []);
  return (
    <div
      data-sidebar="menu-skeleton"
      data-slot="sidebar-menu-skeleton"
      {...stylex.props(s.menuSkeleton, style)}
      {...props}
    >
      {showIcon && <Skeleton style={s.skeletonIcon} />}
      <Skeleton style={[s.skeletonText, s.skeletonWidth(width)]} />
    </div>
  );
};

const SidebarMenuSub = ({ style, ...props }: ElementProps<"ul">) => (
  <ul
    data-sidebar="menu-sub"
    data-slot="sidebar-menu-sub"
    {...stylex.props(s.menuSub, style)}
    {...props}
  />
);

const SidebarMenuSubItem = ({ style, ...props }: ElementProps<"li">) => (
  <li
    data-sidebar="menu-sub-item"
    data-slot="sidebar-menu-sub-item"
    {...stylex.props(s.menuSubItem, style)}
    {...props}
  />
);

const SidebarMenuSubButton = ({
  size = "md",
  isActive = false,
  style,
  ...props
}: ElementProps<"a"> & {
  size?: "sm" | "md";
  isActive?: boolean;
}) => (
  // oxlint-disable-next-line eslint-plugin-jsx-a11y/anchor-has-content: content is passed by the consumer via children
  <a
    data-active={isActive}
    data-sidebar="menu-sub-button"
    data-size={size}
    data-slot="sidebar-menu-sub-button"
    {...stylex.props(s.menuSubButton, isActive && s.menuSubButtonActive, style)}
    {...props}
  />
);

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
};
