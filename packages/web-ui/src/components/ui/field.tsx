"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 *
 * Field is a Base UI Field.Root: `invalid` and `disabled` on it reach the
 * control inside through Base UI's context, which sets `data-invalid`,
 * `data-disabled` and `aria-invalid` on the control. FieldError also accepts
 * the plain `errors` array a form library keeps beside the control.
 */

import { Field as FieldPrimitive } from "@base-ui/react/field";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import * as React from "react";

import { Separator } from "@monorepo-template/web-ui/components/ui/separator";
import { colors, layout, typography } from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui field @ 2e273cb88983 */

const styles = stylex.create({
  content: {
    display: "flex",
    flex: 1,
    flexDirection: "column",
    gap: 6,
    lineHeight: "20px",
    minWidth: 0,
  },
  description: {
    color: colors.mutedForeground,
    fontFamily: typography.fontSans,
    fontSize: 12,
    fontWeight: 400,
    lineHeight: "16px",
    margin: 0,
  },
  error: {
    color: colors.destructive,
    fontFamily: typography.fontSans,
    fontSize: 12,
    fontWeight: 400,
    lineHeight: "16px",
    margin: 0,
  },
  errorList: {
    display: "flex",
    flexDirection: "column",
    gap: layout.space1,
    margin: 0,
    paddingInlineStart: layout.space4,
  },
  // The base box; orientation styles only override direction, alignment and gap.
  fieldBase: {
    alignItems: "stretch",
    display: "flex",
    flexDirection: "column",
    gap: 6,
    width: "100%",
  },
  group: {
    display: "flex",
    flexDirection: "column",
    gap: layout.space5,
    width: "100%",
  },
  horizontal: {
    alignItems: "center",
    flexDirection: "row",
    gap: layout.space2,
  },
  label: {
    alignItems: "center",
    color: {
      "[data-disabled]": colors.mutedForeground,
      "[data-invalid]": colors.destructive,
      default: colors.foreground,
    },
    display: "inline-flex",
    fontFamily: typography.fontSans,
    fontSize: 13,
    fontWeight: 500,
    gap: layout.space2,
    lineHeight: "20px",
    opacity: {
      "[data-disabled]": 0.5,
      default: 1,
    },
    userSelect: "none",
    width: "fit-content",
  },
  legend: {
    fontFamily: typography.fontSans,
    fontSize: 14,
    fontWeight: 500,
    lineHeight: "20px",
    marginBottom: layout.space3,
    padding: 0,
  },
  legendLabel: {
    fontSize: 13,
  },
  responsive: {
    alignItems: {
      "@media (min-width: 768px)": "center",
      default: "stretch",
    },
    flexDirection: {
      "@media (min-width: 768px)": "row",
      default: "column",
    },
    gap: {
      "@media (min-width: 768px)": layout.space2,
      default: 6,
    },
  },
  separator: {
    alignItems: "center",
    display: "flex",
    fontSize: 13,
    height: layout.space5,
    justifyContent: "center",
    marginBlock: `calc(-1 * ${layout.space2})`,
    position: "relative",
  },
  separatorContent: {
    backgroundColor: colors.background,
    color: colors.mutedForeground,
    display: "block",
    marginInline: "auto",
    paddingInline: layout.space2,
    position: "relative",
    width: "fit-content",
  },
  separatorLine: {
    insetInline: 0,
    position: "absolute",
    top: "50%",
  },
  set: {
    display: "flex",
    flexDirection: "column",
    gap: layout.space4,
  },
  title: {
    alignItems: "center",
    display: "flex",
    fontFamily: typography.fontSans,
    fontSize: 13,
    fontWeight: 500,
    gap: layout.space2,
    lineHeight: "20px",
    width: "fit-content",
  },
});

type FieldOrientation = "vertical" | "horizontal" | "responsive";

const InFieldContext = React.createContext(false);

const orientationStyles: Record<FieldOrientation, StyleXStyles | null> = {
  horizontal: styles.horizontal,
  responsive: styles.responsive,
  vertical: null,
};

export type FieldProps = Omit<FieldPrimitive.Root.Props, "className" | "style"> & {
  orientation?: FieldOrientation;
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

const Field = ({ orientation = "vertical", style, ...props }: FieldProps) => (
  <InFieldContext.Provider value>
    <FieldPrimitive.Root
      data-orientation={orientation}
      data-slot="field"
      {...stylex.props(styles.fieldBase, orientationStyles[orientation], style)}
      {...props}
    />
  </InFieldContext.Provider>
);

export type FieldLabelProps = Omit<FieldPrimitive.Label.Props, "className" | "style"> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

const FieldLabel = ({ style, ...props }: FieldLabelProps) => (
  <FieldPrimitive.Label data-slot="field-label" {...stylex.props(styles.label, style)} {...props} />
);

export type FieldDescriptionProps = Omit<
  FieldPrimitive.Description.Props,
  "className" | "style"
> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

const FieldDescription = ({ style, ...props }: FieldDescriptionProps) => (
  <FieldPrimitive.Description
    data-slot="field-description"
    {...stylex.props(styles.description, style)}
    {...props}
  />
);

export type FieldErrorInput = string | { message?: string } | undefined;

const fieldErrorMessage = (error: FieldErrorInput): string | undefined =>
  typeof error === "string" ? error : error?.message;

export type FieldErrorProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  style?: StyleXStyles;
  /** Error strings or objects from a form library; unique messages render once. */
  errors?: FieldErrorInput[];
};

const FieldError = ({ style, children, errors, ...props }: FieldErrorProps) => {
  const inField = React.useContext(InFieldContext);
  const content = React.useMemo(() => {
    if (children) return children;
    if (!errors?.length) return null;
    const messages = [
      ...new Set(
        errors.map(fieldErrorMessage).filter((message): message is string => Boolean(message)),
      ),
    ];
    if (messages.length === 0) return null;
    if (messages.length === 1) return messages[0];
    return (
      <ul {...stylex.props(styles.errorList)}>
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    );
  }, [children, errors]);

  if (!content) return null;
  if (!inField) {
    return (
      <div data-slot="field-error" role="alert" {...stylex.props(styles.error, style)} {...props}>
        {content}
      </div>
    );
  }
  // Base UI's Description registers its id as a message for the field's
  // control, so the control receives this error through aria-describedby.
  return (
    <FieldPrimitive.Description
      data-slot="field-error"
      render={<div />}
      role="alert"
      {...stylex.props(styles.error, style)}
      {...props}
    >
      {content}
    </FieldPrimitive.Description>
  );
};

export type FieldGroupProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  style?: StyleXStyles;
};

const FieldGroup = ({ style, ...props }: FieldGroupProps) => (
  <div data-slot="field-group" {...stylex.props(styles.group, style)} {...props} />
);

export type FieldSetProps = Omit<React.ComponentProps<"fieldset">, "className" | "style"> & {
  style?: StyleXStyles;
};

const FieldSet = ({ style, ...props }: FieldSetProps) => (
  <fieldset data-slot="field-set" {...stylex.props(styles.set, style)} {...props} />
);

export type FieldLegendProps = Omit<React.ComponentProps<"legend">, "className" | "style"> & {
  style?: StyleXStyles;
  variant?: "legend" | "label";
};

const FieldLegend = ({ style, variant = "legend", ...props }: FieldLegendProps) => (
  <legend
    data-slot="field-legend"
    data-variant={variant}
    {...stylex.props(styles.legend, variant === "label" && styles.legendLabel, style)}
    {...props}
  />
);

export type FieldContentProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  style?: StyleXStyles;
};

const FieldContent = ({ style, ...props }: FieldContentProps) => (
  <div data-slot="field-content" {...stylex.props(styles.content, style)} {...props} />
);

export type FieldTitleProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  style?: StyleXStyles;
};

const FieldTitle = ({ style, ...props }: FieldTitleProps) => (
  <div data-slot="field-title" {...stylex.props(styles.title, style)} {...props} />
);

export type FieldSeparatorProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  style?: StyleXStyles;
};

const FieldSeparator = ({ style, children, ...props }: FieldSeparatorProps) => (
  <div
    data-content={Boolean(children)}
    data-slot="field-separator"
    {...stylex.props(styles.separator, style)}
    {...props}
  >
    <Separator style={styles.separatorLine} />
    {children ? (
      <span data-slot="field-separator-content" {...stylex.props(styles.separatorContent)}>
        {children}
      </span>
    ) : null}
  </div>
);

export {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
};
