import pc from 'picocolors';

/**
 * Colored text operations the application needs.
 */
export interface Colors {
  /**
   * Applies the accent blue used for labels.
   */
  blue: (text: string) => string;
  /**
   * Emphasizes text.
   */
  bold: (text: string) => string;
  /**
   * Applies the cyan used for the banner and arrows.
   */
  cyan: (text: string) => string;
  /**
   * De-emphasizes text.
   */
  dim: (text: string) => string;
  /**
   * Applies the success green used for status bullets.
   */
  green: (text: string) => string;
}

/**
 * Builds the color palette used by the executable.
 *
 * @returns Color functions backed by picocolors.
 */
export function createColors(): Colors {
  return {
    blue: (text): string => pc.blue(text),
    bold: (text): string => pc.bold(text),
    cyan: (text): string => pc.cyan(text),
    dim: (text): string => pc.dim(text),
    green: (text): string => pc.green(text),
  };
}
