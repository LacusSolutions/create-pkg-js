import { describe, expect, it } from 'bun:test';

import { renderTemplate } from '../../src/scaffold/render';

describe('renderTemplate', () => {
  describe('when a raw placeholder is used', () => {
    it('inserts the value', () => {
      expect(renderTemplate('Hello, {{name}}!', { name: 'Ada' })).toBe('Hello, Ada!');
    });

    it('ignores whitespace inside the braces', () => {
      expect(renderTemplate('Hello, {{ name }}!', { name: 'Ada' })).toBe('Hello, Ada!');
    });
  });

  describe('when a JSON placeholder is used', () => {
    it('inserts a quoted, escaped string', () => {
      const rendered = renderTemplate('{"description": {{json:description}}}', {
        description: 'Line "one"\nline two',
      });

      expect(JSON.parse(rendered)).toEqual({
        description: 'Line "one"\nline two',
      });
    });
  });

  describe('when several placeholders are used', () => {
    it('replaces all of them', () => {
      expect(
        renderTemplate('{{packageName}} by {{author}} in {{year}}', {
          author: 'Ada',
          packageName: 'demo',
          year: '2026',
        }),
      ).toBe('demo by Ada in 2026');
    });
  });

  describe('when a value looks like a replacement pattern', () => {
    it('inserts it literally', () => {
      expect(renderTemplate('{{value}}', { value: '$& and $1' })).toBe('$& and $1');
    });
  });

  describe('when a placeholder is unknown', () => {
    it('throws an error naming the placeholder', () => {
      expect(() => renderTemplate('{{missing}}', {})).toThrow(
        'Unknown template placeholder: missing',
      );
    });
  });
});
