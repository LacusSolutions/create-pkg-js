const PLACEHOLDER_PATTERN = /\{\{\s*(json:)?([a-zA-Z][a-zA-Z0-9]*)\s*\}\}/g;

/**
 * Replaces `{{key}}` and `{{json:key}}` placeholders in template contents.
 *
 * `{{key}}` inserts the raw value. `{{json:key}}` inserts the value
 * JSON-encoded, including quotes, so it can be used as a JSON string value.
 *
 * @param contents Template contents.
 * @param values Values available to the template.
 * @returns The rendered contents.
 * @throws {Error} When the template references an unknown placeholder.
 */
export function renderTemplate(contents: string, values: Readonly<Record<string, string>>): string {
  return contents.replace(PLACEHOLDER_PATTERN, (_match, json: string | undefined, key: string) => {
    const value = values[key];

    if (value === undefined) {
      throw new Error(`Unknown template placeholder: ${key}`);
    }

    return json ? JSON.stringify(value) : value;
  });
}
