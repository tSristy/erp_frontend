"use client";

import React, { useEffect, useRef, useState } from "react";

export type NumericInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "onChange" | "inputMode"
> & {
  value: number | string | null | undefined;
  onValueChange: (value: number) => void;
  allowDecimal?: boolean;
  maxDecimals?: number;
};

function normalizeNumericText(
  value: string,
  allowDecimal: boolean,
  maxDecimals?: number,
) {
  let next = value.replace(/[^0-9.]/g, "");

  if (!allowDecimal) {
    return next.replace(/\./g, "");
  }

  const firstDot = next.indexOf(".");
  if (firstDot >= 0) {
    const integerPart = next.slice(0, firstDot);
    let decimalPart = next.slice(firstDot + 1).replace(/\./g, "");
    if (typeof maxDecimals === "number") {
      decimalPart = decimalPart.slice(0, Math.max(0, maxDecimals));
    }
    next = `${integerPart}.${decimalPart}`;
  }

  return next;
}

function formatNumericValue(value: NumericInputProps["value"]) {
  if (value === null || value === undefined || value === "") return "";
  const numeric = Number(value);
  return Number.isFinite(numeric) ? String(numeric) : "";
}

export default function NumericInput({
  value,
  onValueChange,
  allowDecimal = true,
  maxDecimals,
  min,
  max,
  disabled,
  onFocus,
  onBlur,
  ...props
}: NumericInputProps) {
  const focusedRef = useRef(false);
  const [textValue, setTextValue] = useState(() => formatNumericValue(value));

  useEffect(() => {
    if (!focusedRef.current) {
      setTextValue(formatNumericValue(value));
    }
  }, [value]);

  const commitValue = (rawValue: string) => {
    if (rawValue === "" || rawValue === ".") {
      onValueChange(0);
      return 0;
    }

    let numeric = Number(rawValue);
    if (!Number.isFinite(numeric)) numeric = 0;

    if (min !== undefined && min !== "") {
      numeric = Math.max(Number(min), numeric);
    }
    if (max !== undefined && max !== "") {
      numeric = Math.min(Number(max), numeric);
    }

    onValueChange(numeric);
    return numeric;
  };

  return (
    <input
      {...props}
      type="text"
      inputMode={allowDecimal ? "decimal" : "numeric"}
      value={textValue}
      disabled={disabled}
      onFocus={(event) => {
        focusedRef.current = true;
        onFocus?.(event);
      }}
      onChange={(event) => {
        const nextText = normalizeNumericText(
          event.target.value,
          allowDecimal,
          maxDecimals,
        );
        setTextValue(nextText);
        if (nextText === "" || nextText === ".") {
          onValueChange(0);
          return;
        }

        const numeric = Number(nextText);
        if (Number.isFinite(numeric)) {
          onValueChange(numeric);
        }
      }}
      onBlur={(event) => {
        focusedRef.current = false;
        const numeric = commitValue(textValue);
        setTextValue(String(numeric));
        onBlur?.(event);
      }}
    />
  );
}
