import { describe, expect, it } from 'bun:test';

import { createListrTaskRunner, type TaskItem } from '../../src/lib/tasks';

interface TestContext {
  calls: string[];
}

describe('createListrTaskRunner', () => {
  describe('when tasks have nested subtasks', () => {
    it('runs parents and children in order and returns the context', async () => {
      const context: TestContext = { calls: [] };
      const tasks: Array<TaskItem<TestContext>> = [
        {
          task: (current): void => {
            current.calls.push('first');
          },
          title: 'First',
        },
        {
          subtasks: [
            {
              task: (current): void => {
                current.calls.push('child');
              },
              title: 'Child',
            },
          ],
          task: (current): void => {
            current.calls.push('second');
          },
          title: 'Second',
        },
      ];

      const result = await createListrTaskRunner().run(context, tasks, { silent: true });

      expect(result).toBe(context);
      expect(context.calls).toEqual(['first', 'second', 'child']);
    });
  });

  describe('when a task throws', () => {
    it('rejects with the error', async () => {
      const tasks: Array<TaskItem<TestContext>> = [
        {
          task: (): void => {
            throw new Error('task failed');
          },
          title: 'Broken',
        },
      ];

      await expect(
        createListrTaskRunner().run({ calls: [] }, tasks, { silent: true }),
      ).rejects.toThrow('task failed');
    });
  });
});
