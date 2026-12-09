import React from 'react'
import { useSWRConfig } from 'swr'

import { PagePanel } from '@/components/layout/PagePanel'
import { MY_WORK_KEY } from '@/features/people/services/peopleService'
import { CompletionRequest, MyWorkRecord } from '@/features/people/types'
import { formatDateOnly } from '@/features/people/utils/formatDate'

import { CompletionAction } from '../CompletionAction'
import styles from '../MyWork.module.scss'

/** The hire's setup tasks, each finished through a completion request. */
export const SetupTasks: React.FC<{ record: MyWorkRecord; title: string }> = ({
  record,
  title,
}) => {
  const { mutate } = useSWRConfig()
  const doneTasks = record.tasks.filter((task) => task.doneAt).length

  const updateTaskRequest = (
    taskId: string,
    request: CompletionRequest | null,
  ) =>
    mutate<MyWorkRecord[]>(
      MY_WORK_KEY,
      (records = []) =>
        records.map((item) =>
          item.staffId === record.staffId
            ? {
                ...item,
                completionRequests: [
                  ...(request ? [request] : []),
                  ...item.completionRequests.filter(
                    (existing) => existing.itemId !== taskId,
                  ),
                ],
              }
            : item,
        ),
      { revalidate: false },
    )

  return (
    <PagePanel
      title={title}
      hint={
        record.tasks.length > 0
          ? `${doneTasks} of ${record.tasks.length} done`
          : undefined
      }
      action={
        record.tasks.length > 0 ? (
          <span className={styles.muted}>
            {Math.round((doneTasks / record.tasks.length) * 100)}%
          </span>
        ) : undefined
      }>
      {record.tasks.length === 0 ? (
        <p className={styles.muted}>No tasks yet.</p>
      ) : (
        <ul className={styles.list}>
          {record.tasks.map((task) => (
            <li key={task.id} data-done={!!task.doneAt || undefined}>
              <span className={styles.goalText}>
                <strong>{task.title}</strong>
                {task.dueOn && !task.doneAt && (
                  <span className={styles.muted}>
                    Due {formatDateOnly(task.dueOn)}
                  </span>
                )}
              </span>
              <CompletionAction
                staffId={record.staffId}
                itemType="task"
                itemId={task.id}
                title={task.title}
                request={record.completionRequests.find(
                  (request) => request.itemId === task.id,
                )}
                isComplete={!!task.doneAt}
                completedByName={task.completedByName ?? null}
                onChanged={(request) =>
                  void updateTaskRequest(task.id, request)
                }
              />
            </li>
          ))}
        </ul>
      )}
    </PagePanel>
  )
}
