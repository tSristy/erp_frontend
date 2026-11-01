"use client";

import React, { useEffect, useId, useMemo, useState } from "react";

export interface SearchableSelectOption {
  value: string | number;
  label: string;
  meta?: string;
  disabled?: boolean;
}

type SelectLikeChangeEvent = React.ChangeEvent<HTMLSelectElement>;

interface SearchableSelectProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "children" | "onChange" | "onBlur" | "value" | "defaultValue" | "type"
  > {
  children?: React.ReactNode;
  options?: SearchableSelectOption[];
  value?: string | number | null;
  name?: string;
  onChange?: (event: SelectLikeChangeEvent) => void;
  onBlur?: (event: React.FocusEvent<HTMLSelectElement>) => void;
  placeholder?: string;
}

function flattenOptionElements(
  children: React.ReactNode,
  result: React.ReactElement[] = [],
) {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;

    if (child.type === React.Fragment) {
      const fragment = child as React.ReactElement<{ children?: React.ReactNode; }>;
      flattenOptionElements(fragment.props.children, result);
      return;
    }

    if (child.type === "option") {
      result.push(child);
    }
  });

  return result;
}

function optionLabel(children: React.ReactNode): string {
  if (
    children === null ||
    children === undefined ||
    typeof children === "boolean"
  ) {
    return "";
  }

  if (typeof children === "string" || typeof children === "number") {
    return String(children);
  }

  if (Array.isArray(children)) {
    return children.map(optionLabel).join("");
  }

  if (React.isValidElement(children)) {
    const element = children as React.ReactElement<{ children?: React.ReactNode; }>;
    return optionLabel(element.props.children);
  }

  return String(children);
}

function resolvePlaceholder(
  explicitPlaceholder?: string,
  emptyOptionLabel?: string,
) {
  const rawPlaceholder = String(
    explicitPlaceholder || emptyOptionLabel || "",
  ).trim();

  if (!rawPlaceholder) {
    return "Type to search...";
  }

  const cleanedPlaceholder = rawPlaceholder
    .replace(/^--\s*/, "")
    .replace(/\s*--$/, "")
    .trim();

  const selectMatch = cleanedPlaceholder.match(/^select\s+(.+)$/i);

  if (selectMatch) {
    const subject = selectMatch[1].replace(/\.*$/, "").trim();
    return subject ? `Type ${subject}...` : "Type to search...";
  }

  return cleanedPlaceholder;
}

function createSelectLikeEvent(
  name: string | undefined,
  value: string,
): SelectLikeChangeEvent {
  const target = {
    name,
    value,
    type: "select-one",
  } as unknown as HTMLSelectElement;

  return {
    target,
    currentTarget: target,
  } as SelectLikeChangeEvent;
}

function createSelectLikeBlurEvent(
  name: string | undefined,
  value: string,
): React.FocusEvent<HTMLSelectElement> {
  const target = {
    name,
    value,
    type: "select-one",
  } as unknown as HTMLSelectElement;

  return {
    target,
    currentTarget: target,
  } as React.FocusEvent<HTMLSelectElement>;
}

export default function SearchableSelect({
  children,
  options,
  value = "",
  name,
  onChange,
  onBlur,
  className = "",
  placeholder,
  disabled = false,
  ...inputProps
}: SearchableSelectProps) {
  const reactId = useId();
  const listId = `searchable-select-${reactId.replace(/:/g, "")}`;

  const parsedOptions = useMemo<SearchableSelectOption[]>(() => {
    if (options) {
      return options.map((option) => ({
        ...option,
        value: String(option.value),
        label: String(option.label),
      }));
    }

    return flattenOptionElements(children).map((optionElement) => {
      const props = optionElement.props as {
        value?: string | number;
        children?: React.ReactNode;
        disabled?: boolean;
      };
      const label = optionLabel(props.children).trim();

      return {
        value:
          props.value === undefined
            ? label
            : String(props.value),
        label,
        disabled: Boolean(props.disabled),
      };
    });
  }, [children, options]);

  const emptyOption = useMemo(
    () => parsedOptions.find((option) => String(option.value) === ""),
    [parsedOptions],
  );

  const selectableOptions = useMemo(
    () =>
      parsedOptions.filter(
        (option) =>
          String(option.value) !== "" &&
          !option.disabled &&
          option.label,
      ),
    [parsedOptions],
  );

  const selectedOption = useMemo(() => {
    const normalizedValue =
      value === null || value === undefined ? "" : String(value);

    return (
      parsedOptions.find(
        (option) => String(option.value) === normalizedValue,
      ) || null
    );
  }, [parsedOptions, value]);

  const selectedLabel =
    selectedOption && String(selectedOption.value) !== ""
      ? selectedOption.meta
        ? `${selectedOption.label} — ${selectedOption.meta}`
        : selectedOption.label
      : "";

  const [searchText, setSearchText] = useState(selectedLabel);

  useEffect(() => {
    setSearchText(selectedLabel);
  }, [selectedLabel]);

  const resolvedPlaceholder = resolvePlaceholder(
    placeholder,
    emptyOption?.label,
  );

  const commitOption = (option: SearchableSelectOption) => {
    if (disabled) return;

    const displayLabel = option.meta
      ? `${option.label} — ${option.meta}`
      : option.label;

    setSearchText(displayLabel);
    onChange?.(
      createSelectLikeEvent(name, String(option.value)),
    );
  };

  const findExactMatch = (text: string) => {
    const normalizedText = text.trim().toLowerCase();

    return selectableOptions.find((option) => {
      const plainLabel = option.label.toLowerCase();
      const metaLabel = option.meta
        ? `${option.label} — ${option.meta}`.toLowerCase()
        : plainLabel;

      return (
        plainLabel === normalizedText ||
        metaLabel === normalizedText ||
        String(option.value).toLowerCase() === normalizedText
      );
    });
  };

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const nextText = event.target.value;
    setSearchText(nextText);

    if (!nextText) {
      onChange?.(createSelectLikeEvent(name, ""));
      return;
    }

    const matchedOption = findExactMatch(nextText);

    if (matchedOption) {
      commitOption(matchedOption);
    }
  };

  const handleBlur = () => {
    const matchedOption = findExactMatch(searchText);

    if (matchedOption) {
      commitOption(matchedOption);
    } else if (searchText) {
      setSearchText(selectedLabel);
    }

    const committedValue = matchedOption
      ? String(matchedOption.value)
      : selectedOption
        ? String(selectedOption.value)
        : "";

    onBlur?.(createSelectLikeBlurEvent(name, committedValue));
  };

  return (
    <>
      <input
        {...inputProps}
        className={className}
        type="text"
        list={listId}
        name={name}
        value={searchText}
        onChange={handleInputChange}
        onBlur={handleBlur}
        placeholder={resolvedPlaceholder}
        autoComplete="off"
        disabled={disabled}
      />

      <datalist id={listId}>
        {selectableOptions.map((option, index) => (
          <option
            key={`${String(option.value)}-${index}`}
            value={
              option.meta
                ? `${option.label} — ${option.meta}`
                : option.label
            }
          />
        ))}
      </datalist>
    </>
  );
}
