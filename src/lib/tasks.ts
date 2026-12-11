import { Listr, type ListrTask } from 'listr2';

export interface TaskItem<Context> {
  /**
   * Nested tasks that run after this task.
   */
  subtasks?: ReadonlyArray<TaskItem<Context>>;
  /**
   * Work performed by the task.
   */
  task: (context: Context) => Promise<void> | void;
  /**
   * Label shown while the task runs.
   */
  title: string;
}

export interface TaskListOptions {
  /**
   * Runs sibling tasks concurrently instead of in order.
   */
  concurrent?: boolean;
  /**
   * Runs the list without rendering to the terminal.
   */
  silent?: boolean;
}

/**
 * Nested task execution the application needs.
 */
export interface TaskRunner {
  /**
   * Runs a task list with a shared context.
   *
   * @param context Mutable context passed to every task.
   * @param tasks Tasks to run, with optional nested lists.
   * @param options Concurrency and rendering options.
   * @returns The context after the list finishes.
   */
  run: <Context>(
    context: Context,
    tasks: ReadonlyArray<TaskItem<Context>>,
    options?: TaskListOptions,
  ) => Promise<Context>;
}

/**
 * Converts application tasks into listr2 tasks.
 *
 * @param tasks Application tasks.
 * @returns The equivalent listr2 task definitions.
 */
function toListrTasks<Context>(tasks: ReadonlyArray<TaskItem<Context>>): Array<ListrTask<Context>> {
  return tasks.map((item) => ({
    task: async (context, task): Promise<Listr<Context> | undefined> => {
      await item.task(context);

      if (item.subtasks && item.subtasks.length > 0) {
        return task.newListr(toListrTasks(item.subtasks), { concurrent: false });
      }

      return undefined;
    },
    title: item.title,
  }));
}

/**
 * Builds the nested task runner used by the executable.
 *
 * @returns A task runner backed by listr2.
 */
export function createListrTaskRunner(): TaskRunner {
  return {
    run: async <Context>(
      context: Context,
      tasks: ReadonlyArray<TaskItem<Context>>,
      options: TaskListOptions = {},
    ): Promise<Context> => {
      const list = new Listr(toListrTasks(tasks), {
        concurrent: options.concurrent ?? false,
        ...(options.silent ? { renderer: 'silent' as const } : {}),
      });

      return list.run(context);
    },
  };
}
